import Bookmark from "../components/Bookmark";
import {author,body} from "../appwrite/story";
import {resetFeed} from "../appwrite/feed";
import DOMPurify from "dompurify";
import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import appwriteService from "../appwrite/config";
import { Button, Container } from "../components";
import parse from "html-react-parser";
import { useSelector } from "react-redux";

export default function Post() {
  const [post, setPost] = useState(null);
  const { slug } = useParams();
  const navigate = useNavigate();

  const userData = useSelector((state) => state.auth.userData);

  const isAuthor = post && userData ? (post.userID ?? post.userId) === userData.$id : false;

  const [attempt,retry]=useState(0);
  const [failed,fail]=useState(false);
  const [deleteError,setDeleteError]=useState(false);
  useEffect(()=>{
    let active=true;
    fail(false);
    setPost(null);
    appwriteService.getPost(slug).then(result=>{
      if(!active)return;
      if(result)setPost(result);
      else fail(true);
    });
    return ()=>{active=false};
  },[slug,attempt]);
  useEffect(()=>{
    if(post)document.title=post.title+" · Zentry";
    return ()=>{document.title="Zentry"};
  },[post]);
  if(failed)return <section className="empty"><h2>Story unavailable</h2>
    <p>This story may be private, removed or temporarily unavailable.</p>
    <button onClick={()=>retry(n=>n+1)}>Try again</button><Link to="/">Browse stories</Link></section>;

  const deletePost = () => {
    if (!window.confirm("Delete this story and its cover image?")) return;
    appwriteService.deletePost(post.$id).then(async (status) => {
      if (status) {
        resetFeed(); if(post.featuredImage) await appwriteService.deleteFile(post.featuredImage);
        navigate("/");
      } else setDeleteError(true);
    });
  };

  return post?.$id===slug ? (
    <div className="article">
      <Container>
        {deleteError&&<p role="alert">Couldn’t delete the story. Please retry.</p>}
        <div className="w-full flex justify-center mb-4 relative border rounded-xl p-2">
          {post.featuredImage && <img
            src={appwriteService.getFilePreview(post.featuredImage)}
            alt={post.title}
            className="rounded-xl"
          />}

          {isAuthor && (
            <div className="absolute right-6 top-6">
              <Link to={`/edit-post/${post.$id}`}>
                <Button bgColor="bg-green-500" className="mr-3">
                  Edit
                </Button>
              </Link>
              <Button bgColor="bg-red-500" onClick={deletePost}>
                Delete
              </Button>
            </div>
          )}
        </div>
        <div className="w-full mb-6">
          <h1 className="text-2xl font-bold">{post.title}</h1>
        </div>
        <div className="browser-css">{parse(DOMPurify.sanitize(body(post.content || ""), {USE_PROFILES:{html:true}, FORBID_TAGS:["style","form"], FORBID_ATTR:["style"]}))}</div>
        <div className="byline"><span>Written by <strong>{author(post)}</strong></span>
          {post.status==="active"?<Bookmark key={post.$id+":"+userData?.$id} id={post.$id}/>:<span>Private draft</span>}
        </div>
      </Container>
    </div>
  ) : <div className="article skeleton" role="status" aria-label="Loading story"/>;
}
