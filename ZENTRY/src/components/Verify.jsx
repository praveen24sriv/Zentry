import {useEffect,useState,useRef} from "react";
import {Link} from "react-router-dom";
import auth from "../appwrite/auth";
import {useDispatch} from "react-redux";
import {login} from "../store/authSlice";

export function VerifyEmail(){
  const [message,set]=useState("Confirming your email…");
  const started=useRef(false);
  const dispatch=useDispatch();
  useEffect(()=>{
    if(started.current)return;
    started.current=true;
    const q=new URLSearchParams(location.search);
    history.replaceState(history.state,"","/verify");
    if(!q.get("userId")||!q.get("secret")){set("Open the verification link in your email.");return}
    auth.account.updateVerification(q.get("userId"),q.get("secret")).then(async()=>{
      set("Email confirmed. You can return to the editor and publish.");
      const userData=await auth.getCurrentUser().catch(()=>null);
      if(userData)dispatch(login({userData}));
    }).catch(()=>set("This link is invalid or expired. Request another from the editor."));
  },[dispatch]);
  return <section className="verify-page"><h2>Email verification</h2><p role="status">{message}</p><Link to="/">Return home</Link></section>
}

export default function VerifyPrompt(){
 const [busy,setBusy]=useState(false),[message,set]=useState("");
 async function send(){
   setBusy(true);
   try{
     await auth.account.createVerification(location.origin+"/verify");
     set("Check your inbox. After confirming, return here and press Publish again.");
   }catch{set("Couldn’t send verification. Try again later or save a draft.")}
   finally{setBusy(false)}
 }
 return <div className="verify">Verify your email before publishing. You can save private drafts anytime.
 <button type="button" disabled={busy} onClick={send}>{busy?"Sending…":"Send verification link"}</button>
 <p role="status">{message}</p></div>
}
