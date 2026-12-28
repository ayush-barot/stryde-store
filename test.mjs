import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
const dir=mkdtempSync(tmpdir()+'/stryde-')
const env={...process.env,RESEND_KEY:'',MAIL_FROM:'',TWILIO_TOKEN:'',RAZORPAY_KEY_ID:'',SHIPROCKET_TOKEN:'',DB_FILE:dir+'/test.sqlite',PORT:'39187',ORIGIN:'http://127.0.0.1:39187',HOST:'127.0.0.1'}
const server=spawn(process.execPath,['local.mjs'],{env,stdio:['ignore','pipe','inherit']})
try{
await once(server.stdout,'data')
function session(){
 let cookie=''
 return async (path,data,status=200)=>{
 const r=await fetch(env.ORIGIN+'/api/'+path,{method:data?'POST':'GET',headers:{origin:env.ORIGIN,cookie,'content-type':'application/json'},body:data?JSON.stringify(data):undefined})
 const b=await r.json()
 assert.equal(r.status,status,path+' '+JSON.stringify(b))
 if(r.headers.get('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0]
 return b
 }}
const owner=session(),buyer=session(),other=session()
const credentials={email:'test@example.org',password:crypto.randomUUID()}
await buyer('orders',null,401)
await owner('register',{...credentials,email:'owner@example.org'})
await buyer('register',credentials)
await other('register',{...credentials,email:'other@example.org'})
await buyer('admin',null,403)
await buyer('stock',{j:3,s:7,qty:4},403)
execFileSync(process.execPath,['local.mjs','admin','owner@example.org'],{env})
await owner('stock',{j:6355,s:22,qty:1})
await owner('stock',{j:6355,s:8,qty:1},400)
await owner('stock',{j:6195,s:4,qty:1})
await owner('stock',{j:6195,s:22,qty:1},400)
await owner('stock',{j:6355,s:22,qty:0})
await owner('stock',{j:6195,s:4,qty:0})
const product={j:3,name:'Nike Air Force',sku:'CW2288-111',price:7495,mrp:7999,tone:'White',media:[],verified:true}
await owner('shop',{seller:'QA',contact:'test@example.org',percent:10,tax:5,minimum:2000,expiry:Date.now()+800000,code:'SAVE',zones:[{pin:'380001',days:3,cod:true,fee:0}]})
assert.equal((await buyer('catalog')).offer,null)
const settings=(await owner('dashboard')).shop
await owner('shop',{...settings,publicOffer:true})
assert.deepEqual((await buyer('catalog')).offer,{code:'SAVE',percent:10,minimum:2000,expiry:settings.expiry})
await owner('shop',{...settings,publicOffer:true,expiry:1})
assert.equal((await buyer('catalog')).offer,null)
await owner('shop',settings)
await owner('stock',{j:3,s:7,qty:2})
await buyer('likes',{likes:[3,7]})
await buyer('logout',{})
await buyer('orders',null,401)
await buyer('login',credentials)
assert.deepEqual((await buyer('me')).likes,[3,7])
assert.deepEqual((await other('me')).likes,[])
await buyer('ticket',{topic:'Fit',body:'Which size should I choose?'})
assert.equal((await other('tickets')).length,0)
const ticket=(await owner('tickets'))[0]
await other('ticket',{id:ticket.id,reply:'Test'},403)
await owner('ticket',{id:ticket.id,reply:'Use the size chart.'})
assert.equal((await buyer('tickets'))[0].reply,'Use the size chart.')
await buyer('readiness',null,403)
assert.equal((await owner('readiness'))['Open support tickets'],0)
const address={name:'Test customer',phone:'9000000000',street:'Test road',city:'Ahmedabad',state:'Gujarat',pin:'380001'}
const order={id:crypto.randomUUID(),items:[{j:3,s:7,q:2}],total:14990,address}
await buyer('checkout',order,409)
const spin=Array.from({length:12},(_,n)=>'https://example.org/pair/'+n+'.jpg')
await owner('product',{...product,spin:'invalid'},400)
await owner('product',{...product,spin:spin.slice(1)},400)
await owner('product',{...product,spin:[...spin,spin[0]]},400)
await owner('product',{...product,spin})
assert.deepEqual((await buyer('catalog')).products[3].spin,spin)
await owner('product',{...product,spin:[]})
console.log('PASS: public and private coupons, expiry and photo sequence validation')
const stockBatch={items:[{sku:product.sku,j:3,s:7,previous:2,qty:2}]}
await buyer('intake',stockBatch,403)
await owner('intake',stockBatch)
await owner('intake',{items:[{...stockBatch.items[0],previous:1}]},409)
assert.equal((await buyer('quote',{...order,code:'SAVE'})).total,13491)
await buyer('checkout',{...order,total:0},409)
await buyer('checkout',{...order,items:[...order.items,{j:3,s:8,q:1}],total:22485},409)
assert.equal((await buyer('stock'))['3-7'],2)
await buyer('checkout',order,201)
await buyer('checkout',order)
assert.equal((await buyer('stock'))['3-7'],0)
assert.equal((await buyer('orders')).length,1)
assert.equal((await other('orders')).length,0)
assert.equal((await owner('admin')).length,1)
await buyer('advance',{id:order.id,stage:0},403)
for(let stage=0;stage<4;stage++)await owner('advance',{id:order.id,stage,tracking:'Test courier 123'})
const [result]=await buyer('orders')
assert.equal(result.history.length,5)
assert.equal(result.tracking,'Test courier 123')
assert.deepEqual((await buyer('me')).profile,address)
console.log('PASS: login, authorization, stock rollback, pricing, duplicate checkout, order isolation, tracking, wishlist and address')
await buyer('review',{id:order.id,j:3,stars:5,body:'Great pair',fit:'True to size'})
assert.equal((await other('reviews')).length,0)
const review=(await owner('dashboard')).reviews[0]
await owner('moderate',{id:review.id,approve:true})
assert.equal((await other('reviews')).length,1)
await buyer('book',{value:[{...address,label:'Home'}]})
assert.equal((await buyer('me')).book[0].label,'Home')
await buyer('cart',{value:order.items})
assert.equal((await buyer('me')).cart.length,1)
await buyer('watch',{kind:'Stock',size:7,j:3})
await owner('stock',{j:3,s:7,qty:2})
assert.equal((await buyer('inbox'))[0].active,true)
await buyer('transition',{task:'request',id:order.id,index:0,reason:'Incorrect fit'})
for(let n=0;n<3;n++)await owner('transition',{task:'resolve',id:order.id,reference:'pickup 9876'})
await owner('transition',{task:'refund',id:order.id,reference:'EXTERNAL'})
await owner('transition',{task:'refund',id:order.id,reference:'EXTERNAL'},400)
const instant={...order,items:[{j:3,s:7,q:1}],total:7495,direct:true,id:crypto.randomUUID()}
await buyer('checkout',instant,201)
assert.deepEqual((await buyer('me')).cart,order.items)
await buyer('transition',{task:'cancel',id:instant.id})
const repeat={...order,id:crypto.randomUUID()}
await buyer('checkout',repeat,201)
assert.deepEqual((await buyer('me')).cart,[])
console.log('PASS: Buy now preserves the bag, regular checkout clears it')
await other('transition',{task:'cancel',id:repeat.id},404)
await buyer('transition',{task:'cancel',id:repeat.id})
await buyer('transition',{task:'cancel',id:repeat.id},409)
assert.equal((await buyer('stock'))['3-7'],2)
const third={...order,id:crypto.randomUUID()}
await buyer('checkout',third,201)
for(let stage=0;stage<4;stage++)await owner('advance',{id:third.id,stage,tracking:'Test courier 123'})
await owner('stock',{j:3,s:9,qty:2})
await buyer('transition',{task:'request',id:third.id,index:0,reason:'Wrong size',size:9})
assert.equal((await buyer('stock'))['3-9'],0)
for(let n=0;n<3;n++)await owner('transition',{task:'resolve',id:third.id,reference:'pickup 123'})
assert.equal((await buyer('orders')).filter(o=>o.extra.parent===third.id).length,1)
await buyer('quote',{...order,address:{...address,pin:'400001'}},409)
console.log('PASS: review moderation, order ownership, serviceability, cancellation, refund ledger, exchange, address, cart, alerts')
const race={...order,items:[{j:3,s:7,q:1}],total:7495}
await owner('stock',{j:3,s:7,qty:1})
const resultCodes=await Promise.all([buyer,other].map(async client=>{
 try{await client('checkout',{...race,id:crypto.randomUUID()},201);return 201}
 catch(e){if(e.actual===409)return 409;throw e}
}))
assert.deepEqual(resultCodes.sort(),[201,409])
assert.equal((await buyer('stock'))['3-7'],0)
const {DatabaseSync,backup}=await import('node:sqlite')
const source=new DatabaseSync(env.DB_FILE,{readOnly:true})
await backup(source,dir+'/copy.sqlite')
const restored=new DatabaseSync(dir+'/copy.sqlite')
assert.equal(restored.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
assert.equal(restored.prepare('SELECT COUNT(*) AS n FROM orders').get().n,source.prepare('SELECT COUNT(*) AS n FROM orders').get().n)
source.close();restored.close()
console.log('PASS: last unit contention and restored SQLite snapshot')
}finally{server.kill();rmSync(dir,{recursive:true,force:true})}
