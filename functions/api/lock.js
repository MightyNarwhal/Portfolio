// Signs the visitor out of the case studies.
import { clearedCookie, redirect } from "../../lib/auth.js";

export async function onRequestPost() {
  return redirect("/", { "Set-Cookie": clearedCookie() });
}
