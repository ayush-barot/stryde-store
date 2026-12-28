import {pushWorker} from './operations.js'
import {storeApi} from './api.js'
export default {
 async fetch(req,env){
  const path=new URL(req.url).pathname
  if(Object.hasOwn(packed,path)){
   const bin=atob(packed[path])
   const bytes=new Uint8Array(bin.length)
   for(let k=0;k<bin.length;k++)bytes[k]=bin.charCodeAt(k)
   return new Response(bytes,{headers:{'Content-Type':path.startsWith('/covers/')?'image/webp':'application/octet-stream','Cache-Control':'public, max-age=604800, immutable','X-Content-Type-Options':'nosniff'}})
  }
  if(path==='/range-v2.json')return Response.json(extendedRange,{headers:{'Cache-Control':'public,max-age=86400'}})
  if(path==='/store-sw.js')return new Response(pushWorker,{headers:{'Content-Type':'text/javascript','Cache-Control':'no-cache'}})
  if(path.startsWith('/api/')){
   const id=req.headers.get('oai-authenticated-user-id')
   const email=req.headers.get('oai-authenticated-user-email')
   return storeApi(req,env.DB,id&&email?{id,email,admin:!!env.STORE_ADMIN&&email.toLowerCase()===env.STORE_ADMIN.toLowerCase()}:null,false,env)
  }
  let body=html
  const id=Number(new URL(req.url).searchParams.get('pair'))
  if(path==='/'&&Number.isInteger(id)&&id>=3&&id<=99999){
   const row=await env.DB.prepare('SELECT value FROM settings WHERE k=?').bind(String(id)).first()
   const p=JSON.parse(row?.value||'{}'),base=shoes[id-3]
   if(p.hidden||(!p.name&&!base))return new Response('Not found',{status:404})
   const safe=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
   const title=safe(p.name||base[1])+' · '+safe(p.tone||base[2])+' · STRYDE'
   body=html.replace(/<title>.*?<\/title>/,()=>'<title>'+title+'</title><meta property="og:title" content="'+title+'"><link rel="canonical" href="'+new URL(req.url).origin+'/?pair='+id+'">'+(p.media?.[0]?'<meta property="og:image" content="'+safe(p.media[0])+'">':''))
  }
  return path==='/'?new Response(body,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}}):new Response('Not found',{status:404})
 }
}
