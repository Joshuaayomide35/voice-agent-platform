"use strict";
// Writes docs/platform-api.openapi.json and docs/platform-api.postman_collection.json.
//   node scripts/build-api-docs.js [https://nicky.staging.ms]
const fs = require("fs");
const path = require("path");
const { openapi, postman } = require("../src/platform/openapi");
const base = (process.argv[2] || "https://nicky.staging.ms").replace(/\/$/, "");
fs.writeFileSync(path.join(__dirname, "..", "docs", "platform-api.openapi.json"), JSON.stringify(openapi(base), null, 2) + "\n");
fs.writeFileSync(path.join(__dirname, "..", "docs", "platform-api.postman_collection.json"), JSON.stringify(postman(base), null, 2) + "\n");
console.log("Wrote docs/platform-api.openapi.json and docs/platform-api.postman_collection.json for " + base);
