import {operations,webhook} from './operations.js'
import {business} from './commerce.js'
import {shoes} from './catalogue.js'
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
function check(ok,message,status=400){if(!ok)throw json({error:message},status)}
function valid(j,s){
 const map=shoes[j-3]?.[8].sizeMap
 if(map)return Number.isInteger(j)&&Number.isInteger(s)&&Object.hasOwn(map,s)
 return Number.isInteger(j)&&j>=3&&j<=99999&&Number.isInteger(s)&&([30,38].includes(j)?s>=3&&s<=8:s>=5&&s<=12)
}
function address(a){
 const value={}
 for(const [k,min,max] of [['name',2,70],['phone',10,10],['street',6,180],['city',2,60],['state',2,60],['pin',6,6]]){
  const v=typeof a?.[k]==='string'?a[k].trim():''
  check(v.length>=min&&v.length<=max,'Check your '+k)
  value[k]=v
 }
 check(/^[6-9]\d{9}$/.test(value.phone)&&/^[1-9]\d{5}$/.test(value.pin),'Check Indian mobile and PIN')
 return value
}
export async function storeApi(req,db,user,local=false,env={}){
 try{
 const path=new URL(req.url).pathname.slice(5)
 const uid=user?.id,admin=!!user?.admin
 const query=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql)
 const ops=operations({db,env,uid,admin,user,query,check,json,local})
 const deps={ops,db,query,env,uid,admin,user,check,json,valid,address,shoes}
 const ext=business(deps)
 if(path==='hooks/payment'||path==='hooks/carrier'){
  return await webhook(req,path,env,db,query,check,json,(order,task)=>business({...deps,uid:order.uid,admin:false,hook:true}).write('transition',{id:order.id,stage:order.stage,revision:order.revision,task}))
 }
 if(path==='stock'&&req.method==='GET'||path==='quote'||path==='checkout'||path==='orders')await ext.expire()
 if(req.method==='GET'){
  const result0=await ops.get(path)||await ext.read(path);if(result0)return result0
  if(path==='pin')return json(await ext.zone(new URL(req.url).searchParams.get('pin')))
  if(path==='stock')return json(Object.fromEntries((await query('SELECT * FROM stock').all()).results.map(r=>[r.sku,r.qty])))
  if(path==='me'){
   if(!uid)return json({local})
   const member=await query('SELECT * FROM members WHERE uid=?',uid).first()
   return json({local,admin,email:user.email,profile:JSON.parse(member?.profile||'{}'),cart:JSON.parse(member?.cart||'[]'),book:JSON.parse(member?.book||'[]'),likes:JSON.parse(member?.likes||'[]')})
  }
  check(uid,'Please sign in',401)
  check(path==='orders'||path==='admin'&&admin,'Access denied',403)
  const result=path==='admin'?await query('SELECT * FROM orders ORDER BY created DESC').all():await query('SELECT * FROM orders WHERE uid=? ORDER BY created DESC',uid).all()
  return json(result.results.map(({uid,items,address,history,extra,...o})=>({...o,extra:JSON.parse(extra),items:JSON.parse(items),address:JSON.parse(address),history:JSON.parse(history)})))
 }
 check(uid,'Please sign in',401)
 check(req.method==='POST'&&req.headers.get('content-type')==='application/json'&&req.headers.get('origin')===new URL(req.url).origin,'Invalid request',403)
 const raw=await req.text();check(raw.length<60000,'Request too large')
 const b=JSON.parse(raw)
 const done=await ops.post(path,b);if(done)return done
 if(path==='profile'||path==='likes'){
  const key=path==='profile'?'profile':'likes'
  if(key==='likes')check(Array.isArray(b.likes)&&b.likes.length<=10000&&b.likes.every(j=>Number.isInteger(j)&&j>=0&&j<=99999),'Invalid wishlist')
  const value=key==='profile'?address(b):[...new Set(b.likes)]
  await query('INSERT INTO members(uid,'+key+') VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET '+key+'=excluded.'+key,uid,JSON.stringify(value)).run()
  return json(value)
 }
 if(path!=='stock'){const result=await ext.write(path,b);if(result)return result}
  check(admin,'Admin only',403)
 if(path==='stock'){
  check(valid(b.j,b.s)&&Number.isInteger(b.qty)&&b.qty>=0&&b.qty<=9999,'Check stock count')
  await db.batch([query('INSERT INTO stock(sku,qty) VALUES(?,?) ON CONFLICT(sku) DO UPDATE SET qty=excluded.qty',b.j+'-'+b.s,b.qty),ext.bump("Inventory",{j:b.j,size:b.s,qty:b.qty})])
  await ops.alerts(b.j).catch(()=>{})
  return json({ok:true})
 }
 return json({error:'Not found'},404)
 }catch(e){return e instanceof Response?e:json({error:e instanceof SyntaxError?'Invalid input':'Store unavailable. Please retry.'},e instanceof SyntaxError?400:500)}
}
