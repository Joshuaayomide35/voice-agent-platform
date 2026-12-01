import { useParams } from "react-router-dom";
import { PageHeader } from "@/layout/Shell";

const NAMES = {
  agents: ["Agents", "Create and manage your voice agents."],
  knowledge: ["Knowledge Base", "Guides and files your agents answer from."],
  "phone-numbers": ["Phone Numbers", "Numbers your agents answer and call from."],
  campaigns: ["Campaigns", "Outbound call lists and reminders."],
  calls: ["Calls", "Every call and chat with transcript and summary."],
  live: ["Live Now", "Calls and chats happening right now."],
  analytics: ["Analytics", "Calls, minutes, bookings and costs over time."],
  "crm-api": ["CRM & API", "CRM connection, API keys and webhooks."],
};

export default function Upcoming() {
  const { section } = useParams();
  const [title, desc] = NAMES[section] || ["Not found", ""];
  return (
    <div>
      <PageHeader title={title} description={desc} />
      <div className="rounded-md border border-dashed border-zinc-300 px-4 py-10 text-center text-sm text-zinc-500">
        {NAMES[section] ? "This section is being built and will appear here in a later phase." : "This page doesn't exist."}
      </div>
    </div>
  );
}
