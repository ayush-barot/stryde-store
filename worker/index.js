import {storeApi} from './api.js'
export default {
 async fetch(req,env){
  const path=new URL(req.url).pathname
  if(path.startsWith('/api/')){
   const id=req.headers.get('oai-authenticated-user-id')
   const email=req.headers.get('oai-authenticated-user-email')
   return storeApi(req,env.DB,id&&email?{id,email,admin:!!env.STORE_ADMIN&&email.toLowerCase()===env.STORE_ADMIN.toLowerCase()}:null)
  }
  return path==='/'?new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}}):new Response('Not found',{status:404})
 }
}
