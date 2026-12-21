// Legacy rows have no display name. Only map the original publisher.
const legacy = { "6b290c390039935c1438": "Praveen Raj Srivastav" };
const marker = /^<!--zentry-author:([A-Za-z0-9+/=]+)-->/;
export function author(post) {
  const encoded = post.content?.match(marker)?.[1];
  if (encoded) {
    try {return new TextDecoder().decode(Uint8Array.from(atob(encoded), c=>c.charCodeAt(0)))} catch { /* older content */ }
  }
  return legacy[post.userID] || "Zentry writer";
}
export function body(html="") {
  return html.replace(marker,"").replace(/&(?:nbsp|#160|#x0*a0);|\u00a0/gi," ");
}
export function signedBody(html,name){
  const bytes=new TextEncoder().encode(name?.trim() || "Zentry writer");
  return "<!--zentry-author:"+btoa(String.fromCharCode(...bytes))+"-->"+body(html);
}
