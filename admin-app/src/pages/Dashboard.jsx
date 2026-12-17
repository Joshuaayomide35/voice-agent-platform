import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { get } from "@/lib/api";
import { useSession, canWrite } from "@/lib/session";
import SetupGuide from "@/components/SetupGuide";
import { PageHeader, Problems } from "@/layout/Shell";
import { Status } from "@/components/ui/status";

function Stat({ label, value, hint }) {
  return (
    <div className="px-4 py-3">
      <div className="text-xs text-zinc-500">{label}</div>
      <div className="num mt-1 text-2xl font-semibold">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-zinc-500">{hint}</div>}
    </div>
  );
}

export default function Dashboard() {
  const { me } = useSession();
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => { get(`/schools/${me.schoolId}/dashboard`).then(setD).catch(setError); }, [me.schoolId]);
  const s = me.school;
  const n = (v) => (d ? v : "–");

  return (
    <div>
      <PageHeader title={s.name} description={<>Time zone {s.timezone.replace(/_/g, " ")}{s.crm_school_id && <> · CRM ID <span className="num">{s.crm_school_id}</span></>}</>}>
        {s.status === "active" ? <Status tone="green">Active</Status> : <Status tone="amber">Paused</Status>}
      </PageHeader>
      <Problems error={error} />
      {canWrite(me) && <SetupGuide schoolId={me.schoolId} />}

      <div className="grid grid-cols-2 divide-x divide-y divide-zinc-200 rounded-md border border-zinc-200 md:grid-cols-4 md:divide-y-0">
        <Stat label="Chats today" value={n(d && d.chats.today)} />
        <Stat label="Chats, last 7 days" value={n(d && d.chats.week)} />
        <Stat label="Minutes, last 7 days" value={n(d && d.chats.minutes_week)} />
        <Stat label="Need follow-up" value={n(d && d.chats.attention)} hint={d && d.chats.attention ? "Frustrated or stuck admins" : null} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-2 text-sm font-medium">Team</h2>
          <div className="rounded-md border border-zinc-200 px-4 py-3 text-sm text-zinc-600">
            <span className="num text-zinc-900">{n(d && d.members.active)}</span> active, <span className="num text-zinc-900">{n(d && d.members.invited)}</span> invited.{" "}
            <Link to="/settings/team" className="text-zinc-900 underline underline-offset-4">Manage team</Link>
          </div>
        </section>
        <section>
          <h2 className="mb-2 text-sm font-medium">Agents</h2>
          <div className="rounded-md border border-zinc-200 px-4 py-3 text-sm text-zinc-600">
            Build and test your agents, and give them knowledge. <Link to="/agents" className="text-zinc-900 underline underline-offset-4">Open agents</Link>. Every call and chat is in <Link to="/calls" className="text-zinc-900 underline underline-offset-4">Calls</Link>.
          </div>
        </section>
      </div>
    </div>
  );
}
