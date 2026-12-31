import {solved,move,invert,setup,tokens,run} from './cube.mjs'
import {paint} from './draw.mjs'
import {stats,format,scramble} from './timing.mjs'
import {createPlanner,continuation} from './route.mjs'
import {physical,Follow,fromFacelets,grip} from './smart-core.mjs'
import {connect,nativeBle} from './ble.mjs'
import {hand} from './guide.mjs'
const same=(a,b)=>a.join('')===b.join('')
export function createSmart({$,icon,escape,mem,save,dialog,onTurn}){
 const planner=createPlanner(),inspectionMs=15000
 let deadline=0,sequence='',freeSequence='',pending=[],restore=[]
 const automatic=()=>mem.autoGuide!==false
 let context={},result=null,needsReset=false
 let controller,cube,demo=false,battery='',status='',devices=[],live=false
 let raw=solved,orientation=grip(),history=[],count=0,trace=null,cal=null
 let record,variant,alg,groups,target,mode,stage='',follow,start=null,last=null,notice='',timer,frame=0,yaw=.64,pitch=.55
 const panel=()=>$('dialog').open&&$('#bleCanvas')
 const state=()=>orientation.state(raw)
 const ready=()=>demo||(live&&!needsReset)
 const solvedNow=()=>same(state(),solved)
 const key=()=>mode==='formula'?record.id:'cube'
 const preview=()=>!stage&&!cal&&!result&&ready()&&automatic()&&sequence&&solvedNow()&&!same(state(),target)&&!restore.length
 const nextArrow=()=>stage==='mix'?follow.next:preview()?tokens(sequence)[0]:''
 function setTarget(){
  sequence=mode==='formula'?invert(groups.flat().join(' ')):context.scramble||freeSequence
  target=mode==='formula'?setup(alg):run(sequence)
 }
 const button=(id,text,cls='')=>`<button data-ble="${id}" class="${cls}">${text}</button>`
 function draw(before,turn){
  if(!panel())return
  cancelAnimationFrame(frame)
  const t0=performance.now()
  function tick(t){
   if(!panel())return
   const f=turn?Math.min(1,(t-t0)/80):1
   if(f<1){paint($('#bleCanvas'),before,yaw,pitch,turn,1-(1-f)**2);frame=requestAnimationFrame(tick)}
   else{
    const arrow=nextArrow()
    paint($('#bleCanvas'),state(),yaw,pitch,arrow||'',0,!!arrow,{layerArrow:true,error:!!follow?.wrong.length})
   }
  }
  tick(t0)
 }
 function marker(){
  document.documentElement.classList.toggle('cubeonline',live)
  const el=$('.smartlink')
  if(el){el.classList.toggle('paired',live);el.title=live?'已连接 · '+cube.device.name:'连接智能魔方'}
 }
 function network(){
  marker()
  if(!panel())return
  const busy=!!controller&&!cube
  $('#bleConnection').innerHTML=`<div class="bleline"><div class="bledot ${live?'lit':''}"></div><div class="bledevice"><b>${live?escape(cube.device.name||'智能魔方'):demo?'模拟练习 · 不记成绩':busy?'连接智能魔方':'未连接魔方'}</b><small>${live?escape(cube.protocol.toUpperCase())+battery:escape(status||(demo?'点击下方按键模拟实物转动':'先转动魔方唤醒，断开其他魔方应用'))}</small></div>${button(busy||cube||demo?'end':'search',busy?'取消':cube?'断开':demo?'退出模拟':'搜索魔方',busy||cube||demo?'light':'purple')}</div>
   <div class="devices">${devices.map(([n,m],i)=>button('pick'+i,escape(n)+'<small> · '+escape(m)+'</small>　连接')).join('')}</div>`
  $('#bleTools').innerHTML=live?(cube.turnsOnly?button('baseline',needsReset?'实物已还原，开始同步':'重新设为还原态',needsReset?'purple':'light'):button('refresh','重新读取'))+(needsReset?'':button('cal','校准朝向')):demo?button('reset','模拟还原'):busy?'':button('demo','试用模拟转动')
  $('#bleKeys').innerHTML=demo?'URFDLB'.split('').flatMap(f=>[f,f+"'"]).map(t=>button('turn'+t,t)).join(''):''
  $('#bleKeys').hidden=!demo
  $('#bleHint').textContent=needsReset?'请先还原实物':live?'黄顶绿前 · 固定握姿':demo?'模拟 · 黄顶绿前':'预览 · 黄顶绿前'
  $('#bleAuto').checked=automatic()
 }
 function cancel(msg=''){
  if(start!==null&&!msg)last=null
  clearInterval(timer);planner.cancel();deadline=0;pending=[];start=null;follow=null;stage='';notice=msg;cal=null
  window.CubeFlowHost?.keepAwake?.(false)
 }
 function reset(){
  cancel();last=null;count=0;history=[];raw=solved;trace=null;orientation=grip();battery='';yaw=.64;pitch=.55;restore=[]
 }
 function clear(msg=''){
  const old=cube,ctl=controller
  controller=cube=null;live=demo=needsReset=false;devices=[];status=msg;reset()
  ctl?.abort();old?.commands.disconnect().catch(()=>{})
  network();draw();update()
 }
 function time(){
  if(!panel())return
  const now=performance.now()
  if(stage==='inspect'){
   const remaining=deadline-now
   if(remaining<=0){beginSolve(deadline);update();draw();return}
   $('#bleTime').textContent=format(Math.ceil(remaining/10))
   $('#bleTime').classList.toggle('urgent',remaining<=3000)
   $('#bleBar').style.width=remaining/inspectionMs*100+'%'
   return
  }
  $('#bleTime').classList.remove('urgent')
  $('#bleTime').textContent=format(start!==null?Math.max(0,Math.floor((now-start)/10)):last??0)
 }
 function update(){
  if(!panel())return
  time()
  $('#bleHistory').textContent=history.slice(-14).join(' ')||'转动记录'
  $('#bleCount').textContent=count+' 转'
  $('#bleLast').textContent=history[history.length-1]||'—'
  const scoped=context.clock||context.daily
  $('#bleMode').hidden=scoped
  $('#bleMode').innerHTML=scoped?'':button('free','自由还原',mode==='free'?'on':'')+button('formula','公式跟练',mode==='formula'?'on':'')
  const formula=mode==='formula',wrong=!!follow?.wrong.length
  const turn=follow?.next.split(' ')[0]||nextArrow()
  const match=ready()&&same(state(),target)
  const title=formula?escape(record.n)+' · '+(variant?'备选 '+variant:'主公式'):'整颗还原'
  const desc=match?'已到目标状态。可开始观察，或直接转动开表。':automatic()?(preview()?'按箭头转动，自动开始打乱':'转动任意一层，自动从当前状态引导打乱。'):'点「引导打乱」逐步操作，打乱后可观察 15 秒。'
  let prompt=needsReset?'这款魔域只上报转动。请先将实物还原，再点击「实物已还原，开始同步」。':!ready()?'支持 GAN、奇艺和魔域文化部分智能三阶。连接后按黄顶绿前握持。':desc
  if(stage==='planning')prompt='正在从当前状态计算打乱步骤，请稍候…'
  if(stage==='full')prompt=start===null?'已准备 · 下一转开始计时':'还原中 · 六面复原自动停表'
  if(follow)prompt=(wrong?'转错了，先撤回':stage==='mix'?'按提示打乱':stage==='learn'?'仅练动作 · 不计成绩':'跟练')+'　'+(follow.index+1)+' / '+follow.groups.length
  if(stage==='inspect')prompt='打乱完成 · 观察 15 秒。转动立即开表，倒计时结束自动开表。'
  if(cal)prompt=cal.length?'保持握姿，顺时针转前层 F 一次。':'黄顶绿前，顺时针转顶层 U 一次。'
  const active=!!(stage||cal)
  const phase=stage==='inspect'?1:['timed','full','learn'].includes(stage)?2:0
  const steps=$('#bleSteps')
  steps.hidden=!ready()||!!cal||!!result
  steps.dataset.stage=stage||'idle'
  steps.innerHTML=['引导打乱','观察 15 秒',formula?'公式跟练':'还原计时'].map((label,i)=>'<span class="'+(i===phase?'now':i<phase?'past':'')+'"><i>'+(i<phase?'✓':i+1)+'</i>'+label+'</span>').join('')
  $('#bleTime').classList.toggle('inspecting',stage==='inspect')
  $('#bleBar').parentElement.hidden=!active||!!cal||stage==='full'
  if(stage!=='inspect')$('#bleBar').style.width=(follow?follow.index/follow.groups.length*100:0)+'%'
  $('#bleAutoRow').hidden=active||!!result
  $('dialog').classList.toggle('bleactive',active)
  let actions=active?button('cancel','取消本轮','light'):''
  if(ready()&&!active){
   if(sequence){
    actions=button(match?'observe':'mix',match?'开始观察':'引导打乱','purple')
    if(formula&&!match)actions+=button('learn','只练动作','light')
    if(!formula&&!match&&!solvedNow())actions+=button('manual','按当前状态观察','light')
   }
  }
  if(result&&context.daily){
   prompt='本题用时 '+format(result.cs)+' 秒。自评后计入今日目标。'
   actions=button('score-again','待复习','light')+button('score-ok','还需巩固','light')+button('score-good','已掌握','purple')
  }
  const s=stats(mem.times[key()]||[])
  const showRoute=follow?.groups||(preview()?tokens(sequence).map(t=>[t]):null)
  const index=follow?.index||0
  const line=showRoute?showRoute.map((g,i)=>`<span class="${i<index?'pass':i===index?'next':''}">${g.join(' ')}</span>`).join(' '):''
  $('#bleCoach').innerHTML=`<b>${title}</b>
   ${!line&&!stage&&!result&&sequence?'<small class="mixlabel">目标打乱 · 黄顶绿前</small><div class="blealg">'+escape(sequence)+'</div>':''}
   <div class="bleprompt ${wrong?'mistake':''} ${stage==='inspect'?'observing':''}">${turn?'<strong>'+escape(follow?.next||turn)+'</strong>':''}<div>${escape(prompt)}${turn?'<small>'+escape(hand(turn).slice(0,2).join(' · '))+'</small>':''}</div></div>
   ${line?'<div class="blealg">'+line+'</div>':''}
   ${stage==='inspect'&&formula?'<div class="inspectFirst">起手 <b>'+escape(groups[0]?.join(' ')||'')+'</b></div>':''}
   ${notice?'<div class="blenote">'+escape(notice)+'</div>':''}
   ${formula&&!groups.length?'<small>此式只有转体，无法通过层转判步。</small>':''}
   <div class="bleactions">${actions}</div>
   <div class="bleaverages">${[['Ao5',s.ao5],['Ao12',s.ao12],['总平均',s.mean]].map(([k,v])=>'<div><small>'+k+'</small><b>'+format(v)+'</b></div>').join('')}</div>`
  const next=$('#bleCoach .next')
  if(next)next.parentElement.scrollTop=next.offsetTop-26
 }
 let initial=''
 function beginSolve(at){
  clearInterval(timer)
  start=at;stage=mode==='formula'?'timed':'full'
  follow=stage==='timed'?new Follow(groups):null
  timer=setInterval(time,38)
 }
 function inspect(at=performance.now()){
  cancel();last=null;stage='inspect';deadline=at+inspectionMs
  initial=same(state(),target)?sequence:trace?.join(' ')||''
  history=[];count=0
  window.CubeFlowHost?.keepAwake?.(true)
  timer=setInterval(time,40)
 }
 function guide(){
  cancel();last=null;history=[];count=0;restore=[]
  const current=state()
  if(same(current,target)){inspect();return}
  window.CubeFlowHost?.keepAwake?.(true)
  const path=continuation(current,sequence,trace)
  if(path?.length){
   stage='mix';follow=new Follow(path.map(t=>[t]));return
  }
  stage='planning'
  planner.plan(current,sequence,path=>{
   if(!panel()||stage!=='planning')return
   if(!path?.length){cancel('路径计算未完成，请还原实物后再转动。')}
   else{
    stage='mix';follow=new Follow(path.map(t=>[t]))
    for(const t of pending)follow.take(t)
    pending=[]
    if(same(state(),target))inspect()
    else if(follow.done)guide()
   }
   draw();update()
  })
 }
 function scrollTop(){if(panel())$('dialog').scrollTop=0}
 function finish(){
  last=Math.max(1,Math.floor((performance.now()-start)/10))
  const valid=stage!=='learn'&&solvedNow()&&!demo&&live&&!needsReset
  if(valid){
   const rows=mem.times[key()]??=[]
   rows.push({date:Date.now(),cs:last,penalty:'ok',setup:mode==='formula'?invert(alg):initial,v:mode==='formula'?variant:0,bluetooth:true})
   save()
   if(context.daily)result={cs:last}
   if(mode==='free'){
    if(context.scramble)context.scramble=context.advance()
    else freeSequence=scramble()
    setTarget()
   }
  }
  cancel(valid?'完成 · 已保存至'+(mode==='formula'?'公式计时':'整颗还原'):'完成 · '+(demo?'模拟不记成绩':stage==='learn'?'仅练动作，未记成绩':'未检测到还原，未记成绩'))
 }
 function turn(t){
  if(!/^[URFDLB](2|')?$/.test(t))return
  const at=performance.now(),before=state(),m=orientation.turn(t)
  const correcting=restore.length&&m===restore[0]
  if(correcting)restore.shift()
  else restore=[]
  if(!correcting&&!stage&&!cal&&!result&&ready()&&automatic()&&!document.hidden){
   if(!panel()&&live)onTurn?.()
   if(panel()&&sequence){
    if(same(before,target)){inspect(at)}
    else guide()
    scrollTop()
   }
  }
  // The final scramble turn has already been applied when inspection begins.
  // The first subsequent physical turn both starts the clock and counts.
  if(stage==='inspect')beginSolve(Math.min(at,deadline))
  if(stage==='learn'&&start===null){
   start=at;timer=setInterval(time,40)
  }
  raw=move(raw,t)
  if(trace){trace.push(m);if(trace.join(' ').length>=390)trace=null}
  if(solvedNow())trace=[]
  history.push(m);if(history.length>32)history.shift();count++
  if(cal){
   cal.push(t[0])
   if(cal.length===2){
    const g=grip(...cal)
    if(g){orientation=g;trace=null;history=[];count=0;restore=["F'","U'"]}
    cancel(g?'朝向已校准。依次转 F′、U′ 可回到之前的状态。':'两层必须相邻，请重新校准。')
   }
   draw()
  }else{
   if(stage==='mix'||stage==='planning'){
    if(same(state(),target)){inspect(at);scrollTop()}
    else if(stage==='planning')pending.push(m)
    else{
     follow.take(m)
     if(follow.done||follow.wrong.length>=5)guide()
    }
   }else if(follow){
    follow.take(m)
    if(follow.done)finish()
   }else if(stage==='full'&&solvedNow())finish()
   draw(before,m)
  }
  update()
 }
 async function search(legacy=false){
  clear('正在搜索附近的智能三阶…')
  const ctl=controller=new AbortController()
  network()
  try{
   const c=await connect(ctl.signal,(n,m,pick)=>{devices.push([n,m,pick]);status='选择你的魔方';network()},()=>{
    if(!devices.length)clear('未找到设备。请唤醒魔方，检查系统蓝牙与权限。')
    else{status='搜索结束，请选择魔方';network()}
   },legacy)
   if(ctl!==controller){await c.commands.disconnect();return}
   cube=c;live=true;devices=[];needsReset=!!c.turnsOnly
   const listen=(stream,fn)=>stream?.subscribe(value=>{if(cube===c)fn(value)})
   listen(c.events.state,e=>{
    const snapshot=fromFacelets(e.facelets)
    if(!snapshot){clear('无法识别此型号的状态。');return}
    // QiYi publishes moves first, other families may publish state first.
    // Reconcile once after the entire synchronous batch to avoid double turns.
    latest=snapshot
    queueMicrotask(()=>{
     if(cube!==c||snapshot!==latest)return
     if(!same(raw,snapshot)){
      if(stage||cal)cancel('魔方状态已更新，本轮取消。')
      raw=snapshot;trace=solvedNow()?[]:null;draw();update()
     }else if(solvedNow())trace=[]
    })
   })
   listen(c.events.moves,e=>{if(!needsReset)turn(e.move)})
   listen(c.events.info,e=>{if(e.type==='battery'){const label=' · 电量 '+e.battery+'%';if(label!==battery){battery=label;network()}}})
   listen(c.events.diagnostics,e=>{
    if(e.type==='gap'||e.type==='error'){
     if(c.turnsOnly){needsReset=true;network()}
     cancel('检测到通信异常，本轮未计成绩。请核对状态或重新读取。');update()
    }
   })
   listen(c.events.connection,e=>{if(e.type==='disconnected')clear('连接中断，请唤醒魔方后重连。')})
   network();draw();update()
   c.commands.requestBattery?.().catch(()=>{})
  }catch(e){
   if(controller===ctl)clear(e.name==='NotFoundError'?'已取消选择':/[\u4e00-\u9fff]/.test(e.message)?e.message:'连接失败，请断开其他应用、唤醒魔方并核对型号或蓝牙地址。')
  }
 }
 let latest=null
 function show(row,v,formula,source={}){
  context=source;result=null
  let rating=null
  record=row;variant=v;alg=[row.a,...row.alt||[]][v]||row.a;groups=physical(alg)
  freeSequence=scramble()
  mode=formula?'formula':'free';cancel();last=null;setTarget()
  dialog(icon('Bluetooth',22)+(source.daily?' 每日蓝牙跟练':source.clock?' 蓝牙计时':' 智能魔方'),`<section id="bleConnection"></section>
   <div id="bleSteps" hidden></div><div class="blegrid"><div><div class="bleview"><div class="bleline"><small id="bleHint"></small>${button('home',icon('RotateCcw',16)+'复位视角')}</div>
   <canvas id="bleCanvas" aria-label="实时魔方，可拖动改变视角"></canvas>
   <div class="bleline bledata"><b id="bleLast"></b><strong id="bleTime"></strong><b id="bleCount"></b></div></div>
   <div class="bletrack" hidden><div id="bleBar"></div></div><div id="bleHistory"></div><div id="bleKeys" hidden></div><div id="bleTools"></div></div>
   <div><div id="bleMode"></div><section id="bleCoach"></section></div></div>
   <label id="bleAutoRow"><input id="bleAuto" type="checkbox">转动自动引导打乱</label><details><summary>连接与跟练说明</summary>${!nativeBle()?button("mhc","网页连接魔域 MHC","light"):""}<p>支持部分 GAN 三阶、奇艺 QY-QYSC 和 XMD-TornadoV4-i、魔域文化 WCU_MY 和 MHC。MHC 只报告转动，每次连接都要先确认实物已还原。关闭其他占用魔方的应用，在这里搜索，选择与实物相符的名称。安卓 12 及以上允许附近设备，旧版需允许定位并开启系统定位。连接时先保持静止。</p><p>按黄顶、绿前、橙右握持。屏幕跟随层转，拖动可查看背面。若转动对应的面不对，请点「校准朝向」，按提示各转一次顶层和前层。若颜色状态不对，先重新读取，仍有偏差请按厂商说明在配套应用中校正。</p><p>打开公式详情点「蓝牙跟练」选择练习内容。跟练显示固定握姿下的等效外层转法，跳过整体转体，双层或中层换算为外层。180° 可向任一方向连转两次。按提示反转可纠错。默认从转动第一层开始引导打乱，转错按橙色箭头撤回。达到目标后观察 15 秒，转动任意一层或倒计时结束即开表。单纯改变握姿不触发。关闭自动引导可手动点「引导打乱」。退出练习窗口取消本轮，已连接的魔方仍保持同步。</p></details>`)
  const el=$('dialog');el.classList.add('smart');el.scrollTop=0
  $('#bleAuto').onchange=e=>{mem.autoGuide=e.target.checked;save();draw();update()}
  const canvas=$('#bleCanvas')
  let drag
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch]}
  canvas.onpointermove=e=>{if(drag){yaw=drag[2]-(e.clientX-drag[0])*.012;pitch=Math.max(-1.55,Math.min(1.55,drag[3]+(e.clientY-drag[1])*.012));draw()}}
  canvas.onlostpointercapture=()=>{drag=null}
  el.onclose=()=>{
   el.onclose=null;el.classList.remove('smart','bleactive');el.querySelector('.dialogbody').onclick=null
   cancel();if(!live)clear()
   const completed=result
   result=null;context={}
   source.close?.(completed,rating)
  }
  el.querySelector('.dialogbody').onclick=e=>{
   const a=e.target.closest('[data-ble]')?.dataset.ble
   if(!a)return
   if(a.startsWith('score-')&&result){rating=a.slice(6);el.close();return}
   if(a==='mhc'){search(true);return}
   if(a==='baseline'&&cube?.turnsOnly){
    if(!needsReset&&!confirm('请确认实物六面已还原。要重设屏幕状态吗？'))return
    cube.commands.localReset();needsReset=false;cancel('已同步还原状态。')
    raw=solved;history=[];count=0;trace=[];last=null;network()
   }
   if(a==='search'){search();return}
   if(a.startsWith('pick')){const pick=devices[+a.slice(4)]?.[2];devices=[];status='正在读取魔方状态，请保持静止…';network();pick?.();return}
   if(a==='end')clear()
   if(a==='demo'){clear();demo=true;trace=[];network()}
   if(a==='reset'&&demo){reset();trace=[]}
   if(a==='home'){yaw=.64;pitch=.55}
   if(a==='formula'||a==='free'){if(mode===a)return;cancel();last=null;mode=a;setTarget()}
   if(a==='cancel')cancel()
   if(a==='cal'&&cube){cancel();cal=[]}
   if(a==='refresh'&&cube){
    cancel('正在请求最新状态…')
    const c=cube
    c.commands.freshState().then(()=>{if(c===cube){notice='已请求重新读取，请对照实物。';update()}}).catch(()=>{if(c===cube){notice='读取失败，请重新连接。';update()}})
   }
   if(a.startsWith('turn')&&demo){turn(orientation.turn(a.slice(4)));return}
   if(ready()&&!stage&&!cal&&!result){
    if(a==='mix'){guide();scrollTop()}
    if(a==='manual'||a==='observe'){inspect();scrollTop()}
    if(a==='learn'){cancel();stage='learn';last=null;follow=new Follow(groups);window.CubeFlowHost?.keepAwake?.(true);scrollTop()}
   }
   draw();update()
  }
  network();draw();update()
 }
 function background(){if(stage||cal){cancel('已取消本轮。');update();draw()}}
 window.addEventListener('resize',()=>draw())
 document.addEventListener('visibilitychange',()=>{if(document.hidden)background()})
 window.addEventListener('pagehide',()=>clear())
 return {show,marker,background}
}


