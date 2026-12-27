const bytes=s=>new TextEncoder().encode(s)
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const un64=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
function pushKey(env){
 if(!env.STORE_PUSH_JWK)return ''
 const {x,y}=JSON.parse(env.STORE_PUSH_JWK)
 return b64([4,...un64(x),...un64(y)])
}
function allowedEndpoint(s){
 try{
  const u=new URL(s)
  return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&s.length<1800&&
   ['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com','push.apple.com','wns.windows.com'].some(h=>u.hostname===h||u.hostname.endsWith('.'+h))
 }catch{return false}
}
async function pushTo(env,endpoint){
 if(!allowedEndpoint(endpoint))return 400
 const jwk=JSON.parse(env.STORE_PUSH_JWK)
 const key=await crypto.subtle.importKey('jwk',jwk,{name:'ECDSA',namedCurve:'P-256'},false,['sign'])
 const payload=[{typ:'JWT',alg:'ES256'},{aud:new URL(endpoint).origin,exp:Math.floor(Date.now()/1000)+3600,sub:'https://stryde-motion.parth-radadi-9362.chatgpt.site/'}].map(x=>b64(bytes(JSON.stringify(x)))).join('.')
 const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,bytes(payload))
 const token=payload+'.'+b64(sig)
 const r=await fetch(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(4500),headers:{TTL:'3600',Authorization:'vapid t='+token+', k='+pushKey(env)}})
 return r.status
}
export function operations({db,env,uid,admin,user,query,check,json,local}){
 const all=async(s,...v)=>(await query(s,...v).all()).results
 const now=Date.now()
 async function notify(id){
  if(!env.STORE_PUSH_JWK)return false
  const devices=await all('SELECT endpoint FROM devices WHERE uid=? LIMIT 3',id)
  let ok=false
  await Promise.allSettled(devices.map(async({endpoint})=>{
   const code=await pushTo(env,endpoint)
   if(code===410||code===404)await query('DELETE FROM devices WHERE endpoint=?',endpoint).run()
   if(code>=200&&code<300)ok=true
  }))
  return ok
 }
 async function alerts(j){
  if(!env.STORE_PUSH_JWK)return
  const p=JSON.parse((await query('SELECT value FROM settings WHERE k=?',String(j)).first())?.value||'{}')
  const watches=await all('SELECT rowid AS rid,* FROM watches WHERE j=?',j)
  const stock=await all('SELECT sku FROM stock WHERE qty>0 AND sku LIKE ?',j+'-%')
  let n=0
  for(const w of watches){
   const active=p.verified&&!p.hidden&&!(p.release>now)&&(w.kind==='Price'?p.price<w.price:w.kind==='Drop'||stock.some(s=>s.sku===j+'-'+w.size))
   if(!active&&w.sent)await query('UPDATE watches SET sent=0 WHERE rowid=?',w.rid).run()
   if(!active||w.sent||n>=8)continue
   const locked=await query('UPDATE watches SET sent=1 WHERE rowid=? AND sent=0',w.rid).run()
   if(!locked.meta.changes)continue
   n++
   if(!await notify(w.uid))await query('UPDATE watches SET sent=0 WHERE rowid=?',w.rid).run()
  }
 }
 async function get(path){
  if(path==='tickets'){
   check(uid,'Sign in',401)
   return json(await all('SELECT id,created,topic,body,reply,answered FROM tickets '+(admin?'':'WHERE uid=? ')+'ORDER BY created DESC LIMIT 100',...(admin?[]:[uid])))
  }
  if(path==='readiness'){
   check(admin,'Admin only',403)
   const count=async s=>(await query(s).first()).n
   const shop=JSON.parse((await query("SELECT value FROM settings WHERE k='shop'").first())?.value||'{}')
   return json({
    'Verified listings':await count("SELECT count(*) n FROM settings WHERE k!='shop' AND json_extract(value,'$.verified')=1 AND json_extract(value,'$.hidden')=0"),
    'Stocked sizes':await count('SELECT count(*) n FROM stock WHERE qty>0'),
    'Delivery PINs':shop.zones?.length||0,'Seller & tax settings':!!shop.seller,
    'Customer sign-in':!local||!!(env.RESEND_KEY&&env.MAIL_FROM),
    'Browser alerts':!!env.STORE_PUSH_JWK,
    'Payment gateway':!!(env.RAZORPAY_KEY_ID&&env.RAZORPAY_KEY_SECRET),
    'Payment events':!!env.RAZORPAY_WEBHOOK_SECRET,
    'Courier tracking':!!env.SHIPROCKET_TOKEN,'Warehouse':!!env.RETURN_WAREHOUSE,
    'Transactional email':!!(env.RESEND_KEY&&env.MAIL_FROM),'SMS':!!(env.TWILIO_SID&&env.TWILIO_TOKEN&&env.SMS_FROM),
    'Open support tickets':await count("SELECT count(*) n FROM tickets WHERE reply=''"),
    'Delivery failures':await count("SELECT count(*) n FROM deliveries WHERE status='failed'"),
    'Provider jobs requiring review':await count("SELECT count(*) n FROM jobs WHERE state='review'")
   })
  }
 }
 async function post(path,b){
  if(path==='ticket'){
   if(b.id){
    check(admin&&typeof b.reply==='string'&&b.reply.trim()&&b.reply.length<=1200,'Reply required',403)
    const ticket=await query('SELECT uid FROM tickets WHERE id=?',b.id).first()
    check(ticket,'Ticket not found',404)
    await query('UPDATE tickets SET reply=?,answered=? WHERE id=?',b.reply.trim(),now,b.id).run()
    await notify(ticket.uid).catch(()=>{})
   }else{
    check(typeof b.body==='string'&&b.body.trim().length>=6&&b.body.length<=1200&&typeof b.topic==='string'&&b.topic.length<=60,'Enter a support question')
    const c=await query('SELECT count(*) n FROM tickets WHERE uid=? AND created>?',uid,now-3600000).first()
    check(c.n<5,'Please wait before opening more tickets',429)
    await query('INSERT INTO tickets(id,uid,created,topic,body) VALUES(?,?,?,?,?)',crypto.randomUUID(),uid,now,b.topic,b.body.trim()).run()
   }
   return json({ok:true})
  }
  if(path==='device'){
   check(env.STORE_PUSH_JWK&&allowedEndpoint(b.endpoint),'Unsupported notification service')
   await query('DELETE FROM devices WHERE endpoint=? AND uid=?',b.endpoint,uid).run()
   if(!b.remove){
    const count=await query('SELECT count(*) n FROM devices WHERE uid=?',uid).first()
    check(count.n<3,'Three devices already registered')
    await query('INSERT INTO devices VALUES(?,?,?) ON CONFLICT(endpoint) DO UPDATE SET uid=excluded.uid,created=excluded.created',b.endpoint,uid,now).run()
   }
   return json({ok:true})
  }
 }
 return {get,post,notify,alerts}
}
export const pushWorker=`
self.addEventListener('push',e=>e.waitUntil(self.registration.showNotification('STRYDE',{body:'A saved pair or account update is ready. Open your inbox to review it.',tag:'stryde-update'})))
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.openWindow('/?inbox=1'))})
`
export const pushPublic=pushKey

