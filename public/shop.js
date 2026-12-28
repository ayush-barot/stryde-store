if(new URLSearchParams(location.search).has("pair"))document.documentElement.classList.add("sodaLoading")
let catalog={products:{}},reviews=[],lastBag='',allStock={},watches=[]
const E=escape,B=button,product=j=>catalog.products[j]||{},live=j=>{let p=product(j);return p.verified&&!p.hidden&&!(p.release>Date.now())}
const options=(list,current)=>list.map(([k,v])=>'<option value="'+E(k)+'" '+(String(k)===String(current)?'selected':'')+'>'+E(v)+'</option>').join('')
const input=(label,k,value='',type='text',attr='')=>'<label>'+E(label)+'<input type="'+type+'" name="'+k+'" value="'+E(value)+'" '+attr+'></label>'
const select=(label,k,list,current)=>'<label>'+label+'<select name="'+k+'">'+options(list,current)+'</select></label>'
const click=(id,fn)=>{let el=document.getElementById(id);if(el)el.onclick=async()=>{try{await fn()}catch(e){warn(e)}}}
const action=(id,title)=>'<button type="button" class="minor" id="'+id+'">'+E(title)+'</button>'
const event=kind=>{if(me?.email)api('event',{kind}).catch(()=>{})}
const sizes=j=>qe[j]?.[8]?.sizeMap?Object.keys(qe[j][8].sizeMap).map(Number).sort((a,b)=>parseFloat(sizeName(j,a).slice(3))-parseFloat(sizeName(j,b).slice(3))):[30,38].includes(j)?[3,4,5,6,7,8]:[5,6,7,8,9,10,11,12]
const badge=j=>product(j).release>Date.now()?'Upcoming':!live(j)?'Preview':sizes(j).some(s=>allStock[j+'-'+s]>0)?'In stock':'Sold out'
const pic=j=>qe[j][8].src
const catalogEl=$('#catalogue')
$('.feedback').insertAdjacentHTML('beforebegin','<div id="moreFilters"><select id="bySize" aria-label="Available UK size">'+options([['','All sizes'],...sizes(30).concat([9,10,11,12]).map(x=>[x,'UK '+x])])+'</select><select id="byTone" aria-label="Colour">'+options([['','All colours'],...['White','Black','Red','Blue','Green','Grey','Gold','Silver','Pink','Brown'].map(x=>[x,x])])+'</select><button id="drops">Drops</button><button id="help">Help</button></div><datalist id="matches"></datalist>')
$('#query').setAttribute('list','matches')
$('#bySize').onchange=$('#byTone').onchange=()=>is()
$('#resetFilters').addEventListener('click',()=>{$('#bySize').value=$('#byTone').value='';is()})
let sizeFilter='',colourFilter=null,photoFilter=''
function prepareFilters(){
 sizeFilter=$('#bySize').value
 colourFilter=tones[$('#byTone').value]
 photoFilter=$('#angleFilter').value
}
const filter=v=>!v.hidden&&categoryMatch(v)&&shopMatch(v.k+3)&&(!sizeFilter||live(v.k+3)&&allStock[(v.k+3)+'-'+sizeFilter]>0)&&(!colourFilter||colourFilter.test(v.tone))
function similar(w,name,v){
 if(w.length<4)return false
 return (v.searchWords??=name.toLowerCase().split(/\W+/)).some(t=>{
 if(Math.abs(w.length-t.length)>1)return false
 let a=0,b=0,d=0
 while(a<w.length&&b<t.length){if(w[a]===t[b]){a++;b++}else{if(++d>1)return false;if(w.length>=t.length)a++;if(w.length<=t.length)b++}}
 return d+w.length-a+t.length-b<=1
 })
}
async function loadCatalog(initial=false){
 ;[catalog,allStock,reviews]=await Promise.all([api('catalog'),api('stock'),api('reviews'),expandRange()])
 for(const [id,p] of Object.entries(catalog.products)){
 const j=+id
 if(!rangeReady&&j>42)continue
 if(!qe[j]){
 const row=['Studio','','',0,'','','',[],{k:j-3,brand:'Studio',sport:'Lifestyle',cut:'Low',url:'#',photo:'#'}]
 nc.push(row);qe.push(row)
 }
 const r=qe[j],v=r[8]
 r[1]=E(p.name);r[2]=E(p.tone);r[3]=p.price
 delete v.searchText;delete v.searchWords;delete v.familyId
 Object.assign(v,{name:r[1],tone:r[2],sku:E(p.sku),hidden:p.hidden,src:p.media[0]||v.src})
 }
 if(!visiblePair(+params.get('pair'))){
  document.documentElement.classList.remove('sodaLoading')
  setupRange()
  ec.clear();$('#shoegrid').replaceChildren()
  if(!initial)is()
 }

}
function related(j){
 prepareFilters()
 const r=qe[j],p=product(j),s=$('#bySize').value
 const score=i=>Number(i[8].sport===r[8].sport)*4+Number(live(i[8].k+3))*2+Number((s&&allStock[(i[8].k+3)+'-'+s]>0)||false)*5-Math.abs(i[3]-r[3])/4000
 const list=nc.filter(i=>i!==r&&!i[8].hidden&&filter(i[8])&&pairUI.accept(i[8],i[3])).sort((a,b)=>score(b)-score(a)).slice(0,3)
 const row=i=>'<button class="row" data-open="'+(i[8].k+3)+'">'+tr(i[8].k+3)+'<div>'+i[1]+'<small>'+Pt(i[3])+' · '+i[8].sport+'</small></div></button>'
 return (p.match&&qe[p.match]&&!product(p.match).hidden?'<h3>Complete the look</h3>'+row(qe[p.match]):'')+'<h3>Similar pairs</h3>'+list.map(row).join('')
}
function policies(){
 page('Shopping help',B('Open customer care','tickets','cta')+strip('STRYDE','India · Independent sneaker catalogue')+'<h3>Delivery & payment</h3><p>Only verified stock can be ordered. Check the PIN for estimated transit days, shipping charges and cash on delivery. Confirm the final quote before ordering.</p><h3>Returns & refunds</h3><p>Request one item line per order within 14 days after delivery. Keep shoes unworn with original packaging. After pickup and inspection we can arrange a size exchange or a refund of the discounted item price. Shipping is excluded. Contact support for other items or a payment issue.</p><h3>Privacy</h3><p>Account ID, delivery details, cart, wishlist, purchases and activity are stored for fulfilment, service and analytics. Transactions may be shared with payment and delivery providers. Approved reviews and their photos are public. Contact the seller for data requests.</p><h3>Seller & support</h3><p>'+E(catalog.seller||'Preview only · seller setup pending')+'<br>'+E(catalog.contact||'No orders until contact details are configured.')+'</p>')
}
click('help',policies)
click('drops',()=>{
 let upcoming=Object.entries(catalog.products).filter(([j,p])=>!p.hidden&&p.release>Date.now()).sort((a,b)=>a[1].release-b[1].release)
 page('Release calendar',strip('Next up','India Standard Time')+(upcoming.map(([j,p])=>'<button class="panelrow" data-open="'+j+'">'+tr(j)+'<div>'+E(p.name)+'<small>'+date(p.release)+'</small></div></button>').join('')||'<p>No STRYDE launches confirmed. Explore release calendars from other stores in India.</p><a class="minor" rel="noopener" target="_blank" href="https://www.adidas.co.in/release-dates">adidas India</a><a class="minor" rel="noopener" target="_blank" href="https://www.superkicks.in/pages/upcoming-sneaker-apparel-releases">Superkicks India</a>'))
})
async function alerts(){
 watches=await api('inbox')
 page('Alerts & reminders','<div id="alertsDevice"></div>'+B('Customer care','tickets')+'<small>Updated when you open this inbox. Tap a pair to view it.</small>'+watches.map((w,i)=>'<button class="panelrow" data-open="'+w.j+'">'+tr(w.j)+'<div>'+qe[w.j][1]+'<small>'+w.kind+(w.size?' · '+sizeName(w.j,w.size):'')+' · '+(w.active?'Available now':'Watching')+'</small></div></button>'+action('stop'+i,'Unsubscribe')).join('')+(!watches.length?'<p>Watch a price or size on a product page.</p>':'')+B('My profile','profile'))
 enablePush();watches.forEach((w,i)=>click('stop'+i,async()=>{await api('watch',{...w,remove:true});alerts()}))
}
function installModel(j,p){
 click('interactive',()=>{
 if(!customElements.get('model-viewer')&&!$('#modelLoader')){const script=document.createElement('script');script.id='modelLoader';script.type='module';script.src='https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js';document.head.append(script)}
 $('#interactive').outerHTML='<model-viewer style="width:100%;height:300px" camera-controls poster="'+E(pic(j))+'" src="'+E(p.model)+'" alt="Interactive product"></model-viewer>'
 })
}
function installBundle(j,p,box){
 if(p.match&&live(j)&&live(p.match)){
  const other=p.match
  $('#match').insertAdjacentHTML('afterend','<div class="utility"><b>Pair with '+qe[other][1]+' · '+Pt(qe[j][3]+qe[other][3])+'</b>'+select('Second size','secondSize',sizes(other).filter(s=>allStock[other+'-'+s]>0).map(s=>[s,sizeName(other,s)]))+action('bundle','Add both to bag')+'</div>')
  click('bundle',async()=>{
   const s=selectedSize(box),t=+$('[name=secondSize]').value
   const current=await api('stock'),copy=Ct.map(i=>({...i}))
   if(!box.isConnected)return
   for(const [key,size] of [[j,s],[other,t]]){
    const line=copy.find(i=>i.j===key&&i.s===size)
    if(!size||!(current[key+'-'+size]>(line?.q||0))){$('#warn').textContent='Choose two available sizes first.';return}
    if(line)line.q++;else copy.push({j:key,s:size,q:1})
   }
   Ct=copy;Vn();Ya()
  })
 }
}
function selectedSize(box){
 const b=box.querySelector('.active')
 return Number(b?.dataset.size||b?.textContent)
}
async function availability(j){
 const box=$('#choices'),add=$('#cartAdd'),p=product(j),sku=qe[j][8],list=reviews.filter(r=>r.j===j)
 if(sku.sizeMap){
  box.innerHTML=sizes(j).map(n=>'<button data-size="'+n+'">'+E(sizeName(j,n))+'</button>').join('')
  box.previousElementSibling.querySelector('strong').textContent=sku.sport==='Socks'?'Sock size':'Slide size'
 }
 add.disabled=true;event('View');rememberPair(j);installViewer(j)
 const variants=p.family?Object.entries(catalog.products).filter(([id,t])=>id!=j&&p.family===t.family&&!t.hidden):variantsFor(j).filter(r=>r!==qe[j]).map(r=>[r[8].k+3,{tone:r[2]}])
 document.title=qe[j][1]+' · STRYDE'
 const link=location.origin+'/?pair='+j
 installBundle(j,p,box)
 $('#inPrice').innerHTML='<div class="availability">'+(p.mrp>p.price?'<s>'+Pt(p.mrp)+'</s> · '+markdown(j)+'% off · ':'')+badge(j)+(p.release>Date.now()?' · '+date(p.release):'')+'</div>'+variants.map(([id,v])=>'<button class="minor" data-open="'+id+'">'+E(v.tone)+'</button>').join('')+'<p>'+E(p.fit||'Check the brand size guide for this model.')+'</p>'+E(p.care||'')
 $('#match').insertAdjacentHTML('beforebegin','<section class="utility"><div class="checkpin"><input id="pinCheck" inputmode="numeric" maxlength="6" placeholder="Delivery PIN" aria-label="Delivery PIN">'+action('lookup','Check')+'</div><small id="eta"></small>'+action('sharePair','Share pair')+action('priceWatch',p.release>Date.now()?'Remind me on release':'Watch price')+'<div class="checkpin"><select id="watchSize" aria-label="Restock size">'+options(sizes(j).map(n=>[n,sizeName(j,n)]))+'</select>'+action('notifySize','Watch size')+'</div>'+action('rules','Shipping & returns')+(p.model?action('interactive','Load 3D view'):'')+'<h3>Verified reviews · '+(list.length?(list.reduce((n,r)=>n+r.stars,0)/list.length).toFixed(1)+' / 5 ('+list.length+')':'None yet')+'</h3><div id="reviewList"></div></section>')
 reviewBrowser(list);fitPanel(j);if(!sku.sizeMap)$('#match').insertAdjacentHTML('beforebegin',look(j));click('rules',policies)
 installModel(j,p)
 click('sharePair',async()=>{try{if(navigator.share)await navigator.share({url:link});else{await navigator.clipboard.writeText(link);$('#sharePair').textContent='Link copied'}}catch{$('#sharePair').textContent=link}})
 deliveryCheck()
 const watch=async(kind,size=0)=>{if(!me?.email)return auth();await api('watch',{j,kind,size});alerts()}
 click('priceWatch',()=>watch(p.release>Date.now()?'Drop':'Price'));click('notifySize',()=>watch('Stock',+$('#watchSize').value))
 try{
 stock=await api('stock');if(box!==$('#choices'))return
 box.querySelectorAll('button').forEach(b=>b.disabled=!live(j)||!(stock[j+'-'+(b.dataset.size||b.textContent)]>0))
 add.disabled=!box.querySelector('button:not(:disabled)')
 if(!live(j))add.hidden=true
 if(!add.disabled&&$('#bySize').value)box.querySelectorAll('button').forEach(b=>{if((b.dataset.size||b.textContent)===$('#bySize').value&&!b.disabled)b.click()})
 $('#warn').textContent=add.disabled?live(j)?'Sold out in all sizes.':'Preview only · stock not released.':box.querySelector('.active')?sizeName(j,selectedSize(box))+' selected':'Choose an available size.'
 if(!add.disabled){
  add.insertAdjacentHTML('afterend','<button class="buy wide" id="buyDirect">Buy now</button>')
  $('#buyDirect').onclick=()=>{
   const s=selectedSize(box)
   if(!s){$('#warn').textContent='Select a size first.';return}
   checkout({j,s,q:1})
  }
 }
 add.onclick=()=>putInBag(j,selectedSize(box),add)
 }catch{if(box===$('#choices'))$('#warn').textContent='Unable to check inventory.'}
}

