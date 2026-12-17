import { useEffect, useState } from "react";
import { MoreHorizontal, Plus, PhoneOutgoing, Copy, Check, Phone, RefreshCw } from "lucide-react";
import { get, post, patch, del, formatTime } from "@/lib/api";
import { useSession, canWrite } from "@/lib/session";
import { isE164 } from "@/lib/phone";
import { PageHeader, Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetBody, SheetFooter, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { Status, Tag } from "@/components/ui/status";
import TestCallDialog from "@/components/TestCallDialog";

const NONE = "__none";

export default function PhoneNumbers() {
  const { me } = useSession();
  const editable = canWrite(me);
  const P = `/schools/${me.schoolId}`;
  const [data, setData] = useState(null);
  const [agents, setAgents] = useState([]);
  const [error, setError] = useState(null);
  const [sheet, setSheet] = useState(null);      // null | { number? }
  const [removing, setRemoving] = useState(null);
  const [testCall, setTestCall] = useState(null);

  const load = () => Promise.all([get(`${P}/phone-numbers`), get(`${P}/agents`)]).then(([n, a]) => { setData(n); setAgents(a.agents.filter((x) => !["in_app_assistant", "student_assistant"].includes(x.type))); }).catch(setError);
  useEffect(() => { load(); }, [me.schoolId]); // eslint-disable-line
  const act = async (fn) => { setError(null); try { await fn(); await load(); } catch (e) { setError(e); } };
  const numbers = data ? data.numbers : null;

  return (
    <div>
      <PageHeader title="Phone Numbers" description={numbers ? `${numbers.length} ${numbers.length === 1 ? "number" : "numbers"}` : " "}>
        {editable && <Button variant="outline" onClick={() => setTestCall({})} disabled={!numbers || !numbers.length}><PhoneOutgoing />Test call</Button>}
        {editable && <Button onClick={() => setSheet({})}><Plus />Add number</Button>}
      </PageHeader>
      {data && !data.phoneCallsOn && <Notice>Phone calls are turned off for this school, so its admins can't see this page. Only platform admins can buy and manage numbers here. Numbers you set up still answer calls.</Notice>}
      {data && !data.carrierReady && <Notice>Twilio is not connected on this server yet. You can add numbers now; calls start once the Twilio account details are in Key Vault.</Notice>}
      <div className="mb-3"><Problems error={error} /></div>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Number</TableHead><TableHead>Label</TableHead><TableHead>Source</TableHead><TableHead>Assigned agent</TableHead>
            <TableHead>Audio</TableHead><TableHead>Status</TableHead><TableHead>Added</TableHead><TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {(numbers || []).map((n) => (
            <TableRow key={n.id} className={editable ? "cursor-pointer" : ""} onClick={() => editable && setSheet({ number: n })}>
              <TableCell>
                <span className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50"><Phone className="h-3.5 w-3.5 text-zinc-500" /></span>
                  <span className="num font-medium">{n.e164}</span>
                </span>
              </TableCell>
              <TableCell className="text-zinc-700">{n.label || <span className="text-zinc-400">—</span>}</TableCell>
              <TableCell><Tag>{SOURCE_LABEL[n.source] || "Twilio"}</Tag>{n.forward_from && <div className="num mt-0.5 text-xs text-zinc-500">from {n.forward_from}</div>}</TableCell>
              <TableCell className="text-zinc-700">{n.agent_name || <span className="text-zinc-400">Not assigned</span>}</TableCell>
              <TableCell className="text-zinc-600">{n.audio_path === "sip_openai" ? "SIP direct (OpenAI)" : "Media relay"}</TableCell>
              <TableCell>{n.status === "active" ? (n.agent_id ? <Status tone="green">Active</Status> : <Status tone="amber">No agent</Status>) : <Status tone="neutral">Disabled</Status>}</TableCell>
              <TableCell className="num text-zinc-500">{formatTime(n.created_at)}</TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                {editable && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions for ${n.e164}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setSheet({ number: n })}>Edit</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setTestCall({ numberId: n.id, agentId: n.agent_id })}>Test call from this number</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => act(() => patch(`${P}/phone-numbers/${n.id}`, { status: n.status === "active" ? "disabled" : "active" }))}>{n.status === "active" ? "Disable" : "Enable"}</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem destructive onSelect={() => setRemoving(n)}>Remove</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </TableCell>
            </TableRow>
          ))}
          {numbers && !numbers.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={8} className="py-10 text-center text-zinc-500">No phone numbers yet. Add a Twilio number and pick the agent that answers it.</TableCell></TableRow>}
          {!numbers && !error && <TableRow className="hover:bg-transparent"><TableCell colSpan={8} className="py-10 text-center text-zinc-500">Loading…</TableCell></TableRow>}
        </TableBody>
      </Table>

      <NumberSheet state={sheet} onClose={() => setSheet(null)} onSaved={() => { setSheet(null); load(); }} P={P} agents={agents} data={data} />
      <TestCallDialog open={!!testCall} onClose={() => setTestCall(null)} P={P} defaults={testCall || {}} />
      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        {removing && (
          <AlertDialogContent>
            <AlertDialogTitle>Remove <span className="num">{removing.e164}</span>?</AlertDialogTitle>
            <AlertDialogDescription>Calls to this number will no longer reach your agents. The number stays in your Twilio account and past calls stay in Calls.</AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction destructive onClick={() => { const n = removing; setRemoving(null); act(() => del(`${P}/phone-numbers/${n.id}`)); }}>Remove number</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
}

export function Notice({ children }) {
  return <p className="mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{children}</p>;
}

const SOURCE_LABEL = { platform: "Twilio", forwarded: "Forwarded", byo_twilio: "Own Twilio", sip: "SIP trunk" };
export { SOURCE_LABEL };

// Add / edit a number. Three ways in, so schools aren't forced to buy a new number:
//   buy      buy one, or assign one already in the platform's Twilio account
//   forward  keep the school's number and forward it to a platform number (+ verify it as caller ID)
//   import   the school's own Twilio account, or its SIP trunk
function NumberSheet({ state, onClose, onSaved, P, agents, data }) {
  const editing = state && state.number;
  const [tab, setTab] = useState("buy");
  const [buyMode, setBuyMode] = useState("assign");
  const [importMode, setImportMode] = useState("twilio");
  const [form, setForm] = useState({});
  const [carrier, setCarrier] = useState(null);
  const [search, setSearch] = useState({ country: "US", type: "Local", area_code: "", contains: "" });
  const [available, setAvailable] = useState(null);
  const [byo, setByo] = useState({ account_sid: "", auth_token: "", numbers: null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);       // result to show after saving
  const [code, setCode] = useState(null);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (!state) return;
    setError(null); setDone(null); setCode(null); setAvailable(null); setByo({ account_sid: "", auth_token: "", numbers: null });
    const n = state.number;
    setForm(n ? { label: n.label, agent_id: n.agent_id || NONE, audio_path: n.audio_path } : { e164: "", label: "", agent_id: NONE, audio_path: "relay", carrier_sid: "", forward_from: "", sip_uri: "", confirm: false });
    setTab("buy"); setBuyMode("assign"); setImportMode("twilio");
    if (!n) { setCarrier(null); get(`${P}/phone-numbers/carrier`).then(setCarrier).catch(() => setCarrier({ numbers: [], configured: false })); }
  }, [state]); // eslint-disable-line

  const taken = new Set(((data && data.numbers) || []).map((n) => n.e164));
  const free = carrier ? carrier.numbers.filter((n) => !taken.has(n.e164)) : [];
  const common = { label: form.label, agent_id: form.agent_id === NONE ? null : form.agent_id, audio_path: form.audio_path };
  async function run(fn) { setBusy(true); setError(null); try { await fn(); } catch (err) { setError(err); } finally { setBusy(false); } }

  const save = (e) => { e.preventDefault(); return run(async () => {
    if (editing) { await patch(`${P}/phone-numbers/${editing.id}`, common); return onSaved(); }
    if (tab === "buy" && buyMode === "assign") { await post(`${P}/phone-numbers`, { ...common, e164: form.e164, carrier_sid: form.carrier_sid || undefined, connect: true }); return onSaved(); }
    if (tab === "buy") { await post(`${P}/phone-numbers/buy`, { ...common, e164: form.e164, confirm: form.confirm }); return onSaved(); }
    if (tab === "forward") { const r = await post(`${P}/phone-numbers/forward`, { ...common, forward_from: form.forward_from, e164: form.e164, carrier_sid: form.carrier_sid }); setDone({ kind: "forward", number: r.number }); return; }
    if (importMode === "sip") { const r = await post(`${P}/phone-numbers/import`, { ...common, kind: "sip", e164: form.e164, sip_uri: form.sip_uri }); setDone({ kind: "sip", number: r.number, inboundUrl: r.inboundUrl }); return; }
    await post(`${P}/phone-numbers/import`, { ...common, kind: "twilio", account_sid: byo.account_sid, auth_token: byo.auth_token, number_sid: form.carrier_sid });
    return onSaved();
  }); };

  const canSave = editing ? true
    : tab === "buy" ? (buyMode === "assign" ? isE164(form.e164) : isE164(form.e164) && form.confirm)
    : tab === "forward" ? isE164(form.forward_from) && isE164(form.e164)
    : importMode === "sip" ? isE164(form.e164) && /^sips?:/.test(form.sip_uri || "") : !!form.carrier_sid;

  const PickList = ({ items, empty, name }) => (
    items.length ? (
      <div className="max-h-56 divide-y divide-zinc-200 overflow-y-auto rounded-md border border-zinc-200" role="radiogroup" aria-label={name}>
        {items.map((n) => (
          <label key={n.sid || n.e164} className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-zinc-50 has-[:checked]:bg-zinc-50">
            <input type="radio" name={name} checked={form.e164 === n.e164} onChange={() => setForm((f) => ({ ...f, carrier_sid: n.sid || "", e164: n.e164, label: f.label || n.label || "" }))} className="accent-brand-600" />
            <span className="num text-sm">{n.e164}</span><span className="min-w-0 flex-1 truncate text-xs text-zinc-500">{n.locality || n.label}</span>{n.address_required && <span className="shrink-0 text-xs text-warning">Needs address ({n.address_required})</span>}
          </label>
        ))}
      </div>
    ) : <p className="rounded-md border border-dashed border-zinc-200 px-3 py-4 text-center text-sm text-zinc-500">{empty}</p>
  );

  const fields = (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="pn-label">Label</Label>
        <Input id="pn-label" maxLength={80} placeholder="Main line" value={form.label || ""} onChange={(e) => set("label", e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Agent that answers</Label>
        <Select value={form.agent_id || NONE} onValueChange={(v) => set("agent_id", v)}>
          <SelectTrigger aria-label="Agent that answers"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value={NONE}>Not assigned</SelectItem>{agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {(editing ? editing.source !== "sip" : !(tab === "import" && importMode === "sip")) && (
        <div className="space-y-1.5">
          <Label>Audio path</Label>
          <Select value={form.audio_path || "relay"} onValueChange={(v) => set("audio_path", v)}>
            <SelectTrigger aria-label="Audio path"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="relay">Media relay (Grok or OpenAI, with fallback)</SelectItem><SelectItem value="sip_openai">SIP direct to OpenAI</SelectItem></SelectContent>
          </Select>
        </div>
      )}
    </>
  );

  async function verifyCallerId(n) { await run(async () => { const r = await post(`${P}/phone-numbers/${n.id}/verify-caller-id`); setCode(r.validationCode); }); }
  async function checkCallerId(n) { await run(async () => { const r = await post(`${P}/phone-numbers/${n.id}/caller-id-status`); setDone((d) => d ? { ...d, number: r.number } : d); if (editing) editing.caller_id_status = r.number.caller_id_status; }); }
  const CallerId = ({ n }) => (
    <section className="space-y-2 rounded-md border border-zinc-200 px-3 py-3">
      <div className="flex items-center justify-between gap-2">
        <div><div className="text-sm font-medium">Show <span className="num">{n.caller_id_e164}</span> on outbound calls</div><p className="text-xs text-zinc-500">Twilio calls that number once and asks for a 6-digit code.</p></div>
        {n.caller_id_status === "verified" ? <Status tone="green">Verified</Status> : n.caller_id_status === "pending" ? <Status tone="amber">Waiting for code</Status> : <Status tone="neutral">Not verified</Status>}
      </div>
      {code && <div className="flex items-center gap-3 rounded-md bg-zinc-50 px-3 py-2"><span className="text-sm text-zinc-600">Enter this code when Twilio calls:</span><span className="num text-xl font-semibold tracking-widest">{code}</span></div>}
      <div className="flex gap-2">
        {n.caller_id_status !== "verified" && <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => verifyCallerId(n)}>Verify as caller ID</Button>}
        <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => checkCallerId(n)}><RefreshCw />Check status</Button>
      </div>
    </section>
  );

  return (
    <Sheet open={!!state} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-[520px]">
        <form onSubmit={save} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>{editing ? <span className="num">{editing.e164}</span> : "Add phone number"}</SheetTitle>
            <SheetDescription>{editing ? <span>{SOURCE_LABEL[editing.source] || "Twilio"}{editing.forward_from ? <> · forwarded from <span className="num">{editing.forward_from}</span></> : null}{editing.sip_uri ? <> · <span className="num">{editing.sip_uri}</span></> : null}</span> : "Buy a number, keep your existing one by forwarding it, or bring your own."}</SheetDescription>
          </SheetHeader>
          <SheetBody className="space-y-4">
            {done ? (
              <div className="space-y-4">
                {done.kind === "forward" && <>
                  <p className="text-sm text-zinc-700">Set call forwarding on <span className="num font-medium">{done.number.forward_from}</span> to <span className="num font-medium">{done.number.e164}</span> (with your phone company or phone system). Calls then reach your agent.</p>
                  <CallerId n={done.number} />
                </>}
                {done.kind === "sip" && <>
                  <p className="text-sm text-zinc-700">Point your SIP trunk's inbound calls for <span className="num">{done.number.e164}</span> to the platform's Twilio SIP domain, with this voice URL:</p>
                  <div className="flex items-center gap-2"><code className="num flex-1 truncate rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs">{done.inboundUrl}</code><Button type="button" variant="outline" size="icon" aria-label="Copy" onClick={() => navigator.clipboard && navigator.clipboard.writeText(done.inboundUrl)}><Copy /></Button></div>
                  <p className="text-xs text-zinc-500">Outbound calls from this number go out through <span className="num">{done.number.sip_uri}</span>.</p>
                </>}
                <Problems error={error} />
              </div>
            ) : editing ? (
              <>{fields}{editing.source === "forwarded" && <CallerId n={editing} />}<Problems error={error} /></>
            ) : (
              <>
                <Tabs value={tab} onValueChange={(v) => { setTab(v); setForm((f) => ({ ...f, e164: "", carrier_sid: "" })); setError(null); }}>
                  <TabsList className="w-full"><TabsTrigger value="buy" className="flex-1">Buy / Assign</TabsTrigger><TabsTrigger value="forward" className="flex-1">Forward existing</TabsTrigger><TabsTrigger value="import" className="flex-1">Import own</TabsTrigger></TabsList>

                  <TabsContent value="buy" className="space-y-3">
                    <Seg value={buyMode} onChange={(v) => { setBuyMode(v); setForm((f) => ({ ...f, e164: "", carrier_sid: "" })); }} options={[["assign", "From our account"], ["new", "Buy a new number"]]} label="How" />
                    {buyMode === "assign" ? (
                      !carrier ? <p className="text-sm text-zinc-500">Loading the platform's numbers…</p>
                        : !carrier.configured ? <p className="text-sm text-zinc-500">Twilio is not connected on this server yet. Use Forward or Import, or try again once it is.</p>
                          : <PickList items={free} empty="Every number in the platform's account is already assigned. Buy a new one." name="Platform number" />
                    ) : (
                      <div className="space-y-3">
                        <div className="flex flex-wrap gap-2">
                          <select aria-label="Country" className="h-9 rounded-md border border-zinc-200 bg-white px-2 text-sm" value={search.country} onChange={(e) => setSearch({ ...search, country: e.target.value })}>
                            {[["US", "United States"], ["CA", "Canada"], ["GB", "United Kingdom"], ["AU", "Australia"], ["IE", "Ireland"]].map(([c, l]) => <option key={c} value={c}>{l}</option>)}
                          </select>
                          <div role="radiogroup" aria-label="Number type" className="inline-flex h-9 overflow-hidden rounded-md border border-zinc-200 text-sm">
                            {[["Local", "Local"], ["TollFree", "Toll-free"], ["Mobile", "Mobile"]].map(([k, l], i) => (
                              <button key={k} type="button" role="radio" aria-checked={search.type === k} onClick={() => setSearch({ ...search, type: k })}
                                className={"px-2.5 " + (i ? "border-l border-zinc-200 " : "") + (search.type === k ? "bg-brand-50 text-brand-800" : "text-zinc-600 hover:bg-zinc-50")}>{l}</button>
                            ))}
                          </div>
                          {search.type !== "TollFree" && <Input aria-label="Area code" className="num w-28" placeholder="Area code" value={search.area_code} onChange={(e) => setSearch({ ...search, area_code: e.target.value })} />}
                          <Input aria-label="Contains" className="num min-w-[8rem] flex-1" placeholder="Contains (optional)" value={search.contains} onChange={(e) => setSearch({ ...search, contains: e.target.value })} />
                          <Button type="button" variant="outline" disabled={busy} onClick={() => run(async () => { const qs = new URLSearchParams(search); const r = await get(`${P}/phone-numbers/available?${qs}`); setAvailable(r); })}>Search</Button>
                        </div>
                        {available && (!available.configured ? <p className="text-sm text-zinc-500">Twilio is not connected on this server yet.</p> : <PickList items={available.numbers} empty="No numbers found. Try another area code." name="Number to buy" />)}
                        {form.e164 && <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 accent-brand-600" checked={!!form.confirm} onChange={(e) => set("confirm", e.target.checked)} /><span>Buy <span className="num">{form.e164}</span>{form.agent_id && form.agent_id !== NONE ? " and attach it to the agent picked below" : ""}. It is billed monthly to the platform's Twilio account; Twilio's calls go to this server automatically.</span></label>}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="forward" className="space-y-3">
                    <p className="text-sm text-zinc-500">Keep the number people already call. You forward it to a platform number, and the agent answers. Then verify it, so outbound calls show your number too.</p>
                    <div className="space-y-1.5"><Label htmlFor="pn-fwd">Your existing number</Label><Input id="pn-fwd" className="num" placeholder="+15551234567" value={form.forward_from || ""} onChange={(e) => set("forward_from", e.target.value)} /></div>
                    <div className="space-y-1.5"><Label>Forward it to</Label>
                      {!carrier ? <p className="text-sm text-zinc-500">Loading…</p> : carrier.configured ? <PickList items={free} empty="No free platform numbers. Buy one first." name="Forward to" />
                        : <Input aria-label="Platform number" className="num" placeholder="+15559876543 (platform number)" value={form.e164 || ""} onChange={(e) => set("e164", e.target.value)} />}
                    </div>
                  </TabsContent>

                  <TabsContent value="import" className="space-y-3">
                    <Seg value={importMode} onChange={(v) => { setImportMode(v); setForm((f) => ({ ...f, e164: "", carrier_sid: "" })); }} options={[["twilio", "Your Twilio account"], ["sip", "SIP trunk"]]} label="Import from" />
                    {importMode === "twilio" ? (
                      <div className="space-y-3">
                        <div className="space-y-1.5"><Label htmlFor="byo-sid">Account SID</Label><Input id="byo-sid" className="num" placeholder="AC…" value={byo.account_sid} onChange={(e) => setByo({ ...byo, account_sid: e.target.value.trim(), numbers: null })} /></div>
                        <div className="space-y-1.5"><Label htmlFor="byo-tok">Auth token</Label><Input id="byo-tok" type="password" autoComplete="off" value={byo.auth_token} onChange={(e) => setByo({ ...byo, auth_token: e.target.value.trim(), numbers: null })} />
                          <p className="text-xs text-zinc-500">Stored encrypted for this school only. Calls and minutes are billed to your Twilio account.</p></div>
                        {!byo.numbers ? <Button type="button" variant="outline" disabled={busy || !byo.account_sid || !byo.auth_token} onClick={() => run(async () => { const r = await post(`${P}/phone-numbers/import`, { kind: "twilio", account_sid: byo.account_sid, auth_token: byo.auth_token }); setByo((b) => ({ ...b, numbers: r.numbers })); })}>Find my numbers</Button>
                          : <PickList items={byo.numbers.filter((n) => !taken.has(n.e164))} empty="No numbers in this Twilio account." name="Your number" />}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="space-y-1.5"><Label htmlFor="sip-num">Phone number</Label><Input id="sip-num" className="num" placeholder="+15551234567" value={form.e164 || ""} onChange={(e) => set("e164", e.target.value)} /></div>
                        <div className="space-y-1.5"><Label htmlFor="sip-uri">SIP trunk URI</Label><Input id="sip-uri" className="num" placeholder="sip:pbx.example.com:5061" value={form.sip_uri || ""} onChange={(e) => set("sip_uri", e.target.value)} />
                          <p className="text-xs text-zinc-500">Where outbound calls are sent. After saving you get the address to send inbound calls to.</p></div>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
                {fields}
                <Problems error={error} />
              </>
            )}
          </SheetBody>
          <SheetFooter>
            {done ? <Button type="button" onClick={onSaved}>Done</Button> : <>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={busy || !canSave}>{busy ? "Saving…" : editing ? "Save" : tab === "buy" && buyMode === "new" ? (form.agent_id && form.agent_id !== NONE ? "Buy & attach" : "Buy number") : tab === "import" ? "Import number" : "Add number"}</Button>
            </>}
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function Seg({ value, onChange, options, label }) {
  return (
    <div className="inline-flex h-8 rounded-md border border-zinc-200 p-0.5" role="radiogroup" aria-label={label}>
      {options.map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)} className={"rounded px-3 text-xs " + (value === v ? "bg-zinc-900 text-white" : "text-zinc-600 hover:text-zinc-900")}>{l}</button>)}
    </div>
  );
}
