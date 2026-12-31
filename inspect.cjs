const fs=require('fs'),ctx={window:{}}
require('vm').runInNewContext(fs.readFileSync('source/alg_list.js','utf8'),ctx,{timeout:3000,contextCodeGeneration:{strings:false,wasm:false}})
module.exports=ctx
if(require.main===module)for(let [k,o] of Object.entries(ctx))console.log(k,Object.values(o).flat().length,Object.keys(o).join('|').slice(0,98),String(Object.values(o)[0]?.[0]).slice(0,46))

