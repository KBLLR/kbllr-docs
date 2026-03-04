# Cloudflare Pages Setup — docs.kbllr.com

## 1. Connect Git Repository

1. Go to [Cloudflare Dashboard → Pages](https://dash.cloudflare.com/?to=/:account/pages)
2. Click **"Connect to Git"**
3. Select GitHub → authorize → choose `KBLLR/kbllr-docs`
4. Configure build:

| Setting | Value |
|---------|-------|
| **Production branch** | `main` |
| **Build command** | `npm run docgen && npm run build` |
| **Build output directory** | `dist` |
| **Root directory** | `/` (default) |
| **Node.js version** | `20` |

5. Add environment variable:

| Variable | Value |
|----------|-------|
| `COREX_ROOT` | (not needed for CF — docgen reads committed generated pages) |
| `NODE_VERSION` | `20` |

> **Note**: Cloudflare builds from committed files. The `docgen` step in the build command is a safety net — generated pages should already be committed by CI. If `COREX_ROOT` is not available at build time, docgen will fail but the pre-committed pages in `src/content/docs/` will still be used by `astro build`.

**Simplified build command** (if generated pages are always committed):
```
npm run build
```

## 2. Custom Domain — docs.kbllr.com

### In Cloudflare Pages:

1. Go to Pages project → **Custom domains**
2. Click **"Set up a custom domain"**
3. Enter: `docs.kbllr.com`
4. Cloudflare will auto-configure DNS if `kbllr.com` is on Cloudflare

### If DNS needs manual configuration:

Add a CNAME record in Cloudflare DNS:

| Type | Name | Target | Proxy |
|------|------|--------|-------|
| `CNAME` | `docs` | `kbllr-docs.pages.dev` | Proxied (orange cloud) |

> Replace `kbllr-docs` with your actual Pages project name if different.

### Verify:

```bash
# Should resolve to Cloudflare
dig docs.kbllr.com CNAME

# Should return your docs site
curl -I https://docs.kbllr.com
```

## 3. Deploy Hook (Optional)

Deploy hooks let you trigger rebuilds via HTTP POST — useful for the Core-X sync workflow.

### Create hook:

1. Pages project → **Settings** → **Builds & deployments**
2. Scroll to **Deploy hooks**
3. Click **"Add deploy hook"**
4. Name: `corex-sync`
5. Branch: `main`
6. Copy the URL

### Store in GitHub:

1. Go to `KBLLR/core-x` → **Settings** → **Variables** (not Secrets)
2. Add repository variable:
   - Name: `CF_DEPLOY_HOOK_URL`
   - Value: `https://api.cloudflare.com/client/v4/pages/webhooks/deploy_hooks/...` (your hook URL)

### Test:

```bash
curl -s -X POST "YOUR_DEPLOY_HOOK_URL" \
  -H "Content-Type: application/json" \
  -d '{"event":"manual-test"}'
```

## 4. Verify Deployment

After first push to main:

1. Check Pages dashboard for build status
2. Visit `https://kbllr-docs.pages.dev` (default domain)
3. Visit `https://docs.kbllr.com` (custom domain, after DNS propagation)
4. Check build logs if anything fails

## 5. kbllr.com (Main Site) — No Changes Needed

`kbllr.com` stays on Vercel. Only `docs.kbllr.com` goes to Cloudflare Pages.

If `kbllr.com` DNS is managed by Cloudflare:
- The CNAME for `docs` routes to Pages
- The root `@` / `www` records continue pointing to Vercel

If `kbllr.com` DNS is on Vercel:
- You'll need to add the `docs` CNAME in Vercel's DNS or transfer DNS to Cloudflare
- Cloudflare Pages works best when DNS is on Cloudflare
