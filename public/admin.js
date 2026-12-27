const number=(label,k,v=0)=>input(label,k,v,'number','min="0" required')
const area=(label,k,v)=>'<label>'+label+'<textarea rows="3" name="'+k+'">'+E(v)+'</textarea></label>'
const when=t=>t?new Date(t-new Date(t).getTimezoneOffset()*60000).toISOString().slice(0,16):''
async function settings(){
 const {shop:a={}}=await api('dashboard')
 page('Store settings','<form class="stack">'+input('Seller name & address','seller',a.seller)+input('Support contact','contact',a.contact)+area('Delivery zones · one per line','zones',a.zones?.map(z=>[z.pin,z.fee,z.days,z.cod?'yes':'no'].join(',')).join('\n'))+'<small>PIN, fee in INR, days, COD yes/no. Example 380001,50,3,yes</small>'+number('Included tax rate (%)','tax',a.tax)+input('Coupon code','code',a.code)+number('Discount (%)','percent',a.percent)+number('Minimum spend','minimum',a.minimum)+input('Coupon expiry (local time)','expiry',when(a.expiry),'datetime-local')+submit('Save settings')+'</form>'+B('Back','admin'))
 form(async b=>{
 const zones=b.zones.trim().split('\n').filter(Boolean).map(l=>{let [pin,fee,days,cod]=l.split(',').map(s=>s.trim());return {pin,fee:+fee,days:+days,cod:cod==='yes'}})
 await api('shop',{...b,zones,tax:+b.tax,percent:+b.percent,minimum:+b.minimum,expiry:Date.parse(b.expiry)||0});await loadCatalog();orders(true)
 })
}
function productsPanel(j=3){
 const r=qe[j],p=product(j)
 page('Product manager',select('Edit or add','item',[...nc.map((v,n)=>[n+3,v[1]]),...(qe.length<100?[[qe.length,'+ Add product']]:[])],j)+'<form class="stack">'+input('Display name','name',p.name||r?.[1])+input('Style code','sku',p.sku||r?.[8].sku)+input('Colour','tone',p.tone||r?.[2])+input('Colourway group','family',p.family)+number('Price in INR','price',r?.[3])+number('MRP','mrp',p.mrp||r?.[3])+area('Verified fit notes · UK / US / EU / cm','fit',p.fit)+area('Material & care','care',p.care)+area('Licensed HTTPS photos · one per line','media',p.media?.join('\n'))+input('Licensed GLB link','model',p.model,'url')+input('Release date (local time)','release',when(p.release),'datetime-local')+select('Matching item','match',[[0,'None'],...nc.map((v,n)=>[n+3,v[1]])],p.match)+tick('hidden','Archive from listing',p.hidden)+tick('verified','I verified the source, listing, media rights and sale price. Enable checkout for stocked sizes.',p.verified)+submit('Save product')+'</form>'+B('Admin panel','admin'))
 $('[name=item]').onchange=e=>productsPanel(+e.target.value)
 form(async b=>{await api('product',{...b,j,media:b.media.trim().split('\n').map(s=>s.trim()).filter(Boolean),price:+b.price,mrp:+b.mrp,hidden:!!b.hidden,verified:!!b.verified,release:Date.parse(b.release)||0});location.reload()})
}
async function analytics(){
 const [data,all]=await Promise.all([api('dashboard'),api('admin')])
 const paid=all.filter(o=>!o.extra.cancelled&&o.extra.payment!=='Pending')
 const count=k=>data.counts.find(c=>c.kind===k)?.n||0
 page('Store activity',strip(Pt(paid.reduce((n,o)=>n+o.total,0)),'Gross order value including COD · before refunds')+'<div class="bill">'+['View','Bag','Checkout','Placed','request','cancel'].map(k=>'<p>'+E(k)+'<b>'+count(k)+'</b></p>').join('')+'<p>Orders per checkout <b>'+(count('Checkout')?(100*count('Placed')/count('Checkout')).toFixed(1)+'%':'—')+'</b></p><small>Signed-in events · counts include repeat visits.</small></div><h3>Review queue</h3>'+(data.reviews.map(r=>'<div class="bill">'+qe[r.j][1]+' · '+r.stars+'/5<p>'+E(r.body)+'</p>'+E(r.photo)+action('yes'+r.id,'Approve')+action('no'+r.id,'Reject')+'</div>').join('')||'No reviews pending.')+'<h3>Messages</h3>'+(data.notifications.map(n=>E(n.status)+' · '+n.n).join(' / ')||'No delivery attempts')+'<h3>Recent changes</h3>'+data.events.map(e=>'<div><small>'+date(e.at)+'</small>'+E(e.kind)+' · '+E(Object.values(JSON.parse(e.info)).join(' · '))+'</div>').join('')+B('Admin panel','admin'))
 data.reviews.forEach(r=>[true,false].forEach(approve=>click((approve?'yes':'no')+r.id,async()=>{await api('moderate',{id:r.id,approve});analytics()})))
}
