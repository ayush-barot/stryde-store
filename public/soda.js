// Curated colour samples follow the 40 original studio shots in catalogue order.
const sodaTones=[
 'b4c9d9','686e80','b3bddc','a3adb9','df3028','676376','c2c6d4','ccbda8','51505e','b99822',
 'e12838','d53346','b29b9d','8d9ba3','ef473a','ed4431','736293','6563ad','c22140','cf293f',
 'dc193e','a59879','45a7da','ffa737','b3c4ba','9fb7cd','8464c7','c6a2b6','9134e3','d4ed37',
 'b69770','589fdf','bbad9c','858f9d','359267','537de2','394cca','316795','515566','bdd39e'
]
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
 const page=document.createElement('section')
 page.id='soda';document.body.classList.add('sodaPage')
 document.body.append(page)
 const noMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
 const btn=(key,label)=>'<button type="button" class="sdRound" id="sd'+key+'" aria-label="'+label+'">'+icon(key)+'</button>'
 page.innerHTML=`
 <div class="sdHero">
  <div class="sdSky" aria-hidden="true"></div>
  <div class="sdTop">
   <a href="/" class="sdBack" aria-label="Back to catalogue">${icon('back')}<span>STRYDE<sup>®</sup></span></a>

   <div class="sdTools">${btn('share','Share this sneaker')}<button id="sdLike" class="sdRound" aria-label="Save this pair">${ts}</button><button id="sdBag" class="sdRound" aria-label="Shopping bag">${Su}<b></b></button></div>
  </div>
  <div class="sdStage">
   <div class="sdStamp"></div>
   <div class="sdBackdrop" aria-hidden="true"></div>
   <div class="sdShadow"></div>
   <div class="sdArt"></div>
   <div class="sdTag" aria-hidden="true"></div>
   ${btn('prev','Previous sneaker')}${btn('next','Next sneaker')}
   <div class="sdGesture" role="status"></div>
  </div>
  <div class="sdControls"><button id="sdSpin" aria-pressed="false">${icon('rotate')} Tilt</button><button id="sdZoom" aria-pressed="false">Zoom</button><button id="sdSplit" aria-pressed="false">${icon('layers')} Split</button><button id="sdHome">Reset</button></div>
  <div class="sdInfo">
   <div class="sdName" aria-live="polite"><small></small><h1></h1><p></p></div>
   <div class="sdBuy"><strong></strong><button id="sdDetail">View details ${icon('arrow')}</button></div>
  </div>
 </div>
 <div class="sdRail">
  <div class="sdHead"><h2>You can also try</h2><button id="sdShuffle">${icon('shuffle')} Shuffle</button></div>
  <div class="sdList"></div>
  <div class="sdFoot"><a href="/">Explore all sneakers</a><small>Product photography · Split illustrates the upper and sole.</small></div>
 </div>`
 document.documentElement.classList.remove('sodaLoading')
 const art=$('.sdArt'),stage=$('.sdStage'),sky=$('.sdSky'),hint=$('.sdGesture')
 let active=initial,serial=0,frame=0,spin=false,drag=null,photo,last=0,sceneVisible=true,shown=false
 const themes=j=>'#'+(sodaTones[j-3]||'81afbc')
 const textOf=s=>{const t=document.createElement('textarea');t.innerHTML=s;return t.value}
 const label=j=>textOf(qe[j][1]),toneName=j=>textOf(qe[j][2])
 const fmt=n=>String(n).padStart(2,'0')
 const syncIcons=()=>{
 $('#sdLike').setAttribute('aria-pressed',gt.includes(active))
 $('#sdBag b').textContent=Ct.reduce((a,k)=>a+k.q,0)||''
 }
 new MutationObserver(syncIcons).observe($('#count'),{childList:true})
 mt.addEventListener('close',syncIcons)
 function theme(j,color){
  const bg=document.createElement('div');bg.style.setProperty('--tone',color);sky.append(bg)
  page.style.setProperty('--tone',color)
  if(!noMotion&&sky.children.length>1)bg.animate({clipPath:['circle(0% at 50% 49%)','circle(90% at 50% 49%)']},{duration:730,easing:'cubic-bezier(.16,.72,.18,1)'})
  while(sky.children.length>2)sky.firstChild.remove()
 }
 function resizeTitle(){
  const t=$('.sdBackdrop')
  t.style.fontSize='100px'
  t.style.fontSize=Math.min(stage.clientHeight*.62,stage.clientWidth*.835*100/Math.max(t.offsetWidth,1))+'px'
 }
 new ResizeObserver(resizeTitle).observe(stage);document.fonts.ready.then(resizeTitle)
 let yaw=0,pitch=0,phase=0,zoom=false,relief=null
 const instructions='Drag to tilt · Zoom for details'
 function dispose(){
  relief?.destroy();relief=null;zoom=false;phase=yaw=pitch=0
  $('#sdZoom').setAttribute('aria-pressed',false)
  art.classList.remove('sdZoomed')
  art.style.touchAction=''
  cancelAnimationFrame(frame);frame=0
  photo=null
  art.replaceChildren();art.classList.remove('sdSeparated','sdFail')
  spin=shown=false;drag=null
  $('#sdSplit').setAttribute('aria-pressed',false);$('#sdSpin').setAttribute('aria-pressed',false)
 }
 function play(t){
  frame=0
  if(!photo||!sceneVisible||document.hidden||mt.open)return
  if(t-last<30){frame=requestAnimationFrame(play);return}
  const dt=Math.min(55,t-last);last=t
  if(!shown){
   if(spin){phase+=dt*.0014;yaw=.32*Math.sin(phase);pitch=.07*Math.sin(phase*2)}
   drawPhoto()
   if(spin)frame=requestAnimationFrame(play)
  }
 }
 function wake(){if(photo&&!frame&&sceneVisible&&!document.hidden&&!mt.open){last=performance.now()-34;frame=requestAnimationFrame(play)}}
 new IntersectionObserver(([e])=>{sceneVisible=e.isIntersecting;page.classList.toggle('sdPaused',!sceneVisible);if(sceneVisible)wake()}).observe(stage)
 document.addEventListener('visibilitychange',wake);mt.addEventListener('close',wake)
 // Separate pixels from the same exposure along an estimated sole seam.
 // No opposite-side texture, invented front face or mirrored laces.
 function separate(){
  const w=photo.width,h=photo.height
  const rgba=photo.getContext('2d').getImageData(0,0,w,h).data
  const edge=[]
  for(let x=0;x<w;x++){
   let y=h-1
   while(y>0&&rgba[4*(y*w+x)+3]<165)y--
   edge.push(y)
  }
  const base=Math.max(...edge)
  const path=new Path2D()
  path.moveTo(0,h)
  for(let x=0;x<w;x+=3){
   const u=x/w
   const sample=edge.slice(Math.max(0,x-14),x+15).sort((a,b)=>a-b)
   const bottom=Math.max(base-w*.064,sample[Math.floor(sample.length/2)])
   path.lineTo(x,bottom-w*(.046+.028*u+.009*Math.sin(u*6.28)))
  }
  path.lineTo(w,base-w*.074);path.lineTo(w,h);path.closePath()
  for(const sole of [false,true]){
   const layer=document.createElement('canvas')
   layer.width=w;layer.height=h;layer.className='sdPhoto sdLayer'
   layer.setAttribute('aria-hidden','true')
   const ctx=layer.getContext('2d')
   ctx.drawImage(photo,0,0)
   ctx.globalCompositeOperation=sole?'destination-in':'destination-out'
   ctx.fill(path);art.append(layer)
   const transform='translateY('+(sole?8:-6)+'%) scale(.88)'
   layer.style.transform=transform
   if(!noMotion)layer.animate([{transform:'none'},{transform}],{duration:450,easing:'ease-out'})
  }
  photo.style.visibility='hidden';shown=true;art.classList.add('sdSeparated')
 }
 function spinning(on){spin=on;$('#sdSpin').setAttribute('aria-pressed',on);if(on)wake()}
 function drawPhoto(){
  if(!photo||shown)return
  if(zoom||!yaw&&!pitch){
   photo.style.transform=zoom?'translate('+yaw+'px,'+pitch+'px) scale(1.85)':''
   if(relief?.surface)relief.surface.hidden=true
   photo.style.opacity=''
   return
  }
  if(!relief)relief=createRelief(photo,art)
  if(relief.surface){
   relief.surface.hidden=false;photo.style.opacity='0'
   relief.draw(yaw,pitch)
  }else photo.style.transform='perspective(1650px) rotateY('+yaw+'rad) rotateX('+pitch+'rad)'
 }
 function reset(){
  spinning(false);drag=null;zoom=false;phase=yaw=pitch=0
  if(shown){
   shown=false
   art.querySelectorAll('.sdLayer').forEach(layer=>layer.remove())
   photo.style.visibility=''
  }
  cancelAnimationFrame(frame);frame=0
  art.classList.remove('sdSeparated','sdZoomed');art.style.touchAction=''
  $('#sdZoom').setAttribute('aria-pressed',false)
  $('#sdSplit').setAttribute('aria-pressed',false);$('#sdSplit').lastChild.textContent=' Split'
  hint.textContent=instructions;drawPhoto()
 }
 $('#sdSpin').onclick=()=>{
  if(zoom||shown)reset()
  if(!spin)phase=Math.asin(Math.max(-1,Math.min(1,yaw/.32)))
  spinning(!spin)
 }
 $('#sdZoom').onclick=()=>{
  const enable=!zoom;reset()
  if(enable){
   zoom=true;art.classList.add('sdZoomed');art.style.touchAction='none'
   $('#sdZoom').setAttribute('aria-pressed',true)
   hint.textContent='Drag to inspect · tap Zoom to return';drawPhoto()
  }
 }
 $('#sdSplit').onclick=()=>{
  if(shown){reset();return}
  reset()
  separate()
  $('#sdSplit').setAttribute('aria-pressed',true);$('#sdSplit').lastChild.textContent=' Assemble'
  hint.textContent='Photo layers · approximate sole line'
 }
 $('#sdHome').onclick=reset
 art.onpointerdown=e=>{
  if(!photo||e.button!==0||shown)return
  spinning(false)
  art.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,pitch}
 }
 art.onpointermove=e=>{
  if(!drag||shown)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  const bound=(n,max)=>Math.max(-max,Math.min(max,n))
  yaw=bound(drag.yaw+dx*(zoom?1:.003),zoom?art.clientWidth*.48:.35)
  pitch=bound(drag.pitch+dy*(zoom?1:-.002),zoom?art.clientHeight*.42:.15)
  wake()
 }
 art.onlostpointercapture=()=>drag=null
 stage.onpointermove=e=>{
  if(noMotion||e.pointerType==='touch'||drag||zoom||shown)return
  const rect=stage.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width-.5,y=(e.clientY-rect.top)/rect.height-.5
  art.style.translate=x*24+'px '+y*18+'px'
 }
 stage.onpointerleave=()=>{art.style.translate='0 0'}
 const next=step=>list[(list.indexOf(active)+step+list.length)%list.length]
 function recommendations(random=false){
  const candidates=list.filter(j=>j!==active)
  if(random){for(let k=candidates.length-1;k>0;k--){const m=Math.floor(Math.random()*(k+1));[candidates[k],candidates[m]]=[candidates[m],candidates[k]]}}
  else{
   const seed=active-3,rank=j=>((j-3-seed+40)%40*17)%41
   candidates.sort((a,b)=>rank(a)-rank(b))
   const picks=[]
   for(const brand of ['Nike','Air Jordan','PUMA','adidas']){
    const j=candidates.find(k=>qe[k][8].brand===brand)
    if(j)picks.push(j)
   }
   candidates.splice(0,candidates.length,...picks,...candidates.filter(j=>!picks.includes(j)))
  }
  const target=$('.sdList');target.replaceChildren();target.scrollLeft=0
  for(const j of candidates.slice(0,4)){
   const a=document.createElement('a')
   a.href='/?pair='+j;a.className='sdCard';a.style.setProperty('--swatch',themes(j))
   a.innerHTML='<div class="sdMini"><i>'+icon('arrow')+'</i></div><strong></strong><span></span>'
   a.querySelector('strong').textContent=label(j);a.querySelector('span').textContent=toneName(j)
   a.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();choosePair(j)}
   target.append(a)
   sodaPhoto(j).then(({out})=>{if(a.isConnected)a.firstChild.append(out)}).catch(()=>a.firstChild.insertAdjacentHTML('beforeend',tr(j)))
  }
 }
 async function choosePair(j,push=true){
  const ticket=++serial
  active=j;dispose();art.style.translate='0 0'
  if(mt.open)mt.close()
  if(push)history.pushState({},'','/?pair='+j)
  window.scrollTo({top:0,behavior:'instant'})
  const pair=qe[j],v=pair[8],name=label(j),shade=toneName(j)
  document.title=name+' · '+shade+' · STRYDE'
  theme(j,themes(j))
  $('.sdStamp').textContent=v.brand+'  /  '+fmt(list.indexOf(j)+1)+' OF '+fmt(list.length)
  const headline=textOf(v.name).replace(/^(Nike|PUMA|adidas) /i,'').replace(/ (Retro|Classic|OG|Vintage|Play On)( .*|$)/i,'').replace(/ ’(07|77|96)/,'')
  $('.sdBackdrop').textContent=v.brand==='Air Jordan'?'JORDAN '+(headline.split(' ')[0]):headline
  $('.sdTag').textContent=shade.split(/ · | \/ /)[0].slice(0,23)
  $('.sdName h1').textContent=name;$('.sdName p').textContent=shade
  $('.sdName small').textContent=v.sport+' · '+v.cut+' top · '+textOf(v.sku)
  $('.sdBuy strong').textContent=Pt(pair[3])
  resizeTitle();syncIcons()
  $('#sdSplit').lastChild.textContent=' Split'
  hint.textContent='Loading sneaker…'
  for(const key of ['Spin','Zoom','Split','Home'])$('#sd'+key).disabled=true
  try{
   const result=await sodaPhoto(j)
   if(ticket!==serial)return
   photo=result.out;photo.role='img';photo.setAttribute('aria-label',name+' · '+shade);photo.className='sdPhoto'
   if(result.tone&&(!sodaTones[j-3]||product(j).media?.length))theme(j,result.tone)
   art.append(photo)
   if(!noMotion)art.animate([{opacity:0,transform:'translateY(36px) rotate(8deg) scale(.75)'},{opacity:1,transform:'none'}],{duration:670,easing:'cubic-bezier(.17,.83,.24,1)'})
   hint.textContent=instructions
   for(const key of ['Spin','Zoom','Split','Home'])$('#sd'+key).disabled=false
  }catch{
   if(ticket!==serial)return
   art.innerHTML=tr(j);art.classList.add('sdFail');hint.textContent='Photo view'
  }
  recommendations()
 }
 $('#sdDetail').onclick=()=>sc(active)
 $('#sdLike').onclick=()=>{sm(active);syncIcons()}
 $('#sdBag').onclick=()=>Ya()
 $('#sdprev').onclick=()=>choosePair(next(-1));$('#sdnext').onclick=()=>choosePair(next(1))
 $('#sdShuffle').onclick=()=>recommendations(true)
 $('#sdshare').onclick=async()=>{
  try{if(navigator.share)await navigator.share({title:document.title,url:location.href});else{await navigator.clipboard.writeText(location.href);hint.textContent='Link copied'}}catch{hint.textContent='Share this page using your browser'}
 }
 document.addEventListener('click',e=>{
  const item=e.target.closest('[data-open]')
  if(item&&list.includes(+item.dataset.open)){e.preventDefault();e.stopPropagation();choosePair(+item.dataset.open)}
  if(e.target.closest('[data-act=collection]')){e.stopPropagation();location.assign('/')}
 },true)
 document.addEventListener('keydown',e=>{
  if(mt.open||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();choosePair(next(e.key==='ArrowRight'?1:-1))}
 })
 window.addEventListener('popstate',()=>{const j=+new URLSearchParams(location.search).get('pair');if(list.includes(j))choosePair(j,false);else location.reload()})
 choosePair(initial,false)
}

