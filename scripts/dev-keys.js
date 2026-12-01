"use strict";
// DEVELOPMENT ONLY. Creates a test RSA key pair and prints a signed token, so
// the service can be tried before the CRM's real keys are available.
//   node scripts/dev-keys.js            -> creates dev/ keys (if missing) and prints a token
//   node scripts/dev-keys.js --minutes 5 --level new
// Never use these keys in production: there the CRM signs tokens with its own
// private key and this service only holds the CRM's PUBLIC key.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

function sign(claims, privateKeyPem, header = { alg: "RS256", typ: "JWT" }) {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const head = enc(header) + "." + enc(claims);
  return head + "." + crypto.sign("RSA-SHA256", Buffer.from(head), privateKeyPem).toString("base64url");
}

function main() {
  const dir = path.resolve(__dirname, "..", "dev");
  const priv = path.join(dir, "dev-private.pem");
  const pub = path.join(dir, "dev-public.pem");
  const arg = (name, def) => { const i = process.argv.indexOf("--" + name); return i > -1 ? process.argv[i + 1] : def; };

  if (!fs.existsSync(priv)) {
    fs.mkdirSync(dir, { recursive: true });
    const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
    fs.writeFileSync(priv, privateKey.export({ type: "pkcs8", format: "pem" }), { mode: 0o600 });
    fs.writeFileSync(pub, publicKey.export({ type: "spki", format: "pem" }));
    console.error("Created dev keys in " + dir + " (set JWT_PUBLIC_KEY_FILE=dev/dev-public.pem to use them)");
  }

  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: arg("iss", process.env.JWT_ISSUER || "dev-crm"),
    aud: arg("aud", "chat-agent"),
    sub: arg("sub", "1001"),
    username: arg("username", "maria.lopez"),
    schoolId: arg("school", "42"),
    iat: now,
    exp: now + Number(arg("minutes", "5")) * 60,
  };
  const level = arg("level", "");
  if (level) claims.level = level;
  console.log(sign(claims, fs.readFileSync(priv, "utf8")));
}

if (require.main === module) main();
module.exports = { sign };
