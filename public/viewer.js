// Key the connected studio backdrop, leaving white panels and laces inside the shoe intact.
function studioCutout(image,dark,maxEdge=1400){
 const out=document.createElement('canvas')
 const scale=Math.min(1,maxEdge/Math.max(image.naturalWidth,image.naturalHeight))
 const w=out.width=Math.round(image.naturalWidth*scale),h=out.height=Math.round(image.naturalHeight*scale)
 const ctx=out.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(image,0,0,w,h)
 const pixels=ctx.getImageData(0,0,w,h),a=pixels.data
 const corners=[0,w-1,w*(h-1),w*h-1].map(i=>i*4)
 if(corners.some(k=>a[k+3]<20))return image
 const bg=[0,1,2].map(n=>corners.map(k=>a[k+n]).sort((x,y)=>x-y)[2])
 if(Math.min(...bg)<206)return image
 // Scan in from the top and bottom of each column. Never key enclosed whites.
 const length=w*h
 const mask=new Uint8Array(length)
 const edge=dark?12:4
 function outside(i){
  const k=i*4
  const r=bg[0]-a[k],g=bg[1]-a[k+1],b=bg[2]-a[k+2]
  return Math.max(r,g,b)<=edge&&Math.min(r,g,b)>=-14&&Math.max(r,g,b)-Math.min(r,g,b)<10
 }
 // Neutral white footwear needs a much tighter edge than coloured uppers.
 let vivid=0
 for(let i=0;i<a.length;i+=68)if(Math.max(a[i],a[i+1],a[i+2])-Math.min(a[i],a[i+1],a[i+2])>60)vivid++
 const liftShadow=dark||vivid>length/450
 const bottoms=new Int32Array(w)
 for(let x=0;x<w;x++){
  let top=x,bottom=length-w+x
  while(top<length&&outside(top)){mask[top]=1;top+=w}
  while(bottom>=top){

   if(outside(bottom))mask[bottom]=1
   else if(liftShadow&&bottom>length*.57){
    // Keep soft contact shadows as translucent shade instead of white paper.
    const k=bottom*4,r=a[k],g=a[k+1],b=a[k+2]
    const low=Math.min(r,g,b)
    if(low<(dark?64:124)||Math.max(r,g,b)-low>22)break
    if(bottom+w<length&&low>180&&a[k+w*4]<110)break
    mask[bottom]=2
   }else break
   bottom-=w
  }
  bottoms[x]=Math.floor(bottom/w)
 }
 // Close thin gaps caused by compression along the outsole.
 if(liftShadow){
  const radius=Math.max(4,Math.ceil(w*.011))
  for(let x=radius;x<w-radius;x++){
   const y0=bottoms[x],y1=Math.min(bottoms[x-radius],bottoms[x+radius])
   if(y1-y0>3)for(let y=y0+1;y<=y1;y++)mask[y*w+x]=0
  }
 }
 for(let y=0;y<h;y++){
  const start=w*y,end=start+w
  for(let i=start;i<end&&outside(i)&&(!dark||y<h*.55||mask[i]);i++)mask[i]=1
  for(let i=end-1;i>=start&&outside(i)&&(!dark||y<h*.55||mask[i]);i--)mask[i]=1
 }
 for(let i=0;i<length;i++){
  const k=4*i
  if(mask[i]===1){a[k+3]=0;continue}
  if(mask[i]===2){
   a[k+3]=Math.max(0,248-a[k]);a[k]=a[k+1]=a[k+2]=12
   continue
  }
  if(!dark||!(mask[i-1]||mask[i+1]||mask[i-w]||mask[i+w]))continue
  const alpha=Math.min(1,Math.max(0,(245-Math.min(a[k],a[k+1],a[k+2]))/190))
  a[k+3]=Math.round(alpha*255)
  if(alpha>0)for(let n=0;n<3;n++)a[k+n]=bg[n]+(a[k+n]-bg[n])/alpha
 }
 ctx.putImageData(pixels,0,0)
 out.setAttribute('role','img');out.setAttribute('aria-label',image.alt)
 return out
}
function studioTheme(el,j){
 const tone=sodaTones[j-3]||'e6e9ed'
 el.style.setProperty('--studio','#'+tone)
 el.classList.toggle('night',parseInt(tone.slice(0,2),16)<100)
}
// A capture is always shown as a photograph. No mesh, interpolation or mirrored views.
const captures=/*CAPTURES*/
function hasSpin(j){
 const p=product(j),a=captures[j]
 return !!(p.spin?.length||(!p.media?.length&&a?.spin&&a.sku===qe[j][8].sku))
}
function capture(j,photosOnly=false){
 const a=captures[j],p=product(j)
 if(p.spin?.length)return {spin:true,urls:p.spin}
 if(p.media?.length)return {urls:p.media}
 const v=qe[j][8]
 if(v.images&&(photosOnly||!a||a.sku!==v.sku))return {urls:v.images.map(src=>src+'&width=1000'),source:v.url,originals:v.images}
 if(!a||a.sku!==qe[j][8].sku)return {urls:[pic(j)]}
 const urls=a.photos||Array.from({length:36},(_,i)=>'https://images.stockx.com/360/'+a.spin+'/Images/'+a.spin+'/Lv2/img'+String(i+1).padStart(2,'0')+'.jpg')
 return {urls,spin:!!a.spin,labels:a.labels,source:a.source,pack:a.pack}
}

