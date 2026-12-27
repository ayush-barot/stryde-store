import {shoes} from './catalogue.js'
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
function check(ok,message,status=400){if(!ok)throw json({error:message},status)}
function valid(j,s){
 return Number.isInteger(j)&&j>=3&&j<=42&&Number.isInteger(s)&&([30,38].includes(j)?s>=3&&s<=8:s>=5&&s<=12)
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
export async function storeApi(req,db,user,local=false){
 try{
 const path=new URL(req.url).pathname.slice(5)
 const uid=user?.id,admin=!!user?.admin
 const query=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql)
 if(req.method==='GET'){
  if(path==='stock')return json(Object.fromEntries((await query('SELECT * FROM stock').all()).results.map(r=>[r.sku,r.qty])))
  if(path==='me'){
   if(!uid)return json({local})
   const member=await query('SELECT * FROM members WHERE uid=?',uid).first()
   return json({local,admin,email:user.email,profile:JSON.parse(member?.profile||'{}'),likes:JSON.parse(member?.likes||'[]')})
  }
  check(uid,'Please sign in',401)
  check(path==='orders'||path==='admin'&&admin,'Access denied',403)
  const result=path==='admin'?await query('SELECT * FROM orders ORDER BY created DESC').all():await query('SELECT * FROM orders WHERE uid=? ORDER BY created DESC',uid).all()
  return json(result.results.map(({uid,items,address,history,...o})=>({...o,items:JSON.parse(items),address:JSON.parse(address),history:JSON.parse(history)})))
 }
 check(uid,'Please sign in',401)
 check(req.method==='POST'&&req.headers.get('content-type')==='application/json'&&req.headers.get('origin')===new URL(req.url).origin,'Invalid request',403)
 const raw=await req.text();check(raw.length<16000,'Request too large')
 const b=JSON.parse(raw)
 if(path==='profile'||path==='likes'){
  const key=path==='profile'?'profile':'likes'
  if(key==='likes')check(Array.isArray(b.likes)&&b.likes.length<=43&&b.likes.every(j=>Number.isInteger(j)&&j>=0&&j<=42),'Invalid wishlist')
  const value=key==='profile'?address(b):[...new Set(b.likes)]
  await query('INSERT INTO members(uid,'+key+') VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET '+key+'=excluded.'+key,uid,JSON.stringify(value)).run()
  return json(value)
 }
 if(path==='checkout'){
  check(/^[a-f0-9-]{36}$/.test(b.id)&&Array.isArray(b.items)&&b.items.length&&b.items.length<=25,'Check your bag')
  const old=await query('SELECT id FROM orders WHERE uid=? AND id=?',uid,b.id).first()
  if(old)return json(old)
  const ship=address(b.address),now=Date.now(),ops=[],seen=new Set()
  const items=b.items.map(({j,s,q})=>{
   const key=j+'-'+s
   check(valid(j,s)&&Number.isInteger(q)&&q>0&&q<=10&&!seen.has(key),'Invalid size or quantity. Concept pairs are unavailable.')
   seen.add(key)
   const r=shoes[j-3]
   ops.push(query('INSERT INTO stock(sku,qty) VALUES(?,0) ON CONFLICT(sku) DO NOTHING',key),query('UPDATE stock SET qty=qty-? WHERE sku=?',q,key))
   return {j,s,q,name:r[1],price:r[3]}
  })
  const total=items.reduce((sum,i)=>sum+i.q*i.price,0)
  check(b.total===total,'Prices changed. Refresh your bag.',409)
  ops.push(query('INSERT INTO orders(id,uid,created,items,total,address,history) VALUES(?,?,?,?,?,?,?)',b.id,uid,now,JSON.stringify(items),total,JSON.stringify(ship),JSON.stringify([now])))
  ops.push(query('INSERT INTO members(uid,profile) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET profile=excluded.profile',uid,JSON.stringify(ship)))
  try{await db.batch(ops)}catch(err){
   if(await query('SELECT id FROM orders WHERE uid=? AND id=?',uid,b.id).first())return json({id:b.id})
   if(/CHECK constraint/i.test(String(err)))throw json({error:'Stock changed. Check sizes and quantities.'},409)
   throw err
  }
  return json({id:b.id,total},201)
 }
 check(admin,'Admin only',403)
 if(path==='stock'){
  check(valid(b.j,b.s)&&Number.isInteger(b.qty)&&b.qty>=0&&b.qty<=9999,'Check stock count')
  await query('INSERT INTO stock(sku,qty) VALUES(?,?) ON CONFLICT(sku) DO UPDATE SET qty=excluded.qty',b.j+'-'+b.s,b.qty).run()
  return json({ok:true})
 }
 if(path==='advance'){
  const o=await query('SELECT * FROM orders WHERE id=?',b.id).first()
  check(o&&o.stage===b.stage&&o.stage<4,'Refresh order status',409)
  const tracking=o.stage===1?String(b.tracking||'').trim():o.tracking
  if(o.stage===1)check(tracking.length>=3&&tracking.length<=100,'Enter courier and tracking number')
  const result=await query('UPDATE orders SET stage=stage+1,history=?,tracking=? WHERE id=? AND stage=?',JSON.stringify([...JSON.parse(o.history),Date.now()]),tracking,o.id,b.stage).run()
  check(result.meta.changes===1,'Order changed. Refresh.',409)
  return json({ok:true})
 }
 return json({error:'Not found'},404)
 }catch(e){return e instanceof Response?e:json({error:e instanceof SyntaxError?'Invalid input':'Store unavailable. Please retry.'},e instanceof SyntaxError?400:500)}
}
