export const FEATURES = [
  { key: "web_assistant", label: "In-app assistant", help: "Nicky inside the CRM" },
  { key: "knowledge_upload", label: "Knowledge uploads", help: "School can add its own guides and files" },
  { key: "phone_calls", label: "Phone calls", help: "Agents answer and make calls" },
  { key: "outbound_campaigns", label: "Outbound campaigns", help: "Call lists and reminders" },
  { key: "crm_actions", label: "CRM actions", help: "Agents book and update records" },
  { key: "platform_api", label: "Platform API", help: "API keys and webhooks" },
];

let zones = null;
export function timeZones() {
  if (!zones) {
    try { zones = Intl.supportedValuesOf("timeZone"); } catch (_) { zones = ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Vienna", "Africa/Lagos"]; }
  }
  return zones;
}

export const DAYS = [
  ["mon", "Monday"], ["tue", "Tuesday"], ["wed", "Wednesday"], ["thu", "Thursday"], ["fri", "Friday"], ["sat", "Saturday"], ["sun", "Sunday"],
];
