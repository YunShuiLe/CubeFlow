export const vectors={U:[0,1,0],D:[0,-1,0],F:[0,0,1],B:[0,0,-1],R:[1,0,0],L:[-1,0,0]}
export const faces=Object.keys(vectors)
export const slots=[],idx=new Map()
for(const f of faces){
 let n=vectors[f],i=n.findIndex(Boolean)
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
 let p=n.slice();p[(i+1)%3]=a;p[(i+2)%3]=b
 idx.set(p+';'+n,slots.length);slots.push({p,n,f})
 }
}
export const solved=slots.map(s=>s.f)
export function moveInfo(t){
 let k=t[0],f=({M:'L',E:'D',S:'F',x:'R',y:'U',z:'F'})[k]||k.toUpperCase(),v=vectors[f],i=v.findIndex(Boolean),d=v[i]
 return {i,angle:-d*(t.includes("'")?-1:1)*(t.includes('2')?2:1)*Math.PI/2,
 match:p=>'xyz'.includes(k)||('MES'.includes(k)?p[i]===0:k===f?p[i]===d:p[i]*d>=0)}
}
export function rotate(p,i,a){
 let r=p.slice(),j=(i+1)%3,k=(i+2)%3,c=Math.cos(a),s=Math.sin(a)
 r[j]=c*p[j]-s*p[k];r[k]=c*p[k]+s*p[j];return r
}
const cache={}
export function move(state,t){
 if(!cache[t]){
 let {i,angle,match}=moveInfo(t),r=p=>rotate(p,i,-angle).map(Math.round)
 cache[t]=slots.map(({p,n},j)=>match(p)?idx.get(r(p)+';'+r(n)):j)
 }
 return cache[t].map(j=>state[j])
}
export function tokens(s){return s.trim()?s.trim().split(/\s+/):[]}
export function invert(s){return tokens(s).reverse().map(t=>t.endsWith('2')?t:t.endsWith("'")?t[0]:t+"'").join(' ')}
export function run(s,state=solved){return tokens(s).reduce(move,state)}
export function norm(state){
 let colors={};faces.forEach((f,i)=>colors[state[9*i+4]]=f)
 return state.map(x=>colors[x])
}
export const setup=s=>norm(run(invert(s)))
export function at(state,p,f){return state[idx.get(p+';'+vectors[f])]}
export const topIndices=slots.flatMap(({p},i)=>p[1]===1?[i]:[])
export const ll=state=>slots.every(({p,f},i)=>p[1]===1||state[i]===f)
export function canonical(state,orient=false){
 let res=[],ring='FRBL'
 for(let i=0;i<4;i++){
 let colors=topIndices.map(j=>state[j])
 if(orient)res.push(colors.map(c=>c==='U'?1:0).join(''))
 else for(let j=0;j<4;j++)res.push(colors.map(c=>c==='U'?4:(ring.indexOf(c)+j)%4).join(''))
 state=move(state,'U')
 }
 return res.sort()[0]
}
export function clean(s){
 s=s.replace(/’|‘|\x60/g,"'").replace(/([URFLBD])w/g,(_,a)=>a.toLowerCase()).replace(/['’]2|2['’]/g,'2').replace(/[()\s\[\]]/g,'')
 let m=s.match(/[URFLBDurflbdMESxyz][2']?/g)
 return m&&m.join('')===s?m.join(' '):''
}
