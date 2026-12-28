// Adapt the embedded Motion Lab bundle without duplicating Three.js in the storefront.
export function sodaBundle(html){
 function patch(before,after){
  if(html.split(before).length!==2)throw Error('Motion Lab adapter mismatch: '+before)
  html=html.replace(before,()=>after)
 }
 patch('function Ya(){let r=Ct.reduce','function Ya(){return store.bag()}function legacyBag(){let r=Ct.reduce')
 patch('function sc(r){let e=qe[r]', 'function sc(r){if(!document.body.classList.contains("sodaPage")){window.open("/?pair="+r,"_blank","noopener");return}showPair(r)}function showPair(r){if(document.body.classList.contains("sodaPage")){location.assign("/?pair="+r);return}let e=qe[r]')
 patch('function is(){let r=rc.value','function is(){if(document.documentElement.classList.contains("sodaLoading")||document.body.classList.contains("sodaPage"))return;store.prepareFilters();let r=rc.value')
 patch('a=Mu([i[1],s.tone,s.sku,s.cut,s.sport].join(" "))','a=s.searchText??=Mu([s.brand,i[1],s.tone,s.sku,s.cut,s.sport].join(" "))')
 patch('store.similar(o,i[1])','store.similar(o,i[1],s)')
 patch('rc.oninput=qa.onchange=_r.onchange=is;', 'let searchTimer;rc.oninput=()=>{clearTimeout(searchTimer);if(!rc.value)return is();searchTimer=setTimeout(is,85)};qa.onchange=_r.onchange=is;')
 patch('<head>', '<head><link rel="preload" href="/range-v2.json" as="fetch" crossorigin="anonymous"><link rel="preconnect" href="https://cdn.shopify.com">')

 patch('ae("#tabs").querySelectorAll("button").forEach','store.rank(t),ae("#tabs").querySelectorAll("button").forEach')
 patch('pairUI.refresh()}var ec','pairUI.refresh();store.decorate()}var ec')
 patch('is();Vn();})();','store.setupFilters();is();Vn();})();')
 patch('Explore the STRYDE Motion Series. Spin each sneaker in 3D, compare fits and shop the collection.','Explore sneaker photography and size guides. Compare pairs and save your favourites.')
 patch('length;let n=ae("#shoegrid")','length;store.limitGrid(t);let n=ae("#shoegrid")')
 patch('Kr(n,"Size guide")','(t.images?Kr(t.url,"Product reference"):Kr(n,"Size guide"))')
 patch('o=+c.target.textContent','o=+(c.target.dataset.size||c.target.textContent)')
 patch('"UK "+o+" selected"','store.sizeName(r,o)+" selected"')
 patch('t.cut+" top</small>', 't.cut+(t.sizeMap?" · "+t.sport:" top")+"</small>')
 patch('t.cut+" top \\xB7 "+t.sport', 't.cut+(t.sizeMap?" · ":" top · ")+t.sport')
 patch('Show all 40 pairs','Show all pairs')
 patch('<button id="toLab">Motion Lab</button><button data-act="duel">Compare</button>','')
 patch('.shoplinks button:nth-child(2){display:none}','')
 patch('<button id="bottomLab">Explore Soda Edition in 3D</button>','')
 patch('ae("#toLab").onclick=ae("#bottomLab").onclick=Iu;','')
 patch('SODA EDITION <b>','STRYDE <b>')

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
