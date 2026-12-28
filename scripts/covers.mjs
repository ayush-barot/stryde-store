import {createHash} from 'node:crypto'

// The original archive ships as data URLs. Serve each image once, independently
// of the HTML, so the browser only downloads covers it actually displays.
export function extractCovers(source){
 const covers={}
 const html=source.replace(/(Kp|tc)=(\["data:image\/webp;base64,[^\]]+\])\.map\(wu\)/g,(_,key,list)=>{
  const paths=JSON.parse(list).map(src=>{
   const data=src.split(',')[1]
   const path='/covers/'+createHash('sha256').update(data).digest('hex').slice(0,20)+'.webp'
   covers[path]=data
   return path
  })
  return key+'='+JSON.stringify(paths)
 })
 if(Object.keys(covers).length!==43)throw Error('Original cover set changed')
 return {covers,html}
}
