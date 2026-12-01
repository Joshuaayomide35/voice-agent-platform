"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { load, secretMap } = require("../src/vault");

const V = "https://dss-prod.vault.azure.net";
function fakeAzure(secrets, opts = {}) {
  const calls = [];
  const fn = async (url, o = {}) => {
    calls.push({ url, o });
    const reply = (status, body) => ({ status, text: async () => JSON.stringify(body) });
    if (url.includes("/metadata/identity/oauth2/token")) {
      if (o.headers.Metadata !== "true") return reply(400, {});
      return opts.noIdentity ? reply(400, { error: "invalid_request" }) : reply(200, { access_token: "vm-token" });
    }
    if (url.includes("login.microsoftonline.com")) return reply(200, { access_token: "sp-token" });
    if (url.startsWith(V + "/secrets/")) {
      if (opts.forbidden) return reply(403, {});
      const name = url.slice((V + "/secrets/").length).split("?")[0];
      return name in secrets ? reply(200, { value: secrets[name] }) : reply(404, {});
    }
    throw new Error("unexpected " + url);
  };
  return { fn, calls };
}

test("vault off when no URL: .env is used as before", async () => {
  const env = { XAI_API_KEY: "from-env" };
  const r = await load(env, async () => { throw new Error("no network"); });
  assert.equal(r.enabled, false);
  assert.equal(env.XAI_API_KEY, "from-env");
});

test("VM managed identity: secrets loaded, vault wins over .env, missing kept", async () => {
  const env = { AZURE_KEY_VAULT_URL: V + "/", XAI_API_KEY: "old", ADMIN_USER: "keep-me" };
  const az = fakeAzure({ "XAI-API-KEY": "xai-from-vault", "OPENAI-API-KEY": "oa-from-vault", "DATABASE-URL": "postgres://x" });
  const r = await load(env, az.fn);
  assert.equal(env.XAI_API_KEY, "xai-from-vault");
  assert.equal(env.OPENAI_API_KEY, "oa-from-vault");
  assert.equal(env.DATABASE_URL, "postgres://x");
  assert.equal(env.ADMIN_USER, "keep-me");
  assert.ok(r.missing.includes("ADMIN-USER"));
  const s = az.calls.find((c) => c.url.includes("/secrets/"));
  assert.equal(s.o.headers.Authorization, "Bearer vm-token");
});

test("service principal used when tenant/client/secret are set", async () => {
  const env = { AZURE_KEY_VAULT_URL: V, AZURE_TENANT_ID: "t", AZURE_CLIENT_ID: "c", AZURE_CLIENT_SECRET: "s" };
  const az = fakeAzure({ "XAI-API-KEY": "k" });
  await load(env, az.fn);
  assert.ok(az.calls[0].url.includes("login.microsoftonline.com/t/oauth2/v2.0/token"));
  assert.match(az.calls[0].o.body, /scope=https%3A%2F%2Fvault.azure.net%2F.default/);
  assert.equal(env.XAI_API_KEY, "k");
});

test("custom secret names", async () => {
  const env = { AZURE_KEY_VAULT_URL: V, AZURE_KEY_VAULT_SECRETS: "XAI_API_KEY=nicky-xai, OPENAI_API_KEY=nicky-openai" };
  assert.equal(secretMap(env).XAI_API_KEY, "nicky-xai");
  await load(env, fakeAzure({ "nicky-xai": "a", "nicky-openai": "b" }).fn);
  assert.equal(env.XAI_API_KEY, "a"); assert.equal(env.OPENAI_API_KEY, "b");
});

test("clear errors: no identity, no permission, bad URL", async () => {
  await assert.rejects(load({ AZURE_KEY_VAULT_URL: V }, fakeAzure({}, { noIdentity: true }).fn), /managed identity/);
  await assert.rejects(load({ AZURE_KEY_VAULT_URL: V }, fakeAzure({}, { forbidden: true }).fn), /Key Vault Secrets User/);
  await assert.rejects(load({ AZURE_KEY_VAULT_URL: "http://evil.example" }, fakeAzure({}).fn), /vault.azure.net/);
});
