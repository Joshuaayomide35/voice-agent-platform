// What the platform admin switched on for this school. Off means the school doesn't see it.
// The server refuses it too, so hiding is only for a clean screen.
export const FEATURES = [
  { key: "web_assistant", label: "Built-in assistants", help: "Nicky inside the CRM and the student portal.", group: "Assistants", on: true },
  { key: "knowledge_upload", label: "Knowledge base uploads", help: "The school adds its own guides and files for its agents.", group: "Assistants", on: true },
  { key: "website_agent", label: "Website agent", help: "Chat and voice for students and parents on the school's own website.", group: "Assistants", on: true },
  { key: "phone_calls", label: "Phone calls", help: "Buy or connect a number so agents answer calls.", group: "Phone", on: true },
  { key: "outbound_campaigns", label: "Outbound calls", help: "Call lists and reminder campaigns. Needs phone calls.", group: "Phone", on: false, needs: "phone_calls" },
  { key: "crm_actions", label: "CRM actions", help: "Agents look up students and book lessons in the school's own CRM.", group: "Connections", on: false },
  { key: "platform_api", label: "API and webhooks", help: "API keys, webhooks and API docs for the school's developers.", group: "Connections", on: false },
];
export const FEATURE_GROUPS = ["Assistants", "Phone", "Connections"];
export const defaultFeatures = () => Object.fromEntries(FEATURES.map((f) => [f.key, f.on]));
export const featureLabel = (key) => (FEATURES.find((f) => f.key === key) || { label: key }).label;

// What the signed-in person can use. The platform admin can use everything in every school.
export function featureOn(me, key) {
  if (me && me.role === "super_admin") return true;
  return schoolHas(me, key);
}
// What the school's own admins and staff can use.
export function schoolHas(me, key) {
  const f = me && me.school && me.school.features;
  if (!f) return true;               // platform pages without a school
  if (key === "outbound_campaigns") return !!f.phone_calls && !!f.outbound_campaigns;
  return !!f[key];
}
// Pages that need a switch. "crm-api" needs either of its two.
export const PAGE_NEEDS = {
  "/phone-numbers": ["phone_calls"],
  "/campaigns": ["outbound_campaigns"],
  "/crm-api": ["crm_actions", "platform_api"],
  "/api-docs": ["platform_api"],
  "/website-agent": ["website_agent"],
};
export const pageOn = (me, path) => !PAGE_NEEDS[path] || PAGE_NEEDS[path].some((k) => featureOn(me, k));
export const pageHiddenFromSchool = (me, path) => !!PAGE_NEEDS[path] && !PAGE_NEEDS[path].some((k) => schoolHas(me, k));
