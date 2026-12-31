import {createSmart} from './smart.mjs'
import {author,homepage,version} from './package.json'
import {Bluetooth,BookOpen,Boxes,CalendarCheck,Star,Flame,Settings2,Settings,Search,SlidersHorizontal,ArrowUpDown,Check,X,Plus,ChevronLeft,ChevronRight,ChevronDown,Repeat,Maximize2,Minimize2,SkipBack,SkipForward,Pause,Play,Copy,RotateCcw,Hand,Eye,GraduationCap,Target,ArrowRight,Timer,RefreshCw,Keyboard,Download,Upload,Lightbulb,CheckCircle2,BookMarked,Pencil,Trash2,TriangleAlert,Box,Bookmark,Info,List,LayoutGrid,ChevronUp,Undo2,Rotate3d,CalendarDays,History,MoveRight,MousePointer2} from 'lucide'
import {createTimer} from './timer.mjs'
import {validLogs} from './timing.mjs'
import lib from './library.json'
import {purpose,detail} from './purpose.mjs'
import {compareVariants,cue,phase,timing,plan,rhythm,instructions} from './finger.mjs'
import {hand,names,groups,lessons} from './guide.mjs'
import {at,setup,tokens,move,invert,clean} from './cube.mjs'
import {diagram,paint,mini} from './draw.mjs'
import notices from './notices.txt'
const icons={Bluetooth,BookOpen,Boxes,CalendarCheck,Star,Flame,Settings2,Settings,Search,SlidersHorizontal,ArrowUpDown,Check,X,Plus,ChevronLeft,ChevronRight,ChevronDown,Repeat,Maximize2,Minimize2,SkipBack,SkipForward,Pause,Play,Copy,RotateCcw,Hand,Eye,GraduationCap,Target,ArrowRight,Timer,RefreshCw,Keyboard,Download,Upload,Lightbulb,CheckCircle2,BookMarked,Pencil,Trash2,TriangleAlert,Box,Bookmark,Info,List,LayoutGrid,ChevronUp,Undo2,Rotate3d,CalendarDays,History,MoveRight,MousePointer2}
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const icon=(n,size=18)=>`<svg class="icon ${n}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n].map(([e,o])=>`<${e} ${Object.entries(o).map(([k,v])=>k+'="'+v+'"').join(' ')}/ >`.replace('/ >','/>')).join('')}</svg>`
const escape=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const btn=(act,ic,label,cl='',size=18)=>`<button class="ib ${cl}" data-act="${act}" aria-label="${label}" title="${label}">${icon(ic,size)}</button>`
const active=b=>b?'active':''
const logo=`<svg viewBox="0 0 40 44" width="36" height="40" aria-hidden="true"><path fill="#9277ff" d="M20 1 39 11 20 21 1 11Z"/><path fill="#7050fa" d="M1 13.5 19 23v20L1 33.5Z"/><path fill="#4828cf" d="M21 23 39 13.5v20L21 43Z"/><path fill="#fff" d="m9 6 2-1L31 15.5l-2 1zM29 5l2 1L11 16.5l-2-1ZM9 17l2 1v21l-2-1zM0 22l20 10.5v2L0 24zm29-4 2-1v21l-2 1zm-9 14.5L40 22v2L20 34.5z"/></svg>`
const glyph=(k,i)=>{let c=['#11b987','#f5ad22','#7660ef','#f47258','#4485f4','#9c66ed','#18b9b2'][i%7];return `<svg width="21" height="22" viewBox="0 0 24 26" class="glyph" style="color:${c}"><path fill="currentColor" d="m12 1 11 5.8L12 13 1 6.8Z" opacity=".72"/><path fill="currentColor" d="m1 7 11 6v12L1 19Z"/><path fill="currentColor" d="m12 13 11-6v12l-11 6Z"/><path fill="#121738" opacity=".18" d="m12 13 11-6v12l-11 6Z"/><g stroke="white" stroke-width="1.1" fill="none"><path d="m0 6 12 7 12-7M12 13v13M6.5 3.5l11 6.4v12M17.5 3.5l-11 6.4v12M0 12l12 7 12-7"/></g></svg>`}
const key='cubeflow-v1'
let mem={fav:[],ratings:{},days:{},diy:[],goal:10,scope:'PLL',speed:1}
try{Object.assign(mem,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(mem))}catch{toast('本机存储不可用，请导出备份')}}
function day(offset=0){let t=new Date();t.setDate(t.getDate()+offset);return [t.getFullYear(),t.getMonth()+1,t.getDate()].map(s=>String(s).padStart(2,'0')).join('-')}
function streak(){let i=mem.days[day()]?.complete?0:1,n=0;while(mem.days[day(-i++)]?.complete)n++;return n}
function record(){return mem.days[day()]??={list:[],goal:mem.goal}}
function hydrate(){
 lib.DIY=mem.diy.map(x=>({...x,g:'我的公式'}))
 all=Object.entries(lib).flatMap(([k,rs])=>rs.map((r,i)=>({...r,id:k+'_'+(r.uid||i),k,len:tokens(r.a).length})))
 byId=Object.fromEntries(all.map(r=>[r.id,r]))
}
let all,byId;hydrate()
let page='library',cat='PLL',q='',sub='',max=24,order='',level='',status='',tech='',kind='',listView=false,selected=byId.PLL_0,variant=0,mode='hand',loop=false,focus=mem.showFinger!==false,large=false,mobile=false,practice=null,lesson=0
let seq=[],frames=[],idx=0,playing=false,frac=0,yaw=.64,pitch=.55,ani=0,last=0,dir=1,single=false,toastId,questionTime=0
const nav={library:['Boxes','公式库'],daily:['CalendarCheck','每日练习'],timer:['Timer','计时器'],learn:['BookOpen','学习教程'],fav:['Star','我的收藏']}
const star=r=>btn('fav:'+r.id,'Star',mem.fav.includes(r.id)?'取消收藏':'收藏公式',mem.fav.includes(r.id)?'saved':'',19)
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastId);toastId=setTimeout(()=>$('#toast').classList.remove('show'),2100)}
function header(){
 $('header').innerHTML=`<button class="brand" data-act="nav:library">${logo}CubeFlow</button><nav>${Object.entries(nav).map(([k,[ic,n]])=>`<button data-act="nav:${k}" class="${active(k===page)}">${icon(ic,19)}${n}</button>`).join('')}</nav><div class="headright"><button class="smartlink" data-act="smart" aria-label="智能魔方">${icon("Bluetooth",18)}<span>智能魔方</span></button><button data-act="nav:daily" class="fire">${icon('Flame',20)}连续 ${streak()} 天</button>${btn('settings','Settings','偏好设置','',21)}</div>`
 smart.marker()
}
const progress=()=>Math.min(100,record().list.length/record().goal*100)
function side(){
 let i=0
 $('aside').innerHTML=`<div class="categories">${groups.map(([title,ks])=>`<h4>${title}</h4>${ks.map(k=>`<button class="category ${active(k===cat&&page!=='fav'&&!q)}" data-act="cat:${k}">${glyph(k,i++)}<strong>${k}</strong><small>${lib[k].length}</small></button>`).join('')}`).join('')}<h4>个人</h4><button data-act="cat:DIY" class="category ${active(cat==='DIY')}">${icon('Pencil')}自定义<small>${lib.DIY.length}</small></button></div><div class="sidefoot"><button class="goal" data-act="nav:daily"><span>${icon('Target',19)}每日目标<b>${record().list.length} / ${record().goal}</b></span><div class="meter"><div style="width:${progress()}%"></div></div></button></div>`
 if(page==='library'&&!q)$('.category.active')?.scrollIntoView({block:'nearest'})
}
function reset(){sub=q=order=level=status=tech=kind='';max=24}
let returnTo=null
const timer=createTimer({$,icon,escape,mem,save,find:id=>byId[id],library:()=>all,dialog,toast,
 back:restorePage,
 open:(id,j)=>{openCase(id);variant=j;player()}
})
const smart=createSmart({$,icon,escape,mem,save,dialog,onTurn:()=>{
 if($('dialog').open||document.hidden||!timer.idle()||document.activeElement?.matches('input,select,textarea'))return
 if(page==='daily'&&!practice){
  const row=nextCard()
  if(row&&!record().complete)start(row,false,true)
 }else if(page==='timer'||practice)launchSmart(!!practice)
 else if((page==='library'||page==='fav')&&selected)launchSmart(true)
}})
const bleEntry=(act,label='蓝牙跟练')=>'<button class="bleentry" data-act="'+act+'">'+icon('Bluetooth',19)+label+'</button>'
function launchSmart(learn){
 timer.abort();if(playing)jump(idx)
 const item=page==='timer'?timer.item():null
 const quiz=practice,at=Date.now()
 if(quiz)quiz.pausedAt=at
 smart.show(item?.row||selected||byId.PLL_0,item?.row?item.v:variant,learn||!!quiz||!!item?.row,{
  daily:!!quiz,clock:!!item,scramble:item?.scramble,advance:timer.advance,
  close:(result,rating)=>{
   if(item&&page==='timer')timer.refresh()
   if(!quiz||practice!==quiz)return
   if(!quiz.answer)questionTime+=Date.now()-at
   delete quiz.pausedAt
   if(!result)return
   quiz.ms=result.cs*10;quiz.bluetooth=true;quiz.answer=true
   if(rating)mark(rating)
   else {session();window.scrollTo(0,0)}
  }
 })
}
function timedPractice(){
 returnTo={page,practice,selected,variant,mobile,large,scroll:window.scrollY,at:Date.now()}
 stop();page='timer';large=mobile=false;practice=null;document.body.className=page;header()
 timer.select(selected.id,variant,true);window.scrollTo(0,0)
}
function restorePage(){
 if(!returnTo){navigate('library');return}
 const r=returnTo;returnTo=null;timer.reset()
 page=r.page;practice=r.practice;selected=r.selected;variant=r.variant;mobile=r.mobile;large=r.large
 if(practice&&!practice.answer)questionTime+=Date.now()-r.at
 render();window.scrollTo(0,r.scroll)
}
function navigate(p,k){
 timer.reset();returnTo=null
 stop();mobile=large=false;practice=null;page=p;reset()
 if(k){cat=k;selected=byId[k+'_0']||all.find(r=>r.k===k)}
 if(p==='fav')selected=byId[mem.fav[0]]
 if(p==='library'&&selected?.k!==cat)selected=all.find(r=>r.k===cat)
 variant=0; window.scrollTo(0,0);render()
}
function render(){
 header();document.body.className=page
 if(['library','fav'].includes(page)){
 $('main').innerHTML=`<aside></aside><div class="workspace"><section id="catalog"><div class="heading"><div id="title"></div><label class="search">${icon('Search')}<input aria-label="全库搜索" id="search" placeholder="搜索名称、公式…" value="${escape(q)}">${q?btn('clear','X','清空搜索'):'<kbd>/</kbd>'}</label></div><div id="filters"></div><div id="results"></div></section><section id="detail"></section></div>`
 side();catalog();$('#search').oninput=e=>{q=e.target.value.trim();sub='';max=24;catalog();side();$('.search').classList.toggle('typed',!!q);if(q&&!$('.search button'))$('.search').insertAdjacentHTML('beforeend',btn('clear','X','清空搜索'));if(!q){$('.search button')?.remove();if(!$('.search kbd'))$('.search').insertAdjacentHTML('beforeend','<kbd>/</kbd>')}}
 }else if(page==='daily')practice?session():daily()
 else if(page==='timer')timer.select()
 else learn()
}
const rating=r=>mem.ratings[r.id]?.value||'new'
function base(){
 let rows=page==='fav'?mem.fav.map(i=>byId[i]).filter(Boolean):q?all:all.filter(r=>r.k===cat)
 if(!q)return rows
 let s=q.toLowerCase().replace(/[’′]/g,"'").replace(/\s/g,'')
 return rows.filter(r=>(r.n+'|'+r.k+'|'+r.g+'|'+names[r.k]+'|'+[r.a,...r.alt||[]].join('|')).toLowerCase().replace(/\s/g,'').includes(s))
}
const subgroup=r=>q||page==='fav'?r.k:r.g
function filtered(rows){
 let result=rows.filter(r=>(!sub||subgroup(r)===sub)&&(!status||rating(r)===status)&&(!level||(level==='short'?r.len<=8:level==='mid'?r.len>8&&r.len<=14:r.len>14))&&(!tech||(tech==='ru'?/^[RU'2 ]+$/.test(r.a):tech==='norot'?!/[xyz]/.test(r.a):/[MES]/.test(r.a)))&&(!kind||(kind==='alt'?r.alt?.length:kind==='plain'?!r.gen:r.gen)))
 if(order)result.sort((a,b)=>order==='name'?a.n.localeCompare(b.n,'en',{numeric:true}):order==='asc'?a.len-b.len:b.len-a.len)
 return result
}
function options(items,v){return Object.entries(items).map(([k,n])=>`<option value="${escape(k)}" ${v===k?'selected':''}>${escape(n)}</option>`).join('')}
function catalog(){
 let baseRows=base(),rows=filtered(baseRows),fav=page==='fav'
 let tabs=[...new Set(baseRows.map(subgroup))]
 if(!q&&!fav&&cat==='PLL')tabs=['纯棱换','纯角换','邻角换','对角换']
 $('#title').innerHTML=`<h1>${q?'搜索结果':fav?'我的收藏':(cat==='DIY'?'自定义公式':cat+' <span>'+names[cat]+'</span>')}</h1><span class="count">${rows.length}</span>`
 $('#filters').innerHTML=`<div class="bar"><select aria-label="公式分类" class="catMobile">${options(Object.fromEntries(Object.keys(lib).map(k=>[k,k+' '+names[k]])),cat)}</select><div class="tabs">${tabs.length>1&&tabs.length<=8?['',...tabs].map(g=>`<button data-act="sub:${g}" class="${active(g===sub)}">${g||'全部'}</button>`).join(''):tabs.length>8?`<select id="subselect" aria-label="分组">${options({'':'全部分组',...Object.fromEntries(tabs.map(g=>[g,g]))},sub)}</select>`:'<b>全部</b>'}</div><div class="tools">${!q&&cat==='DIY'&&!fav?btn('custom','Plus','添加公式'):''}<button class="filter ${active(level||status||order||tech||kind)}" data-act="filter">${icon('SlidersHorizontal',16)}筛选</button>${btn('layout',listView?'LayoutGrid':'List',listView?'网格视图':'列表视图','',19)}</div></div>`
 $('.catMobile').onchange=e=>navigate('library',e.target.value)
 if($('#subselect'))$('#subselect').onchange=e=>{sub=e.target.value;max=24;catalog()}
 if(!rows.includes(selected)){selected=rows[0];variant=0}
 $('#results').innerHTML=rows.length?`<div class="cards ${listView?'rows':''}">${rows.slice(0,max).map(r=>`<article class="case ${active(r===selected)}" data-row="${r.id}"><button class="pick" data-act="pick:${r.id}"><div class="caseName">${escape(r.n)}</div>${['F2L','WV','VLS','VHLS','ZBLS','CLS','ELS','TTLL','DIY','L5E'].includes(r.k)?'<canvas class="dia smallcube"></canvas>':diagram(r.k,r.a)}<div class="summary"><span>${r.gen?'组合解':rating(r)==='good'?'已掌握':rating(r)==='again'?'待复习':escape(q||fav?r.k:r.g)}</span><span>${r.len} 步</span></div>${listView?'<code>'+r.a+'</code>':''}</button>${star(r)}</article>`).join('')}</div>${rows.length>max?`<button data-act="more" class="more">加载更多 · 还有 ${rows.length-max} 个 ${icon('ChevronDown')}</button>`:''}`:`<div class="empty">${icon(fav?'Star':'Search',36)}<h3>${fav&&!mem.fav.length?'还没有收藏公式':cat==='DIY'&&!q&&!lib.DIY.length?'添加你的第一条公式':'没有符合条件的公式'}</h3><button class="primary" data-act="${fav&&!mem.fav.length?'nav:library':cat==='DIY'&&!lib.DIY.length?'custom':'clear'}">${fav&&!mem.fav.length?'去公式库':cat==='DIY'&&!lib.DIY.length?'添加公式':'清空筛选'}</button></div>`
 $$('.smallcube').forEach(c=>paint(c,setup(byId[c.closest('article').dataset.row].a)))
 player()
}

let elapsed=0
function stop(){cancelAnimationFrame(ani);playing=false;frac=0;dir=1;single=false;last=elapsed=0}
let moves=[],usage=null,lastCue='',variants=null
function compare(){
 if(variants.table.length<2)return ''
 const {table,first}=variants
 return '<div class="compare"><h4>手法比较</h4><p>先试标星解法。按步数、转体、预计换握和相邻动作估算，未计入实物起手对位。点选切换解法，起手图可能随之改变。</p>'+table.map(m=>'<button data-act="variant:'+m.index+'" class="'+active(variant===m.index)+'"><b>'+(m.index?'备选 '+m.index:'主公式')+(m.index===first?' ★':'')+'</b><span>'+m.length+' 步</span><span>'+m.turns+' 转体</span><span>'+m.resets+' 换握</span></button>').join('')+'</div>'
}
function showList(){
 if(playing)jump(idx)
 dialog(escape(selected.n)+' · 逐步指法', '<p class="strategy">'+rhythm(seq)+'</p>'+compare()+'<div class="keyguide">绿色指左手，紫色指右手。点任一步即可定位，半圈转动可按提示反向完成。手法按减少换握和同指连拨推荐。</div><div class="moves">'+moves.map((m,i)=>'<button data-act="locate:'+i+'" class="'+active(idx===i)+'"><small>'+(i+1)+'</small><b>'+m.token+'</b><div><strong>'+m.layer+' · '+m.angle+' · '+m.style+'</strong><p>'+instructions(m)+'</p></div>'+icon('ChevronRight',16)+'</button>').join('')+'</div>')
 $('dialog').classList.add('coach')
 $('dialog').scrollTop=0
}
function showUse(){
 if(playing)jump(idx)
 dialog(escape(selected.n)+' · 公式用途','<div class="useintro">'+usage.title+'</div>'+detail(usage)+'<div class="example-note">本图按黄顶、绿前举例。换色时对照同色、相邻和相对关系。逆公式生成的示例会全部还原，实战只需达到本条的检查目标。</div>')
 $('dialog').classList.add('coach')
 $('dialog').scrollTop=0
}
function player(){
 stop()
 let r=selected,el=$('#detail');if(!el)return;el.scrollTop=0
 el.className=(large?'large ':'')+(mobile?'opened':'')
 document.body.classList.toggle('locked',large||mobile&&innerWidth<=1000)
 if(!r){el.innerHTML='<div class="empty">'+icon('Box',40)+'<p>选择一个公式查看演示</p></div>';return}
 let a=[r.a,...r.alt||[]][variant]||r.a
 seq=tokens(a);moves=plan(seq);variants=compareVariants([r.a,...r.alt||[]]);lastCue="";idx=0;yaw=.64;pitch=.55;frames=[setup(a)]
 usage=purpose(r,frames[0]);for(let t of seq)frames.push(move(frames[frames.length-1],t))
 el.innerHTML=`<div class="player"><div class="detailhead"><h2>${escape(r.n)}</h2><b class="badge">${r.k}</b><div class="flex"></div>${r.k==='DIY'?btn('remove','Trash2','删除此公式'):''}${star(r)}${btn('expand',large?'Minimize2':'Maximize2',large?'缩小':'放大演示','expand') }${btn('hide','X','关闭演示','hide')}</div>${practice?'':bleEntry('smart:learn')}<button class="usebrief" data-act="usage"><span>用途</span><b>${usage.title}</b>${icon("ChevronRight",15)}</button><div class="playerBody"><div class="visual"><div class="stage"><canvas id="cube" aria-label="可拖动的三维魔方"></canvas>${btn('resetcam','RotateCcw','恢复视角','cam',17)}<button class="showhand" data-act="highlight">${icon("Hand",15)}指法演示</button><button class="locatecam" data-act="contact" title="转到当前手指接触面">看落点</button><span class="drag">${icon('Rotate3d',15)} 拖动旋转</span><span class="step"></span></div>
 <div class="transport"><input type="range" id="range" min="0" step="1" max="${seq.length}" value="0" aria-label="演示进度"><div class="buttons">${btn('loop','Repeat','循环播放',active(loop))}<div>${btn('prev','SkipBack','上一步','prev',19)}${btn('play','Play','播放','play',22)}${btn('next','SkipForward','下一步','next',19)}</div><button class="rate" data-act="speed" title="调整播放速度">${mem.speed}×</button></div></div></div>
 <div class="explain"><div class="algtitle"><h3>公式</h3>${r.gen?'<small>组合解</small>':''}${r.alt?.length?`<select aria-label="切换公式" id="variants">${options(Object.fromEntries([r.a,...r.alt].map((_,i)=>[i,(i?'备选 '+i:'主公式')+(i===variants.first?' · 推荐':'')])),String(variant))}</select>`:''}<div class="flex"></div>${btn('copy','Copy','复制公式','',17)}</div>
 <div id="sequence">${seq.map((t,i)=>`<button data-act="jump:${i}">${t}</button>`).join('')}</div>
 <div class="mode"><button class="${active(mode==='hand')}" data-act="mode:hand">${icon('Hand',16)}实时指法</button><button class="${active(mode==='see')}" data-act="mode:see">${icon('Eye',17)}公式用途</button><button data-act="chart">${icon('List',16)}逐步表</button></div><div id="instruction"></div>
 ${practice?'':`<div class="drillbuttons"><button data-act="train" class="primary wide">${icon('Target',18)}练习此公式</button><button data-act="drill" class="totimer">${icon("Timer",18)}公式计时</button></div>`}</div></div></div>`
 $('#range').oninput=e=>jump(+e.target.value)
 if($('#variants'))$('#variants').onchange=e=>{variant=+e.target.value;player()}
 drag($('#cube'));update()
}
function drag(c){
 let p
 c.onpointerdown=e=>{p=[e.clientX,e.clientY,yaw,pitch];c.setPointerCapture(e.pointerId)}
 c.onpointermove=e=>{if(!p)return;yaw=p[2]-(e.clientX-p[0])*.012;pitch=Math.min(1.56,Math.max(-1.56,p[3]+(e.clientY-p[1])*.012));draw()}
 c.onlostpointercapture=()=>p=null
}
function draw(){
 if(!$('#cube'))return
 const index=dir<0?idx-1:idx
 paint($('#cube'),frames[index],yaw,pitch,seq[index],dir<0?1-frac:frac,focus&&index<seq.length&&dir>0,moves[index])
 const m=moves[index],f=dir<0?1-frac:frac
 let part=m?phase(m,f).part:0,id=[index,part,mode,focus,dir].join('-')
 if(lastCue===id)return
 lastCue=id
 const beat=m?m.beats[part]:null
 $('.locatecam').hidden=!focus||!beat||dir<0
 if(dir<0){$('.drag').textContent='回退一步';$('#instruction').innerHTML='<p class="done">正在回到上一步的起手位置。</p>';return}
 $('.drag').innerHTML=focus&&beat?'<span class="who '+(beat.h==='左'?'left':'')+'">'+beat.name+' · '+m.layer+'</span>':icon('Rotate3d',15)+' 拖动旋转'
 if(mode==='hand'){
 $('#instruction').innerHTML=m?cue(m,part):'<p class="done">演示完成 · '+usage.after+'</p>'
 }else if(!$('#instruction .purpose')){
 $('#instruction').innerHTML=detail(usage)+'<button data-act="usage" class="zoomuse">展开阅读 '+icon('Maximize2',14)+'</button>'
 }
}
function update(){
 if(!$('#cube'))return
 let i=dir<0?idx-1:idx,t=seq[i]
 $('#range').value=idx;$('#range').style.setProperty('--p',idx/seq.length*100+'%')
 $('.showhand').classList.toggle('active',focus);$('.showhand').setAttribute('aria-pressed',focus);$('.step').textContent=idx+' / '+seq.length
 $$('#sequence button').forEach((el,j)=>{el.className=j===i?'active':j<i?'past':''})
 $('.play').innerHTML=icon(playing&&!single?'Pause':'Play',22);$('.play').title=playing&&!single?'暂停':'播放';$('.play').setAttribute('aria-label',$('.play').title)
 $('.prev').disabled=idx===0;$('.next').disabled=idx===seq.length
 draw()
}
function jump(i){stop();idx=Math.max(0,Math.min(i,seq.length));update()}
function animate(time){
 if(!playing||!$('#cube'))return
 const item=moves[dir<0?idx-1:idx]
 const duration=(single?370:760)*(item.beats.length===2?1.6:item.token.endsWith('2')?1.3:1)/mem.speed
 if(!last)last=time
 if(time<last){ani=requestAnimationFrame(animate);return}
 elapsed+=(time-last)/duration;last=time
 let p=elapsed
 frac=timing(item,p)
 draw()
 if(p>=1){
 idx+=dir;frac=0;elapsed=0;last=time
 if(single||idx===seq.length){
 if(loop&&!single){idx=0;last=time+250}
 else stop()
 }
 update()
 }
 if(playing)ani=requestAnimationFrame(animate)
}
function play(step=0){
 if(!step&&playing&&!single){cancelAnimationFrame(ani);playing=false;last=0;update();return}
 if(!step&&!playing&&elapsed){playing=true;last=0;update();ani=requestAnimationFrame(animate);return}
 if(playing&&single)idx=Math.max(0,Math.min(seq.length,idx+dir))
 stop()
 if(!step&&idx===seq.length)idx=0
 if(step<0&&idx===0||step>0&&idx>=seq.length){update();return}
 single=!!step;dir=step||1;playing=true;update();ani=requestAnimationFrame(animate)
}
function dialog(title,html,footer=''){
 const el=$('dialog');el.classList.remove('coach')
 el.innerHTML=`<div class="dialoghead"><h2>${title}</h2>${btn('close','X','关闭')}</div><div class="dialogbody">${html}</div>${footer?'<div class="dialogfoot">'+footer+'</div>':''}`
 if(!el.open)el.showModal()
}
const field=(name,id,items,v)=>`<label class="field">${name}<select id="${id}">${options(items,v)}</select></label>`
const apply=(action='apply',text='确定')=>`<button class="primary" data-act="${action}">${text}</button>`
function filters(){
 dialog('筛选与排序',field('主公式步数','len',{'':'不限',short:'短式 · 8 步以内',mid:'中等 · 9 至 14 步',long:'长式 · 15 步以上'},level)+field('转动手法','tech',{'':'不限',ru:'仅 R / U',norot:'无整体转体',slice:'包含 M / E / S 中层'},tech)+field('掌握情况','state',{'':'全部',new:'未练习',again:'待复习',ok:'还需巩固',good:'已掌握'},status)+field('解法','kind',{'':'全部',plain:'排除程序组合解',gen:'仅程序组合解',alt:'有备选公式'},kind)+field('显示顺序','sort',{'':'默认顺序',name:'按名称',asc:'步数从少到多',desc:'步数从多到少'},order)+'<small>按主公式的记号计步，180° 和转体各算一步。</small>','<button data-act="unfilter">重置</button><button data-act="batch">练习筛选结果</button>'+apply('apply','应用筛选'))
}
function projectInfo(){
 return `<div class="project-info"><div><span>CubeFlow ${version}</span><span>作者 · ${author}</span></div>
 <div><a id="github-link" href="${homepage}" target="_blank" rel="noopener noreferrer">${homepage.replace('https://','')}${icon('ArrowRight',14)}</a>
 ${btn('copy-project','Copy','复制 GitHub 地址','',15)}</div></div>`
}
async function copyProject(){
 try{
  if(window.CubeFlowHost?.copyFormula)window.CubeFlowHost.copyFormula(homepage)
  else await navigator.clipboard.writeText(homepage)
  const b=$('[data-act="copy-project"]')
  if(b){
   b.innerHTML=icon('Check',16)
   b.setAttribute('aria-label','已复制 GitHub 地址')
   setTimeout(()=>{b.innerHTML=icon('Copy',15);b.setAttribute('aria-label','复制 GitHub 地址')},1600)
  }
 }catch{
  const selection=window.getSelection()
  selection.selectAllChildren($('#github-link'))
  toast('已选中地址，请手动复制')
 }
}
function settings(){
 dialog('偏好设置',field('默认演示速度','prefSpeed',Object.fromEntries(speeds.map(s=>[s,s+'×'])),String(mem.speed))+field('每日练习目标','prefGoal',Object.fromEntries([5,10,15,20,30,50].map(s=>[s,s+' 题'])),String(mem.goal))+field('每日抽题范围','prefScope',scopeOptions(),mem.scope)+`<h3>本机数据</h3><p>收藏、练习和两类计时成绩均保存在本机。迁移设备或更换打开方式前请先备份。</p><div class="pair"><button data-act="export">${icon('Download',16)}导出备份</button><button data-act="import">${icon('Upload',16)}导入备份</button><input hidden type="file" id="read" accept=".json"></div><details><summary>快捷键与数据来源</summary><p>空格播放或暂停，← → 单步，/ 搜索，Esc 关闭浮层。点击魔方左上角的指法演示可显示拨动轨迹。点击用途查看识别细节，逐步表可以跳到单个动作。主公式和备选公式按各自起手角度演示。不同体系之间有重叠。识别图使用从还原态逆推的一个实例。</p><pre>${escape(notices)}</pre></details>${projectInfo()}`,'<button data-act="custom">添加自定义公式</button>'+apply('prefs','保存设置'))
 if(window.CubeFlowHost?.openProject) $('#github-link').onclick=e=>{e.preventDefault();window.CubeFlowHost.openProject()}
 $('#read').onchange=async e=>{try{
 let obj=JSON.parse(await e.target.files[0].text());if(!validLogs(obj.times)||obj.batch&&!Array.isArray(obj.batch))throw Error()
 if(obj.lastDrill&&(!/^[A-Za-z0-9]+_\d+$/.test(obj.lastDrill.id)||!Number.isInteger(obj.lastDrill.v)))throw Error()
 if(!Array.isArray(obj.fav)||!obj.fav.every(id=>/^[A-Za-z0-9]+_\d+$/.test(id))||!Array.isArray(obj.diy)||!obj.diy.every(r=>typeof r.n==='string'&&r.n.length<=32&&/^\d+$/.test(r.uid)&&clean(r.a)===r.a&&r.a.length<310&&r.a)||!speeds.includes(obj.speed)||!(obj.scope==='batch'&&obj.batch?.length||Object.keys(scopeOptions()).includes(obj.scope))||![5,10,15,20,30,50].includes(obj.goal)||!obj.ratings||!obj.days||!Object.values(obj.days).every(v=>Array.isArray(v.list)&&Number.isInteger(v.goal)&&v.list.every(r=>typeof r.id==='string'&&/^[A-Za-z0-9]+_\d+$/.test(r.id)&&Number.isFinite(r.ms)&&['good','ok','again'].includes(r.value))))throw Error()
 if(confirm('将用备份覆盖当前学习记录，继续导入？')){mem=obj;save();if(window.CubeFlowHost?.reloadApp)window.CubeFlowHost.reloadApp();else location.reload()}
 }catch{toast('无法导入，请选择 CubeFlow 导出的有效备份')}}
}
const speeds=[0.25,0.5,0.75,1,1.25,1.5,2]
function custom(){dialog('添加自定义公式',`<label>名称<input id="newname" maxlength="32" placeholder="例如 右手四步"></label><label>转动记号<textarea rows="4" maxlength="260" id="newalg" placeholder="R U R' U'"></textarea></label><p>支持六面、双层小写、M E S、x y z、逆转和 180°。括号可用来分段，重复动作请展开填写。</p><p id="error"></p>`,apply('add','保存并演示'))}

function scopeOptions(){return {...(mem.batch?.length?{batch:'上次筛选结果'}:{}),CFOP:'CFOP 混合',fav:'我的收藏',review:'待复习',...Object.fromEntries(Object.keys(lib).map(k=>[k,k+' · '+names[k]]))}}
function pool(){if(mem.scope==='batch')return (mem.batch||[]).map(id=>byId[id]).filter(Boolean);return all.filter(r=>mem.scope==='CFOP'?['F2L','OLL','PLL'].includes(r.k):mem.scope==='fav'?mem.fav.includes(r.id):mem.scope==='review'?rating(r)==='again':r.k===mem.scope)}
function nextCard(){
 let items=pool(),past=record().list.map(t=>t.id)
 if(!items.length)return null
 let used=new Map()
 past.forEach((id,i)=>used.set(id,i))
 let score=r=>(used.has(r.id)?100+used.get(r.id):0)+({again:0,new:1,ok:2,good:3}[rating(r)]||0)*.5+Math.random()*.45
 return items.map(r=>[r,score(r)]).sort((a,b)=>a[1]-b[1])[0][0]
}
function daily(){
 const rec=record(),stats=Object.values(mem.ratings),total=Object.values(mem.days).reduce((sum,d)=>sum+d.list.length,0)
 $('main').innerHTML=`<div class="page"><div class="pageTitle"><h1>每日练习</h1><span>${day()}</span></div><div class="dailygrid"><section class="panel plan"><div class="planhead"><div><h2>${rec.complete?'今日目标已完成':'今日目标'}</h2><p>看图回忆，跟练核对，记录掌握情况。</p></div><div class="ring" style="--value:${progress()}%"><b>${rec.list.length}<small> / ${rec.goal}</small></b></div></div>${field('抽题范围','scope',scopeOptions(),mem.scope)}${field('目标题数','goal',Object.fromEntries([5,10,15,20,30,50].map(i=>[i,i+' 题'])),String(mem.goal))}<p id="pool"></p><div class="blepair">${bleEntry("smart:daily","蓝牙跟练")}<button class="wide primary" data-act="begin">${icon('Play')}${rec.complete?'加练一题':rec.list.length?'继续练习':'开始练习'}</button></div></section><section class="panel"><h2>学习记录</h2><div class="stats">${[[streak(),'连续达标'],[total,'累计练习'],[stats.filter(r=>r.value==='good').length,'已掌握'],[stats.filter(r=>r.value==='again').length,'待复习']].map(([n,t])=>`<div><b>${n}</b>${t}</div>`).join('')}</div><h3>最近七天</h3><div class="week">${Array.from({length:7},(_,i)=>{let s=day(i-6),d=mem.days[s];return `<div class="${active(d?.complete)}"><b>${d?.list.length||0}</b>${s.slice(5).replace('-','/')}</div>`}).join('')}</div></section></div><section class="panel history"><h2>今日练习记录</h2>${rec.list.length?rec.list.slice().reverse().map(t=>`<button data-act="open:${t.id}"><strong>${escape(byId[t.id]?.n||'已删除')}</strong><span>${t.bluetooth?'蓝牙 ':''}${(t.ms/1000).toFixed(t.bluetooth?2:1)} 秒</span><span>${({'again':'待复习',ok:'还需巩固',good:'已掌握'})[t.value]||''}</span>${icon('ChevronRight')}</button>`).join(''):'<p>完成第一题后，这里会显示回忆用时和自评结果。</p>'}</section></div>`
 function showPool(){$('#pool').textContent=pool().length?'可抽取 '+pool().length+' 个公式，优先练习待复习项。':'此范围暂无公式，请更换抽题范围。';$('[data-act="smart:daily"]').disabled=$('[data-act="begin"]').disabled=!pool().length}
 showPool()
 $('#scope').onchange=e=>{mem.scope=e.target.value;save();showPool()}
 $('#goal').onchange=e=>{changeGoal(+e.target.value);save();header();daily()}
}
function changeGoal(n){mem.goal=n;record().goal=n;record().complete=record().list.length>=n}
function start(r,one=false,auto=false){
 const startingVariant=one?variant:0
 if(!r){navigate('daily');toast('此范围的练习已完成');return}
 stop();mobile=large=false;page='daily';selected=r;variant=startingVariant;practice={one,answer:false,ms:0,auto};questionTime=Date.now();render();if(auto)launchSmart(true)
}
function session(){
 let r=selected,practiceAlg=[r.a,...r.alt||[]][practice.startVariant??=variant]
 $('main').innerHTML=`<div class="page quiz"><div class="pageTitle"><button data-act="quit">${icon('ChevronLeft')}结束练习</button><b>今日已练 ${record().list.length} / ${record().goal}</b></div><div class="quizbody ${practice.answer?'revealed':''}"><div class="panel question"><span class="badge">${r.k} · ${names[r.k]}</span><h2>${practice.answer?escape(r.n):'看图回忆公式'}</h2><div class="challenge"><canvas id="quizcube"></canvas>${diagram(r.k,practiceAlg)}</div><details><summary>实物跟练 · 查看打乱步骤</summary><p>从还原状态以黄顶绿前开始，按以下顺序打乱。若中心位置变化，按图示的相对颜色关系持方。</p><code>${invert(practiceAlg)}</code></details><div class="blepair">${bleEntry("smart:quiz")}<button data-act="drill" class="totimer timedquiz">${icon("Timer",18)}公式计时</button></div>${practice.answer?`<p>${practice.bluetooth?'蓝牙跟练':'回忆用时'} ${(practice.ms/1000).toFixed(practice.bluetooth?2:1)} 秒，核对后选择掌握程度。</p><div class="ratings"><button data-act="rate:again">待复习</button><button data-act="rate:ok">还需巩固</button><button data-act="rate:good">已掌握</button></div>`:`<p>${icon('Timer',17)}<span id="timer">0.0 秒</span></p><button class="primary wide" data-act="answer">${icon('Eye')}查看答案</button>`}</div>${practice.answer?'<section id="detail"></section>':''}</div></div>`
 let c=$('#quizcube'),x=setup(practiceAlg),origin,az=.64,el=.55
 paint(c,x);c.onpointerdown=e=>{origin=[e.clientX,e.clientY,az,el];c.setPointerCapture(e.pointerId)}
 c.onpointermove=e=>{if(origin){az=origin[2]-(e.clientX-origin[0])*.012;el=Math.min(1.56,Math.max(-1.56,origin[3]+(e.clientY-origin[1])*.012));paint(c,x,az,el)}}
 c.onlostpointercapture=()=>origin=null
 if(practice.answer)player()
}
setInterval(()=>{if($('#timer'))$('#timer').textContent=(((practice?.pausedAt||Date.now())-questionTime)/1000).toFixed(1)+' 秒'},100)
function mark(value){
 const rec=record(),prior=rec.complete,id=selected.id
 rec.list.push({id,ms:practice.ms,value,...(practice.bluetooth?{bluetooth:true}:{})})
 mem.ratings[id]={value,date:day()}
 rec.complete=rec.list.length>=rec.goal;save()
 if(practice.one){let id=selected.id;openCase(id);toast('已计入今日练习');return}
 if(rec.complete){navigate('daily');toast(prior?'加练已记录':'今日目标已完成！');return}
 start(nextCard(),false,practice.auto)
}
function learn(){
 let [group,title,p1,p2,k,i]=lessons[lesson]
 $('main').innerHTML=`<div class="page"><div class="pageTitle"><h1>学习教程</h1><button data-act="notation">${icon('BookMarked')}转动记号表</button></div><div class="learnbody"><div class="panel directory">${lessons.map(([g,n],i)=>`<button class="${active(i===lesson)}" data-act="lesson:${i}"><span>0${i+1}</span>${n}</button>`).join('')}</div><article class="panel lesson"><b class="badge">${group} · 第 ${lesson+1} 课</b><h2>${title}</h2><p>${p1}</p><p>${p2}</p><button class="example" data-act="open:${k}_${i}">${diagram(k,lib[k][i].a)}<div><b>跟练 · ${lib[k][i].n}</b><code>${lib[k][i].a}</code></div>${icon('ArrowRight')}</button><div class="buttons"><button data-act="lesson:${lesson-1}" ${lesson?'':'disabled'}>上一课</button><button data-act="lesson:${lesson+1}" ${lesson===lessons.length-1?'disabled':''}>下一课 ${icon('ChevronRight')}</button></div></article></div></div>`
}
function openCase(id){
 let r=byId[id];if(!r)return
 selected=r;navigate('library',r.k)
 if(lib[r.k].length>24){sub=r.g;let line=filtered(base()).indexOf(r);max=Math.max(24,line+1);catalog()}
 mobile=innerWidth<=1000;player();$('[data-row="'+id+'"]')?.scrollIntoView({block:'nearest'})
}
function action(act){
 let [a,v]=act.split(':'),close=()=>$('dialog').close()
 switch(a){
 case 'nav':navigate(v);break
 case 'cat':navigate('library',v);break
 case 'sub':sub=v;max=24;catalog();break
 case 'clear':reset();render();break
 case 'filter':filters();break
 case 'batch':case 'apply':level=$('#len').value;tech=$('#tech').value;status=$('#state').value;kind=$('#kind').value;order=$('#sort').value;max=24;close();if(a==='batch'){
 let ids=filtered(base()).map(r=>r.id)
 if(ids.length){mem.batch=ids;mem.scope='batch';save();navigate('daily');toast('已选取 '+ids.length+' 个公式');break}
 toast('没有符合条件的公式')
 }catalog();break
 case 'unfilter':level=status=tech=order=kind='';close();catalog();break
 case 'layout':listView=!listView;catalog();break
 case 'more':max+=36;catalog();break
 case 'pick':selected=byId[v];variant=0;mobile=innerWidth<=1000;$$('.case').forEach(e=>e.classList.toggle('active',e.dataset.row===v));player();break
 case 'fav':{
 const on=mem.fav.includes(v);mem.fav=on?mem.fav.filter(id=>id!==v):[v,...mem.fav];save()
 if(page==='fav'){if(v===selected?.id&&on)mobile=large=false;catalog()}
 else $$('[data-act="fav:'+v+'"]').forEach(el=>el.outerHTML=star(byId[v]))
 toast(on?'已取消收藏':'已加入我的收藏');break}
 case 'play':if(focus&&mode==='see')action('mode:hand');play();break
 case 'prev':if(focus&&mode==='see')action('mode:hand');play(-1);break
 case 'next':if(focus&&mode==='see')action('mode:hand');play(1);break
 case 'jump':if(mode==='see')action('mode:hand');jump(+v);break
 case 'loop':loop=!loop;$('[data-act="loop"]').classList.toggle('active',loop);break
 case 'speed':mem.speed=speeds[(speeds.indexOf(mem.speed)+1)%speeds.length];$('.rate').textContent=mem.speed+'×';save();break
 case 'variant':close();variant=+v;mode='hand';player();break
 case 'contact':{
 if(playing)jump(idx)
 let m=moves[idx];if(!m)break
 const [x,y,z]=m.beats[0].ref
 yaw=z< -1.4?2.86:(Math.abs(x)>1.4?Math.sign(x)*1.18:.34)
 pitch=Math.abs(y)>1.4?Math.sign(y)*1.18:.21
 draw();break
 }
 case 'resetcam':yaw=.64;pitch=.55;draw();break
 case 'expand':large=!large;$('#detail').classList.toggle('large',large);document.body.classList.toggle('locked',large);draw();break
 case 'hide':large=mobile=false;stop();$('#detail').className='';document.body.classList.remove('locked');update();break
 case 'mode':if(v==='see'&&playing)jump(idx);mode=v;$$('.mode button').forEach(el=>el.classList.toggle('active',el.dataset.act===act));update();break
 case 'usage':showUse();break
 case 'chart':showList();break
 case 'locate':close();mode='hand';focus=true;$$('.mode button').forEach(el=>el.classList.toggle('active',el.dataset.act==='mode:hand'));jump(+v);$('.stage').scrollIntoView({block:'nearest'});break
 case 'highlight':focus=!focus;mem.showFinger=focus;save();if(focus){mode='hand';if(idx===seq.length)jump(0);$$('.mode button').forEach(el=>el.classList.toggle('active',el.dataset.act==='mode:hand'))}update();break
 case 'copy':if(window.CubeFlowHost?.copyFormula){window.CubeFlowHost.copyFormula(seq.join(' '));toast('已复制公式');break}navigator.clipboard.writeText(seq.join(' ')).then(()=>toast('已复制公式')).catch(()=>dialog('复制公式','<textarea>'+seq.join(' ')+'</textarea>'));break
 case 'settings':settings();break
 case 'copy-project':copyProject();break
 case 'prefs':changeGoal(+$('#prefGoal').value);mem.speed=+$('#prefSpeed').value;mem.scope=$('#prefScope').value;save();close();header();if($('aside'))side();if($('.rate'))$('.rate').textContent=mem.speed+'×';if(page==='daily'&&!practice)daily();toast('设置已保存');break
 case 'close':close();break
 case 'export':{if(window.CubeFlowHost?.exportData){window.CubeFlowHost.exportData(JSON.stringify(mem));break}let el=document.createElement('a');el.href=URL.createObjectURL(new Blob([JSON.stringify(mem)],{type:'application/json'}));el.download='CubeFlow-'+day()+'.json';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),2000);break}
 case 'import':$('#read').click();break
 case 'custom':custom();break
 case 'add':{
 let n=$('#newname').value.trim(),a=clean($('#newalg').value),uid=String(Date.now())
 if(!n||!a||a.length>=310){$('#error').textContent='请输入名称和有效记号，展开后限 309 字符。';return}
 mem.diy.push({n,a,uid});save();hydrate();close();openCase('DIY_'+uid);break}
 case 'remove':if(confirm('从自定义公式和收藏中删除这条公式？')){mem.diy=mem.diy.filter(r=>r.uid!==selected.uid);mem.fav=mem.fav.filter(id=>id!==selected.id);save();hydrate();navigate('library','DIY')}break
 case 'smart':{
  if(v==='daily')start(nextCard(),false,true)
  else launchSmart(v==='learn'||((page==='library'||page==='fav')&&!!selected))
  break
 }
 case 'drill':timedPractice();break
 case 'train':start(selected,true);break
 case 'begin':start(nextCard());break
 case 'answer':practice.answer=true;practice.ms=Date.now()-questionTime;session();break
 case 'rate':mark(v);break
 case 'quit':practice.one?openCase(selected.id):navigate('daily');break
 case 'open':openCase(v);break
 case 'lesson':lesson=+v;learn();break
 case 'notation':dialog('转动记号表','<p>面对正在转的面看，字母表示顺时针 90°，加 ′ 表示逆时针 90°，加 2 表示转 180°。小写字母或 w 表示外层和相邻内层一起转。</p>'+Array.from('RLUDFBMESxyz').map(t=>'<p><b>'+t+'</b>　'+hand(t)[0]+' · '+hand(t)[1]+'</p>').join(''));break
 }
}
window.cubeBack=()=>{
 if($('dialog').open){$('dialog').close();return true}
 if(timer.abort())return true
 if(large||mobile){action('hide');return true}
 if(page==='timer'&&returnTo){restorePage();return true}
 if(practice){action('quit');return true}
 if(page!=='library'){navigate('library');return true}
 if(q||sub){action('clear');return true}
 return false
}
window.cubeBackground=()=>{smart.background();timer.abort();if(playing)jump(idx)}
document.addEventListener('click',e=>{let el=e.target.closest('[data-act]');if(el)action(el.dataset.act)})
document.addEventListener('keydown',e=>{
 if($('dialog').open||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.key==='Escape'&&(large||mobile)){action('hide');return}
 if(e.target.matches('input,select,textarea')){if(e.key==='Escape')e.target.blur();return}
 if(e.key==='/'&&$('#search')){e.preventDefault();$('#search').focus();return}
 if(e.code==='Space'&&$('#timer')){e.preventDefault();action('answer');return}
 if(!$('#cube')||!$('#cube').offsetWidth||e.code==='Space'&&e.target.matches('button:focus-visible:not(.play)'))return
 if(['ArrowLeft','ArrowRight','Space'].includes(e.code)){e.preventDefault();action(({ArrowLeft:'prev',ArrowRight:'next',Space:'play'})[e.code])}
})
window.addEventListener('resize',()=>{draw();$$('.smallcube').forEach(c=>paint(c,setup(byId[c.closest('article').dataset.row].a)));if($('#quizcube'))paint($('#quizcube'),setup([selected.a,...selected.alt||[]][practice.startVariant]))})
render()




