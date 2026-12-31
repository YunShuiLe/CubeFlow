import {setup,slots,at,invert,move} from './cube.mjs'
import lib from './library.json' with {type:'json'}
export const tag=x=>{let w=[]
 for(let i=0;i<4;i++){w.push(slots.map(({p},j)=>p.every(Boolean)&&'UD'.includes(x[j])?x[j]:'-').join(''));x=move(x,'U')}
 return w.sort()[0]
}
const out=a=>{let x=setup(a);return [[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]].some(p=>at(x,p,'U')==='D')&&slots.every(({p,f},i)=>p.every(Boolean)||p[1]===1&&f!=='U'||x[i]===f)}
let arr=lib.CLS.filter(r=>r.g==='O')
let s=new Set(arr.map(r=>tag(setup(r.a))))
console.log(s.size)
for(let r of arr)for(let a of [r.a,invert(r.a)])for(let seq of [a,invert(a.split(' ').reverse().join(' ')).replace(/[FRBL]/g,c=>({R:'F',F:'R',L:'B',B:'L'})[c])]){
 if(out(seq)&&!s.has(tag(setup(seq))))console.log(seq)
}
