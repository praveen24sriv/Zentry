import {Link,NavLink} from "react-router-dom";
import {useSelector} from "react-redux";
import {PenLine} from "lucide-react";
import Logo from "../Logo";
import LogoutBtn from "./LogoutBtn";
export default function Header(){
 const signed=useSelector(s=>s.auth.status);
 return <header><nav><Link to="/"><Logo/></Link><div className="links">
 <NavLink className="explore" to="/">Explore</NavLink>
 {signed?<><NavLink to="/all-posts">Library</NavLink><LogoutBtn/></>:<Link to="/login">Sign in</Link>}
 <Link className="pill" to={signed?"/add-post":"/signup"}><PenLine size={16}/>{signed?"Write":"Get started"}</Link></div></nav></header>
}
