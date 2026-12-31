import d from './inspect.cjs'
import fs from 'node:fs'
import {slots,clean,setup,canonical,ll,tokens,move,run,norm,solved} from './cube.mjs'
const lib={}
function add(k,n,g,a,extra={}){if(!a)throw Error(k+' '+n);(lib[k]??=[]).push({n,g,a,...extra})}
const choose=s=>s.split('/').map(x=>clean(x.replace(/([URFLBD])3/g,"$1'"))).filter(Boolean)
const pllGroups={纯棱换:'Ua Ub H Z',纯角换:'Aa Ab E',邻角换:'T Jb Ja Ra Rb F Ga Gb Gc Gd',对角换:'Y V Na Nb'}
for(let n of 'T Jb Y Ua Ub H Z Aa Ab E Ja F Ra Rb V Na Nb Ga Gb Gc Gd'.split(' ')){
 let arr=choose(d.PLL[n][0]),a=arr[{Ua:2,Ub:2,Ga:1,Gd:1,Nb:1}[n]||0]
 add('PLL',n+' Perm',Object.keys(pllGroups).find(g=>pllGroups[g].split(' ').includes(n)),a)
}
const ogroups={'点形':[1,2,3,4,17,18,19,20],'方块形':[5,6],'闪电形':[7,8,11,12,39,40],'鱼形':[9,10,35,37],'马步形':[13,14,15,16],'十字形':[21,22,23,24,25,26,27],'角向完成':[28,57],'别扭形':[29,30,41,42],'P 形':[31,32,43,44],'T 形':[33,45],'C 形':[34,46],'W 形':[36,38],'L 形':[47,48,49,50,53,54],'一字形':[51,52,55,56]}
d.OLL.OLL.forEach((s,i)=>add('OLL','OLL '+(i+1),Object.keys(ogroups).find(k=>ogroups[k].includes(i+1)),choose(s)[0]))
d.F2L.F2L.forEach((s,i)=>add('F2L','F2L '+(i+1),i<4?'基本插入':i<24?'角棱在顶层':i<30?'角在槽内':i<36?'棱在槽内':'角棱在槽内',choose(s)[0]))
for(const [k,src] of Object.entries({ZBLL:'zbll_full',COLL:'COLL','2GLL':'twoGenLL',ZZLL:'zzll',ELL:'ell_justin_tao',CLL:'cll_333',CMLL:'CMLL',WV:'WVLS',VLS:'VLS',VHLS:'VHLS',ZBLS:'ZBLS',CLS:'cls',TTLL:'ttll',L5E:'l5e_full',ELS:'els_fr'})){
 for(let [g,items] of Object.entries(d[src])){
 let group=g.replace('PI','Pi').replace('aS','AS'),label=group
 if(['ZBLL','ZZLL'].includes(k))group=group.replace(/\d+$/,'')
 if(k==='ZBLS')group='F2L '+g
 if(k==='VLS')group=g==='No Edges'?'无同向棱':g
 if(k==='TTLL')group=g.replace('Front','前侧').replace('Right','右侧').replace('Double','双侧').replace('Opposite','对色').replace('Bar','同色')
 items.forEach((s,i)=>{
 let n=(['L5E','TTLL','ELS'].includes(k)?k+' '+((lib[k]?.length||0)+1):k+' '+label+'-'+(i+1))
 add(k,n,group,choose(s)[0])
 })
 }
}
const orient=x=>x.map(c=>c==='U'?1:0).join('')
const cp=x=>{let v=slots.map(({p},i)=>p[1]===1&&p[0]&&p[2]&&x[i]!=='U'?'FRBL'.indexOf(x[i]):-1).filter(c=>c>=0);return v.map(c=>(c+4-v[0])%4).join('')}
let algLL=new Map(),patterns=new Map(),alts=new Map(),cpGroups=[]
for(let [i,r] of lib.OLL.entries()){
 let x=setup(r.a);patterns.set(canonical(x,true),i);cpGroups.push({mask:orient(x),cases:new Map()})
}
function record(a,kind,level=0){
 let x=setup(a)
 if(!ll(x))return
 let key=canonical(x),j=patterns.get(canonical(x,true)),g=j===undefined?'PLL':'OLL '+(j+1)
 if(kind==='OLLCP'){
 if(j===undefined)return
 let {mask,cases}=cpGroups[j]
 for(let u of ['',"U' ",'U2 ','U ']){
 if(orient(x)===mask){
 let id=cp(x),b=u+a
 if(!cases.has(id)||cases.get(id).a.length>b.length)cases.set(id,{a:b})
 }
 x=move(x,'U')
 }
 return
 }
 let old=algLL.get(key)
 if(!old||level<old.level||level===old.level&&a.length<old.a.length)algLL.set(key,{a,g,level,kind})
 if(kind!=='组合'){
 if(!alts.has(key))alts.set(key,new Set())
 alts.get(key).add(a)
 }
}
for(let k of ['PLL','OLL','ZBLL','ELL','COLL','2GLL','ZZLL','CLL'])for(let r of lib[k])record(r.a,k)
for(let k of ['algdbOLLCP','ollcp_cale','ollcp','oneLookLastLayer','zbll_juliette','zbll_jabari_justin_tao','algdbZBLL','OLL','PLL','COLL','taoCOLL','OHOLL','OHPLL'])for(let s of Object.values(d[k]).flat())for(let a of choose(s))record(a,k.startsWith('ollcp')||k==='algdbOLLCP'?'OLLCP':'资料',1)
for(let r of lib.OLL)for(let t of ['', 'U ', "U' ", 'U2 '])for(let b of lib.PLL){
 let a=r.a+' '+t+b.a
 record(a,'组合',2)
 let x=setup(a),h=cpGroups[patterns.get(canonical(x,true))]
 if(h&&orient(x)===h.mask&&!h.cases.has(cp(x)))h.cases.set(cp(x),{a,gen:true})
}
cpGroups.forEach(({cases},i)=>{
 if(cases.size!==6)console.log('CP',i+1,cases.size)
 Array.from(cases.values()).forEach(({a,gen},j)=>add('OLLCP','OLLCP '+(i+1)+'-'+(j+1),'OLL '+(i+1),a,{gen}))
})
let counts={}
for(let {a,g,level} of Array.from(algLL.values()).sort((a,b)=>a.g.localeCompare(b.g,'en',{numeric:true}))){
 counts[g]=(counts[g]||0)+1
 add('1LLL','1LLL '+g.replace('OLL ','')+'-'+counts[g],g,a,level===2?{gen:true}:{})
}
for(let k of ['ZBLL','PLL','OLL','COLL','2GLL','ZZLL','ELL','CLL'])for(let r of lib[k]){
 let variants=[...alts.get(canonical(setup(r.a)))].filter(a=>a!==r.a).sort((a,b)=>a.length-b.length)
 if(variants.length)r.alt=variants.slice(0,5)
}
for(let k of ['F2L','VLS','WV','CMLL','ZBLS','CLS','TTLL','L5E','VHLS','ELS']){
 let arr=Object.values(d[{WV:'WVLS',CLS:'cls',TTLL:'ttll',L5E:'l5e_full',ELS:'els_fr'}[k]||k]).flat()
 lib[k].forEach((r,i)=>{let x=setup(r.a).join(''),v=choose(arr[i]).slice(1).filter(a=>setup(a).join('')===x&&a!==r.a);if(v.length)r.alt=[...new Set(v)].slice(0,4)})
}
for(let [k,arr] of Object.entries(lib)){
 let keys=new Set()
 for(let r of arr){
 if(!r.g||keys.has(r.n))throw Error(r.n);keys.add(r.n)
 for(let a of [r.a,...r.alt||[]])if(norm(run(a,setup(a))).join('')!==solved.join(''))throw Error(a)
 }
 console.log(k,arr.length,'variants',arr.reduce((v,r)=>v+(r.alt?.length||0),0),'combined',arr.filter(r=>r.gen).length)
}
for(let r of lib.WV)if(r.g==='FL'){
 r.a=r.a.replace(/^y /,'')
 if(r.alt)r.alt=r.alt.map(a=>a.replace(/^y /,''))
}
// O-26 duplicated O-23 in the upstream list. Supply the omitted mirrored orientation.
lib.CLS.find(r=>r.n==='CLS O-26').a="R U R' U R U2 R' U' R U R' U2 R U R'"
fs.writeFileSync('library.json',JSON.stringify(lib))
