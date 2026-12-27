# India Article — Cloudflare R2 setup

This project uses Cloudflare Pages Functions for secure Admin-only photo uploads.

## One-time Cloudflare setup
1. In Cloudflare Dashboard, open **R2 Object Storage** and create a bucket named `india-article-media`.
2. Open **Workers & Pages → india-article → Settings → Bindings**.
3. Add an **R2 bucket binding**:
   - Variable name: `ARTICLE_MEDIA`
   - Bucket: `india-article-media`
4. Add these **Secrets** under the Pages project settings:
   - `FIREBASE_API_KEY`: the public Web API key from the India Article Firebase Web App config.
   - `ADMIN_UID`: the authorized India Article Admin UID.
5. Save and trigger a new deployment.

## Upload behavior
- Only the configured Admin UID can upload.
- Supported formats: JPG, PNG, WebP.
- Maximum file size: 5 MB.
- Uploaded images are served from `/media/<generated-id>`.
- No Firebase Storage or Firebase billing upgrade is needed.

Do not put R2 access keys or secret API tokens in browser code or GitHub.
