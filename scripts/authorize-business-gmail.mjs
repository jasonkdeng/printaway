/**
 * One-time, local Desktop OAuth flow. No tokens are printed or committed.
 * Pass the path to the downloaded dedicated Desktop OAuth client JSON.
 */
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const address = "printawayinquiries@gmail.com";
const input = process.argv[2];
if (!input) throw new Error("Usage: node scripts/authorize-business-gmail.mjs <desktop-client.json>");
const { installed } = JSON.parse(await readFile(input, "utf8"));
if (!installed?.client_id || !installed?.client_secret) throw new Error("Use a dedicated Google Desktop OAuth client JSON.");

const verifier = randomBytes(32).toString("base64url");
const challenge = createHash("sha256").update(verifier).digest("base64url");
const state = randomBytes(32).toString("base64url");
let resolveCode, rejectCode;
const code = new Promise((res, rej) => { resolveCode = res; rejectCode = rej; });
const server = createServer((req, res) => {
  const callback = new URL(req.url ?? "/", "http://127.0.0.1");
  if (callback.pathname !== "/oauth/callback" || callback.searchParams.get("state") !== state) {
    res.writeHead(400).end("Invalid callback.");
    return;
  }
  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" }).end("Authorization received. Return to your terminal.");
  const value = callback.searchParams.get("code");
  if (!value) rejectCode(new Error("Google authorization was not granted."));
  else resolveCode(value);
});
await new Promise((res, rej) => server.listen(0, "127.0.0.1", res).once("error", rej));
const redirectUri = `http://127.0.0.1:${server.address().port}/oauth/callback`;
const timer = setTimeout(() => rejectCode(new Error("Authorization timed out.")), 300_000);
try {
  const authorize = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorize.search = new URLSearchParams({
    client_id: installed.client_id, redirect_uri: redirectUri, response_type: "code",
    scope: "openid email https://www.googleapis.com/auth/gmail.send",
    access_type: "offline", prompt: "consent select_account", login_hint: address,
    state, code_challenge: challenge, code_challenge_method: "S256",
  }).toString();
  console.log("Open this address in your local browser and choose ONLY " + address + ":\n" + authorize);
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(15000),
    body: new URLSearchParams({ client_id: installed.client_id, client_secret: installed.client_secret,
      code: await code, code_verifier: verifier, redirect_uri: redirectUri, grant_type: "authorization_code" }),
  });
  if (!response.ok) throw new Error("Google token exchange failed.");
  const tokens = await response.json();
  if (!tokens.refresh_token || !tokens.access_token) throw new Error("Google did not issue offline access.");
  const identity = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: "Bearer " + tokens.access_token }, redirect: "error", signal: AbortSignal.timeout(10000),
  });
  if (!identity.ok) throw new Error("Couldn't verify the authorized mailbox.");
  const user = await identity.json();
  if (user.email !== address || user.email_verified !== true) throw new Error("Wrong Google account; no credentials saved. Revoke this authorization.");
  const path = resolve(".env.printaway-gmail.local");
  const entries = {
    PRINTAWAY_GMAIL_CLIENT_ID: installed.client_id,
    PRINTAWAY_GMAIL_CLIENT_SECRET: installed.client_secret,
    PRINTAWAY_GMAIL_REFRESH_TOKEN: tokens.refresh_token,
    // Activation happens only after the branch's outbox migration and checks.
    PRINTAWAY_GMAIL_ALERTS_ENABLED: "false",
  };
  await writeFile(path, Object.entries(entries).map(([key, value]) => `${key}=${JSON.stringify(value)}`).join("\n") + "\n", { mode: 0o600, flag: "wx" });
  console.log("Business mailbox verified. Saved a private, git-ignored configuration file. Set the values in your approved preview environment; no email was sent.");
} finally {
  clearTimeout(timer);
  server.close();
}