// A shallow relief preserves original colours and seams. Limit the orbit to
// the photographed side so no mirrored heel or fabricated outsole is shown.
function createRelief(photo,art){
 const surface=document.createElement('canvas')
 surface.className='sdPhoto sdDepth';surface.setAttribute('aria-hidden','true')
 surface.width=photo.width;surface.height=photo.height
 const gl=surface.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true})
 const fallback={destroy(){}}
 if(!gl)return fallback
 const destroy=()=>{surface.remove();gl.getExtension('WEBGL_lose_context')?.loseContext()}
 try{
  const program=gl.createProgram()
  function shader(type,source){
   const sh=gl.createShader(type)
   gl.shaderSource(sh,source);gl.compileShader(sh)
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
   gl.attachShader(program,sh);gl.deleteShader(sh)
  }
  shader(gl.VERTEX_SHADER,`#version 300 es
  layout(location=0) in vec3 point;
  uniform vec3 view;
  out vec2 uv;
  void main(){
    uv=point.xy;
    vec3 p=vec3(uv.x-.5,(.5-uv.y)*view.z,point.z);
    vec2 c=cos(view.xy),s=sin(view.xy);
    p.xz=mat2(c.x,-s.x,s.x,c.x)*p.xz;
    p.yz=mat2(c.y,s.y,-s.y,c.y)*p.yz;
    gl_Position=vec4(2.*p.x,2.*p.y/view.z,-p.z,1.-p.z*.12);
  }`)
  shader(gl.FRAGMENT_SHADER,`#version 300 es
  precision highp float;
  uniform sampler2D original;
  in vec2 uv;
  out vec4 pixel;
  void main(){pixel=texture(original,uv);if(pixel.a<.01)discard;}`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Relief unavailable')
  gl.useProgram(program)
  const nx=144,ny=80,row=nx+1,points=[],indices=[]
  const mask=document.createElement('canvas');mask.width=row;mask.height=ny+1
  const ctx=mask.getContext('2d');ctx.drawImage(photo,0,0,row,ny+1)
  const pixels=ctx.getImageData(0,0,row,ny+1).data
  // Distance to the outline gives a rounded edge with a flatter sidewall.
  const depth=Float32Array.from({length:row*(ny+1)},(_,i)=>pixels[i*4+3]>120?24:0)
  for(let i=0;i<depth.length;i++)depth[i]=Math.min(depth[i],1+(i%row?depth[i-1]:0),1+(depth[i-row]||0))
  for(let i=depth.length-1;i>=0;i--)depth[i]=Math.min(depth[i],1+(i%row<nx?depth[i+1]:0),1+(depth[i+row]||0))
  for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
   const i=y*row+x,u=x/nx,v=y/ny
   points.push(u,v,.055*Math.sin(Math.min(1,depth[i]/16)*Math.PI/2)+.045*Math.sin(Math.PI*u)-.068)
   if(x&&y)indices.push(i-row-1,i-row,i,i-row-1,i,i-1)
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  const view=gl.getUniformLocation(program,'view')
  art.append(surface)
  return {surface,destroy,draw(yaw,pitch){
   if(gl.isContextLost()){surface.hidden=true;photo.style.opacity='';return}
   gl.uniform3f(view,yaw,pitch,photo.height/photo.width)
   gl.clear(gl.COLOR_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
  }}
 }catch{destroy();return fallback}
}
