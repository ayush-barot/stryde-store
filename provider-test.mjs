// Exercise the provider boundary using simulated HTTP responses and a temporary SQLite database.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {generateKeyPairSync,createHmac} from 'node:crypto'
import {storeApi} from './worker/api.js'
const db=new DatabaseSync(':memory:')
for(const name of ['0000_store','0001_commerce','0002_operations'])db.exec(readFileSync('drizzle/'+name+'.sql','utf8'))
const adapter={prepare(text){let p=[],s=db.prepare(text);return{bind(...a){p=a;return this},run:()=>({meta:s.run(...p)}),all:()=>({results:s.all(...p)}),first:()=>s.get(...p)}},batch(ops){db.exec('BEGIN');try{ops.forEach(s=>s.run());db.exec('COMMIT')}catch(err){db.exec('ROLLBACK');throw err}}}
const env={STORE_PUSH_JWK:JSON.stringify(generateKeyPairSync('ec',{namedCurve:'P-256'}).privateKey.export({format:'jwk'})),RAZORPAY_WEBHOOK_SECRET:'fixture',SHIPROCKET_WEBHOOK_KEY:'fixture',RETURN_WAREHOUSE:JSON.stringify({name:'Test',street:'Demo street',city:'Ahmedabad',pin:'380001',state:'Gujarat',phone:'9000000000'}),RAZORPAY_KEY_ID:'fixture',RAZORPAY_KEY_SECRET:'fixture',SHIPROCKET_TOKEN:'fixture',RESEND_KEY:'fixture',MAIL_FROM:'qa@example.org'}
const call=async(path,data,admin=false)=>{
 const r=await storeApi(new Request('https://example.org/api/'+path,{method:data?'POST':'GET',headers:{Origin:'https://example.org','Content-Type':'application/json'},body:data?JSON.stringify(data):undefined}),adapter,{id:'qa',email:'qa@example.org',admin},false,env)
 const body=await r.json()
 assert(r.ok,JSON.stringify(body))
 return body
}
let link,sends=0,pushes=0
globalThis.fetch=async(url,options)=>{
 if(url.includes('fcm.googleapis.com')){assert(options.headers.Authorization.startsWith('vapid t='));pushes++;return new Response(null,{status:201})}
 if(url.endsWith('/orders/create/return'))return Response.json({shipment_id:42})
 if(url.endsWith('/courier/assign/awb'))return Response.json({response:{data:{awb_code:'TEST987'}}})
 if(url.endsWith('/courier/generate/pickup'))return Response.json({pickup_status:1})
 if(url.endsWith('/refund')){assert.equal(options.headers['X-Refund-Idempotency'],id);return Response.json({id:'rfnd_demo',amount:10000,currency:'INR',payment_id:'pay_demo',status:'processed'})}
 if(url.includes('api.resend.com')){sends++;return Response.json({})}
 if(url.includes('shiprocket.in'))return Response.json({tracking_data:{shipment_track:[{current_status:'Delivered',awb_code:'1234'}]}})
 if(url.includes('?reference_id='))return Response.json({payment_links:[]})
 if(options.method==='POST')link={...JSON.parse(options.body),id:'plink_test',status:'created',short_url:'https://example.org/pay'}
 return Response.json(link)
}
await call('shop',{seller:'QA',contact:'support',tax:0,percent:0,minimum:0,zones:[{pin:'380001',cod:false,fee:25,days:3}]},true)
await call('product',{j:3,name:'Fixture',tone:'Black',price:100,mrp:100,verified:true,media:[],sku:'fixture'},true)
await call('device',{endpoint:'https://fcm.googleapis.com/fcm/send/test'})
await call('watch',{j:3,kind:'Stock',size:5})
await call('watch',{j:3,kind:'Price'})
await call('stock',{j:3,s:5,qty:2},true)
assert.equal(pushes,1)
await call('product',{j:3,name:'Fixture',tone:'Black',price:99,mrp:100,verified:true,media:[],sku:'fixture'},true)
assert.equal(pushes,2)
await call('product',{j:3,name:'Fixture',tone:'Black',price:100,mrp:100,verified:true,media:[],sku:'fixture'},true)
const id=crypto.randomUUID()
await call('checkout',{id,items:[{j:3,s:5,q:1}],total:125,method:'online',optIn:true,address:{name:'Test',street:'Demo Street',state:'Gujarat',city:'Ahmedabad',pin:'380001',phone:'9000000000'}})
assert.equal((await call('transition',{task:'payment',id})).url,'https://example.org/pay')
assert.equal(link.amount,12500)
link.status='paid';link.amount_paid=12500
link.payments=[{payment_id:'pay_demo',status:'captured'}]
const hook=JSON.stringify({payload:{payment_link:{entity:link}}})
const sig=createHmac('sha256','fixture').update(hook).digest('hex')
const webhook=signature=>storeApi(new Request('https://example.org/api/hooks/payment',{method:'POST',body:hook,headers:{'x-razorpay-signature':signature}}),adapter,null,false,env)
assert.equal((await webhook('invalid')).status,401)
assert.equal((await webhook(sig)).status,200)
assert.equal((await (await webhook(sig)).json()).duplicate,true)
assert.equal((await call('orders'))[0].extra.payment,'Paid')
for(let stage=0;stage<2;stage++)await call('advance',{stage,id,tracking:'Courier 1234'},true)
assert.equal((await storeApi(new Request('https://example.org/api/hooks/carrier',{method:'POST',headers:{'x-api-key':'fixture'},body:JSON.stringify({awb:'1234'})}),adapter,null,false,env)).status,200)
assert.equal((await call('orders'))[0].stage,4)
assert(sends>=4)
console.log('PASS: simulated hosted payment, email, order reconciliation and courier delivery')
await call('transition',{id,task:'request',index:0,reason:'Wrong size'})
await call('transition',{id,task:'pickup',length:33,breadth:21,height:14,weight:1},true)
assert.equal((await call('orders'))[0].extra.request.status,'Pickup booked')
for(let i=0;i<2;i++)await call('transition',{id,task:'resolve'},true)
await call('transition',{id,task:'payRefund'},true)
assert.equal((await call('orders'))[0].extra.refund.status,'Processed')
console.log('PASS: simulated browser push, verified webhooks, duplicate filtering, return booking and refund')
const exp=crypto.randomUUID()
await call('checkout',{id:exp,items:[{j:3,s:5,q:1}],total:125,method:'online',address:{name:'Test',street:'Demo Street',state:'Gujarat',city:'Ahmedabad',pin:'380001',phone:'9000000000'}})
db.prepare('UPDATE orders SET created=0 WHERE id=?').run(exp)
assert.equal((await call('stock'))['3-5'],1)
assert.equal((await call('stock'))['3-5'],1)
assert.equal((await call('orders')).find(o=>o.id===exp).extra.payment,'Reservation expired')
console.log('PASS: expired unlinked payment reservation returns inventory once')
