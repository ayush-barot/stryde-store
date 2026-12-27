// Adapt the embedded Motion Lab bundle without duplicating Three.js in the storefront.
export function sodaBundle(html){
 function patch(before,after){
  if(html.split(before).length!==2)throw Error('Motion Lab adapter mismatch: '+before)
  html=html.replace(before,()=>after)
 }
 patch('Explore Soda Edition in 3D','Explore Motion Lab')
 patch('SODA EDITION <b>','STRYDE <b>')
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
 return html
}
