// Keep the archive usable even when all pairs are still previews.
const params=new URLSearchParams(location.search)
let sharedIds=params.has('list')?params.get('list').split('.').slice(0,500).map(Number):null
if(params.get('view')==='360')params.set('view','angles')
const filters=['query','sort','bySize','byTone','limit','angleFilter']
const control=id=>document.getElementById(id)
const visiblePair=j=>Number.isInteger(j)&&j>=3&&qe[j]?.[8]&&!qe[j][8].hidden
const markdown=j=>{const p=product(j);return p.mrp>p.price?Math.floor(100*(p.mrp-p.price)/p.mrp):0}
const scoreFor=j=>{
 const rs=reviews.filter(r=>r.j===j)
 return rs.length?Number((rs.reduce((s,r)=>s+r.stars,0)/rs.length).toFixed(1)):0
}
$('#sort').insertAdjacentHTML('beforeend',options([['saving','Best discount'],['rating','Top rated'],['available','In stock first']]))
$('#query').placeholder='Brand, model, colour or SKU'
$('#moreFilters').insertAdjacentHTML('afterend',`
 <div id="shopTools">
 <button id="toggleFilters" aria-expanded="false" aria-controls="fineTune"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 7h6m4 0h10M2 17h12m4 0h4"/><circle cx="10" cy="7" r="2"/><circle cx="16" cy="17" r="2"/></svg> Filters<span id="filterCount"></span></button>
 <button id="finder">Find my pair</button>
 <button id="historyPairs">Recently viewed</button>
 <button id="shareList">Share wishlist</button>
 </div>
 <div id="fineTune" hidden>
 <select hidden id="angleFilter"><option value=""></option><option value="angles">All angles</option><option value="gallery">Photo gallery</option></select>
 </div><div id="activeFilters"></div><div id="promo"></div>`)
const tools=$('#shopTools'),fine=$('#fineTune')
tools.append($('#drops'),$('#help'))
fine.prepend($('#bySize'),$('#byTone'))
$('#moreFilters').remove()
$('#toggleFilters').onclick=()=>{
 fine.hidden=!fine.hidden
 $('#toggleFilters').setAttribute('aria-expanded',!fine.hidden)
}

