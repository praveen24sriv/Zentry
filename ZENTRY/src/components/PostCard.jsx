import {Link} from "react-router-dom";
import api from "../appwrite/config";
export default function PostCard({$id,title,featuredImage,status,$createdAt}){return <Link to={"/post/"+$id}><img loading="lazy" decoding="async" src={api.getThumbnail(featuredImage)} alt=""/><small>{status==="inactive"?"Draft · ":""}{new Date($createdAt).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}</small><h3>{title}</h3></Link>}
