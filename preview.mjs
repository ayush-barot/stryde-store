const args=process.argv
const port=args.includes('--port')?args[args.indexOf('--port')+1]:process.env.PORT||4173
Object.assign(process.env,{PORT:port,ORIGIN:'http://127.0.0.1:4173',DB_FILE:'preview.sqlite'})
await import('./local.mjs')
