# seanbarrett.design

Portfolio site. Public homepage, About and Contact; full case studies under `/work/` sit behind one shared password.

- **Site:** [Astro](https://astro.build), static output.
- **Hosting:** Cloudflare Pages, deployed from this repository on every push to `main`.
- **Password gate:** Cloudflare Pages Functions in `functions/`, guarding everything under `/work/` (pages and images). It fails closed: if the password isn't configured, nothing under `/work/` is served.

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

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → pick this repository.
2. Build settings: framework preset **Astro**, build command `npm run build`, output directory `dist`.
3. **Settings → Variables and Secrets** (Production), add two **encrypted** variables:
   - `SITE_PASSWORD` — the password you give recruiters.
   - `SESSION_SECRET` — a long random string (at least 32 characters). Never share it.
4. **Settings → Functions**: set the daily-limit behaviour to **Fail closed**.
5. **Custom domains** → add `seanbarrett.design` (and `www.seanbarrett.design` if wanted).
6. Redeploy once so the variables take effect.

## Changing the password

Change `SITE_PASSWORD` in Cloudflare and redeploy. Everyone who unlocked with the old password is signed out.

## Local development

```bash
npm install
npm run dev     # site at http://localhost:4321 (the gate doesn't run locally)
npm test        # checks the password gate
npm run build   # builds to dist/
```
