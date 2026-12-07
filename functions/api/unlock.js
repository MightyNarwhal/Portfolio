// Handles the password form on /unlock/.
import {
  createToken,
  isConfigured,
  passwordMatches,
  redirect,
  safeNext,
  sessionCookie,
} from "../../lib/auth.js";

export async function onRequestPost({ request, env }) {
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

  // Slow down guessing a little.
  await new Promise((r) => setTimeout(r, 750));
  return redirect(`/unlock/?error=invalid&next=${encodeURIComponent(next)}`);
}
