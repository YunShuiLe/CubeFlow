import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright-core'
import {strict as assert} from 'node:assert'
const bytes=execFileSync('tar.exe',['-xOf','android/CubeFlow.apk','assets/index.html'],{maxBuffer:3000000})
assert(bytes.equals(fs.readFileSync('CubeFlow.html')))
// A browser route cannot exercise Android's WebViewClient. Keep a guard
// against the 1.2.0 interception bug, and run the APK in Android on release.
const screenHost=fs.readFileSync('android/MainActivity.java','utf8')
assert.doesNotMatch(screenHost,/shouldInterceptRequest\s*\(/,'Never intercept the self-contained loadDataWithBaseURL document with a blanket error response')
assert.match(screenHost,/browser\.loadUrl\(ASSET\)/)
const b=await chromium.launch({headless:true,channel:'msedge'})
try{
const p=await b.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true,deviceScaleFactor:1,userAgent:'Mozilla/5.0 (Linux; Android 15; Mobile; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36'})
p.setDefaultTimeout(3000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.route('**/*',route=>route.request().isNavigationRequest()?route.fulfill({contentType:'text/html; charset=utf-8',body:bytes}):route.abort())
await p.addInitScript(()=>{
 window.CubeFlowHost={keepAwake(x){window.awake=x},exportData(data){window.snapshot=JSON.parse(data)},copyFormula(v){window.copied=v},reloadApp(){location.reload()}}
})
await p.goto('https://cubeflow.example/index.html')
const tap=a=>p.locator('[data-act="'+a+'"]').first().tap()
const t=a=>p.locator('[data-time="'+a+'"]').first().tap()
await tap('pick:PLL_0');await tap('copy')
assert.match(await p.evaluate(()=>window.copied),/^R U R/)
await tap('drill')
const cdp=await p.context().newCDPSession(p)
const touch=async()=>{
 const {x,y,width,height}=await p.locator('#clockpad').boundingBox()
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width*.45,y:y+height*.48}]})
 await p.waitForTimeout(355)
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await p.waitForTimeout(110)
 assert.equal(await p.evaluate(()=>window.awake),true)
}
for(let k=0;k<12;k++){await touch();await p.touchscreen.tap(115,315);await p.waitForTimeout(30)}
assert.equal(await p.locator('.entry').count(),12)
assert.equal(await p.evaluate(()=>window.awake),false)
assert.ok((await p.locator('.tstat b').allInnerTexts()).every(t=>/^[\d:.]+$/.test(t)))
await p.screenshot({path:'drill-android.png'})
await touch()
await p.evaluate(()=>window.cubeBackground())
assert.equal(await p.locator('.entry').count(),12)
assert.equal(await p.evaluate(()=>window.awake),false)
await tap('settings');await tap('export')
assert.equal(await p.evaluate(()=>window.snapshot.times.PLL_0.length),12)
await p.evaluate(()=>window.cubeBack());await p.evaluate(()=>window.cubeBack())
assert.equal(await p.locator('#detail.opened h2').innerText(),'T Perm')
await p.evaluate(()=>window.cubeBack())
await tap('nav:timer')
assert.equal(await p.locator('.entry').count(),0)
await t('formula')
assert.equal(await p.locator('.entry').count(),12)
await p.setViewportSize({width:740,height:360})
await p.screenshot({path:'android-landscape.png'})
assert.deepEqual(errors,[])
console.log('APK payload matched. Touch Ao5/Ao12, independent records, Android bridge simulation, orientation and background cancel passed.')
}finally{await b.close()}
