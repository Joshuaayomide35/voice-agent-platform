import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link, Navigate } from "react-router-dom";
import { Plus, Copy, Check, Trash2, Send, KeyRound, Webhook, BookOpen, Download, ExternalLink, RefreshCw, Plug, MoreHorizontal, Eye, RotateCcw } from "lucide-react";
import { get, post, patch, put, del, apiUrl, formatTime } from "@/lib/api";
import { featureOn } from "@/lib/features";
import { useSession, canWrite } from "@/lib/session";
import { PageHeader, Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetBody, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Status, Tag } from "@/components/ui/status";

const TABS = [["crm", "CRM Connection", Plug], ["keys", "API Keys", KeyRound], ["webhooks", "Webhooks", Webhook], ["docs", "API Docs", BookOpen]];
const SCOPE_LABEL = {
  "agents:read": "Read agents", "agents:write": "Create and edit agents", "calls:read": "Read calls and transcripts", "calls:write": "Start outbound calls",
  "campaigns:write": "Create campaigns and add contacts", "knowledge:read": "Read knowledge", "knowledge:write": "Add and edit knowledge", "schools:write": "Create schools (platform key)",
};
const EVENT_LABEL = { "call.started": "Call started", "call.ended": "Call ended", "booking.created": "Booking created", "message.taken": "Message taken", needs_attention: "Needs attention" };
const OUR_FIELDS = ["person_id", "name", "phone", "email", "start", "date", "lesson_id", "lesson_type", "location", "notes", "record_id", "interest", "reason"];
const OPS_LABEL = { find: "Find student or lead", availability: "Check availability", book: "Book lesson", move: "Move lesson", cancel: "Cancel lesson", create_lead: "Create lead", update_record: "Update record", add_note: "Add note or task", test: "Test connection" };

export function CopyButton({ value, label = "Copy" }) {
  const [done, setDone] = useState(false);
  return (
    <Button type="button" variant="outline" size="icon" aria-label={label} onClick={() => { navigator.clipboard && navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500); }}>
      {done ? <Check /> : <Copy />}
    </Button>
  );
}
const Mono = ({ children, className = "" }) => <code className={"num rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs " + className}>{children}</code>;
const ago = (iso) => { if (!iso) return "Never"; const s = (Date.now() - new Date(iso)) / 1000; return s < 60 ? "just now" : s < 3600 ? Math.round(s / 60) + " min ago" : s < 86400 ? Math.round(s / 3600) + " h ago" : formatTime(iso); };

export default function Integrations() {
  const { tab = "crm" } = useParams();
  const nav = useNavigate();
  const { me } = useSession();
  const P = `/schools/${me.schoolId}/integrations`;
  const editable = canWrite(me);
  const tabs = TABS.filter(([v]) => featureOn(me, v === "crm" ? "crm_actions" : "platform_api"));
  if (tabs.length && !tabs.some(([v]) => v === tab)) return <Navigate to={`/crm-api/${tabs[0][0]}`} replace />;
  return (
    <div>
      <PageHeader title="CRM & API" description="Connect the school's CRM, give it API keys, and send events to it." />
      <Tabs value={tab} onValueChange={(v) => nav(`/crm-api/${v}`)}>
        <TabsList>{tabs.map(([v, l, I]) => <TabsTrigger key={v} value={v}><I className="mr-1.5 h-3.5 w-3.5" />{l}</TabsTrigger>)}</TabsList>
        <TabsContent value="crm"><CrmTab P={P} editable={editable} /></TabsContent>
        <TabsContent value="keys"><KeysTab P={P} editable={editable} /></TabsContent>
        <TabsContent value="webhooks"><WebhooksTab P={P} editable={editable} /></TabsContent>
        <TabsContent value="docs"><DocsTab /></TabsContent>
      </Tabs>
    </div>
  );
}

