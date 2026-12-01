import { useEffect, useState } from "react";
import { Check, PhoneIncoming, PhoneOutgoing, Globe, RotateCcw } from "lucide-react";
import { get, post } from "@/lib/api";
import { useSession, canWrite } from "@/lib/session";
import { MOOD_TONE } from "@/lib/phone";
import { PageHeader, Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Status, Tag } from "@/components/ui/status";
import { CallSheet } from "./Calls";

const ALL = "__all";
const when = (iso) => { const d = new Date(iso); return d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) + ", " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }); };
const ago = (iso) => {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return m + " min ago";
  const h = Math.round(m / 60);
  return h < 48 ? h + " h ago" : Math.round(h / 24) + " days ago";
};

// The Needs Attention queue: callbacks and flagged calls nobody has handled yet.
// embedded = inside the Calls page (no page title).
export default function FollowUps({ embedded = false, onCount }) {
  const { me } = useSession();
  const isSuper = me.role === "super_admin";
  const editable = canWrite(me);
  const [school, setSchool] = useState(isSuper ? (me.schoolId || ALL) : me.schoolId);
  const [schools, setSchools] = useState([]);
  const [state, setState] = useState("open");
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null);
  const [open, setOpen] = useState(null);
  const qs = `school=${school === ALL ? "all" : school}&state=${state}`;
  const load = () => get(`/reports/follow-ups?${qs}`).then((r) => { setD(r); onCount && onCount(r.open); }).catch(setError);
  useEffect(() => { if (isSuper && !embedded) get("/admin/schools").then((r) => setSchools(r.schools)).catch(() => {}); }, [isSuper, embedded]);
  useEffect(() => { setD(null); load(); }, [qs]); // eslint-disable-line
  const allSchools = isSuper && school === ALL;

  async function mark(item, handled) {
    setBusy(item.id); setError(null);
    try {
      await post(`/reports/follow-ups/${item.id}/handled`, { handled });
      setD((x) => ({ ...x, items: x.items.filter((y) => y.id !== item.id), open: x.open + (handled ? -1 : 1) }));
      onCount && onCount(d.open + (handled ? -1 : 1));
    } catch (e) { setError(e); } finally { setBusy(null); }
  }

  const controls = (
    <div className="flex items-center gap-2">
      {isSuper && !embedded && (
        <Select value={school} onValueChange={setSchool}>
          <SelectTrigger className="w-52" aria-label="School"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={ALL}>All schools</SelectItem>{schools.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
        </Select>
      )}
      <Select value={state} onValueChange={setState}>
        <SelectTrigger className="w-44" aria-label="Show"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="open">Open</SelectItem><SelectItem value="handled">Handled, last 30 days</SelectItem></SelectContent>
      </Select>
    </div>
  );

  return (
    <div>
      {embedded
        ? <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-zinc-500">{d ? (state === "open" ? `${d.open} open. Callbacks and calls the agent flagged for a person.` : "Follow-ups marked as handled, newest first.") : " "}</p>{controls}</div>
        : <PageHeader title="Follow-ups" description={d ? (state === "open" ? `${d.open} open across ${allSchools ? "all schools" : "this school"}.` : "Marked as handled in the last 30 days.") : " "}>{controls}</PageHeader>}
      <div className="mb-3"><Problems error={error} /></div>
      <div className="overflow-x-auto">
        <Table className="min-w-[960px]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>When</TableHead>{allSchools && <TableHead>School</TableHead>}<TableHead>Caller</TableHead><TableHead>Reason</TableHead>
              <TableHead className="w-[38%]">Message or summary</TableHead><TableHead>Agent</TableHead><TableHead className="text-right">{state === "open" ? "" : "Handled by"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(d ? d.items : []).map((c) => {
              const m = c.message || {};
              const number = m.callback_number || (c.direction === "inbound" ? c.from_number : c.to_number);
              const Icon = c.channel === "web" ? Globe : c.direction === "inbound" ? PhoneIncoming : PhoneOutgoing;
              return (
                <TableRow key={c.id} className="cursor-pointer align-top" onClick={() => setOpen(c)}>
                  <TableCell className="whitespace-nowrap"><div className="num text-zinc-700">{when(c.created_at)}</div><div className="text-xs text-zinc-500">{ago(c.created_at)}</div></TableCell>
                  {allSchools && <TableCell className="text-zinc-600">{c.school_name}</TableCell>}
                  <TableCell className="whitespace-nowrap">
                    <div className="flex items-center gap-1.5"><Icon className="h-3.5 w-3.5 text-zinc-400" />{m.caller_name || c.caller_name || <span className="text-zinc-500">Unknown</span>}</div>
                    {number && <div className="num text-xs text-zinc-500">{number}</div>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {c.callback_requested ? <Status tone="amber">Callback requested</Status> : <Status tone="red">Needs attention</Status>}
                    {c.mood === "frustrated" && <div className="mt-1"><Status tone={MOOD_TONE.frustrated}>Frustrated</Status></div>}
                    {c.after_hours && <Tag className="mt-1">After hours</Tag>}
                  </TableCell>
                  <TableCell className="text-zinc-700">
                    <p className="line-clamp-2">{m.message || c.summary || <span className="text-zinc-400">No message</span>}</p>
                    {m.best_time && <p className="mt-0.5 text-xs text-zinc-500">Best time: {m.best_time}</p>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-zinc-600">{c.agent_name || "—"}</TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    {state === "open"
                      ? editable && <Button size="sm" variant="outline" disabled={busy === c.id} onClick={() => mark(c, true)}><Check />{busy === c.id ? "Saving…" : "Mark as handled"}</Button>
                      : <div className="whitespace-nowrap text-right">
                          <div className="text-sm text-zinc-700">{c.handled_by_name || c.handled_by_email || "—"}</div>
                          <div className="num text-xs text-zinc-500">{when(c.handled_at)}</div>
                          {editable && <button className="mt-1 inline-flex items-center gap-1 text-xs text-zinc-500 underline-offset-4 hover:text-zinc-900 hover:underline" onClick={() => mark(c, false)}><RotateCcw className="h-3 w-3" />Reopen</button>}
                        </div>}
                  </TableCell>
                </TableRow>
              );
            })}
            {d && !d.items.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={allSchools ? 7 : 6} className="py-12 text-center text-zinc-500">{state === "open" ? "Nothing to follow up. Callbacks and flagged calls show up here." : "Nothing handled in the last 30 days."}</TableCell></TableRow>}
            {!d && !error && <TableRow className="hover:bg-transparent"><TableCell colSpan={7} className="py-12 text-center text-zinc-500">Loading…</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <CallSheet call={open} P={open ? `/schools/${open.school_id}` : ""} editable={editable} onClose={() => setOpen(null)} onChanged={load} />
    </div>
  );
}
