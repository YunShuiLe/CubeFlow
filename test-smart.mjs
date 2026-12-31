import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import db from './library.json' with {type:'json'}
import {solved,move,run,invert,tokens,setup,vectors,faces,slots} from './cube.mjs'
import {physical,Follow,fromFacelets,grip} from './smart-core.mjs'
function encode(a){
 let s=[]
 for(const f of 'URFDLB'){
  const u=vectors[{U:'B',D:'F'}[f]||'U'],r=vectors[{R:'B',B:'L',L:'F'}[f]||'R']
  for(let y=1;y>=-1;y--)for(let x=-1;x<=1;x++){
   const pos=vectors[f].map((n,i)=>n+x*r[i]+y*u[i])
   s.push(a[slots.findIndex(j=>j.f===f&&String(j.p)===String(pos))])
  }
 }
 return s.join('')
}
const sample=run("B L D U2 R' F2")
assert.deepEqual(fromFacelets(encode(sample)),sample)
let n=0
for(let up of faces)for(let front of faces){
 const g=grip(up,front);if(!g)continue
 for(const t of faces)assert.deepEqual(g.state(move(sample,t)),move(g.state(sample),g.turn(t)))
 n++
}
assert.equal(n,24)
for(const r of Object.values(db).flat())for(const a of [r.a,...r.alt||[]]){
 const p=physical(a),f=new Follow(p)
 assert.deepEqual(setup(a),run(invert(p.flat().join(' '))))
 for(const g of p)for(const t of [...g].reverse()){
  if(t.endsWith('2')){f.take(t[0]+"'");f.take(t[0]+"'")}else f.take(t)
 }
 assert.ok(f.done)
}
console.log('Orientation, state, and all 8865 formula variants passed')
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1366,height:850}})
 page.setDefaultTimeout(3500)
 const errors=[]
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 const click=a=>page.locator('[data-ble="'+a+'"]').click(),app=a=>page.locator('[data-act="'+a+'"]').first().click()
 const text=a=>page.locator(a).innerText()
 await page.goto(pathToFileURL('CubeFlow.html').href)
 const phase=()=>page.locator('#bleSteps').getAttribute('data-stage')
 await app('smart:learn');await click('demo')
 assert.equal(await phase(),'idle')
 await page.screenshot({path:'测试截图/智能跟练.png'})
 await click('turnL');assert.ok(await page.locator('.mistake').count());assert.equal(await phase(),'mix')
 await click("turnL'")
 for(let i=0;i<80&&await phase()==='mix';i++){
  let turn=(await text('.bleprompt strong')).split(' ')[0]
  await click('turn'+turn[0]+(turn.endsWith("'")?"'":''))
 }
 assert.equal(await phase(),'inspect')
 assert.ok(Number(await text('#bleTime'))>13)
 await click('turnR')
 assert.equal(await phase(),'timed')
 assert.ok(Number(await text('#bleTime'))<1)
 assert.equal(await text('#bleCount'),'1 转')
 for(let i=0;i<80&&await phase()==='timed';i++){
  const step=(await text('.bleprompt strong')).split(' ')[0]
  await click('turn'+step[0]+(step.endsWith("'")?"'":''))
 }
 assert.match(await text('#bleCoach'),/模拟不记成绩/)
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('cubeflow-v1')||'{}').times?.PLL_0?.length||0),0)
 await click('free');await page.uncheck('#bleAuto');await click('turnR');await click('manual');await click("turnR'")
 await page.check('#bleAuto')
 assert.match(await text('#bleCoach'),/模拟不记成绩/)
 for(let width of [320,360,390,600,768,1024,1366]){
  await page.setViewportSize({width,height:780})
  assert.ok(await page.evaluate(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth+1}))
 }
 await app('close')
 console.log('Packaged HTML simulation, undo, independent timer and layout passed')
 // Drive the real packaged library through service discovery and its first
 // outbound request. Never scan or connect to any hardware in this test.
 await app('smart')
 for(const family of ['GAN','WCU_MY32','WCU_MY33','QY-QYSC-A','QY-QYSC-S','XMD-TornadoV4-i','MHC']){
  await page.evaluate(family=>{
   const gan=family==='GAN',qiyi=/^(QY|XMD)/.test(family),mhc=family==='MHC'
   let service=gan?'00000010-0000-fff7-fff6-fff5fff4fff0':'0783b03e-7735-b5a0-1760-a305d2795cb0'
   const items=(gan?['0000fff5-0000-1000-8000-00805f9b34fb','0000fff6-0000-1000-8000-00805f9b34fb']:[service.slice(0,-1)+'1',service.slice(0,-1)+'2']).map(id=>({service,id,w:true,n:true}))
   if(qiyi||mhc){
    service=(mhc?'00001000':'0000fff0')+'-0000-1000-8000-00805f9b34fb'
    items.splice(0,items.length,{service,id:(mhc?'00001003':'0000fff6')+service.slice(8),w:true,n:true})
   }
   window.ops=[]
   window.CubeBLE={post(msg){
    const {sid,op}=JSON.parse(msg)
    window.ops.push(op)
    const send=(kind,data)=>window.cubeBleEvent(JSON.stringify({kind,sid,...data}))
    if(op==='scan')send('found',{name:family+(qiyi?'-':'_')+'4455',mac:'00:11:22:33:44:55'})
    if(mhc)window.motion=(delta)=>{for(let k=0;k<3;k++)send('update',{key:service+'/'+items[0].id,data:[3,...Array(3).fill([0,0,0,0,4,delta]).flat()]})}
    if(op==='open')send('ready',{items})
    if(op==='notify'||op==='write')send('ack',{})
   }}
  },family)
  await click('search');await click('pick0')
  if(family==='MHC'){
   await page.waitForSelector('[data-ble="baseline"]')
   assert.equal(await page.locator('[data-ble=full]').count(),0)
   await click('baseline');await page.uncheck('#bleAuto')
   await page.evaluate(()=>motion(36))
   assert.equal(await text('#bleLast'),'F')
   await page.evaluate(()=>motion(220))
   assert.equal(await text('#bleLast'),"F'")
   await page.check('#bleAuto');await click('end')
   console.log('MHC baseline and bidirectional layer turns passed')
   continue
  }
  await page.waitForFunction(()=>window.ops.includes('write'))
  assert.deepEqual(await page.evaluate(()=>ops.slice(0,4)),['scan','open','notify','write'])
  await click('end')
  console.log(family,'transport initialization passed')
 }
 await app('close')
 // Inject only the documented event boundary in this isolated test build.
 const mock=`async function connectSmartCube({device}){
 const streams={},events={}
 for(const name of ['state','moves','info','diagnostics','connection']){
   events[name]={subscribe:fn=>{streams[name]=fn;if(name==='state')fn({facelets:'${encode(solved)}'})}}
 }
 const g=await device.gatt.connect(),s=(await g.getPrimaryServices())[0],c=await s.getCharacteristic(65526)
 await c.startNotifications()
 await c.writeValueWithResponse(Uint8Array.of(1).buffer)
 c.addEventListener('characteristicvaluechanged',()=>window.received=c.value.getUint8(0))
 window.emit=(key,value)=>streams[key](value)
 device.addEventListener('gattserverdisconnected',()=>streams.connection({type:'disconnected'}))
 return {device,protocol:'gan-v3',events,commands:{disconnect:async()=>g.disconnect()}}
 }`
 const out=await build({entryPoints:['app.mjs'],loader:{'.txt':'text'},bundle:true,write:false,plugins:[{name:'fixture',setup(b){b.onLoad({filter:/ble\.mjs$/},({path})=>({contents:fs.readFileSync(path,'utf8').replace("import {connectSmartCube} from 'btcube-web'",mock)}))}}]})
 await page.route('https://fixture.invalid/',route=>route.fulfill({contentType:'text/html',body:'<body></body>'}));await page.goto('https://fixture.invalid/')
 await page.setContent('<header></header><main></main><dialog></dialog><div id="toast"></div>')
 await page.addStyleTag({content:['style','coach','timer','smart'].map(x=>fs.readFileSync(x+'.css','utf8')).join('')})
 await page.evaluate(()=>{
  window.CubeBLE={post(msg){
   const {sid,op}=JSON.parse(msg)
   window.answer=(kind,data)=>window.cubeBleEvent(JSON.stringify({kind,sid,...data}))
   const item={service:'00000010-0000-fff7-fff6-fff5fff4fff0',id:'0000fff6-0000-1000-8000-00805f9b34fb',w:true}
   window.key=item.service+'/'+item.id
   if(op==='scan')answer('found',{name:'GAN-Test',mac:'00:11:22:33:44:55'})
   if(op==='open')answer('ready',{items:[item]})
   if(op==='notify'||op==='write')answer('ack',{})
  }}
 })
 await page.addScriptTag({content:out.outputFiles[0].text})
 await app('smart:learn');await click('search');await click('pick0')
 await page.waitForSelector('.lit')
 await page.evaluate(()=>answer('update',{key,data:[7]}))
 assert.equal(await page.evaluate(()=>window.received),7)
 let raw=solved
 async function fire(turn){
  const t=grip().turn(turn);raw=move(raw,t)
  await page.evaluate(([move,facelets])=>{window.emit('state',{facelets});window.emit('moves',{move})},[t,encode(raw)])
 }
 let alg=physical(db.PLL[0].a).flat().join(' ')
 for(const t of tokens(invert(alg)))await fire(t)
 assert.equal(await phase(),'inspect')
 for(const t of tokens(alg))await fire(t)
 assert.match(await text('#bleCoach'),/已保存至公式计时/)
 await click('free');await page.uncheck('#bleAuto');await fire('B');await click('manual');await fire("B'");await page.check('#bleAuto')
 assert.match(await text('#bleCoach'),/已保存至整颗还原/)
 await click('cal');await fire('U');await fire('F')
 assert.match(await text('#bleCoach'),/已校准/)
 await fire("F'");await fire("U'")
 const quitPanel=async()=>{await app('close');await page.waitForSelector('dialog.smart',{state:'detached'})}
 await quitPanel()
 await fire('F')
 assert.equal(await phase(),'mix')
 assert.ok((await text('#bleCoach>b')).includes('T Perm'))
 await fire("F'")
 await quitPanel()
 await app('nav:timer')
 let mix=await text('.mix')
 for(const t of tokens(mix))await fire(t)
 assert.equal(await phase(),'inspect')
 assert.match(await text('#bleCoach'),/观察 15 秒/)
 for(const t of tokens(invert(mix)))await fire(t)
 assert.match(await text('#bleCoach'),/已保存至整颗还原/)
 await quitPanel()
 assert.notEqual(await text('.mix'),mix)
 assert.equal(await page.locator('.entry').count(),2)
 await page.locator('[data-time=formula]').click()
 if(await page.locator('#toptions').count())await page.locator('#toptions button').first().click()
 const picked=await text('.choose strong')
 await app('smart:clock')
 assert.ok((await text('#bleCoach>b')).includes(picked))
 const formulaMix=await text('#bleCoach .blealg')
 for(const t of tokens(formulaMix))await fire(t)
 assert.equal(await phase(),'inspect')
 for(const t of tokens(invert(formulaMix)))await fire(t)
 assert.match(await text('#bleCoach'),/已保存至公式计时/)
 await quitPanel()
 await app('nav:daily')
 await fire('B')
 assert.equal(await phase(),'mix')
 assert.match(await text('dialog h2'),/每日蓝牙跟练/)
 await fire("B'")
 await quitPanel()
 await app('quit')
 await app('smart:daily')
 const execute=async()=>{
  const route=await text('#bleCoach .blealg')
  for(const t of tokens(route))await fire(t)
  assert.equal(await phase(),'inspect')
  for(const t of tokens(invert(route)))await fire(t)
  await page.waitForSelector('[data-ble=score-good]')
 }
 await execute()
 await click('score-good')
 await page.waitForSelector('dialog.smart[open] [data-ble=mix]')
 assert.match(await text('.quiz .pageTitle'),/已练 1 /)
 await quitPanel()
 await app('smart:quiz')
 await execute()
 await quitPanel()
 assert.match(await text('.question'),/蓝牙跟练/)
 await app('rate:ok')
 await page.waitForSelector('dialog.smart[open] [data-ble=mix]')
 assert.match(await text('.quiz .pageTitle'),/已练 2 /)
 console.log('Timer scramble, formula, daily quiz, manual rating, next card and progress passed')
 await page.evaluate(()=>answer('error',{message:'中断'}))
 assert.match(await text('#bleConnection'),/中断/)
 assert.deepEqual(errors,[])
 console.log('Mocked native picker, notification routing, state+move, timers, calibration and disconnect passed')
}finally{await browser.close()}


