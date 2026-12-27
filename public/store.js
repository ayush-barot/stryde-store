var store=(()=>{
 const $=s=>document.querySelector(s),panel=mt,content=fi
 const escape=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
 const stages=['Order placed','Packed','Shipped','Out for delivery','Delivered']
 const date=x=>new Date(x).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'})+' IST'
 const button=(text,action,style='minor')=>'<button type="button" class="'+style+'" data-store="'+action+'">'+escape(text)+'</button>'
 const submit=text=>'<button class="cta accent">'+escape(text)+'</button>'
 const strip=(title,sub)=>'<div class="strip"><h3>'+escape(title)+'</h3><small>'+escape(sub)+'</small></div>'
 let me,ready=false,previous='',sequence=Promise.resolve(),stock={},view=0
 async function api(route,data){
 const res=await fetch('/api/'+route,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{cache:'no-store'})
 const result=await res.json()
 if(!res.ok)throw Error(result.error||'Please retry')
 return result
 }
 const warn=e=>{const target=$('#storeError');if(target)target.textContent=e.message||e}
 function page(title,body){
 view++
 en(title,'<div class="stack">'+body+'<div role="alert" id="storeError"></div></div>')
 panel.className='store'
 }
 const cacheKey=()=>me?.email?'bag:'+me.email:'guestCart'
 function save(){
 if(!ready)return
 try{er[cacheKey()]=JSON.stringify(Ct)}catch{}
 const data=JSON.stringify(gt)
 if(data===previous)return
 previous=data
 if(!me.email){er.guestHearts=data;return}
 sequence=sequence.then(()=>api('likes',{likes:JSON.parse(data)})).catch(()=>{previous='';$('#account').title='Wishlist sync failed. Tap account to retry.';warn('Wishlist sync failed. Please retry.')})
 }
 async function init(){
 const user=await api('me')
 const guest=JSON.parse(er.guestHearts||'[]')
 me=user
 const pending=JSON.parse(er.guestCart||'[]')
 const cart=JSON.parse(er[cacheKey()]||'[]')
 if(me.email){
 for(const item of pending){const found=cart.find(x=>x.j===item.j&&x.s===item.s);if(found)found.q+=item.q;else cart.push(item)}
 er.guestCart='[]';er.guestHearts='[]'
 }
 Ct=cart;gt=[...new Set([...(me.likes||[]),...guest])]
 previous=JSON.stringify(me.likes||[])
 ready=true;Vn()
 $('#account').setAttribute('aria-label',me.email?'My profile':'Sign in')
 if(location.hash==='#checkout'){history.replaceState(null,'',location.pathname);checkout()}
 }
 function auth(next='profile',create=false){
 const label=create?'Create account':'Sign in'
 const path='/signin-with-chatgpt?return_to='+encodeURIComponent(next==='checkout'?'/#checkout':'/')
 page(label,strip('Your STRYDE','Keep your wishlist, track deliveries and check out faster.')+(me.local?
 '<form class="stack"><label>Email<input name="email" required type="email" autocomplete="email"></label><label>Password<input type="password" name="password" minlength="12" maxlength="128" required placeholder="At least 12 characters" autocomplete="'+(create?'new':'current')+'-password"></label>'+submit(label)+'</form>'+button(create?'Already registered? Sign in':'Create an account','switch'):
 '<a class="cta" target="_top" href="'+path+'">Continue with ChatGPT</a>'))
 if(me.local){$('#content [data-store=switch]').onclick=()=>auth(next,!create);form(async b=>{await api(create?'register':'login',b);await init();next==='checkout'?checkout():profile()})}
 }
 function form(fn){
 $('#content form').onsubmit=async e=>{
 e.preventDefault()
 const el=e.currentTarget,action=el.querySelector('.cta')
 if(action.disabled)return
 action.disabled=true;warn('')
 try{await fn(Object.fromEntries(new FormData(el)))}catch(e){warn(e)}finally{action.disabled=false}
 }
 }
 function profile(){
 if(!ready)return page('Connecting','<p>Store unavailable. Please reconnect.</p>'+button('Retry','retry'))
 if(!me.email)return auth()
 save()
 page('My profile',strip(me.profile.name||'My account',me.email)+button('My orders & tracking','orders','cta')+button('Wishlist · '+gt.length,'wishlist')+button('Delivery address','address')+(me.admin?button('Admin panel','admin','cta accent'):'')+(me.local?button('Sign out','logout'):'<a class="minor" href="/signout-with-chatgpt?return_to=%2F" target="_top">Sign out</a>'))
 }
 function fields(){
 return '<div class="fields">'+[['name','Full name','name',70],['phone','Mobile number','tel-national',10],['street','House, street and locality','street-address',180],['city','City','address-level2',60],['state','State or UT','address-level1',60],['pin','PIN code','postal-code',6]].map(([k,label,auto,max])=>'<label class="'+(['name','street'].includes(k)?'full':'')+'">'+label+'<input required name="'+k+'" maxlength="'+max+'" autocomplete="'+auto+'" '+(k==='pin'||k==='phone'?'inputmode="numeric" pattern="[0-9]{'+max+'}"':'')+' value="'+escape(me.profile[k])+'"></label>').join('')+'</div>'
 }
 function addressPage(){page('Delivery address','<form class="stack">'+fields()+submit('Save address')+'</form>'+button('My profile','profile'));form(async b=>{me.profile=await api('profile',b);profile()})}
 const itemRows=items=>items.map(i=>'<div class="panelrow">'+tr(i.j)+'<div><b>'+escape(i.name||qe[i.j][1])+'</b><small>UK '+i.s+' · Qty '+i.q+'</small></div><b>'+Pt((i.price||qe[i.j][3])*i.q)+'</b></div>').join('')
 async function availability(j){
 const box=$('#choices'),add=$('#cartAdd')
 add.disabled=true
 function apply(){
 box.querySelectorAll('button').forEach(b=>b.disabled=!(stock[j+'-'+b.textContent]>0))
 add.disabled=!box.querySelector('button:not(:disabled)')
 $('#warn').textContent=add.disabled?'Sold out in all sizes.':'Choose an available UK size.'
 }
 try{stock=await api('stock');if(box===$('#choices'))apply()}catch{if(box===$('#choices'))$('#warn').textContent='Unable to check inventory.'}
 }
 async function checkout(){
 if(!ready)return profile()
 if(!me.email)return auth('checkout')
 if(!Ct.length)return Ya()
 if(Ct.some(i=>i.j<3))return page('Concept pair','Motion Lab prototypes are display-only. Remove them to continue.'+button('Review bag','bag'))
 const items=Ct.map(({j,s,q})=>({j,s,q})),total=items.reduce((t,i)=>t+i.q*qe[i.j][3],0)
 const key=cacheKey()+':'+JSON.stringify(items)
 const id=er[key]||crypto.randomUUID();er[key]=id
 page('Checkout',strip(Pt(total),'Cash on delivery · Free shipping in India')+'<div>'+itemRows(items)+'</div><form class="stack"><h3>Delivery details</h3>'+fields()+'<small>We’ll save this address to your profile. Pay the delivery agent when your order arrives.</small>'+submit('Place COD order · '+Pt(total))+'</form>'+button('Edit bag','bag'))
 form(async address=>{
 const out=await api('checkout',{items,total,id,address})
 er[key]='';Ct=[];Vn();me.profile=address
 await orders(false,out.id)
 })
 }
 function inventory(){
 page('Manage inventory','<form class="stack"><label>Pair<select name="j">'+nc.map((r,k)=>'<option value="'+(k+3)+'">'+escape(r[1])+'</option>').join('')+'</select></label><label>UK size<select name="s"></select></label><label>Available units<input type="number" min="0" max="9999" required name="qty"></label><small id="stockNote">Loading stock…</small>'+submit('Update inventory')+'</form>'+button('Admin panel','admin'))
 const f=$('#content form'),{j,s,qty}=f.elements
 f.querySelector('.cta').disabled=true
 s.onchange=()=>{qty.value=stock[j.value+'-'+s.value]||0;$('#stockNote').textContent='Current stock · '+qty.value}
 j.onchange=()=>{s.innerHTML=([30,38].includes(+j.value)?[3,4,5,6,7,8]:[5,6,7,8,9,10,11,12]).map(n=>'<option>'+n+'</option>').join('');s.onchange()}
 api('stock').then(data=>{if(f.isConnected){stock=data;j.onchange();f.querySelector('.cta').disabled=false}}).catch(warn)
 form(async b=>{await api('stock',{j:+b.j,s:+b.s,qty:+b.qty});stock[b.j+'-'+b.s]=+b.qty;$('#stockNote').textContent='Saved · UK '+b.s+' · '+b.qty+' available'})
 }
 async function orders(admin=false,id=null){
 const title=admin?'Admin panel':'My orders'
 page(title,'Loading orders…')
 const version=view
 try{
 const all=await api(admin?'admin':'orders')
 if(version!==view||!panel.open)return
 let o=all.find(x=>x.id===id)
 if(o){
 const a=o.address
 page('Track order',strip('#'+o.id.slice(0,8).toUpperCase(),date(o.created)+' · COD · '+Pt(o.total))+'<div><ol class="trail">'+stages.map((step,i)=>'<li class="'+(o.stage>=i?'done':'')+'">'+step+(o.history[i]?'<time>'+date(o.history[i])+'</time>':'')+'</li>').join('')+'</ol>'+(o.tracking?'<b>Courier / AWB</b><p>'+escape(o.tracking)+'</p>':'')+'</div><div>'+itemRows(o.items)+'</div><div><h4>Delivery to '+escape(a.name)+'</h4>'+escape([a.street,a.city,a.state,a.pin].join(', '))+'<small>'+escape(a.phone)+'</small></div>'+(admin&&o.stage<4?'<form class="stack">'+(o.stage===1?'<label>Courier and tracking number<input name="tracking" required maxlength="100"></label>':'')+submit('Mark as '+stages[o.stage+1])+'</form>':'')+button('Refresh status','refresh')+button('All orders',admin?'admin':'orders'))
 $('#content [data-store=refresh]').onclick=()=>orders(admin,id)
 if(admin&&o.stage<4)form(async b=>{await api('advance',{...b,id,stage:o.stage});orders(true,id)})
 if(!admin&&o.stage<4){
 const current=view
 async function poll(){
 if(current!==view||!panel.open||!panel.classList.contains('store'))return
 if(!document.hidden)try{const next=(await api('orders')).find(order=>order.id===id);if(current===view&&panel.open&&panel.classList.contains('store')&&next?.stage!==o.stage)return orders(false,id)}catch{warn('Unable to sync. Retrying…')}
 setTimeout(poll,12000)
 }setTimeout(poll,12000)
 }
 }else{
 page(title,(admin?strip(all.filter(i=>i.stage<4).length+' active',all.length+' orders · '+Pt(all.reduce((n,i)=>n+i.total,0))+' COD value')+button('Manage inventory','inventory','cta'):'')+(all.length?'<div>'+all.map(i=>'<button class="panelrow" data-id="'+escape(i.id)+'">'+tr(i.items[0].j)+'<div><b>#'+i.id.slice(0,8).toUpperCase()+' · '+Pt(i.total)+'</b><small>'+date(i.created)+'</small></div><span class="pill">'+stages[i.stage]+'</span></button>').join('')+'</div>':'<p>No orders yet.</p>')+button('My profile','profile'))
 content.querySelectorAll('[data-id]').forEach(el=>el.onclick=()=>orders(admin,el.dataset.id))
 }
 }catch(e){warn(e)}
 }
 const actions={profile,orders:()=>orders(),admin:()=>orders(true),inventory,address:addressPage,bag:Ya,wishlist:()=>$('.shoplinks [data-act=saved]').click(),logout:async()=>{await sequence;await api('logout',{});location.reload()},retry:async()=>{await init();profile()}}
 content.addEventListener('click',e=>{const a=e.target.closest('[data-store]')?.dataset.store;if(a&&Object.hasOwn(actions,a))Promise.resolve(actions[a]()).catch(warn)})
 $('.shoplinks').insertAdjacentHTML('beforeend','<button id="account" aria-label="My profile"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/></svg></button>')
 $('#account').onclick=profile
 init().catch(()=>{$('#account').title='Reconnect'})
 return {save,checkout,availability}
})()
