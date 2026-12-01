// Labels and formatting for phone numbers, calls and campaigns.
export const OUTCOME_LABEL = {
  booked: "Booked", info_given: "Info given", message_taken: "Message taken", callback_requested: "Callback requested",
  transferred: "Transferred", voicemail: "Voicemail", not_interested: "Not interested", no_answer: "No answer", other: "Other",
};
export const END_REASON_LABEL = {
  hangup: "Caller hung up", caller_hangup: "Caller hung up", agent_hangup: "Agent hung up", transferred: "Transferred", after_hours: "After hours",
  voicemail: "Voicemail reached", no_answer: "No answer", busy: "Busy", failed: "Failed", canceled: "Canceled", max_duration: "Max length reached",
  carrier_error: "Carrier error", user_ended: "Chat closed by user", opt_out: "Caller opted out", silence: "Silence timeout", client_closed: "Chat window closed", upstream_closed: "Voice service closed",
  upstream_unavailable: "Voice service unavailable", token_expired: "Sign-in expired", completed: "Ended", provider_closed: "Voice service closed", transfer_failed: "Transfer failed", call_ended: "Call ended",
};
export const STATUS_TONE = { completed: "green", in_progress: "green", transferring: "amber", ringing: "neutral", queued: "neutral", voicemail: "amber", no_answer: "red", busy: "red", failed: "red", canceled: "neutral" };
export const STATUS_LABEL = { completed: "Ended", in_progress: "Live", transferring: "Transferring", ringing: "Ringing", queued: "Queued", voicemail: "Voicemail", no_answer: "No answer", busy: "Busy", failed: "Failed", canceled: "Canceled" };
export const MOOD_TONE = { happy: "green", neutral: "neutral", frustrated: "red" };
export const ACTION_LABEL = {
  tool: "Tool", webhook: "Lookup webhook", transfer_agent: "Agent transfer", transfer_human: "Transfer to person", message: "Message taken",
  after_hours: "After hours", voicemail: "Voicemail", crm: "CRM",
};
export const CONTACT_TONE = { pending: "neutral", calling: "green", retry: "amber", done: "green", failed: "red" };
export const CONTACT_LABEL = { pending: "Waiting", calling: "Calling", retry: "Retry scheduled", done: "Done", failed: "Failed" };
export const CAMPAIGN_TONE = { draft: "neutral", active: "green", paused: "amber", completed: "neutral" };
export const CAMPAIGN_LABEL = { draft: "Draft", active: "Running", paused: "Paused", completed: "Completed" };
export const RESULT_LABEL = { no_answer: "No answer", busy: "Busy", failed: "Failed", voicemail: "Voicemail", answered: "Answered", lost: "Lost (retrying)" };
export const WINDOW_LABEL = { not_started: "Before the start date", ended: "After the end date", day: "Not a calling day", window: "Outside calling hours", quiet_hours: "Quiet hours" };
export const WEEKDAYS = [["mon", "Mon"], ["tue", "Tue"], ["wed", "Wed"], ["thu", "Thu"], ["fri", "Fri"], ["sat", "Sat"], ["sun", "Sun"]];

export const duration = (s) => { s = Math.max(0, Math.round(Number(s) || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
export const dollars = (cents) => "$" + ((Number(cents) || 0) / 100).toFixed(3);
export const phoneDisplay = (e) => e || "—";
export function shortTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) + " · " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" });
}
export const isE164 = (v) => /^\+[1-9]\d{6,14}$/.test(String(v || "").replace(/[\s().-]/g, ""));
