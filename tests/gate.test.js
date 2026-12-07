import { test } from "node:test";
import assert from "node:assert/strict";
import { createToken, verifyToken, passwordMatches, safeNext } from "../lib/auth.js";
import worker from "../worker/index.js";

const env = { SITE_PASSWORD: "correct horse battery staple", SESSION_SECRET: "test-secret-32-bytes-long-xxxxxxx" };
const ASSETS = { fetch: async () => new Response("secret case study", { status: 200 }) };
const withAssets = (e) => ({ ...e, ASSETS });
const gate = ({ request, env }) => worker.fetch(request, withAssets(env));
const unlock = ({ request, env }) => worker.fetch(request, withAssets(env));

test("token round-trips and expires", async () => {
  const t = await createToken(env.SESSION_SECRET, env.SITE_PASSWORD, 0);
  assert.equal(await verifyToken(env.SESSION_SECRET, env.SITE_PASSWORD, t, 1000), true);
  assert.equal(await verifyToken(env.SESSION_SECRET, env.SITE_PASSWORD, t, 10 ** 13), false);
});

test("changing the password invalidates old tokens", async () => {
  const t = await createToken(env.SESSION_SECRET, env.SITE_PASSWORD);
  assert.equal(await verifyToken(env.SESSION_SECRET, "new password", t), false);
});

test("password check", async () => {
  assert.equal(await passwordMatches(env.SESSION_SECRET, env.SITE_PASSWORD, env.SITE_PASSWORD), true);
  assert.equal(await passwordMatches(env.SESSION_SECRET, "wrong", env.SITE_PASSWORD), false);
  assert.equal(await passwordMatches(env.SESSION_SECRET, "", env.SITE_PASSWORD), false);
});

test("redirects stay inside /work", () => {
  assert.equal(safeNext("/work/a/"), "/work/a/");
  assert.equal(safeNext("https://evil.example"), "/work/");
  assert.equal(safeNext("//evil.example"), "/work/");
  assert.equal(safeNext("/workshop"), "/work/");
  assert.equal(safeNext(null), "/work/");
});

test("gate redirects visitors without a session", async () => {
  const res = await gate({ request: new Request("https://x.test/work/a/"), env });
  assert.equal(res.status, 303);
  assert.equal(res.headers.get("Location"), "/unlock/?next=%2Fwork%2Fa%2F");
});

test("gate fails closed when not configured", async () => {
  const res = await gate({ request: new Request("https://x.test/work/a/"), env: {} });
  assert.equal(res.status, 303);
  assert.match(res.headers.get("Location"), /error=unavailable/);
});

test("unlock then gate lets the visitor in", async () => {
  const body = new URLSearchParams({ password: env.SITE_PASSWORD, next: "/work/a/" });
  const res = await unlock({ request: new Request("https://x.test/api/unlock", { method: "POST", body }), env });
  assert.equal(res.status, 303);
  assert.equal(res.headers.get("Location"), "/work/a/");
  const cookie = res.headers.get("Set-Cookie").split(";")[0];
  const page = await gate({ request: new Request("https://x.test/work/a/", { headers: { Cookie: cookie } }), env });
  assert.equal(page.status, 200);
  assert.equal(await page.text(), "secret case study");
  assert.equal(page.headers.get("Cache-Control"), "private, no-store");
});

test("wrong password is rejected", async () => {
  const body = new URLSearchParams({ password: "nope", next: "/work/" });
  const res = await unlock({ request: new Request("https://x.test/api/unlock", { method: "POST", body }), env });
  assert.match(res.headers.get("Location"), /error=invalid/);
  assert.equal(res.headers.get("Set-Cookie"), null);
});

test("public pages pass straight through", async () => {
  const res = await worker.fetch(new Request("https://x.test/about/"), withAssets(env));
  assert.equal(res.status, 200);
});

test("/workshop is not treated as locked", async () => {
  const res = await worker.fetch(new Request("https://x.test/workshop"), withAssets(env));
  assert.equal(res.status, 200);
});
