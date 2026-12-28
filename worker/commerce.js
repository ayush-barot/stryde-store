import {pushPublic,reverseShipment,refundPayment} from './operations.js'
// The adapter supplies db, validated identity and request-scoped helpers.
export function business({hook=false,ops:channels,db,query,env,uid,admin,user,check,json,valid,address,shoes}){
 const now=Date.now(),random=()=>crypto.randomUUID()
 const all=async(sql,...a)=>(await query(sql,...a).all()).results
 const one=(sql,...a)=>query(sql,...a).first()
 const bump=(kind,info,id=random(),actor=uid)=>query('INSERT INTO events VALUES(?,?,?,?,?)',id,actor,now,kind,JSON.stringify(info))
 const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max
 function clean(x,max=100){
  const s=String(x??'').trim()
  check(s.length<=max&&!/[<>\x00-\x08]/.test(s),'Invalid text or field length')
  return s
 }
 function url(x){
  if(!x)return ''
  const s=clean(x,500)
  check(/^https:\/\/[a-z0-9.-]+\/[\w/%.+?&=:@~-]+$/i.test(s),'Supply a public HTTPS media URL')
  return s
 }
 const cfg=async()=>Object.fromEntries((await all('SELECT * FROM settings')).map(r=>[r.k,JSON.parse(r.value)]))
 const online=!!(env.RAZORPAY_KEY_ID&&env.RAZORPAY_KEY_SECRET)
 const item=(c,j)=>c[j]||{price:shoes[j-3]?.[3],name:shoes[j-3]?.[1]}
 const available=p=>p?.verified&&!p.hidden&&(!p.release||p.release<=now)
 function zone(c,pin){
  const z=c.shop?.zones.find(x=>x.pin===pin)
  check(z,'Delivery is not available for this PIN yet.',409)
  return z
 }
 async function quote(b,c){
  check(Array.isArray(b.items)&&b.items.length&&b.items.length<=25,'Check your bag')
  const shipping=zone(c,b.address?.pin),seen=new Set()
  const stock=Object.fromEntries((await all('SELECT * FROM stock')).map(x=>[x.sku,x.qty]))
  const items=b.items.map(({j,s,q})=>{
   const key=j+'-'+s,p=item(c,j)
   check(valid(j,s)&&integer(q,1,10)&&!seen.has(key),'Check size or quantity')
   check(available(p)&&stock[key]>=q,'Unverified pair, upcoming release or insufficient stock.',409)
   seen.add(key)
   return {j,s,q,name:p.name,price:p.price,sku:p.sku}
  })
  const subtotal=items.reduce((n,x)=>n+x.q*x.price,0),shop=c.shop
  const code=clean(b.code,24).toUpperCase()
  if(code)check(code===shop.code&&shop.expiry>now&&subtotal>=shop.minimum,'Offer invalid, expired or below minimum spend.')
  const discount=code?Math.floor(subtotal*shop.percent/100):0
  const total=subtotal-discount+shipping.fee
  return {items,subtotal,discount,code,total,shipping,tax:Math.round((subtotal-discount)*shop.tax/(100+shop.tax)),seller:shop.seller,contact:shop.contact}
 }
 const set=(k,v)=>query('INSERT INTO settings VALUES(?,?) ON CONFLICT(k) DO UPDATE SET value=excluded.value',String(k),JSON.stringify(v))
 const upstream=async(u,o)=>{
  const r=await fetch(u,{...o,signal:AbortSignal.timeout(8000)})
  check(r.ok,'Provider unavailable. Please retry later.',502)
  return r.json()
 }
 const razor=(path,body)=>upstream('https://api.razorpay.com/v1/payment_links'+path,{method:body?'POST':'GET',headers:{Authorization:'Basic '+btoa(env.RAZORPAY_KEY_ID+':'+env.RAZORPAY_KEY_SECRET),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})
 async function notice(o,extra,label){
  if(!extra.optIn)return
  const id=o.id+'-'+o.revision+'-'+label.replace(/[^a-z0-9]/gi,'')
  const text='STRYDE order '+o.id+' · '+label+' · INR '+o.total+'. Check My orders for details.'
  for(const mode of ['email','sms']){
   if(mode==='email'&&!(env.RESEND_KEY&&env.MAIL_FROM)||mode==='sms'&&!(env.TWILIO_SID&&env.TWILIO_TOKEN&&env.SMS_FROM))continue
   try{
    await query('INSERT INTO deliveries VALUES(?,?)',mode+id,'sending').run()
    try{
     if(mode==='email')await upstream('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_KEY,'Content-Type':'application/json','Idempotency-Key':id},body:JSON.stringify({from:env.MAIL_FROM,to:extra.email,subject:'STRYDE · '+label,text:label==='Order placed'?text+'\n'+JSON.parse(o.items).map(i=>i.name+' UK '+i.s+' × '+i.q+' INR '+i.price*i.q).join('\n')+'\nShipping INR '+extra.shipping.fee+' · Discount INR '+extra.discount+' · Included item tax INR '+extra.tax+'\n'+extra.seller+' · '+extra.contact+'\nOpen My orders to save your invoice.':text})})
     else await upstream('https://api.twilio.com/2010-04-01/Accounts/'+env.TWILIO_SID+'/Messages.json',{method:'POST',headers:{Authorization:'Basic '+btoa(env.TWILIO_SID+':'+env.TWILIO_TOKEN)},body:new URLSearchParams({From:env.SMS_FROM,To:'+91'+JSON.parse(o.address).phone,Body:text})})
     await query("UPDATE deliveries SET status='accepted' WHERE id=?",mode+id).run()
    }catch{await query("UPDATE deliveries SET status='failed' WHERE id=?",mode+id).run()}
   }catch{}
  }
 }
 async function checkout(b){
  check(typeof b.id==='string'&&/^[a-f0-9-]{36}$/.test(b.id),'Invalid checkout reference')
  if(await one('SELECT id FROM orders WHERE uid=? AND id=?',uid,b.id))return json({id:b.id})
  const ship=address(b.address),c=await cfg(),q=await quote({...b,address:ship},c)
  const prepaid=b.method==='online'
  check(prepaid?online:q.shipping.cod,'Payment option unavailable')
  check(b.total===q.total,'Total changed. Refresh checkout.',409)
  const {items,total,...rest}=q
  const extra={...rest,payment:prepaid?'Pending':'COD',email:user.email,optIn:b.optIn===true}
  const ops=items.map(x=>query('UPDATE stock SET qty=qty-? WHERE sku=?',x.q,x.j+'-'+x.s))
  // Force a transaction rollback if a verified listing or delivery rule changed after quoting.
  for(const k of ['shop',...new Set(items.map(i=>String(i.j)))]){
   ops.push(query('INSERT INTO stock(sku,qty) SELECT ?, -1 WHERE NOT EXISTS(SELECT 1 FROM settings WHERE k=? AND value=?)','guard',k,JSON.stringify(c[k])))
  }
  const o={id:b.id,total,items:JSON.stringify(items),address:JSON.stringify(ship),revision:0}
  ops.push(query('INSERT INTO orders(id,uid,created,items,total,address,history,extra) VALUES(?,?,?,?,?,?,?,?)',b.id,uid,now,JSON.stringify(items),total,o.address,JSON.stringify([now]),JSON.stringify(extra)),
   query("INSERT INTO members(uid,profile) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET profile=excluded.profile,cart=CASE WHEN ?=1 THEN members.cart ELSE '[]' END",uid,o.address,b.direct===true?1:0),bump('Placed',{id:b.id,total}))
  try{await db.batch(ops)}catch(err){
   if(await one('SELECT id FROM orders WHERE uid=? AND id=?',uid,b.id))return json({id:b.id})
   if(/constraint/i.test(String(err)))throw json({error:'Inventory changed. Refresh your bag.'},409)
   throw err
  }
  await notice(o,extra,'Order placed')
  return json({id:b.id,total},201)
 }
 async function transition(b){
  const o=await one('SELECT * FROM orders WHERE id=?',b.id)
  check(o&&(admin||o.uid===uid),'Order unavailable',404)
  const items=JSON.parse(o.items),h=JSON.parse(o.history),x=JSON.parse(o.extra),task=b.task
  if(b.revision!==undefined)check(o.revision===b.revision,'Order updated. Refresh first.',409)
  const ops=[],staff=()=>check(admin,'Admin only',403)
  let stage=o.stage,tracking=o.tracking,label=task
  check(!x.cancelled||['refund','payRefund'].includes(task),'Already cancelled',409)
  const release=(i,s=i.s)=>query('UPDATE stock SET qty=qty+? WHERE sku=?',i.q,i.j+'-'+s)
  if(task==='cancel'){
   check(stage<2&&!x.link&&!x.reserving,'Cannot cancel after dispatch or with an active payment link.',409)
   x.cancelled=now;ops.push(...items.map(i=>release(i)))
   if(x.payment==='Paid')x.refund={amount:o.total,status:'Due'}
  }else if(task==='payment'){
   check(online&&x.payment==='Pending'&&(uid===o.uid||admin&&x.link),'Payment not pending')
   if(!x.link&&!x.reserving){
    x.reserving=true
    const lock=await query('UPDATE orders SET extra=?,revision=revision+1 WHERE id=? AND revision=?',JSON.stringify(x),o.id,o.revision).run()
    check(lock.meta.changes===1,'Order already changed',409);o.revision++
   }
   let link=x.link?await razor('/'+x.link):(await razor('?reference_id='+o.id)).payment_links?.find(l=>l.reference_id===o.id)
   if(!link)link=await razor('',{amount:o.total*100,currency:'INR',reference_id:o.id,description:'STRYDE '+o.id,expire_by:Math.floor(now/1000)+1800})
   check(link.reference_id===o.id&&link.currency==='INR'&&link.amount===o.total*100,'Unmatched payment',409)
   delete x.reserving
   if(link.status==='paid'&&link.amount_paid===link.amount){x.payment='Paid';x.receipt=link.id;x.paymentId=link.payments?.find(p=>p.status==='captured'||p.status==='paid')?.payment_id||link.payments?.[0]?.payment_id;delete x.link;label='Payment received'}
   else if(['expired','cancelled'].includes(link.status)){x.cancelled=now;ops.push(...items.map(i=>release(i)));label='Payment expired'}
   else{
    check(/^https:\/\//.test(link.short_url),'Cannot open payment')
    if(x.link)return json({url:link.short_url})
    x.link=link.id;x.url=link.short_url
   }
  }else if(task==='advance'||task==='carrier'){
   if(task==='advance')staff()
   check(stage===b.stage&&stage<4&&x.payment!=='Pending','Refresh order status or confirm payment',409)
   if(task==='carrier'){
    check(env.SHIPROCKET_TOKEN&&stage>=2,'Courier sync unavailable')
    if(!hook&&x.synced&&now-x.synced<60000)return json({ok:true})
    x.synced=now
    const awb=tracking.split(/\s+/).pop()
    const data=(await upstream('https://apiv2.shiprocket.in/v1/external/courier/track/awb/'+encodeURIComponent(awb),{headers:{Authorization:'Bearer '+env.SHIPROCKET_TOKEN}})).tracking_data?.shipment_track?.[0]
    check(data&&String(data.awb_code)===awb,'No courier update')
    x.carrier=clean(data.current_status);x.eta=clean(data.edd)
    const next=/^delivered$/i.test(x.carrier)?4:/out for delivery/i.test(x.carrier)?3:stage
    if(next===stage&&JSON.parse(o.extra).carrier===x.carrier){
     await query('UPDATE orders SET extra=? WHERE id=? AND revision=?',JSON.stringify(x),o.id,o.revision).run()
     return json({ok:true})
    }
    while(stage<next){stage++;h.push(now)}
    label=x.carrier
   }else{
    if(stage===1){tracking=clean(b.tracking);check(tracking.length>=3,'Enter courier and tracking number')}
    stage++;h.push(now);label=['','Packed','Shipped','Out for delivery','Delivered'][stage]
   }
  }else if(task==='request'){
   check(!x.parent&&stage===4&&!x.request&&now-h[4]<=14*86400000,'Return unavailable')
   const i=items[b.index];check(i&&integer(b.index,0,items.length-1)&&clean(b.reason,300).length>=4,'Choose item and reason')
   if(b.size){
    check(valid(i.j,b.size)&&i.s!==b.size&&available(item(await cfg(),i.j)),'Invalid exchange size')
    const k=i.j+'-'+b.size
    check((await one('SELECT qty FROM stock WHERE sku=?',k))?.qty>=i.q,'Size unavailable')
    ops.push(query('UPDATE stock SET qty=qty-? WHERE sku=?',i.q,k))
   }
   x.request={index:b.index,size:b.size||0,reason:clean(b.reason,300),status:'Requested',at:now}
  }else if(task==='pickup'){
   staff()
   const r=x.request;check(r?.status==='Requested','Request already handled')
   await reverseShipment({o,r,i:items[r.index],env,query,check,upstream,b});label=r.status
  }else if(task==='resolve'){
   staff()
   const r=x.request,i=items[r?.index]
   check(i&&['Requested','Pickup booked','Inspecting'].includes(r.status),'No open request')
   if(b.reject){r.status='Rejected';if(r.size)ops.push(release(i,r.size))}
   else if(r.status==='Requested'){r.pickup=clean(b.reference);check(r.pickup.length>2,'Pickup reference required');r.status='Pickup booked'}
   else if(r.status==='Pickup booked')r.status='Inspecting'
   else{
    r.status='Accepted'
    if(r.size){
     r.replacement=random()
     ops.push(query('INSERT INTO orders(id,uid,created,items,total,address,history,extra) VALUES(?,?,?,?,?,?,?,?)',r.replacement,o.uid,now,JSON.stringify([{...i,s:r.size,price:0}]),0,o.address,JSON.stringify([now]),JSON.stringify({parent:o.id,payment:'Exchange',email:x.email,optIn:x.optIn})))
    }else x.refund={amount:Math.round(i.q*i.price*(1-(x.discount||0)/(x.subtotal||o.total||1))),status:'Due'}
   }
   label=r.status
  }else if(task==='payRefund'){
   staff()
   await refundPayment({o,x,env,check,upstream});label='Refund '+x.refund.status
  }else if(task==='refund'){
   staff();check(!(x.payment==='Paid'&&x.paymentId)&&x.refund?.status==='Due'&&clean(b.reference).length>=4,'Enter external refund reference')
   x.refund={...x.refund,status:'Recorded',reference:clean(b.reference),at:now}
  }else check(false,'Invalid operation')
  ops.push(query("INSERT INTO stock(sku,qty) SELECT 'guard',-1 WHERE NOT EXISTS(SELECT 1 FROM orders WHERE id=? AND revision=?)",o.id,o.revision))
  ops.push(bump(label,{id:o.id},o.id+'-'+o.revision),query('UPDATE orders SET stage=?,tracking=?,history=?,extra=?,revision=revision+1 WHERE id=? AND revision=?',stage,tracking,JSON.stringify(h),JSON.stringify(x),o.id,o.revision))
  try{await db.batch(ops)}catch{throw json({error:'Order changed. Refresh and retry.'},409)}
  await notice(o,x,label);await channels.notify(o.uid).catch(()=>{})
  return json({ok:true,url:x.link?x.url:undefined})
 }
 async function read(path){
  if(path==='catalog'){
   const c=await cfg(),shop=c.shop||{}
   delete c.shop
   const offer=shop.publicOffer&&shop.code&&shop.percent&&shop.expiry>now?{code:shop.code,percent:shop.percent,minimum:shop.minimum,expiry:shop.expiry}:null
   return json({offer,pickup:!!(env.SHIPROCKET_TOKEN&&env.RETURN_WAREHOUSE),push:pushPublic(env),products:c,contact:shop.contact,seller:shop.seller,carrier:!!env.SHIPROCKET_TOKEN,online})
  }
  if(path==='reviews')return json(await all('SELECT j,stars,fit,body,photo FROM feedback WHERE approved=1 LIMIT 500'))
  if(path==='inbox'){
   check(uid,'Sign in',401)
   const watches=await all('SELECT * FROM watches WHERE uid=?',uid),c=await cfg()
   const stock=await all('SELECT * FROM stock WHERE qty>0')
   return json(watches.map(({uid,...w})=>({...w,active:available(c[w.j])&&(w.kind==='Price'?c[w.j].price<w.price:w.kind==='Drop'||stock.some(r=>r.sku===w.j+'-'+w.size))})))
  }
  if(path==='dashboard'){
   check(admin,'Admin only',403)
   const c=await cfg()
   return json({shop:c.shop,events:await all("SELECT at,kind,info FROM events WHERE kind NOT IN ('View','Bag','Checkout') ORDER BY at DESC LIMIT 60"),counts:await all('SELECT kind,count(*) AS n FROM events GROUP BY kind'),reviews:await all('SELECT rowid AS id,* FROM feedback WHERE approved=0'),notifications:await all('SELECT status,count(*) AS n FROM deliveries GROUP BY status')})
  }
 }
 async function write(path,b){
  if(path==='checkout')return checkout(b)
  if(path==='quote')return json(await quote(b,await cfg()))
  if(path==='transition'||path==='advance')return transition(path==='advance'?{...b,task:'advance'}:b)
  if(path==='event'){
   check(['View','Bag','Checkout'].includes(b.kind),'Invalid event')
   await bump(b.kind,{}).run();return json({})
  }
  if(path==='cart'||path==='book'){
   const a=b.value;check(Array.isArray(a)&&a.length<=(path==='cart'?25:8),'List too long')
   const value=a.map(i=>{
    if(path==='book')return {...address(i),label:clean(i.label,24)}
    check((valid(i.j,i.s)||integer(i.j,0,2)&&integer(i.s,1,15))&&integer(i.q,1,10),'Invalid cart')
    return {j:i.j,s:i.s,q:i.q}
   })
   await query('INSERT INTO members(uid,'+path+') VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET '+path+'=excluded.'+path,uid,JSON.stringify(value)).run()
   return json(value)
  }
  if(path==='watch'){
   check(integer(b.j,3,99999)&&['Price','Drop','Stock'].includes(b.kind)&&(!b.size||valid(b.j,b.size)),'Invalid alert')
   const args=[uid,b.j,b.kind,b.size||0]
   if(b.remove)await query('DELETE FROM watches WHERE uid=? AND j=? AND kind=? AND size=?',...args).run()
   else await query('INSERT OR REPLACE INTO watches(uid,j,kind,size,price) VALUES(?,?,?,?,?)',...args,item(await cfg(),b.j).price).run()
   return json({})
  }
  if(path==='review'){
   const o=await one('SELECT items FROM orders WHERE id=? AND stage=4 AND uid=?',b.id,uid)
   check(o&&JSON.parse(o.items).some(i=>i.j===b.j)&&integer(b.stars,1,5)&&clean(b.body,700).length>=3,'Delivered purchases only. Add a review.')
   await query('INSERT OR REPLACE INTO feedback(uid,j,stars,fit,body,photo) VALUES(?,?,?,?,?,?)',uid,b.j,b.stars,clean(b.fit,32),clean(b.body,700),url(b.photo)).run()
   return json({})
  }
  check(admin,'Admin only',403)
  if(path==='intake'){
   check(Array.isArray(b.items)&&b.items.length>0&&b.items.length<=80,'Expected 1–80 updates')
   const c=await cfg(),seen=new Set(),ops=[]
   for(const {j,s,qty,sku,previous} of b.items){
    const key=j+'-'+s
    check(valid(j,s)&&!seen.has(key)&&/^[a-z0-9_.-]+$/i.test(sku)&&sku===(c[j]?.sku||shoes[j-3]?.[8].sku)&&integer(previous,0,9999)&&integer(qty,0,9999),'Invalid stock row')
    seen.add(key)
    ops.push(query('INSERT INTO stock(sku,qty) VALUES(?,?) ON CONFLICT(sku) DO UPDATE SET qty=CASE WHEN stock.qty=? THEN excluded.qty ELSE -1 END',key,qty,previous))
   }
   try{await db.batch([...ops,bump('Stock import',{updates:seen.size})])}catch{throw json({error:'Inventory changed. Download a fresh stock sheet.'},409)}
   for(const id of new Set(b.items.map(i=>i.j)))await channels.alerts(id).catch(()=>{})
   return json({ok:true})
  }
  if(path==='moderate'){
   await query(b.approve?'UPDATE feedback SET approved=1 WHERE rowid=?':'DELETE FROM feedback WHERE rowid=?',b.id).run();return json({})
  }
  if(path==='shop'){
   const zones=b.zones.map(z=>{
    check(/^[1-9]\d{5}$/.test(z.pin)&&integer(z.fee,0,5000)&&integer(z.days,1,45),'Invalid PIN, fee or days')
    return {pin:z.pin,fee:z.fee,days:z.days,cod:z.cod===true}
   })
   const shop={publicOffer:b.publicOffer===true,seller:clean(b.seller,200),contact:clean(b.contact),zones,code:clean(b.code,24).toUpperCase(),expiry:b.expiry,minimum:b.minimum,percent:b.percent,tax:b.tax}
   check(shop.seller&&shop.contact&&integer(shop.minimum,0,1000000)&&integer(shop.percent,0,90)&&integer(shop.tax,0,100),'Check seller, taxes and offer')
   await db.batch([set('shop',shop),bump('Store settings',{})]);return json(shop)
  }
  if(path==='product'){
   const c=await cfg(),j=b.j
   check(integer(j,3,99999)&&(j<=shoes.length+3||c[j-1])&&integer(b.price,1,1000000)&&integer(b.mrp,b.price,1000000),'Check prices and product ID')
   const frames=b.spin??c[j]?.spin??[]
   check(Array.isArray(frames)&&frames.length<=72,'Supply a list of up to 72 photo URLs')
   const spin=frames.map(url)
   check(!spin.length||(spin.length>=12&&spin.length<=72&&spin.every(Boolean)&&new Set(spin).size===spin.length),'Use 12–72 unique HTTPS frames in turntable order')
   const p={spin,name:clean(b.name),tone:clean(b.tone),sku:clean(b.sku,50),fit:clean(b.fit,500),care:clean(b.care,400),family:clean(b.family),media:b.media.map(url).slice(0,8),model:url(b.model),release:Number(b.release)||0,price:b.price,mrp:b.mrp,verified:b.verified===true,hidden:b.hidden===true,match:Number(b.match)||0}
   check(p.name&&p.tone&&/^[a-z0-9_.-]+$/i.test(p.sku)&&(j<=shoes.length+2||p.media.length)&&(!p.match||p.match!==j&&integer(p.match,3,99999)&&item(c,p.match).name),'Add model, SKU, colour, photo and valid matching item')
   check(!Object.entries(c).some(([id,v])=>+id!==j&&v.sku===p.sku)&&!shoes.some((v,i)=>i+3!==j&&v[8].sku===p.sku),'SKU already used')
   const prior=c[j]?.sku||shoes[j-3]?.[8].sku
   if(prior&&prior!==p.sku)check(!(await one("SELECT sku FROM stock WHERE qty>0 AND sku LIKE ?",j+'-%'))&&!await one("SELECT id FROM orders WHERE items LIKE ?",'%"j":'+j+',%'),'Create a new product for this SKU to preserve order history.')
   await db.batch([set(j,p),bump('Product saved',{j,verified:p.verified,price:p.price})]);await channels.alerts(j).catch(()=>{});return json(p)
  }
 }
 async function expire(){
  const pending=await all("SELECT * FROM orders WHERE stage=0 AND created<? AND json_extract(extra,'$.payment')='Pending' AND json_extract(extra,'$.cancelled') IS NULL AND json_extract(extra,'$.link') IS NULL AND json_extract(extra,'$.reserving') IS NULL LIMIT 8",now-1800000)
  for(const o of pending){
   const x=JSON.parse(o.extra);x.cancelled=now;x.payment='Reservation expired'
   const guard=query("INSERT INTO stock(sku,qty) SELECT 'guard',-1 WHERE NOT EXISTS(SELECT 1 FROM orders WHERE id=? AND revision=?)",o.id,o.revision)
   const restore=JSON.parse(o.items).map(i=>query('UPDATE stock SET qty=qty+? WHERE sku=?',i.q,i.j+'-'+i.s))
   try{await db.batch([guard,...restore,query('UPDATE orders SET extra=?,revision=revision+1 WHERE id=?',JSON.stringify(x),o.id),bump('Expired',{id:o.id},o.id+'-'+o.revision,o.uid)])}catch{}
  }
 }
 return {read,write,expire,zone:async pin=>zone(await cfg(),pin),bump}
}
