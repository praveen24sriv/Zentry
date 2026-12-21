import {useSelector} from "react-redux";
import {Navigate, useLocation} from "react-router-dom";

export default function Protected({children,authentication=true}){
  const signedIn=useSelector(s=>s.auth.status);
  const {pathname,search,state}=useLocation();
  if(signedIn===authentication)return children;
  if(!signedIn)return <Navigate replace to="/login" state={{from:pathname+search}}/>;
  const from=state?.from;
  return <Navigate replace to={typeof from==="string" && /^\/(post\/|edit-post\/|add-post|all-posts)/.test(from)?from:"/"}/>;
}
