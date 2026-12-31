// Map the small subset of Web Bluetooth used by BTCube to our two native hosts.
import {connectSmartCube} from 'btcube-web'
import {connectMhc} from './mhc.mjs'
export const nativeBle=()=>!!(window.CubeBLE?.post||window.chrome?.webview?.postMessage)
const uuid=x=>typeof x==='number'?'0000'+x.toString(16).padStart(4,'0')+'-0000-1000-8000-00805f9b34fb':x.toLowerCase()
const view=a=>new DataView(Uint8Array.from(a).buffer)
let serial=0
function nativePicker(signal,found,done){
 const sid=++serial
 const send=(op,args={})=>{
  const msg=JSON.stringify({sid,op,...args})
  if(window.CubeBLE)window.CubeBLE.post(msg)
  else window.chrome.webview.postMessage(msg)
 }
 let pick,fail,waiting,closed=false,device,selected=false,queue=Promise.resolve(),items=[],chars=new Map()
 const result=new Promise((yes,no)=>{pick=yes;fail=no})
 function close(message){
  if(closed)return
  closed=true
  send('end')
  if(window.cubeBleEvent===receive)delete window.cubeBleEvent
  window.chrome?.webview?.removeEventListener('message',listener)
  signal.removeEventListener('abort',abort)
  const err=new Error(message||'已取消连接')
  fail(err);waiting?.reject(err)
  if(device){device.gatt.connected=false;device.dispatchEvent(new Event('gattserverdisconnected'))}
 }
 function abort(){close()}
 function request(op,args){
  const run=()=>new Promise((resolve,reject)=>{
   if(closed)return reject(new Error('连接已关闭'))
   const timer=setTimeout(()=>close('蓝牙响应超时，请重连。'),op==='open'?18000:6500)
   waiting={resolve:value=>{clearTimeout(timer);resolve(value)},reject:e=>{clearTimeout(timer);reject(e)}}
   send(op,args)
  })
  const p=queue.then(run)
  queue=p.catch(()=>{})
  return p
 }
 function service(s){
  return {uuid:s,async getCharacteristic(id){
   id=uuid(id)
   const item=items.find(x=>x.id===id&&x.service===s),key=s+'/'+id
   if(!item)throw Error('此型号缺少所需的蓝牙服务。')
   if(chars.has(key))return chars.get(key)
   const write=(buf,response)=>request('write',{key,response,data:Array.from(new Uint8Array(buf))})
   const c=Object.assign(new EventTarget(),{uuid:id,properties:{write:item.w,writeWithoutResponse:item.n},
    writeValueWithResponse:b=>write(b,true),writeValueWithoutResponse:b=>write(b,false),
    async readValue(){return c.value=view((await request('read',{key})).data)},
    async startNotifications(){await request('notify',{key});return c},
    async stopNotifications(){return c}
   })
   chars.set(key,c);return c
  }}
 }
 function choose(name,mac){
  if(selected||closed)return
  selected=true
  device=Object.assign(new EventTarget(),{name,id:mac,gatt:{
   connected:false,disconnect:abort,
   async connect(){
    if(!this.connected){items=(await request('open',{mac})).items;this.connected=true}
    return this
   },
   async getPrimaryServices(){return [...new Set(items.map(x=>x.service))].map(service)},
   async getPrimaryService(id){
    const s=uuid(id)
    if(!items.some(i=>i.service===s))throw Error('设备未提供相应的三阶魔方服务。')
    return service(s)
   }
  }})
  pick({device,macAddress:mac})
 }
 function receive(text){
  let msg
  try{msg=JSON.parse(text)}catch{return}
  if(!msg||msg.sid!==sid||closed)return
  const m=msg.body||msg
  switch(msg.kind){
   case 'found':if(!selected)found(m.name,m.mac.slice(-5),()=>choose(m.name,m.mac));break
   case 'done':if(!selected)done();break
   case 'error':close(m.message);break
   case 'update':{
    const c=chars.get(m.key)
    if(c){c.value=view(m.data);c.dispatchEvent(new Event('characteristicvaluechanged'))}
    break
   }
   case 'ready':case 'ack':waiting?.resolve(m);waiting=null;break
  }
 }
 const listener=e=>receive(e.data)
 window.cubeBleEvent=receive
 window.chrome?.webview?.addEventListener('message',listener)
 signal.addEventListener('abort',abort,{once:true})
 send('scan')
 return result
}
export async function connect(signal,found,done,legacy=false){
 let options={}
 if(nativeBle()){
  options=await nativePicker(signal,found,done)
  if(/^MHC/i.test(options.device.name))return connectMhc(options.device,signal)
 }else{
  if(!navigator.bluetooth?.requestDevice)throw Error('当前浏览器不支持蓝牙，请使用安卓安装包或 Windows 桌面版。')
  if(legacy){
   const device=await navigator.bluetooth.requestDevice({filters:[{namePrefix:'MHC'}],optionalServices:[0x1000]})
   return connectMhc(device,signal)
  }
  options.requestMacAddress=device=>prompt('请输入魔方 '+device.name+' 的蓝牙 MAC 地址（六组十六进制数）。也可改用安卓或 Windows 版自动读取。')
 }
 return connectSmartCube({...options,signal,timeoutMs:22000})
}
