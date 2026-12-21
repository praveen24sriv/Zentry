import {useState,useEffect} from "react";
import {Link} from "react-router-dom";
import {useSelector} from "react-redux";
import {ArrowUpRight, Search, Feather} from "lucide-react";
import {Query} from "appwrite";
import api from "../appwrite/config";
import PostCard from "../components/PostCard";
export default function Home({library=false}){
 const [posts,set]=useState(null),[q,search]=useState(""),[filter,choose]=useState("All"),[attempt,retry]=useState(0);
 const user=useSelector(s=>s.auth.userData);
 const write=user?"/add-post":"/signup";
 useEffect(()=>{let alive=true;set(null);(async()=>{
 let all=[],page;
 do{const queries=[Query.orderDesc("$createdAt"),Query.limit(100)];
 if(!library)queries.push(Query.equal("status","active"));
 if(all.length)queries.push(Query.cursorAfter(all.at(-1).$id));
 page=await api.getPosts(queries);if(!alive)return;if(!page)return set(false);all.push(...page.documents)}while(page.documents.length===100);
 set(all)})();return()=>{alive=false}},[library,attempt]);
 const visible=(posts||[]).filter(p=>p.title?.toLowerCase().includes(q.trim().toLowerCase())&&(!library||filter==="All"||(p.userID===user?.$id&&(filter==="My stories"||p.status==="inactive"))));
 return <>
 {!library&&<section className="hero"><div><h1>Room for<br/><em>thought.</em></h1><p>Read independent stories and share your own.</p><Link className="action" to={write}>Start writing <ArrowUpRight size={19}/></Link></div></section>}
 <section className="feed"><div className="bar"><h2>{library?"Library":"Latest stories"}</h2><label className="search"><Search size={17}/><input type="search" placeholder="Search stories" aria-label="Search stories" value={q} onChange={e=>search(e.target.value)}/></label></div>
 {library&&<div className="filters">{["All","My stories","Drafts"].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>choose(f)}>{f}</button>)}</div>}
 {posts===null?<p role="status">Loading stories…</p>:posts===false?<button onClick={()=>retry(attempt+1)}>Couldn’t load stories. Retry</button>:visible.length?<div className="stories">{visible.map(p=><PostCard key={p.$id} {...p}/>)}</div>:<div className="empty"><Feather size={32} strokeWidth={1.3}/><h3>{q?"No matching stories":filter==="Drafts"?"No drafts yet":"No stories yet"}</h3>{q?<button onClick={()=>search("")}>Clear search</button>:<Link to={write}>Write {posts.length?"a":"the first"} story <ArrowUpRight size={16}/></Link>}</div>}</section></>
}
