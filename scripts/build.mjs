import {sodaBundle} from './soda.mjs'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
const file=p=>read(p,'utf8')
const html=sodaBundle(file('public/base.html')).replace('</style>',()=>file('public/store.css')+file('public/soda.css')+'</style>').replace('/*STORE*/',()=>file('public/store.js').replace('/*MODULES*/',()=>['shop','sales','admin','experience','soda'].map(k=>file('public/'+k+'.js')).join('\n')))
const worker=file('worker/catalogue.js').replace('export {shoes}','')+'\nconst html='+JSON.stringify(html)+';\n'+file('worker/operations.js')+'\n'+file('worker/commerce.js').replace(/^import .*$/gm,'')+'\n'+file('worker/api.js').replace(/^import .*$/gm,'')+'\n'+file('worker/index.js').replace(/^import .*$/gm,'')
write('dist/server/index.js',worker)
write('local-store.html',html)
