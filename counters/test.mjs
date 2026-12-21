import run from "./src/main.js";
import assert from "node:assert/strict";
const rows=new Map();
process.env.APPWRITE_FUNCTION_API_ENDPOINT="https://example.org";
global.fetch=async (url,opts)=>{
  const u=new URL(url),id=u.pathname.split("/").pop();
  const send=(obj,status=200)=>new Response(JSON.stringify(obj),{status});
  if(id==="account")return send({$id:opts.headers["X-Appwrite-JWT"]});
  if(id==="story")return send({status:"active",$createdAt:"now"});
  if(opts.method==="POST"){
    const {rowId,data}=JSON.parse(opts.body);
    if(rows.has(rowId))return send({},409);
    rows.set(rowId,data);return send(data);
  }
  if(opts.method==="DELETE")return send({},rows.delete(id)?200:404);
  if(id==="rows")return send({total:[...rows.values()].filter(x=>x.thread===JSON.parse(u.searchParams.get("queries[]")).values[0]).length});
  return send({},rows.has(id)?200:404);
};
const call=(jwt,changes,account=jwt)=>run({req:{headers:{"x-appwrite-user-jwt":jwt},bodyJson:{id:"story",changes,account}},res:{json:(x,status)=>status||x},error:console.error});
assert.equal(await call(null,{like:true}),401);
assert.equal(await call("A",{like:true},"B"),403);
await Promise.all(Array.from({length:10},()=>call("A",{like:true})));
assert.equal(rows.size,1);
assert.equal((await call("B",{like:true,save:true})).like.count,2);
await call("A",{like:false});
await call("A",{like:false});
assert.equal((await call()).like.count,1);
assert.equal((await call("B")).save.on,true);
console.log("Auth, concurrency, duplicate writes, combined update and undo passed");
