import {useState,useEffect} from "react";
import {Link,useSearchParams} from "react-router-dom";
import {useSelector} from "react-redux";
import {ArrowUpRight, Search, Feather} from "lucide-react";
import {getPage} from "../appwrite/feed";

import PostCard from "../components/PostCard";
export default function Home({library=false}){
 const [posts,set]=useState(null),[q,search]=useState(""),[attempt,retry]=useState(0);
 const [params,setParams]=useSearchParams();
 const tabs=["All","My stories","Drafts","Saved"];
 const filter=library&&tabs.includes(params.get("tab"))?params.get("tab"):"All";
 const choose=f=>{search("");setTerm("");setParams({tab:f})};
 const user=useSelector(s=>s.auth.userData);
 const saved=filter==="Saved"?user?.prefs?.savedStories:undefined;
 const write=user?"/add-post":"/signup";
 const [term,setTerm]=useState(""),[cursor,next]=useState(""),[more,setMore]=useState(false),[busy,setBusy]=useState(false),[failed,fail]=useState(false);
 const uid=library?user?.$id:"public";
 useEffect(()=>{
   const timer=setTimeout(()=>{next("");setTerm(q.trim())},300);
   return ()=>clearTimeout(timer);
 },[q]);
 useEffect(()=>{
   let active=true;
   setBusy(true);fail(false);
   if(!cursor)set(null);
   getPage({user:uid,library,filter,term,cursor,saved}).then(({rows,more})=>{
     if(!active)return;
     set(prev=>cursor?[...(prev||[]),...rows]:rows);
     setMore(more);
   }).catch(()=>{if(active)fail(true)}).finally(()=>{if(active)setBusy(false)});
   return ()=>{active=false};
 },[uid,library,filter,term,cursor,attempt,saved]);
 const visible=posts||[];
 return <>
 {!library&&<section className="hero"><div><h1>Room for<br/><em>thought.</em></h1><p>Read independent stories and share your own.</p><Link className="action" to={write}>Start writing <ArrowUpRight size={19}/></Link></div></section>}
 <section className="feed"><div className="bar"><h2>{library?"Library":"Latest stories"}</h2><label className="search"><Search size={17}/><input type="search" placeholder="Search stories" aria-label="Search stories" value={q} onChange={e=>search(e.target.value)}/></label></div>
 {library&&<div className="filters">{tabs.map(f=><button key={f} aria-pressed={filter===f} onClick={()=>{next("");choose(f)}}>{f}</button>)}</div>}
 {posts===null?(failed?null:<div className="stories" role="status" aria-label="Loading stories">{[1,2,3].map(i=><div key={i} className="skeleton"/>)}</div>):visible.length?<div className="stories">{visible.map(p=><PostCard key={p.$id} {...p}/>)}</div>:<div className="empty"><Feather size={32} strokeWidth={1.3}/><h3>{q?"No matching stories":filter==="Saved"?"No saved stories yet":filter==="Drafts"?"No drafts yet":"No stories yet"}</h3>{q?<button onClick={()=>search("")}>Clear search</button>:filter==="Saved"?<Link to="/">Explore stories</Link>:<Link to={write}>Write {posts.length?"a":"the first"} story <ArrowUpRight size={16}/></Link>}</div>}
 {failed?<button className="more" onClick={()=>retry(attempt+1)}>Couldn’t load stories. Retry</button>:more&&visible.length>0&&<button className="more" disabled={busy||term!==q.trim()} onClick={()=>next(visible.at(-1).$id)}>{busy?"Loading…":"Load more"}</button>}
 </section></>
}
