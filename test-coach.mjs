import assert from 'node:assert/strict'
import {purpose,detail} from './purpose.mjs'
import {plan,timing,phase,cue,instructions} from './finger.mjs'
import {moveInfo,setup,tokens,rotate,at,slots,move} from './cube.mjs'
import lib from './library.json' with {type:'json'}
let n=0,total=0,twice=0,cases=0,types=new Set()
for(let [k,rows] of Object.entries(lib)){
 const seen=new Set()
 for (const r of rows){
 for (let a of [r.a,...r.alt||[]]){
 let seq=tokens(a),usage=purpose({...r,k},setup(a)),steps=plan(seq)
 if(a===r.a){cases++;seen.add(JSON.stringify(usage))}
 assert.ok(usage.title&&usage.when&&usage.after&&usage.guide.length,r.n)
 assert.doesNotMatch(detail(usage),/undefined|NaN|null/)
 assert.equal(seq.length,steps.length)
 for(let m of steps){
 total++;types.add(m.token)
 let {match,i,angle}=moveInfo(m.token),anim=angle*(m.reverse?-1:1)
 assert(m.beats.length>0&&m.beats.length<=2)
 assert.equal(Math.sign(anim),Math.sign(moveInfo(m.token[0]).angle)*m.sign)
 if(m.beats.length===2){
 twice++
 assert(m.token.endsWith('2'))
 assert.notEqual(m.beats[0].name,m.beats[1].name)
 assert.equal(phase(m,timing(m,.38)).part,0)
 assert.equal(phase(m,timing(m,.68)).part,1)
 }
 assert.doesNotMatch(instructions(m),/undefined/)
 for(let b of m.beats){
 let ref=b.ref.slice();ref[i]=Math.max(-1,Math.min(1,Math.round(ref[i])))
 assert(match(ref),m.token+' '+b.name)
 assert(b.action&&b.name)
 assert.deepEqual(rotate(ref,i,anim).map(x=>Math.round(x)+0),rotate(ref,i,angle).map(x=>Math.round(x)+0))
 }
 }
 n++
 }
 }
 assert.equal(rows.length,seen.size,k)
 console.log(k,rows.length,'independent descriptions',seen.size)
}
for(let c of 'URFDLBMESurfdlbxyz')for(let postfix of ['',"'",'2']){const m=plan([c+postfix])[0];assert(m);assert.doesNotMatch(cue(m),/undefined/)}
let t=plan(tokens(lib.PLL[0].a)),h=plan(tokens(lib.PLL[5].a))
assert.equal(t[1].beats[0].name,'右食指')
assert.equal(t[3].beats[0].name,'左食指')
assert.equal(t.at(-1).beats[0].name,'右拇指')
assert.deepEqual(h[0].beats.map(b=>b.name),['右无名指','右中指'])
assert.deepEqual(h[3].beats.map(b=>b.name),['左食指','左中指'])
console.log({n,total,twice,cases,moves:types.size})
