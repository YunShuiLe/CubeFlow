import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import info from './package.json' with {type:'json'}
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
 for(const width of [320,390,1280]){
  const p=await browser.newPage({viewport:{width,height:780}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  if(width===390)await p.addInitScript(()=>{
   window.CubeFlowHost={copyFormula:s=>window.copied=s,openProject:()=>window.opened=true}
  })
  await p.goto(pathToFileURL('CubeFlow.html').href)
  assert.equal(await p.locator('.project-info').count(),0)
  await p.locator('[data-act=settings]').click()
  const link=p.locator('#github-link')
  assert.equal(await link.getAttribute('href'),info.homepage)
  assert.ok((await p.locator('.project-info').innerText()).includes(info.author))
  assert.ok(await p.locator('dialog').evaluate(d=>d.clientWidth>=d.scrollWidth-1))
  if(width===390){
   await link.scrollIntoViewIfNeeded()
   fs.mkdirSync('测试截图/1.5.1',{recursive:true})
   await p.screenshot({path:'测试截图/1.5.1/偏好设置.png'})
   await link.click()
   await p.locator('[data-act=copy-project]').click()
   assert.deepEqual(await p.evaluate(()=>[window.opened,window.copied]),[true,info.homepage])
  }else{
   await p.context().route(info.homepage,route=>route.fulfill({body:'OK'}))
   const [popup]=await Promise.all([p.waitForEvent('popup'),link.click()])
   await popup.waitForLoadState()
   assert.equal(popup.url(),info.homepage)
   await popup.close()
  }
  assert.deepEqual(errors,[])
  await p.close()
 }
 for(const host of ['Desktop.cs','android/MainActivity.java'])assert.ok(fs.readFileSync(host,'utf8').includes(info.homepage))
 console.log('Settings, attribution, project URL, browser link and Android bridge passed')
}finally{await browser.close()}
