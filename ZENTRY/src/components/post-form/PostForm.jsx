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
        content: post?.content || "",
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
    let uploaded;
    let saved = false;
    try {
      if (data.image?.[0]) uploaded = await appwriteService.uploadFile(data.image[0], userId);
      const featuredImage = uploaded?.$id || post?.featuredImage;
      if (!featuredImage) throw Error("Select an image.");
      const values = {...data, userId, featuredImage};
      if (post?.status === "active" && data.status !== "active")
        await appwriteService.setImageAccess(post.featuredImage, userId, "inactive");
      const result = post ? await appwriteService.updatePost(post.$id, values)
        : await appwriteService.createPost(values);
      if (!result) throw Error("Could not save. Check your connection and use a unique slug.");
      saved = true;
      if (data.status === "active") await appwriteService.setImageAccess(featuredImage,userId,data.status);
      if (uploaded && post) await appwriteService.deleteFile(post.featuredImage);
      navigate("/post/" + result.$id);
    } catch (e) {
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
    <form onSubmit={handleSubmit(submit)} className="compose">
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
          defaultValue={post?.content || ""}
        /></React.Suspense>
      </div>
      <div className="w-1/3 px-2">
        <Input
          label="Cover image"
          type="file"
          className="mb-4"
          accept="image/png, image/jpg, image/jpeg, image/gif"
          {...register("image", { required: !post })}
        />
        {post && (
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
        {error && <p role="alert">{error}</p>}
        <Button
          type="submit" disabled={isSubmitting}
          bgColor={post ? "bg-green-500" : undefined}
          className="w-full"
        >
          {isSubmitting ? "Saving…" : watch("status")==="inactive" ? "Save draft" : post ? "Update" : "Publish"}
        </Button>
      </div>
    </form>
  );
}
