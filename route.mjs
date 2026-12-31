import workerCode from './route-worker.txt'
import {run,tokens,invert,solved} from './cube.mjs'
import {toFacelets} from './smart-core.mjs'

const same=(a,b)=>a.join('')===b.join('')
// Keep a familiar continuation when the cube already matches a prefix.
export function continuation(current,sequence,trace){
 const path=tokens(sequence)
 if(same(current,solved))return path
 let s=solved
 for(let i=0;i<path.length;i++){
  const t=path[i]
  if(t.endsWith('2')){
   for(const q of [t[0],t[0]+"'"])if(same(run(q,s),current))return [q,...path.slice(i+1)]
  }
  s=run(t,s)
  if(same(s,current))return path.slice(i+1)
 }
 if(!trace||trace.length>5)return null
 const simple=[]
 for(const t of [...tokens(invert(trace.join(' '))),...path]){
  const top=simple[simple.length-1]
  if(!top||top[0]!==t[0])simple.push(t)
  else{
   simple.pop()
   const power=v=>v.endsWith('2')?2:v.endsWith("'")?3:1
   const n=(power(t)+power(top))%4
   if(n)simple.push(t[0]+['','','2',"'"][n])
  }
 }
 return same(run(simple.join(' '),current),s)?simple:null
}
export function createPlanner(){
 let worker=null,serial=0,guard,idle
 function destroy(){worker?.terminate();worker=null;clearTimeout(guard);clearTimeout(idle)}
 function cancel(){
  serial++;clearTimeout(guard);clearTimeout(idle)
  if(worker)idle=setTimeout(destroy,90000)
 }
 function plan(current,sequence,done){
  cancel()
  const id=serial,target=run(sequence)
  function finish(path){
   if(serial!==id)return
   cancel()
   done(path&&same(run(path,current),target)?tokens(path):null)
  }
  function fail(){if(id!==serial)return;destroy();finish(null)}
  try{
   if(!worker){
    const url=URL.createObjectURL(new Blob([workerCode],{type:'text/javascript'}))
    try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
   }
   worker.onmessage=({data})=>{if(data.id===id)finish(data.path)}
   worker.onerror=fail
   guard=setTimeout(fail,20000)
   worker.postMessage({id,scramble:sequence,facelets:toFacelets(current)})
  }catch{fail()}
 }
 return {plan,cancel}
}
