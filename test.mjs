import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
const dir=mkdtempSync(tmpdir()+'/stryde-')
const env={...process.env,DB_FILE:dir+'/test.sqlite',PORT:'39187',ORIGIN:'http://127.0.0.1:39187',HOST:'127.0.0.1'}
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
await owner('stock',{j:3,s:7,qty:2})
await buyer('likes',{likes:[3,7]})
await buyer('logout',{})
await buyer('orders',null,401)
await buyer('login',credentials)
assert.deepEqual((await buyer('me')).likes,[3,7])
assert.deepEqual((await other('me')).likes,[])
const address={name:'Test customer',phone:'9000000000',street:'Test road',city:'Ahmedabad',state:'Gujarat',pin:'380001'}
const order={id:crypto.randomUUID(),items:[{j:3,s:7,q:2}],total:14990,address}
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
}finally{server.kill();rmSync(dir,{recursive:true,force:true})}
