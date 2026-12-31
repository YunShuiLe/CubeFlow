import {slots,faces,vectors,solved,tokens,move,invert} from './cube.mjs'
// URFDLB read face by face, looking straight at each face.
const order='URFDLB'
const faceIndex=slots.map(({p:[x,y,z],f})=>{
 const [a,b]={U:[x,z],D:[x,-z],R:[-z,-y],L:[z,-y],F:[x,-y],B:[-x,-y]}[f]
 return order.indexOf(f)*9+(b+1)*3+a+1
})
export function toFacelets(state){
 const dst=[]
 state.forEach((c,i)=>dst[faceIndex[i]]=c)
 return dst.join('')
}
export function fromFacelets(s){
 if(!/^[URFDLB]{54}$/.test(s)||faces.some(f=>s.split(f).length!==10||s[order.indexOf(f)*9+4]!==f))return null
 return faceIndex.map(i=>s[i])
}
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
// Physical grip in the trainer is always yellow up, green front.
// The sensor's U and F can be remapped with two actual turns.
export function grip(up='D',front='F'){
 const u=vectors[up],f=vectors[front]
 if(!u||!f||dot(u,f))return null
 const right=u.map((_,i)=>u[(i+1)%3]*f[(i+2)%3]-u[(i+2)%3]*f[(i+1)%3])
 const vec=p=>[dot(right,p),dot(u,p),dot(f,p)]
 const map=Object.fromEntries(faces.map(k=>[k,faces.find(t=>dot(vec(vectors[k]),vectors[t])===1)]))
 const to=slots.map(({p,f})=>slots.findIndex(s=>s.f===map[f]&&String(s.p)===String(vec(p))))
 return {turn:t=>map[t[0]]+t.slice(1),state:raw=>{
  const out=[];raw.forEach((v,i)=>out[to[i]]=map[v]);return out
 }}
}
// Remove whole-cube rotations, track physical centers and express slices as
// commuting outer turns. Each group must finish before the next group starts.
export function physical(alg){
 let centers=solved
 const result=[]
 for(const t of tokens(alg)){
  const face=t[0],base=({x:'',y:'',z:'',u:'D',d:'U',f:'B',b:'F',r:'L',l:'R',M:"R L'",E:"U D'",S:"F' B"})[face]??face
  const steps=tokens(base).map(k=>{
   const f=centers[faces.indexOf(k[0])*9+4]
   return f+(t.includes('2')?'2':t.includes("'")!==k.includes("'")?"'":'')
  })
  if(steps.length)result.push(steps)
  centers=move(centers,t)
 }
 return result
}
export class Follow {
 constructor(groups){this.groups=groups;this.index=0;this.wrong=[];this.left=[...groups[0]||[]]}
 get done(){return this.index===this.groups.length&&!this.wrong.length}
 get next(){return this.wrong.length?invert(this.wrong[this.wrong.length-1]):this.left.join(' ')}
 take(turn){
  for(const t of turn.endsWith('2')?[turn[0],turn[0]]:[turn]){
   if(this.done)break
   if(this.wrong.length){
    if(this.next===t)this.wrong.pop()
    else this.wrong.push(t)
    continue
   }
   const i=this.left.findIndex(s=>s===t||s===t[0]+'2')
   if(i<0){this.wrong.push(t);continue}
   if(this.left[i].endsWith('2'))this.left[i]=t
   else this.left.splice(i,1)
   if(!this.left.length)this.left=[...this.groups[++this.index]||[]]
  }
 }
}
