export const TYPE_LABEL = {
  sales: "Sales", service: "Customer Service", onboarding: "Onboarding", reminders: "Reminders",
  all_in_one: "All-in-one", in_app_assistant: "In-app assistant", student_assistant: "Student assistant", custom: "Custom",
};
export const PROVIDER_LABEL = { grok: "Grok", openai: "OpenAI", none: "None" };
export const LANGUAGES = [
  ["auto", "Detect automatically"], ["en", "English"], ["en-US", "English (US)"], ["en-GB", "English (UK)"], ["es", "Spanish"],
  ["fr", "French"], ["de", "German"], ["pt", "Portuguese"], ["it", "Italian"], ["ru", "Russian"], ["uk", "Ukrainian"],
  ["pl", "Polish"], ["ar", "Arabic"], ["hi", "Hindi"], ["zh", "Chinese"], ["vi", "Vietnamese"], ["ko", "Korean"], ["tl", "Tagalog"],
];
export const TOOL_INFO = [
  { key: "lookup", label: "Look up", help: "Find students, lessons and availability" },
  { key: "book", label: "Book", help: "Book lessons and create leads" },
  { key: "update", label: "Update", help: "Change records, fill forms in the CRM" },
  { key: "transfer", label: "Transfer", help: "Pass the caller to another agent or a person" },
  { key: "take_message", label: "Take message", help: "Take a message and a callback time" },
];
export const voiceOf = (a) => (a.provider === "openai" ? a.openai_voice : a.voice);
export const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// Built-in assistants: added to every school by the platform, chat only, never on a phone number,
// never a knowledge base folder of their own, can be paused but not deleted.
export const BUILT_IN_TYPES = ["in_app_assistant", "student_assistant"];
export const isBuiltIn = (a) => BUILT_IN_TYPES.includes(a.type);
export const BUILT_IN_WHERE = { in_app_assistant: "Inside the CRM", student_assistant: "Student portal" };
export const BUILT_IN_JOB = { in_app_assistant: "Helps school admins use the CRM", student_assistant: "Answers students in the student portal" };
