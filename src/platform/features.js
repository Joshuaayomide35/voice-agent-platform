"use strict";
// School switches: what the platform admin turned on for a school. Off means the school
// can't use it: the server refuses it here, and the admin app hides it.
const LABEL = {
  web_assistant: "Built-in assistants",
  knowledge_upload: "Knowledge base uploads",
  website_agent: "Website agent",
  phone_calls: "Phone calls",
  outbound_campaigns: "Outbound calls",
  crm_actions: "CRM actions",
  platform_api: "API and webhooks",
};

const isOn = (school, key) => !!(school && school.features && school.features[key]);

// Throws 403 with a plain reason when the switch is off. The switches limit the school's own
// admins and staff only: the platform admin can do everything in every school.
function requireFeature(school, key, ctx) {
  if ((ctx && ctx.isSuper) || isOn(school, key)) return;
  throw Object.assign(new Error("feature_off"), {
    status: 403, code: "feature_off", feature: key,
    problems: [`${LABEL[key] || key} ${key === "phone_calls" || key === "outbound_campaigns" || key === "crm_actions" ? "are" : "is"} turned off for this school. The platform admin can turn ${key === "phone_calls" || key === "outbound_campaigns" || key === "crm_actions" ? "them" : "it"} on in Schools.`],
  });
}

module.exports = { LABEL, isOn, requireFeature };
