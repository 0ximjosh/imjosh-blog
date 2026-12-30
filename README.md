# imjosh.dev

Personal site and blog for [imjosh.dev](https://imjosh.dev). The app is a Next.js project that builds for Cloudflare Workers with the [OpenNext Cloudflare adapter](https://opennext.js.org/cloudflare).

## Why Workers + OpenNext

The site uses Next.js features that need a server runtime: `next/image` optimization, `next/og` for the favicon, and filesystem reads for Markdown posts. A static export would drop image optimization and change those URLs. Cloudflare Pages is in maintenance mode for new projects. OpenNext keeps the existing Next.js App Router build and runs it on Workers, which is the supported path for this app.

vinext was evaluated first because Cloudflare currently recommends it for Next.js. The compatibility check scored 97%, but a production vinext build failed while prerendering this App Router site, so OpenNext is the adapter that actually builds and serves the current pages.

## Requirements

- [Bun](https://bun.sh) (this repo uses `bun.lockb`)
- Node.js 22+ if you prefer `npx` for Wrangler
- A Cloudflare account (`83eca0c46143ed1a1037a6953d05d555`)

## Local development

```bash
bun install
bun run dev
```

This starts the normal Next.js dev server.

## Build

```bash
bun run build
```

That runs `next build` only. The Cloudflare production build is:

```bash
bunx opennextjs-cloudflare build
```

## Preview the Worker locally

```bash
bun run preview
```

This builds the OpenNext Worker output and serves it with Wrangler on the local Workers runtime. Then open the URL Wrangler prints (usually `http://localhost:8787`).

Useful routes to check:

- `/`
- `/blog`
- `/blog/bad-questions`
- `/blog/bookmarks`
- `/blog/postgres-backups`
- `/blog/thoughts-on-row-level-security`
- `/icon`
- `/robots.txt`
- `/_next/image?url=%2Fme.jpg&w=640&q=75`

This site does not currently ship RSS, a sitemap, Open Graph image routes, or API routes.

## Environment variables and secrets

The site does not need secrets to render. Optional Axiom variables, if you still want Axiom Web Vitals:

| Name | Where to set | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_AXIOM_TOKEN` | Build + runtime | Public Axiom token used by `next-axiom` |
| `NEXT_PUBLIC_AXIOM_DATASET` | Build + runtime | Axiom dataset name |
| `AXIOM_TOKEN` | Runtime secret | Server-side fallback if the public token is unset |
| `AXIOM_DATASET` | Runtime | Server-side fallback if the public dataset is unset |
| `NEXT_PUBLIC_AXIOM_URL` | Optional | Defaults to `https://api.axiom.co` |
| `NEXT_PUBLIC_AXIOM_INGEST_ENDPOINT` | Optional | Used when Axiom is wired through an ingest proxy |
| `AXIOM_INGEST_ENDPOINT` | Optional | Server-side ingest proxy URL |

`NEXT_PUBLIC_*` values must be present at **build** time so Next.js can inline them.

Local Worker preview reads Next.js `.env*` files. `.dev.vars` only needs `NEXTJS_ENV=development` so Wrangler loads the development env files.

Set production values in the Cloudflare dashboard under the Worker **Settings → Variables and Secrets**, or with Wrangler:

```bash
bunx wrangler secret put AXIOM_TOKEN
```

If you set variables in the dashboard, deploy with `--keep-vars` so Wrangler does not delete them:

```bash
bunx opennextjs-cloudflare deploy -- --keep-vars
```

Workers Builds needs the same names under **Build variables and secrets**.

Cloudflare Web Analytics does not need an app secret. After `imjosh.dev` is on Cloudflare DNS, enable it in the dashboard.

## Deploy

Do not deploy until you are ready. These commands are for later:

```bash
bunx wrangler login
bun run deploy
```

`bun run deploy` builds with OpenNext and publishes the `imjosh-blog` Worker. After the first deploy, the Worker is available at `https://imjosh-blog.<your-subdomain>.workers.dev`.

You can also connect this GitHub repo in the Cloudflare dashboard: **Workers & Pages → Create → Import a repository**. Use:

- Build command: `bunx opennextjs-cloudflare build`
- Deploy command: `bunx opennextjs-cloudflare deploy`
- Worker name: `imjosh-blog` (must match `wrangler.jsonc`)

## Custom domain (after DNS is on Cloudflare)

The domain is not on Cloudflare DNS yet. After the zone is active:

1. Deploy the Worker and confirm it works on the `workers.dev` URL.
2. In the Cloudflare dashboard, open **Workers & Pages → imjosh-blog → Settings → Domains & Routes → Add → Custom Domain**.
3. Add `imjosh.dev` and `www.imjosh.dev` if you use both hostnames.
4. Cloudflare creates the DNS records and certificates for those hostnames.
5. If `www` should redirect to the apex (or the reverse), add a Redirect Rule and a proxied placeholder DNS record for the hostname you are redirecting from.
6. Enable Cloudflare Web Analytics for the zone if you want a replacement for Vercel Analytics.

Custom Domains require the hostname to be on an active Cloudflare zone. Do not attach the domain until the DNS cutover.

## Images

`wrangler.jsonc` binds Cloudflare Images as `IMAGES` so `/_next/image` can keep optimizing `me.jpg` the way Vercel did. Image transformations can incur Cloudflare Images usage.

## Caching

This site has no ISR or on-demand revalidation, so the Worker does not need an R2 incremental cache bucket. `open-next.config.ts` uses the read-only Workers Static Assets incremental cache and serves the prerendered pages from that cache.
