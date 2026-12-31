import {build} from 'esbuild'
import fs from 'node:fs'
const read=f=>fs.readFileSync(f,'utf8')
fs.writeFileSync('notices.txt','指法学习参考\nAlexander Lau · Introduction to Rubik’s Cube Finger Tricks\nhttps://www.youtube.com/watch?v=rzvW3dI03ws\nSpeedCubeShop · Fingertricks\nhttps://speedcubeshop.com/a/blog/sub-1-minute-on-3x3\nCubelelo · Finger Tricks for Faster Solves\nhttps://www.cubelelo.com/blogs/cubing/finger-tricks-for-faster-solves-pro-techniques-to-learn\n软件按相邻转动和换握代价生成建议，并非逐式选手实测。\n\n公式资料来自 Tao Yu 的 Alg Trainer 与贡献者（含 Justin Taylor、Juliette 等）\nhttps://github.com/tao-yu/Alg-Trainer\n'+read('source/LICENSE.txt')+'\n图标 Lucide\n'+read('node_modules/lucide/LICENSE')+'\nWebView2 SDK\n'+read('source/WebView2-LICENSE.txt')+'\n'+read('source/NOTICE.txt')+'\n\n魔域 MHC 转动数据格式参考 · csTimer\nhttps://github.com/cs0x7f/cstimer/blob/master/src/js/hardware/moyucube.js\n蓝牙连接 · BTCube Web 2.0.1\nhttps://github.com/simonkellly/btcube-web\n'+read('node_modules/btcube-web/LICENSE')+'\naes-js\n'+read('node_modules/aes-js/LICENSE.txt')+'\nRxJS\n'+read('node_modules/rxjs/LICENSE.txt')+'\ncubing.js 0.57.2, MPL 2.0\nhttps://www.mozilla.org/MPL/2.0/\nSource https://registry.npmjs.org/cubing/-/cubing-0.57.2.tgz\n')
fs.appendFileSync('notices.txt','\n离线打乱路径 · cubejs 1.3.2\n'+read('source/cubejs/LICENSE'))
const worker=await build({entryPoints:['route-worker.mjs'],bundle:true,minify:true,write:false,format:'iife',target:'chrome80'})
fs.writeFileSync('route-worker.txt',worker.outputFiles[0].text)
let out=await build({entryPoints:['app.mjs'],loader:{'.txt':'text'},bundle:true,minify:true,write:false,format:'iife',target:'chrome80'})
let html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CubeFlow · 魔方公式库</title><style>${read('style.css')+read('coach.css')+read('timer.css')+read('smart.css')}</style></head><body><header></header><main></main><dialog></dialog><div role="status" id="toast"></div><script>${out.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')}</script></body></html>`
fs.writeFileSync('CubeFlow.html',html)
console.log('Offline HTML',html.length)




