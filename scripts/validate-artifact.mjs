import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const workerPath = resolve(projectRoot, "dist/server/index.js");
const manifestPath = resolve(projectRoot, "dist/.openai/hosting.json");

const [source, manifest] = await Promise.all([
  readFile(workerPath, "utf8"),
  readFile(manifestPath, "utf8"),
]);
JSON.parse(manifest);

// A data URL forces ESM parsing even though the generated output has no package.json.
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const workerModule = await import(moduleUrl);
assert.equal(
  typeof workerModule.default?.fetch,
  "function",
  `${pathToFileURL(workerPath)} must export default.fetch`,
);

console.log("Artifact is valid ESM and exports default.fetch");

const viewer = await readFile(resolve(projectRoot, 'public/soda.js'), 'utf8')
assert.doesNotMatch(viewer, /Zl\.build|3D interpretation|drag to rotate|> Spin</i)
assert.doesNotMatch(source, /soda (edition|3d)/i)
assert.doesNotMatch(viewer,/createRelief|sdSplit|sdSpin/)
const {shoes}=await import('../worker/catalogue.js')
const captures=JSON.parse(await readFile(resolve(projectRoot,'public/angles.json'),'utf8'))
const catalogue=await (await workerModule.default.fetch(new Request('https://example.org/range-v2.json'),{})).json()
const spinsByName=Object.values(captures).map(c=>c.spin).filter(s=>typeof s==='string')
assert.equal(new Set(spinsByName).size,spinsByName.length)
const codes=new Set()
let spins=0,total=0
for(const [k,row] of shoes.entries()){
 const j=k+3,c=captures[j]
 const code=row[8].sku.toUpperCase().replace(/[^A-Z0-9]/g,'')
 assert(!codes.has(code),code);codes.add(code)
 if(k>=40){
  const [brand,name,tone,sku,price,cut,sport,url,images]=catalogue[k-40]
  assert.equal(row[8].sku,sku)
  assert.equal(row[3],price)
  assert(brand&&name&&tone&&cut&&sport&&price>0&&url.startsWith('https://'))
  if(catalogue[k-40][9]){
   assert(['Socks','Sliders'].includes(sport)&&['Men','Women','Unisex'].includes(cut))
   assert(Object.values(catalogue[k-40][9]).length)
  }
  assert(images.length>=(catalogue[k-40][9]?1:2)&&new Set(images).size===images.length)
  assert(images.every(i=>/^[a-zA-Z0-9_./%+~-]+[?]v=\d+$/.test(i)))
  total+=images.length
  if(!c)continue
 }
 assert.equal(c.sku,row[8].sku)
 if(c.remote){
  assert(k>=40&&/^[a-zA-Z0-9.-]+$/.test(c.spin))
  assert.equal(c.source,'https://images.stockx.com/360/'+c.spin+'/Images/'+c.spin+'/Lv2/img01.jpg')
  spins++
  total+=36
  continue
 }
 const r=await workerModule.default.fetch(new Request('https://example.org/views/v3/'+j+'.pack'),{})
 assert.equal(r.status,200)
 assert.equal(r.headers.get('Content-Type'),'application/octet-stream')
 const pack=Buffer.from(await r.arrayBuffer())
 const images=new Set()
 let position=0
 while(position<pack.length){
  const size=pack.readUInt32LE(position)
  position+=4
  const frame=pack.subarray(position,position+size)
  assert.equal(frame.length,size)
  assert.equal(frame.toString('ascii',0,4),'RIFF')
  assert.equal(frame.toString('ascii',8,12),'WEBP')
  assert.equal(frame.readUInt32LE(4)+8,size)
  const data=frame.toString('base64')
  assert(!images.has(data),'Duplicate frame for '+c.sku)
  images.add(data)
  position+=size
 }
 assert(images.size>=2)
 assert.equal(images.size,c.photos?.length??36)
 if(!c.spin){
  assert.equal(c.labels.length,c.photos.length)
  assert(c.labels.every(name=>name.trim()))
  assert(c.photos.every(url=>new URL(url).protocol==='https:'))
  assert.equal(new Set(c.photos).size,c.photos.length)
 }
 if(c.spin)spins++
 total+=images.size
}
const tones=JSON.parse(await readFile(resolve(projectRoot,'public/tones.json'),'utf8'))
assert.equal(tones.length,shoes.length)
assert(tones.every(t=>/^[0-9a-f]{6}$/.test(t)))
assert.equal(shoes.length,40+catalogue.length)
assert(catalogue.length>=5400)
console.log(shoes.length,'pairs',new Set(shoes.map(r=>r[0])).size,'brands')
assert(spins>=800)
for(const category of ['Socks','Sliders']){
 for(const gender of ['Men','Women','Unisex']){
  assert(catalogue.some(r=>r[6]===category&&r[5]===gender&&r[9]))
 }
}
console.log('PASS:',total,'photos,',spins,'complete sets,',shoes.length-spins,'galleries including external images')
const document=await (await workerModule.default.fetch(new Request('https://example.org/'),{})).text()
assert.doesNotMatch(document,/Shop 360°|Browse 360° views|#toLab|#bottomLab|shoplinks button:nth-child\(2\)/)
assert.match(document,/class="shoplinks"><button data-act="saved"/)
assert.doesNotMatch(document,/360°|photoPlay|Choose viewing angle|Play photos/)
assert.match(document,/Next angle/)
const covers=[...new Set(document.match(/\/covers\/[0-9a-f]{20}\.webp/g))]
assert.equal(covers.length,43)
for(const path of covers){
 const res=await workerModule.default.fetch(new Request('https://example.org'+path),{})
 assert.equal(res.headers.get('Content-Type'),'image/webp')
 assert.match(res.headers.get('Cache-Control'),/immutable/)
 assert.equal(Buffer.from(await res.arrayBuffer()).toString('ascii',8,12),'WEBP')
}
console.log('PASS: 43 cacheable WebP covers, HTML bytes',Buffer.byteLength(document))
assert.match(document,/id="orderOptions"/)
assert.match(document,/Similar shoes/)
assert.doesNotMatch(document,/id="sdDetail"|id="stockState"|id="discount"|>View details</)
assert.match(document,/Exit full screen/)
assert.match(document,/Photo link copied/)
assert.doesNotMatch(document,/createRelief|sdSplit|sdSpin/)
for(const [,script] of document.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(script)
