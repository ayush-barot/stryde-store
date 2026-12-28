const number=(label,k,v=0)=>input(label,k,v,'number','min="0" required')
const area=(label,k,v)=>'<label>'+label+'<textarea rows="3" name="'+k+'">'+E(v)+'</textarea></label>'
const when=t=>t?new Date(t-new Date(t).getTimezoneOffset()*60000).toISOString().slice(0,16):''
async function settings(){
 const {shop:a={}}=await api('dashboard')
 page('Store settings','<form class="stack">'+input('Seller name & address','seller',a.seller)+input('Support contact','contact',a.contact)+area('Delivery zones · one per line','zones',a.zones?.map(z=>[z.pin,z.fee,z.days,z.cod?'yes':'no'].join(',')).join('\n'))+'<small>PIN, fee in INR, days, COD yes/no. Example 380001,50,3,yes</small>'+number('Included tax rate (%)','tax',a.tax)+input('Coupon code','code',a.code)+number('Discount (%)','percent',a.percent)+number('Minimum spend','minimum',a.minimum)+input('Coupon expiry (local time)','expiry',when(a.expiry),'datetime-local')+tick('publicOffer','Display this coupon to shoppers',a.publicOffer)+submit('Save settings')+'</form>'+B('Back','admin'))
 form(async b=>{
 const zones=b.zones.trim().split('\n').filter(Boolean).map(l=>{let [pin,fee,days,cod]=l.split(',').map(s=>s.trim());return {pin,fee:+fee,days:+days,cod:cod==='yes'}})
 await api('shop',{...b,zones,tax:+b.tax,percent:+b.percent,minimum:+b.minimum,expiry:Date.parse(b.expiry)||0});await loadCatalog();orders(true)
 })
}
function productsPanel(j=3){
 const r=qe[j],p=product(j)
 page('Product manager',select('Edit or add','item',[...nc.map((v,n)=>[n+3,v[1]+" · "+v[8].sku]),...(qe.length<100000?[[qe.length,'+ Add product']]:[])],j)+'<form class="stack">'+input('Display name','name',p.name||r?.[1])+input('Style code','sku',p.sku||r?.[8].sku)+input('Colour','tone',p.tone||r?.[2])+input('Colourway group','family',p.family)+number('Price in INR','price',r?.[3])+number('MRP','mrp',p.mrp||r?.[3])+area('Verified fit notes · UK / US / EU / cm','fit',p.fit)+area('Material & care','care',p.care)+area('Licensed HTTPS photos · one per line','media',p.media?.join('\n'))+area('Multi-angle photos · 12–72 licensed HTTPS frames in order, one per line','spin',p.spin?.join('\n'))+input('Licensed GLB link','model',p.model,'url')+input('Release date (local time)','release',when(p.release),'datetime-local')+select('Matching item','match',[[0,'None'],...nc.map((v,n)=>[n+3,v[1]+" · "+v[8].sku])],p.match)+tick('hidden','Archive from listing',p.hidden)+tick('verified','I verified the source, listing, media rights and sale price. Enable checkout for stocked sizes.',p.verified)+submit('Save product')+'</form>'+B('Admin panel','admin'))
 $('[name=item]').onchange=e=>productsPanel(+e.target.value)
 form(async b=>{await api('product',{...b,j,spin:b.spin.trim().split('\n').map(s=>s.trim()).filter(Boolean),media:b.media.trim().split('\n').map(s=>s.trim()).filter(Boolean),price:+b.price,mrp:+b.mrp,hidden:!!b.hidden,verified:!!b.verified,release:Date.parse(b.release)||0});location.reload()})
}
async function analytics(){
 const [data,all]=await Promise.all([api('dashboard'),api('admin')])
 const paid=all.filter(o=>!o.extra.cancelled&&o.extra.payment!=='Pending')
 const count=k=>data.counts.find(c=>c.kind===k)?.n||0
 page('Store activity',strip(Pt(paid.reduce((n,o)=>n+o.total,0)),'Gross order value including COD · before refunds')+'<div class="bill">'+['View','Bag','Checkout','Placed','request','cancel'].map(k=>'<p>'+E(k)+'<b>'+count(k)+'</b></p>').join('')+'<p>Orders per checkout <b>'+(count('Checkout')?(100*count('Placed')/count('Checkout')).toFixed(1)+'%':'—')+'</b></p><small>Signed-in events · counts include repeat visits.</small></div><h3>Review queue</h3>'+(data.reviews.map(r=>'<div class="bill">'+qe[r.j][1]+' · '+r.stars+'/5<p>'+E(r.body)+'</p>'+E(r.photo)+action('yes'+r.id,'Approve')+action('no'+r.id,'Reject')+'</div>').join('')||'No reviews pending.')+'<h3>Messages</h3>'+(data.notifications.map(n=>E(n.status)+' · '+n.n).join(' / ')||'No delivery attempts')+'<h3>Recent changes</h3>'+data.events.map(e=>'<div><small>'+date(e.at)+'</small>'+E(e.kind)+' · '+E(Object.values(JSON.parse(e.info)).join(' · '))+'</div>').join('')+B('Admin panel','admin'))
 data.reviews.forEach(r=>[true,false].forEach(approve=>click((approve?'yes':'no')+r.id,async()=>{await api('moderate',{id:r.id,approve});analytics()})))
}
async function intake(){
 const known=nc.map((r,i)=>[i+3,r[8].sku,r[1]])
 page('Stock import',strip('Size inventory','Exact SKU · size · quantity')+'<p>Enter physical counts in the qty column. Blank counts are skipped. Enter 0 to clear a size. Changes are reviewed before saving. This cannot release an unverified listing.</p>'+action('template','Download current stock sheet')+action('blankTemplate','Download blank template')+'<label>Supplier file<input type="file" id="stockSheet" accept=".csv,text/csv"></label><div id="previewStock"></div>'+B('Back','admin'))
 const snapshot=await api('stock')
 click('blankTemplate',()=>downloadSheet(true))
 click('template',()=>downloadSheet(false))
 function downloadSheet(blank){
 const rows=known.flatMap(([j,sku])=>sizes(j).map(s=>[sku,qe[j][8].sizeMap?.[s]||s,blank?'':snapshot[j+'-'+s]??0]))
 const a=document.createElement('a')
 a.download=blank?'STRYDE-template.csv':'STRYDE-inventory.csv';a.href=URL.createObjectURL(new Blob(['sku,size,qty\r\n'+rows.map(row=>row.join(',')).join('\r\n')],{type:'text/csv'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 $('#stockSheet').onchange=async e=>{
 const v=$('#previewStock');v.replaceChildren();warn('')
 const file=e.target.files[0];if(!file)return
 if(file.size>4000000)return warn('Choose a CSV under 4 MB.')
 try{
 const lines=(await file.text()).trim().split(/\r?\n/);if(lines.shift().trim()!=='sku,size,qty')throw Error('Expected sku,size,qty')
 const seen=new Set(),items=[]
 for(const row of lines){
 const parts=row.split(',').map(x=>x.trim()),[sku,label,qty]=parts
 if(parts.length===3&&qty==='')continue
 const id=known.find(x=>x[1]===sku)?.[0],map=qe[id]?.[8]?.sizeMap,size=map?Object.keys(map).find(k=>map[k]===label):label,key=id+'-'+Number(size)
 if(!id||parts.length!==3||!/^\d{1,2}$/.test(size)||!sizes(id).includes(+size)||!/^\d{1,4}$/.test(qty)||seen.has(key))throw Error('Check duplicate, size or quantity for '+sku)
 seen.add(key)
 const previous=snapshot[key]||0
 if(previous!==+qty)items.push({j:id,s:+size,sku,qty:+qty,previous})
 }
 if(!items.length)return warn('No changes detected.')
 if(items.length>80)return warn('Import up to 80 changes per batch.')
 v.innerHTML=items.map(i=>'<p>'+E(i.sku)+' · '+sizeName(i.j,i.s)+' · '+i.previous+' → '+i.qty+'</p>').join('')+action('applyStock','Confirm '+items.length+' stock changes')
 click('applyStock',async()=>{await api('intake',{items});await loadCatalog();page('Stock updated',items.length+' size counts updated.'+B('Admin panel','admin'))})
 }catch(e){warn(e)}
 }
}
