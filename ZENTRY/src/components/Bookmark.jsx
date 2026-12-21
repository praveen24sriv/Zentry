import {useEffect,useState} from "react";
import {useSelector} from "react-redux";
import {Link} from "react-router-dom";
import {Bookmark as Icon,Heart} from "lucide-react";
import {execute,commit,pending} from "../appwrite/reactions";

const types=["like","save"];

export default function Bookmark({id}){
  const user=useSelector(s=>s.auth.userData);
  const account=user?.$id;
  const [state,setState]=useState(null);
  const [error,setError]=useState("");
  const [attempt,retry]=useState(0);

  useEffect(()=>{
    let active=true,timer,sending=false,base,desired={},dirty={},failed=false;
    const key="zentry:batch:"+account+":"+id;
    function persist(){
      try{
        if(Object.keys(dirty).length)sessionStorage.setItem(key,JSON.stringify(dirty));
        else sessionStorage.removeItem(key);
      }catch{ /* In-memory batching still works without storage. */ }
    }
    function paint(){
      if(!active)return;
      const counts={};
      for(const type of types){
        counts[type]=Math.max(0,base[type].count+Number(desired[type])-Number(base[type].on));
      }
      setState({counts,selected:{...desired},toggle});
    }
    function toggle(type){
      if(!active || failed)return;
      desired[type]=!desired[type];
      if(!sending && desired[type]===base[type].on)delete dirty[type];
      else dirty[type]=desired[type];
      persist();
      paint();
      clearTimeout(timer);
      timer=setTimeout(flush,800);
    }
    async function flush(){
      clearTimeout(timer);
      if(!base || sending || !Object.keys(dirty).length)return;
      sending=true;
      const sent={...dirty};
      try{
        const result=await commit(id,account,sent);
        base=result;
        for(const type of types){
          if(!(type in dirty))desired[type]=base[type].on;
          if(desired[type]===base[type].on)delete dirty[type];
        }
        persist();
        paint();
      }catch{
        failed=true;
        if(active)setError("Changes haven’t synced.");
      }finally{
        sending=false;
        if(!failed && Object.keys(dirty).length)timer=setTimeout(flush,active?800:0);
      }
    }
    async function load(){
      setError("");
      const data=await (pending(id,account)||execute(id,account));
      if(!active)return;
      base=data;
      // Keep pre-rollout bookmarks without counting them as new saves.
      if(user?.prefs?.savedStories?.includes(id))base.save.on=true;
      desired={like:base.like.on,save:base.save.on};
      if(account){
        try{
          const stored=JSON.parse(sessionStorage.getItem(key));
          for(const type of types)if(typeof stored?.[type]==="boolean")desired[type]=dirty[type]=stored[type];
        }catch{ /* no pending selections */ }
      }
      paint();
      if(Object.keys(dirty).length)flush();
    }
    const hide=()=>{if(document.hidden)flush()};
    const focus=()=>{if(active && base && !sending && !failed && !Object.keys(dirty).length){setState(null);retry(n=>n+1)}};
    load().catch(()=>{if(active)setError("Counts unavailable.")});
    document.addEventListener("visibilitychange",hide);
    window.addEventListener("pagehide",flush);
    window.addEventListener("focus",focus);
    return ()=>{
      active=false;
      document.removeEventListener("visibilitychange",hide);
      window.removeEventListener("pagehide",flush);
      window.removeEventListener("focus",focus);
      if(!failed)flush();
    };
  },[id,account,attempt]);

  if(error)return <span role="alert">{error} <button onClick={()=>{setState(null);retry(n=>n+1)}}>Retry</button></span>;
  if(!state)return <span className="story-actions" aria-label="Loading reactions"><Heart size={18}/> <Icon size={18}/></span>;
  const {counts,selected,toggle}=state;
  return <div className="story-actions">
    {types.map(type=>{
      const saving=type==="save";
      const IconComponent=saving?Icon:Heart;
      const on=selected[type];
      const label=saving?(on?"Unsave":"Save"):(on?"Unlike":"Like");
      const count=counts[type]??"–";
      const content=<><IconComponent size={18} aria-hidden="true" fill={on?"currentColor":"none"}/><span aria-live="polite">{count}</span></>;
      return user?<button key={type} className="bookmark" type="button"
        aria-pressed={!!on} aria-label={label} title={label} onClick={()=>toggle(type)}>{content}</button>:
        <Link key={type} className="bookmark" to="/login" state={{from:"/post/"+id}} title={"Sign in to "+type}
          aria-label={count+" "+type+"s. Sign in to "+type}>{content}</Link>;
    })}
  </div>;
}
