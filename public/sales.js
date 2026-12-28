const tick=(k,t,on=false)=>'<label class="tick"><input type="checkbox" name="'+k+'" '+(on?'checked':'')+'>'+E(t)+'</label>'
function book(){
 const entries=me.book
 page('Address book',entries.map((a,i)=>'<div class="bill"><b>'+E(a.label)+(i?'':' · Default')+'</b><p>'+E([a.name,a.street,a.city,a.state,a.pin].join(', '))+'</p>'+action('edit'+i,'Edit')+(i?action('use'+i,'Make default'):'')+action('delete'+i,'Delete')+'</div>').join('')+(entries.length<8?action('newAddress','Add address'):'')+B('My profile','profile'))
 async function saveBook(a){me.book=await api('book',{value:a});book()}
 function edit(i){
 const a=entries[i]||me.profile
 page('Save address','<form class="stack">'+input('Address label','label',a.label||'Home')+fields(a)+submit('Save address')+'</form>')
 form(b=>{const copy=[...entries];copy[i]=b;return saveBook(copy)})
 }
 click('newAddress',()=>edit(entries.length))
 entries.forEach((a,i)=>{
 const rest=entries.filter((_,k)=>k!==i)
 click('edit'+i,()=>edit(i));click('delete'+i,()=>saveBook(rest));click('use'+i,()=>saveBook([a,...rest]))
 })
}
function bill(q){
 return '<div class="bill"><p>Subtotal <b>'+Pt(q.subtotal)+'</b></p><p>Coupon <b>−'+Pt(q.discount)+'</b></p><p>Delivery · '+q.shipping.days+' days <b>'+Pt(q.shipping.fee)+'</b></p><p>Included item tax <b>'+Pt(q.tax)+'</b></p><p><strong>Total</strong><strong>'+Pt(q.total)+'</strong></p></div>'
}
function resumeBuy(token){
 const [_,j,s]=token.split('-')
 if(!visiblePair(+j)||!live(+j)||!sizes(+j).includes(+s)||!(allStock[j+'-'+s]>0))return page('Unavailable','Your chosen size is unavailable. Choose another size or pair.'+B('View bag','bag'))
 checkout({j:+j,s:+s,q:1})
}
function checkout(single=null){
 if(!ready)return profile()
 if(!me.email)return auth(single?'buy-'+single.j+'-'+single.s:'checkout')
 const orderLines=single?[single]:Ct
 if(!orderLines.length)return Ya()
 if(orderLines.some(i=>i.j<3||!live(i.j)))return page('Review bag','Remove preview pairs before checking out.'+B('Edit bag','bag'))
 event('Checkout')
 const items=orderLines.map(({j,s,q})=>({j,s,q}))
 const subtotal=items.reduce((sum,i)=>sum+qe[i.j][3]*i.q,0)
 const offer=catalog.offer
 const eligible=offer&&offer.expiry>Date.now()&&subtotal>=offer.minimum
 const list=me.book
 page(single?'Buy now':'Checkout',strip('Delivery',single?'Only this pair will be ordered. Your bag stays unchanged.':'India · Review charges before placing your order')+'<div>'+itemRows(items)+'</div>'+(list.length?select('Saved addresses','saved',list.map((v,i)=>[i,v.label+' · '+v.pin])):'')+'<form class="stack">'+fields(list[0]||me.profile)+offerText(subtotal)+input('Coupon (optional)','code')+(eligible?action('applyOffer','Apply '+offer.code):'')+tick('optIn','Send order updates by email or SMS when available')+'<div id="quote"></div>'+submit('Review order')+'</form>'+(single?action('editPair','Change size'):B('Edit bag','bag'))+action('checkoutHelp','Shipping & returns'))
 if(single)click('editPair',()=>{if($('#orderOptions')){panel.close();$('#orderOptions').scrollIntoView({block:'center'})}else showPair(single.j)})
 click('checkoutHelp',policies)
 const f=$('#content form')
 let q=null
 function reset(){q=null;$('#quote').innerHTML='';f.querySelector('.cta').textContent='Review order'}
 click('applyOffer',()=>{f.elements.code.value=offer.code;reset()})
 f.oninput=e=>{if(e.target.name!=='method'&&e.target.name!=='optIn')reset()}
 if(list.length)$('[name=saved]').onchange=e=>{reset();for(const [k,v] of Object.entries(list[e.target.value]))if(f.elements[k])f.elements[k].value=v}
 form(async b=>{
 const {code,method,optIn,...address}=b
 if(!q){
 const quote=await api('quote',{items,code,address})
 if(!f.isConnected||[...Object.entries(address),['code',code]].some(([k,v])=>f.elements[k].value!==v))return
 q=quote
 const choices=[...(q.shipping.cod?[['cod','Cash on delivery']]:[]),...(catalog.online?[['online','UPI / card via Razorpay']]:[])]
 if(!choices.length){q=null;throw Error('No payment option for this PIN.')}
 $('#quote').innerHTML=bill(q)+select('Payment','method',choices)
 f.querySelector('.cta').textContent='Place order · '+Pt(q.total)
 return
 }
 await sequence
 const key=(single?'direct:':'pending:')+cacheKey()+JSON.stringify(items),id=er[key]||crypto.randomUUID();er[key]=id
 const result=await api('checkout',{items,direct:!!single,total:q.total,id,address,code,method,optIn:!!optIn})
 er[key]='';if(!single)Ct=[];Vn();me.profile=address
 await orders(false,result.id)
 })
}
const status=o=>o.extra.cancelled?'Cancelled':o.extra.request?.status||stages[o.stage]
function receipt(o){
 const x=o.extra,a=o.address
 const win=window.open('','_blank')
 if(!win)return warn('Allow a new tab to print the invoice.')
 win.opener=null
 win.document.write('<!doctype html><meta charset=utf-8><title>STRYDE '+o.id+'</title><style>body{max-width:720px;margin:40px auto;font:16px/1.6 system-ui;padding:20px}p{display:flex;justify-content:space-between;border-bottom:1px solid #ddd}button{padding:12px}@media print{button{display:none}}</style><h1>STRYDE · Invoice</h1>'+E(x.seller)+' · '+E(x.contact)+'<p>'+E(o.id)+' · '+date(o.created)+'</p><p>'+E([a.name,a.street,a.city,a.state,a.pin].join(', '))+'</p>'+o.items.map(i=>'<p>'+E(i.name)+' · '+E(i.sku)+' '+sizeName(i.j,i.s)+' × '+i.q+'<b>'+Pt(i.price*i.q)+'</b></p>').join('')+(x.shipping?bill({...x,total:o.total}):Pt(o.total))+'<p>'+E(x.payment)+' · '+E(status(o))+'</p><button onclick="print()">Print / Save PDF</button>')
 win.document.close()
}
function exportOrders(all){
 const rows=[['Order','Date','Status','Payment','INR'],...all.map(o=>[o.id,new Date(o.created).toISOString(),status(o),o.extra.payment,o.total])]
 const a=document.createElement('a');a.download='stryde-orders.csv';a.href=URL.createObjectURL(new Blob([rows.map(r=>r.join(',')).join('\n')],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
async function orders(admin=false,id=null){
 const title=admin?'Admin panel':'My orders'
 page(title,'Loading orders…')
 const version=view
 try{
 const all=await api(admin?'admin':'orders')
 if(version!==view||!panel.open)return
 if(!admin&&!id){
  const pending=all.filter(o=>!o.extra.cancelled&&(o.extra.link||catalog.carrier&&o.stage>=2&&o.stage<4)).slice(0,4)
  if(pending.length){
   await Promise.allSettled(pending.map(o=>api('transition',{id:o.id,stage:o.stage,task:o.extra.link?'payment':'carrier',revision:o.revision})))
   if(version!==view||!panel.open)return
   const updated=await api('orders');all.splice(0,all.length,...updated)
  }
 }
 if(version!==view||!panel.open)return
 const o=all.find(x=>x.id===id)
 if(!o){
 page(title,(admin?strip(all.filter(i=>i.stage<4&&!i.extra.cancelled).length+' active',all.length+' orders')+B('Launch checklist','launchChecklist','cta')+B('Store health','readiness')+B('Stock import','intake')+B('Manage inventory','inventory','cta')+B('Products & drops','productsPanel')+B('Delivery, tax & coupons','settings')+B('Analytics & moderation','analytics')+action('csv','Export orders'):'')+(all.length?input('Search orders','lookup')+select('Status','filter',[['','All orders'],...[...new Set(all.map(status))].map(s=>[s,s])])+'<div id="results"></div>':'<p>No orders yet.</p>')+B('My profile','profile'))
 click('csv',()=>exportOrders(all))
 if(!all.length)return
 const term=$('[name=lookup]'),filter=$('[name=filter]')
 function render(n=0){
 const matches=all.filter(i=>(!filter.value||status(i)===filter.value)&&[i.id,i.address.name,...i.items.map(a=>a.name)].join(' ').toLowerCase().includes(term.value.toLowerCase()))
 $('#results').innerHTML=matches.slice(n,n+10).map(i=>'<button class="panelrow" data-id="'+i.id+'">'+tr(i.items[0].j)+'<div><b>#'+i.id.slice(0,8).toUpperCase()+' · '+Pt(i.total)+'</b><small>'+date(i.created)+'</small></div><span class="pill">'+E(status(i))+'</span></button>').join('')+(matches.length?'':'No matching orders')+(n?action('previous','Previous'):'')+(matches.length>n+10?action('nextPage','Next'):'')
 click('previous',()=>render(n-10));click('nextPage',()=>render(n+10))
 content.querySelectorAll('[data-id]').forEach(el=>el.onclick=()=>orders(admin,el.dataset.id))
 }
 term.oninput=filter.onchange=()=>render();render();return
 }
 const a=o.address,x=o.extra,r=x.request
 const controls=[]
 function op(key,label,fn){controls.push([key,fn]);return action(key,label)}
 const run=async(task,data={})=>{
 const result=await api('transition',{id,task,stage:o.stage,revision:o.revision,...data})
 if(result.url&&!admin){location.assign(result.url);return}
 await orders(admin,id)
 }
 const panelForm=(heading,body,fn)=>{
 page(heading,'<form class="stack">'+body+submit('Confirm')+'</form>'+action('goBack','Back'))
 click('goBack',()=>orders(admin,id));form(fn)
 const line=$('#content [name=index]'),size=$('#content [name=size]')
 if(line&&size){
  line.onchange=()=>{
   const item=o.items[+line.value]
   size.innerHTML=options([[0,'Refund'],...sizes(item.j).filter(s=>s!==item.s).map(s=>[s,'Exchange for '+sizeName(item.j,s)])])
  }
  line.onchange()
 }
 }
 let tools=''
 if(!x.cancelled){
 if(x.payment==='Pending'&&(!admin||x.link))tools+=op('pay','Pay / check payment',()=>run('payment'))
 if(o.stage<2&&!x.link&&!x.reserving)tools+=op('cancelOrder','Cancel order',()=>panelForm('Cancel order','<p>Release the items and cancel this order?</p>',()=>run('cancel')))
 if(admin&&o.stage<4&&x.payment!=='Pending'){
 tools+=op('advance','Mark as '+stages[o.stage+1],()=>panelForm('Update delivery',o.stage===1?input('Courier and AWB','tracking'):'Confirm '+stages[o.stage+1],b=>run('advance',b)))
 if(o.stage>=2&&catalog.carrier)tools+=op('carrier','Sync courier status',()=>run('carrier'))
 }
 if(!admin&&o.stage===4){
 if(!r&&!x.parent&&Date.now()-o.history[4]<=14*86400000)tools+=op('request','Return or exchange',()=>panelForm('Request pickup',select('Item line','index',o.items.map((v,n)=>[n,v.name+' · '+sizeName(v.j,v.s)]))+select('Request','size',[[0,'Refund']])+input('Reason','reason')+'<small>Pickup at your delivery address. Requests cover the whole selected item line.</small>',b=>run('request',{index:+b.index,size:+b.size,reason:b.reason})))
 tools+=op('repeat','Add again at current prices',()=>buyAgain(o))
 tools+=op('review','Review purchase',()=>panelForm('Verified review',select('Pair','j',o.items.map(i=>[i.j,i.name]))+select('Stars','stars',[5,4,3,2,1].map(n=>[n,n]))+select('Fit','fit',['True to size','Runs small','Runs large'].map(t=>[t,t]))+input('Your experience','body')+input('Photo URL (optional)','photo','','url'),async b=>{await api('review',{...b,id,j:+b.j,stars:+b.stars});page('Review received','Waiting for moderation.'+B('Orders','orders'))}))
 }
 }
 if(r){
 tools+='<p>'+E([r.status,r.reason,r.pickup,r.replacement].filter(Boolean).join(' · '))+'</p>'
 if(admin&&catalog.pickup&&r.status==='Requested')tools+=op('pickup','Schedule Shiprocket pickup',()=>panelForm('Book return pickup',['length','breadth','height','weight'].map(k=>input(k+(k==='weight'?' (kg)':' (cm)'),k,'','number','step="0.01" min="0.01" required')).join('')+'<p>Confirm to book the customer pickup with the courier.</p>',b=>run('pickup',b)))
 if(admin&&['Requested','Pickup booked','Inspecting'].includes(r.status)){
 tools+=op('resolve',r.status==='Requested'?'Book pickup':r.status==='Pickup booked'?'Start inspection':'Accept after inspection',()=>panelForm('Update return',r.status==='Requested'?input('Pickup booking reference','reference'):'Confirm the next step',b=>run('resolve',b)))+op('reject','Reject request',()=>panelForm('Reject request','Release reserved exchange stock?',()=>run('resolve',{reject:true})))
 }
 }
 if(x.refund){
 tools+='<p>Refund · '+Pt(x.refund.amount)+' · '+E(x.refund.status)+' '+E(x.refund.reference)+'</p>'
 if(admin&&x.paymentId&&['Due','Pending'].includes(x.refund.status))tools+=op('payRefund',x.refund.reference?'Check provider refund':'Refund original payment',()=>panelForm('Razorpay refund','<p>'+E(x.refund.reference||'Confirm refund of '+Pt(x.refund.amount)+' to the original payment method.')+'</p>',()=>run('payRefund')))
 if(admin&&!x.paymentId&&x.refund.status==='Due')tools+=op('refund','Record completed refund',()=>panelForm('Record refund',input('External payment reference','reference')+'<p>Record only after funds are returned. No money is transferred here.</p>',b=>run('refund',b)))
 }
 page('Track order',strip('#'+id.slice(0,8).toUpperCase(),date(o.created)+' · '+(x.payment||'COD')+' · '+Pt(o.total))+(x.cancelled?'<h3>Cancelled</h3>':'<ol class="trail">'+stages.map((step,i)=>'<li class="'+(o.stage>=i?'done':'')+'">'+step+(o.history[i]?'<time>'+date(o.history[i])+'</time>':'')+'</li>').join('')+'</ol>')+'<p>'+E([o.tracking,x.carrier,x.eta].filter(Boolean).join(' · '))+'</p><div>'+itemRows(o.items)+'</div>'+(x.shipping?bill({...x,total:o.total}):'')+'<div><h4>'+E(a.name)+'</h4>'+E([a.street,a.city,a.state,a.pin,a.phone].join(', '))+'</div>'+tools+action('invoice','Invoice · Print / PDF')+action('refresh','Refresh status')+B('All orders',admin?'admin':'orders'))
 controls.forEach(([key,fn])=>click(key,fn))
 click('refresh',()=>orders(admin,id));click('invoice',()=>receipt(o))
 if(!admin&&!x.cancelled&&o.stage<4){
 const current=view
 async function poll(){
 if(current!==view||!panel.open||!panel.classList.contains('store'))return
 if(!document.hidden)try{
 if(x.link&&x.payment==='Pending')await api('transition',{id,task:'payment',revision:o.revision})
 if(catalog.carrier&&o.stage>=2&&o.stage<4)await api('transition',{id,task:'carrier',stage:o.stage,revision:o.revision})
 const next=(await api('orders')).find(i=>i.id===id)
 if(current===view&&panel.open&&panel.classList.contains('store')&&next?.revision!==o.revision)return orders(false,id)
 }catch{warn('Unable to sync. Retrying…')}
 setTimeout(poll,15000)
 }setTimeout(poll,15000)
 }
 }catch(e){warn(e)}
}
