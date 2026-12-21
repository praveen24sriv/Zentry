import {Functions} from "appwrite";
import api from "./config";
import auth from "./auth";
import store from "../store/store";
import {login} from "../store/authSlice";
import {resetFeed} from "./feed";

const functions=new Functions(api.client);
const id=import.meta.env.VITE_COUNTERS_FUNCTION || "6b295a14001265c3df09";
const inflight=new Map();
let saving=Promise.resolve();

export async function execute(story,account,changes={}){
  const execution=await functions.createExecution(id,JSON.stringify({id:story,account,changes}),false,"/","POST");
  if(execution.responseStatusCode!==200)throw Error("Counter sync failed");
  return JSON.parse(execution.responseBody);
}

// Serialize preference updates across articles so one bookmark cannot replace the next.
async function updateLibrary(story,account,on){
  const current=()=>store.getState().auth.userData;
  if(current()?.$id!==account)throw Error("Account changed");
  const prefs=await auth.account.getPrefs();
  const saved=new Set(prefs.savedStories||[]);
  if(saved.has(story)===on)return;
  if(on)saved.add(story);else saved.delete(story);
  const next={...prefs,savedStories:[...saved]};
  if(current()?.$id!==account)throw Error("Account changed");
  await auth.account.updatePrefs(next);
  if(current()?.$id===account){
    resetFeed();
    store.dispatch(login({userData:{...current(),prefs:next}}));
  }
}

export function commit(story,account,changes){
  const key=account+":"+story;
  const task=(inflight.get(key)||Promise.resolve()).catch(()=>{}).then(async()=>{
    const result=await execute(story,account,changes);
    if("save" in changes){
      saving=saving.catch(()=>{}).then(()=>updateLibrary(story,account,changes.save));
      await saving;
    }
    return result;
  });
  inflight.set(key,task);
  const clear=()=>{if(inflight.get(key)===task)inflight.delete(key)};
  task.then(clear,clear);
  return task;
}
export function pending(story,account){return inflight.get(account+":"+story)}
