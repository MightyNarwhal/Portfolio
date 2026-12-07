// Cloudflare Worker in front of the static site.
// Public pages are served straight from static assets and never reach this code
// (see run_worker_first in wrangler.jsonc). This code runs only for /work and /api.
// Fails closed: if the password or secret isn't configured, nothing under /work is served.
import {
  COOKIE_NAME,
  clearedCookie,
  createToken,
  isConfigured,
  passwordMatches,
  readCookie,
  redirect,
  safeNext,
  sessionCookie,
  verifyToken,
} from "../lib/auth.js";

async function unlock(request, env) {
  if (!isConfigured(env)) return redirect("/unlock/?error=unavailable");
  let form;
  try {
    form = await request.formData();
  } catch {
    return redirect("/unlock/?error=invalid");
  }
  const next = safeNext(form.get("next"));
  if (await passwordMatches(env.SESSION_SECRET, form.get("password"), env.SITE_PASSWORD)) {
    const token = await createToken(env.SESSION_SECRET, env.SITE_PASSWORD);
    return redirect(next, { "Set-Cookie": sessionCookie(token) });
  }
  await new Promise((r) => setTimeout(r, 750)); // slow down guessing
  return redirect(`/unlock/?error=invalid&next=${encodeURIComponent(next)}`);
}

async function guardWork(request, env) {
  if (!isConfigured(env)) return redirect("/unlock/?error=unavailable");
  const token = readCookie(request, COOKIE_NAME);
  if (await verifyToken(env.SESSION_SECRET, env.SITE_PASSWORD, token)) {
    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    out.headers.set("Cache-Control", "private, no-store");
    out.headers.set("X-Robots-Tag", "noindex, nofollow");
    return out;
  }
  const path = new URL(request.url).pathname;
  return redirect(`/unlock/?next=${encodeURIComponent(path)}`);
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (pathname === "/api/unlock" && request.method === "POST") return unlock(request, env);
    if (pathname === "/api/lock" && request.method === "POST") {
      return redirect("/", { "Set-Cookie": clearedCookie() });
    }
    if (pathname === "/work" || pathname.startsWith("/work/")) return guardWork(request, env);

    // Anything else that reached the Worker: hand back to static assets (404s included).
    return env.ASSETS.fetch(request);
  },
};
