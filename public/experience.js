// Official conversion tables linked beside the measurements. Keep suggested fit separate from available inventory.
function fitRows(j){
 const rows=[]
 if(j<23){
 const eu=[38,38.5,39,40,40.5,41,42,42.5,43,44,44.5,45,45.5,46,47,47.5]
 const inches=[9.1875,9.3125,9.5,9.6875,9.8125,10,10.1875,10.3125,10.5,10.6875,10.8125,11,11.1875,11.3125,11.5,11.6875]
 eu.forEach((e,i)=>rows.push([i<3?5+i/2:4.5+i/2,5.5+i/2,e,Math.round(inches[i]*25.4)/10]))
 }else if(j<33){
 const eu=[36,36.5,37,37.5,38,38.5,39,40,40.5,41,42,42.5,43,44,44.5,45,46,46.5,47]
 eu.forEach((e,i)=>{if(j===30?i<=10:i>=4)rows.push([3+i/2,(j===30?5.5:4)+i/2,j===30&&!i?35.5:e,22+i/2])})
 }else if(j<=42){
 const lengths=[22.5,22.9,23.3,23.8,24.2,24.6,25,25.5,25.9,26.3,26.7,27.1,27.6,28,28.4,28.8,29.3,29.7,30.1]
 lengths.forEach((cm,i)=>{if(j===38?i<=8:i>=2){const k=110+2*i;rows.push([4+i/2,(j===38?5:4.5)+i/2,Math.floor(k/3)+['','⅓','⅔'][k%3],cm])}})
 }
 return rows
}
function fitPanel(j){
 const rows=fitRows(j),p=product(j)
 if(!rows.length)return
 const tip=p.fit||(j===3?'Nike recommends half a size down for this Air Force 1.':j===33?'adidas recommends your usual size for the Samba OG.':'Use this brand chart as a starting point. Check the label for this edition.')
 const guide=j<23?'https://www.nike.com/gb/size-fit/mens-footwear':j<33?'https://au.puma.com/au/en/help/size-guide':'https://support.dtb.adidas.com/static-content/size-charts/en_GB/footwear/size-shoes.html'
 const table=rows.map(([uk,us,eu,cm],i)=>'<tr data-fit="'+i+'"><td>'+uk+'</td><td>'+us+'</td><td>'+eu+'</td><td>'+cm+'</td></tr>').join('')
 $('#choices').insertAdjacentHTML('beforebegin','<details class="footGuide"><summary>Find my size · UK / US / EU</summary><p>'+E(tip)+'</p><label>Longer foot, heel to toe (cm)<input type="number" step=".1" min="18" max="36" inputmode="decimal" id="footCm" placeholder="e.g. 26.5"></label><output id="suggestion" aria-live="polite"></output><div><table><thead><tr><th>UK</th><th>US '+([30,38].includes(j)?'W':'M')+'</th><th>EU</th><th>cm</th></tr></thead><tbody>'+table+'</tbody></table></div><small>Approximate lengths. Sizes in the chart may not be stocked. <a target="_blank" rel="noopener" href="'+guide+'">Brand guide</a></small></details>')
 $('#footCm').oninput=e=>{
 const cm=Number(e.target.value),base=rows.findIndex(r=>r[3]>=cm)
 const n=base-(j===3&&!p.fit?1:0)
 document.querySelectorAll('[data-fit]').forEach((tr,i)=>tr.classList.toggle('recommended',i===n&&cm>=rows[0][3]))
 const r=rows[n]
 $('#suggestion').textContent=!cm?'':!r||cm<rows[0][3]?'Outside this chart. Check the brand guide.':'Try UK '+r[0]+' · US '+r[1]+' · EU '+r[2]+(live(j)&&stock[j+'-'+r[0]]?' · In stock':' · Unavailable here')
 }
}
async function tickets(){
 if(!me?.email)return auth()
 const replies=await api('tickets')
 page('Customer care',strip('Support inbox','Replies appear here in your account.')+(me.admin?'':action('compose','New request'))+(replies.map((t,n)=>'<div class="bill"><small>'+date(t.created)+' · #'+t.id.slice(0,8)+'</small><strong>'+E(t.topic)+'</strong><p>'+E(t.body)+'</p>'+(t.reply?'<p>STRYDE · '+E(t.reply)+'</p><small>'+date(t.answered)+'</small>':me.admin?action('respond'+n,'Reply'):'<small>Awaiting reply</small>')+'</div>').join('')||'<p>Your inbox is empty.</p>')+B('My profile','profile'))
 click('compose',()=>{
  page('New request','<form class="stack">'+select('Topic','topic',['Product & fit','Order','Delivery','Return or refund','Privacy request','Other'].map(k=>[k,k]))+area('Question or order reference','body','')+'<small>Do not include passwords or payment details.</small>'+submit('Send to store')+'</form>')
  form(async b=>{await api('ticket',b);await tickets()})
 })
 if(me.admin)replies.forEach((t,n)=>click('respond'+n,()=>{
 page('Reply to customer','<p>'+E(t.body)+'</p><form class="stack">'+area('Reply','reply','')+submit('Send reply')+'</form>')
 form(async b=>{await api('ticket',{id:t.id,reply:b.reply});await tickets()})
 }))
}
async function readiness(){
 const report=await api('readiness')
 page('Store health',strip('Operations','Provider checks show configuration, not live settlement.')+Object.entries(report).map(([k,v])=>'<div class="panelrow">'+E(k)+'<strong>'+E(typeof v==='boolean'?v?'Configured':'Missing':v)+'</strong></div>').join('')+B('Customer care','tickets')+B('Admin panel','admin'))
}
function enablePush(){
 if(!catalog.push||!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))return
 const node=$('#alertsDevice')
 if(!node)return
 node.innerHTML=action('switchPush','Enable notifications on this device')+'<small>Size, price, order and support updates. On iPhone, open the store from your Home Screen.</small>'
 let sub
 const registration=navigator.serviceWorker.register('/store-sw.js').then(()=>navigator.serviceWorker.ready)
 registration.then(reg=>reg.pushManager.getSubscription()).then(s=>{sub=s;if(s&&node.isConnected)$('#switchPush').textContent='Disable notifications on this device'}).catch(()=>{node.textContent='Device alerts unavailable. Your inbox still works.'})
 click('switchPush',async()=>{
  if(sub){
   await api('device',{endpoint:sub.endpoint,remove:true});await sub.unsubscribe();sub=null
   $('#switchPush').textContent='Enable notifications on this device';return
  }
  if(await Notification.requestPermission()!=='granted')return warn('Notifications are off. Use your inbox instead.')
  const key=Uint8Array.from(atob(catalog.push.replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0))
  const reg=await registration
  sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
  try{await api('device',{endpoint:sub.endpoint})}catch(e){await sub.unsubscribe();sub=null;throw e}
  $('#switchPush').textContent='Disable notifications on this device'
 })
}
function look(j){
 const sport=qe[j][8].sport
 const idea=sport==='Running'?['Lightweight running socks','Breathable cap','Reflective waist belt']:sport.includes('asketball')?['Cushioned crew socks','Mesh shorts','Court bag']:j===23?['Fine rib socks','Straight-leg jeans','Track jacket']:['Ribbed crew socks','Relaxed denim','Canvas tote']
 return '<details class="footGuide"><summary>Complete the look</summary><p>'+idea.join(' · ')+'</p><small>Styling ideas only. Accessories are not included.</small></details>'
}
