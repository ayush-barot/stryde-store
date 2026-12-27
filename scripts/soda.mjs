// Adapt the embedded Motion Lab bundle without duplicating Three.js in the storefront.
export function sodaBundle(html){
 function patch(before,after){
  if(html.split(before).length!==2)throw Error('Motion Lab adapter mismatch: '+before)
  html=html.replace(before,()=>after)
 }
 patch('Explore Soda Edition in 3D','Explore Motion Lab')
 patch('SODA EDITION <b>','STRYDE <b>')
 patch('function Jp(r,e,t,n=!1){','function Jp(r,e,t,n=!1,soda=null){')
 patch('A.push(z+2),v.push(U-2)','A.push(z+2),v.push(Math.max(z+8,U-2))')
 patch('let N=new Tn({map:d,side:It,roughness:.74})','let N=new Tn({map:d,side:It,roughness:.74,...(soda?{emissiveMap:d,emissive:0xffffff,emissiveIntensity:.45,color:0xaaaaaa,alphaTest:.15}:{})})')
 patch('color:[13300251,10341631,16735282][t]','color:soda?.laces??[13300251,10341631,16735282][t]')
 patch('color:[12315683,6198267,16736307][t]','color:soda?.accent??[12315683,6198267,16736307][t]')
 patch('o.position.z=Math.max(5.85+3.9*U,9.55/le+U*.32),o.lookAt',`o.position.z=Math.max(5.85+3.9*U,9.55/le+U*.32),
 soda&&(c.scale.y=soda.height,c.rotation.set(soda.pitch,soda.yaw,-.16+.13*U,'XYZ'),o.position.z=Math.max(4.9*soda.height+4.45*U*soda.height,8.9/le+.3*U)),o.lookAt`)
 patch('function sc(r){let e=qe[r]',"function sc(r){if(!document.body.classList.contains('sodaPage')){window.open('/?pair='+r,'_blank','noopener');return}let e=qe[r]")
 patch('e.content.firstElementChild}ae("#tabs")',`sodaCard(e.content.firstElementChild,n)}function sodaCard(card,n){
 const btn=card.querySelector('.cardMain'),a=document.createElement('a')
 a.href='/?pair='+n;a.target='_blank';a.rel='noopener';a.className='cardMain'
 a.append(...btn.childNodes);btn.replaceWith(a);return card
 }ae("#tabs")`)
 // Retire the legacy garnish sprite and its particle generators in the original hero.
 html=html.replace(/\.fruit i\{display:block;position:absolute;aspect-ratio:1;background-image:url\([^)]+\)[^}]*\}/,'.fruit{display:none!important}')
 const start=html.indexOf('a=i.slice(0,matchMedia("(max-width:740px)")')
 const end=html.indexOf('t.classList.add("fizz")',start)
 if(start<0||end<start||html.includes('.fruit i{display:block'))throw Error('Unexpected hero format')
 html=html.slice(0,start)+'a=[];'+html.slice(end)
 // Uniform light for textured triangles in the software renderer.
 patch('k=.72+.28*Math.min(1,Math.abs(xe)','k=y?.98:.72+.28*Math.min(1,Math.abs(xe)')
 return html
}