$('#resetFilters').addEventListener('click',()=>{
 sharedIds=null
 $('#angleFilter').value=''
 if(params.has('list'))history.replaceState(null,'',location.pathname)
},true)
function setupFilters(){
 rangeControls()
 if(['angles','gallery'].includes(params.get('view')))$('#angleFilter').value=params.get('view')
 tools.querySelector('#likedOnly')||tools.querySelector('#historyPairs').before($('#likedOnly'))
 fine.append($('#limit'),$('#activeFilters'))
 $('#cut').remove()
 const bar=$('.filters'),departments=$('#departments'),feedback=$('.feedback')
 bar.before(departments)
 tools.insertAdjacentHTML('beforeend','<details id="moreShop"><summary>More <svg width="12" height="8" viewBox="0 0 12 8" fill="none"><path d="M1 1l5 5 5-5" stroke="currentColor" stroke-width="1.7"/></svg></summary><div id="moreOptions"></div></details>')
 const menu=$('#moreShop'),optionsBox=$('#moreOptions')
 for(const id of ['finder','likedOnly','historyPairs','shareList','drops','help'])optionsBox.append(control(id))
 optionsBox.addEventListener('click',e=>{if(e.target.closest('button'))menu.open=false})
 document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false})
 menu.onkeydown=e=>{if(e.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}}
 bar.append(tools)
 const small=matchMedia('(max-width:720px)'),tablet=matchMedia('(max-width:1120px)')
 function arrange(){
  $("#query").placeholder=small.matches?"Search":"Brand, model, colour or SKU"
  const brand=$('#allBrands'),sort=$('#sort')
  if(small.matches)fine.prepend(brand,sort)
  else bar.querySelector('.queries').append(brand,sort)
  if(tablet.matches)fine.append(feedback)
  else departments.append(feedback)
  if(small.matches)fine.prepend($('#audience'))
  else departments.children[0].after($('#audience'))
 }
 small.addEventListener('change',arrange)
 tablet.addEventListener('change',arrange)
 arrange()
 $('#refine')?.remove()
}
function restoreCollection(){
 if(sharedIds)sharedIds=[...new Set(sharedIds.filter(visiblePair))]
 $('#promo').innerHTML=offerText()
 $('.feedback span').textContent=nc.some(r=>badge(r[8].k+3)==='In stock')?'Delivery by PIN · India':'Preview catalogue · No stock released'
}
function shopMatch(j){
 const type=photoFilter
 if(type==='angles'&&!hasSpin(j))return false
 if(type==='gallery'&&hasSpin(j)&&!qe[j][8].images)return false
 return !sharedIds||sharedIds.includes(j)
}
function rank(rows){
 const mode=$('#sort').value
 // Start the unfiltered grid with one pair from each matching brand.
 if(!mode&&$i==='All'&&!$('#query').value){
  if(audience)rows.sort((a,b)=>Number(b[8].cut===audience)-Number(a[8].cut===audience))
  const seen=new Set(),first=[],rest=[]
  for(const row of rows){
   const bucket=seen.has(row[0])?rest:first
   bucket.push(row);seen.add(row[0])
  }
  rows.splice(0,rows.length,...first,...rest)
 }
 const weight=mode==='saving'?markdown:mode==='rating'?scoreFor:mode==='available'?j=>Number(badge(j)==='In stock'):null
 if(weight)rows.sort((a,b)=>weight(b[8].k+3)-weight(a[8].k+3)||a[8].k-b[8].k)
}
function decorate(){
 const active=filters.filter(id=>control(id).value&&id!=='sort')
 const total=active.length+Number(!!sharedIds)+Number($i!=='All')+Number(!!audience)
 $('#filterCount').textContent=total||''
 $('#activeFilters').innerHTML=(sharedIds?'<button data-clear="list">Shared wishlist ×</button>':'')+active.map(id=>{
 const field=control(id)
 return '<button data-clear="'+id+'">'+E(field.selectedOptions?.[0]?.textContent||field.value)+' ×</button>'
 }).join('')
 for(const [k,card] of ec){
  if(!card.isConnected)continue
  const j=k+3,p=product(j),rating=scoreFor(j)
  if(!card.querySelector('.quick')){
   const button=document.createElement('button')
   button.className='quick'
   button.textContent='Quick view'
   button.setAttribute('aria-label','Quick view '+qe[j][1])
   button.onclick=()=>showPair(j)
   card.append(button)
   card.querySelector('.cardMain').insertAdjacentHTML('beforeend','<em class="availability"></em>')
  }
  const label=card.querySelector('.availability')
  const set=card.querySelector('.viewTag')?null:capture(j,true)
  const mode=$('#angleFilter').value
  card.querySelector('a.cardMain').href='/?pair='+j+(mode?'&view='+mode:'')
  if(set&&!set.spin&&set.urls.length>1){
   const tag=document.createElement('span')
   tag.className='viewTag';tag.textContent=set.urls.length+' photos'
   card.querySelector('.frame').append(tag)
  }
  label.textContent=badge(j)+(rating?' · ★ '+rating:'')+(markdown(j)?' · '+markdown(j)+'% off '+Pt(p.mrp):'')
 }
}
$('#activeFilters').onclick=e=>{
 const id=e.target.dataset.clear
 if(!id)return
 if(id==='list'){sharedIds=null;history.replaceState(null,'',location.pathname)}
 else control(id).value=''
 is()
}
function recent(){
 try{return JSON.parse(localStorage.strydeRecent||'[]').filter(visiblePair).slice(0,12)}catch{return []}
}
function rememberPair(j){
 if(!visiblePair(j))return
 try{localStorage.strydeRecent=JSON.stringify([j,...recent().filter(n=>n!==j)].slice(0,12))}catch{}
}
click('finder',findPair)
click('historyPairs',()=>{
 const list=recent()
 page('Recently viewed',list.length?list.map(j=>'<button class="panelrow" data-open="'+j+'">'+tr(j)+'<div>'+qe[j][1]+'<small>'+qe[j][2]+' · '+Pt(qe[j][3])+'</small></div></button>').join('')+action('clearHistory','Clear on this device'):'<p>Open a pair to see it here. Your last 12 pairs stay on this device.</p>')
 click('clearHistory',()=>{localStorage.removeItem('strydeRecent');panel.close()})
})
click('shareList',()=>{
 const ids=gt.filter(visiblePair)
 if(!ids.length)return page('Share wishlist','Save a pair with the heart button first.')
 const link=location.origin+'/?list='+ids.join('.')
 page('Share wishlist',strip(ids.length+' saved','Anyone with this link can view these pairs. Changes to your wishlist stay private.')+input('Collection link','link',link,'url','readonly')+action('copyList','Copy link')+(navigator.share?action('sendList','Share…'):''))
 click('copyList',async()=>{const f=$('[name=link]');f.select();await navigator.clipboard.writeText(link);$('#copyList').textContent='Copied'})
 click('sendList',()=>navigator.share({title:'STRYDE wishlist',url:link}))
})
function offerText(subtotal){
 const a=catalog.offer
 if(!a||a.expiry<=Date.now())return ''
 return '<div class="deal"><strong>'+a.percent+'% off · '+E(a.code)+'</strong><small>Orders from '+Pt(a.minimum)+' · Ends '+date(a.expiry)+'</small>'+(subtotal===undefined?'':subtotal<a.minimum?'<small>Add '+Pt(a.minimum-subtotal)+' to qualify</small>':'<small>Save '+Pt(Math.floor(subtotal*a.percent/100))+' with this code at checkout</small>')+'</div>'
}
function deliveryCheck(inline=false){
 const pin=$('#pinCheck'),out=$('#eta')
 out.setAttribute('role','status')
 async function checkPin(){
  const value=pin.value.trim()
  if(!/^[1-9]\d{5}$/.test(value)){out.textContent='Enter a valid 6-digit PIN.';return}
  out.textContent='Checking delivery…'
  try{
   const z=await api('pin?pin='+value)
   if(value!==pin.value.trim())return
   const eta=new Date(Date.now()+z.days*86400000).toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'Asia/Kolkata'})
   out.textContent='Estimated by '+eta+' · '+(z.fee?Pt(z.fee)+' delivery':'Free delivery')+' · '+(z.cod?'COD available':'Prepaid only')
   try{sessionStorage.strydePin=value}catch{}
  }catch(e){if(value===pin.value.trim())out.textContent=e.message}
 }
 pin.oninput=()=>{out.textContent=''}
 pin.onkeydown=e=>{if(e.key==='Enter')checkPin()}
 const lookup=$('#lookup')
 lookup.onclick=checkPin
 if(inline){pin.id='pairPin';out.id='pairETA';lookup.id='pairLookup'}
 try{pin.value=sessionStorage.strydePin||''}catch{}
 if(pin.value)checkPin()
}
function moveLine(lines,index,j,s,q,inventory){
 const rest=lines.filter((_,i)=>i!==index).map(i=>({...i}))
 const existing=rest.find(i=>i.j===j&&i.s===s)
 const total=q+(existing?.q||0)
 if(total>10)throw Error('Limit of 10 per size.')
 if(!existing&&rest.length>=25)throw Error('Your bag holds up to 25 selections.')
 if(!live(j)||!(inventory[j+'-'+s]>=total))throw Error('Not enough stock in '+sizeName(j,s)+'. Try another size or quantity.')
 if(existing)existing.q=total
 else rest.splice(index<0?rest.length:index,0,{j,s,q})
 return rest
}
async function putInBag(j,s,button){
 const status=$('#warn')
 if(!s){status.textContent='Select a size first.';return}
 button.disabled=true
 try{
  const inventory=await api('stock')
  if(!button.isConnected||(!panel.open&&!button.closest("#productOptions")))return
  Ct=moveLine(Ct,-1,j,s,1,inventory)
  allStock=inventory;event('Bag');Vn();bag()
 }catch(e){status.textContent=e.message}finally{button.disabled=false}
}
function bag(removed=null){
 const subtotal=Ct.reduce((sum,i)=>sum+qe[i.j][3]*i.q,0)
 const savings=Ct.reduce((sum,i)=>sum+Math.max(0,(product(i.j).mrp||0)-qe[i.j][3])*i.q,0)
 const line=({j,s,q},i)=>{
  const sizesNow=sizes(j).filter(n=>n===s||live(j)&&allStock[j+'-'+n]>=q)
  const editable=j>=3&&live(j)
  return '<section class="bagItem"><div class="panelrow">'+(j>=3?tr(j):ns(j))+'<div><b>'+qe[j][1]+'</b><small>'+qe[j][2]+' · '+sizeName(j,s)+'</small></div><b>'+Pt(qe[j][3]*q)+'</b></div>'+
  '<div class="bagTools">'+(editable?select('Size','size'+i,sizesNow.map(n=>[n,sizeName(j,n)]),s):'')+
  '<div>'+action('less'+i,'−')+' <b>'+q+'</b> '+action('more'+i,'+')+'</div></div>'+
  '<div class="bagTools">'+action('later'+i,'Move to wishlist')+action('remove'+i,'Remove')+'</div></section>'
 }
 page('Your bag',(removed?action('undoLine','Undo removal · '+sizeName(removed.j,removed.s)):'')+
 (Ct.length?Ct.map(line).join('')+offerText(subtotal)+'<div class="checkpin"><input id="pinCheck" inputmode="numeric" maxlength="6" placeholder="Delivery PIN" aria-label="Delivery PIN">'+action('lookup','Check')+'</div><small id="eta"></small>'+'<div class="bill"><p>Subtotal <b>'+Pt(subtotal)+'</b></p>'+(savings?'<p>Saved on MRP <b>'+Pt(savings)+'</b></p>':'')+'<small>Delivery and coupons calculated at checkout</small></div>'+B('Checkout · '+Pt(subtotal),'checkout','cta accent'):'<p>Your bag is empty.</p>')+
 B('View wishlist · '+gt.length,'wishlist')+'<button class="minor" data-act="collection">Continue shopping</button>')
 if(Ct.length)deliveryCheck()
 const version=view
 async function update(i,j,s,q){
  const before=Ct
  try{
   const inventory=await api('stock')
   if(version!==view||before!==Ct||!panel.open)return
   allStock=inventory;Ct=moveLine(Ct,i,j,s,q,inventory);Vn();bag()
  }catch(e){
   if(version!==view)return
   const field=$('[name=size'+i+']');if(field)field.value=Ct[i].s
   warn(e)
  }
 }
 if(removed)click('undoLine',()=>update(-1,removed.j,removed.s,removed.q))
 Ct.forEach(({j,s,q},i)=>{
  const size=$('[name=size'+i+']')
  if(size)size.onchange=()=>update(i,j,+size.value,q)
  control('less'+i).disabled=q===1
  control('more'+i).disabled=q>=10||!live(j)
  control('less'+i).setAttribute('aria-label','Reduce quantity of '+qe[j][1])
  control('more'+i).setAttribute('aria-label','Increase quantity of '+qe[j][1])
  click('more'+i,()=>update(i,j,s,q+1))
  click('less'+i,()=>{Ct=Ct.map((x,k)=>k===i?{...x,q:q-1}:x);Vn();bag()})
  const remove=()=>{const row=Ct[i];Ct=Ct.filter((_,k)=>i!==k);Vn();bag(row)}
  click('remove'+i,remove)
  click('later'+i,()=>{if(!gt.includes(j))gt=[...gt,j];remove()})
 })
}
function installViewer(j){
 if(typeof releaseQuick==='function')releaseQuick()
 const zoom=$('.zoom')
 if(!live(j)){
  $('#cartAdd').insertAdjacentHTML('afterend','<button id="savePreview" class="buy wide"></button>')
  const save=$('#savePreview')
  const refresh=()=>{save.textContent=gt.includes(j)?'Saved to wishlist ✓':'Save to wishlist'}
  save.onclick=()=>{if(!gt.includes(j))sm(j);refresh()}
  refresh()
 }
 if(!document.body.classList.contains('sodaPage'))zoom.insertAdjacentHTML('afterend','<a class="fullPair" href="/?pair='+j+($('#angleFilter').value?'&view='+$('#angleFilter').value:'')+'">Open full product view ↗</a>')
 zoom.insertAdjacentHTML('beforebegin','<div class="studio miniStudio"></div>')
 zoom.hidden=true
 releaseQuick=photoStudio($('.miniStudio'),j)
}
let releaseQuick
const clearViewer=()=>{releaseQuick?.();releaseQuick=null}
panel.addEventListener('close',clearViewer)
new MutationObserver(()=>{if(releaseQuick&&!content.querySelector('.miniStudio'))clearViewer()}).observe(content,{childList:true})

