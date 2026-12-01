"use strict";
// Azure Key Vault: load API keys and passwords at start-up instead of keeping
// them in .env. Off unless AZURE_KEY_VAULT_URL is set.
//
//   AZURE_KEY_VAULT_URL=https://<vault-name>.vault.azure.net
//
// Each secret in the vault is named like the .env variable, with "-" instead
// of "_" (Key Vault names allow letters, numbers and "-" only):
//   XAI_API_KEY -> XAI-API-KEY, OPENAI_API_KEY -> OPENAI-API-KEY, ...
// Other names: AZURE_KEY_VAULT_SECRETS="XAI_API_KEY=nicky-xai-key,OPENAI_API_KEY=nicky-openai-key"
// A secret that is not in the vault keeps its .env value (or stays empty).
// Values from the vault win over .env.
//
// Sign-in to the vault, first one that applies:
//   1. AZURE_TENANT_ID + AZURE_CLIENT_ID + AZURE_CLIENT_SECRET (service principal)
//   2. App Service / Container Apps managed identity (IDENTITY_ENDPOINT + IDENTITY_HEADER)
//   3. Azure VM managed identity (default; AZURE_CLIENT_ID picks a user-assigned one)
// The identity needs the "Key Vault Secrets User" role (or a Get-secret access policy).
const log = require("./log");

const DEFAULT_SECRETS = ["XAI_API_KEY", "OPENAI_API_KEY", "DATABASE_URL", "ADMIN_USER", "ADMIN_PASSWORD_HASH", "XAI_TOKEN_CODE",
  // Phase 3 telephony (a missing secret is skipped)
  "TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TELEPHONY_SECRET", "OPENAI_WEBHOOK_SECRET",
  // Phase 4: key for the encrypted secret store (CRM tokens, webhook secrets)
  "PLATFORM_ENCRYPTION_KEY",
  // Phase 5: alert emails (first one set is used)
  "RESEND_API_KEY", "SENDGRID_API_KEY", "SMTP_URL"];
const SCOPE = "https://vault.azure.net";
const API = "7.4";

function secretMap(env) {
  const map = {};
  for (const k of DEFAULT_SECRETS) map[k] = k.replace(/_/g, "-");
  for (const pair of String(env.AZURE_KEY_VAULT_SECRETS || "").split(",")) {
    const i = pair.indexOf("=");
    if (i > 0) map[pair.slice(0, i).trim()] = pair.slice(i + 1).trim();
    else if (pair.trim()) map[pair.trim()] = pair.trim().replace(/_/g, "-");
  }
  for (const [k, v] of Object.entries(map)) {
    if (!/^[A-Za-z0-9-]{1,127}$/.test(v)) throw new Error("bad Key Vault secret name for " + k + ": " + v);
  }
  return map;
}

async function getJson(fetchFn, url, opts, what) {
  let res;
  try { res = await fetchFn(url, { ...opts, signal: AbortSignal.timeout(10000) }); }
  catch (e) { throw new Error(what + ": cannot reach " + new URL(url).host + " (" + (e.cause && e.cause.code || e.name) + ")"); }
  const text = await res.text();
  let body = {};
  try { body = text ? JSON.parse(text) : {}; } catch (e) { /* not JSON */ }
  return { status: res.status, body };
}

