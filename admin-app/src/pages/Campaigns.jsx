import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { Plus, Megaphone, Upload, Play, Pause, ArrowLeft, MoreHorizontal, Repeat } from "lucide-react";
import { get, post, patch, del, upload, formatTime } from "@/lib/api";
import { useSession, canWrite } from "@/lib/session";
import { CAMPAIGN_LABEL, CAMPAIGN_TONE, CONTACT_LABEL, CONTACT_TONE, RESULT_LABEL, WINDOW_LABEL, WEEKDAYS, OUTCOME_LABEL, duration, shortTime } from "@/lib/phone";
import { PageHeader, Problems } from "@/layout/Shell";
import { Notice } from "@/pages/PhoneNumbers";
import { CallSheet } from "@/pages/Calls";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetBody, SheetFooter, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { Status, Tag } from "@/components/ui/status";

function Progress({ done, failed, total }) {
  const pct = (n) => (total ? (n / total) * 100 : 0);
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-1.5 w-28 overflow-hidden rounded-full bg-zinc-100" role="img" aria-label={`${done} done, ${failed} failed of ${total}`}>
        <div className="h-full bg-zinc-900" style={{ width: pct(done) + "%" }} />
        <div className="h-full bg-zinc-400" style={{ width: pct(failed) + "%" }} />
      </div>
      <span className="num text-xs text-zinc-500">{done + failed}/{total}</span>
    </div>
  );
}

