import {resetFeed} from "../../appwrite/feed";
import {useState} from "react";
import {useDispatch} from "react-redux";
import authService from "../../appwrite/auth";
import {logout} from "../../store/authSlice";

export default function LogoutBtn(){
  const dispatch=useDispatch();
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  async function signOut(){
    setBusy(true);
    setFailed(false);
    try{
      await authService.logout();
      resetFeed();
      dispatch(logout());
    }catch{
      setFailed(true);
      setBusy(false);
    }
  }
  return <><button type="button" disabled={busy} onClick={signOut}>{busy?"Signing out…":"Sign out"}</button>
    {failed&&<p role="alert">Sign out failed. Please retry.</p>}</>;
}
