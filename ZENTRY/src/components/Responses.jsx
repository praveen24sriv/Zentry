import {useEffect, useState} from "react";
import {Link} from "react-router-dom";
import {Heart} from "lucide-react";
import {ID, Permission, Query, Role} from "appwrite";
import conf from "../conf/conf";
import service from "../appwrite/config";

const db = service.databases;
const table = [conf.appwriteDatabaseId, import.meta.env.VITE_RESPONSES_ID || "6b2957180032f83be3ea"];
const pageSize = 10;
const removeAccess = uid => Permission.delete(Role.user(uid));

async function likeId(thread, uid) {
  const data = new TextEncoder().encode(JSON.stringify([thread, uid]));
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return Array.from(hash.slice(0,16), byte => byte.toString(16).padStart(2,"0")).join("");
}

function unpack(row) {
  try {
    const {name, text} = JSON.parse(row.payload);
    if (typeof text === "string" && typeof name === "string")
      return {name:name.slice(0,80), text:text.slice(0,1000)};
  } catch { /* Ignore malformed public rows. */ }
  return null;
}

export default function Responses({post, user}) {
  const uid = user?.$id;
  const owner = post.userID ?? post.userId;
  const key = post.$id + ":" + post.$createdAt;
  const likes = "like:" + key, comments = "comment:" + key;
  const [heart, setHeart] = useState(null);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      const id = uid ? await likeId(likes,uid) : null;
      const [count, mine, page] = await Promise.all([
        db.listDocuments(...table,[Query.equal("thread",likes),Query.limit(1),Query.select(["$id"])]),
        id ? db.listDocuments(...table,[Query.equal("$id",id),Query.limit(1)]) : null,
        db.listDocuments(...table,[Query.equal("thread",comments),Query.orderDesc("$createdAt"),Query.limit(pageSize)])
      ]);
      if (!active) return;
      setHeart({id, liked:!!mine?.documents.length, count:count.total});
      setRows(page.documents);
      setTotal(page.total);
    }
    load().catch(()=>{if(active)setError("Couldn’t load responses.")});
    return ()=>{active=false};
  },[likes,comments,uid,retry]);

  async function run(action) {
    if (busy) return;
    setBusy(true);
    setError("");
    try { await action() }
    catch { setError("Couldn’t update responses. Refresh the list and try again.") }
    finally { setBusy(false) }
  }

  async function toggle() {
    if (heart.liked) await db.deleteDocument(...table,heart.id);
    else await db.createDocument(...table,heart.id,{thread:likes},[Permission.read(Role.any()),removeAccess(uid)]);
    setHeart({...heart,liked:!heart.liked,count:Math.max(0,heart.count+(heart.liked?-1:1))});
  }

  async function submit() {
    const text = draft.trim();
    if (!text) return;
    const permissions = [Permission.read(Role.any()),removeAccess(uid)];
    if (owner && owner !== uid) permissions.push(removeAccess(owner));
    const payload = JSON.stringify({name:user.name?.trim() || "Reader",text});
    const row = await db.createDocument(...table,ID.unique(),{thread:comments,payload},permissions);
    setRows([row,...rows]);
    setTotal(total+1);
    setDraft("");
  }

  async function more() {
    const page = await db.listDocuments(...table,[Query.equal("thread",comments),
      Query.orderDesc("$createdAt"),Query.cursorAfter(rows.at(-1).$id),Query.limit(pageSize)]);
    setRows([...rows,...page.documents]);
    setTotal(page.documents.length ? page.total : rows.length);
  }

  async function remove(id) {
    if (!window.confirm("Delete this comment?")) return;
    await db.deleteDocument(...table,id);
    setRows(rows.filter(row=>row.$id!==id));
    setTotal(total-1);
    if(rows.length===1 && total>1) setRetry(r=>r+1);
  }

  const icon = <><Heart size={19} fill={heart?.liked?"currentColor":"none"}/>{heart?.count}</>;
  return <section className="responses" aria-label="Reader responses">
    {error && <p role="alert">{error} <button disabled={busy} onClick={()=>{setError("");setHeart(null);setRetry(r=>r+1)}}>Refresh</button></p>}
    {heart && <>
      <header>
        <h2>Comments <small>{total}</small></h2>
        {uid ? <button disabled={busy} aria-label={heart.liked?"Unlike":"Like"} aria-pressed={heart.liked}
          onClick={()=>run(toggle)}>{icon}</button> : <Link aria-label={heart.count+" likes. Sign in to like"} to="/login">{icon}</Link>}
      </header>
      {uid ? <form onSubmit={e=>{e.preventDefault();run(submit)}}>
        <textarea aria-label="Comment" rows={3} maxLength={1000} placeholder="Share your thoughts…"
          disabled={busy} value={draft} onChange={e=>setDraft(e.target.value)}/>
        <button type="submit" disabled={busy || !draft.trim()}>Post comment</button>
      </form> : <p><Link to="/login">Sign in</Link> to like or comment.</p>}
      {rows.map(row=>{
        const comment=unpack(row);
        const canDelete=uid && row.$permissions?.includes(removeAccess(uid));
        return <div className="response" key={row.$id}>
          <strong>{comment?.name || "Reader"}</strong> <time dateTime={row.$createdAt}>{new Date(row.$createdAt).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"})}</time>
          <p>{comment?.text || "Comment unavailable"}</p>
          {canDelete && <button disabled={busy} onClick={()=>run(()=>remove(row.$id))}>Delete comment</button>}
        </div>
      })}
      {rows.length>0 && rows.length<total && <button disabled={busy} onClick={()=>run(more)}>More comments</button>}
    </>}
  </section>;
}
