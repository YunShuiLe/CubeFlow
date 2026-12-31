import {score,format,stats,scramble,windowStats} from './timing.mjs'
import {invert,setup} from './cube.mjs'
import {paint} from './draw.mjs'
export function createTimer({$,icon,escape,mem,save,find,library,dialog,toast,back,open}){
 mem.times??={}
 let which='cube',v=0,phase='idle',down=null,hold=0,tick=0,started=0,startHold=0,show=false,limit=20,origin=false,random=scramble(),next=random
 const current=()=>which==='cube'?null:find(which)
 const active=()=>!!$('#clockpad')
 const logs=()=>mem.times[which]||[]
 const alg=()=>[current().a,...current().alt||[]][v]||current().a
 const close=()=>$('dialog').close()
 const title=()=>current()?current().n:'三阶还原'
 const cls=x=>x?'active':''
 const stamp=r=>new Date(r.date).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
 const display=r=>format(score(r))+(r.penalty==='plus'?'+':'')
 const chip=(label,val,key)=>`<button data-time="metric:${key}" class="tstat"><small>${label}</small><b>${format(val)}</b></button>`
 const modes=()=>`<div class="tmode"><button data-time="full" class="${cls(!current())}">${icon('Box',16)}整颗还原</button><button data-time="formula" class="${cls(current())}">${icon('Target',16)}公式计时</button></div>`
 function reset(){
 clearTimeout(hold);cancelAnimationFrame(tick);phase='idle';down=null
 document.body.classList.remove('timing');window.CubeFlowHost?.keepAwake(false)
 }
 function select(id='cube',variant=0,from=false){
 reset();which=find(id)?id:'cube';v=variant;origin=from
 if(current()){
   if(v<0||v>(current().alt?.length||0))v=0
   mem.lastDrill={id:which,v};save()
 }
 show=false;limit=20;render()
 }
 function render(){
 const r=current(),rows=logs(),s=stats(rows)
 next=r?invert(alg()):random
 const cards=[chip('Ao5',s.ao5,5),chip('Ao12',s.ao12,12),chip('总平均',s.mean,'mean'),chip('最佳单次',s.best,'best')].join('')
 const upper=r?`<div class="tcase"><canvas id="tmini"></canvas><div><button data-time="choose" class="choose"><strong>${escape(r.n)}</strong>${icon('ChevronDown',16)}</button><div class="tlinks"><button data-time="reveal">${icon('Eye',15)}${show?'隐藏公式':'查看公式'}</button><button data-time="open">指法演示 ${icon('ArrowRight',14)}</button></div></div>${r.alt?.length?`<select aria-label="选择手法" id="tvariant">${[r.a,...r.alt].map((_,j)=>'<option '+(j===v?'selected':'')+' value="'+j+'">'+(j?'备选 '+j:'主公式')+'</option>').join('')}</select>`:''}</div><div class="talg"><small>${show?'执行公式':'实物打乱'}</small><code>${show?alg():next}</code></div>`:
 `<div class="trandom"><b>三阶练习打乱</b><button data-time="shuffle">${icon('RefreshCw',15)}换一组</button></div><code class="mix">${next}</code>`
 $('main').innerHTML=`<div class="page clockpage"><div class="clockhead">${origin?'<button class="tback" data-time="back">'+icon('ChevronLeft')+'返回练习</button>':'<h1>计时器</h1>'}${modes()}<div class="bleclock"><button class="bleentry" data-act="smart:clock">${icon("Bluetooth",18)}蓝牙计时</button><button class="trule" aria-label="计时说明" data-time="rules">${icon('Info',17)}<span>计时说明</span></button></div></div>
 <div class="clockgrid"><div class="panel board"><div class="tsetup">${upper}</div>
 <button id="clockpad" aria-label="按住准备，松开开始，再按停止" data-phase="idle"><span class="tstate"></span><span id="digits"></span><span id="prompt"></span></button>
 <div class="tmetrics">${cards}</div><p class="tcaption">${r?'仅统计这条公式的各个手法，不含回忆时间。':'整颗还原独立统计，停表后自动切换打乱。'}</p></div>
 <div class="panel tlog"><div class="logtop"><h2>成绩记录</h2><strong>${rows.length} 次</strong>${rows.length?'<button data-time="clear" aria-label="清空当前成绩">'+icon('Trash2',17)+'</button>':''}</div>
 ${rows.length?`<p class="logsub">有效 ${s.valid} 次 · DNF ${rows.length-s.valid} 次</p>
 <div class="loglist">${rows.slice(-limit).reverse().map((a,i)=>`<button data-time="row:${rows.length-1-i}" class="entry"><small>${rows.length-i}</small><div><b>${display(a)}</b><small>${r?(a.v?'备选 '+a.v:'主公式')+' · ':''}${a.bluetooth?"蓝牙 · ":""}${stamp(a)}</small></div>${score(a)===s.best?'<span>最佳</span>':''}${icon('ChevronRight',16)}</button>`).join('')}${rows.length>limit?'<button class="more" data-time="more">更早的记录</button>':''}</div>`:`<div class="tempty">${icon('History',32)}<b>还没有成绩</b><p>完成第一次计时后，成绩会自动保存在这里。</p></div>`}
 </div></div></div>`
 if(r)paint($('#tmini'),setup(alg()))
 if($('#tvariant'))$('#tvariant').onchange=e=>select(which,+e.target.value,origin)
 const pad=$('#clockpad')
 pad.addEventListener('contextmenu',e=>e.preventDefault())
 pad.onpointerdown=e=>{if(e.button!==0||!e.isPrimary)return;e.preventDefault();pad.setPointerCapture(e.pointerId);press(e.pointerId)}
 pad.onpointerup=e=>{e.preventDefault();release(e.pointerId)}
 pad.onpointercancel=e=>{if(down===e.pointerId)abort()}
 pad.onlostpointercapture=e=>{if(down===e.pointerId)abort()}
 setStatus()
 }
 function setStatus(){
 if(!active())return
 const prev=logs()[logs().length-1],idle=phase==='idle',touch=matchMedia('(pointer:coarse)').matches
 $('#clockpad').dataset.phase=phase
 $('.tstate').textContent=({idle:prev?'上次成绩':'准备计时',holding:'准备中',ready:'已就绪',running:'计时中'})[phase]
 $('#digits').textContent=idle&&prev?display(prev):'0.00'
 $('#prompt').textContent=({idle:touch?'按住此处变绿，松开开始':'按住空格或此处，变绿后松开',holding:'继续按住…',ready:'松开开始',running:touch?'触碰任意位置停止':'按空格或点击任意位置停止'})[phase]
 }
 function press(key){
 if(phase==='running'){finish();return}
 if(phase!=='idle'||!active()||$('dialog').open)return
 down=key;startHold=performance.now();phase='holding';setStatus()
 hold=setTimeout(()=>{if(phase==='holding'){phase='ready';setStatus()}},300)
 }
 function release(key){
 if(key!==down||!active())return
 down=null;clearTimeout(hold)
 if(phase==='ready'||(phase==='holding'&&performance.now()-startHold>=300)){
 started=performance.now();phase='running';document.body.classList.add('timing');window.CubeFlowHost?.keepAwake(true);setStatus()
 const digit=$('#digits')
 function draw(){
 if(phase!=='running')return
 digit.textContent=format(Math.floor((performance.now()-started)/10))
 tick=requestAnimationFrame(draw)
 }
 draw()
 }else{reset();setStatus()}
 }
 function abort(){
 if(phase==='idle')return false
 const was=phase==='running';reset();setStatus()
 if(was)toast('已取消本次计时，未记录成绩')
 return true
 }
 function finish(){
 const cs=Math.max(1,Math.floor((performance.now()-started)/10))
 reset()
 const group=mem.times[which]??=[]
 group.push({date:Date.now(),cs,setup:next,v,penalty:'ok'})
 if(!current())random=scramble()
 save();render()
 }
 function rules(){
 dialog('计时与平均成绩',`<p>按住计时区或空格约 0.3 秒，变绿后松开即开始。再次触屏、点击或按空格停表，成绩自动保存。按 Esc 或切到后台会取消本次计时。</p><p>整颗还原使用随机转动练习打乱。公式模式从还原态执行逆公式打乱，先完成打乱再计时。同一条公式的不同手法共同统计，单次记录注明手法。</p><p>Ao5 和 Ao12 分别取最近 5 次和 12 次，各去掉一个最快和一个最慢后求平均。出现一次 DNF 会作为最慢剔除，两次及以上显示 DNF。次数不足显示横线。</p><p>总平均取当前计时项目全部有效成绩的算术平均。点击成绩可以标记 +2 秒、未完成（DNF）或删除。修改后会重新计算。</p>`)
 }
 function metric(key){
 const s=stats(logs()),n=Number(key)
 if(!n){dialog(key==='mean'?'总平均':'最佳单次',`<p>${key==='mean'?'所有有效成绩相加后除以有效次数，包含加罚时间。':'当前项目的最快有效成绩，已计入加罚。'}</p><h2>${format(s[key])}</h2><p>有效 ${s.valid} 次，共 ${logs().length} 次。</p>`);return}
 const g=windowStats(logs(),n)
 dialog('Ao'+n+' · '+format(g.value),g.value===null?`<p>再完成 ${n-logs().length} 次就可以计算 Ao${n}。</p>`:`<p>最近 ${n} 次中，划掉最快和最慢各一次。</p><div class="avgdetail">${g.list.map(({row,drop},j)=>'<span class="'+(drop?'drop':'')+'"><small>#'+(logs().length-n+j+1)+'</small>'+display(row)+'</span>').join('')}</div>`)
 }
 function row(i){
 const item=logs()[i]
 dialog('第 '+(i+1)+' 次 · '+escape(title()),`<p>${stamp(item)}${item.bluetooth?" · 蓝牙":""} · 原始用时 ${format(item.cs)} 秒</p><h2>${display(item)}</h2><div class="penalties">${['正常','+2 秒','DNF'].map((s,j)=>'<button class="'+cls(['ok','plus','dnf'][j]===item.penalty)+'" data-time="penalty:'+i+':'+j+'">'+s+'</button>').join('')}</div><p>本次打乱${current()?' · '+(item.v?'备选 '+item.v:'主公式'):''}</p><code>${escape(item.setup||"连接时已打乱，未记录完整步骤")}</code>`,`<button class="danger" data-time="remove:${i}">删除这条成绩</button><button class="primary" data-act="close">完成</button>`)
 }
 function choose(){
 let cat=current()?.k||find(mem.lastDrill?.id)?.k||'PLL'
 const cats=[...new Set(library().map(r=>r.k))]
 dialog('选择练习公式',`<div class="finder"><select aria-label="公式分类" id="tcat">${cats.map(k=>'<option '+(cat===k?'selected':'')+'>'+k+'</option>').join('')}</select><input type="search" id="tsearch" placeholder="搜索公式名称或分组"></div><div id="toptions"></div>`)
 function fill(){
 let q=$('#tsearch').value.toLowerCase().trim(),items=library().filter(r=>r.k===cat&&(!q||(r.n+' '+r.g).toLowerCase().includes(q)))
 let count=0
 $('#toptions').innerHTML=items.length?'':'<p>当前分类中没有匹配公式。</p>'
 function more(){
 $('#tmore')?.remove()
 $('#toptions').insertAdjacentHTML('beforeend',items.slice(count,count+60).map(r=>'<button data-time="pick:'+r.id+'"><b>'+escape(r.n)+'</b><small>'+escape(r.g)+' · '+(mem.times[r.id]?.length||0)+' 次</small></button>').join(''))
 count+=60
 if(count<items.length){$('#toptions').insertAdjacentHTML('beforeend','<button id="tmore">加载更多</button>');$('#tmore').onclick=more}
 }
 more()
 }
 $('#tcat').onchange=e=>{cat=e.target.value;$('#tsearch').value='';fill()}
 $('#tsearch').oninput=fill;fill()
 }
 document.addEventListener('click',e=>{
 const act=e.target.closest('[data-time]')?.dataset.time
 if(!act||!active())return
 const [a,b,c]=act.split(':')
 switch(a){
 case 'back':back();break
 case 'full':select('cube',0,origin);break
 case 'formula':if(current()||!find(mem.lastDrill?.id))choose();else select(mem.lastDrill.id,mem.lastDrill.v,origin);break
 case 'choose':choose();break
 case 'pick':close();select(b,0,origin);break
 case 'open':open(which,v);break
 case 'shuffle':random=scramble();render();break
 case 'reveal':show=!show;render();break
 case 'row':row(+b);break
 case 'rules':rules();break
 case 'metric':metric(b);break
 case 'penalty':logs()[+b].penalty=['ok','plus','dnf'][+c];save();render();row(+b);break
 case 'remove':if(confirm('删除这条计时成绩？')){logs().splice(+b,1);close();save();render()}break
 case 'clear':if(confirm('清空“'+title()+'”的全部 '+logs().length+' 条计时成绩？其他项目不受影响。')){mem.times[which]=[];save();render()}break
 case 'more':{let top=$('.loglist').scrollTop;limit+=40;render();$('.loglist').scrollTop=top;break}
 }
 })
 // Stop on pointer-down, suppress its paired click so a control underneath cannot fire.
 let caught=null
 document.addEventListener('pointerdown',e=>{
 caught=null
 if(!active()||phase!=='running'||e.button!==0)return
 caught=e.pointerId;e.preventDefault();e.stopImmediatePropagation();finish()
 },true)
 document.addEventListener('click',e=>{if(caught!==null&&e.detail>0){e.stopImmediatePropagation();e.preventDefault();caught=null}},true)
 document.addEventListener('keydown',e=>{
 if(!active()||$('dialog').open||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.key==='Escape'){if(abort())e.preventDefault();return}
 if(e.code!=='Space'||e.target.matches('input,select,textarea'))return
 e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)press('space')
 },true)
 document.addEventListener('keyup',e=>{if(active()&&e.code==='Space'&&!$('dialog').open){e.preventDefault();release('space')}})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)abort()})
 window.addEventListener('blur',abort)
 window.addEventListener('resize',()=>{if($('#tmini'))paint($('#tmini'),setup(alg()))})
 return {select,reset,abort,idle:()=>phase==='idle',refresh:render,advance:()=>random=scramble(),item:()=>({row:current(),v,scramble:current()?null:random})}
}



