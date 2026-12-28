const sodaTones=/*TONES*/
const sodaIcons={
 prev:'M15 5 8 12l7 7',next:'M9 5l7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',
 rotate:'M4 10a8 8 0 1 1 1 7M3 4v7h7',layers:'m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 arrow:'M5 12h14m-7-7 7 7-7 7',share:'M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2',
 shuffle:'M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 3-1 4-3m4-6c1-2 2-3 4-3h3m-4-4 4 4-4 4'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+sodaIcons[k]+'"/></svg>'
// Remove only connected studio background pixels. Preserve white details inside the silhouette.
async function sodaPhoto(j){
 const image=new Image();image.crossOrigin='anonymous';image.src=pic(j);await image.decode()
 const out=document.createElement('canvas')
 const w=out.width=Math.min(image.naturalWidth,1600),h=out.height=Math.round(w*image.naturalHeight/image.naturalWidth)
 const c=out.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0,w,h)
 const pixels=c.getImageData(0,0,w,h),a=pixels.data,queue=new Int32Array(w*h)
 const sample=4*(Math.floor(h*.1)*w+Math.floor(w*.08))
 const floor=Math.max(219,Math.min(249,Math.min(a[sample],a[sample+1],a[sample+2])-6))
 let head=0,end=0
 function visit(i){
  const k=i*4
  if(a[k+3]&&Math.min(a[k],a[k+1],a[k+2])>=floor&&Math.max(a[k],a[k+1],a[k+2])-Math.min(a[k],a[k+1],a[k+2])<=14){a[k+3]=0;queue[end++]=i}
 }
 for(let x=0;x<w;x++){visit(x);visit(w*(h-1)+x)}
 for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
 while(head<end){
  const i=queue[head++]
  if(i%w)visit(i-1)
  if(i%w<w-1)visit(i+1)
  if(i>=w)visit(i-w)
  if(i<w*(h-1))visit(i+w)
 }
 c.putImageData(pixels,0,0)
 let best=0,tone=null
 for(let k=0;k<a.length;k+=44){
  if(!a[k+3])continue
  const r=a[k],g=a[k+1],b=a[k+2],v=Math.max(r,g,b)-Math.min(r,g,b)
  if(v>best){tone=[r,g,b];best=v}
 }
 return {out,tone:best>45?'#'+tone.map(x=>x.toString(16).padStart(2,'0')).join(''):null}
}
function launchSoda(initial){
 if($('#soda'))return
 const list=nc.filter(i=>!i[8].hidden).map(i=>i[8].k+3)
 const browseMode=$('#angleFilter').value
 const availableViews=browseMode==='angles'?list.filter(hasSpin):browseMode==='gallery'?list.filter(j=>!hasSpin(j)||qe[j][8].images):list
 const route=j=>'/?pair='+j+(browseMode?'&view='+browseMode:'')
 const page=document.createElement('section')
 page.id='soda';document.body.classList.add('sodaPage')
 document.body.append(page)
 const btn=(key,label)=>'<button type="button" class="sdRound" id="sd'+key+'" aria-label="'+label+'">'+icon(key)+'</button>'
 page.innerHTML=`
 <div class="sdHero">
  <div class="sdSky" aria-hidden="true"></div>
  <div class="sdTop">
   <a href="/" class="sdBack" aria-label="Back to catalogue">${icon('back')}<span>STRYDE<sup>®</sup></span></a>

   <nav class="shopNav" aria-label="Shop categories"><a href="/">Home</a><a href="/?category=Sneakers">Sneakers</a><a href="/?category=Socks">Socks</a><a href="/?category=Sliders">Sliders</a></nav>
   <div class="sdTools">${btn('share','Share this sneaker')}<button id="sdLike" class="sdRound" aria-label="Save this pair">${ts}</button><button id="sdBag" class="sdRound" aria-label="Shopping bag">${Su}<b></b></button></div>
  </div>
  <div class="sdStage">
   <div class="sdStamp" aria-hidden="true"></div>
   <div class="studio"></div>
   ${btn('prev','Previous sneaker')}${btn('next','Next sneaker')}
  </div>
  <div class="sdInfo">
   <div class="swatchBlock"><b id="shadeLabel"></b><div id="colourTiles"></div><select id="otherTones" aria-label="Other colourways" hidden></select></div>
   <div id="orderOptions"></div>
   <div class="sdName" aria-live="polite"><small></small><h1></h1><p></p><div class="sdBuy"><strong></strong><span class="priceNote"></span></div><div class="sdDescription"></div></div>
  </div>
 </div>
 <section id="productOptions" aria-label="Product options"></section>
 <div class="sdRail">
  <div class="sdHead"><h2>Similar shoes</h2><button id="sdShuffle">${icon('shuffle')} Shuffle</button></div>
  <div class="sdList"></div>
  <div class="sdFoot"><a href="/">Explore all sneakers</a><small>Studio photography · Select a pair to explore its angles.</small></div>
 </div>`
 document.documentElement.classList.remove('sodaLoading')
 const sky=$('.sdSky')
 let active=initial,dispose=()=>{}
 const themes=j=>'#'+(sodaTones[j-3]||'81afbc')
 const textOf=s=>{const t=document.createElement('textarea');t.innerHTML=s;return t.value}
 const label=j=>textOf(qe[j][1]),toneName=j=>textOf(qe[j][2])
 const fmt=n=>String(n).padStart(2,'0')
 const syncIcons=()=>{
 if($('#inlineSave'))$('#inlineSave').textContent=gt.includes(active)?'Saved to wishlist ✓':'Save to wishlist'
 $('#sdLike').setAttribute('aria-pressed',gt.includes(active))
 $('#sdBag b').textContent=Ct.reduce((a,k)=>a+k.q,0)||''
 }
 new MutationObserver(syncIcons).observe($('#count'),{childList:true})
 mt.addEventListener('close',syncIcons)
 function theme(j,color){
  studioTheme(page,j)
  const bg=document.createElement('div');bg.style.setProperty('--tone',color);sky.append(bg)
  page.style.setProperty('--tone',color)
  while(sky.children.length>2)sky.firstChild.remove()
 }
 const next=step=>{
  const group=availableViews.includes(active)?availableViews:list
  return group[(group.indexOf(active)+step+group.length)%group.length]
 }
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting&&entry.target.isConnected){
   observer.unobserve(entry.target);entry.target.loadCard()
  }
 },{rootMargin:'240px'}):null
 function recommendations(random=false){
  observer?.disconnect()
  const base=qe[active],v=base[8],category=categoryOf(v)
  $('.sdHead h2').textContent=category==='Sneakers'?'Similar shoes':'Similar '+category.toLowerCase()
  const candidates=list.filter(j=>j!==active&&categoryOf(qe[j][8])===category)
  const name=x=>cleanModel(x).split(/\s+/).slice(0,2).join(' ')
  const model=name(v),family=familyKey(v)
  const ranked=candidates.map(j=>{
   const r=qe[j],item=r[8]
   const score=Number(familyKey(item)===family)*12+Number(name(item)===model)*6+Number(item.brand===v.brand)*4+Number(item.sport===v.sport)*3+Number(item.cut===v.cut)*2+Number(!!live(j))-Math.abs(Math.log((r[3]+1)/(base[3]+1)))*3
   return {j,score}
  }).sort((a,b)=>b.score-a.score)
  const picks=ranked.slice(0,random?20:4).map(x=>x.j)
  if(random)for(let i=picks.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[picks[k],picks[i]]=[picks[i],picks[k]]}
  $('.sdRail').hidden=!picks.length
  $('#sdShuffle').hidden=candidates.length<=4
  const target=$('.sdList');target.replaceChildren();target.scrollLeft=0
  for(const j of picks.slice(0,4)){
   const a=document.createElement('a')
   a.href=route(j);a.className='sdCard';a.style.setProperty('--swatch',themes(j))
   a.innerHTML='<div class="sdMini"><i>'+icon('arrow')+'</i></div><strong></strong><span></span>'
   a.querySelector('strong').textContent=label(j);a.querySelector('span').textContent=toneName(j)+' · '+Pt(qe[j][3])
   a.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();choosePair(j)}
   target.append(a)
   const loadCard=()=>sodaPhoto(j).then(({out})=>{if(a.isConnected)a.firstChild.append(out)}).catch(()=>a.firstChild.insertAdjacentHTML('beforeend',tr(j)))
   if(observer) {a.loadCard=loadCard;observer.observe(a)}else loadCard()
  }
 }
 async function choosePair(j,push=true){
  active=j;rememberPair(j);dispose()
  if(mt.open)mt.close()
  if(push)history.pushState({},'',route(j))
  window.scrollTo({top:0,behavior:'instant'})
  const pair=qe[j],v=pair[8],name=label(j),shade=toneName(j)
  const back=new URL('/',location.origin)
  if(browseMode)back.searchParams.set('view',browseMode)
  if(v.sizeMap){
   back.searchParams.set('category',v.sport)
   if(v.cut!=='Unisex')back.searchParams.set('for',v.cut)
  }
  $('.sdBack').href=back
  document.title=name+' · '+shade+' · STRYDE'
  theme(j,themes(j))
  const word=v.sizeMap?v.sport:'Sneaker'
  $('.sdStamp').textContent=word
  $('.sdRail').setAttribute('aria-label','Similar products')
  $('.sdName h1').textContent=name;$('.sdName p').textContent=shade
  const choices=nc.filter(r=>!r[8].hidden&&(familyKey(r[8])===familyKey(v)||(product(j).family&&product(r[8].k+3).family===product(j).family))),selector=$('#otherTones')
  const tray=$('#colourTiles')
  tray.replaceChildren()
  $('#shadeLabel').textContent=choices.length>1?'Choose colour':'Colourway'
  const show=[pair,...choices.filter(r=>r!==pair)].slice(0,4)
  for(const item of show){
   const id=item[8].k+3,button=document.createElement('button')
   button.setAttribute('aria-label',textOf(item[2])+' · '+item[8].sku)
   button.title=textOf(item[2])
   button.setAttribute('aria-pressed',id===j)
   button.onclick=()=>{if(id!==j)choosePair(id);else $('.sdStage .photoField').focus()}
   if(id===j)button.disabled=true
   const photo=new Image()
   photo.src=pic(id);photo.alt='';photo.referrerPolicy='no-referrer'
   button.append(photo);tray.append(button)
   sodaPhoto(id).then(({out})=>{if(button.isConnected)button.replaceChildren(out)}).catch(()=>{})
  }
  selector.hidden=choices.length<=4
  selector.innerHTML=options(choices.map(r=>[r[8].k+3,textOf(r[2])+' · '+r[8].sku]),j)
  selector.onchange=()=>choosePair(+selector.value)
  $('.sdName small').textContent=v.sport+' · '+v.cut+(v.sizeMap?' · ':' top · ')+textOf(v.sku)
  $('.sdBuy strong').textContent=Pt(pair[3]);$('.sdName small').textContent+=' · '+badge(j)
  syncIcons()
  dispose=photoStudio($('.sdStage .studio'),j)
  inlineOptions(j)
  const item=active
  $('.sdList').replaceChildren()
  requestAnimationFrame(()=>{if(item===active)recommendations()})
 }

 $('#sdLike').onclick=()=>{sm(active);syncIcons()}
 $('#sdBag').onclick=()=>Ya()
 $('#sdprev').onclick=()=>choosePair(next(-1));$('#sdnext').onclick=()=>choosePair(next(1))
 $('#sdShuffle').onclick=()=>recommendations(true)
 $('#sdshare').onclick=async()=>{
  const hint=$('.sdStage .captureNote span')
  const current=$('.sdStage .photoContents').dataset
  const url=new URL(location.href)
  url.searchParams.set('view',current.view)
  url.searchParams.set('frame',current.frame||'1')
  try{
   if(navigator.share)await navigator.share({title:document.title,url:url.href})
   else{await navigator.clipboard.writeText(url.href);hint.textContent='Photo link copied'}
  }catch(e){if(e.name!=='AbortError')hint.textContent='Share this page using your browser'}
 }
 document.addEventListener('click',e=>{
  const item=e.target.closest('[data-open]')
  if(item&&list.includes(+item.dataset.open)){e.preventDefault();e.stopPropagation();choosePair(+item.dataset.open)}
  if(e.target.closest('[data-act=collection]')){e.stopPropagation();location.assign('/')}
 },true)
 document.addEventListener('keydown',e=>{
  if(mt.open||document.querySelector('.photoTheatre[open]')||e.target.closest('select,input,textarea')||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();choosePair(next(e.key==='ArrowRight'?1:-1))}
 })
 window.addEventListener('popstate',()=>{const j=+new URLSearchParams(location.search).get('pair');if(list.includes(j))choosePair(j,false);else location.reload()})
 choosePair(initial,false)
}
