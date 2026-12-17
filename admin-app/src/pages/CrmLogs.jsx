import { useEffect, useState } from "react";
import { Check, Copy, RotateCw, Send } from "lucide-react";
import { get, post, put, formatTime } from "@/lib/api";
import { PageHeader, Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Status } from "@/components/ui/status";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";

const TONE = { succeeded: "green", pending: "amber", delivering: "blue", failed: "red" };
const LABEL = { succeeded: "Sent", pending: "Waiting to retry", delivering: "Sending", failed: "Failed" };

// Platform > CRM Call Logs: every finished call of every school goes to one CRM address.
export default function CrmLogs() {
  const [d, setD] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState(null);       // { ok, text }
  const [secret, setSecret] = useState(null);   // shown once
  const [rotate, setRotate] = useState(false);
  const [days, setDays] = useState("7");

  async function load() {
    try {
      const r = await get("/admin/crm-logs");
      setD(r);
      setForm((f) => f || { url: r.settings.url, enabled: r.settings.enabled, include_transcript: r.settings.include_transcript, include_test_calls: r.settings.include_test_calls });
    } catch (e) { setError(e); }
  }
  useEffect(() => { load(); }, []);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const s = d && d.settings;
  const dirty = s && form && (form.url !== s.url || form.enabled !== s.enabled || form.include_transcript !== s.include_transcript || form.include_test_calls !== s.include_test_calls);

  async function run(name, fn) {
    setBusy(name); setError(null); setNote(null);
    try { await fn(); await load(); } catch (e) { setError(e); } finally { setBusy(""); }
  }
  const save = (e) => { e.preventDefault(); run("save", async () => { const r = await put("/admin/crm-logs", form); if (r.secret) setSecret(r.secret); setNote({ ok: true, text: "Saved." }); }); };
  const sendTest = () => run("test", async () => { const r = await post("/admin/crm-logs/test"); setNote(r.ok ? { ok: true, text: `Test log delivered (HTTP ${r.code}).` } : { ok: false, text: `Test log not delivered: ${r.error}.` }); });
  const backfill = () => run("backfill", async () => { const r = await post("/admin/crm-logs/backfill", { days: Number(days) }); setNote({ ok: true, text: r.queued ? `${r.queued} past ${r.queued === 1 ? "call" : "calls"} queued.` : "Nothing to send: every call in that period was already sent." }); });

  return (
    <div>
      <PageHeader title="CRM Call Logs" description="Every finished call from every school is sent to your CRM, with the school's CRM school ID, so it's filed under the right school." />
      <Problems error={error} />

      <form onSubmit={save} className="max-w-3xl divide-y divide-zinc-200 rounded-md border border-zinc-200 bg-white">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div>
            <div className="text-sm font-medium text-zinc-900">Send call logs</div>
            <div className="text-xs text-zinc-500">When it's off, nothing is sent. Logs already waiting go out once it's back on.</div>
          </div>
          <div className="flex items-center gap-3">
            {s && (s.ready ? <Status tone="green">On</Status> : <Status tone="neutral">Off</Status>)}
            <Switch aria-label="Send call logs" checked={!!(form && form.enabled)} onCheckedChange={(v) => set("enabled", v)} disabled={!form} />
          </div>
        </div>
        <div className="space-y-1.5 px-4 py-3">
          <Label htmlFor="crm-url">CRM address</Label>
          <Input id="crm-url" className="num" type="url" inputMode="url" autoComplete="off" placeholder="https://crm.drivingschoolsoftware.com/voice/call-logs" value={form ? form.url : ""} onChange={(e) => set("url", e.target.value)} />
          <p className="text-xs text-zinc-500">Must start with https://. We send one POST per call.</p>
        </div>
        <label htmlFor="crm-tr" className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3">
          <span><span className="block text-sm text-zinc-900">Include the full transcript</span><span className="block text-xs text-zinc-500">Every line said by the caller and the agent. Off sends the summary only.</span></span>
          <Switch id="crm-tr" checked={!!(form && form.include_transcript)} onCheckedChange={(v) => set("include_transcript", v)} disabled={!form} />
        </label>
        <label htmlFor="crm-test" className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3">
          <span><span className="block text-sm text-zinc-900">Include test calls</span><span className="block text-xs text-zinc-500">Calls made with Test agent in the editor.</span></span>
          <Switch id="crm-test" checked={!!(form && form.include_test_calls)} onCheckedChange={(v) => set("include_test_calls", v)} disabled={!form} />
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="text-sm">
            <span className="text-zinc-500">Signing secret </span>
            <span className="num text-zinc-900">{s ? (s.secret_set ? `set, ends in ${s.secret_hint}` : "made when you first turn it on") : "…"}</span>
          </div>
          {s && s.secret_set && <Button type="button" variant="outline" size="sm" onClick={() => setRotate(true)}><RotateCw />Make a new secret</Button>}
        </div>
        <div className="flex flex-wrap items-center gap-2 px-4 py-3">
          <Button type="submit" disabled={!dirty || busy === "save"}>{busy === "save" ? "Saving…" : "Save changes"}</Button>
          <Button type="button" variant="outline" onClick={sendTest} disabled={!s || !s.url || !s.secret_set || dirty || !!busy}><Send />{busy === "test" ? "Sending…" : "Send test log"}</Button>
          {note && <span className={"text-sm " + (note.ok ? "text-zinc-700" : "text-danger")}>{note.text}</span>}
        </div>
      </form>

      <section className="mt-6 max-w-5xl">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">Recent deliveries</h2>
            {d && <p className="num mt-0.5 text-xs text-zinc-500">{d.counts.sent_7d} sent in the last 7 days, {d.counts.waiting} waiting, {d.counts.failed} failed</p>}
          </div>
          <div className="flex items-center gap-2">
            <Select value={days} onValueChange={setDays}>
              <SelectTrigger className="h-8 w-36" aria-label="How far back"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Last 24 hours</SelectItem>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={backfill} disabled={!s || !s.ready || !!busy}>{busy === "backfill" ? "Queuing…" : "Send past calls"}</Button>
          </div>
        </div>
        <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white">
          <Table className="min-w-[760px] table-fixed">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[17%]">Time</TableHead>
                <TableHead className="w-[18%]">School</TableHead>
                <TableHead className="w-[30%]">Call</TableHead>
                <TableHead className="w-[23%]">Status</TableHead>
                <TableHead className="w-[12%] text-right"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {d && d.deliveries.map((x) => (
                <TableRow key={x.id}>
                  <TableCell className="whitespace-nowrap text-zinc-700">{formatTime(x.created_at)}</TableCell>
                  <TableCell className="truncate">{x.school_name}</TableCell>
                  <TableCell className="min-w-0">
                    <div className="truncate text-zinc-900">{x.is_test ? "Test log" : x.summary || "No summary"}</div>
                    {(x.caller || x.last_error) && <div className="truncate text-xs text-zinc-500">{x.last_error && x.status !== "succeeded" ? x.last_error : x.caller}</div>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Status tone={TONE[x.status]}>{LABEL[x.status]}</Status>
                    {x.attempts > 1 && <span className="num ml-2 text-xs text-zinc-500">{x.attempts} tries</span>}
                  </TableCell>
                  <TableCell className="text-right">
                    {!x.is_test && x.status !== "succeeded" && x.status !== "delivering" && (
                      <Button variant="ghost" size="sm" onClick={() => run("retry", () => post(`/admin/crm-logs/deliveries/${x.id}/retry`))}>Send now</Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {d && !d.deliveries.length && (
                <TableRow><TableCell colSpan={5} className="py-8 text-center text-sm text-zinc-500">No call logs yet. Turn sending on and send a test log to check your CRM receives it.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <details className="mt-6 max-w-3xl rounded-md border border-zinc-200 bg-white px-4 py-3 text-sm">
        <summary className="cursor-pointer font-medium text-zinc-900">For your developer: what the CRM receives</summary>
        <div className="mt-3 space-y-2 text-zinc-700">
          <p>One <span className="num">POST</span> per finished call, JSON body with <span className="num">school</span> (id, name, crm_school_id), <span className="num">call</span> (caller, agent, times, duration, outcome, summary, mood, cost, extracted fields), <span className="num">actions</span> (bookings and tools used) and <span className="num">transcript</span>.</p>
          <p>Headers: <span className="num">X-DSS-Event: call.log</span>, <span className="num">X-DSS-Delivery</span> (the same on every retry: use it to skip duplicates), <span className="num">X-DSS-Timestamp</span>, and <span className="num">X-DSS-Signature: v1=</span>HMAC-SHA256 of <span className="num">timestamp + "." + body</span> with the signing secret.</p>
          <p>Answer with any 2xx code. Anything else is retried for up to 6 hours.</p>
        </div>
      </details>

      <AlertDialog open={rotate} onOpenChange={setRotate}>
        <AlertDialogContent>
          <AlertDialogTitle>Make a new signing secret?</AlertDialogTitle>
          <AlertDialogDescription>The old secret stops working straight away. Your CRM must use the new one, or it will reject the call logs.</AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => run("rotate", async () => { const r = await post("/admin/crm-logs/secret"); setSecret(r.secret); })}>Make new secret</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <SecretDialog secret={secret} onClose={() => setSecret(null)} />
    </div>
  );
}

function SecretDialog({ secret, onClose }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => setCopied(false), [secret]);
  return (
    <Dialog open={!!secret} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="grid-cols-[minmax(0,1fr)]">
        <DialogTitle>Copy the signing secret</DialogTitle>
        <DialogDescription>Give it to your CRM developer. It's shown only now. If it's lost, make a new one.</DialogDescription>
        <div className="flex min-w-0 items-center gap-2">
          <code className="num min-w-0 flex-1 truncate rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs">{secret}</code>
          <Button variant="outline" size="sm" onClick={() => { navigator.clipboard.writeText(secret).then(() => setCopied(true)).catch(() => {}); }}>
            {copied ? <Check /> : <Copy />}{copied ? "Copied" : "Copy"}
          </Button>
        </div>
        <div className="flex justify-end"><Button onClick={onClose}>Done</Button></div>
      </DialogContent>
    </Dialog>
  );
}
