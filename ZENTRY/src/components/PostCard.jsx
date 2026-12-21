import {Link} from "react-router-dom";
import api from "../appwrite/config";
export default function PostCard({$id,title,featuredImage,status,$createdAt}){return <Link to={(status==="inactive"?"/edit-post/":"/post/")+$id}>{featuredImage?<img loading="lazy" decoding="async" src={api.getThumbnail(featuredImage)} alt=""/>:<div className="draft-cover">Private draft</div>}<small>{status==="inactive"?"Draft · ":""}{new Date($createdAt).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}</small><h3>{title}</h3></Link>}
