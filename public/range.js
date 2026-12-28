// Keep the original archive available while fetching the expanded catalogue.
let rangeRequest,rangeReady=false
const cleanModel=v=>{
 const name=v.name.toLowerCase(),brand=v.brand.toLowerCase()+' '
 return (name.startsWith(brand)?name.slice(brand.length):name).replace(/&#39;|&amp;/g,'')
}
const familyKey=v=>v.familyId??=[v.category||"Sneakers",v.brand,v.sizeMap?v.cut:"",cleanModel(v).replace(/[^a-z0-9]/g,'')].join('/')
const variantsFor=j=>nc.filter(row=>!row[8].hidden&&familyKey(row[8])===familyKey(qe[j][8]))
const cdn='https://cdn.shopify.com/s/files/1/'
async function expandRange(){
 if(rangeReady)return
 rangeRequest??=fetch('/range-v2.json').then(r=>{if(!r.ok)throw Error('Catalogue offline');return r.json()})
 let data
 try{data=await rangeRequest}
 catch{
  rangeRequest=null
  $('#allBrands').title='Extended catalogue unavailable. Reload to retry.'
  return
 }
 if(rangeReady)return
 for(const [brand,name,tone,sku,cost,cut,sport,url,files,sizeMap] of data){
  const images=files.map(file=>cdn+file)
  const v={sizeMap,category:sizeMap?sport:'Sneakers',brand,name:E(name.toLowerCase().startsWith(brand.toLowerCase()+' ')?name.slice(brand.length+1):name),tone:E(tone),sku,cut,sport,url,photo:url,k:nc.length,src:images[0]+'&width=480',images}
  const row=[brand,brand+' '+v.name,v.tone,cost,'#f4f4f2','#dcdfdc','Reference price in INR. Confirm stock and sizing before purchase.',[],v]
  nc.push(row);qe.push(row)
 }
 rangeReady=true
}
const tones={White:/white|ivory|sail|chalk|snow|egret/i,Black:/black|noir|onyx|ebony/i,Blue:/blue|navy|azure|aqua|indigo|denim/i,Green:/green|olive|mint|sage|lime/i,Grey:/gr[ae]y|charcoal|slate|graphite/i,Brown:/brown|cocoa|coffee|chocolate|mocha|tan\b/i,Beige:/beige|sand|cream|linen|khaki|oat/i,Red:/red|crimson|scarlet|maroon|burgundy/i,Pink:/pink|rose|blush|fuchsia/i,Purple:/purple|lilac|violet|lavender/i,Yellow:/yellow|lemon|volt/i,Orange:/orange|peach|tangerine/i,Silver:/silver/i,Gold:/gold/i,Multicolour:/multi/i}
function setupRange(){
 const available=nc.filter(r=>!r[8].hidden)
 const matches=available.filter(r=>categoryMatch(r[8]))
 const availableSizes=new Map()
 for(const r of matches){
  const j=r[8].k+3
  if(live(j))for(const n of sizes(j))if(allStock[j+'-'+n]>0)availableSizes.set(n,sizeName(j,n))
 }
 const sizeField=$('#bySize')
 sizeField.hidden=!availableSizes.size
 const sort=$('#sort')
 for(const [key,enabled] of [['available',availableSizes.size>0],['saving',matches.some(r=>markdown(r[8].k+3)>0)],['rating',reviews.length>0]]){
  const option=sort.querySelector('[value="'+key+'"]')
  if(option){option.hidden=!enabled;if(!enabled&&sort.value===key)sort.value=''}
 }
 sizeField.setAttribute('aria-label','Available size')
 sizeField.innerHTML=options([['','All sizes'],...Array.from(availableSizes).sort((a,b)=>a[1].localeCompare(b[1],'en',{numeric:true}))],sizeField.value)
 const colour=$('#byTone')
 colour.innerHTML=options([['','All colours'],...Object.keys(tones).filter(t=>matches.some(r=>tones[t].test(r[8].tone))).map(t=>[t,t])],colour.value)
 const budget=$('#limit')
 const amounts=section==='Socks'?[500,1000,1500,2000,3000]:section==='Sliders'?[1500,2500,4000,6000,10000]:[5000,8000,10000,15000,20000,30000]
 budget.innerHTML=options([['','Any price'],...amounts.filter(n=>matches.some(r=>r[3]<=n)&&matches.some(r=>r[3]>n)).map(n=>[n,'Up to '+Pt(n)])],budget.value)
 const counts=new Map()
 for(const r of matches)counts.set(r[0],(counts.get(r[0])||0)+1)
 const names=[...counts.keys()].sort((a,b)=>a.localeCompare(b))
 const tabs=$('#tabs')
 tabs.innerHTML=['All',...names].map(b=>'<button>'+E(b)+'</button>').join('')
 const brand=$('#allBrands')
 if(!names.includes($i))$i='All'
 brand.innerHTML=options([['All','All brands · '+names.length],...names.map(b=>[b,b+' ('+counts.get(b)+')'])],$i)
 brand.onchange=()=>{$i=brand.value;is()}
 $('#matches').replaceChildren()
}
let pageSize=48,moreRequested=false
function limitGrid(rows){
 if(!moreRequested)pageSize=48
 moreRequested=false
 if(rangeReady){
  const brands=new Set(rows.map(r=>r[0]))
  $('#resultCount').textContent=rows.length.toLocaleString('en-IN')+(rows.length===1?' product':' products')+' · '+brands.size+(brands.size===1?' brand':' brands')
 }
 const suggestions=new Set()
 if($('#query').value.trim()){
  for(const row of rows){
   suggestions.add(row[0]+' '+row[8].name)
   if(suggestions.size===12)break
  }
 }
 $('#matches').innerHTML=[...suggestions].map(s=>'<option value="'+s+'"></option>').join('')
 const more=$('#morePairs')
 more.hidden=rows.length<=pageSize
 more.textContent='Load more · '+pageSize+' of '+rows.length
 $('#allBrands').value=$i
 const here=new URL(location.href)
 if(!here.searchParams.has('pair')){
  const view=$('#angleFilter').value
  if(view)here.searchParams.set('view',view)
  else here.searchParams.delete('view')
  if(location.href!==here.href)history.replaceState(null,'',here)
 }
 if(rows.length>pageSize)rows.length=pageSize
}
const categoryOf=v=>v.category||'Sneakers'
const categoryMatch=v=>(!section||categoryOf(v)===section)&&(!audience||v.cut===audience||v.cut==='Unisex')
const sizeName=(j,s)=>qe[j]?.[8]?.sizeMap?.[s]||'UK '+s
let section='',audience=''
function switchSection(kind,gender,render=true){
 section=kind;audience=gender
 const accessories=['Socks','Sliders'].includes(kind)
 $('#audience').hidden=!accessories

 for(const b of document.querySelectorAll('#departments [data-kind],#audience [data-gender]')){
  b.setAttribute('aria-pressed',b.dataset.kind!==undefined?b.dataset.kind===kind:b.dataset.gender===gender)
 }
 const url=new URL(location.href)
 if(!url.searchParams.has('pair')){
  for(const [k,x] of [['category',kind],['for',gender]])x?url.searchParams.set(k,x):url.searchParams.delete(k)
  history.replaceState(null,'',url)
 }
 if(document.getElementById('allBrands'))setupRange()
 if(render)is()
}
function rangeControls(){
 $('.filters').insertAdjacentHTML('beforebegin',`<div id="departments">
  <div role="group" aria-label="Categories"><button data-kind="">All</button><button data-kind="Sneakers">Sneakers</button><button data-kind="Socks">Socks</button><button data-kind="Sliders">Sliders</button></div>
  <div role="group" id="audience" aria-label="Shop for" hidden><button data-gender="">Everyone</button><button data-gender="Men">Men</button><button data-gender="Women">Women</button></div>
 </div>`)
 $('#departments [aria-label=Categories]').onclick=$('#audience').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.kind!==undefined){
   const keep=audience
   $('#resetFilters').click()
   switchSection(b.dataset.kind,b.dataset.kind==='Socks'||b.dataset.kind==='Sliders'?keep:'')
  }else switchSection(section,b.dataset.gender)
 }
 $('#resetFilters').addEventListener('click',()=>switchSection('','',false),true)
 const initial=['Sneakers','Socks','Sliders'].find(k=>params.get('category')===k)||''
 switchSection(initial,initial&&initial!=='Sneakers'&&['Men','Women'].includes(params.get('for'))?params.get('for'):'',false)
 $('#tabs').insertAdjacentHTML('beforebegin','<select id="allBrands" aria-label="All brands"><option>All</option></select>')
 $('#byTone').innerHTML=options([['','All colours'],...Object.keys(tones).map(t=>[t,t])])
 $('#shoegrid').insertAdjacentHTML('afterend','<button type="button" id="morePairs" hidden></button>')
 $('#morePairs').onclick=()=>{moreRequested=true;pageSize+=48;is()}
 $('#shoegrid').addEventListener('error',e=>{
  const im=e.target
  if(im.tagName!=='IMG')return
  const link=im.closest('a[href]')
  if(!link)return
  const v=qe[new URL(link.href).searchParams.get('pair')]?.[8]
  if(!v?.images)return
  const n=Number(im.dataset.try||0)
  if(n<v.images.length){im.dataset.try=n+1;im.src=v.images[n]}
 },true)
}
