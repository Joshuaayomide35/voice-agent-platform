"use strict";
// Adds the product-name rule to the saved prompt once (keeps everything else).
//   node scripts/prompt-name-rule.js
const fs = require("fs");
const { env } = require("../src/config");
const RULE = 'The help guides sometimes call the product "TDS". Always call it Driving School Software (or DSS), never TDS.';
const f = env.promptFile;
let s = fs.readFileSync(f, "utf8");
if (s.includes(RULE)) { console.log("Prompt already has the name rule."); process.exit(0); }
fs.copyFileSync(f, f + ".before-name-rule");
s = /^# IDENTITY\s*\n/m.test(s) ? s.replace(/^# IDENTITY\s*\n/m, (m) => m + "\n" + RULE + "\n") : RULE + "\n\n" + s;
fs.writeFileSync(f, s);
console.log("Added the name rule to the prompt (backup: " + f + ".before-name-rule).");
