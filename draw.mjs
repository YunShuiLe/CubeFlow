import {phase} from './finger.mjs'
import {slots,faces,vectors,rotate,moveInfo,at,setup} from './cube.mjs'
const colors={U:'#ffda39',F:'#16bc86',R:'#ff8134',B:'#4185fa',D:'#f8fafc',L:'#f04b59',X:'#cdd3df'}
const pos=(x,z)=>[x,1,z]
function arrows(x){
 let points=[],ring='FRBL'
 for(let z=-1;z<=1;z++)for(let i=-1;i<=1;i++){
 if(!i&&!z)continue
 let p=pos(i,z),v=[],w=[]
 for(let f of ring)if(vectors[f].every((s,j)=>!s||p[j]===s)){
 v.push(f);w.push(at(x,p,f))
 }
 points.push({x:60+i*29,y:60+z*29,v:v.sort().join(''),w})
 }
 let best=[],score=100
 for(let h=0;h<4;h++){
 let dest=points.map(({w})=>points.findIndex(q=>q.v===w.map(c=>ring[(ring.indexOf(c)+h)%4]).sort().join('')))
 let cost=dest.reduce((a,j,i)=>a+(j===i?0:dest[j]===i?1.04:1),0)
 if(cost<score){best=dest;score=cost}
 }
 return best.map((j,i)=>{
 if(j===i||j<0||(best[j]===i&&j<i))return ''
 let a=points[i],b=points[j],d=Math.atan2(b.y-a.y,b.x-a.x),l=Math.hypot(b.x-a.x,b.y-a.y)
 return '<g transform="translate('+a.x+' '+a.y+') rotate('+d*180/Math.PI+')"><path d="M1 0H'+(l-2)+'" fill="none" stroke="currentColor" stroke-width="2.9" stroke-linecap="round"/><path d="M'+(l+1)+' 0l-8 -5v10Z'+(best[j]===i?' M-1 0l8 -5v10Z':'')+'" fill="currentColor"/></g>'
 }).join('')
}
export function diagram(k,a){
 const x=setup(a),oll=k==='OLL',pl=k==='PLL',rect=(l,t,w,h,f)=>'<rect x="'+l+'" y="'+t+'" width="'+w+'" height="'+h+'" rx="2.2" fill="'+colors[oll&&f!=='U'?'X':f]+'"/>'
 let out='<rect x="15" y="15" width="90" height="90" rx="5" fill="#292b35"/>'
 for(let i=-1;i<=1;i++){
 let u=47+i*29
 for(let j=-1;j<=1;j++)out+=rect(u,47+j*29,26,26,at(x,pos(i,j),'U'))
 out+=rect(u,3,26,8,at(x,pos(i,-1),'B'))+rect(u,109,26,8,at(x,pos(i,1),'F'))+rect(3,u,8,26,at(x,pos(-1,i),'L'))+rect(109,u,8,26,at(x,pos(1,i),'R'))
 }
 return '<svg class="dia" viewBox="0 0 120 120" aria-label="顶层俯视图">'+out+(pl?arrows(x):'')+'</svg>'
}
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0)
const plus=(p,v,d)=>p.map((x,i)=>x+v[i]*d)
const scale=(p,d)=>p.map(x=>x*d)
function quad(c,q,r){
 c.beginPath()
 q.forEach(([x,y],i)=>{
 let p=q[(i+3)%4],n=q[(i+1)%4]
 let a=x+(p[0]-x)*r,b=y+(p[1]-y)*r
 if(i)c.lineTo(a,b);else c.moveTo(a,b)
 c.quadraticCurveTo(x,y,x+(n[0]-x)*r,y+(n[1]-y)*r)
 })
 c.closePath()
}
const pieces=[]
for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
 let p=[x,y,z]
 pieces.push({p,side:faces.map(f=>{
 let n=vectors[f],i=n.findIndex(Boolean),u=[0,0,0],v=[0,0,0];u[(i+1)%3]=1;v[(i+2)%3]=1
 return {n,u,v,j:slots.findIndex(s=>s.f===f&&s.p.every((a,b)=>a===p[b]))}
 })})
}
const shades={U:['#ffea63','#ffd125'],R:['#ff9941','#ff691c'],F:['#2fd997','#05af78'],D:['#fff','#e2e8f0'],B:['#5ba6ff','#236afa'],L:['#ff6374','#e02b40']}
export function paint(canvas,x,yaw=.64,pitch=.55,t='',frac=0,hint=false,guide=null){
 let w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 let dpr=Math.max(1.5,Math.min(3,devicePixelRatio)),c=canvas.getContext('2d')
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
 let m=t&&moveInfo(t),view=p=>rotate(rotate(p,1,-yaw),0,pitch),size=Math.min(w,h)*.178
 let proj=([a,b,z])=>[w/2+a*size*14/(14-z),h*.477-b*size*14/(14-z)]
 if(m&&guide?.reverse)m.angle*=-1
 let list=[]
 for(let {p,side} of pieces){
 let on=m&&m.match(p),rot=v=>view(on?rotate(v,m.i,m.angle*frac):v)
 let center=rot(p)
 for(let s of side){
 let n=rot(s.n),f=plus(center,n,.5)
 if(14*n[2]-dot(f,n)<.001)continue
 let u=rot(s.u),v=rot(s.v)
 let coords=l=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>proj(plus(plus(f,u,a*l),v,b*l)))
 list.push({depth:f[2],coords,color:x[s.j],dim:hint&&!on,center:proj(f)})
 }
 }
 list.sort((a,b)=>a.depth-b.depth)
 for(let {coords,color,dim} of list){
 let q=coords(.498)
 quad(c,q,.115);c.lineWidth=.85;c.strokeStyle='#171920';c.fillStyle='#20222b';c.stroke();c.fill()
 if(!color)continue
 q=coords(.444)
 quad(c,q,.135)
 let ys=q.map(p=>p[1]),g=c.createLinearGradient(0,Math.min(...ys),0,Math.max(...ys))
 shades[color].forEach((v,i)=>g.addColorStop(i,v))
 c.fillStyle=g;c.fill();c.lineWidth=.95;c.strokeStyle='#ffffff44';c.stroke()
 if(dim){c.fillStyle='#21253864';c.fill()}
 }
 if(hint&&m&&guide?.layerArrow){
  // Put the direction on a visible adjacent strip, including B, D and L.
  const normal=Object.values(vectors).filter(n=>!n[m.i]).sort((a,b)=>view(b)[2]-view(a)[2])[0]
  const at=normal.map((d,i)=>i===m.i?vectors[t[0]][i]:1.51*d)
  const tangent=rotate(normal,m.i,Math.sign(m.angle)*Math.PI/2)
  const [ax,ay]=proj(view(plus(at,tangent,-1.03)))
  const [bx,by]=proj(view(plus(at,tangent,1.03)))
  const len=Math.hypot(bx-ax,by-ay),head=Math.min(10,len*.28)
  c.save();c.translate(ax,ay);c.rotate(Math.atan2(by-ay,bx-ax))
  c.lineCap=c.lineJoin='round'
  c.beginPath();c.moveTo(0,0);c.lineTo(len,0)
  for(let i=0;i<(t.endsWith('2')?2:1);i++){
   const end=len-i*head
   c.moveTo(end-head,-head*.77);c.lineTo(end,0);c.lineTo(end-head,head*.77)
  }
  c.strokeStyle='#191d3b';c.lineWidth=7;c.stroke()
  c.strokeStyle=guide.error?'#ffb088':'white';c.lineWidth=3.2;c.stroke();c.restore()
 }else if(hint&&m&&guide){
 const {beat,local,span}=phase(guide,frac)
 const trace=p=>proj(view(rotate(beat.ref,m.i,m.angle*p*span)))
 const [px,py]=trace(local)
 c.save()
 c.beginPath()
 for(let i=0;i<=36;i++)c.lineTo(...trace(i/36))
 c.lineCap='round';c.lineWidth=5;c.strokeStyle='#24243abc';c.stroke()
 c.lineWidth=2.5;c.strokeStyle='#fff';c.stroke()
 const [ex,ey]=trace(1),[dx,dy]=trace(.95)
 c.save();c.translate(ex,ey);c.rotate(Math.atan2(ey-dy,ex-dx))
 c.beginPath();c.moveTo(4,0);c.lineTo(-7,-6);c.lineTo(-7,6);c.closePath()
 c.strokeStyle='#29263f';c.lineWidth=1.2;c.fillStyle='white';c.stroke();c.fill();c.restore()
 c.translate(px,py)
 const ink=beat.h==='左'?'#058b74':beat.h==='右'?'#633bea':'#262944'
 c.beginPath();c.arc(0,0,7,0,2*Math.PI);c.fillStyle=ink;c.fill();c.lineWidth=2;c.strokeStyle='white';c.stroke()
 c.restore()
 }
}
export function mini(k,a){let c=document.createElement('canvas');c.className='dia smallcube';return c}
