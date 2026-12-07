// Guards every request under /work (pages and images).
// Fails closed: if the password or secret isn't configured, nothing under /work is served.
import { COOKIE_NAME, isConfigured, readCookie, redirect, verifyToken } from "../../lib/auth.js";

export async function onRequest({ request, env, next }) {
  if (!isConfigured(env)) return redirect("/unlock/?error=unavailable");

  const token = readCookie(request, COOKIE_NAME);
  if (await verifyToken(env.SESSION_SECRET, env.SITE_PASSWORD, token)) {
    const res = await next();
    const out = new Response(res.body, res);
    out.headers.set("Cache-Control", "private, no-store");
    out.headers.set("X-Robots-Tag", "noindex, nofollow");
    return out;
  }

  const path = new URL(request.url).pathname;
  return redirect(`/unlock/?next=${encodeURIComponent(path)}`);
}
