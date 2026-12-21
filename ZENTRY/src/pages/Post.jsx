import Responses from "../components/Responses";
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

  useEffect(() => {
    if (slug) {
      appwriteService.getPost(slug).then((post) => {
        if (post) setPost(post);
        else navigate("/");
      });
    } else navigate("/");
  }, [slug, navigate]);

  const deletePost = () => {
    if (!window.confirm("Delete this story and its cover image?")) return;
    appwriteService.deletePost(post.$id).then(async (status) => {
      if (status) {
        resetFeed(); if(post.featuredImage) await appwriteService.deleteFile(post.featuredImage);
        navigate("/");
      }
    });
  };

  return post ? (
    <div className="article">
      <Container>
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
          {post.status==="active"?<Bookmark id={post.$id}/>:<span>Private draft</span>}
        </div>
        {post.status==="active" && <Responses key={post.$id+":"+userData?.$id} post={post} user={userData}/> }
      </Container>
    </div>
  ) : <div className="article skeleton" role="status" aria-label="Loading story"/>;
}
