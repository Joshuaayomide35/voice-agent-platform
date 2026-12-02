import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, PhoneIncoming, PhoneOutgoing, Globe, ChevronLeft, ChevronRight, AlertCircle, CheckCircle2, XCircle } from "lucide-react";
import { get, patch } from "@/lib/api";
import { useSession, canWrite } from "@/lib/session";
import { OUTCOME_LABEL, END_REASON_LABEL, STATUS_LABEL, STATUS_TONE, MOOD_TONE, ACTION_LABEL, duration, shortTime } from "@/lib/phone";
import { PageHeader, Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetBody, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Status, Tag } from "@/components/ui/status";
import TestCallDialog from "@/components/TestCallDialog";
import FollowUps from "./FollowUps";

// Call cost in dollars to a tenth of a cent (cost_cents keeps 4 decimals).
const usd3 = (cents) => (cents == null ? "—" : "$" + (Number(cents) / 100).toFixed(3));
const usd4 = (v) => (v == null ? "—" : "$" + Number(v).toFixed(4));
const tok = (n) => (n == null ? "—" : n >= 1000 ? (n / 1000).toFixed(1) + "k" : String(n));

const ALL = "__all";
const rowTime = (iso) => { const d = new Date(iso); return d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) + " · " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" }); };
const PAGE = 50;

export function AttentionBadge() {
  return <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-xs text-amber-800"><AlertCircle className="h-3 w-3" />Needs attention</span>;
}

// Calls page: the full history, and the Follow-ups (needs attention) queue.
export default function Calls() {
  const { me } = useSession();
  const [sp, setSp] = useSearchParams();
  const tab = sp.get("tab") === "follow-ups" ? "follow-ups" : "all";
  const [count, setCount] = useState(null);
  useEffect(() => { get(`/reports/follow-ups?school=${me.schoolId}&limit=1`).then((r) => setCount(r.open)).catch(() => {}); }, [me.schoolId]);
  const tabs = (
    <Tabs value={tab} onValueChange={(v) => setSp(v === "all" ? {} : { tab: v })} className="mb-4">
      <TabsList>
        <TabsTrigger value="all">All calls</TabsTrigger>
        <TabsTrigger value="follow-ups">Follow-ups{count ? <span className="num ml-1.5 rounded bg-zinc-100 px-1.5 text-xs text-zinc-700">{count}</span> : null}</TabsTrigger>
      </TabsList>
    </Tabs>
  );
  if (tab === "follow-ups") return <div><PageHeader title="Calls" description="Follow up on callbacks and calls the agent flagged." />{tabs}<FollowUps embedded onCount={setCount} /></div>;
  return <CallList tabs={tabs} />;
}