async function loadViews(url,signal){
 const r=await fetch(url,{signal})
 if(!r.ok)throw Error('Capture unavailable')
 const bytes=await r.arrayBuffer(),view=new DataView(bytes),frames=[]
 let i=0
 while(i<bytes.byteLength){
  const n=view.getUint32(i,true);i+=4
  if(!n||n>bytes.byteLength-i)throw Error('Incomplete photograph')
  frames.push(new Blob([bytes.slice(i,i+n)],{type:'image/webp'}));i+=n
 }
 return frames
}

function photoStudio(host,j){
 const root=document.createElement('div'),dialog=document.createElement('dialog')
 root.className='photoContents'
 dialog.className='photoTheatre'
 dialog.setAttribute('aria-label',qe[j][1]+' · '+qe[j][2])
 studioTheme(host,j)
 host.replaceChildren(root,dialog)
 let release,disposed=false
 function restore(){
  if(disposed||dialog.open)return
  host.prepend(root)
  const expand=root.querySelector('.expandPhoto')
  expand.textContent='⛶';expand.setAttribute('aria-label','Full screen')
  expand.focus({preventScroll:true})
 }
 dialog.onclose=restore
 function toggle(){
  if(dialog.open){dialog.close();return}
  dialog.append(root);dialog.showModal()
  const expand=root.querySelector('.expandPhoto')
  expand.textContent='×';expand.setAttribute('aria-label','Exit full screen');expand.focus()
 }
 const link=host.closest('#soda')?new URLSearchParams(location.search):null
 const frame=Number(link?.get('frame'))-1
 const switchMode=(photosOnly,fallback=false,initial=-1)=>{
  release?.()
  release=renderStudio(root,j,photosOnly,switchMode,fallback,initial)
  const expand=root.querySelector('.expandPhoto')
  expand.onclick=toggle
  if(dialog.open){expand.textContent='×';expand.setAttribute('aria-label','Exit full screen');expand.focus()}
 }
 const requested=$('#angleFilter').value
 switchMode((!!captures[j]?.remote&&requested!=='angles')||(requested==='gallery'&&!!qe[j][8].images),false,frame)
 return ()=>{
  disposed=true;release?.()
  if(dialog.open)dialog.close()
  dialog.remove()
 }
}
function renderStudio(root,j,photosOnly,switchMode,fallback,initial){
 const set=capture(j,photosOnly),count=set.urls.length
 const dual=!!(qe[j][8].images&&captures[j]?.spin&&captures[j].sku===qe[j][8].sku&&!product(j).media?.length&&!product(j).spin?.length)
 root.dataset.view=set.spin?'angles':'gallery'
 const spin=set.spin,life=new AbortController(),signal=life.signal
 const title=(qe[j][1]+' · '+qe[j][2]).replaceAll('&#39;',"'").replaceAll('&amp;','&')
 root.innerHTML=`
  <div class="captureHead"><b>Product photos</b>${dual?'<button class="swapPhotos" type="button">'+(spin?'See photos':'More angles')+'</button>':''}<output></output></div>
  <div class="photoField" tabindex="0" role="group" aria-label="Product photographs. Use the left and right arrow keys.">
    <div class="exposure"></div>
    <button type="button" class="expandPhoto" aria-label="Full screen">⛶</button>
    <button class="photoZoom" type="button" aria-label="Zoom photo" aria-pressed="false">+</button>
    <div class="photoBar">
   <button type="button" aria-label="Previous angle" data-step="-1">‹</button>
   <button type="button" aria-label="Next angle" data-step="1">›</button>
  </div>
  </div>
  <div class="angleStrip"></div>
  <div class="captureNote"><span role="status">Loading photographs…</span>${set.source?'<a target="_blank" rel="noopener noreferrer" href="'+E(set.source)+'">Photo source ↗</a>':''}</div>`
 const get=s=>root.querySelector(s),field=get('.photoField'),stage=get('.exposure')
 const zoomBtn=get('.photoZoom'),note=get('[role=status]'),strip=get('.angleStrip')
 if(dual)get('.swapPhotos').onclick=()=>switchMode(spin)
 const available=[],objects=[],hd=new Map(),errors=new Set()
 let index=0,zoom=false,drag=null,delay,request=0,ok=0
 const img=(src,alt='')=>{
  const el=new Image()
  if(/^https:\/\/(?:images.stockx.com|cdn.shopify.com)\//.test(src))el.crossOrigin='anonymous'
  el.alt=alt;el.draggable=false;el.referrerPolicy='no-referrer';el.src=src
  return el
 }
 // Keep a small display cache for detail views and a bounded low-resolution
 // turntable for dragging. Work ahead by one frame per idle period.
 const frames=new Map(),motion=new Map()
 const dark=root.closest('.studio').classList.contains('night')
 const motionEdge=Math.min(480,Math.floor(Math.sqrt(8000000/count)))
 let idle=0,raf=0,pendingMove=null
 const defer=window.requestIdleCallback?.bind(window)||((cb)=>setTimeout(cb,32))
 const cancel=window.cancelIdleCallback?.bind(window)||clearTimeout
 function movingFrame(image){
  if(!motion.has(image)){
   try{motion.set(image,studioCutout(image,dark,motionEdge))}catch{image.classList.add('blendPhoto');motion.set(image,image)}
  }
  return motion.get(image)
 }
 function warm(){
  if(signal.aborted||document.hidden)return
  if(!drag){
   let next
   for(let d=1;d<=count&&!next;d++)for(const sign of [1,-1]){
    const image=available[(index+d*sign+count)%count]
    if(image&&!motion.has(image)){next=image;break}
   }
   if(!next)return
   movingFrame(next)
  }
  idle=defer(warm)
 }
 function display(image){
  let layer=drag&&spin&&!zoom?movingFrame(image):frames.get(image)
  if(!layer){
   try{layer=studioCutout(image,dark)}catch{layer=image;layer.classList.add('blendPhoto')}
   if(frames.size>=4)frames.delete(frames.keys().next().value)
   frames.set(image,layer)
  }
  if(stage.firstChild!==layer)stage.replaceChildren(layer)
 }
 const poster=img(pic(j),title)
 poster.decode().then(()=>{if(!signal.aborted&&!stage.firstChild)display(poster)}).catch(()=>{})
 function stop(){
  life.abort();clearTimeout(delay);cancel(idle);cancelAnimationFrame(raf);motion.clear()
  for(const u of objects)URL.revokeObjectURL(u)
  hd.clear();frames.clear()
 }
 const fmt=i=>String(i+1).padStart(String(count).length,'0')
 const describe=i=>set.labels?.[i]||'Photo '+(i+1)
 function show(i){
  index=((i%count)+count)%count
  const ticket=++request
  root.dataset.frame=String(index+1)
  get('output').textContent=(set.labels?describe(index)+'  ·  ':'')+fmt(index)+' / '+count
  for(const b of strip.children)b.setAttribute('aria-pressed',Number(b.dataset.n)===index)
  if(!spin){
   if(set.labels)get('.captureNote a').href=set.urls[index]
   const thumb=strip.children[index]
   if(thumb&&strip.scrollWidth>strip.clientWidth){
    const delta=thumb.getBoundingClientRect().left-strip.getBoundingClientRect().left
    if(delta<0||delta+thumb.offsetWidth>strip.clientWidth)strip.scrollLeft+=delta+(thumb.offsetWidth-strip.clientWidth)/2
   }
  }
  const image=hd.get(index)||available[index]
  if(image)display(image)
  note.textContent=errors.has(index)?'Angle unavailable. Try another view.':!image?'Loading photograph…':zoom?'Drag to inspect · tap − to exit':count===1?'Single photograph':spin?'Drag to explore':fallback?'Swipe for more photos':'Swipe for more angles'
  clearTimeout(delay)
  if(!drag&&image&&set.pack&&!hd.has(index)&&(spin||zoom)){
   const n=index
   delay=setTimeout(async()=>{
    if(signal.aborted||request!==ticket)return
    const full=new Image();full.crossOrigin='anonymous';full.referrerPolicy='no-referrer';full.alt=image.alt;full.src=set.urls[n]
    try{
     await full.decode()
     if(signal.aborted||request!==ticket||full.naturalWidth<=image.naturalWidth)return
     if(hd.size>=4)hd.delete(hd.keys().next().value)
     hd.set(n,full);display(full)
    }catch{} // Keep the local photo when the source is offline.
   },zoom?0:360)
  }
 }
 function pan(x=0,y=0){
  const clamp=(v,w)=>Math.max(-w/2,Math.min(w/2,v))
  stage.style.transform=zoom?'translate('+clamp(x,field.clientWidth)+'px,'+clamp(y,field.clientHeight)+'px) scale(2)':''
 }
 function setZoom(on){
  zoom=on;pan();field.classList.toggle('magnify',on)
  zoomBtn.textContent=on?'−':'+'
  zoomBtn.setAttribute('aria-pressed',on);show(index)
 }
 function pick(i){pan();show(i)}
 zoomBtn.onclick=()=>setZoom(!zoom)
 for(const b of root.querySelectorAll('[data-step]'))b.onclick=()=>pick(index+Number(b.dataset.step))
 field.onpointerdown=e=>{
  if(e.button!==0||e.target.closest('button'))return
  clearTimeout(delay)
  drag={x:e.clientX,y:e.clientY,start:index,width:Math.max(240,field.clientWidth*.76)}
  field.setPointerCapture(e.pointerId)
 }
 function move(){
  raf=0
  if(!drag||!pendingMove)return
  const dx=pendingMove.clientX-drag.x
  if(zoom)pan(dx,pendingMove.clientY-drag.y)
  else if(spin){
   const n=drag.start-Math.round(dx*count/drag.width)
   if(((n%count)+count)%count!==index)show(n)
  }
  pendingMove=null
 }
 field.onpointermove=e=>{
  if(!drag||!field.hasPointerCapture(e.pointerId))return
  pendingMove=e
  if(!raf)raf=requestAnimationFrame(move)
 }
 function finish(e){
  if(!drag)return
  cancelAnimationFrame(raf);move()
  const swipe=e.type==='pointerup'&&!zoom&&!spin&&Math.abs(e.clientX-drag.x)>28
  const step=Math.sign(drag.x-e.clientX)
  drag=null
  if(swipe)pick(index+step)
  else if(spin&&!zoom)show(index)
 }
 field.onpointerup=field.onlostpointercapture=field.onpointercancel=finish
 root.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.stopPropagation();e.preventDefault();pick(index+(e.key==='ArrowRight'?1:-1))
 }
 const controls=root.querySelectorAll('button,input')
 controls.forEach(b=>b.disabled=!b.matches('.swapPhotos,.expandPhoto'))
 if(count===1)get('.photoBar').hidden=true
 async function prepare(){
  let urls=set.urls
  if(set.pack)try{
   const blobs=await loadViews(set.pack,signal)
   if(signal.aborted)return
   if(blobs.length===count){
    for(const b of blobs)objects.push(URL.createObjectURL(b))
    urls=objects
   }
  }catch{if(signal.aborted)return}
  if(signal.aborted)return
  const samples=spin?Array.from({length:6},(_,i)=>Math.floor(i*count/6)):urls.map((_,i)=>i)
  for(const n of samples){
   const b=document.createElement('button')
   b.type='button';b.dataset.n=n;b.setAttribute('aria-label',describe(n));b.disabled=true
   b.onclick=()=>pick(n);strip.append(b)
  }
  async function load(n){
   const image=img(urls[n]);image.alt=title+' · '+describe(n)
   try{
    try{await image.decode()}catch{
     if(signal.aborted||(!set.originals&&!spin))throw Error('No alternate source')
     if(spin)await new Promise(resolve=>setTimeout(resolve,500))
     if(signal.aborted)return
     image.src=set.originals?.[n]||set.urls[n]
     try{await image.decode()}catch{
      if(signal.aborted||!image.crossOrigin)throw Error('Photo unavailable')
      const source=image.src
      image.removeAttribute('crossorigin');image.src=source
      await image.decode()
     }
    }
    if(signal.aborted)return
    available[n]=image;ok++
    const b=strip.querySelector('[data-n="'+n+'"]')
    if(b){
     const thumb=document.createElement('canvas')
     thumb.width=154;thumb.height=104
     const c=thumb.getContext('2d'),ratio=Math.min(154/image.naturalWidth,104/image.naturalHeight)
     const w=image.naturalWidth*ratio,h=image.naturalHeight*ratio
     c.drawImage(image,(154-w)/2,(104-h)/2,w,h)
     b.append(thumb);b.disabled=false
    }
    if(n===index||ok===1)show(n)
    if(spin&&ok<count){
     note.textContent='Loading photos · '+ok+' / '+count
     field.style.setProperty('--progress',(100*ok/count)+'%')
    }
   }catch{errors.add(n)}
  }
  const first=Number.isInteger(initial)&&initial>=0&&initial<count?initial:0
  await load(first)
  if(ok&&!spin)controls.forEach(b=>{b.disabled=false})
  const pending=[...new Set([...samples,...Array.from({length:count},(_,i)=>i)])].filter(i=>i!==first)
  await Promise.all(Array.from({length:5},async()=>{
   while(pending.length&&!signal.aborted)await load(pending.shift())
  }))
  if(signal.aborted)return
  field.style.removeProperty('--progress')
  controls.forEach(b=>b.disabled=false)
  if(errors.size&&!spin){
   for(const b of strip.children)b.disabled=errors.has(+b.dataset.n)
  }
  if(ok&&errors.has(index))index=available.findIndex(Boolean)
  if(ok<count&&dual&&spin){
   switchMode(true,true)
   return
  }
  if(!ok){controls.forEach(b=>b.disabled=!b.matches('.swapPhotos,.expandPhoto'));note.textContent='Gallery unavailable · check photo source';get('.photoBar').hidden=true;strip.hidden=true}
  else show(index)
  if(ok===count&&spin)idle=defer(warm)
 }
 prepare()
 return stop
}
