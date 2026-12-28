const PROJECT = "india-article-prod";
const API_KEY = "AIzaSyB1_W7-xyqHLeoylcc8y72323uBUHBpqEE";
const BASE = "https://india-article.pages.dev/";

function xmlEscape(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
  }[c]));
}
function dateValue(doc) {
  const f = doc.fields || {};
  const raw = (f.publishedAt && f.publishedAt.timestampValue) ||
              (f.updatedAt && f.updatedAt.timestampValue) ||
              doc.updateTime;
  if (!raw) return "";
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}
async function readCollection(name) {
  const url = new URL(
    "https://firestore.googleapis.com/v1/projects/" + PROJECT +
    "/databases/(default)/documents:runQuery"
  );
  url.searchParams.set("key", API_KEY);
  const response = await fetch(url.toString(), {
    method: "POST",
    headers: {
      "Accept": "application/json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: name }],
        where: {
          fieldFilter: {
            field: { fieldPath: "status" },
            op: "EQUAL",
            value: { stringValue: "published" }
          }
        },
        limit: 1000
      }
    })
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error("Firestore " + name + " returned " + response.status + (detail ? ": " + detail.slice(0, 250) : ""));
  }
  const rows = await response.json();
  return rows.filter(row => row.document).map(row => row.document);
}
export async function onRequestGet() {
  try {
    const [news, articles] = await Promise.all([
      readCollection("news"),
      readCollection("articles")
    ]);
    const urls = [
      { loc: BASE, priority: "1.0", freq: "daily" },
      { loc: BASE + "about.html", priority: "0.5", freq: "monthly" },
      { loc: BASE + "contact.html", priority: "0.5", freq: "monthly" },
      { loc: BASE + "privacy.html", priority: "0.3", freq: "yearly" },
      { loc: BASE + "terms.html", priority: "0.3", freq: "yearly" }
    ];
    for (const [kind, docs] of [["news", news], ["articles", articles]]) {
      for (const doc of docs) {
        const id = doc.name.split("/").pop();
        const loc = BASE + "article.html?kind=" + kind + "&id=" + encodeURIComponent(id);
        urls.push({
          loc,
          priority: kind === "news" ? "0.8" : "0.7",
          freq: "monthly",
          lastmod: dateValue(doc)
        });
      }
    }
    const body = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.map(u => '  <url><loc>' + xmlEscape(u.loc) + '</loc>' +
        (u.lastmod ? '<lastmod>' + u.lastmod + '</lastmod>' : '') +
        '<changefreq>' + u.freq + '</changefreq><priority>' + u.priority + '</priority></url>').join("\n") +
      '\n</urlset>';
    return new Response(body, {
      headers: {
        "content-type": "application/xml; charset=utf-8",
        "cache-control": "public, max-age=300, s-maxage=300"
      }
    });
  } catch (error) {
    return new Response("Sitemap temporarily unavailable: " + error.message, {
      status: 503,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-store"
      }
    });
  }
}
