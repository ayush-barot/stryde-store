// Exercise the provider boundary using simulated HTTP responses and a temporary SQLite database.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {storeApi} from './worker/api.js'
const db=new DatabaseSync(':memory:')
for(const name of ['0000_store','0001_commerce'])db.exec(readFileSync('drizzle/'+name+'.sql','utf8'))
const adapter={prepare(text){let p=[],s=db.prepare(text);return{bind(...a){p=a;return this},run:()=>({meta:s.run(...p)}),all:()=>({results:s.all(...p)}),first:()=>s.get(...p)}},batch(ops){db.exec('BEGIN');try{ops.forEach(s=>s.run());db.exec('COMMIT')}catch(err){db.exec('ROLLBACK');throw err}}}
const env={RAZORPAY_KEY_ID:'fixture',RAZORPAY_KEY_SECRET:'fixture',SHIPROCKET_TOKEN:'fixture',RESEND_KEY:'fixture',MAIL_FROM:'qa@example.org'}
const call=async(path,data,admin=false)=>{
 const r=await storeApi(new Request('https://example.org/api/'+path,{method:data?'POST':'GET',headers:{Origin:'https://example.org','Content-Type':'application/json'},body:data?JSON.stringify(data):undefined}),adapter,{id:'qa',email:'qa@example.org',admin},false,env)
 const body=await r.json()
 assert(r.ok,JSON.stringify(body))
 return body
}
let link,sends=0
globalThis.fetch=async(url,options)=>{
 if(url.includes('api.resend.com')){sends++;return Response.json({})}
 if(url.includes('shiprocket.in'))return Response.json({tracking_data:{shipment_track:[{current_status:'Delivered',awb_code:'123'}]}})
 if(url.includes('?reference_id='))return Response.json({payment_links:[]})
 if(options.method==='POST')link={...JSON.parse(options.body),id:'plink_test',status:'created',short_url:'https://example.org/pay'}
 return Response.json(link)
}
await call('shop',{seller:'QA',contact:'support',tax:0,percent:0,minimum:0,zones:[{pin:'380001',cod:false,fee:25,days:3}]},true)
await call('product',{j:3,name:'Fixture',tone:'Black',price:100,mrp:100,verified:true,media:[],sku:'fixture'},true)
await call('stock',{j:3,s:5,qty:2},true)
const id=crypto.randomUUID()
await call('checkout',{id,items:[{j:3,s:5,q:1}],total:125,method:'online',optIn:true,address:{name:'Test',street:'Demo Street',state:'Gujarat',city:'Ahmedabad',pin:'380001',phone:'9000000000'}})
assert.equal((await call('transition',{task:'payment',id})).url,'https://example.org/pay')
assert.equal(link.amount,12500)
link.status='paid';link.amount_paid=12500
await call('transition',{task:'payment',id})
assert.equal((await call('orders'))[0].extra.payment,'Paid')
for(let stage=0;stage<2;stage++)await call('advance',{stage,id,tracking:'Courier 123'},true)
await call('transition',{task:'carrier',stage:2,id})
assert.equal((await call('orders'))[0].stage,4)
assert(sends>=4)
console.log('PASS: simulated hosted payment, email, order reconciliation and courier delivery')
