import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'msedge',headless:true})
try{
 let page=await b.newPage({viewport:{width:1440,height:900}}),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL('CubeFlow.html').href)
 const did=a=>page.locator('[data-act="'+a+'"]').first().click(),inner=async s=>page.locator(s).first().innerText(),snap=path=>page.screenshot({path:path+'.png'})
 await did('usage');await snap('purpose');assert.match(await inner('.route'),/顶右前角/);await did('close')
 await did('chart');await snap('table');assert.equal(await page.locator('.moves button').count(),14)
 await did('locate:13');assert.match(await inner('.actioncue'),/右拇指/)
 await did('chart');await did('variant:1');assert.equal(await page.locator('#variants').inputValue(),'1')
 await did('pick:PLL_5');await snap('double');await did('contact');await did('resetcam')
 await did('play');await page.waitForFunction(()=>document.querySelector('.actioncue')?.textContent.includes('右中指'));await did('play')
 assert.match(await inner('.actioncue'),/右中指/)
 await did('jump:3');assert.match(await inner('.actioncue'),/左食指/);await did('play');await page.waitForFunction(()=>document.querySelector('.actioncue')?.textContent.includes('左中指'));await did('play')
 assert.match(await inner('.actioncue'),/左中指/)
 await did('cat:ZBLL');await did('mode:see');await snap('Z-usage')
 await page.selectOption('#variants','1');await did('usage');await snap('Z-example');await did('close')
 await did('mode:hand');await did('chart');await did('locate:2')
 await page.setViewportSize({width:360,height:780});await did('pick:ZBLL_0');await did('usage');await snap('Zsmall');await did('close');await did('chart');await snap('Tsmall');await did('locate:1')
 assert.match(await inner('.actioncue'),/右腕/);await did('hide')
 assert.deepEqual(errors,[]);console.log('Purpose, list, double flick, alt and mobile passed')
}finally{await b.close()}