async function getToken(env, fetchFn) {
  if (env.AZURE_TENANT_ID && env.AZURE_CLIENT_ID && env.AZURE_CLIENT_SECRET) {
    const base = (env.AZURE_AUTHORITY_HOST || "https://login.microsoftonline.com").replace(/\/$/, "");
    const r = await getJson(fetchFn, base + "/" + encodeURIComponent(env.AZURE_TENANT_ID) + "/oauth2/v2.0/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "client_credentials", client_id: env.AZURE_CLIENT_ID, client_secret: env.AZURE_CLIENT_SECRET, scope: SCOPE + "/.default" }).toString(),
    }, "Azure sign-in (service principal)");
    if (r.status !== 200 || !r.body.access_token) throw new Error("Azure sign-in (service principal) failed: " + r.status + " " + (r.body.error || ""));
    return { token: r.body.access_token, how: "service_principal" };
  }
  if (env.IDENTITY_ENDPOINT && env.IDENTITY_HEADER) {
    const u = new URL(env.IDENTITY_ENDPOINT);
    u.searchParams.set("api-version", "2019-08-01"); u.searchParams.set("resource", SCOPE);
    if (env.AZURE_CLIENT_ID) u.searchParams.set("client_id", env.AZURE_CLIENT_ID);
    const r = await getJson(fetchFn, u.toString(), { headers: { "X-IDENTITY-HEADER": env.IDENTITY_HEADER } }, "Azure managed identity");
    if (r.status !== 200 || !r.body.access_token) throw new Error("Azure managed identity failed: " + r.status);
    return { token: r.body.access_token, how: "app_service_identity" };
  }
  const u = new URL((env.AZURE_IMDS_URL || "http://169.254.169.254") + "/metadata/identity/oauth2/token");
  u.searchParams.set("api-version", "2018-02-01"); u.searchParams.set("resource", SCOPE);
  if (env.AZURE_CLIENT_ID) u.searchParams.set("client_id", env.AZURE_CLIENT_ID);
  const r = await getJson(fetchFn, u.toString(), { headers: { Metadata: "true" } }, "Azure VM managed identity");
  if (r.status !== 200 || !r.body.access_token) {
    throw new Error("Azure VM managed identity failed: " + r.status + " " + (r.body.error || "") + " (turn on the VM's managed identity, or set AZURE_TENANT_ID/AZURE_CLIENT_ID/AZURE_CLIENT_SECRET)");
  }
  return { token: r.body.access_token, how: "vm_managed_identity" };
}

// Reads the secrets into env (process.env by default). Returns what was loaded.
async function load(env = process.env, fetchFn = globalThis.fetch) {
  const vaultUrl = String(env.AZURE_KEY_VAULT_URL || "").trim().replace(/\/$/, "");
  if (!vaultUrl) return { loaded: [], missing: [], enabled: false };
  if (!/^https:\/\/[A-Za-z0-9-]+\.vault\.(azure\.net|azure\.cn|usgovcloudapi\.net)$/.test(vaultUrl) && env.AZURE_KEY_VAULT_ALLOW_ANY_URL !== "1") {
    throw new Error("AZURE_KEY_VAULT_URL should look like https://<vault-name>.vault.azure.net");
  }
  const map = secretMap(env);
  const { token, how } = await getToken(env, fetchFn);
  const loaded = [], missing = [];
  for (const [envName, secretName] of Object.entries(map)) {
    const r = await getJson(fetchFn, vaultUrl + "/secrets/" + secretName + "?api-version=" + API,
      { headers: { Authorization: "Bearer " + token } }, "Key Vault");
    if (r.status === 404) { missing.push(secretName); continue; }
    if (r.status === 401 || r.status === 403) throw new Error("Key Vault refused access (" + r.status + "): give the identity the 'Key Vault Secrets User' role on the vault");
    if (r.status !== 200 || typeof r.body.value !== "string") throw new Error("Key Vault read of " + secretName + " failed: " + r.status);
    env[envName] = r.body.value;
    loaded.push(envName);
  }
  // Never log values, only names.
  log.info("key_vault_loaded", { vault: new URL(vaultUrl).host, signIn: how, loaded, notInVault: missing });
  return { loaded, missing, enabled: true };
}

// One secret on demand (Phase 4 references like CORE_CRM_TOKEN that are not in
// the start-up list). Returns null when the vault is off or has no such secret.
let tokenCache = null;
async function getSecret(envName, env = process.env, fetchFn = globalThis.fetch) {
  const vaultUrl = String(env.AZURE_KEY_VAULT_URL || "").trim().replace(/\/$/, "");
  if (!vaultUrl || !/^[A-Z][A-Z0-9_]{0,80}$/.test(envName)) return null;
  if (!tokenCache || tokenCache.until < Date.now()) tokenCache = { ...(await getToken(env, fetchFn)), until: Date.now() + 20 * 60000 };
  const r = await getJson(fetchFn, vaultUrl + "/secrets/" + envName.replace(/_/g, "-") + "?api-version=" + API, { headers: { Authorization: "Bearer " + tokenCache.token } }, "Key Vault");
  if (r.status === 200 && typeof r.body.value === "string") return r.body.value;
  if (r.status === 401 || r.status === 403) tokenCache = null;
  return null;
}

module.exports = { load, getSecret, secretMap, DEFAULT_SECRETS };
