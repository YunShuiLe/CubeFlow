import {at,slots,move,ll} from './cube.mjs'

// Read the physical pieces at the starting position, independent of the notation used.
const color={U:'黄',D:'白',F:'绿',R:'橙',B:'蓝',L:'红'}
const face={U:'上',D:'下',F:'前',R:'右',B:'后',L:'左'}
const names={
 UF:'前',UR:'右',UB:'后',UL:'左',UFR:'右前',URB:'右后',UBL:'左后',ULF:'左前',
 DF:'底前',DR:'底右',DB:'底后',DL:'底左',DFR:'底右前',DRB:'底右后',DBL:'底左后',DLF:'底左前',
 FR:'中层右前',RB:'中层右后',BL:'中层左后',LF:'中层左前'
}
const ids=Object.keys(names),sort=s=>[...s].sort().join('')
const order=Object.fromEntries(ids.map(id=>[sort(id),id]))
const positions=Object.fromEntries(ids.map(id=>[id,[+id.includes('R')-id.includes('L'),+id.includes('U')-id.includes('D'),+id.includes('F')-id.includes('B')]]))
const group=ids=>ids.map(id=>names[id]).join('、')
const label=id=>(id[0]==='U'?'顶':'')+names[id]+(id.length===3?'角':'棱')
const read=(x,id)=>[...id].map(f=>at(x,positions[id],f)).join('')
const sideIds={F:['ULF','UF','UFR'],R:['UFR','UR','URB'],B:['URB','UB','UBL'],L:['UBL','UL','ULF']}
const topC=ids.slice(4,8),topE=ids.slice(0,4)
function analyse(x){
 let dest={},pos={},turn={},changed=[]
 for(const id of ids){
   let s=read(x,id),target=order[sort(s)]
   dest[id]=target;pos[target]=id
   if(id!==s)changed.push(id)
   if(id.startsWith('U')&&s.includes('U')&&!s.startsWith('U'))turn[id]=face[id[s.indexOf('U')]]
 }
 let chains=[],seen=new Set()
 for(let id of ids){
   if(seen.has(id)||dest[id]===id)continue
   let path=[]
   while(!seen.has(id)){path.push(id);seen.add(id);id=dest[id]}
   chains.push(path)
 }
 return {dest,pos,turn,changed,chains}
}
function describeChains(chains,short=false){
 return chains.map(p=>{
  const what=p[0].length===3?'角':'棱'
  const loc=id=>(short?names[id]:label(id))
  return p.length===2?loc(p[0])+' ↔ '+loc(p[1])+(short?what:''):[...p,p[0]].map(loc).join(' → ')+(short?what:'')
 }).join('。<br>')
}
// PLL may include an initial or final U adjustment. Match the diagram's relative target.
function pllAlignment(x){
 let ring='FRBL',best
 for(let n=0;n<4;n++){
 let remap=x.map((c,j)=>slots[j].p[1]===1&&ring.includes(c)?ring[(ring.indexOf(c)+n)%4]:c)
 let info=analyse(remap),score=info.chains.reduce((sum,row)=>sum+(row.length===2?2.08:row.length),0)
 if(!best||score<best.score)best={...info,n,score}
 }
 return best
}
function checkSides(x){
 let rows=[],eyes=[],bars=[],blocks=[]
 for(let [f,ids] of Object.entries(sideIds)){
 let c=ids.map(id=>at(x,positions[id],f)),s=face[f]
 rows.push('<span><b>'+s+'</b>'+c.map(v=>'<i class="swatch c'+v+'">'+color[v]+'</i>').join('')+'</span>')
 if(c[0]===c[2]&&c[1]===c[0])blocks.push(s)
 else if(c[0]===c[2])eyes.push(s)
 else if(c[0]===c[1]||c[1]===c[2])bars.push(s)
 }
 let marks=[blocks.length?blocks.join('、')+'面有整条同色':'',eyes.length?eyes.join('、')+'面两端同色':'',bars.length?bars.join('、')+'面有相邻同色块':''].filter(Boolean)
 return {html:'<div class="sidecolors">'+rows.join('')+'</div>',hint:marks.length?marks.join('，')+'。':'四个侧面的顶行都没有重复颜色。'}
}
function top(x,onlyCorners=false){
 let flipped=topE.filter(id=>read(x,id)[0]!=='U'),twisted=topC.filter(id=>read(x,id)[0]!=='U')
 let e=flipped.length===4?'四条顶棱均没有黄贴朝上。':flipped.length?'黄贴没朝上的顶棱在'+group(flipped)+'侧。':'四条顶棱的黄色均朝上。'
 let c=twisted.length?'顶角中，'+twisted.map(id=>{
 let at=read(x,id).indexOf('U')
 return names[id]+(at<0?'角不含黄色':'黄贴朝'+face[id[at]])
 }).join('，')+'。':'四个顶角均为黄色朝上。'
 return (onlyCorners?'':e)+c
}
function slot(x,pos,target){
 let from=pos[target],s=read(x,from),a=target[0],t=target.length===3?'角':'棱'
 let colors=[...target].map(v=>color[v]).join('')
 return colors+t+'在'+label(from)+'位，'+color[a]+'贴朝'+face[from[s.indexOf(a)]]+'，'+(from!==target?'要送到'+label(target)+'位。':s===from?'已经归位。':'位置正确但方向要调整。')
}
const use={
 PLL:['顶面已经同色，前两层完整。先找同色条和两端同色的角对，再对照交换方向。','四侧顶行与中心对齐后整颗还原。若只差整层错位，转 U、U′ 或 U2 对准即可。'],
 OLL:['前两层完成后，按黄色贴纸的位置选式。侧面其他颜色不必与样例一致。','顶面变成同一种颜色，前两层保持完整。还需换位时接 PLL。'],
 ZBLL:['前两层完成且顶面有黄十字。先认角向，接着比角块的侧色，再用棱色排除同组相似情况。','一次完成顶角定向与角棱排列。检查四侧中心，必要时转顶层对齐。'],
 '1LLL':['前两层完成。按顶面图案定位分组，再核对四个侧面顶行的相对配色。','顶层朝向和排列都完成，只需检查顶层是否与中心对齐。'],
 '2GLL':['顶棱已定向，顶角相对次序正确。先看角的黄贴朝向，再核对顶棱的位置。','完成整个顶层。主式只用 R 与 U 两个面，练习时让左手稳定其余两层。'],
 ZZLL:['已完成棱定向，按 ZZLL 的边块位置选出候选式。再按角向和顶层四边的色序确认。','顶角和顶棱一起复原，最后核对侧色与中心。'],
 COLL:['顶层黄十字已好，看角块朝向和相互颜色关系。无需逐一匹配顶棱的侧色。','四角归位、棱向保留。如果只剩棱换位，再选 Ua、Ub、H 或 Z。'],
 OLLCP:['前两层已完成。先匹配黄色图案，再核对四角的相对位置。同样的黄色图案可能要用不同角排列。','同时做出顶色并排好四角。若棱没有归位，用纯棱换收尾。'],
 ELL:['前两层和顶角已好，按顶棱翻色与排列来选。可先把角对准侧面中心再看棱。','保持角块和前两层，完成剩余棱块。'],
 CLL:['前两层完成，只依据顶角的方向与相对位置选式，忽略顶层棱色。','顶角定向、排列完成。顶棱可能翻色或换位，接 ELL。'],
 CMLL:['桥式左右两个 1×2×3 块已完成，比较四个顶角的黄贴和侧色。中层和顶棱可以与示例不同。','顶角排好且左右块完整。接下来在最后六棱阶段处理棱向和位置。'],
 F2L:['底层十字完成。先找到目标槽对应的一角一棱，比较两块的位置和贴纸方向，其他顶层颜色可忽略。','目标角、棱与两侧中心相接，底层十字和已做好部分保持完整。继续下一组，四组齐全后接 OLL。'],
 WV:['最后一对已经配好，顶棱定向条件满足。对准插入方向，再按剩余角的黄色位置识别。','插入最后一对并完成顶色，之后检查 PLL。'],
 VLS:['最后一对已配好。观察待插槽和顶层黄色朝向，同时考虑剩余顶棱和角块。','一次完成最后一槽和顶面定向，接 PLL。'],
 VHLS:['末槽的角棱已经配好。检查插入方向和顶棱的黄贴，顶角朝向不用匹配。','末槽插好，顶面形成黄十字。可接 ZBLL，或先 COLL 再换棱。'],
 ZBLS:['最后一组尚待归位。先用 F2L 的角棱相对位置定位，再看顶棱朝向。忽略其余顶角的侧色。','末槽完成且顶棱定向，可以直接接 ZBLL 或选择两步顶层。'],
 CLS:['末槽的棱已就位、顶棱已定向。比较目标角的白贴和其他角的黄贴方向。','目标角归位并完成顶色，之后只需判断 PLL。'],
 ELS:['最后一槽需要处理棱向。先找目标棱，再比较顶棱黄贴朝向。若目标棱已好，只处理剩余棱向。','目标棱与顶棱方向处理完毕，若槽角未好则接 CLS。'],
 TTLL:['最后槽角与顶层块仍需置换。结合槽角位置、同色条和对色关系确认，不要只看顶面。','末槽和顶层同时还原，必要时对齐顶层。'],
 L5E:['先确认所有角都已归位，未解决的棱只在顶层和右前槽。找出绿橙棱的位置，再辨认各棱的朝向。','右前槽棱和顶层四棱一起归位。核对前、右中心与槽棱颜色。'],
 DIY:['这里用逆公式构造起手状态，便于跟练和分析。下方展示该示例的块位变化。','从图示局面执行后各面同色。在其他局面上使用时，实际作用取决于原先的块位。']
}
const goal={F2L:'还原一组角棱',WV:'末槽插入并翻好顶面',VLS:'末槽与顶色一起完成',ZBLS:'插入末槽并做好黄十字',VHLS:'插入配对并做好黄十字',ELS:'末槽棱和顶棱定向',CLS:'插入末角并完成顶色',TTLL:'末槽角和顶层一起归位',ZBLL:'黄十字后一次解完顶层',OLLCP:'完成顶色并排好顶角',COLL:'保留黄十字，复原四角',CLL:'解决四个顶角',CMLL:'保留桥式双块，完成顶角',L5E:'还原顶层四棱与右前槽棱',ELL:'保留顶角，处理顶棱',ZZLL:'按棱对和角向解完顶层','2GLL':'用双面手法还原顶层','1LLL':'一次处理顶层朝向与排列',DIY:'按自定义顺序还原示例'}
export function purpose(r,x){
 let k=r.k,a=analyse(x),s=checkSides(x),[when,after]=use[k],title=goal[k],guide=[],onlyC=['CLL','CMLL','COLL'].includes(k)
 let sides=!['OLL','F2L','VHLS','ZBLS','WV','VLS','ELS','CLS'].includes(k)
 let effect=a.chains,why=''
 if(k==='PLL'){
 let aligned=pllAlignment(x)
 effect=aligned.chains
 const cycles=effect.map(p=>(p.length===2?'两'+(p[0].length===3?'角':'棱')+'互换':p.length+(p[0].length===3?' 角':' 棱')+'循环'))
 title=cycles.length===2&&cycles[0]===cycles[1]?'两组'+(effect[0][0].length===3?'角':'棱')+'分别互换':cycles.join('、')
 if(effect.length===2&&effect.every(row=>row.length===2)){
 const e=effect.find(row=>row[0].length===2),c=effect.find(row=>row[0].length===3)
 const near=pair=>positions[pair[0]].some((n,i)=>i!==1&&n&&n===positions[pair[1]][i])
 if(e&&c)title=(near(c)?'邻角':'对角')+'互换，'+(positions[e[0]][0]===-positions[e[1]][0]&&positions[e[0]][2]===-positions[e[1]][2]?'对棱':'邻棱')+'互换'
 else if(e)title=r.n==='H Perm'?'前后棱互换，左右棱互换':'两组相邻顶棱分别互换'
 }
 why='按箭头读相对换位。顶层起手与收尾的整体对位不计入箭头。'
 }else if(k==='OLL'){
 let c=topC.filter(id=>read(x,id)[0]!=='U').length,e=topE.filter(id=>read(x,id)[0]!=='U').length
 title=r.g+' · '+[e?'翻正 '+e+' 条棱':'',c?'转正 '+c+' 个角':''].filter(Boolean).join('，')
 guide.push(top(x));effect=[]
 }else if(['F2L','WV','VLS','ZBLS','VHLS','ELS','CLS','TTLL'].includes(k)){
 const id=k==='WV'&&r.g==='FL'?'LF':'FR',where=id==='LF'?'左前':'右前'
 if(k==='F2L')title=where+'槽 · '+r.g
 if(k!=='ELS')guide.push(slot(x,a.pos,'D'+id))
 if(!['CLS','TTLL'].includes(k))guide.push(slot(x,a.pos,id))
 if(['ZBLS','VHLS','ELS'].includes(k))guide.push(top(x).split('。')[0]+'。')
 if(['VLS','WV','CLS'].includes(k))guide.push(top(x))
 if(k==='CLS'&&r.n==='CLS O-26')why='本条修正了旧版与 O-23 重复的情况，采用右层和顶层解法。'
 if(k!=='TTLL')effect=[]
 }else{
 if(k==='L5E')guide.push(slot(x,a.pos,'FR'))
 if(k!=='DIY')guide.push(top(x,onlyC))
 if(['ZBLL','COLL','CMLL','CLL','2GLL','ZZLL'].includes(k))title=r.g+' 组 · '+title
 if(onlyC||k==='OLLCP')effect=effect.filter(p=>p.every(id=>id.length===3))
 if(k==='ELL'||k==='L5E')effect=effect.filter(p=>p.every(id=>id.length===2))
 if(k==='1LLL'&&r.gen)why='这是 OLL 和 PLL 的组合解。可以先练顶面定向，再接顶层换位。'
 }
 if(sides)guide.push(onlyC?'只比较两端的角贴，中间的棱色可以忽略。':s.hint)
 const flow=describeChains(effect)
 const changed=a.changed.filter(id=>a.dest[id]===id&&(!onlyC||id.length===3))
 let path=flow||''
 if(changed.length&& !['F2L','WV','VLS','ZBLS','VHLS','ELS','CLS','OLL','PLL','TTLL'].includes(k)){
 let included=changed.filter(id=>!(k==='OLLCP'&&id.length===2)&&!(['ELL','L5E'].includes(k)&&id.length===3))
 if(included.length)path+=(path?'。':'')+included.map(label).join('、')+'在原位调向'
 }
 if(!path&&k==='DIY')path='此序列结束时各块相对中心的位置和方向不变'
 return {title,when,guide,after,path,why,sides:sides?s.html+'<small>分别正对该侧，从左往右读顶行。</small>':''}
}
export function detail(p){
 return '<div class="purpose"><h4>什么时候用</h4><p>'+p.when+'</p><h4>这例怎么认</h4><p>'+p.guide.join('<br>')+'</p>'+p.sides+
 (p.path?'<h4>示例中的块位变化</h4><p class="route">'+p.path+'</p>':'')+
 (p.why?'<p>'+p.why+'</p>':'')+'<h4>做完检查</h4><p>'+p.after+'</p></div>'
}
