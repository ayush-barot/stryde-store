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
 const warn=e=>{const target=$('#storeError');if(target)target.textContent=e.message||e;else console.error(e)}
 function page(title,body){
 view++
 en(title,'<div class="stack">'+body+'<div role="alert" id="storeError"></div></div>')
 panel.className='store'
 }
 const cacheKey=()=>me?.email?'bag:'+me.email:'guestCart'
 function save(){
 if(!ready)return
 try{er[cacheKey()]=JSON.stringify(Ct)}catch{}
 const snapshot=JSON.stringify(Ct)
 if(me.email&&snapshot!==lastBag){
  lastBag=snapshot
  sequence=sequence.then(()=>api('cart',{value:JSON.parse(snapshot)})).catch(()=>{lastBag='';warn('Cart sync failed. Reopen profile to retry.')})
 }
 const data=JSON.stringify(gt)
 if(data===previous)return
 previous=data
 if(!me.email){er.guestHearts=data;return}
 sequence=sequence.then(()=>api('likes',{likes:JSON.parse(data)})).catch(()=>{previous='';$('#account').title='Wishlist sync failed. Tap account to retry.';warn('Wishlist sync failed. Please retry.')})
 }
 async function init(){
 const [user]=await Promise.all([api('me'),loadCatalog(true)])
 const guest=JSON.parse(er.guestHearts||'[]')
 me=user;if(me.local)me.mail=(await api('access')).mailReady
 const pending=JSON.parse(er.guestCart||'[]')
 const cart=me.email?user.cart:pending;lastBag=JSON.stringify(cart)
 if(me.email){
 for(const item of pending){const found=cart.find(x=>x.j===item.j&&x.s===item.s);if(found)found.q+=item.q;else cart.push(item)}
 er.guestCart='[]';er.guestHearts='[]'
 }
 Ct=cart;gt=[...new Set([...(me.likes||[]),...guest])]
 previous=JSON.stringify(me.likes||[])
 ready=true;restoreCollection();Vn();is();
 if(me.email)api('inbox').then(a=>{const n=a.filter(w=>w.active).length;if(n)$('#account').insertAdjacentHTML('beforeend','<b>'+n+'</b>')}).catch(()=>{})
 let selected=+new URLSearchParams(location.search).get('pair');if(qe[selected]?.[8]&&!qe[selected][8].hidden)launchSoda(selected);else document.documentElement.classList.remove('sodaLoading')
 $('#account').setAttribute('aria-label',me.email?'My profile':'Sign in')
 if(new URLSearchParams(location.search).has('inbox'))me.email?alerts():auth()
 if(me.email&&/^#buy-\d{1,5}-\d{1,2}$/.test(location.hash)){
  const intent=location.hash.slice(1)
  history.replaceState(null,'',location.pathname)
  resumeBuy(intent)
 }
 if(location.hash==='#checkout'){history.replaceState(null,'',location.pathname);checkout()}
 }
 function auth(next='profile',create=false,reset=false){
 const label=reset?'Reset password':create?'Create account':'Sign in'
 const returnPair=/^pair-(\d+)-(\d+)$/.exec(next)
 const path='/signin-with-chatgpt?return_to='+encodeURIComponent(returnPair?'/?pair='+returnPair[1]+'&size='+returnPair[2]:next==='checkout'||next.startsWith('buy-')?'/#'+next:'/')
 page(label,strip('Your STRYDE','Keep your wishlist, track deliveries and check out faster.')+(me.local?
 '<form class="stack"><label>Email<input name="email" required type="email" autocomplete="email"></label><label>Password<input type="password" name="password" minlength="12" maxlength="128" required placeholder="At least 12 characters" autocomplete="'+(create?'new':'current')+'-password"></label>'+((create||reset)&&me.mail?action("getCode","Send email code")+input("Verification code","code","","text","required"):"")+submit(label)+'</form>'+button(create||reset?'Already registered? Sign in':'Create an account','switch')+(!create&&!reset&&me.mail?action('recover','Forgot password?'):''):
 '<a class="cta" target="_top" href="'+path+'">Continue with ChatGPT</a>'))
 if(me.local){
 click('recover',()=>auth(next,false,true))
 click('getCode',async()=>{await api('code',{email:$('[name=email]').value});warn('Code sent. Check your email.')})
 $('#content [data-store=switch]').onclick=()=>auth(next,!create&&!reset);form(async b=>{await api(reset?'reset':create?'register':'login',b);await init();next==='checkout'?checkout():next.startsWith('buy-')?resumeBuy(next):profile()})}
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
 page('My profile',strip(me.profile.name||'My account',me.email)+button('My orders & tracking','orders','cta')+button('Wishlist · '+gt.length,'wishlist')+button('Address book','book')+button('Alerts & reminders','alerts')+button('Customer care','tickets')+(me.admin?button('Admin panel','admin','cta accent'):'')+(me.local?button('Sign out','logout'):'<a class="minor" href="/signout-with-chatgpt?return_to=%2F" target="_top">Sign out</a>'))
 }
 function fields(data=me.profile){
 return '<div class="fields">'+[['name','Full name','name',70],['phone','Mobile number','tel-national',10],['street','House, street and locality','street-address',180],['city','City','address-level2',60],['state','State or UT','address-level1',60],['pin','PIN code','postal-code',6]].map(([k,label,auto,max])=>'<label class="'+(['name','street'].includes(k)?'full':'')+'">'+label+'<input required name="'+k+'" maxlength="'+max+'" autocomplete="'+auto+'" '+(k==='pin'||k==='phone'?'inputmode="numeric" pattern="[0-9]{'+max+'}"':'')+' value="'+escape(data[k])+'"></label>').join('')+'</div>'
 }
 function addressPage(){page('Delivery address','<form class="stack">'+fields()+submit('Save address')+'</form>'+button('My profile','profile'));form(async b=>{me.profile=await api('profile',b);profile()})}
 const itemRows=items=>items.map(i=>'<div class="panelrow">'+tr(i.j)+'<div><b>'+escape(i.name||qe[i.j][1])+'</b><small>'+sizeName(i.j,i.s)+' · Qty '+i.q+'</small></div><b>'+Pt((i.price||qe[i.j][3])*i.q)+'</b></div>').join('')
 /*MODULES*/
 function inventory(){
 page('Manage inventory','<form class="stack"><label>Pair<select name="j">'+nc.map((r,k)=>'<option value="'+(k+3)+'">'+escape(r[1])+'</option>').join('')+'</select></label><label>Size<select name="s"></select></label><label>Available units<input type="number" min="0" max="9999" required name="qty"></label><small id="stockNote">Loading stock…</small>'+submit('Update inventory')+'</form>'+button('Admin panel','admin'))
 const f=$('#content form'),{j,s,qty}=f.elements
 f.querySelector('.cta').disabled=true
 s.onchange=()=>{qty.value=stock[j.value+'-'+s.value]||0;$('#stockNote').textContent='Current stock · '+qty.value}
 j.onchange=()=>{s.innerHTML=sizes(+j.value).map(n=>'<option value="'+n+'">'+sizeName(j.value,n)+'</option>').join('');s.onchange()}
 api('stock').then(data=>{if(f.isConnected){stock=data;j.onchange();f.querySelector('.cta').disabled=false}}).catch(warn)
 form(async b=>{await api('stock',{j:+b.j,s:+b.s,qty:+b.qty});stock[b.j+'-'+b.s]=+b.qty;$('#stockNote').textContent='Saved · '+sizeName(b.j,b.s)+' · '+b.qty+' available'})
 }
 const actions={launchChecklist,checkout,intake,tickets,readiness,book,alerts,settings,productsPanel,analytics,profile,orders:()=>orders(),admin:()=>orders(true),inventory,address:addressPage,bag:Ya,wishlist:()=>$('.shoplinks [data-act=saved]').click(),logout:async()=>{await sequence;await api('logout',{});location.reload()},retry:async()=>{await init();profile()}}
 content.addEventListener('click',e=>{const a=e.target.closest('[data-store]')?.dataset.store;if(a&&Object.hasOwn(actions,a))Promise.resolve(actions[a]()).catch(warn)})
 $('.shoplinks').insertAdjacentHTML('beforeend','<button id="account" aria-label="My profile"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/></svg></button>')
 $('#account').onclick=profile
 init().catch(()=>{document.documentElement.classList.remove('sodaLoading');$('#account').title='Reconnect';setupRange();is()})
 return {sizeName,prepareFilters,setupFilters,limitGrid,rank,decorate,bag,save,checkout,availability,filter,similar,related}
})()
