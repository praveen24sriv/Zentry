import {useState} from "react";
import {Query} from "appwrite";
import api from "../appwrite/config";
export default function Export({uid}){
 const [state,set]=useState("");
 async function download(){
  set("Preparing…");
  try {
    const stories=[];
    let page;
    do{
      const queries=[Query.equal("userID",uid),Query.limit(50),Query.orderAsc("$id")];
      if(stories.length)queries.push(Query.cursorAfter(stories.at(-1).$id));
      page=await api.getPosts(queries);
      if(!page)throw Error();
      stories.push(...page.documents);
    }while(page.documents.length===50);
    const url=URL.createObjectURL(new Blob([JSON.stringify({exportedAt:new Date(),stories},null,2)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="zentry-stories.json";a.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
    set("");
  }catch{set("Retry export")}
 }
 return <button type="button" className="download" disabled={state==="Preparing…"} onClick={download}>{state||"Export my stories"}</button>
}
