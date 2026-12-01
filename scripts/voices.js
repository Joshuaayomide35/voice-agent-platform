"use strict";
// Prints the voices available on the xAI account and whether the configured
// default voice is one of them:   npm run voices
const config = require("../src/config");
const voices = require("../src/voices");

(async () => {
  const { env } = config;
  if (!env.xaiKey) { console.error("XAI_API_KEY is not set (.env)"); process.exit(1); }
  const c = await voices.list({ apiBase: env.xaiApiBase, apiKey: env.xaiKey, force: true });
  if (!c.ids) { console.error("Could not read the voice list from xAI. Check the key and network."); process.exit(1); }
  const s = config.globalSettings();
  console.log("Available voices: " + c.ids.join(", "));
  console.log("Configured voice: " + s.voice + (c.ids.includes(s.voice) ? "  (available)" : "  (NOT available, the service will use " + s.fallbackVoice + ")"));
})();
