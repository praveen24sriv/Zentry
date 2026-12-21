// Run on a trusted machine with a read-only server key and a private backup destination.
import {mkdir,writeFile,rename} from "node:fs/promises";
import {join,isAbsolute} from "node:path";
import {Query} from "appwrite";
const {APPWRITE_BACKUP_KEY:key,ZENTRY_BACKUP_DIR:dest}=process.env;
if (!key||!dest||!isAbsolute(dest)) throw Error("Set APPWRITE_BACKUP_KEY and absolute ZENTRY_BACKUP_DIR outside the repository.");
const root=join(dest,new Date().toISOString().replaceAll(":","-"));
const pending=root+".partial";
await mkdir(pending,{recursive:true,mode:0o700});
async function get(path){
 const r=await fetch("https://sgp.cloud.appwrite.io/v1"+path,{headers:{"X-Appwrite-Project":"6b2904c60004954ae1e1","X-Appwrite-Key":key},redirect:"error"});
 if(!r.ok)throw Error("Appwrite backup failed: HTTP "+r.status);
 return r;
}
async function list(path,field){
 const items=[];
 for(;;){
  const query=new URLSearchParams();
  const filters=[Query.limit(100),Query.orderAsc("$id")];
  if(items.length)filters.push(Query.cursorAfter(items.at(-1).$id));
  filters.forEach((v,i)=>query.set("queries["+i+"]",v));
  const page=(await (await get(path+"?"+query)).json())[field];
  items.push(...page);
  if(page.length<100)return items;
 }
}
const bucket="/storage/buckets/6b2905be003da7b11905/files";
const posts=await list("/databases/6b2904eb002ebcca1580/collections/6b29050100355b209ce8/documents","documents");
const files=await list(bucket,"files");
await writeFile(join(pending,"manifest.json"),JSON.stringify({posts,files}),{mode:0o600});
for(const file of files){
 if(!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,35}$/.test(file.$id))throw Error("Unexpected file ID");
 const data=await (await get(bucket+"/"+file.$id+"/download")).arrayBuffer();
 if(data.byteLength!==file.sizeOriginal)throw Error("Incomplete file");
 await writeFile(join(pending,"file-"+file.$id),new Uint8Array(data),{mode:0o600});
}
await rename(pending,root);
console.log("Backed up",posts.length,"posts and",files.length,"files");
