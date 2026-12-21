import {useState} from "react";
import {useDispatch,useSelector} from "react-redux";
import {Link} from "react-router-dom";
import {Bookmark as Icon} from "lucide-react";
import auth from "../appwrite/auth";
import {login} from "../store/authSlice";
import {resetFeed} from "../appwrite/feed";

export default function Bookmark({id}){
 const user=useSelector(s=>s.auth.userData);
 const dispatch=useDispatch();
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 const saved=user?.prefs?.savedStories?.includes(id);
 if(!user)return <Link className="bookmark" to="/login"><Icon size={18}/>Sign in to save</Link>;
 async function toggle(){
   setBusy(true);setError("");
   try{
     const prefs=await auth.account.getPrefs();
     const ids=new Set(prefs.savedStories||[]);
     if(saved)ids.delete(id);else ids.add(id);
     const next={...prefs,savedStories:[...ids]};
     await auth.account.updatePrefs(next);
     resetFeed();
     dispatch(login({userData:{...user,prefs:next}}));
   }catch{setError("Couldn’t update bookmarks. Please retry.")}
   finally{setBusy(false)}
 }
 return <div><button type="button" className="bookmark" aria-pressed={!!saved} disabled={busy} onClick={toggle}>
   <Icon size={18} fill={saved?"currentColor":"none"}/>{busy?"Saving…":saved?"Saved":"Save"}</button>
   {error&&<p role="alert">{error}</p>}</div>
}
