export async function onRequestPost({ request, env }) {
  const json = (data, status=200) => new Response(JSON.stringify(data), {status, headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
  try {
    if (!env.ARTICLE_MEDIA) return json({error:"R2 bucket binding ARTICLE_MEDIA अभी सेट नहीं है।"},503);
    const auth = request.headers.get("Authorization") || "";
    if (!auth.startsWith("Bearer ")) return json({error:"Admin login आवश्यक है।"},401);
    const idToken = auth.slice(7);
    const verify = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key="+encodeURIComponent(env.FIREBASE_API_KEY), {
      method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({idToken})
    });
    if (!verify.ok) return json({error:"Admin session की पुष्टि नहीं हो सकी। दोबारा Login करें।"},401);
    const identity = await verify.json();
    const account = identity.users && identity.users[0];
    if (!account || account.localId !== env.ADMIN_UID) return json({error:"यह अपलोड केवल अधिकृत Admin कर सकता है।"},403);
    const form = await request.formData();
    const file = form.get("file");
    if (!file || typeof file.arrayBuffer !== "function") return json({error:"फोटो चुनें।"},400);
    const allowed = {"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
    if (!allowed[file.type]) return json({error:"केवल JPG, PNG या WebP फोटो स्वीकार हैं।"},415);
    if (file.size > 5*1024*1024) return json({error:"फोटो 5 MB से छोटी होनी चाहिए।"},413);
    const key = crypto.randomUUID()+"."+allowed[file.type];
    await env.ARTICLE_MEDIA.put(key, await file.arrayBuffer(), {httpMetadata:{contentType:file.type, cacheControl:"public, max-age=31536000, immutable"}});
    return json({url:"/media/"+key});
  } catch (e) { return json({error:"फोटो अपलोड में समस्या हुई।"},500); }
}