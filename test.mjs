import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {setup,canonical,solved,ll,norm,run,slots,at} from './cube.mjs'
import db from './library.json' with {type:'json'}
const tests={PLL:21,OLL:57,ZBLL:472,'1LLL':3915}
for(let [k,n] of Object.entries(tests)){
 const keys=new Set(db[k].map(r=>{let x=setup(r.a);assert(ll(x))
 if(k==='ZBLL')assert([1,3,5,7].every(i=>x[i]==='U'))
 return canonical(x,k==='OLL')}))
 assert.equal(keys.size,n);assert(!keys.has(canonical(solved,k==='OLL')))
}
const cross=x=>slots.every(({p,f},i)=>p[1]!==-1||p[0]&&p[2]||x[i]===f)
let count=0
for(let [k,rs] of Object.entries(db))for(let r of rs){
 for(let a of [r.a,...r.alt||[]]){
 let s=setup(a);assert.deepEqual(norm(run(a,s)),solved);count++
 if(k==='F2L')assert(cross(s))
 }
}
console.log('Checked',count,'sequences')
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}})
 let errors=[]
 page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 page.setDefaultTimeout(3500)
 const click=a=>page.locator('[data-act="'+a+'"]').first().click(),val=async s=>page.locator(s).first().textContent()
 const snap=path=>page.screenshot({path:path+'.png'})
 await page.goto(pathToFileURL('CubeFlow.html').href)
 const expectFrame=async step=>{
  await page.waitForFunction(s=>document.querySelector('.step')?.textContent===s,step)
  assert.equal(await val('.step'),step)
 }
 await click('next');await expectFrame('1 / 14')
 await click('prev');await expectFrame('0 / 14')
 await click('highlight');await click('play');await page.waitForTimeout(250);await snap('playing');await click('play')
 await click('jump:13');await click('play');await expectFrame('14 / 14')
 await click('expand');await click('expand')
 await click('fav:PLL_0');await click('nav:fav');assert.equal(await val('.caseName'),'T Perm')
 await click('nav:library')
 await click('cat:ZBLL');assert.equal(await val('.count'),'472')
 await click('sub:H');assert.equal(await val('.count'),'40')
 await click('more');assert.equal(await page.locator('.case').count(),40);await click('pick:ZBLL_299')
 await click('mode:see');await snap('zbll')
 await click('filter');await page.selectOption('#len','mid');await click('apply');assert(+await val('.count')<40)
 await click('filter');await click('unfilter')
 await page.fill('#search','Jb Perm');assert.equal(await val('.count'),'1')
 await click('clear');await click('cat:F2L');await snap('f2l')
 for(let k of Object.keys(db)){await click('cat:'+k);assert.equal(+await val('.count'),db[k].length)}
 await click('nav:learn');await click('lesson:5');await click('open:ZBLL_0');assert.equal(await val('.detailhead h2'),'ZBLL T1-1')
 await click('nav:daily');await page.selectOption('#goal','5');await snap('daily');await click('begin')
 for(let i=0;i<5;i++){assert.equal(await page.locator('#sequence').count(),0);await click('answer');if(i===0)await snap('answer');await click('rate:good')}
 assert.match(await val('.fire'),/1 天/);await page.reload()
 assert.match(await val('.fire'),/1 天/);await click('nav:fav');assert.equal(await val('.caseName'),'T Perm')
 await click('settings');await click('custom');await page.fill('#newname','四步');await page.fill('#newalg',"R U R' U'");await click('add')
 assert.equal(await val('.detailhead h2'),'四步')
 await click('train');await click('answer');await click('rate:again')
 await page.setViewportSize({width:375,height:750});await click('nav:library');await page.selectOption('.catMobile','ZBLL');await click('pick:ZBLL_0');await snap('phone');await click('hide')
 for(let w of [320,360,390,768,1024,1200,1440]){
 await page.setViewportSize({width:w,height:840})
 for(let nav of ['library','learn','daily','fav']){await click('nav:'+nav);let width=await page.evaluate(()=>document.documentElement.scrollWidth);if(width>w)console.log('overflow',nav,w,width)}
 }
 await click('nav:library');await click('cat:ZBLL');await click('sub:H');await click('filter');await click('batch')
 assert.match(await val('#pool'),/40 个公式/);await click('begin');await click('answer');assert.match(await val('.question h2'),/^ZBLL H/);await click('quit')
 await click('settings')
 let dl=page.waitForEvent('download');await click('export');let file=await (await dl).path()
 await click('close');await click('nav:fav');await click('fav:PLL_0');await click('settings')
 page.once('dialog',d=>d.accept())
 await Promise.all([page.waitForEvent('load'),page.setInputFiles('#read',file)])
 await click('nav:fav');assert.equal(await val('.caseName'),'T Perm')
 await click('nav:daily');assert.match(await val('#pool'),/40 个公式/)
 console.log('Focused daily set and restore passed')
 assert.deepEqual(errors,[]);console.log('UI passed')
}finally{await browser.close()}

