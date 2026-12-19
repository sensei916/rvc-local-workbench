import parts from './parts.json'
import {sha} from './store'
export async function unpack(root:string,key:keyof typeof parts){
 const spec=parts[key]
 const chunks:Blob[]=new Array(spec.chunks.length)
 let next=0
 async function load(){
  while(next<chunks.length){
   const i=next++
   const response=await fetch(new URL(spec.chunks[i],root),{credentials:'omit',redirect:'error'})
   if(!response.ok)throw Error('Runtime HTTP '+response.status)
   chunks[i]=await response.blob()
  }
 }
 await Promise.all([load(),load(),load(),load()])
 const bytes=await new Response(new Blob(chunks).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 if(bytes.byteLength!==spec.length||await sha(bytes)!==spec.sha256)throw Error('Runtime SHA-256')
 return bytes
}
