import { Query } from "appwrite";
import api from "./config";
const pages = new Map();
const requests = new Map();
export function resetFeed() {
  pages.clear();
  requests.clear();
}
export function getPage({user,library,filter,term,cursor}) {
  const key = JSON.stringify([user,library,filter,term,cursor]);
  const hit = pages.get(key);
  if (hit && hit.until > Date.now()) return Promise.resolve(hit.page);
  if (requests.has(key)) return requests.get(key);
  const queries = [
    Query.orderDesc("$createdAt"), Query.limit(10),
    Query.select(["$id","$createdAt","title","featuredImage","status"])
  ];
  if (!library) queries.push(Query.equal("status","active"));
  if (library && filter !== "All") queries.push(Query.equal("userID",user));
  if (library && filter === "Drafts") queries.push(Query.equal("status","inactive"));
  if (term) queries.push(Query.contains("title",term));
  if (cursor) queries.push(Query.cursorAfter(cursor));
  const request = api.getPosts(queries).then(result => {
    if (!result) throw Error("Could not load stories");
    const page = {rows:result.documents.slice(0,9),more:result.documents.length>9};
    if(requests.get(key)===request){
      if(pages.size>=24) pages.delete(pages.keys().next().value);
      pages.set(key,{page,until:Date.now()+30000});
    }
    return page;
  }).finally(()=>{if(requests.get(key)===request)requests.delete(key)});
  requests.set(key,request);
  return request;
}
