import {extractCovers} from './covers.mjs'
import {sodaBundle} from './soda.mjs'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
const file=p=>read(p,'utf8')
const captures=JSON.parse(file('public/angles.json'))
const {covers:packed,html:template}=extractCovers(file('public/base.html'))
for(const [id,entry] of Object.entries(captures)){
 if(entry.remote)continue
 const data=read('public/views/'+id+'.pack')
 entry.pack='/views/v3/'+id+'.pack'
 packed[entry.pack]=data.toString('base64')
}
const html=sodaBundle(template).replace('</style>',()=>file('public/store.css')+file('public/soda.css')+file('public/shopping.css')+file('public/viewer.css')+'</style>').replace('/*STORE*/',()=>file('public/store.js').replace('/*MODULES*/',()=>['range','shop','sales','admin','experience','shopping','viewer','soda'].map(k=>file('public/'+k+'.js').replace('/*TONES*/',()=>file('public/tones.json')).replace('/*CAPTURES*/',()=>JSON.stringify(captures))).join('\n')))
const worker='const packed='+JSON.stringify(packed)+';\n'+file('worker/catalogue.js').replace(/^import extendedRange .*$/m,()=>'const extendedRange='+file('worker/range.json')+';').replace('export {shoes}','')+'\nconst html='+JSON.stringify(html)+';\n'+file('worker/operations.js')+'\n'+file('worker/commerce.js').replace(/^import .*$/gm,'')+'\n'+file('worker/api.js').replace(/^import .*$/gm,'')+'\n'+file('worker/index.js').replace(/^import .*$/gm,'')
write('dist/server/index.js',worker)
write('local-store.html',html)
