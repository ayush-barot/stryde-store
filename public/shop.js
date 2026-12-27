if(new URLSearchParams(location.search).has("pair"))document.documentElement.classList.add("sodaLoading")
let catalog={products:{}},reviews=[],lastBag='',allStock={},watches=[]
const E=escape,B=button,product=j=>catalog.products[j]||{},live=j=>{let p=product(j);return p.verified&&!p.hidden&&!(p.release>Date.now())}
const options=(list,current)=>list.map(([k,v])=>'<option value="'+E(k)+'" '+(String(k)===String(current)?'selected':'')+'>'+E(v)+'</option>').join('')
const input=(label,k,value='',type='text',attr='')=>'<label>'+E(label)+'<input type="'+type+'" name="'+k+'" value="'+E(value)+'" '+attr+'></label>'
const select=(label,k,list,current)=>'<label>'+label+'<select name="'+k+'">'+options(list,current)+'</select></label>'
const click=(id,fn)=>{let el=document.getElementById(id);if(el)el.onclick=async()=>{try{await fn()}catch(e){warn(e)}}}
const action=(id,title)=>'<button type="button" class="minor" id="'+id+'">'+E(title)+'</button>'
const event=kind=>{if(me?.email)api('event',{kind}).catch(()=>{})}
const sizes=j=>[30,38].includes(j)?[3,4,5,6,7,8]:[5,6,7,8,9,10,11,12]
const badge=j=>product(j).release>Date.now()?'Upcoming':!live(j)?'Preview':sizes(j).some(s=>allStock[j+'-'+s]>0)?'In stock':'Sold out'
const pic=j=>qe[j][8].src
const catalogEl=$('#catalogue')
$('.feedback').insertAdjacentHTML('beforebegin','<div id="moreFilters"><select id="bySize" aria-label="Available UK size">'+options([['','All sizes'],...sizes(30).concat([9,10,11,12]).map(x=>[x,'UK '+x])])+'</select><select id="byTone" aria-label="Colour">'+options([['','All colours'],...['White','Black','Red','Blue','Green','Grey','Gold','Silver','Pink','Brown'].map(x=>[x,x])])+'</select><button id="drops">Drops</button><button id="help">Help</button></div><datalist id="matches"></datalist>')
$('#query').setAttribute('list','matches')
$('#bySize').onchange=$('#byTone').onchange=()=>is()
$('#resetFilters').addEventListener('click',()=>{$('#bySize').value=$('#byTone').value='';is()})
const filter=v=>!v.hidden&&(!$('#bySize').value||live(v.k+3)&&allStock[(v.k+3)+'-'+$('#bySize').value]>0)&&v.tone.toLowerCase().includes($('#byTone').value.toLowerCase())
function similar(w,name){
 if(w.length<4)return false
 return name.toLowerCase().split(/\W+/).some(t=>{
 if(Math.abs(w.length-t.length)>1)return false
 let a=0,b=0,d=0
 while(a<w.length&&b<t.length){if(w[a]===t[b]){a++;b++}else{if(++d>1)return false;if(w.length>=t.length)a++;if(w.length<=t.length)b++}}
 return d+w.length-a+t.length-b<=1
 })
}
async function loadCatalog(){
 ;[catalog,allStock,reviews]=await Promise.all([api('catalog'),api('stock'),api('reviews')])
 for(const [id,p] of Object.entries(catalog.products)){
 const j=+id
 if(!qe[j]){
 const row=['Studio','','',0,'','','',[],{k:j-3,brand:'Studio',sport:'Lifestyle',cut:'Low',url:'#',photo:'#'}]
 nc.push(row);qe.push(row)
 }
 const r=qe[j],v=r[8]
 r[1]=E(p.name);r[2]=E(p.tone);r[3]=p.price
 Object.assign(v,{name:r[1],tone:r[2],sku:E(p.sku),hidden:p.hidden,src:p.media[0]||v.src})
 }
 $('#matches').innerHTML=nc.filter(i=>!i[8].hidden).map(i=>'<option value="'+i[1]+'"></option>').join('')
 $('#feature').hidden=!!product(16).hidden
 $('.heroCaption').hidden=!!product(16).hidden
 $('.catalogHero p').textContent=nc.filter(i=>!i[8].hidden).length+' pairs · Sneaker archive'
 ec.clear();$('#shoegrid').replaceChildren();is()
 for(const [k,c] of ec)c.querySelector('.cardMain').insertAdjacentHTML('beforeend','<em class="availability">'+badge(k+3)+'</em>')
}
function related(j){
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
 page('Alerts & reminders','<div id="alertsDevice"></div>'+B('Customer care','tickets')+'<small>Updated when you open this inbox. Tap a pair to view it.</small>'+watches.map((w,i)=>'<button class="panelrow" data-open="'+w.j+'">'+tr(w.j)+'<div>'+qe[w.j][1]+'<small>'+w.kind+(w.size?' · UK '+w.size:'')+' · '+(w.active?'Available now':'Watching')+'</small></div></button>'+action('stop'+i,'Unsubscribe')).join('')+(!watches.length?'<p>Watch a price or size on a product page.</p>':'')+B('My profile','profile'))
 enablePush();watches.forEach((w,i)=>click('stop'+i,async()=>{await api('watch',{...w,remove:true});alerts()}))
}
async function availability(j){
 const box=$('#choices'),add=$('#cartAdd'),p=product(j),sku=qe[j][8],list=reviews.filter(r=>r.j===j)
 add.disabled=true;event('View')
 const media=p.media?.length?p.media:[pic(j)]
 const variants=p.family?Object.entries(catalog.products).filter(([id,t])=>id!=j&&p.family===t.family&&!t.hidden):[]
 $('.zoom').insertAdjacentHTML('afterend','<div class="thumbs">'+(media.length>1?media.map((src,i)=>'<button aria-label="Photo '+(i+1)+'"><img alt="" src="'+E(src)+'"></button>').join(''):'')+'</div>')
 let index=0,start
 function photo(i){index=(i+media.length)%media.length;$('.zoom img').src=media[index]}
 document.querySelectorAll('.thumbs button').forEach((b,i)=>b.onclick=()=>photo(i))
 $('.zoom').ontouchstart=e=>start=e.touches[0].clientX
 $('.zoom').ontouchend=e=>{let dx=e.changedTouches[0].clientX-start;if(Math.abs(dx)>42)photo(index-Math.sign(dx))}
 document.title=qe[j][1]+' · STRYDE'
 const link=location.origin+'/?pair='+j
 if(p.match&&live(j)&&live(p.match)){
  const other=p.match
  $('#match').insertAdjacentHTML('afterend','<div class="utility"><b>Pair with '+qe[other][1]+' · '+Pt(qe[j][3]+qe[other][3])+'</b>'+select('Second UK size','secondSize',sizes(other).filter(s=>allStock[other+'-'+s]>0).map(s=>[s,s]))+action('bundle','Add both to bag')+'</div>')
  click('bundle',async()=>{
   const s=+box.querySelector('.active')?.textContent,t=+$('[name=secondSize]').value
   const current=await api('stock'),copy=Ct.map(i=>({...i}))
   for(const [key,size] of [[j,s],[other,t]]){
    const line=copy.find(i=>i.j===key&&i.s===size)
    if(!size||!(current[key+'-'+size]>(line?.q||0))){$('#warn').textContent='Choose two available sizes first.';return}
    if(line)line.q++;else copy.push({j:key,s:size,q:1})
   }
   Ct=copy;Vn();Ya()
  })
 }
 $('#inPrice').innerHTML='<div class="availability">'+(p.mrp>p.price?'<s>'+Pt(p.mrp)+'</s> · '+Math.round((1-p.price/p.mrp)*100)+'% off · ':'')+badge(j)+(p.release>Date.now()?' · '+date(p.release):'')+'</div>'+variants.map(([id,v])=>'<button class="minor" data-open="'+id+'">'+E(v.tone)+'</button>').join('')+'<p>'+E(p.fit||'Check the brand size guide for this model.')+'</p>'+E(p.care||'')
 $('#match').insertAdjacentHTML('beforebegin','<section class="utility"><div class="checkpin"><input id="pinCheck" inputmode="numeric" maxlength="6" placeholder="Delivery PIN" aria-label="Delivery PIN">'+action('lookup','Check')+'</div><small id="eta"></small>'+action('sharePair','Share pair')+action('priceWatch',p.release>Date.now()?'Remind me on release':'Watch price')+'<div class="checkpin"><select id="watchSize" aria-label="Restock size">'+options(sizes(j).map(n=>[n,'UK '+n]))+'</select>'+action('notifySize','Watch size')+'</div>'+action('rules','Shipping & returns')+(p.model?action('interactive','Load 3D view'):'')+'<h3>Verified reviews · '+(list.length?(list.reduce((n,r)=>n+r.stars,0)/list.length).toFixed(1)+' / 5 ('+list.length+')':'None yet')+'</h3>'+list.map(r=>'<p><b>'+r.stars+' / 5 · '+E(r.fit)+'</b><br>'+E(r.body)+'</p>'+(r.photo?'<img referrerpolicy="no-referrer" loading="lazy" width="100" src="'+E(r.photo)+'" alt="Customer photo">':'')).join('')+'</section>')
 fitPanel(j);$('#match').insertAdjacentHTML('beforebegin',look(j));click('rules',policies)
 click('interactive',()=>{
 if(!customElements.get('model-viewer')&&!$('#modelLoader')){const script=document.createElement('script');script.id='modelLoader';script.type='module';script.src='https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js';document.head.append(script)}
 $('#interactive').outerHTML='<model-viewer style="width:100%;height:300px" camera-controls poster="'+E(pic(j))+'" src="'+E(p.model)+'" alt="Interactive product"></model-viewer>'
 })
 click('sharePair',async()=>{try{if(navigator.share)await navigator.share({url:link});else{await navigator.clipboard.writeText(link);$('#sharePair').textContent='Link copied'}}catch{$('#sharePair').textContent=link}})
 click('lookup',async()=>{let t=$('#eta');try{let z=await api('pin?pin='+encodeURIComponent($('#pinCheck').value));t.textContent=z.days+' days · '+Pt(z.fee)+' delivery · '+(z.cod?'COD available':'Prepaid only')}catch(e){t.textContent=e.message}})
 const watch=async(kind,size=0)=>{if(!me?.email)return auth();await api('watch',{j,kind,size});alerts()}
 click('priceWatch',()=>watch(p.release>Date.now()?'Drop':'Price'));click('notifySize',()=>watch('Stock',+$('#watchSize').value))
 try{
 stock=await api('stock');if(box!==$('#choices'))return
 box.querySelectorAll('button').forEach(b=>b.disabled=!live(j)||!(stock[j+'-'+b.textContent]>0))
 add.disabled=!box.querySelector('button:not(:disabled)')
 $('#warn').textContent=add.disabled?live(j)?'Sold out in all sizes.':'Preview only · stock not released.':'Choose an available UK size.'
 add.addEventListener('click',()=>{if(box.querySelector('.active'))event('Bag')})
 }catch{if(box===$('#choices'))$('#warn').textContent='Unable to check inventory.'}
}
