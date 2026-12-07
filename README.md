# seanbarrett.design

Portfolio site. Public homepage, About and Contact; full case studies under `/work/` sit behind one shared password.

- **Site:** [Astro](https://astro.build), static output.
- **Hosting:** a Cloudflare Worker with static assets, deployed from this repository on every push to `main`.
- **Password gate:** `worker/index.js`, which runs only for `/work` and `/api` (see `run_worker_first` in `wrangler.jsonc`). Public pages are plain static files. It fails closed: if the password isn't configured, or the free daily Worker limit is ever hit, nothing under `/work/` is served.

## Updating content

| To change | Edit |
|---|---|
| A case study | `src/content/work/<name>.md` — front matter is the public teaser, the body is the locked case study |
| Add a case study | Copy `example-case-study.md`, rename it (the file name becomes the URL), fill it in |
| Hide a case study | Set `draft: true` in its front matter |
| Case study images | `public/work/<name>/` — anything under `public/work/` stays behind the password |
| Homepage, About, Contact | `src/pages/index.astro`, `about.astro`, `contact.astro` |

Commit and push to `main`; Cloudflare republishes in about a minute.

## One-time Cloudflare setup

1. Cloudflare dashboard → **Workers & Pages** → **Create** → connect GitHub → pick this repository.
2. Project name `portfolio` (must match `name` in `wrangler.jsonc`). Build command `npm run build`; deploy command `npx wrangler deploy`.
3. Add two variables, each with **Encrypt** on:
   - `SITE_PASSWORD` — the password you give recruiters.
   - `SESSION_SECRET` — a long random string (40+ characters). Never share it.
4. Deploy.
5. Worker → **Settings → Domains & Routes** → add custom domain `seanbarrett.design`.

## Changing the password

Change `SITE_PASSWORD` in the Worker's **Settings → Variables and Secrets** and deploy. Everyone who unlocked with the old password is signed out.

## Local development

```bash
npm install
npm run dev        # site at http://localhost:4321 (the gate doesn't run here)
npm test           # checks the password gate
npm run build      # builds to dist/
npx wrangler dev   # site with the gate; needs a .dev.vars file with both variables
```
