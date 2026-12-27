// Standalone Node 24 server. No incoming identity headers are trusted here.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {scrypt,randomBytes,timingSafeEqual,createHash} from 'node:crypto'
import {promisify} from 'node:util'
import {storeApi} from './worker/api.js'
const sql=new DatabaseSync(process.env.DB_FILE||'store.sqlite')
if(!sql.prepare('PRAGMA user_version').get().user_version){
 sql.exec('BEGIN;'+readFileSync('drizzle/0000_store.sql','utf8')+'PRAGMA user_version=1;COMMIT;')
}
sql.exec('CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE,salt TEXT,hash BLOB,admin INTEGER);CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid TEXT,expires INTEGER)')
const db={prepare(text){
 const stmt=sql.prepare(text)
 let params=[]
 return {bind(...a){params=a;return this},first:()=>stmt.get(...params),all:()=>({results:stmt.all(...params)}),run:()=>({meta:stmt.run(...params)})}
},batch(ops){sql.exec('BEGIN IMMEDIATE');try{ops.forEach(op=>op.run());sql.exec('COMMIT')}catch(e){sql.exec('ROLLBACK');throw e}}}
const origin=process.env.ORIGIN||'http://127.0.0.1:'+(process.env.PORT||3000)
const hash=(p,s)=>promisify(scrypt)(p,s,64,{N:131072,r:8,p:1,maxmem:160*1024*1024})
const token=()=>randomBytes(32).toString('hex')
const digest=t=>createHash('sha256').update(t).digest('hex')
const reply=(error,status=400)=>Response.json({error},{status})
const attempts=new Map()
let hashing=false
async function handle(req,ip){
 const path=new URL(req.url).pathname
 if(path==='/')return new Response(readFileSync('local-store.html'),{headers:{'Content-Type':'text/html; charset=utf-8','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'}})
 const session=digest(req.headers.get('cookie')?.match(/(?:^|; )sid=([a-f0-9]{64})/)?.[1]||'')
 if(['/api/register','/api/login','/api/logout'].includes(path)){
 if(req.method!=='POST'||req.headers.get('origin')!==origin||req.headers.get('content-type')!=='application/json')return reply('Invalid request',403)
 const cookie=(s,age)=>Response.json({ok:true},{headers:{'Set-Cookie':'sid='+s+'; HttpOnly; SameSite=Lax; Path=/; Max-Age='+age+(origin.startsWith('https:')?'; Secure':'')}})
 sql.prepare('DELETE FROM sessions WHERE token=? OR expires<=?').run(session,Date.now())
 if(path==='/api/logout')return cookie('',0)
 const now=Date.now()
 for(const [key,v] of attempts)if(now>v.until)attempts.delete(key)
 const a=attempts.get(ip)||{until:now+60000,count:0};attempts.set(ip,a)
 if(++a.count>12||hashing)return reply('Please try again shortly.',429)
 const data=await req.json(),email=String(data.email).trim().toLowerCase(),pw=data.password
 if(!/^\S+@\S+\.\S+$/.test(email)||email.length>254||typeof pw!=='string'||pw.length<12||pw.length>128)return reply('Enter an email and 12–128 character password.')
 let u=sql.prepare('SELECT * FROM users WHERE email=?').get(email)
 const salt=u?.salt||token()
 let key
 hashing=true;try{key=await hash(pw,salt)}finally{hashing=false}
 if(path==='/api/register'){
 if(u)return reply('Account exists. Sign in instead.')
 u={id:crypto.randomUUID()}
 sql.prepare('INSERT INTO users VALUES(?,?,?,?,0)').run(u.id,email,salt,key)
 }else if(!u||!timingSafeEqual(key,u.hash))return reply('Invalid email or password',401)
 const sid=token()
 sql.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(sid),u.id,now+86400000)
 return cookie(sid,86400)
 }
 const user=sql.prepare('SELECT id,email,admin FROM users JOIN sessions ON uid=id WHERE token=? AND expires>?').get(session,Date.now())
 return storeApi(req,db,user,true)
}
if(process.argv[2]==='admin'){
 const result=sql.prepare('UPDATE users SET admin=1 WHERE email=?').run(process.argv[3]?.toLowerCase()||'')
 if(!result.changes)throw Error('Register this account first.')
}else createServer(async(req,res)=>{
 try{
 const parts=[];let size=0
 for await(const chunk of req){size+=chunk.length;if(size>20000){res.writeHead(413).end();return}parts.push(chunk)}
 const response=await handle(new Request(origin+req.url,{method:req.method,headers:req.headers,body:size?Buffer.concat(parts):undefined}),req.socket.remoteAddress)
 res.writeHead(response.status,{...Object.fromEntries(response.headers),'cache-control':'no-store'});res.end(Buffer.from(await response.arrayBuffer()))
 }catch{res.writeHead(400).end('Invalid request')}
}).listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>console.log(origin))
