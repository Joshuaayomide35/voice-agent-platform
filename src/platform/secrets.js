"use strict";
// Secrets by reference name. Lookup order:
//   1. Environment (which Azure Key Vault fills at start-up, src/vault.js)
//   2. Key Vault on demand, for names not in the start-up list (production)
//   3. platform.secrets, AES-256-GCM encrypted with PLATFORM_ENCRYPTION_KEY
//      (what a school types into the admin; also the Render preview fallback)
//
// Names a school can use are generated (S_<random>_...) and stored with its
// school_id, so a school can never point at the platform's own keys.
// Environment / Key Vault names (e.g. CORE_CRM_TOKEN) are set by platform admins only.
const crypto = require("crypto");
const vault = require("../vault");
const log = require("../log");

const NAME = /^[A-Z][A-Z0-9_]{0,80}$/;
const isSchoolName = (n) => /^S_[A-Z0-9_]{4,80}$/.test(String(n || ""));

function keyFrom(env) {
  const raw = String(env.PLATFORM_ENCRYPTION_KEY || "").trim();
  if (!raw) return null;
  if (/^[0-9a-f]{64}$/i.test(raw)) return Buffer.from(raw, "hex");
  return crypto.createHash("sha256").update(raw).digest();
}

function createSecrets({ pool, env = process.env, fetchImpl = globalThis.fetch } = {}) {
  const cache = new Map();          // name -> { schoolId, value }
  const vaultCache = new Map();     // name -> { value, at }
  let loadedAt = 0;

  function encrypt(value) {
    const key = keyFrom(env);
    if (!key) throw Object.assign(new Error("Set PLATFORM_ENCRYPTION_KEY on the server to store secrets."), { status: 503, problems: ["Set PLATFORM_ENCRYPTION_KEY on the server to store secrets."] });
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv("aes-256-gcm", key, iv);
    const enc = Buffer.concat([c.update(String(value), "utf8"), c.final()]);
    return "v1:" + Buffer.concat([iv, c.getAuthTag(), enc]).toString("base64");
  }
  function decrypt(blob) {
    const key = keyFrom(env);
    if (!key || !String(blob).startsWith("v1:")) return null;
    try {
      const b = Buffer.from(String(blob).slice(3), "base64");
      const d = crypto.createDecipheriv("aes-256-gcm", key, b.subarray(0, 12));
      d.setAuthTag(b.subarray(12, 28));
      return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
    } catch (_) { return null; }
  }

  async function load(force) {
    if (!pool || (!force && Date.now() - loadedAt < 60000)) return;
    const r = await pool.query("SELECT school_id, name, value_enc FROM platform.secrets");
    cache.clear();
    for (const row of r.rows) { const v = decrypt(row.value_enc); if (v != null) cache.set(row.name, { schoolId: row.school_id, value: v }); }
    loadedAt = Date.now();
  }

  // Synchronous: environment or the school's encrypted store (after load()).
  // schoolId given = a school-scoped lookup: S_ names must belong to that school.
  function peek(name, schoolId) {
    if (!NAME.test(String(name || ""))) return "";
    if (isSchoolName(name)) {
      const c = cache.get(name);
      return c && (!schoolId || c.schoolId === schoolId) ? c.value : "";
    }
    if (env[name]) return env[name];
    const v = vaultCache.get(name);
    return v && Date.now() - v.at < 10 * 60000 ? v.value : "";
  }

  async function get(name, schoolId) {
    await load().catch((e) => log.warn("secrets_load_failed", { code: e.code || e.name }));
    let v = peek(name, schoolId);
    if (v || isSchoolName(name) || !NAME.test(String(name || ""))) return v;
    try { v = await vault.getSecret(name, env, fetchImpl); } catch (e) { log.warn("vault_secret_failed", { name, msg: String(e.message).slice(0, 120) }); v = null; }
    if (v) vaultCache.set(name, { value: v, at: Date.now() });
    return v || "";
  }

  // New generated name for a school secret: S_<12 hex>_<SUFFIX>
  const newName = (suffix) => "S_" + crypto.randomBytes(6).toString("hex").toUpperCase() + (suffix ? "_" + suffix : "");

  async function set(schoolId, name, value) {
    if (!isSchoolName(name)) throw new Error("bad secret name");
    const enc = encrypt(value);
    await pool.query(`INSERT INTO platform.secrets (id, school_id, name, value_enc) VALUES ($1,$2,$3,$4)
      ON CONFLICT (name) DO UPDATE SET value_enc = EXCLUDED.value_enc, updated_at = now() WHERE platform.secrets.school_id = EXCLUDED.school_id`,
    [crypto.randomUUID(), schoolId, name, enc]);
    cache.set(name, { schoolId, value: String(value) });
    return name;
  }
  async function remove(schoolId, name) {
    if (!isSchoolName(name)) return;
    await pool.query("DELETE FROM platform.secrets WHERE school_id = $1 AND name = $2", [schoolId, name]);
    cache.delete(name);
  }
  const canStore = () => !!keyFrom(env);

  return { get, peek, set, remove, load, newName, isSchoolName, canStore, encrypt, decrypt };
}

module.exports = { createSecrets, isSchoolName };