// Verify the original webhook bytes, then reconcile from the provider API, never from client-supplied amounts.
export async function webhook(req,path,env,db,query,check,json,run){
 check(req.method==='POST','Method',405)
 let id,task
 if(path==='hooks/payment'){
  const signature=req.headers.get('x-razorpay-signature')||''
  check(env.RAZORPAY_WEBHOOK_SECRET&&/^[a-f0-9]{64}$/i.test(signature),'Unauthorized',401)
  const raw=await req.arrayBuffer()
  const key=await crypto.subtle.importKey('raw',bytes(env.RAZORPAY_WEBHOOK_SECRET),{name:'HMAC',hash:'SHA-256'},false,['verify'])
  const mac=Uint8Array.from(signature.match(/../g),s=>parseInt(s,16))
  check(await crypto.subtle.verify('HMAC',key,mac,raw),'Unauthorized',401)
  const data=JSON.parse(new TextDecoder().decode(raw))
  const link=data.payload?.payment_link?.entity
  if(!link?.reference_id)return json({ignored:true})
  const order=await query('SELECT * FROM orders WHERE id=?',link.reference_id).first()
  if(!order)return json({ignored:true})
  const x=JSON.parse(order.extra)
  if(x.payment!=='Pending'||x.cancelled)return json({duplicate:true})
  check(link.id&&x.link===link.id,'Awaiting matching link',409)
  id=order.id;task='payment'
 }else{
  check(env.SHIPROCKET_WEBHOOK_KEY&&req.headers.get('x-api-key')===env.SHIPROCKET_WEBHOOK_KEY,'Unauthorized',401)
  const event=await req.json(),awb=String(event.awb||event.awb_code||'')
  check(/^[A-Za-z0-9-]{4,50}$/.test(awb),'Invalid AWB')
  const o=await query("SELECT id FROM orders WHERE stage IN (2,3) AND (tracking=? OR tracking LIKE ?) LIMIT 1",awb,'% '+awb).first()
  if(!o)return json({ignored:true})
  id=o.id;task='carrier'
 }
 const o=await query('SELECT * FROM orders WHERE id=?',id).first()
 return run(o,task)
}
export async function reverseShipment({o,r,i,env,query,check,upstream,b}){
 check(env.SHIPROCKET_TOKEN&&env.RETURN_WAREHOUSE,'Warehouse is not configured',409)
 const w=JSON.parse(env.RETURN_WAREHOUSE),a=JSON.parse(o.address)
 check(['name','street','city','state','pin','phone'].every(k=>w[k]),'Check warehouse details')
 const dims=['length','breadth','height','weight']
 check(dims.every(k=>Number(b[k])>0&&Number(b[k])<=500),'Provide package dimensions and weight')
 const call=async(route,data)=>upstream('https://apiv2.shiprocket.in/v1/external/'+route,{method:'POST',headers:{Authorization:'Bearer '+env.SHIPROCKET_TOKEN,'Content-Type':'application/json'},body:JSON.stringify(data)})
 const once=async(part,fn)=>{
  const id=o.id+'-return-'+part
  const prev=await query('SELECT * FROM jobs WHERE id=?',id).first()
  if(prev?.state==='done')return JSON.parse(prev.result)
  check(!prev,'Check courier dashboard before retrying this booking.',409)
  await query("INSERT INTO jobs VALUES(?,'running',?,NULL)",id,Date.now()).run()
  try{
   const result=await fn()
   check(result,'Courier did not confirm '+part,502)
   await query("UPDATE jobs SET state='done',result=? WHERE id=?",JSON.stringify(result),id).run()
   return result
  }catch(e){await query("UPDATE jobs SET state='review' WHERE id=?",id).run();throw e}
 }
 const shipment=await once('create',async()=>{
  const payload={order_id:'R'+o.id.replaceAll('-','').slice(0,22),order_date:new Date().toISOString().slice(0,16).replace('T',' '),payment_method:'Prepaid',sub_total:i.price*i.q,pickup_email:JSON.parse(o.extra).email,order_items:[{name:i.name,sku:i.sku,units:i.q,selling_price:i.price}]}
  for(const [side,addr] of [['pickup',a],['shipping',w]])for(const [k,v] of Object.entries({customer_name:addr.name,address:addr.street,city:addr.city,state:addr.state,country:'India',pincode:addr.pin,phone:addr.phone}))payload[side+'_'+k]=v
  for(const k of dims)payload[k]=Number(b[k])
  return (await call('orders/create/return',payload)).shipment_id
 })
 const awb=await once('awb',async()=>{const v=await call('courier/assign/awb',{shipment_id:shipment,is_return:1});return v.response?.data?.awb_code})
 const confirmation=await once('pickup',async()=>{const v=await call('courier/generate/pickup',{shipment_id:[shipment]});return Number(v.pickup_status)===1&&v.response?.pickup_token_number||Number(v.pickup_status)===1&&awb})
 r.status='Pickup booked';r.pickup='Shiprocket '+awb+' · '+confirmation
}
export async function refundPayment({o,x,env,check,upstream}){
 const ref=x.refund
 check(env.RAZORPAY_KEY_SECRET&&env.RAZORPAY_KEY_ID&&x.payment==='Paid'&&/^pay_[A-Za-z0-9]+$/.test(x.paymentId)&&ref&&['Due','Pending'].includes(ref.status),'No eligible online payment')
 const headers={Authorization:'Basic '+btoa(env.RAZORPAY_KEY_ID+':'+env.RAZORPAY_KEY_SECRET),'Content-Type':'application/json','X-Refund-Idempotency':o.id}
 const base='https://api.razorpay.com/v1/'
 const result=ref.reference?await upstream(base+'refunds/'+encodeURIComponent(ref.reference),{headers}):await upstream(base+'payments/'+x.paymentId+'/refund',{headers,method:'POST',body:JSON.stringify({amount:ref.amount*100,speed:'normal',notes:{order:o.id}})})
 check(result.payment_id===x.paymentId&&result.amount===ref.amount*100&&result.currency==='INR'&&result.id,'Refund verification failed',409)
 ref.reference=result.id;ref.at=Date.now()
 ref.status=result.status==='processed'?'Processed':result.status==='failed'?'Needs review':'Pending'
}
