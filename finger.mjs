// Directions use the viewer's default hold. ref is a physical contact point on the layer.
const names={U:'顶层',D:'底层',R:'右层',L:'左层',F:'前层',B:'后层',M:'中竖层',S:'中夹层',E:'中横层',x:'整颗 · 沿 R 轴',y:'整颗 · 沿 U 轴',z:'整颗 · 沿 F 轴'}
const other=h=>h==='右'?'左':'右'
const digit=['拇指','食指','中指','无名指','小指']
const make=(h,n,ref,action)=>({h,n,ref,action,name:h+(n===5?'腕':n===6?'手':digit[n])})
function choices(seq,i){
 const token=seq[i],f=token[0],k=names[f]?f:f.toUpperCase(),wide=k!==f,dbl=token.endsWith('2'),normal=token.endsWith("'")?-1:1
 const layer=wide?names[k].replace('层','两层'):names[k],result=[]
 const adj=[seq[i-1]?.[0],seq[i+1]?.[0]].filter(Boolean)
 function add(sign,beats,grip,cost=0,style='拨动',joint=false){
 if(!dbl&&sign!==normal)return
 const shown=dbl&&sign<0?token+"′":token
 result.push({token,layer,sign,reverse:dbl&&sign<0,beats,grip,cost,style,joint,
 display:shown,angle:dbl?'180°':sign>0?'顺转 90°':'逆转 90°',wide})
 }
 for(let s of [1,-1]){
 const pos=s>0,h=pos?'右':'左',op=other(h)
 if('RL'.includes(k)){
 let arm=k==='R'?'右':'左',sx=arm==='右'?1:-1,up=s*sx===1
 let fix=other(arm)+'手固定'+(wide?'对侧外层':'其余两层')+'。'
 let act=arm+'拇指和中指夹住'+layer+'，转腕让前缘向'+(up?'上翻':'下压')+(dbl?'，连转半圈':'')
 add(s,[make(arm,5,[sx,0,1.52],act)],fix,0,'腕转',true)
 }else if(k==='U'){
 if(wide){
 add(s,[make(h,6,[s,1.51,-.94],h+'手捏住上两层，从'+h+'后角往前带'+(dbl?'半圈':''))],op+'手捏紧底层，顶层和中层一起转。',0,'双层联动',true)
 continue
 }
 let hand=make(h,1,[s,1.53,-.96],h+'食指勾住顶层'+h+'后角，朝自己拨')
 let c=dbl&&adj.some(a=>a==='M')?0:dbl&&!pos?.28:0
 let text=op+'手夹紧下两层，'+h+'手拨完立刻松开顶层。'
 if(dbl)add(s,[hand,make(h,2,[s,1.53,-.96],h+'中指跟进，从同一后角再拨 90°')],text,c,'食中双拨')
 else{
 add(s,[hand],text,0,seq[i-1]===(pos?'R':"L'")?'捏拨':'食指勾拨')
 add(s,[make(op,1,[-s,1.53,.96],op+'食指抵住顶层'+op+'前角，向后推')],h+'手稳住下两层，另一侧食指从前缘起拨。',.47,'食指反推')
 }
 }else if(k==='D'){
 const p=[-s,-1,-1.51]
 if(wide){add(s,[make(op,6,p,op+'手夹住下两层，从后向前带'+(dbl?'半圈':''))],h+'手固定顶层，不要跟转。',0,'双层联动',true);continue}
 let beats=[make(op,3,p,op+'无名指勾住底层'+op+'后角，向前拉')]
 if(dbl)beats.push(make(op,4,p,op+'小指从同一后角再拨一次'))
 add(s,beats,h+'手固定上两层，底面留出拨动空间。',0,dbl?'无名指接小指':'底层勾拨')
 }else if(k==='F'){
 if(wide){add(s,[make(h,6,[s,.9,1.53],h+'手压下前两层的'+h+'侧边缘')],op+'手固定最后一层，前面和中夹层一起转。',0,'双层联动',true);continue}
 let index=make(h,1,[s,1,1.53],h+'食指按前层'+h+'上角，沿侧边向下压')
 let thumb=make(op,0,[-s,-1,1.53],op+'拇指抵前层'+op+'下角，沿侧边向上推')
 let fix='另一手从后方稳住中、后两层，避开前层转动。'
 if(dbl)add(s,[thumb,index],fix,pos?.12:0,'拇食接力')
 else{
 let pinch=!pos&&seq[i-1]==="R'"||pos&&seq[i-1]==='L'
 add(s,[index],fix,pinch?.56:0,'食指下压')
 add(s,[thumb],fix,pinch?0:.21,'拇指上推')
 }
 }else if(k==='B'){
 let p=[s,-.85,-1.53]
 let beats=[make(h,wide?6:2,p,h+(wide?'手':'中指')+'从后层'+h+'下角往上托')]
 if(dbl&&!wide)beats.push(make(h,3,p,h+'无名指沿原路再托一次'))
 add(s,beats,op+'手固定'+(wide?'前层，后两层一起转。':'前两层。落指在背面，可拖动查看。'),0,wide?'双层联动':'背面上托',wide)
 }else if(k==='M'){
 for(let arm of ['右','左']){
 let p=pos?[0,-1,-1.53]:[0,-1.53,-1]
 let action=pos?'抵住中竖层后下缘，向上推':'勾住中竖层底面后缘，向自己拉'
 let beats=[make(arm,pos?2:3,p,arm+(pos?'中指':'无名指')+action)]
 if(dbl)beats.push(make(arm,2,p,arm+'中指接替，从底面后缘再向前拉'))
 if(dbl&&pos)continue
 add(s,beats,'两手夹稳左右外层，让中间一层单独转。',arm==='左'?.04:0,dbl?'无名指接中指':'中层拨动')
 }
 }else if(k==='E'){
 let b=[make(op,2,[-s,0,-1.53],op+'中指勾中横层'+op+'后缘向前拉')]
 if(dbl)b.push(make(op,3,[-s,0,-1.53],op+'无名指沿相同路线再拨一次'))
 add(s,b,'固定顶层与底层，中间横条单独滑动。',0,'横层勾拨')
 }else if(k==='S'){
 let b=[make(h,1,[s,1.53,0],h+'食指抵顶面中排'+h+'端，向下压')]
 if(dbl)b.push(make(h,2,[s,1.53,0],h+'中指从中排同侧接力下压'))
 add(s,b,'拇指在前，中指或无名指在后，稳住前后外层。',0,'夹层下压')
 }else{
 let axis={x:[0,0,1.53],y:[0,0,1.53],z:[0,1.53,0]}[k]
 add(s,[make('双',6,axis,'双手'+({x:'把前面翻向'+(pos?'上':'下'),y:'把前面转向'+(pos?'左':'右'),z:'把顶面转向'+(pos?'右':'左')})[k]+(dbl?'，转足半圈':''))],'六个面一起移动，转完以新中心为准重新持方。',0,'整体转体',true)
 }
 }
 return result
}
// Estimate finger recovery, simultaneous wrist use, and grip changes over the entire sequence.
function transition(a,b){
 const end=a.beats[a.beats.length-1],start=b.beats[0]
 if(end.h==='双'||start.h==='双')return 0
 let w=0
 if(end.h===start.h){
 if(end.n===start.n&&end.n<5)w+=1.35
 if(end.n===5&&start.n===5&&a.sign===b.sign)w+=.78
 if([a.token[0],b.token[0]].sort().join('')==='MU')w+=1.05
 if(end.n===2&&start.n===3||end.n===3&&start.n===2)w+=.19
 if(a.token[0]==='F'&&b.token[0]==='U'&&end.n===1)w+=.15
 }
 return w
}
export function plan(seq){
 if(!seq.length)return []
 let layer=[{cost:0}]
 for(let i=0;i<seq.length;i++){
 const possible=choices(seq,i),next=new Map()
 for(let prev of layer)for(let pick of possible){
 let wrist=pick.style==='腕转',arm=pick.beats[0].h,key=arm==='右'?'r':'l'
 let r=prev.r||0,l=prev.l||0,pre='',penalty=0
 if(pick.style==='整体转体')r=l=0
 if(wrist){
 let start=(key==='r'?r:l),amount=pick.sign*(pick.token.includes('2')?2:1)
 if(Math.abs(start+amount)>1){
 start=-pick.sign;penalty=(i===0?.03:.9)
 pre=(i===0?'起手':'先换握')+'，'+arm+'拇指放在'+((pick.sign===1)===(arm==='右')?'底面':'顶面')+'。'
 }
 if(key==='r')r=start+amount;else l=start+amount
 }
 const cost=prev.cost+pick.cost+penalty+(i?transition(prev.pick,pick):0)
 const id=possible.indexOf(pick)+'/'+r+'/'+l
 if(!next.has(id)||cost<next.get(id).cost)next.set(id,{pick,cost,prev,r,l,pre})
 }
 layer=Array.from(next.values())
 }
 let best=layer.reduce((a,b)=>a.cost<=b.cost?a:b),rows=[]
 while(best.pick){
   const m={...best.pick,pre:best.pre}
   if(m.style==='腕转'){
     const sx=m.beats[0].h==='右'?1:-1
     const start=best[sx===1?'r':'l']-m.sign*(m.token.endsWith('2')?2:1)
     m.beats=[{...m.beats[0],ref:[sx,start*sx*1.53,start?0:1.53]}]
     
   }
   rows.unshift(m);best=best.prev
 }
 return rows
}
// Compare equivalent variants only. Unit weights are heuristics, not execution times.
export function compareVariants(forms){
 const table=forms.map((alg,index)=>{
   const steps=plan(alg.split(' ')),turns=steps.filter(m=>m.style==='整体转体').length
   const resets=steps.filter(m=>m.pre.startsWith('先换握')).length
   const score=steps.reduce((sum,m,i)=>sum+1+(m.token.endsWith('2')?.42:0)
     +(/[FBES]/.test(m.token)?.32:0)+(m.wide?.2:0)
     +(i?transition(steps[i-1],m)*.38:0),0)+turns*1.4+resets*.95
   return {index,score,turns,resets,length:steps.length}
 })
 const first=table.reduce((a,b)=>a.score<=b.score?a:b).index
 return {table,first}
}
export function phase(move,f){
 const double=move.beats.length===2,i=double&&f>=.5?1:0
 return {beat:move.beats[i],part:i,local:double?2*f-i:f,span:double?.5:1}
}
export function timing(item,p){
 const ease=n=>.5-.5*Math.cos(Math.PI*Math.min(1,n/.84))
 return item.beats.length===2?(p<.5?ease(p*2)*.49999:.5+.5*ease((p-.5)*2)):ease(p)
}
const shape=[
 'M29 55 C34 50 36 44 40 42 L48 34 Q52 30 55 33 Q57 36 53 41 L43 55 Q39 61 34 63Z',
 'M32 38 L32 11 Q32 6 36 6 Q40 6 40 11 L40 39Z',
 'M22 36 L22 6 Q22 1 26 1 Q30 1 30 6 L30 36Z',
 'M12 37 L12 11 Q12 6 16 6 Q20 6 20 11 L20 37Z',
 'M2 42 L2 21 Q2 17 6 17 Q10 17 10 21 L10 39Z'
]
function palm(h,b){
 const on=h===b.h||b.h==='双',color=h==='左'?'#0b997e':'#7051eb'
 const fill=i=>on&&(i===b.n||b.n===6||b.n===5&&[0,2].includes(i))?color:'#dfe3ef'
 return `<svg viewBox="-1 0 59 69" class="palm" role="img" aria-label="${h}手${on?'发力':''}"><g transform="${h==='右'?'translate(57 0) scale(-1 1)':''}"><path fill="${on?'#cecee6':'#e5e7f1'}" d="M2 39Q2 31 9 31H33Q41 31 41 39V50Q41 60 34 64H14Q2 58 2 39Z"/>${shape.map((d,i)=>'<path fill="'+fill(i)+'" d="'+d+'"/>').join('')}<rect x="12" y="61" rx="3" width="23" height="7" fill="${on&&b.n===5?color:'#dfe3ef'}"/></g></svg>`
}
export function cue(m,part=0){
 let beat=m.beats[part]
 return `<div class="actioncue"><div class="palms">${palm('左',beat)}${palm('右',beat)}</div><div><strong>${beat.name} · ${m.layer} ${m.angle}${m.beats.length===2?' · '+(part+1)+'/2':''}</strong><p>${!part?m.pre:''}${beat.action}。${m.wide?'两层一起动。':''}</p></div></div>`
}
export function instructions(m){
 return m.pre+m.beats.map(b=>b.action).join('，再用')+'。'+m.grip
}
export function rhythm(seq){
 let text=seq.join(' ')
 let chunks=[
 ["R U R' U' R' F R2","前四步做完后再下带一次右层，右食指压 F，接右腕 R2。注意 F 不要带动顶层。"],
 ["R U R' F'","右腕回落接 F′ 时用右拇指向上推，左手稳住后两层。"],
 ["R U R' U'","先做右腕上翻、右食指拨顶，再回腕接左食指。四步连起来，不要每步松手。"],
 ["L' U' L U","左腕上翻、左食指拨顶，回腕后换右食指拨顶。"],
 ["R U R' U R U2 R'","把小鱼分成 R U R′、U、R U2 R′。在第二次上翻前留好顶层双拨的空间。"],
 ["R' F R F'","右腕下带，右食指压前面，再上翻右层，F′ 用拇指或左食指收尾。"]
 ]
 if(seq.every(t=>'MU'.includes(t[0])))return '中层和顶层尽量分给不同的手。M2 用无名指、中指向前接力，U2 用食指、中指接力。'
 if(seq.every(t=>'RU'.includes(t[0])))return '左手托稳左侧，右腕转右层。顶层按提示用食指拨，遇 U2 接中指。'
 return chunks.find(([s])=>text.includes(s))?.[1]||'先看换握与双拨的位置，再把连续动作串起来。整体转体后，按新朝向继续。'
}