function CallList({ tabs }) {
  const { me } = useSession();
  const editable = canWrite(me);
  const P = `/schools/${me.schoolId}`;
  const [rows, setRows] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [q, setQ] = useState("");
  const [direction, setDirection] = useState(ALL);
  const [agent, setAgent] = useState(ALL);
  const [channel, setChannel] = useState(ALL);
  const [attention, setAttention] = useState(false);
  const [agents, setAgents] = useState([]);
  const [open, setOpen] = useState(null);
  const [testCall, setTestCall] = useState(false);
  const [error, setError] = useState(null);

  const load = () => {
    const qs = new URLSearchParams({ limit: PAGE, offset: page * PAGE });
    if (q.trim()) qs.set("q", q.trim());
    if (direction !== ALL) qs.set("direction", direction);
    if (agent !== ALL) qs.set("agent", agent);
    if (channel !== ALL) qs.set("channel", channel);
    if (attention) qs.set("attention", "1");
    return get(`${P}/calls?${qs}`).then((r) => { setRows(r.calls); setTotal(r.total); }).catch(setError);
  };
  useEffect(() => { get(`${P}/agents`).then((r) => setAgents(r.agents.filter((a) => !["in_app_assistant", "student_assistant"].includes(a.type)))).catch(() => {}); }, [me.schoolId]); // eslint-disable-line
  useEffect(() => { const t = setTimeout(load, q ? 250 : 0); return () => clearTimeout(t); }, [me.schoolId, page, q, direction, agent, channel, attention]); // eslint-disable-line
  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <div>
      <PageHeader title="Calls" description={rows ? `${total} ${total === 1 ? "call" : "calls"}` : " "}>
        {editable && <Button variant="outline" onClick={() => setTestCall(true)}><PhoneOutgoing />Test call</Button>}
      </PageHeader>
      {tabs}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
          <Input className="pl-8" placeholder="Search number or summary" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
        </div>
        <Select value={direction} onValueChange={(v) => { setDirection(v); setPage(0); }}>
          <SelectTrigger className="w-40" aria-label="Direction"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={ALL}>All directions</SelectItem><SelectItem value="inbound">Inbound</SelectItem><SelectItem value="outbound">Outbound</SelectItem></SelectContent>
        </Select>
        <Select value={channel} onValueChange={(v) => { setChannel(v); setPage(0); }}>
          <SelectTrigger className="w-40" aria-label="Channel"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={ALL}>Phone and web</SelectItem><SelectItem value="phone">Phone only</SelectItem><SelectItem value="web">Web only</SelectItem></SelectContent>
        </Select>
        <Select value={agent} onValueChange={(v) => { setAgent(v); setPage(0); }}>
          <SelectTrigger className="w-44" aria-label="Agent"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={ALL}>All agents</SelectItem>{agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
        </Select>
        <Button variant={attention ? "default" : "outline"} onClick={() => { setAttention(!attention); setPage(0); }} aria-pressed={attention}><AlertCircle />Needs attention</Button>
      </div>
      <div className="mb-3"><Problems error={error} /></div>
      <div className="overflow-x-auto">
        <Table className="min-w-[1040px]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Time</TableHead><TableHead>Agent</TableHead><TableHead>Channel</TableHead><TableHead>From</TableHead><TableHead>To</TableHead>
              <TableHead>Duration</TableHead><TableHead>End reason</TableHead><TableHead>Outcome</TableHead><TableHead>Mood</TableHead><TableHead className="text-right">Cost</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(rows || []).map((c) => (
              <TableRow key={c.id} className="cursor-pointer" onClick={() => setOpen(c)}>
                <TableCell className="num whitespace-nowrap text-zinc-700"><span className="inline-flex items-center gap-1.5">{c.needs_attention ? <AlertCircle className="h-4 w-4 text-warning" aria-label="Needs attention" /> : <span className="w-4" />}{rowTime(c.created_at)}</span></TableCell>
                <TableCell className="whitespace-nowrap">{c.agent_name || <span className="text-zinc-400">—</span>}</TableCell>
                <TableCell className="whitespace-nowrap"><span className="inline-flex items-center gap-1.5 text-zinc-700" title={(c.channel === "web" ? "Web" : "Phone") + ", " + c.direction}>{c.channel === "web" ? <Globe className="h-3.5 w-3.5 text-zinc-400" /> : c.direction === "inbound" ? <PhoneIncoming className="h-3.5 w-3.5 text-zinc-400" /> : <PhoneOutgoing className="h-3.5 w-3.5 text-zinc-400" />}{c.channel === "web" ? "Web" : "Phone"}{c.channel !== "web" && <span className="text-zinc-400">{c.direction === "inbound" ? "in" : "out"}</span>}{c.is_test && <Tag>Test</Tag>}</span></TableCell>
                <TableCell className="whitespace-nowrap text-zinc-700"><div className="num">{c.from_number || "—"}</div>{c.caller_name && <div className="text-xs text-zinc-500">{c.caller_name}</div>}</TableCell>
                <TableCell className="num whitespace-nowrap text-zinc-700">{c.to_number || "—"}</TableCell>
                <TableCell className="num text-zinc-700">{duration(c.duration_sec)}</TableCell>
                <TableCell className="whitespace-nowrap">{c.ended_at ? <Status tone={["no_answer", "busy", "failed", "carrier_error", "transfer_failed"].includes(c.end_reason || c.status) ? "red" : "green"}>{END_REASON_LABEL[c.end_reason] || STATUS_LABEL[c.status] || c.end_reason}</Status> : <Status tone={STATUS_TONE[c.status]}>{STATUS_LABEL[c.status]}</Status>}</TableCell>
                <TableCell className="whitespace-nowrap">{c.outcome ? <Tag>{OUTCOME_LABEL[c.outcome] || c.outcome}</Tag> : <span className="text-zinc-400">—</span>}</TableCell>
                <TableCell>{c.mood ? <Status tone={MOOD_TONE[c.mood]}>{c.mood.charAt(0).toUpperCase() + c.mood.slice(1)}</Status> : <span className="text-zinc-400">—</span>}</TableCell>
                <TableCell className="num text-right font-mono text-xs text-zinc-700" title={c.openai_cost_usd != null ? `OpenAI ${usd4(c.openai_cost_usd)}` : "Estimate"}>{usd3(c.cost_cents)}</TableCell>
              </TableRow>
            ))}
            {rows && !rows.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={10} className="py-10 text-center text-zinc-500">{q || attention || direction !== ALL || agent !== ALL ? "No calls match these filters." : "No calls yet. Calls to your numbers and test calls show up here."}</TableCell></TableRow>}
            {!rows && !error && <TableRow className="hover:bg-transparent"><TableCell colSpan={10} className="py-10 text-center text-zinc-500">Loading…</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <div className="mt-3 flex items-center justify-between text-sm text-zinc-500">
        <span><span className="num">{PAGE}</span> / page · Page <span className="num">{page + 1}</span> of <span className="num">{pages}</span> · <span className="num">{total}</span> calls</span>
        <div className="flex gap-1">
          <Button variant="outline" size="icon" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft /></Button>
          <Button variant="outline" size="icon" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight /></Button>
        </div>
      </div>
      <CallSheet call={open} P={P} editable={editable} onClose={() => setOpen(null)} onChanged={load} />
      <TestCallDialog open={testCall} onClose={() => setTestCall(false)} P={P} onPlaced={load} />
    </div>
  );
}

