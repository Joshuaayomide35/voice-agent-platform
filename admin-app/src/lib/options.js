export { FEATURES } from "@/lib/features";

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
