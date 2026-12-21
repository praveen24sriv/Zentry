import {Link} from "react-router-dom";
import Logo from "../Logo";
export default function Footer(){return <footer><Link to="/"><Logo/></Link><span>© {new Date().getFullYear()} Praveen Raj Srivastav</span></footer>}
