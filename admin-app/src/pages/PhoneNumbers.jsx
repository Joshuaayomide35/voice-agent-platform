import { useEffect, useState } from "react";
import { MoreHorizontal, Plus, PhoneOutgoing, Copy, Check, Phone } from "lucide-react";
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

  const load = () => Promise.all([get(`${P}/phone-numbers`), get(`${P}/agents`)]).then(([n, a]) => { setData(n); setAgents(a.agents.filter((x) => x.type !== "in_app_assistant")); }).catch(setError);
  useEffect(() => { load(); }, [me.schoolId]); // eslint-disable-line
  const act = async (fn) => { setError(null); try { await fn(); await load(); } catch (e) { setError(e); } };
  const numbers = data ? data.numbers : null;

  return (
    <div>
      <PageHeader title="Phone Numbers" description={numbers ? `${numbers.length} ${numbers.length === 1 ? "number" : "numbers"}` : " "}>
        {editable && <Button variant="outline" onClick={() => setTestCall({})} disabled={!numbers || !numbers.length}><PhoneOutgoing />Test call</Button>}
        {editable && <Button onClick={() => setSheet({})}><Plus />Add number</Button>}
      </PageHeader>
      {data && !data.phoneCallsOn && <Notice>Phone calls are turned off for this school. Numbers can be set up, but calls are answered only after a platform admin turns on Phone calls.</Notice>}
      {data && !data.carrierReady && <Notice>Twilio is not connected on this server yet. You can add numbers now; calls start once the Twilio account details are in Key Vault.</Notice>}
      <div className="mb-3"><Problems error={error} /></div>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Number</TableHead><TableHead>Label</TableHead><TableHead>Carrier</TableHead><TableHead>Assigned agent</TableHead>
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
              <TableCell><Tag>Twilio</Tag></TableCell>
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

function NumberSheet({ state, onClose, onSaved, P, agents, data }) {
  const editing = state && state.number;
  const [tab, setTab] = useState("twilio");
  const [form, setForm] = useState({});
  const [carrier, setCarrier] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (!state) return;
    setError(null); setCopied(false);
    const n = state.number;
    setForm(n ? { e164: n.e164, label: n.label, agent_id: n.agent_id || NONE, audio_path: n.audio_path } : { e164: "", label: "", agent_id: NONE, audio_path: "relay", connect: true, carrier_sid: "" });
    setTab(n ? "manual" : "twilio");
    if (!n) { setCarrier(null); get(`${P}/phone-numbers/carrier`).then(setCarrier).catch(() => setCarrier({ numbers: [], configured: false })); }
  }, [state]); // eslint-disable-line

  const taken = new Set(((data && data.numbers) || []).map((n) => n.e164));
  async function save(e) {
    e.preventDefault();
    setBusy(true); setError(null);
    const body = { label: form.label, agent_id: form.agent_id === NONE ? null : form.agent_id, audio_path: form.audio_path };
    try {
      if (editing) await patch(`${P}/phone-numbers/${editing.id}`, body);
      else await post(`${P}/phone-numbers`, { ...body, e164: form.e164, carrier_sid: form.carrier_sid || undefined, connect: form.connect });
      onSaved();
    } catch (err) { setError(err); } finally { setBusy(false); }
  }

  const common = (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="pn-label">Label</Label>
        <Input id="pn-label" maxLength={80} placeholder="Main line" value={form.label || ""} onChange={(e) => set("label", e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label>Agent that answers</Label>
        <Select value={form.agent_id || NONE} onValueChange={(v) => set("agent_id", v)}>
          <SelectTrigger aria-label="Agent that answers"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>Not assigned</SelectItem>
            {agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <p className="text-xs text-zinc-500">Its greeting, voice, knowledge, working hours and transfers are used on calls to this number.</p>
      </div>
      <div className="space-y-1.5">
        <Label>Audio path</Label>
        <Select value={form.audio_path || "relay"} onValueChange={(v) => set("audio_path", v)}>
          <SelectTrigger aria-label="Audio path"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="relay">Media relay (Grok or OpenAI, with fallback)</SelectItem>
            <SelectItem value="sip_openai">SIP direct to OpenAI</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-zinc-500">Media relay works with both providers. SIP direct sends audio straight to OpenAI; tools and transcripts still come through the platform.</p>
      </div>
    </>
  );

  return (
    <Sheet open={!!state} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-[480px]">
        <form onSubmit={save} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>{editing ? <span className="num">{editing.e164}</span> : "Add phone number"}</SheetTitle>
            <SheetDescription>{editing ? "Change the label, the agent that answers, or the audio path." : "Use a number from your Twilio account. We point its voice webhook here for you."}</SheetDescription>
          </SheetHeader>
          <SheetBody className="space-y-4">
            {!editing && (
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList><TabsTrigger value="twilio">From Twilio</TabsTrigger><TabsTrigger value="manual">Enter manually</TabsTrigger></TabsList>
                <TabsContent value="twilio" className="space-y-2">
                  {!carrier && <p className="text-sm text-zinc-500">Loading your Twilio numbers…</p>}
                  {carrier && !carrier.configured && <p className="text-sm text-zinc-500">Twilio is not connected yet, so the list is empty. Enter the number manually; it starts working once Twilio is set up.</p>}
                  {carrier && carrier.configured && !carrier.numbers.length && <p className="text-sm text-zinc-500">No numbers in this Twilio account.</p>}
                  {carrier && carrier.numbers.length > 0 && (
                    <div className="divide-y divide-zinc-200 rounded-md border border-zinc-200" role="radiogroup" aria-label="Twilio number">
                      {carrier.numbers.map((n) => (
                        <label key={n.sid} className={"flex items-center gap-3 px-3 py-2 " + (taken.has(n.e164) ? "opacity-50" : "cursor-pointer hover:bg-zinc-50 has-[:checked]:bg-zinc-50")}>
                          <input type="radio" name="tw" disabled={taken.has(n.e164)} checked={form.carrier_sid === n.sid} onChange={() => setForm((f) => ({ ...f, carrier_sid: n.sid, e164: n.e164, label: f.label || n.label }))} className="accent-zinc-900" />
                          <span className="num text-sm">{n.e164}</span>
                          <span className="truncate text-xs text-zinc-500">{taken.has(n.e164) ? "Already added" : n.label}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </TabsContent>
                <TabsContent value="manual" className="space-y-1.5">
                  <Label htmlFor="pn-e164">Phone number</Label>
                  <Input id="pn-e164" className="num" placeholder="+15551234567" value={form.e164 || ""} onChange={(e) => setForm((f) => ({ ...f, e164: e.target.value, carrier_sid: "" }))} />
                  <p className="text-xs text-zinc-500">International format. In Twilio, set the number's voice webhook (POST) to the address below.</p>
                </TabsContent>
              </Tabs>
            )}
            {common}
            {!editing && data && (
              <div className="space-y-1.5">
                <Label>Voice webhook</Label>
                <div className="flex items-center gap-2">
                  <code className="num flex-1 truncate rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs">{data.webhookUrl}</code>
                  <Button type="button" variant="outline" size="icon" aria-label="Copy webhook address" onClick={() => { navigator.clipboard && navigator.clipboard.writeText(data.webhookUrl); setCopied(true); }}>{copied ? <Check /> : <Copy />}</Button>
                </div>
                {form.carrier_sid && (
                  <label className="flex items-center justify-between gap-3 pt-1 text-sm">
                    <span>Point this Twilio number here automatically</span>
                    <Switch checked={form.connect !== false} onCheckedChange={(v) => set("connect", v)} aria-label="Point the number here" />
                  </label>
                )}
              </div>
            )}
            <Problems error={error} />
          </SheetBody>
          <SheetFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy || (!editing && !isE164(form.e164))}>{busy ? "Saving…" : editing ? "Save" : "Add number"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
