import Cube from './source/cubejs/lib/cube.js'
import './source/cubejs/lib/solve.js'
let initialized=false
self.onmessage=({data:{id,facelets,scramble}})=>{
 try{
  if(!initialized){Cube.initSolver();initialized=true}
  // Solve target^-1 * current to get the moves from current to target.
  const relative=new Cube().move(Cube.inverse(scramble)).multiply(Cube.fromString(facelets))
  self.postMessage({id,path:relative.solve()})
 }catch{self.postMessage({id,path:null})}
}
