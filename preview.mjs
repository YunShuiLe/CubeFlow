import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'msedge',headless:true})
const page=await browser.newPage()
page.on('pageerror',e=>console.log(e))
await page.goto(pathToFileURL('CubeFlow.html').href)
for(let [width,height] of [[1440,900],[1280,720],[390,844]]){
 await page.setViewportSize({width,height})
 await page.waitForTimeout(240)
 await page.screenshot({path:'screen'+width+'.png'})
}
await browser.close()
