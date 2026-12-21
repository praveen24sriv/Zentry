import {useEffect,useState} from "react";
import {useDispatch,useSelector} from "react-redux";
import {Link} from "react-router-dom";
import {Bookmark as Icon,Heart} from "lucide-react";
import {Permission,Query,Role} from "appwrite";
import auth from "../appwrite/auth";
import api from "../appwrite/config";
import conf from "../conf/conf";
import {login} from "../store/authSlice";
import {resetFeed} from "../appwrite/feed";

const table=[conf.appwriteDatabaseId,import.meta.env.VITE_RESPONSES_ID || "6b2957180032f83be3ea"];
const types=["like","save"];

async function total(thread){
  const result=await api.databases.listDocuments(...table,[
    Query.equal("thread",thread),Query.limit(1),Query.select(["$id"])
  ]);
  return result.total;
}

// Anonymous increments and reversals. No account identifiers in public permissions.
async function record(event){
  try {
    await api.databases.createDocument(...table,event.id,{thread:event.thread},[Permission.read(Role.any())]);
  } catch(error) {
    if(error.code!==409) throw error;
  }
}

export default function Bookmark({id,created}){
  const user=useSelector(s=>s.auth.userData);
  const dispatch=useDispatch();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [counts,setCounts]=useState({});
  const [revision,refresh]=useState(0);
  const key=id+":"+created;

  useEffect(()=>{
    let active=true;
    async function load(){
      const entries=await Promise.all(types.map(async type=>{
        const prefix=type+":"+key;
        const [plus,minus]=await Promise.all([total(prefix+"+"),total(prefix+"-")]);
        return [type,Math.max(0,plus-minus)];
      }));
      if(active)setCounts(Object.fromEntries(entries));
    }
    load().catch(()=>{if(active)setError("Counts unavailable.")});
    return ()=>{active=false};
  },[key,revision]);

  async function toggle(type){
    if(busy)return;
    setBusy(true);
    setError("");
    try {
      const prefs=await auth.account.getPrefs();
      if(prefs.pendingCount)await record(prefs.pendingCount);
      const saves=new Set(prefs.savedStories || []);
      const counted=new Set(prefs.countedSaves || []);
      const likes=new Set(prefs.likedStories || []);
      const saving=type==="save";
      const on=saving?saves.has(id):likes.has(key);
      const shouldCount=!saving || !on || counted.has(key);
      if(saving){
        if(on){saves.delete(id);counted.delete(key)}
        else {saves.add(id);counted.add(key)}
      }else if(on) likes.delete(key);
      else likes.add(key);
      const next={...prefs,savedStories:[...saves],countedSaves:[...counted],likedStories:[...likes]};
      delete next.pendingCount;
      if(shouldCount)next.pendingCount={id:crypto.randomUUID(),thread:type+":"+key+(on?"-":"+")};
      await auth.account.updatePrefs(next);
      resetFeed();
      dispatch(login({userData:{...user,prefs:next}}));
      // Replaying the same event on the next action is safe because its ID is unique.
      if(next.pendingCount)await record(next.pendingCount);
      refresh(n=>n+1);
    }catch{setError("Couldn’t sync. Check your connection and refresh.")}
    finally{setBusy(false)}
  }

  return <div className="story-actions">
    {types.map(type=>{
      const saving=type==="save";
      const IconComponent=saving?Icon:Heart;
      const on=saving?user?.prefs?.savedStories?.includes(id):user?.prefs?.likedStories?.includes(key);
      const label=saving?(on?"Unsave":"Save"):(on?"Unlike":"Like");
      const count=counts[type]??"–";
      const content=<><IconComponent size={18} aria-hidden="true" fill={on?"currentColor":"none"}/><span aria-live="polite">{count}</span></>;
      return user?<button key={type} className="bookmark" type="button" disabled={busy}
        aria-pressed={!!on} aria-label={label} title={label} onClick={()=>toggle(type)}>{content}</button>:
        <Link key={type} className="bookmark" to="/login" title={"Sign in to "+type}
          aria-label={count+" "+type+"s. Sign in to "+type}>{content}</Link>;
    })}
    {error && <span role="alert">{error}</span>}
  </div>;
}
