const PROJECT = "india-article-prod";
const API_KEY = "AIzaSyB1_W7-xyqHLeoylcc8y72323uBUHBpqEE";
const SITE = "https://india-article.pages.dev";

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));
}
function valueOf(v) {
  if (!v || typeof v !== "object") return v;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(valueOf);
  if ("mapValue" in v) return fieldsOf(v.mapValue.fields || {});
  return "";
}
function fieldsOf(fields) {
  return Object.fromEntries(Object.entries(fields || {}).map(([k,v]) => [k,valueOf(v)]));
}
function dateText(value) {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("hi-IN", {day:"numeric",month:"long",year:"numeric"});
}
function paragraphHtml(body) {
  return String(body || "").split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
    .map(p => "<p>" + esc(p).replace(/\n/g,"<br>") + "</p>").join("\n");
}
export async function onRequestGet({ params }) {
  const kind = params.kind;
  const id = params.id;
  if (!["news","articles"].includes(kind) || !id || id.includes("/")) {
    return new Response("Not found", {status:404, headers:{"content-type":"text/plain; charset=utf-8"}});
  }
  try {
    const endpoint = "https://firestore.googleapis.com/v1/projects/" + PROJECT +
      "/databases/(default)/documents/" + kind + "/" + encodeURIComponent(id) +
      "?key=" + encodeURIComponent(API_KEY);
    const response = await fetch(endpoint, {headers:{"Accept":"application/json"}});
    if (response.status === 404) return new Response("यह सामग्री उपलब्ध नहीं है।", {status:404,headers:{"content-type":"text/plain; charset=utf-8"}});
    if (!response.ok) throw new Error("Firestore returned " + response.status);
    const doc = await response.json();
    const item = fieldsOf(doc.fields || {});
    if (item.status !== "published") return new Response("यह सामग्री उपलब्ध नहीं है।", {status:404,headers:{"content-type":"text/plain; charset=utf-8"}});
    const title = String(item.title || "India Article");
    const description = String(item.summary || item.body || "India Article पर हिंदी समाचार और विशेष लेख पढ़ें।")
      .replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim().slice(0,160);
    const canonical = SITE + "/story/" + kind + "/" + encodeURIComponent(id);
    const image = String(item.imageUrl || item.imageData || "");
    const published = item.publishedAt || doc.createTime || "";
    const modified = item.updatedAt || published;
    const category = String(item.category || (kind === "news" ? "समाचार" : "विशेष लेख"));
    const keywords = Array.isArray(item.keywords) ? item.keywords.filter(Boolean).join(", ") : String(item.keywords || "");
    const schema = {
      "@context":"https://schema.org",
      "@type":kind === "news" ? "NewsArticle" : "Article",
      "headline":title,
      "description":description,
      "datePublished":published || undefined,
      "dateModified":modified || undefined,
      "articleSection":category,
      "keywords":keywords || undefined,
      "inLanguage":"hi-IN",
      "isAccessibleForFree":true,
      "author":{"@type":"Organization","name":"India Article"},
      "publisher":{"@type":"Organization","name":"India Article"},
      "mainEntityOfPage":{"@type":"WebPage","@id":canonical},
      "image":image ? [image] : undefined,
      "wordCount":String(item.body || "").trim().split(/\s+/).filter(Boolean).length
    };
    const html = `<!doctype html>
<html lang="hi"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | India Article</title>
<meta name="description" content="${esc(description)}">
<meta name="keywords" content="${esc(keywords)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:locale" content="hi_IN"><meta property="og:site_name" content="India Article">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(canonical)}">
${image ? '<meta property="og:image" content="' + esc(image) + '"><meta name="twitter:image" content="' + esc(image) + '">' : ""}
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,"\\u003c")}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-NEG1BXG908"></script>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7130432454387410" crossorigin="anonymous"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-NEG1BXG908');</script>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f7fa;color:#172235;font-family:system-ui,-apple-system,"Noto Sans Devanagari",Arial,sans-serif;line-height:1.8}
header{background:#10233f;color:#fff;padding:20px max(18px,calc((100% - 900px)/2));font-weight:850;font-size:24px}
main{max-width:900px;margin:22px auto;padding:0 16px}.back{color:#a9541b;text-decoration:none;font-weight:700}
article{background:#fff;border:1px solid #e4eaf1;border-radius:16px;padding:clamp(18px,4vw,38px);margin:18px 0 40px}
.category{color:#b65d1b;font-size:13px;font-weight:800}.title{font-size:clamp(27px,5vw,40px);line-height:1.35;color:#10233f;margin:10px 0}
.meta,.caption{color:#7a8798;font-size:13px}.cover{width:100%;height:auto;max-height:480px;object-fit:contain;border-radius:12px;margin:22px 0 4px}
.summary{font-size:18px;color:#4b5b70;font-weight:600;border-left:4px solid #ed8b32;padding-left:14px;margin:22px 0}
.body{font-size:17px;line-height:1.95;overflow-wrap:anywhere}.body p{margin:0 0 18px}
.share a{display:inline-block;background:#168451;color:white;padding:9px 14px;border-radius:8px;text-decoration:none;font-weight:700}
</style></head><body><header>INDIA ARTICLE</header><main><a class="back" href="/">← होमपेज पर वापस जाएँ</a>
<article><div class="category">${esc(category)}</div><h1 class="title">${esc(title)}</h1>
<div class="meta">India Article · ${esc(dateText(published))}</div>
${image ? '<img class="cover" src="' + esc(image) + '" alt="' + esc(item.imageCaption || title) + '">' : ""}
${item.imageCaption ? '<p class="caption">' + esc(item.imageCaption) + '</p>' : ""}
${item.summary ? '<p class="summary">' + esc(item.summary) + '</p>' : ""}
<div class="body">${paragraphHtml(item.body)}</div>
<p class="share"><a href="https://wa.me/?text=${encodeURIComponent(title + " — " + canonical)}" target="_blank" rel="noopener">WhatsApp पर शेयर करें</a></p>
</article></main></body></html>`;
    return new Response(html, {headers:{
      "content-type":"text/html; charset=utf-8",
      "cache-control":"public, max-age=60, s-maxage=300",
      "x-content-type-options":"nosniff"
    }});
  } catch (error) {
    return new Response("सामग्री अभी लोड नहीं हो सकी। कृपया कुछ देर बाद प्रयास करें।", {
      status:503, headers:{"content-type":"text/plain; charset=utf-8","cache-control":"no-store"}
    });
  }
}
