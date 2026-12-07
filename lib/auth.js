// Shared helpers for the case-study password gate.
// Runs on Cloudflare Pages Functions (Web Crypto) and in Node 20+ for tests.

export const COOKIE_NAME = "cs_session";
export const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

const enc = new TextEncoder();

async function hmac(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// The token is bound to the current password, so changing SITE_PASSWORD
// signs everyone out without touching SESSION_SECRET.
export async function createToken(secret, password, now = Date.now()) {
  const exp = String(now + MAX_AGE_SECONDS * 1000);
  return `${exp}.${await hmac(secret, `${exp}:${password}`)}`;
}

export async function verifyToken(secret, password, token, now = Date.now()) {
  if (!token || typeof token !== "string") return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) <= now) return false;
  const expected = await hmac(secret, `${exp}:${password}`);
  return timingSafeEqual(sig, expected);
}

// Compare digests rather than raw strings so timing doesn't leak length.
export async function passwordMatches(secret, given, actual) {
  if (typeof given !== "string" || given.length === 0) return false;
  return timingSafeEqual(await hmac(secret, given), await hmac(secret, actual));
}

// Only allow redirects back into /work, never to another site.
export function safeNext(next) {
  if (typeof next !== "string") return "/work/";
  if (!/^\/work(\/|$)/.test(next) || next.startsWith("//") || next.includes("\\")) return "/work/";
  return next;
}

export function readCookie(request, name) {
  const header = request.headers.get("Cookie") || "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

export function sessionCookie(token) {
  return `${COOKIE_NAME}=${token}; Path=/; Max-Age=${MAX_AGE_SECONDS}; HttpOnly; Secure; SameSite=Lax`;
}

export function clearedCookie() {
  return `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

export function redirect(location, extraHeaders = {}) {
  return new Response(null, { status: 303, headers: { Location: location, ...extraHeaders } });
}

export function isConfigured(env) {
  return Boolean(env && env.SITE_PASSWORD && env.SESSION_SECRET);
}
