export function variants(id){
  return /^cover_[a-z0-9]{20}$/i.test(id)?[id,"thumb_"+id.slice(6)]:[id];
}
export async function compress(file){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>5*1024*1024)
    throw Error("Choose a JPG, PNG or WebP image up to 5 MB.");
  const img=await createImageBitmap(file);
  try{
    if(img.width*img.height>25000000)throw Error("Choose an image under 25 megapixels.");
    const encode=async (edge,quality)=>{
      const scale=Math.min(1,edge/Math.max(img.width,img.height));
      const c=document.createElement("canvas");
      c.width=Math.max(1,Math.round(img.width*scale));
      c.height=Math.max(1,Math.round(img.height*scale));
      const ctx=c.getContext("2d");
      ctx.imageSmoothingQuality="high";
      ctx.drawImage(img,0,0,c.width,c.height);
      const blob=await new Promise(resolve=>c.toBlob(resolve,"image/webp",quality));
      if(blob?.type!=="image/webp")throw Error("WebP encoding is unavailable. Try an updated browser.");
      return new File([blob],"cover.webp",{type:blob.type});
    };
    return [await encode(1600,.82),await encode(560,.75)];
  }finally{img.close()}
}
