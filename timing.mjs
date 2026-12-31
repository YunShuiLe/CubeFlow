// Store integer centiseconds. DNF is sorted last and counts in rolling windows.
export function score(row){return row.penalty==='dnf'?Infinity:row.cs+(row.penalty==='plus'?200:0)}
export function format(cs){
 if(cs===null||cs===undefined)return '—'
 if(cs===Infinity)return 'DNF'
 const min=Math.floor(cs/6000),sec=Math.floor(cs/100)%60
 return (min?min+':':'')+String(sec).padStart(min?2:1,'0')+'.'+String(cs%100).padStart(2,'0')
}
export function windowStats(rows,n){
 if(rows.length<n)return {value:null,list:[]}
 const group=rows.slice(-n)
 const ranks=group.map((r,i)=>({value:score(r),i})).sort((a,b)=>a.value-b.value||a.i-b.i)
 const value=Math.round(ranks.slice(1,-1).reduce((s,r)=>s+r.value,0)/(n-2))
 const list=group.map((r,i)=>({row:r,drop:i===ranks[0].i||i===ranks[n-1].i}))
 return {value,list}
}
export function stats(rows){
 let sum=0,valid=0,best=Infinity
 for(const r of rows){const v=score(r);if(isFinite(v)){sum+=v;valid++;best=Math.min(best,v)}}
 return {best:valid?best:null,mean:valid?Math.round(sum/valid):null,valid,ao5:windowStats(rows,5).value,ao12:windowStats(rows,12).value}
}
export function scramble(){
 let moves=[],axis=-1
 for(let i=0;i<20;i++){
 const next=(axis<0?Math.floor(Math.random()*3):(axis+1+Math.floor(Math.random()*2))%3)
 moves.push(['RL','UD','FB'][next][Math.floor(Math.random()*2)]+['',"'",'2'][Math.floor(Math.random()*3)])
 axis=next
 }
 return moves.join(' ')
}
export function validLogs(groups){
 if(groups===undefined)return true
 if(!groups||typeof groups!=='object'||Array.isArray(groups))return false
 return Object.entries(groups).every(([k,rows])=>(k==='cube'||/^[a-zA-Z0-9]+_\d+$/.test(k))&&Array.isArray(rows)&&rows.every(r=>r&&Number.isSafeInteger(r.cs)&&r.cs>=0&&r.cs<1e10&&Number.isSafeInteger(r.date)&&r.date>0&&['ok','plus','dnf'].includes(r.penalty)&&Number.isInteger(r.v)&&r.v>=0&&r.v<100&&typeof r.setup==='string'&&r.setup.length<400&&/^[RLUDFBMESrludfbxyz2' ]*$/.test(r.setup)))
}
