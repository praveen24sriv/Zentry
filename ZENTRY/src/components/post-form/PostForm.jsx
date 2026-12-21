import {body,signedBody} from "../../appwrite/story";
import VerifyPrompt from "../Verify";
import auth from "../../appwrite/auth";
import {Query} from "appwrite";
import {resetFeed} from "../../appwrite/feed";
import React, { useCallback } from "react";
import { useForm } from "react-hook-form";
import { Button, Input, RTE, Select } from "..";
import appwriteService from "../../appwrite/config";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

export default function PostForm({ post }) {
  const { register, handleSubmit, watch, setValue, control, formState: {isSubmitting} } =
    useForm({
      defaultValues: {
        title: post?.title || "",
        slug: post?.$id || "",
        content: body(post?.content || ""),
        status: post?.status || "active",
      },
    });

  const navigate = useNavigate();
  const userData = useSelector((state) => state.auth.userData);

  const [error, setError] = React.useState("");
  const submit = async (data) => {
    setError("");
    const userId = userData?.$id;
    if (!userId || (post && post.userID !== userId)) return setError("Author access required.");
    if (!data.title.trim() || !data.slug || (data.status==="active" && !body(data.content).replace(/<[^>]+>/g,"").trim())) return setError("Add a title, URL and story text.");
    if (!post && data.status==="active" && Date.now()-Number(localStorage.getItem("zentry-last-"+userId))<30000)
      return setError("Please wait 30 seconds between new stories.");
    let uploaded;
    let saved = false;
    try {
      if (data.status==="active" && !userData.emailVerification && !(await auth.getCurrentUser())?.emailVerification)
        return setError("Confirm your email to publish, or select Private draft.");
      if (!post) {
        const recent = await appwriteService.getPosts([Query.equal("userID",userId),
          Query.greaterThan("$createdAt", new Date(Date.now()-86400000).toISOString()),
          Query.select(["$id"]),Query.limit(10)]);
        if (!recent) return setError("Could not check your posting limit. Try again.");
        if (recent.documents.length>=10)return setError("Limit reached: 10 new stories in 24 hours.");
      }
      if (data.image?.[0]) uploaded = await appwriteService.uploadFile(data.image[0], userId);
      const featuredImage = uploaded?.$id || post?.featuredImage || "";
      if (!featuredImage && data.status==="active") throw Error("Select an image.");
      const values = {...data, content:signedBody(data.content,userData.name), userId, featuredImage};
      if (post?.status === "active" && data.status !== "active")
        await appwriteService.setImageAccess(post.featuredImage, userId, "inactive");
      const result = post ? await appwriteService.updatePost(post.$id, values)
        : await appwriteService.createPost(values);
      if (!result) throw Error("Could not save. Check your connection and use a unique slug.");
      saved = true;
      resetFeed();
      if(!post && data.status==="active")localStorage.setItem("zentry-last-"+userId,String(Date.now()));
      if (data.status === "active") await appwriteService.setImageAccess(featuredImage,userId,data.status);
      if (uploaded && post?.featuredImage) await appwriteService.deleteFile(post.featuredImage);
      navigate(data.status==="inactive"?"/all-posts?tab=Drafts":"/post/" + result.$id);
    } catch (e) {
      if(!saved && post?.status==="active" && data.status!=="active")
        await appwriteService.setImageAccess(post.featuredImage,userId,"active").catch(()=>{});
      if (uploaded && !saved) await appwriteService.deleteFile(uploaded.$id);
      setError(saved ? "Post saved. Reopen it to retry image publishing." : e.message);
    }
  };

  const slugTransform = useCallback((value) => {
    if (value && typeof value === "string")
      return value
        .trim()
        .toLowerCase()
        .replace(/[^a-zA-Z\d\s]+/g, "-")
        .replace(/\s/g, "-").replace(/^-+/, "").slice(0,36);

    return "";
  }, []);

  React.useEffect(() => {
    const subscription = watch((value, { name }) => {
      if (!post && name === "title") {
        setValue("slug", slugTransform(value.title), { shouldValidate: true });
      }
    });

    return () => subscription.unsubscribe();
  }, [watch, slugTransform, setValue, post]);

  return (
    <form onSubmit={handleSubmit(submit,()=>setError("Add a title, a valid URL."))} className="compose">
      <div className="w-2/3 px-2">
        <Input
          label={post?"Edit story":"New story"}
          placeholder="Story title"
          className="mb-4"
          {...register("title", { required: true })}
        />
        <Input
          label="Story URL"
          placeholder="Slug" readOnly={!!post}
          className="mb-4"
          {...register("slug", { required: true })}
          onInput={(e) => {
            setValue("slug", slugTransform(e.currentTarget.value), {
              shouldValidate: true,
            });
          }}
        />
        <React.Suspense fallback={<p>Loading editor…</p>}><RTE
          label="Story"
          name="content"
          control={control}
          defaultValue={body(post?.content || "")}
        /></React.Suspense>
      </div>
      <div className="w-1/3 px-2">
        <Input
          label="Cover image · JPG, PNG or WebP, up to 5 MB"
          type="file"
          className="mb-4"
          accept="image/png,image/jpeg,image/webp"
          {...register("image", { required: false })}
        />
        {post?.featuredImage && (
          <div className="w-full mb-4">
            <img
              src={appwriteService.getFilePreview(post.featuredImage)}
              alt={post.title}
              className="rounded-lg"
            />
          </div>
        )}
        <Select
          options={["active", "inactive"]}
          label="Status"
          className="mb-4"
          {...register("status", { required: true })}
        />
        {watch("status")==="active"&&!userData?.emailVerification&&<VerifyPrompt/>}
        {error && <p role="alert">{error}</p>}
        <Button
          type="submit" disabled={isSubmitting}
          bgColor={post ? "bg-green-500" : undefined}
          className="w-full"
        >
          {isSubmitting ? "Saving…" : watch("status")==="inactive" ? "Save draft" : post ? "Update" : "Publish"}
        </Button>
        {post?.status==="inactive" && <button className="more" type="button" disabled={isSubmitting} onClick={async()=>{
          if(!window.confirm("Delete this private draft?"))return;
          if(!await appwriteService.deletePost(post.$id))return setError("Could not delete draft.");
          resetFeed();
          if(post.featuredImage)await appwriteService.deleteFile(post.featuredImage);
          navigate("/all-posts?tab=Drafts",{replace:true});
        }}>Delete draft</button>}
      </div>
    </form>
  );
}
