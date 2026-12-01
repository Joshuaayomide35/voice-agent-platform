// Plain-language names for audit actions.
export const ACTIONS = {
  "auth.login": "Signed in",
  "auth.sso_login": "Signed in from CRM",
  "school.created": "Created school",
  "school.updated": "Edited school",
  "school.paused": "Paused school",
  "school.resumed": "Resumed school",
  "school.settings_updated": "Changed school settings",
  "user.invited": "Invited person",
  "user.updated": "Changed person",
  "user.removed": "Removed person",
  "user.reset_link": "Made password link",
  "user.invite_accepted": "Accepted invite",
  "user.password_reset": "Reset password",
  "user.sso_created": "Joined from CRM",
  "admin.view_as_started": "Started viewing as school",
  "admin.view_as_ended": "Stopped viewing as school",
  "admin.invited": "Invited platform admin",
  "admin.updated": "Changed platform admin",
  "admin.reset_link": "Made password link",
  "agent.created": "Created agent",
  "agent.updated": "Saved agent",
  "agent.copied": "Copied agent",
  "agent.paused": "Paused agent",
  "agent.resumed": "Resumed agent",
  "agent.deleted": "Deleted agent",
  "agent.rolled_back": "Rolled back agent",
  "knowledge.doc_added": "Added guide",
  "knowledge.doc_updated": "Edited guide",
  "knowledge.doc_removed": "Deleted guide",
  "knowledge.media_added": "Uploaded file",
  "knowledge.media_removed": "Deleted file",
};
export const actionLabel = (a) => ACTIONS[a] || a;

const FIELDS = { timezone: "Time zone", crm_school_id: "CRM ID", working_hours: "Hours", features: "Features", name: "Name", email: "Email", role: "Role", status: "Status" };
const VALUES = { school_admin: "Admin", school_staff: "Staff", super_admin: "Platform admin", active: "Active", paused: "Paused", disabled: "Turned off", invited: "Invited" };

// Short "field: old → new" summary of a change.
export function changeSummary(e) {
  const after = e.after || {};
  const before = e.before || {};
  const keys = Object.keys(after).filter((k) => JSON.stringify(after[k]) !== JSON.stringify(before[k]));
  const fmt = (v) => (v == null ? "–" : typeof v === "object" ? (Array.isArray(v) ? v.join(", ") : Object.entries(v).filter(([, x]) => x !== null).map(([k, x]) => (typeof x === "object" ? `${k} ${x.open}–${x.close}` : `${k.replace(/_/g, " ")} ${x === true ? "on" : x === false ? "off" : x}`)).join(", ")) : VALUES[v] || String(v).replace(/_/g, " "));
  return keys.slice(0, 3).map((k) => (before[k] !== undefined ? `${FIELDS[k] || k}: ${fmt(before[k])} → ${fmt(after[k])}` : `${FIELDS[k] || k}: ${fmt(after[k])}`)).join(" · ");
}