export default function Campaigns() {
  const nav = useNavigate();
  const { me } = useSession();
  const editable = canWrite(me);
  const P = `/schools/${me.schoolId}`;
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const load = () => get(`${P}/campaigns`).then(setData).catch(setError);
  useEffect(() => { load(); }, [me.schoolId]); // eslint-disable-line
  const act = async (fn) => { setError(null); try { await fn(); await load(); } catch (e) { setError(e); } };
  const list = data ? data.campaigns : null;

  return (
    <div>
      <PageHeader title="Dialer" description={list && list.length ? `${list.length} ${list.length === 1 ? "campaign" : "campaigns"}. Agents call people for you: from a list, or automatically when someone matches your rules.` : "Agents call people for you: from a list, or automatically when someone matches your rules."}>
        {editable && list && list.length > 0 && <Button onClick={() => setCreating("pick")}><Plus />Create campaign</Button>}
      </PageHeader>
      {data && !data.campaignsOn && <Notice>Outbound calls are turned off for this school, so its admins can't see this page. Only platform admins can set up and run campaigns here.</Notice>}
      <div className="mb-3"><Problems error={error} /></div>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Campaign</TableHead><TableHead>Agent</TableHead><TableHead>Calls from</TableHead><TableHead>Status</TableHead>
            <TableHead>Progress</TableHead><TableHead className="text-right">Remaining</TableHead><TableHead className="text-right">Failed</TableHead><TableHead>Created</TableHead><TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {(list || []).map((c) => (
            <TableRow key={c.id} className="cursor-pointer" onClick={() => nav(`/campaigns/${c.id}`)}>
              <TableCell>
                <span className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50"><Megaphone className="h-3.5 w-3.5 text-zinc-500" /></span>
                  <span className="font-medium">{c.name}</span>
                  {c.kind === "auto" && <Tag>Auto-enroll</Tag>}
                </span>
              </TableCell>
              <TableCell className="text-zinc-700">{c.agent_name || <span className="text-zinc-400">—</span>}</TableCell>
              <TableCell className="num text-zinc-700">{c.from_number || <span className="text-zinc-400">—</span>}</TableCell>
              <TableCell><Status tone={CAMPAIGN_TONE[c.status]}>{CAMPAIGN_LABEL[c.status]}</Status></TableCell>
              <TableCell><Progress done={c.done} failed={c.failed} total={c.contacts} /></TableCell>
              <TableCell className="num text-right text-zinc-700">{c.remaining}</TableCell>
              <TableCell className="num text-right text-zinc-700">{c.failed}</TableCell>
              <TableCell className="num text-zinc-500">{formatTime(c.created_at)}</TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                {editable && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions for ${c.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => nav(`/campaigns/${c.id}`)}>Open</DropdownMenuItem>
                      {c.status !== "completed" && <DropdownMenuItem onSelect={() => act(() => patch(`${P}/campaigns/${c.id}`, { status: c.status === "active" ? "paused" : "active" }))}>{c.status === "active" ? "Pause" : "Start"}</DropdownMenuItem>}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem destructive onSelect={() => setDeleting(c)}>Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </TableCell>
            </TableRow>
          ))}
          {list && !list.length && (
            <TableRow className="hover:bg-transparent"><TableCell colSpan={9} className="p-0">
              <div className="px-6 py-10 text-center">
                <div className="text-base font-semibold text-zinc-900">Create your first campaign</div>
                <p className="mt-1 text-sm text-zinc-500">Pick how this campaign should run.</p>
                {editable ? <KindPicker onPick={(k) => setCreating(k)} /> : <p className="mt-3 text-sm text-zinc-500">An admin can create campaigns here.</p>}
              </div>
            </TableCell></TableRow>
          )}
          {!list && !error && <TableRow className="hover:bg-transparent"><TableCell colSpan={9} className="py-10 text-center text-zinc-500">Loading…</TableCell></TableRow>}
        </TableBody>
      </Table>
      <Sheet open={creating === "pick"} onOpenChange={(o) => !o && setCreating(false)}>
        <SheetContent className="sm:max-w-[520px]">
          <SheetHeader><SheetTitle>Create campaign</SheetTitle><SheetDescription>Pick how this campaign should run.</SheetDescription></SheetHeader>
          <SheetBody><KindPicker onPick={(k) => setCreating(k)} column /></SheetBody>
        </SheetContent>
      </Sheet>
      <CampaignSheet open={creating === "standard" || creating === "auto"} kind={creating === "auto" ? "auto" : "standard"} onClose={() => setCreating(false)} P={P} onSaved={(c) => { setCreating(false); nav(`/campaigns/${c.id}`); }} />
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        {deleting && (
          <AlertDialogContent>
            <AlertDialogTitle>Delete {deleting.name}?</AlertDialogTitle>
            <AlertDialogDescription>The campaign and its contact list are deleted. Calls already made stay in Calls.</AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction destructive onClick={() => { const c = deleting; setDeleting(null); act(() => del(`${P}/campaigns/${c.id}`)); }}>Delete campaign</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
}

const DEFAULT = { name: "", agent_id: "", phone_number_id: "", days: ["mon", "tue", "wed", "thu", "fri"], window_start: "09:00", window_end: "18:00", start_date: "", end_date: "",
  quiet: true, quiet_start: "20:00", quiet_end: "09:00", max_attempts: 3, retry_minutes: 60, retry_on: ["no_answer", "busy", "failed", "voicemail"], voicemail_action: "hangup", max_concurrent: 2,
  rules: { callback_requested: true, after_hours: false, needs_attention: false, missed: false, all_callers: false }, delay_minutes: 5 };

function toForm(c) {
  if (!c) return { ...DEFAULT };
  const s = c.schedule || {}, q = c.quiet_hours || {};
  return { name: c.name, agent_id: c.agent_id || "", phone_number_id: c.phone_number_id || "", days: s.days || [], window_start: s.window_start || "", window_end: s.window_end || "", start_date: s.start_date || "", end_date: s.end_date || "",
    quiet: !!q.start, quiet_start: q.start || "20:00", quiet_end: q.end || "09:00", max_attempts: c.max_attempts, retry_minutes: c.retry_minutes, retry_on: c.retry_on || [], voicemail_action: c.voicemail_action, max_concurrent: c.max_concurrent,
    rules: { ...DEFAULT.rules, ...((c.enroll && c.enroll.rules) || {}) }, delay_minutes: c.enroll && c.enroll.delay_minutes != null ? c.enroll.delay_minutes : 5 };
}

function CampaignSheet({ open, onClose, P, onSaved, campaign, kind = "standard" }) {
  const auto = campaign ? campaign.kind === "auto" : kind === "auto";
  const [f, setF] = useState(DEFAULT);
  const [agents, setAgents] = useState([]);
  const [numbers, setNumbers] = useState([]);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const toggle = (k, v) => setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));
  useEffect(() => {
    if (!open) return;
    setF(toForm(campaign)); setFile(null); setError(null);
    Promise.all([get(`${P}/agents`), get(`${P}/phone-numbers`)]).then(([a, n]) => {
      setAgents(a.agents.filter((x) => !["in_app_assistant", "student_assistant"].includes(x.type))); setNumbers(n.numbers.filter((x) => x.status === "active"));
    }).catch(setError);
  }, [open]); // eslint-disable-line

  async function save(e) {
    e.preventDefault();
    setBusy(true); setError(null);
    const body = {
      name: f.name, agent_id: f.agent_id || null, phone_number_id: f.phone_number_id || null,
      schedule: { days: f.days, ...(f.window_start && f.window_end ? { window_start: f.window_start, window_end: f.window_end } : {}), ...(f.start_date ? { start_date: f.start_date } : {}), ...(f.end_date ? { end_date: f.end_date } : {}) },
      quiet_hours: f.quiet ? { start: f.quiet_start, end: f.quiet_end } : {},
      max_attempts: Number(f.max_attempts), retry_minutes: Number(f.retry_minutes), retry_on: f.retry_on, voicemail_action: f.voicemail_action, max_concurrent: Number(f.max_concurrent),
      ...(auto ? { enroll: { rules: f.rules, delay_minutes: Number(f.delay_minutes) } } : {}),
      ...(!campaign ? { kind: auto ? "auto" : "standard" } : {}),
    };
    try {
      const r = campaign ? await patch(`${P}/campaigns/${campaign.id}`, body) : await post(`${P}/campaigns`, body);
      if (file) await upload(`${P}/campaigns/${r.campaign.id}/contacts?filename=${encodeURIComponent(file.name)}`, file);
      onSaved(r.campaign);
    } catch (err) { setError(err); } finally { setBusy(false); }
  }

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-[520px]">
        <form onSubmit={save} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>{campaign ? "Campaign settings" : auto ? "Create auto-enroll campaign" : "Create standard campaign"}</SheetTitle>
            <SheetDescription>{auto ? "People are added by themselves when a call matches your rules, or when your CRM sends them in. The agent calls them inside the calling hours." : "The agent calls each contact in the list, only inside the calling hours, and tries again when nobody answers."}</SheetDescription>
          </SheetHeader>
          <SheetBody className="space-y-5">
            <div className="space-y-1.5"><Label htmlFor="c-name">Name</Label><Input id="c-name" maxLength={120} placeholder="Road test reminders" value={f.name} onChange={(e) => set("name", e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Agent</Label>
                <Select value={f.agent_id} onValueChange={(v) => set("agent_id", v)}><SelectTrigger aria-label="Agent"><SelectValue placeholder="Pick an agent" /></SelectTrigger>
                  <SelectContent>{agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select>
              </div>
              <div className="space-y-1.5">
                <Label>Call from</Label>
                <Select value={f.phone_number_id} onValueChange={(v) => set("phone_number_id", v)}><SelectTrigger aria-label="Call from"><SelectValue placeholder="Pick a number" /></SelectTrigger>
                  <SelectContent>{numbers.map((n) => <SelectItem key={n.id} value={n.id}><span className="num">{n.e164}</span></SelectItem>)}</SelectContent></Select>
              </div>
            </div>
            {auto && (
              <fieldset className="space-y-3">
                <legend className="text-sm font-medium">Add someone when</legend>
                <div className="divide-y divide-zinc-200 rounded-md border border-zinc-200">
                  {ENROLL_RULES.map(([k, l, h]) => (
                    <label key={k} className="flex cursor-pointer items-start gap-3 px-3 py-2.5">
                      <input type="checkbox" className="mt-0.5 accent-brand-600" checked={!!f.rules[k]} onChange={(e) => set("rules", { ...f.rules, [k]: e.target.checked })} />
                      <span><span className="block text-sm text-zinc-900">{l}</span><span className="block text-xs text-zinc-500">{h}</span></span>
                    </label>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="c-delay" className="shrink-0">Wait before calling</Label>
                  <Input id="c-delay" type="number" min={0} max={10080} className="num w-24" value={f.delay_minutes} onChange={(e) => set("delay_minutes", e.target.value)} />
                  <span className="text-sm text-zinc-500">minutes</span>
                </div>
                <p className="text-xs text-zinc-500">Each phone number is added once per campaign. Your CRM can also add people through the API (POST /v1/campaigns/:id/contacts).</p>
              </fieldset>
            )}
            {!campaign && !auto && (
              <div className="space-y-1.5">
                <Label htmlFor="c-file">Contact list</Label>
                <Input id="c-file" type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(e) => setFile(e.target.files[0] || null)} />
                <p className="text-xs text-zinc-500">CSV or Excel (.xlsx). Needs a <span className="num">phone</span> column; <span className="num">name</span> and any other columns become details the agent can use, like <span className="num">{"{{lesson_date}}"}</span>.</p>
              </div>
            )}
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium">Schedule</legend>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Calling days">
                {WEEKDAYS.map(([d, l]) => (
                  <button key={d} type="button" aria-pressed={f.days.includes(d)} onClick={() => toggle("days", d)}
                    className={"h-8 rounded-md border px-2.5 text-sm " + (f.days.includes(d) ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 text-zinc-700 hover:bg-zinc-50")}>{l}</button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label htmlFor="c-ws">Calling hours from</Label><Input id="c-ws" type="time" className="num" value={f.window_start} onChange={(e) => set("window_start", e.target.value)} /></div>
                <div className="space-y-1.5"><Label htmlFor="c-we">to</Label><Input id="c-we" type="time" className="num" value={f.window_end} onChange={(e) => set("window_end", e.target.value)} /></div>
                <div className="space-y-1.5"><Label htmlFor="c-sd">Start date</Label><Input id="c-sd" type="date" className="num" value={f.start_date} onChange={(e) => set("start_date", e.target.value)} /></div>
                <div className="space-y-1.5"><Label htmlFor="c-ed">End date</Label><Input id="c-ed" type="date" className="num" value={f.end_date} onChange={(e) => set("end_date", e.target.value)} /></div>
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600" checked={f.quiet} onChange={(e) => set("quiet", e.target.checked)} />Quiet hours (never call)</label>
              {f.quiet && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5"><Label htmlFor="c-qs">From</Label><Input id="c-qs" type="time" className="num" value={f.quiet_start} onChange={(e) => set("quiet_start", e.target.value)} /></div>
                  <div className="space-y-1.5"><Label htmlFor="c-qe">to</Label><Input id="c-qe" type="time" className="num" value={f.quiet_end} onChange={(e) => set("quiet_end", e.target.value)} /></div>
                </div>
              )}
              <p className="text-xs text-zinc-500">Times are in the school's time zone.</p>
            </fieldset>
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium">Retries</legend>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5"><Label htmlFor="c-ma">Attempts</Label><Input id="c-ma" type="number" min={1} max={10} className="num" value={f.max_attempts} onChange={(e) => set("max_attempts", e.target.value)} /></div>
                <div className="space-y-1.5"><Label htmlFor="c-rm">Wait (minutes)</Label><Input id="c-rm" type="number" min={5} max={10080} className="num" value={f.retry_minutes} onChange={(e) => set("retry_minutes", e.target.value)} /></div>
                <div className="space-y-1.5"><Label htmlFor="c-mc">At the same time</Label><Input id="c-mc" type="number" min={1} max={20} className="num" value={f.max_concurrent} onChange={(e) => set("max_concurrent", e.target.value)} /></div>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                <span className="text-zinc-500">Try again on:</span>
                {["no_answer", "busy", "failed", "voicemail"].map((r) => <label key={r} className="flex items-center gap-1.5"><input type="checkbox" className="accent-brand-600" checked={f.retry_on.includes(r)} onChange={() => toggle("retry_on", r)} />{RESULT_LABEL[r]}</label>)}
              </div>
            </fieldset>
            <div className="space-y-1.5">
              <Label>When voicemail answers</Label>
              <Select value={f.voicemail_action} onValueChange={(v) => set("voicemail_action", v)}><SelectTrigger aria-label="Voicemail"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="hangup">Hang up</SelectItem><SelectItem value="leave_message">Leave the agent's voicemail message</SelectItem></SelectContent></Select>
              <p className="text-xs text-zinc-500">Voicemail is detected automatically. The message is set on the agent (Phone & transfers).</p>
            </div>
            <Problems error={error} />
          </SheetBody>
          <SheetFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy || !f.name.trim() || (auto && !Object.values(f.rules).some(Boolean))}>{busy ? "Saving…" : campaign ? "Save" : "Create campaign"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function CampaignDetail() {
  const { id } = useParams();
  const { me } = useSession();
  const editable = canWrite(me);
  const P = `/schools/${me.schoolId}`;
  const [d, setD] = useState(null);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);
  const [openCall, setOpenCall] = useState(null);
  const [note, setNote] = useState(null);
  const [adding, setAdding] = useState(false);
  const fileRef = useRef(null);
  const load = () => get(`${P}/campaigns/${id}${filter !== "all" ? "?status=" + filter : ""}`).then(setD).catch(setError);
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [id, filter]); // eslint-disable-line
  const act = async (fn) => { setError(null); try { await fn(); await load(); } catch (e) { setError(e); } };
  if (!d) return <div><Problems error={error} />{!error && <p className="text-sm text-zinc-500">Loading…</p>}</div>;
  const c = d.campaign, k = d.counts;
  const total = k.pending + k.calling + k.retry + k.done + k.failed;
  const s = c.schedule || {}, q = c.quiet_hours || {};

  async function addFile(file) {
    if (!file) return;
    await act(async () => { const r = await upload(`${P}/campaigns/${id}/contacts?filename=${encodeURIComponent(file.name)}`, file); setNote(`${r.added} contacts added` + (r.duplicates ? `, ${r.duplicates} already in the list` : "") + (r.invalid ? `, ${r.invalid} rows without a valid phone number skipped` : "") + "."); });
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div>
      <Link to="/campaigns" className="mb-3 inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900"><ArrowLeft className="h-4 w-4" />Dialer</Link>
      <PageHeader title={c.name} description={<span className="flex items-center gap-3"><Status tone={CAMPAIGN_TONE[c.status]}>{CAMPAIGN_LABEL[c.status]}</Status>
        {c.status === "active" && <span className="text-zinc-500">{d.window.ok ? "Calling now" : "Waiting: " + (WINDOW_LABEL[d.window.reason] || d.window.reason)}</span>}</span>}>
        {editable && <>
          <input ref={fileRef} type="file" accept=".csv,.xlsx" className="hidden" onChange={(e) => addFile(e.target.files[0])} />
          <Button variant="outline" onClick={() => setAdding(true)}><Plus />Add a contact</Button>
          <Button variant="outline" onClick={() => fileRef.current && fileRef.current.click()}><Upload />Upload contacts</Button>
          <Button variant="outline" onClick={() => setEditing(true)}>Settings</Button>
          {c.status !== "completed" && (c.status === "active"
            ? <Button onClick={() => act(() => patch(`${P}/campaigns/${id}`, { status: "paused" }))}><Pause />Pause</Button>
            : <Button onClick={() => act(() => patch(`${P}/campaigns/${id}`, { status: "active" }))} disabled={!total && c.kind !== "auto"}><Play />Start</Button>)}
        </>}
      </PageHeader>
      <div className="mb-3 space-y-2"><Problems error={error} />{note && <p className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">{note}</p>}</div>
      <div className="mb-5 grid grid-cols-2 divide-x divide-zinc-200 rounded-md border border-zinc-200 sm:grid-cols-5">
        {[["Contacts", total], ["Waiting", k.pending], ["Calling", k.calling], ["Retry scheduled", k.retry], ["Done", k.done]].map(([l, n]) => (
          <div key={l} className="px-4 py-3"><div className="text-xs text-zinc-500">{l}</div><div className="num mt-1 text-xl font-semibold">{n}</div></div>
        ))}
      </div>
      <dl className="mb-5 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
        <div><dt className="text-xs text-zinc-500">Calling days and hours</dt><dd className="mt-0.5">{(s.days && s.days.length ? s.days.map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join(", ") : "Every day")}{s.window_start ? <span className="num">, {s.window_start}–{s.window_end}</span> : ""}</dd></div>
        <div><dt className="text-xs text-zinc-500">Quiet hours</dt><dd className="num mt-0.5">{q.start ? `${q.start}–${q.end}` : "None"}</dd></div>
        <div><dt className="text-xs text-zinc-500">Retries</dt><dd className="mt-0.5"><span className="num">{c.max_attempts}</span> attempts, <span className="num">{c.retry_minutes}</span> min apart</dd></div>
        <div><dt className="text-xs text-zinc-500">{c.kind === "auto" ? "Adds people when" : "Failed"}</dt><dd className="mt-0.5">{c.kind === "auto"
          ? (ENROLL_RULES.filter(([key]) => c.enroll && c.enroll.rules && c.enroll.rules[key]).map(([, l]) => l.toLowerCase()).join(", ") || "only through the API") + (c.enroll && c.enroll.delay_minutes ? `, after ${c.enroll.delay_minutes} min` : "")
          : <span className="num">{k.failed}</span>}</dd></div>
      </dl>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-medium">Contacts</h2>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-44" aria-label="Contact status"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All contacts</SelectItem>{Object.entries(CONTACT_LABEL).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent"><TableHead>Phone</TableHead><TableHead>Name</TableHead><TableHead>Details</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Attempts</TableHead><TableHead>Last result</TableHead><TableHead>Next attempt</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          {d.contacts.map((x) => {
            const call = x.last_call_id && d.calls.find((y) => y.id === x.last_call_id);
            return (
              <TableRow key={x.id} className={call ? "cursor-pointer" : ""} onClick={() => call && setOpenCall(call)}>
                <TableCell className="num">{x.phone}</TableCell>
                <TableCell>{x.name || <span className="text-zinc-400">—</span>}</TableCell>
                <TableCell className="max-w-[16rem] truncate text-xs text-zinc-500">{Object.entries(x.variables || {}).map(([a, b]) => `${a}: ${b}`).join(" · ") || "—"}</TableCell>
                <TableCell><Status tone={CONTACT_TONE[x.status]}>{CONTACT_LABEL[x.status]}</Status></TableCell>
                <TableCell className="num text-right">{x.attempts}<span className="text-zinc-400">/{c.max_attempts}</span></TableCell>
                <TableCell className="text-zinc-700">{x.last_result ? OUTCOME_LABEL[x.last_result] || RESULT_LABEL[x.last_result] || x.last_result : <span className="text-zinc-400">—</span>}{call && <span className="num ml-1.5 text-xs text-zinc-400">{duration(call.duration_sec)}</span>}</TableCell>
                <TableCell className="num text-zinc-500">{x.status === "retry" || (x.status === "pending" && new Date(x.next_attempt_at) > new Date()) ? shortTime(x.next_attempt_at) : "—"}</TableCell>
              </TableRow>
            );
          })}
          {!d.contacts.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={7} className="py-10 text-center text-zinc-500">{filter === "all" ? "No contacts yet. Upload a CSV or Excel file with a phone column." : "No contacts with this status."}</TableCell></TableRow>}
        </TableBody>
      </Table>
      <CampaignSheet open={editing} campaign={c} onClose={() => setEditing(false)} P={P} onSaved={() => { setEditing(false); load(); }} />
      <AddContactSheet open={adding} P={P} id={id} onClose={() => setAdding(false)} onAdded={(m) => { setAdding(false); setNote(m); load(); }} />
      <CallSheet call={openCall} P={P} editable={editable} onClose={() => setOpenCall(null)} onChanged={load} />
    </div>
  );
}

const ENROLL_RULES = [
  ["callback_requested", "A caller asks for a callback", "The agent marked the call as wanting a call back."],
  ["missed", "A call is missed or very short", "Under 15 seconds, no answer or failed. Good for calling back missed leads."],
  ["after_hours", "Someone calls after hours", "Calls outside the school's opening hours."],
  ["needs_attention", "A call needs attention", "Calls the agent flagged for a person to follow up."],
  ["all_callers", "Anyone calls", "Every inbound caller, for example a thank-you or follow-up call."],
];

function KindPicker({ onPick, column = false }) {
  const Card = ({ kind, icon: Icon, title, text }) => (
    <button type="button" onClick={() => onPick(kind)} className="flex w-full flex-col items-start rounded-md border border-zinc-200 bg-white p-4 text-left hover:border-zinc-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600">
      <span className="mb-3 flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50"><Icon className="h-4 w-4 text-zinc-600" /></span>
      <span className="text-sm font-medium text-zinc-900">{title}</span>
      <span className="mt-1 text-xs text-zinc-500">{text}</span>
    </button>
  );
  return (
    <div className={"mx-auto mt-5 grid max-w-xl gap-3 " + (column ? "grid-cols-1" : "sm:grid-cols-2")}>
      <Card kind="standard" icon={Upload} title="Standard campaign" text="Upload a CSV or Excel list. The agent calls everyone on it." />
      <Card kind="auto" icon={Repeat} title="Auto-enroll campaign" text="People are added by themselves when a call matches your rules, or when your CRM sends them." />
    </div>
  );
}

function AddContactSheet({ open, onClose, P, id, onAdded }) {
  const [f, setF] = useState({ phone: "", name: "", delay: "0" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => { if (open) { setF({ phone: "", name: "", delay: "0" }); setError(null); } }, [open]);
  async function save(e) {
    e.preventDefault(); setBusy(true); setError(null);
    try {
      const r = await post(`${P}/campaigns/${id}/enroll`, { phone: f.phone, name: f.name, delay_minutes: Number(f.delay) });
      onAdded(r.added ? `${f.name || f.phone} added.` : `${f.phone} is already in this campaign.`);
    } catch (err) { setError(err); } finally { setBusy(false); }
  }
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-md">
        <form onSubmit={save} className="flex h-full flex-col">
          <SheetHeader><SheetTitle>Add a contact</SheetTitle><SheetDescription>The agent calls them inside the campaign's calling hours.</SheetDescription></SheetHeader>
          <SheetBody className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="ac-phone">Phone</Label><Input id="ac-phone" className="num" required value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="+1 555 123 4567" /></div>
            <div className="space-y-1.5"><Label htmlFor="ac-name">Name <span className="font-normal text-zinc-500">(optional)</span></Label><Input id="ac-name" maxLength={120} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
            <div className="space-y-1.5"><Label htmlFor="ac-delay">Call after (minutes)</Label><Input id="ac-delay" type="number" min={0} max={10080} className="num w-28" value={f.delay} onChange={(e) => setF({ ...f, delay: e.target.value })} /></div>
            <Problems error={error} />
          </SheetBody>
          <SheetFooter><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy || !f.phone.trim()}>{busy ? "Adding…" : "Add contact"}</Button></SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
