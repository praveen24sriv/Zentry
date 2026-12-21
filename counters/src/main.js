import {createHash} from "node:crypto";

const hash = value => createHash("sha256").update(value).digest("hex").slice(0,36);
const db = "/tablesdb/6b2904eb002ebcca1580/tables/";
const stories = db+"6b29050100355b209ce8/rows/";
const responses = db+"6b2957180032f83be3ea/rows";
const types = ["like","save"];

export default async function main({req,res,error}) {
  const env=process.env;
  const headers={"Content-Type":"application/json","X-Appwrite-Project":env.APPWRITE_FUNCTION_PROJECT_ID};
  const jwt=req.headers["x-appwrite-user-jwt"];
  async function request(path,method="GET",body,identity=false){
    const auth=identity?(jwt?{"X-Appwrite-JWT":jwt}:{}):{"X-Appwrite-Key":req.headers["x-appwrite-key"]};
    const r=await fetch(env.APPWRITE_FUNCTION_API_ENDPOINT+path,{
      headers:{...headers,...auth}, method, body:body && JSON.stringify(body),signal:AbortSignal.timeout(6000)
    });
    if(!r.ok)throw Object.assign(new Error("Appwrite request failed"),{status:r.status});
    return r.status===204?null:r.json();
  }
  try {
    const input=req.bodyJson || {};
    const {id,changes={},account}=input;
    if(typeof id!=="string" || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(id) ||
      !changes || typeof changes!=="object" || Array.isArray(changes) ||
      Object.keys(changes).some(k=>!types.includes(k)||typeof changes[k]!=="boolean"))
      return res.json({error:"Invalid request"},400);
    const writing=Object.keys(changes).length>0;
    if((writing || account) && !jwt)return res.json({error:"Sign in required"},401);
    // Read the story without admin privileges. Never accept a client-supplied identity.
    const [post,user]=await Promise.all([request(stories+id+"?queries%5B%5D="+encodeURIComponent(JSON.stringify({method:"select",values:["status","$createdAt"]})),"GET",null,true),
      jwt?request("/account","GET",null,true):null]);
    if(post.status!=="active")return res.json({error:"Unavailable"},404);
    if((writing||account) && (!user || user.$id!==account))return res.json({error:"Account changed"},403);
    const result={};
    await Promise.all(types.map(async type=>{
      const thread=[type,id,post.$createdAt].join(":");
      const rowId=user && hash(JSON.stringify([user.$id,thread]));
      const path=responses+"/"+rowId;
      let on=false;
      if(user){
        if(type in changes){
          on=changes[type];
          try{
            if(on)await request(responses,"POST",{rowId,data:{thread},permissions:[]});
            else await request(path,"DELETE");
          }catch(e){
            if(e.status!==(on?409:404))throw e;
          }
        }else{
          try{await request(path);on=true}catch(e){if(e.status!==404)throw e}
        }
      }
      const params=new URLSearchParams();
      for(const q of [{method:"equal",attribute:"thread",values:[thread]},{method:"limit",values:[1]},{method:"select",values:["$id"]}])
        params.append("queries[]",JSON.stringify(q));
      const page=await request(responses+"?"+params);
      result[type]={on,count:page.total};
    }));
    return res.json(result);
  }catch(e){
    error("Counter request failed: "+(e.status||"invalid or unavailable"));
    return res.json({error:"Unavailable"},e.status===401?401:503);
  }
}
