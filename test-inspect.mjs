import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const dir='测试截图/1.5.0/'
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'msedge',headless:true})
try{
 const page=await b.newPage({viewport:{width:360,height:760},hasTouch:true,isMobile:true})
 page.setDefaultTimeout(3500)
 const errors=[]
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 const phase=()=>page.locator('#bleSteps').getAttribute('data-stage')
 const click=a=>page.locator('[data-ble="'+a+'"]').click()
 const app=a=>page.locator('[data-act="'+a+'"]').first().click()
 const fire=async t=>page.evaluate(t=>document.querySelector('[data-ble="turn'+t+'"]').click(),t)
 const text=a=>page.locator(a).innerText()
 const snap=async id=>{await page.waitForTimeout(130);await page.screenshot({path:dir+id+'.png'})}
 async function follow(which){
  let turns=0
  while(await phase()===which&&turns++<90){
   const t=(await text('.bleprompt strong')).split(' ')[0]
   await fire(t[0]+(t.endsWith("'")?"'":''))
  }
  assert.ok(turns<90)
 }
 await page.goto(pathToFileURL('CubeFlow.html').href)
 await app('pick:PLL_0');await app('smart:learn');await click('demo')
 await fire('F');assert.equal(await phase(),'mix')
 await snap('打乱')
 await fire('L');await snap('纠错');await fire("L'")
 await follow('mix');assert.equal(await phase(),'inspect')
 await snap('观察')
 const stamp=Date.now()
 await page.waitForFunction(()=>document.querySelector('#bleSteps').dataset.stage==='timed',null,{timeout:17000})
 assert.ok(Date.now()-stamp>13700)
 await page.waitForTimeout(320)
 assert.ok(Number(await text('#bleTime'))>=.29)
 await fire('R');assert.equal(await text('#bleCount'),'1 转')
 await follow('timed')
 assert.match(await text('#bleCoach'),/模拟不记成绩/)
 console.log('15s automatic start and stop passed',await text('#bleTime'))
 await page.uncheck('#bleAuto')
 for(const t of ['U','L','B','D','R','U','F',"U'","L'"])await fire(t)
 await page.check('#bleAuto');await click('mix')
 await page.waitForFunction(()=>document.querySelector('#bleSteps').dataset.stage!=='planning',null,{timeout:23000})
 console.log('Unsolved start',await phase(),await text('#bleCoach .bleprompt'))
 assert.equal(await phase(),'mix')
 await follow('mix')
 assert.equal(await phase(),'inspect')
 await page.evaluate(()=>window.cubeBackground())
 assert.equal(await phase(),'idle')
 await click('observe')
 await fire('B')
 assert.equal(await phase(),'timed')
 assert.equal(await text('.mistake strong'),"B'")
 await fire("B'")
 await follow('timed')
 assert.equal(await phase(),'idle')
 await click('free')
 await click('mix')
 await page.setViewportSize({width:1280,height:850});await snap('整颗')
 await follow('mix')
 assert.equal(await phase(),'inspect')
 await click('cancel')
 assert.equal(await phase(),'idle')
 assert.deepEqual(errors,[])
 console.log('Solver, wrong first solve turn, background and cancel passed')
}finally{await b.close()}
