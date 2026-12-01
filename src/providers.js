"use strict";
// Voice providers: Grok (xAI) and OpenAI Realtime. Both speak almost the same
// realtime protocol, so the rest of Nicky does not care which one a chat uses.
// This file decides which provider a NEW chat goes to; a chat stays on its
// provider until it ends.

const OPENAI_VOICES = ["marin", "cedar", "alloy", "ash", "ballad", "coral", "echo", "sage", "shimmer", "verse"];

function createProviders({ hasGrok, hasOpenai }) {
  const active = { grok: 0, openai: 0 };
  let turn = 0;

  function available() { return { grok: !!hasGrok(), openai: !!hasOpenai() }; }

  // Providers to try for a new chat, best first.
  function order(settings) {
    const av = available();
    const cap = { grok: settings.grokMaxSessions, openai: settings.openaiMaxSessions };
    let list;
    if (settings.voiceProvider === "openai") list = ["openai", "grok"];
    else if (settings.voiceProvider === "both") {
      if (active.grok !== active.openai) list = active.grok < active.openai ? ["grok", "openai"] : ["openai", "grok"];
      else list = turn++ % 2 ? ["openai", "grok"] : ["grok", "openai"];
    } else list = ["grok", "openai"];
    list = list.filter((p) => av[p]);
    const full = (p) => cap[p] > 0 && active[p] >= cap[p];
    // A provider at its limit goes last: it is only tried if the other one fails.
    return list.filter((p) => !full(p)).concat(list.filter(full));
  }

  return {
    order,
    available,
    started(p) { if (p in active) active[p]++; },
    ended(p) { if (p in active && active[p] > 0) active[p]--; },
    stats() { return { ...active }; },
  };
}

module.exports = { createProviders, OPENAI_VOICES };
