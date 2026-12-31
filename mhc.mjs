// MoYu original MHC. Service 0x1000, motion 0x1003.
// Packet layout reference: https://github.com/cs0x7f/cstimer/blob/master/src/js/hardware/moyucube.js
// Keep a signed residual around each detent. A quarter turn is nine increments.
export class Motion {
 reset(){this.offset=new Int8Array(6)}
 constructor(){this.reset()}
 read(data){
  if(!data?.byteLength||1+6*data.getUint8(0)>data.byteLength)throw Error('转动数据不完整')
  const result=[]
  for(let j=0;j<data.getUint8(0);j++){
   const axis=data.getUint8(j*6+5),amount=data.getInt8(j*6+6)
   if(axis>5)throw Error('转动面无效')
   const d=Math.sign(amount)*Math.round(Math.abs(amount)/36)
   const offset=this.offset[axis]+d
   const quarters=Math.round(offset/9)
   this.offset[axis]=offset-quarters*9
   if(quarters)result.push('DLBRFU'[axis]+(quarters<0?"'":""))
  }
  return result
 }
}
function stream(){
 const observers=new Set()
 return {subscribe(fn){observers.add(fn);return {unsubscribe(){observers.delete(fn)}}},
  send(event){observers.forEach(cb=>cb(event))},clear(){observers.clear()}}
}
export async function connectMhc(device,signal){
 let ch,ended=false
 const motion=new Motion(),events={moves:stream(),diagnostics:stream(),connection:stream()}
 const receive=()=>{
  try{for(const move of motion.read(ch.value))events.moves.send({move})}
  catch{events.diagnostics.send({type:'gap'})}
 }
 function disconnect(){
  if(ended)return
  ended=true
  signal.removeEventListener('abort',disconnect)
  device.removeEventListener('gattserverdisconnected',disconnect)
  ch?.removeEventListener('characteristicvaluechanged',receive)
  device.gatt.disconnect()
  events.connection.send({type:'disconnected'})
  for(const x of Object.values(events))x.clear()
 }
 signal.addEventListener('abort',disconnect)
 device.addEventListener('gattserverdisconnected',disconnect)
 const timeout=setTimeout(disconnect,20000)
 try{
  if(signal.aborted)throw Error('已取消')
  const server=await device.gatt.connect()
  if(ended){server.disconnect();throw Error('连接已结束')}
  const service=await server.getPrimaryService(0x1000)
  ch=await service.getCharacteristic(0x1003)
  ch.addEventListener('characteristicvaluechanged',receive)
  await ch.startNotifications()
  if(ended)throw Error('魔方连接已中断')
  return {device,protocol:'MoYu MHC',turnsOnly:true,events,
   commands:{localReset:()=>motion.reset(),disconnect:async()=>disconnect()}}
 }catch(e){disconnect();throw e}
 finally{clearTimeout(timeout)}
}
