"use strict";
// A quick read of a conversation in progress, for Live Now. Words only, no
// model call: the full AI summary and mood come when the call ends.
const UPSET = /\b(frustrat\w*|angry|annoy\w*|ridiculous|terrible|awful|unacceptable|complain\w*|complaint|waste of (my )?time|not happy|upset|furious|rude|refund|cancel (my|the) (lesson|booking|account))\b/i;
const PERSON = /\b(real person|human|manager|supervisor|someone (else|from the (school|office))|speak to (a|an|the) (person|instructor|owner))\b/i;
const HAPPY = /\b(thank you|thanks|great|perfect|awesome|wonderful|brilliant|lovely|appreciate it)\b/i;

function liveMood(lines) {
  const user = (lines || []).filter((l) => l.role === "user").slice(-6).map((l) => String(l.content || ""));
  if (!user.length) return { mood: "neutral", attention: false, reason: null };
  const upset = user.some((t) => UPSET.test(t));
  const person = user.some((t) => PERSON.test(t));
  const happy = user.slice(-2).some((t) => HAPPY.test(t));
  const mood = upset ? "frustrated" : happy ? "happy" : "neutral";
  const attention = upset || person;
  return { mood, attention, reason: upset ? "Caller sounds upset" : person ? "Asked for a person" : null };
}

module.exports = { liveMood };
