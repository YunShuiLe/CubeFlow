import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const dir='测试截图/1.4.0/'
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'msedge',headless:true})
try{
 const p=await b.newPage()
 const app=a=>p.locator('[data-act="'+a+'"]').first().click()
 const snap=id=>p.screenshot({path:dir+id+'.png'})
 p.on('pageerror',console.error)
 for(let w of [360,1280,320,390,540,768,1024]){
  await p.setViewportSize({width:w,height:w===540?340:800})
  await p.goto(pathToFileURL('CubeFlow.html').href)
  const check=async step=>{
   const details=await p.evaluate(()=>[document.documentElement.scrollWidth, ...[...document.querySelectorAll('.bleentry')].filter(el=>el.offsetWidth).map(el=>[el.getBoundingClientRect().y,el.getBoundingClientRect().right,el.scrollWidth>el.clientWidth])])
   console.log(w,step,JSON.stringify(details))
   if(w===360||w===1280||w===540&&step==='timer')await snap(step+w)
  }
  if(w<=1000)await app('pick:PLL_0')
  await check('library')
  if(w<=1000)await app('hide')
  await app('nav:timer');await check('timer')
  await app('nav:daily');await check('daily')
  await app('begin');await check('quiz')
 }
}finally{await b.close()}