// ---------------- CRM Connection ----------------
function CrmTab({ P, editable }) {
  const [d, setD] = useState(null);
  const [f, setF] = useState(null);
  const [map, setMap] = useState([]);
  const [eps, setEps] = useState({});
  const [busy, setBusy] = useState("");
  const [error, setError] = useState(null);
  const [test, setTest] = useState(null);
  const [records, setRecords] = useState(null);
  const [student, setStudent] = useState({ name: "", phone: "", email: "" });
  const load = () => get(`${P}/crm`).then((r) => {
    setD(r);
    const c = r.connection || {};
    setF({ mode: c.mode || "sandbox", base_url: c.base_url || "", auth_token: "", auth_secret_ref: c.auth_secret_ref || "", auth_header: c.auth_header || "Authorization", auth_scheme: c.auth_scheme ?? "Bearer" });
    setMap(Object.entries(c.field_mapping || {}).map(([a, b]) => ({ a, b })));
    setEps(c.endpoints || {});
  }).catch(setError);
  const loadRecords = () => get(`${P}/crm/sandbox`).then((r) => setRecords(r.records)).catch(() => setRecords([]));
  useEffect(() => { load(); loadRecords(); }, [P]); // eslint-disable-line
  if (!f) return <div className="pt-4"><Problems error={error} />{!error && <p className="text-sm text-zinc-500">Loading…</p>}</div>;
  const c = d.connection;
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  async function save(e) {
    e && e.preventDefault();
    setBusy("save"); setError(null);
    try {
      const body = { mode: f.mode, base_url: f.base_url, auth_header: f.auth_header, auth_scheme: f.auth_scheme, field_mapping: Object.fromEntries(map.filter((x) => x.a && x.b).map((x) => [x.a, x.b])), endpoints: eps };
      if (f.auth_token) body.auth_token = f.auth_token;
      if (d.canUseKeyVault && f.auth_secret_ref) body.auth_secret_ref = f.auth_secret_ref;
      const r = await put(`${P}/crm`, body);
      setD((x) => ({ ...x, ...r })); setF((x) => ({ ...x, auth_token: "" }));
      return true;
    } catch (err) { setError(err); return false; } finally { setBusy(""); }
  }
  async function runTest() {
    if (editable && !(await save())) return;
    setBusy("test");
    try { const r = await post(`${P}/crm/test`); setTest(r); setD((x) => ({ ...x, connection: r.connection })); } catch (err) { setError(err); } finally { setBusy(""); }
  }
  async function addStudent(e) {
    e.preventDefault(); setError(null);
    try { await post(`${P}/crm/sandbox`, student); setStudent({ name: "", phone: "", email: "" }); loadRecords(); } catch (err) { setError(err); }
  }
  const tested = c && c.last_test_at;

  return (
    <form onSubmit={save} className="space-y-6 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
        <div className="flex items-center gap-4 text-sm">
          {!c ? <Status tone="neutral">Not connected</Status> : tested ? (c.last_test_ok ? <Status tone="green">Connected · tested {ago(c.last_test_at)}</Status> : <Status tone="red">Test failed · {c.last_test_note}</Status>) : <Status tone="amber">Saved, not tested</Status>}
          {c && <Tag>{c.mode === "sandbox" ? "Sandbox" : "Live"}</Tag>}
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={runTest} disabled={!!busy}><RefreshCw className={busy === "test" ? "animate-spin" : ""} />Test connection</Button>
          {editable && <Button type="submit" disabled={!!busy}>{busy === "save" ? "Saving…" : "Save"}</Button>}
        </div>
      </div>
      {test && <p className={"rounded-md border px-3 py-2 text-sm " + (test.ok ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-800")}>{test.ok ? "Connected. " : "Not connected. "}{test.note}</p>}
      <Problems error={error} />

      <section className="grid gap-x-10 gap-y-6 lg:grid-cols-[260px_1fr]">
        <div><h3 className="text-sm font-medium">Mode</h3><p className="mt-1 text-sm text-zinc-500">Sandbox is a small CRM inside the platform, for testing bookings end to end. Live calls the school's real CRM.</p></div>
        <div className="inline-flex h-9 w-fit rounded-md border border-zinc-200 p-0.5" role="radiogroup" aria-label="CRM mode">
          {[["sandbox", "Sandbox"], ["live", "Live"]].map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={f.mode === v} disabled={!editable} onClick={() => set("mode", v)}
              className={"rounded px-4 text-sm " + (f.mode === v ? "bg-zinc-900 text-white" : "text-zinc-600 hover:text-zinc-900")}>{l}</button>
          ))}
        </div>

        <div><h3 className="text-sm font-medium">Connection</h3><p className="mt-1 text-sm text-zinc-500">The CRM's API address and how to sign in. Tokens are kept in Key Vault or encrypted, never shown again.</p></div>
        <div className="max-w-2xl space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="crm-url">Base URL</Label>
            <Input id="crm-url" className="num" disabled={!editable} placeholder="https://crm.example.com/api/v1" value={f.base_url} onChange={(e) => set("base_url", e.target.value)} />
            {f.mode === "sandbox" && <p className="text-xs text-zinc-500">Not used in Sandbox mode.</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="crm-token">API token</Label>
            <Input id="crm-token" type="password" autoComplete="off" disabled={!editable} placeholder={c && c.token_set ? "Saved. Enter a new token to replace it." : "Paste the CRM API token"} value={f.auth_token} onChange={(e) => set("auth_token", e.target.value)} />
            <p className="text-xs text-zinc-500">{c && c.token_source === "key_vault" ? <>Read from Key Vault: <span className="num">{c.auth_secret_ref}</span>{c.token_set ? "" : " (not found yet)"}</> : c && c.token_set ? "Stored encrypted for this school." : "Stored encrypted for this school when you save."}</p>
          </div>
          {d.canUseKeyVault && (
            <div className="space-y-1.5">
              <Label htmlFor="crm-ref">Key Vault secret name <span className="font-normal text-zinc-400">platform admins</span></Label>
              <Input id="crm-ref" className="num" placeholder="CORE_CRM_TOKEN" value={f.auth_secret_ref} onChange={(e) => set("auth_secret_ref", e.target.value.toUpperCase())} />
              <p className="text-xs text-zinc-500">Key Vault secret <span className="num">{(f.auth_secret_ref || "CORE_CRM_TOKEN").replace(/_/g, "-")}</span>. Used instead of a pasted token.</p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="crm-h">Header</Label><Input id="crm-h" className="num" disabled={!editable} value={f.auth_header} onChange={(e) => set("auth_header", e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="crm-s">Scheme</Label><Input id="crm-s" className="num" disabled={!editable} placeholder="Bearer" value={f.auth_scheme} onChange={(e) => set("auth_scheme", e.target.value)} /></div>
          </div>
        </div>

        <div><h3 className="text-sm font-medium">Field mapping</h3><p className="mt-1 text-sm text-zinc-500">When the CRM names a field differently, map our name to theirs. Applied to requests and answers.</p></div>
        <div className="max-w-2xl">
          <Table>
            <TableHeader><TableRow className="hover:bg-transparent"><TableHead>Our field</TableHead><TableHead>CRM field</TableHead><TableHead className="w-10" /></TableRow></TableHeader>
            <TableBody>
              {map.map((x, i) => (
                <TableRow key={i} className="hover:bg-transparent">
                  <TableCell className="py-1.5">
                    <select aria-label="Our field" disabled={!editable} className="num h-8 w-full rounded-md border border-zinc-200 bg-white px-2 text-sm" value={x.a} onChange={(e) => setMap(map.map((y, j) => (j === i ? { ...y, a: e.target.value } : y)))}>
                      <option value="">Pick…</option>{OUR_FIELDS.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </TableCell>
                  <TableCell className="py-1.5"><Input aria-label="CRM field" className="num h-8" disabled={!editable} placeholder="mobile" value={x.b} onChange={(e) => setMap(map.map((y, j) => (j === i ? { ...y, b: e.target.value } : y)))} /></TableCell>
                  <TableCell className="py-1.5">{editable && <Button type="button" variant="ghost" size="icon" aria-label="Remove mapping" onClick={() => setMap(map.filter((_, j) => j !== i))}><Trash2 /></Button>}</TableCell>
                </TableRow>
              ))}
              {!map.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={3} className="py-4 text-center text-sm text-zinc-500">No mapping. Field names are sent as they are.</TableCell></TableRow>}
            </TableBody>
          </Table>
          {editable && <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => setMap([...map, { a: "", b: "" }])}><Plus />Add mapping</Button>}
        </div>

        <div><h3 className="text-sm font-medium">Endpoints</h3><p className="mt-1 text-sm text-zinc-500">Paths on the base URL. When the real CRM docs arrive, only these change. <span className="num">{"{phone}"}</span> fills in a value.</p></div>
        <div className="max-w-2xl">
          <Table>
            <TableHeader><TableRow className="hover:bg-transparent"><TableHead>Action</TableHead><TableHead className="w-28">Method</TableHead><TableHead>Path</TableHead></TableRow></TableHeader>
            <TableBody>
              {Object.entries(d.endpoints).map(([op, def]) => {
                const cur = eps[op] || def;
                const upd = (k, v) => setEps({ ...eps, [op]: { ...cur, [k]: v } });
                return (
                  <TableRow key={op} className="hover:bg-transparent">
                    <TableCell className="whitespace-nowrap py-1.5 text-sm">{OPS_LABEL[op] || op}</TableCell>
                    <TableCell className="py-1.5">
                      <select aria-label={`${op} method`} disabled={!editable} className="num h-8 w-full rounded-md border border-zinc-200 bg-white px-2 text-xs" value={cur.method} onChange={(e) => upd("method", e.target.value)}>
                        {["GET", "POST", "PATCH", "PUT", "DELETE"].map((x) => <option key={x}>{x}</option>)}
                      </select>
                    </TableCell>
                    <TableCell className="py-1.5"><Input aria-label={`${op} path`} className="num h-8 text-xs" disabled={!editable} value={cur.path} onChange={(e) => upd("path", e.target.value)} /></TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </section>

      {f.mode === "sandbox" && (
        <section className="space-y-3 border-t border-zinc-200 pt-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h3 className="text-sm font-medium">Sandbox records</h3><p className="mt-1 text-sm text-zinc-500">What agents find and book during test calls. Add a student with your own phone number, then call in: the agent greets you by name.</p></div>
            {editable && (
              <div className="flex flex-wrap items-end gap-2" role="group" aria-label="Add test student">
                <Input aria-label="Student name" className="h-9 w-40" placeholder="Name" value={student.name} onChange={(e) => setStudent({ ...student, name: e.target.value })} />
                <Input aria-label="Student phone" className="num h-9 w-40" placeholder="+15551234567" value={student.phone} onChange={(e) => setStudent({ ...student, phone: e.target.value })} />
                <Button type="button" variant="outline" onClick={addStudent} disabled={!student.name || !student.phone}><Plus />Add test student</Button>
              </div>
            )}
          </div>
          <Table>
            <TableHeader><TableRow className="hover:bg-transparent"><TableHead>Type</TableHead><TableHead>Name</TableHead><TableHead>Phone</TableHead><TableHead>Details</TableHead><TableHead>Status</TableHead><TableHead>Updated</TableHead></TableRow></TableHeader>
            <TableBody>
              {(records || []).map((r) => (
                <TableRow key={r.id}>
                  <TableCell><Tag>{r.type.charAt(0).toUpperCase() + r.type.slice(1)}</Tag></TableCell>
                  <TableCell>{r.name || r.person_name || <span className="text-zinc-400">—</span>}</TableCell>
                  <TableCell className="num text-zinc-700">{r.phone || "—"}</TableCell>
                  <TableCell className="text-zinc-600">{r.type === "lesson" ? <span><span className="num">{(r.start || "").replace("T", " ")}</span> · {r.lesson_type} · {r.location}</span> : r.note || r.email || r.interest || "—"}</TableCell>
                  <TableCell><Status tone={r.status === "cancelled" ? "neutral" : "green"}>{r.status === "booked" ? "Booked" : r.status === "cancelled" ? "Cancelled" : "Active"}</Status></TableCell>
                  <TableCell className="num text-zinc-500">{ago(r.updated_at)}</TableCell>
                </TableRow>
              ))}
              {records && !records.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={6} className="py-6 text-center text-sm text-zinc-500">No records yet.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </section>
      )}
    </form>
  );
}

// ---------------- API Keys ----------------
function KeysTab({ P, editable }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState(null);
  const load = () => get(`${P}/api-keys`).then(setD).catch(setError);
  useEffect(() => { load(); }, [P]); // eslint-disable-line
  const all = d ? [...d.keys, ...d.platformKeys.map((k) => ({ ...k, platform: true }))] : null;
  return (
    <div className="space-y-3 pt-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-500">Keys let the CRM use the Platform API for this school only. The full key is shown once, when it is created.</p>
        {editable && <Button onClick={() => setCreating(true)}><Plus />Create key</Button>}
      </div>
      <Problems error={error} />
      <Table>
        <TableHeader><TableRow className="hover:bg-transparent"><TableHead>Name</TableHead><TableHead>Key</TableHead><TableHead>Permissions</TableHead><TableHead>Created</TableHead><TableHead>Last used</TableHead><TableHead>Status</TableHead><TableHead className="w-10" /></TableRow></TableHeader>
        <TableBody>
          {(all || []).map((k) => (
            <TableRow key={k.id}>
              <TableCell className="font-medium">{k.name}{k.platform && <Tag className="ml-2">Platform</Tag>}</TableCell>
              <TableCell className="num text-zinc-700">{k.key_prefix}…</TableCell>
              <TableCell><div className="flex max-w-md flex-wrap gap-1">{k.scopes.map((s) => <Tag key={s} className="num">{s}</Tag>)}</div></TableCell>
              <TableCell className="num text-zinc-500">{formatTime(k.created_at)}</TableCell>
              <TableCell className="num text-zinc-500">{ago(k.last_used_at)}</TableCell>
              <TableCell>{k.revoked ? <Status tone="neutral">Revoked</Status> : <Status tone="green">Active</Status>}</TableCell>
              <TableCell>{editable && !k.revoked && <Button variant="ghost" size="sm" onClick={() => setRevoking(k)}>Revoke</Button>}</TableCell>
            </TableRow>
          ))}
          {all && !all.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={7} className="py-10 text-center text-zinc-500">No API keys yet.</TableCell></TableRow>}
        </TableBody>
      </Table>
      <CreateKeyDialog open={creating} onClose={() => { setCreating(false); load(); }} P={P} scopes={d ? d.scopes : []} />
      <AlertDialog open={!!revoking} onOpenChange={(o) => !o && setRevoking(null)}>
        {revoking && (
          <AlertDialogContent>
            <AlertDialogTitle>Revoke {revoking.name}?</AlertDialogTitle>
            <AlertDialogDescription>Anything using <span className="num">{revoking.key_prefix}…</span> stops working right away. This can't be undone.</AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction destructive onClick={async () => { const k = revoking; setRevoking(null); try { await del(`${P}/api-keys/${k.id}`); load(); } catch (e) { setError(e); } }}>Revoke key</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
}

function CreateKeyDialog({ open, onClose, P, scopes }) {
  const [name, setName] = useState("");
  const [picked, setPicked] = useState([]);
  const [made, setMade] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setName(""); setPicked(["calls:read", "calls:write", "agents:read"]); setMade(null); setError(null); } }, [open]);
  async function create(e) {
    e.preventDefault(); setBusy(true); setError(null);
    try { setMade(await post(`${P}/api-keys`, { name, scopes: picked })); } catch (err) { setError(err); } finally { setBusy(false); }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogTitle>{made ? "Copy your key now" : "Create API key"}</DialogTitle>
        <DialogDescription>{made ? "This is the only time the full key is shown. Store it in the CRM's settings." : "Give it a name and only the permissions it needs."}</DialogDescription>
        {made ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2"><Mono className="flex-1 break-all">{made.key}</Mono><CopyButton value={made.key} label="Copy key" /></div>
            <p className="text-xs text-zinc-500">Send it as <span className="num">Authorization: Bearer {made.apiKey.key_prefix}…</span>{made.apiKey.school_id === null ? " plus X-School-Id for school endpoints." : ""}</p>
            <div className="flex justify-end"><Button onClick={onClose}>Done</Button></div>
          </div>
        ) : (
          <form onSubmit={create} className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="k-name">Name</Label><Input id="k-name" maxLength={80} placeholder="Driving School Software CRM" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-medium">Permissions</legend>
              {scopes.map((s) => (
                <label key={s} className="flex items-center gap-2.5 text-sm">
                  <input type="checkbox" className="accent-brand-600" checked={picked.includes(s)} onChange={() => setPicked(picked.includes(s) ? picked.filter((x) => x !== s) : [...picked, s])} />
                  <span className="num w-36 text-xs text-zinc-700">{s}</span><span className="text-zinc-500">{SCOPE_LABEL[s]}</span>
                </label>
              ))}
            </fieldset>
            <Problems error={error} />
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy || !name.trim() || !picked.length}>{busy ? "Creating…" : "Create key"}</Button></div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ---------------- Webhooks ----------------
function WebhooksTab({ P, editable }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);     // null | {} | webhook
  const [open, setOpen] = useState(null);           // deliveries sheet
  const [deleting, setDeleting] = useState(null);
  const [flash, setFlash] = useState(null);
  const load = () => get(`${P}/webhooks`).then(setD).catch(setError);
  useEffect(() => { load(); }, [P]); // eslint-disable-line
  async function sendTest(w) {
    setFlash(null); setError(null);
    try { const r = await post(`${P}/webhooks/${w.id}/test`, {}); setFlash({ ok: r.ok, text: r.ok ? `Test ${r.event} delivered (HTTP ${r.code}).` : `Test ${r.event} failed: ${r.error || "HTTP " + r.code}.` }); load(); }
    catch (e) { setError(e); }
  }
  return (
    <div className="space-y-3 pt-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-500">Events are signed (HMAC-SHA256) and retried with back-off until the receiver answers 2xx.</p>
        {editable && <Button onClick={() => setEditing({})}><Plus />Add webhook</Button>}
      </div>
      <Problems error={error} />
      {flash && <p className={"rounded-md border px-3 py-2 text-sm " + (flash.ok ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-800")}>{flash.text}</p>}
      <Table>
        <TableHeader><TableRow className="hover:bg-transparent"><TableHead>URL</TableHead><TableHead>Events</TableHead><TableHead>Status</TableHead><TableHead>Last delivery</TableHead><TableHead /><TableHead className="w-10" /></TableRow></TableHeader>
        <TableBody>
          {(d ? d.webhooks : []).map((w) => (
            <TableRow key={w.id} className="cursor-pointer" onClick={() => setOpen(w)}>
              <TableCell className="max-w-[22rem]"><div className="num truncate text-sm">{w.url}</div>{w.description && <div className="truncate text-xs text-zinc-500">{w.description}</div>}</TableCell>
              <TableCell><div className="flex max-w-sm flex-wrap gap-1">{w.events.map((e) => <Tag key={e} className="num">{e}</Tag>)}</div></TableCell>
              <TableCell>{w.active ? <Status tone="green">Active</Status> : <Status tone="neutral">Paused</Status>}</TableCell>
              <TableCell className="whitespace-nowrap">{w.last_delivery ? <Status tone={w.last_delivery.status === "succeeded" ? "green" : w.last_delivery.status === "failed" ? "red" : "amber"}><span className="num">{w.last_delivery.code || "—"}</span> · {ago(w.last_delivery.at)}</Status> : <span className="text-zinc-400">—</span>}</TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>{editable && <Button variant="outline" size="sm" onClick={() => sendTest(w)}><Send />Send test</Button>}</TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                {editable && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Webhook actions"><MoreHorizontal /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setOpen(w)}>Deliveries and secret</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setEditing(w)}>Edit</DropdownMenuItem>
                      <DropdownMenuItem onSelect={async () => { await patch(`${P}/webhooks/${w.id}`, { active: !w.active }); load(); }}>{w.active ? "Pause" : "Resume"}</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem destructive onSelect={() => setDeleting(w)}>Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </TableCell>
            </TableRow>
          ))}
          {d && !d.webhooks.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={6} className="py-10 text-center text-zinc-500">No webhooks yet. Add the CRM's receiver URL to get call and booking events.</TableCell></TableRow>}
        </TableBody>
      </Table>
      <WebhookDialog state={editing} P={P} events={d ? d.events : []} canUseKeyVault={d && d.canUseKeyVault} onClose={() => { setEditing(null); load(); }} />
      <DeliveriesSheet hook={open} P={P} editable={editable} onClose={() => setOpen(null)} />
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        {deleting && (
          <AlertDialogContent>
            <AlertDialogTitle>Delete this webhook?</AlertDialogTitle>
            <AlertDialogDescription>Events stop going to <span className="num">{deleting.url}</span>, and its delivery history is deleted.</AlertDialogDescription>
            <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction destructive onClick={async () => { const w = deleting; setDeleting(null); await del(`${P}/webhooks/${w.id}`); load(); }}>Delete webhook</AlertDialogAction></AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
}

function WebhookDialog({ state, P, events, canUseKeyVault, onClose }) {
  const editing = state && state.id;
  const [f, setF] = useState({ url: "", description: "", events: [], secret_ref: "" });
  const [made, setMade] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => { if (state) { setF({ url: state.url || "", description: state.description || "", events: state.events || ["call.ended", "booking.created", "needs_attention"], secret_ref: "" }); setMade(null); setError(null); } }, [state]);
  async function save(e) {
    e.preventDefault(); setError(null);
    try {
      if (editing) { await patch(`${P}/webhooks/${state.id}`, { url: f.url, description: f.description, events: f.events }); onClose(); }
      else { const r = await post(`${P}/webhooks`, f); if (r.secret) setMade(r); else onClose(); }
    } catch (err) { setError(err); }
  }
  return (
    <Dialog open={!!state} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogTitle>{made ? "Copy the signing secret" : editing ? "Edit webhook" : "Add webhook"}</DialogTitle>
        <DialogDescription>{made ? "The receiver uses it to check X-Platform-Signature. You can see it again in Deliveries and secret." : "We POST JSON to this address for the events you pick."}</DialogDescription>
        {made ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2"><Mono className="flex-1 break-all">{made.secret}</Mono><CopyButton value={made.secret} label="Copy secret" /></div>
            <div className="flex justify-end"><Button onClick={onClose}>Done</Button></div>
          </div>
        ) : (
          <form onSubmit={save} className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="w-url">Receiver URL</Label><Input id="w-url" className="num" placeholder="https://crm.example.com/webhooks/voice" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} /></div>
            <div className="space-y-1.5"><Label htmlFor="w-d">Description</Label><Input id="w-d" maxLength={200} placeholder="DSS CRM" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-medium">Events</legend>
              {events.map((ev) => (
                <label key={ev} className="flex items-center gap-2.5 text-sm">
                  <input type="checkbox" className="accent-brand-600" checked={f.events.includes(ev)} onChange={() => setF({ ...f, events: f.events.includes(ev) ? f.events.filter((x) => x !== ev) : [...f.events, ev] })} />
                  <span className="num w-32 text-xs text-zinc-700">{ev}</span><span className="text-zinc-500">{EVENT_LABEL[ev]}</span>
                </label>
              ))}
            </fieldset>
            {canUseKeyVault && !editing && (
              <div className="space-y-1.5"><Label htmlFor="w-ref">Key Vault secret name <span className="font-normal text-zinc-400">optional, platform admins</span></Label><Input id="w-ref" className="num" placeholder="Leave empty to generate one" value={f.secret_ref} onChange={(e) => setF({ ...f, secret_ref: e.target.value.toUpperCase() })} /></div>
            )}
            <Problems error={error} />
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={!f.url || !f.events.length}>{editing ? "Save" : "Add webhook"}</Button></div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function DeliveriesSheet({ hook, P, editable, onClose }) {
  const [list, setList] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [secret, setSecret] = useState(null);
  const [error, setError] = useState(null);
  const load = () => hook && get(`${P}/webhooks/${hook.id}/deliveries`).then((r) => setList(r.deliveries)).catch(setError);
  useEffect(() => { if (hook) { setList(null); setSecret(null); setOpenId(null); setError(null); load(); } }, [hook && hook.id]); // eslint-disable-line
  return (
    <Sheet open={!!hook} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-[600px]">
        {hook && <>
          <SheetHeader>
            <SheetTitle className="num truncate text-base">{hook.url}</SheetTitle>
            <SheetDescription>Recent deliveries, retries and the signing secret.</SheetDescription>
          </SheetHeader>
          <SheetBody className="space-y-5">
            <Problems error={error} />
            <section className="space-y-2">
              <h3 className="text-xs font-medium text-zinc-500">Signing secret</h3>
              <div className="flex items-center gap-2">
                <Mono className="flex-1 break-all">{secret || "whsec_••••••••••••••••••••••••"}</Mono>
                {editable && !secret && <Button variant="outline" size="sm" onClick={async () => { try { setSecret((await get(`${P}/webhooks/${hook.id}/secret`)).secret || "Not found"); } catch (e) { setError(e); } }}><Eye />Reveal</Button>}
                {secret && <CopyButton value={secret} label="Copy secret" />}
                {editable && <Button variant="outline" size="sm" onClick={async () => { try { setSecret((await post(`${P}/webhooks/${hook.id}/rotate`)).secret); } catch (e) { setError(e); } }}><RotateCcw />Rotate</Button>}
              </div>
            </section>
            <section className="space-y-2">
              <div className="flex items-center justify-between"><h3 className="text-xs font-medium text-zinc-500">Recent deliveries</h3><Button variant="ghost" size="sm" onClick={load}><RefreshCw />Refresh</Button></div>
              <ol className="divide-y divide-zinc-200 rounded-md border border-zinc-200">
                {(list || []).map((x) => (
                  <li key={x.id}>
                    <button type="button" className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-zinc-50" onClick={() => setOpenId(openId === x.id ? null : x.id)} aria-expanded={openId === x.id}>
                      <span className="flex items-center gap-2.5 text-sm">
                        <Status tone={x.status === "succeeded" ? "green" : x.status === "failed" ? "red" : "amber"}>{x.status === "succeeded" ? "Delivered" : x.status === "failed" ? "Failed" : x.status === "delivering" ? "Sending" : "Retrying"}</Status>
                        <span className="num">{x.event}</span>{x.is_test && <Tag>Test</Tag>}
                      </span>
                      <span className="num text-xs text-zinc-500">{x.last_status || "—"} · {x.attempts} {x.attempts === 1 ? "attempt" : "attempts"} · {ago(x.created_at)}</span>
                    </button>
                    {openId === x.id && (
                      <div className="space-y-2 border-t border-zinc-100 bg-zinc-50/50 px-3 py-3">
                        <div className="num text-xs text-zinc-500">X-Platform-Delivery: {x.id}</div>
                        <Table>
                          <TableHeader><TableRow className="hover:bg-transparent"><TableHead>Attempt</TableHead><TableHead>Time</TableHead><TableHead>Result</TableHead><TableHead className="text-right">ms</TableHead></TableRow></TableHeader>
                          <TableBody>{x.attempt_log.map((a) => (
                            <TableRow key={a.attempt} className="hover:bg-transparent"><TableCell className="num">{a.attempt}</TableCell><TableCell className="num text-xs">{new Date(a.at).toLocaleTimeString()}</TableCell><TableCell className="text-xs">{a.status ? <span className="num">HTTP {a.status}</span> : a.error || ""}</TableCell><TableCell className="num text-right text-xs">{a.ms ?? "—"}</TableCell></TableRow>
                          ))}</TableBody>
                        </Table>
                        {x.status === "pending" && <p className="text-xs text-zinc-500">Next try <span className="num">{new Date(x.next_retry_at).toLocaleTimeString()}</span></p>}
                        <pre className="num max-h-56 overflow-auto rounded bg-white px-2.5 py-2 text-xs text-zinc-700 ring-1 ring-zinc-200">{JSON.stringify(x.payload, null, 2)}</pre>
                        {editable && x.status !== "succeeded" && <Button variant="outline" size="sm" onClick={async () => { await post(`${P}/deliveries/${x.id}/retry`); setTimeout(load, 800); }}><RotateCcw />Retry now</Button>}
                      </div>
                    )}
                  </li>
                ))}
                {list && !list.length && <li className="px-3 py-6 text-center text-sm text-zinc-500">No deliveries yet. Use Send test.</li>}
              </ol>
            </section>
          </SheetBody>
        </>}
      </SheetContent>
    </Sheet>
  );
}

// ---------------- API Docs ----------------
function DocsTab() {
  const { me } = useSession();
  const [spec, setSpec] = useState(null);
  useEffect(() => { fetch(apiUrl("/openapi.json")).then((r) => r.json()).then(setSpec).catch(() => {}); }, []);
  const base = spec ? spec.servers[0].url : "https://…";
  const list = `curl ${base}/v1/calls?date=${new Date().toISOString().slice(0, 10)} \\\n  -H "Authorization: Bearer sk_live_…"`;
  const call = `curl -X POST ${base}/v1/calls \\\n  -H "Authorization: Bearer sk_live_…" \\\n  -H "Content-Type: application/json" \\\n  -d '{"agent_id": "…", "from_number_id": "…", "to": "+15551234567"}'`;
  const verify = `const crypto = require("crypto");
// body = the raw request body (string), secret = whsec_…
function verify(headers, body, secret) {
  const ts = headers["x-platform-timestamp"];
  const want = "v1=" + crypto.createHmac("sha256", secret).update(ts + "." + body).digest("hex");
  return Math.abs(Date.now() / 1000 - ts) < 300 && headers["x-platform-signature"] === want;
}
// De-duplicate retries with headers["x-platform-delivery"].`;
  const Block = ({ title, code }) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between"><h4 className="text-xs font-medium text-zinc-500">{title}</h4><CopyButton value={code} label={`Copy ${title}`} /></div>
      <pre className="num overflow-x-auto rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-xs leading-relaxed text-zinc-800">{code}</pre>
    </div>
  );
  return (
    <div className="grid gap-x-10 gap-y-6 pt-4 lg:grid-cols-[260px_1fr]">
      <div className="space-y-3">
        <h3 className="text-sm font-medium">Platform API v1</h3>
        <p className="text-sm text-zinc-500">JSON over HTTPS. Each key belongs to this school and only sees this school.</p>
        <div className="flex flex-col gap-2">
          <Button asChild><Link to="/api-docs"><ExternalLink />Open API reference</Link></Button>
          <Button variant="outline" asChild><a href={apiUrl("/postman.json")} download="platform-api.postman_collection.json"><Download />Postman collection</a></Button>
          <Button variant="outline" asChild><a href={apiUrl("/openapi.json")} target="_blank" rel="noreferrer"><Download />OpenAPI 3.1 JSON</a></Button>
        </div>
      </div>
      <div className="max-w-3xl space-y-5">
        <dl className="grid grid-cols-[140px_1fr] gap-y-2 text-sm">
          <dt className="text-zinc-500">Base URL</dt><dd className="flex items-center gap-2"><Mono>{base}</Mono></dd>
          <dt className="text-zinc-500">Auth header</dt><dd><Mono>Authorization: Bearer sk_live_…</Mono></dd>
          <dt className="text-zinc-500">School ID</dt><dd className="flex items-center gap-2"><Mono>{me.schoolId}</Mono><CopyButton value={me.schoolId} label="Copy school ID" /></dd>
          <dt className="text-zinc-500">Rate limit</dt><dd><span className="num">300</span> requests per minute per key</dd>
        </dl>
        <Block title="List today's calls" code={list} />
        <Block title="Start an outbound call" code={call} />
        <Block title="Verify a webhook (Node.js)" code={verify} />
      </div>
    </div>
  );
}

// ---------------- Full API reference (/api-docs) ----------------
const METHOD_TONE = { get: "bg-zinc-100 text-zinc-700", post: "bg-zinc-900 text-white", patch: "bg-zinc-200 text-zinc-800", delete: "bg-red-50 text-red-700" };
export function ApiReference() {
  const [spec, setSpec] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => { fetch(apiUrl("/openapi.json")).then((r) => r.json()).then(setSpec).catch(setError); }, []);
  const ops = useMemo(() => spec ? Object.entries(spec.paths).flatMap(([p, o]) => Object.entries(o).map(([m, op]) => ({ p, m, op, id: (m + p).replace(/[^a-z0-9]+/gi, "-") }))) : [], [spec]);
  const schema = (s) => (s && s.$ref ? s.$ref.split("/").pop() : s && s.type === "array" && s.items && s.items.$ref ? s.items.$ref.split("/").pop() + "[]" : "");
  if (!spec) return <div><Problems error={error} />{!error && <p className="text-sm text-zinc-500">Loading…</p>}</div>;
  return (
    <div>
      <Link to="/crm-api/docs" className="mb-3 inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900">← CRM & API</Link>
      <PageHeader title={spec.info.title} description={<span className="num">v{spec.info.version} · OpenAPI {spec.openapi} · {spec.servers[0].url}</span>}>
        <Button variant="outline" asChild><a href={apiUrl("/postman.json")} download><Download />Postman</a></Button>
      </PageHeader>
      <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
        <nav className="sticky top-4 hidden h-fit space-y-4 text-sm lg:block" aria-label="Endpoints">
          {spec.tags.map((t) => (
            <div key={t.name}><div className="mb-1 text-xs font-medium text-zinc-500">{t.name}</div>
              {ops.filter((o) => o.op.tags[0] === t.name).map((o) => <a key={o.id} href={"#" + o.id} className="flex gap-2 py-0.5 text-zinc-700 hover:text-zinc-900"><span className="num w-12 text-xs uppercase text-zinc-400">{o.m}</span><span className="num truncate text-xs">{o.p}</span></a>)}
            </div>
          ))}
          <div><div className="mb-1 text-xs font-medium text-zinc-500">Webhooks</div>{Object.keys(spec.webhooks).map((w) => <a key={w} href={"#wh-" + w} className="num block py-0.5 text-xs text-zinc-700">{w}</a>)}</div>
        </nav>
        <div className="max-w-3xl space-y-10">
          <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-700">{spec.info.description.replace(/\*\*|`/g, "")}</p>
          {ops.map(({ p, m, op, id }) => {
            const body = op.requestBody && op.requestBody.content["application/json"];
            return (
              <section key={id} id={id} className="scroll-mt-4 space-y-3 border-t border-zinc-200 pt-6">
                <div className="flex items-center gap-3"><span className={"num rounded px-1.5 py-0.5 text-xs font-semibold uppercase " + METHOD_TONE[m]}>{m}</span><span className="num text-sm font-medium">{p}</span></div>
                <h3 className="text-base font-semibold">{op.summary}</h3>
                <p className="text-sm text-zinc-600">{op.description}</p>
                {(op.parameters || []).length > 0 && (
                  <Table><TableHeader><TableRow className="hover:bg-transparent"><TableHead>Parameter</TableHead><TableHead>In</TableHead><TableHead>Type</TableHead><TableHead>About</TableHead></TableRow></TableHeader>
                    <TableBody>{op.parameters.map((x) => <TableRow key={x.name} className="hover:bg-transparent"><TableCell className="num text-xs">{x.name}{x.required ? " *" : ""}</TableCell><TableCell className="text-xs text-zinc-500">{x.in}</TableCell><TableCell className="num text-xs text-zinc-500">{x.schema.type}{x.schema.format ? " (" + x.schema.format + ")" : ""}</TableCell><TableCell className="text-xs text-zinc-600">{x.description || ""}</TableCell></TableRow>)}</TableBody>
                  </Table>
                )}
                {body && <div><h4 className="mb-1 text-xs font-medium text-zinc-500">Request body {schema(body.schema) && <span className="num">· {schema(body.schema)}</span>}</h4>{body.example && <pre className="num overflow-x-auto rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs">{JSON.stringify(body.example, null, 2)}</pre>}</div>}
                <div className="flex flex-wrap gap-2 text-xs">{Object.entries(op.responses).map(([code, r]) => <span key={code} className="rounded border border-zinc-200 px-1.5 py-0.5 text-zinc-600"><span className="num font-medium text-zinc-900">{code}</span> {r.description}</span>)}</div>
              </section>
            );
          })}
          <section className="space-y-4 border-t border-zinc-200 pt-6">
            <h2 className="text-lg font-semibold">Webhooks</h2>
            <p className="text-sm text-zinc-600">Headers on every delivery: <span className="num">X-Platform-Event</span>, <span className="num">X-Platform-Delivery</span> (same on retries), <span className="num">X-Platform-Timestamp</span>, <span className="num">X-Platform-Signature: v1=hex(HMAC-SHA256(secret, timestamp + "." + body))</span>.</p>
            {Object.entries(spec.webhooks).map(([name, w]) => (
              <div key={name} id={"wh-" + name} className="scroll-mt-4"><span className="num text-sm font-medium">{name}</span><span className="ml-2 text-sm text-zinc-600">{w.post.summary}</span></div>
            ))}
            <pre className="num overflow-x-auto rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-xs leading-relaxed">{(spec.webhooks["call.ended"].post.description.split("```js\n")[1] || "").split("```")[0]}</pre>
          </section>
        </div>
      </div>
    </div>
  );
}