function findPair(){
 const choices=[['','Any activity'],['Lifestyle','Everyday'],['Running','Running'],['Basketball','Basketball'],['Retro basketball','Retro basketball']]
 const budgets=[['','Any budget'],[8000,'Up to ₹8,000'],[10000,'Up to ₹10,000'],[15000,'Up to ₹15,000'],[20000,'Up to ₹20,000']]
 page('Find my pair',strip('Your shortlist','Pick an activity and a budget. Available pairs appear first.')+
 '<div class="fields">'+select('Activity','goal',choices)+select('Budget','budget',budgets)+select('Cut','height',[['','Any cut'],['Low','Low'],['Mid','Mid'],['High','High']])+select('In-stock UK size','fitSize',[['','Any / previews'],...Array.from({length:10},(_,n)=>[n+3,'UK '+(n+3)])])+'</div><div id="shortlist" aria-live="polite"></div>')
 function suggest(){
  const field=k=>$('[name='+k+']').value
  const [activity,budget,height,size]=['goal','budget','height','fitSize'].map(field)
  const rows=nc.filter(r=>{
   const v=r[8],j=v.k+3
   return !v.hidden&&!v.sizeMap&&(!activity||activity===v.sport)&&(!budget||r[3]<=Number(budget))&&(!height||height===v.cut)&&(!size||live(j)&&allStock[j+'-'+size]>0)
  }).sort((a,b)=>Number(badge(b[8].k+3)==='In stock')-Number(badge(a[8].k+3)==='In stock')||a[3]-b[3])
  $('#shortlist').innerHTML=rows.length?'<b>'+rows.length+' matches · lowest price first within availability</b>'+rows.slice(0,6).map(r=>{
   const j=r[8].k+3
   return '<button class="panelrow" data-short="'+j+'">'+tr(j)+'<div>'+r[1]+'<small>'+r[8].sport+' · '+r[8].cut+' · '+badge(j)+'</small></div><b>'+Pt(r[3])+'</b></button>'
  }).join(''):'<p>No matches. Try a different budget or remove the in-stock size to include previews.</p>'
 }
 content.querySelectorAll('select').forEach(field=>field.onchange=suggest)
 $('#shortlist').onclick=e=>{const j=+e.target.closest('[data-short]')?.dataset.short;if(visiblePair(j))showPair(j)}
 suggest()
}
function reviewBrowser(list){
 const block=$('#reviewList')
 if(!block||!list.length)return
 const fits=['True to size','Runs small','Runs large']
 const summary=fits.map(f=>[f,list.filter(r=>r.fit===f).length]).filter(x=>x[1])
 block.innerHTML='<p>'+summary.map(([fit,n])=>E(fit)+' ('+n+')').join(' · ')+'</p>'+
 select('Filter reviews','byReview',[['','All reviews'],['photo','With photos'],...summary.map(([f])=>[f,f]),...[5,4,3,2,1].map(n=>[n,n+' stars'])])+'<div id="reviewRows"></div>'
 const field=$('[name=byReview]')
 function render(n=5){
  const v=field.value
  const rows=list.filter(r=>!v||v==='photo'&&r.photo||v===r.fit||Number(v)===r.stars)
  $('#reviewRows').innerHTML=rows.slice(0,n).map(r=>'<p><b>'+r.stars+' / 5 · '+E(r.fit)+'</b><br>'+E(r.body)+'</p>'+(r.photo?'<img referrerpolicy="no-referrer" loading="lazy" width="100" src="'+E(r.photo)+'" alt="Customer photo">':'')).join('')+(rows.length>n?action('moreReviews','Show more reviews'):!rows.length?'<p>No matching reviews.</p>':'')
  click('moreReviews',()=>render(n+5))
 }
 field.onchange=()=>render()
 render()
}
async function buyAgain(order){
 const version=view
 const inventory=await api('stock')
 if(view!==version||!panel.open)return
 let lines=Ct
 for(const i of order.items){
  if(!visiblePair(i.j))throw Error('One or more pairs are no longer listed. Your bag is unchanged.')
  lines=moveLine(lines,-1,i.j,i.s,i.q,inventory)
 }
 allStock=inventory;Ct=lines;Vn();bag()
}
async function launchChecklist(){
 const [state,inventory,{shop={}}]=await Promise.all([api('catalog'),api('stock'),api('dashboard')])
 const verified=Object.entries(state.products).filter(([,p])=>p.verified&&!p.hidden&&!(p.release>Date.now()))
 const ready=verified.filter(([j])=>sizes(+j).some(s=>inventory[j+'-'+s]>0))
 const zones=shop.zones||[]
 const steps=[
  [!!(shop.seller&&shop.contact),'Seller details & support','settings'],
  [verified.length>0,verified.length+' verified, released listings','productsPanel'],
  [ready.length>0,ready.length+' released pairs with stock','intake'],
  [!!zones.length,zones.length+' delivery PINs','settings'],
  [zones.some(z=>z.cod||state.online),'Payment method in a delivery zone','settings']
 ]
 const count=steps.filter(([ok])=>ok).length
 page('Launch checklist',strip(count+' / '+steps.length+' configured','Select a step to edit it. Check payment and shipping providers separately.')+
 steps.map(([ok,label,key])=>B((ok?'✓ ':'Set up · ')+label,key)).join('')+B('Provider status','readiness')+B('Admin panel','admin'))
}