export function CallSheet({ call, P, editable, onClose, onChanged }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("transcript");
  useEffect(() => { if (!call) return; setD(null); setError(null); setTab("transcript"); get(`${P}/calls/${call.id}`).then(setD).catch(setError); }, [call && call.id]); // eslint-disable-line
  const c = (d && d.call) || call;
  async function resolve() {
    try { const r = await patch(`${P}/calls/${c.id}`, { needs_attention: false }); setD((x) => ({ ...x, call: r.call })); onChanged && onChanged(); } catch (e) { setError(e); }
  }
  return (
    <Sheet open={!!call} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-[560px]">
        {c && <>
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2"><span className="num">{c.direction === "inbound" ? c.from_number : c.to_number}</span>{c.needs_attention && <AttentionBadge />}</SheetTitle>
            <SheetDescription asChild>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-500">
                <span className="num">{shortTime(c.created_at)}</span>
                <span>{c.direction === "inbound" ? "Inbound" : "Outbound"} · {c.agent_name || "No agent"}</span>
                <span className="num">{duration(c.duration_sec)}</span>
                <span className="num">{usd3(c.cost_cents)}</span>
                {c.is_test && <Tag>Test call</Tag>}
                {c.after_hours && <Tag>After hours</Tag>}
              </div>
            </SheetDescription>
          </SheetHeader>
          <SheetBody>
            <Problems error={error} />
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList>
                <TabsTrigger value="transcript">Transcript</TabsTrigger>
                <TabsTrigger value="summary">Summary & Mood</TabsTrigger>
                <TabsTrigger value="actions">CRM / Tool Actions{d && d.actions.length ? <span className="num ml-1.5 text-xs text-zinc-400">{d.actions.length}</span> : null}</TabsTrigger>
              </TabsList>
              <TabsContent value="transcript">
                {!d && <p className="text-sm text-zinc-500">Loading…</p>}
                {d && !d.messages.length && <p className="text-sm text-zinc-500">No transcript for this call.</p>}
                <ol className="space-y-3">
                  {d && d.messages.map((m) => m.role === "system" ? (
                    <li key={m.seq} className="border-y border-dashed border-zinc-200 py-1.5 text-center text-xs text-zinc-500">{m.content}</li>
                  ) : (
                    <li key={m.seq} className="grid grid-cols-[88px_1fr] gap-3">
                      <div className="pt-0.5 text-xs">
                        <div className={m.role === "user" ? "font-medium text-zinc-900" : "font-medium text-zinc-500"}>{m.role === "user" ? "Caller" : m.agent_name || "Agent"}</div>
                        <div className="num text-zinc-400">{new Date(m.at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" })}</div>
                      </div>
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-800">{m.content}</p>
                    </li>
                  ))}
                </ol>
              </TabsContent>
              <TabsContent value="summary" className="space-y-5">
                <section>
                  <h3 className="mb-1.5 text-xs font-medium text-zinc-500">Summary</h3>
                  <p className="text-sm leading-relaxed text-zinc-800">{c.summary || (c.ended_at ? "No summary for this call." : "The summary is written when the call ends.")}</p>
                </section>
                {c.extracted && Object.keys(c.extracted).length > 0 && (
                  <section>
                    <h3 className="mb-1.5 text-xs font-medium text-zinc-500">Extracted data</h3>
                    <dl className="divide-y divide-zinc-100 rounded-md border border-zinc-200">
                      {Object.entries(c.extracted).map(([k, v]) => (
                        <div key={k} className="flex items-center justify-between gap-3 px-3 py-1.5 text-sm">
                          <dt className="num text-xs text-zinc-500">{k}</dt>
                          <dd className="text-zinc-900">{v === null ? <span className="text-zinc-400">Not mentioned</span> : v === true ? "Yes" : v === false ? "No" : String(v)}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                )}
                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  <Item label="Mood">{c.mood ? <Status tone={MOOD_TONE[c.mood]}>{c.mood.charAt(0).toUpperCase() + c.mood.slice(1)}</Status> : "—"}</Item>
                  <Item label="Outcome">{c.outcome ? OUTCOME_LABEL[c.outcome] || c.outcome : "—"}</Item>
                  <Item label="End reason">{END_REASON_LABEL[c.end_reason] || c.end_reason || STATUS_LABEL[c.status]}</Item>
                  <Item label="Callback requested">{c.callback_requested ? "Yes" : "No"}</Item>
                  <Item label="Voice provider">{c.provider === "openai" ? "OpenAI" : c.provider === "grok" ? "Grok" : "—"}</Item>
                  <Item label="Duration"><span className="num">{duration(c.duration_sec)}</span></Item>
                  <Item label="Carrier call ID"><span className="num break-all text-xs">{c.carrier_call_sid || "—"}</span></Item>
                </dl>
                {c.mood_reason && <p className="text-sm text-zinc-600">{c.mood_reason}</p>}
                <section aria-label="Cost and usage" className="rounded-md border border-zinc-200">
                  <h3 className="border-b border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-500">Cost and usage</h3>
                  <dl className="divide-y divide-zinc-100 text-sm">
                    <CostRow label="OpenAI Credit Used" note={c.openai_cost_usd == null ? "estimate" : c.usage_detail && c.usage_detail.source === "duration" ? "estimated from duration" : (c.usage_detail && c.usage_detail.model) || null}>
                      {c.openai_cost_usd != null ? usd4(c.openai_cost_usd) : c.cost_detail ? usd4((c.cost_detail.ai || 0) / 100) : "—"}
                    </CostRow>
                    {c.channel !== "web" && <CostRow label="Telephony Cost" note="Twilio, per started minute">{c.cost_detail ? usd4((c.cost_detail.carrier || 0) / 100) : "—"}</CostRow>}
                    <CostRow label="Total" strong>{usd4((c.cost_cents || 0) / 100)}</CostRow>
                    <CostRow label="Tokens" note="in / out / cached">{c.input_tokens != null ? `${tok(c.input_tokens)} / ${tok(c.output_tokens)} / ${tok(c.cached_tokens)}` : "—"}</CostRow>
                    <CostRow label="Latency" note="average reply">{c.avg_latency_ms ? `${c.avg_latency_ms} ms` : "—"}</CostRow>
                  </dl>
                </section>
                {c.needs_attention && editable && (
                  <div className="flex items-center justify-between rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    <span>Someone should follow up on this call.</span>
                    <Button variant="outline" size="sm" onClick={resolve}>Mark as handled</Button>
                  </div>
                )}
              </TabsContent>
              <TabsContent value="actions">
                {d && !d.actions.length && <p className="text-sm text-zinc-500">No tools or CRM actions were used on this call.</p>}
                <ol className="divide-y divide-zinc-200 rounded-md border border-zinc-200">
                  {d && d.actions.map((a) => (
                    <li key={a.id} className="px-3 py-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2 text-sm">
                          {a.ok ? <CheckCircle2 className="h-4 w-4 text-success" /> : <XCircle className="h-4 w-4 text-danger" />}
                          <span className="font-medium">{ACTION_LABEL[a.kind] || a.kind}</span>
                          {a.name && <span className="num text-zinc-500">{a.name}</span>}
                        </span>
                        <span className="num text-xs text-zinc-400">{new Date(a.at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" })}</span>
                      </div>
                      {(Object.keys(a.input || {}).length > 0 || Object.keys(a.output || {}).length > 0) && (
                        <pre className="num mt-2 max-h-48 overflow-auto rounded bg-zinc-50 px-2.5 py-2 text-xs text-zinc-700">{JSON.stringify({ ...(Object.keys(a.input || {}).length ? { input: a.input } : {}), ...(Object.keys(a.output || {}).length ? { result: a.output } : {}) }, null, 2)}</pre>
                      )}
                    </li>
                  ))}
                </ol>
              </TabsContent>
            </Tabs>
          </SheetBody>
        </>}
      </SheetContent>
    </Sheet>
  );
}

function Item({ label, children }) {
  return <div><dt className="text-xs text-zinc-500">{label}</dt><dd className="mt-0.5 text-zinc-900">{children}</dd></div>;
}

function CostRow({ label, note, strong, children }) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-3 py-1.5">
      <dt className="text-zinc-600">{label}{note && <span className="ml-1.5 text-xs text-zinc-400">{note}</span>}</dt>
      <dd className={"num font-mono text-xs " + (strong ? "font-semibold text-zinc-900" : "text-zinc-800")}>{children}</dd>
    </div>
  );
}