// Keep the product form on the page. Only sign-in, bag and checkout use the drawer.
function inlineOptions(j){
 const pair=qe[j],v=pair[8],p=product(j),list=reviews.filter(r=>r.j===j)
 const root=$('#productOptions'),order=$('#orderOptions'),current=()=>root.dataset.item===String(j)&&box.isConnected
 root.dataset.item=j
 const title=v.sizeMap?(v.sport==='Socks'?'Sock size':'Slide size'):'UK size'
 const label=n=>v.sizeMap?sizeName(j,n):String(n)
 const guide=j<23?'https://www.nike.com/gb/size-fit/mens-footwear':j<33?'https://au.puma.com/au/en/help/size-guide':j<=42?'https://support.dtb.adidas.com/static-content/size-charts/en_GB/footwear/size-shoes.html':v.url
 const ref=(url,name)=>/^https:\/\//.test(url||'')?'<a target="_blank" rel="noopener noreferrer" href="'+E(url)+'">'+name+' ↗</a>':''
 const references=[ref(v.url,'Product reference'),v.photo!==v.url?ref(v.photo,'Photo source'):'',v.market!==v.url?ref(v.market,'Retail reference'):'',ref(v.family,'Brand collection')].filter(Boolean).join(' ')
 order.innerHTML='<div class="sizeTitle"><b>'+title+'</b>'+ref(guide,j<=42?'Size guide':'Brand reference')+'</div>'+
  '<div id="choices" role="group" aria-label="'+title+'">'+sizes(j).map(n=>'<button disabled data-size="'+n+'" aria-pressed="false">'+E(label(n))+'</button>').join('')+'</div>'+
  '<div class="purchaseRow"><button id="cartAdd" disabled hidden>Add to bag</button><button id="buyDirect" disabled hidden>Buy now</button><button id="inlineSave">'+(gt.includes(j)?'Saved to wishlist ✓':'Save to wishlist')+'</button><button id="inlineWatch">Notify me</button></div><small id="warn" role="status">Checking stock…</small>'
 const box=$('#choices'),status=$('#warn'),add=$('#cartAdd'),buy=$('#buyDirect'),watch=$('#inlineWatch')
 const blurb=j<=42?pair[6]:E(p.fit||'')
 $('.sdDescription').innerHTML=blurb
 $('.priceNote').textContent=p.mrp>pair[3]?'MRP '+Pt(p.mrp)+' · '+markdown(j)+'% off':p.release>Date.now()?'Releases '+date(p.release):!live(j)?'Reference price':''
 const complete=p.match&&visiblePair(+p.match)?'<button class="styledPair" data-open="'+Number(p.match)+'">Pair with '+qe[p.match][1]+' ↗</button>':''
 root.innerHTML='<section class="fitSide"><h2>Details & fit</h2><p>'+[v.brand,v.sport,v.cut+(v.sizeMap?'':' top'),v.tone].join(' · ')+' · '+v.sku+'</p><p class="mobileDescription">'+blurb+'</p><p>'+E(p.fit||'Check the brand’s sizing before choosing your size.')+'</p>'+
  (p.care?'<p>'+E(p.care)+'</p>':'')+(v.retail?'<p>US retail reference · $'+E(v.retail)+'</p>':'')+
  '<div id="fitHere"></div>'+(!v.sizeMap?look(j):'')+complete+'<div class="sourceLinks">'+references+'</div></section>'+
  '<section class="shippingSide"><h2>Delivery & returns</h2><div class="checkpin"><input id="pinCheck" inputmode="numeric" maxlength="6" placeholder="Delivery PIN" aria-label="Delivery PIN">'+action('lookup','Check')+'</div><small id="eta"></small>'+
  '<div class="pairActions">'+action('rules','Shipping & returns')+action('priceWatch',p.release>Date.now()?'Release reminder':'Watch price')+action('match','Compare')+(p.model?action('interactive','Load 3D view'):'')+'</div>'+
  '<h3>Verified reviews · '+(list.length?(list.reduce((sum,r)=>sum+r.stars,0)/list.length).toFixed(1)+' / 5 ('+list.length+')':'None yet')+'</h3><div id="reviewList"></div><div id="formNote" role="alert"></div></section>'
 fitPanel(j)
 const guideTable=order.querySelector('.footGuide')
 if(guideTable)$('#fitHere').append(guideTable)
 reviewBrowser(list);deliveryCheck(true);installModel(j,p);installBundle(j,p,box)
 click('rules',policies)
 click('match',()=>ac(j,zt[1]===j?j===3?4:3:zt[1]))
 $('#inlineSave').onclick=()=>{sm(j);$('#sdLike').setAttribute('aria-pressed',gt.includes(j));$('#inlineSave').textContent=gt.includes(j)?'Saved to wishlist ✓':'Save to wishlist'}
 const notify=async(kind,size=0)=>{
  if(!me?.email)return auth('pair-'+j+'-'+size)
  try{await api('watch',{j,kind,size});if(current())alerts()}catch(e){if(current())$('#formNote').textContent=e.message}
 }
 click('priceWatch',()=>notify(p.release>Date.now()?'Drop':'Price'))
 watch.onclick=()=>{const s=selectedSize(box);if(!s){status.textContent='Choose a size for your stock alert.';return}notify('Stock',s)}
 let stockReady=false
 const update=()=>{
  const n=selectedSize(box),available=n&&live(j)&&stockReady&&stock[j+'-'+n]>0
  const canBuy=live(j)&&stockReady&&sizes(j).some(k=>stock[j+'-'+k]>0)
  add.hidden=buy.hidden=!canBuy||!!(n&&!available)
  add.disabled=buy.disabled=!available
  watch.hidden=!add.hidden
  $('#inlineSave').hidden=!add.hidden
  status.textContent=(n?sizeName(j,n)+' · ':'')+(available?'In stock':!live(j)?(n?'Preview only · notify me when available':'Preview only · select a size for stock alerts'):!stockReady?'Stock unavailable':n||!canBuy?'Out of stock · notify me when available':'Choose a size')
 }
 box.onclick=e=>{
  const button=e.target.closest('[data-size]')
  if(!button||button.disabled)return
  for(const b of box.children){b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',b===button)}
  update()
 }
 add.onclick=()=>putInBag(j,selectedSize(box),add)
 buy.onclick=()=>{const s=selectedSize(box);if(s&&!buy.disabled)checkout({j,s,q:1})}
 event('View')
 const applyInventory=inventory=>{
  if(!current())return
  if(inventory){stock=allStock=inventory;stockReady=true}
  for(const b of box.children){
   b.disabled=false
   b.classList.toggle('soldSize',!!live(j)&&stockReady&&!(stock[j+'-'+b.dataset.size]>0))
  }
  const preferred=$('#bySize').value
  const savedSize=Number(new URLSearchParams(location.search).get('size'))
  if(sizes(j).includes(savedSize))box.querySelector('[data-size="'+savedSize+'"]')?.click()
  if(preferred&&live(j)&&stock[j+'-'+preferred]>0)box.querySelector('[data-size="'+preferred+'"]')?.click()
  update()
 }
 api('stock').then(applyInventory,()=>applyInventory(null))
}
