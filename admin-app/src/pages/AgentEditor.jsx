import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, History, Play, Square, Cpu, AudioLines, Languages, Gauge, Clock, Wrench, Copy, Check, PhoneForwarded, Plus, Trash2, BookOpen, FileText, Workflow } from "lucide-react";
import { get, patch, post, formatTime, fetchApi } from "@/lib/api";
import { useSession, canWrite } from "@/lib/session";
import { TYPE_LABEL, LANGUAGES, TOOL_INFO, cap } from "@/lib/agents";
import { DAYS } from "@/lib/options";
import { Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { Status, Tag } from "@/components/ui/status";
import TestAgent from "@/components/TestAgent";
import AgentControlBar from "@/components/AgentControlBar";
import FlowEditor, { starterFlow } from "@/components/FlowEditor";
import { AgentKnowledge } from "@/components/KnowledgePicker";

const FIELDS = ["mode", "flow", "knowledge", "name", "provider", "fallback_provider", "voice", "openai_voice", "language", "speed", "max_minutes", "greeting", "instructions", "working_hours", "after_hours_message", "tools",
  "transfer_number", "transfer_agent_ids", "webhooks", "voicemail_message"];
const pick = (a) => Object.fromEntries(FIELDS.map((k) => [k, a[k]]));

export default function AgentEditor() {
  const { id } = useParams();
  const { me } = useSession();
  const editable = canWrite(me);
  const P = `/schools/${me.schoolId}/agents/${id}`;
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [versions, setVersions] = useState([]);
  const [voices, setVoices] = useState({ grok: [], openai: [] });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [rollback, setRollback] = useState(null);
  const [testing, setTesting] = useState(false);
  const [flash, setFlash] = useState("");
  const [peers, setPeers] = useState([]);
  const [kbDocs, setKbDocs] = useState(null);   // guides this agent can attach
  useEffect(() => { get(`${P}/knowledge`).then((r) => setKbDocs(r.docs)).catch(() => setKbDocs([])); }, [P]);
  useEffect(() => { get(`/schools/${me.schoolId}/agents`).then((r) => setPeers(r.agents.filter((a) => a.id !== id && a.type !== "in_app_assistant"))).catch(() => {}); }, [id]); // eslint-disable-line

  useEffect(() => {
    get(P).then((r) => { setSaved(r.agent); setDraft(pick(r.agent)); setVersions(r.versions); }).catch(setError);
    get("/voices").then(setVoices).catch(() => {});
  }, [P]);

  const changed = useMemo(() => (saved && draft ? FIELDS.filter((k) => JSON.stringify(draft[k]) !== JSON.stringify(saved[k])) : []), [saved, draft]);
  const dirty = changed.length > 0;
  useEffect(() => {
    const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
  const apply = (r, msg) => { setSaved(r.agent); setDraft(pick(r.agent)); setVersions(r.versions); setFlash(msg); setTimeout(() => setFlash(""), 2500); };

  async function save() {
    setBusy(true); setError(null);
    try {
      const body = Object.fromEntries(changed.map((k) => [k, draft[k]]));
      const r = await patch(P, body);
      apply(r, r.changed ? `Saved as v${r.agent.version}` : "No changes");
    } catch (e) { setError(e); } finally { setBusy(false); }
  }
  async function doRollback(v) {
    setRollback(null); setBusy(true); setError(null);
    try { const r = await post(`${P}/versions/${v.version}/restore`); apply(r, `Rolled back to v${v.version}, saved as v${r.agent.version}`); } catch (e) { setError(e); } finally { setBusy(false); }
  }

  if (!saved || !draft) return <div className="p-6 text-sm text-zinc-500">{error ? <Problems error={error} /> : "Loading…"}</div>;
  const ro = !editable;
  // Working hours, tools and phone: shown in the side panel (single prompt) and
  // under Global settings (conversational flow).
  const renderMore = () => (
    <>
            <AccordionItem value="hours">
              <AccordionTrigger icon={Clock}>Working hours</AccordionTrigger>
              <AccordionContent className="space-y-3">
                <label className="flex items-center justify-between gap-3">
                  <span><span className="block text-sm">Use the school's hours</span><span className="block text-xs text-zinc-500">Set in Settings, Working hours</span></span>
                  <Switch checked={draft.working_hours == null} disabled={ro} onCheckedChange={(v) => set("working_hours", v ? null : Object.fromEntries(DAYS.map(([d]) => [d, ["sat", "sun"].includes(d) ? null : { open: "09:00", close: "17:00" }])))} aria-label="Use the school's hours" />
                </label>
                {draft.working_hours != null && (
                  <div className="divide-y divide-zinc-200 rounded-md border border-zinc-200">
                    {DAYS.map(([d, l]) => {
                      const v = draft.working_hours[d];
                      const setDay = (nv) => set("working_hours", { ...draft.working_hours, [d]: nv });
                      return (
                        <div key={d} className="flex items-center gap-2 px-2.5 py-1.5">
                          <Switch checked={!!v} disabled={ro} onCheckedChange={(on) => setDay(on ? { open: "09:00", close: "17:00" } : null)} aria-label={`Open on ${l}`} />
                          <span className="w-10 text-sm">{l.slice(0, 3)}</span>
                          {v ? <>
                            <Input type="time" className="num h-7 w-[6.5rem] px-2" disabled={ro} value={v.open} onChange={(e) => setDay({ ...v, open: e.target.value })} aria-label={`${l} opens`} />
                            <span className="text-zinc-400">to</span>
                            <Input type="time" className="num h-7 w-[6.5rem] px-2" disabled={ro} value={v.close} onChange={(e) => setDay({ ...v, close: e.target.value })} aria-label={`${l} closes`} />
                          </> : <span className="text-sm text-zinc-500">Closed</span>}
                        </div>
                      );
                    })}
                  </div>
                )}
                <Field label="After-hours message" id="ahm">
                  <Textarea id="ahm" rows={2} maxLength={400} disabled={ro} value={draft.after_hours_message} onChange={(e) => set("after_hours_message", e.target.value)} placeholder="Our office is closed right now. I can take a message and someone will call you back tomorrow." />
                </Field>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="tools" className="border-b-0">
              <AccordionTrigger icon={Wrench}>Tool permissions</AccordionTrigger>
              <AccordionContent>
                <div className="divide-y divide-zinc-200 rounded-md border border-zinc-200">
                  {TOOL_INFO.map((t) => (
                    <label key={t.key} className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2">
                      <span><span className="block text-sm">{t.label}</span><span className="block text-xs text-zinc-500">{t.help}</span></span>
                      <Switch checked={!!draft.tools[t.key]} disabled={ro} onCheckedChange={(v) => set("tools", { ...draft.tools, [t.key]: v })} aria-label={t.label} />
                    </label>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-zinc-500">The agent asks for a clear yes before booking or changing anything.</p>
              </AccordionContent>
            </AccordionItem>

            {saved.type !== "in_app_assistant" && (
              <AccordionItem value="phone" className="border-b-0 border-t">
                <AccordionTrigger icon={PhoneForwarded}>Phone & transfers</AccordionTrigger>
                <AccordionContent className="space-y-4">
                  <Field label="Transfer to a person" id="tn">
                    <Input id="tn" className="num" disabled={ro} placeholder="+15551234567" value={draft.transfer_number || ""} onChange={(e) => set("transfer_number", e.target.value)} />
                    <p className="mt-1 text-xs text-zinc-500">Rings this number when the caller asks for a person. If nobody answers, the agent takes a message and the call is flagged for a callback. Needs the Transfer permission.</p>
                  </Field>
                  <div>
                    <Label>Hand calls to other agents</Label>
                    <div className="mt-1.5 divide-y divide-zinc-200 rounded-md border border-zinc-200">
                      {peers.map((a) => (
                        <label key={a.id} className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm">
                          <span>{a.name} <span className="text-xs text-zinc-500">{TYPE_LABEL[a.type]}</span></span>
                          <Switch checked={(draft.transfer_agent_ids || []).includes(a.id)} disabled={ro} aria-label={`Hand calls to ${a.name}`}
                            onCheckedChange={(v) => set("transfer_agent_ids", v ? [...(draft.transfer_agent_ids || []), a.id] : (draft.transfer_agent_ids || []).filter((x) => x !== a.id))} />
                        </label>
                      ))}
                      {!peers.length && <p className="px-3 py-2 text-xs text-zinc-500">No other agents in this school yet.</p>}
                    </div>
                    <p className="mt-1 text-xs text-zinc-500">The caller stays on the line; the other agent's instructions, voice and knowledge take over.</p>
                  </div>
                  <Field label="Voicemail message (campaigns)" id="vm">
                    <Textarea id="vm" rows={2} maxLength={400} disabled={ro} value={draft.voicemail_message || ""} onChange={(e) => set("voicemail_message", e.target.value)} placeholder="Hi, this is {{school_name}} about your lesson. Please call us back." />
                  </Field>
                  <Webhooks list={draft.webhooks || []} ro={ro} onChange={(v) => set("webhooks", v)} />
                </AccordionContent>
              </AccordionItem>
            )}
    </>
  );
  const isFlow = draft.mode === "flow";
  const voiceBar = <AgentControlBar draft={draft} set={set} voices={voices} ro={ro} />;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* top bar */}
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-zinc-200 px-4">
        <Link to="/agents" className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900" aria-label="Back to agents"><ArrowLeft className="h-4 w-4" /></Link>
        <input
          aria-label="Agent name"
          className="min-w-0 max-w-xs flex-1 rounded-md border border-transparent bg-transparent px-1.5 py-1 text-base font-semibold hover:border-zinc-200 focus:border-zinc-300 focus:outline-none disabled:hover:border-transparent"
          value={draft.name} maxLength={80} disabled={ro} onChange={(e) => set("name", e.target.value)}
        />
        <Tag>{TYPE_LABEL[saved.type]}</Tag>
        {saved.status === "active" ? <Status tone="green">Active</Status> : <Status tone="amber">Paused</Status>}
        <div className="flex-1" />
        {flash && <span className="text-sm text-zinc-500">{flash}</span>}
        {dirty && !flash && <span className="text-sm text-zinc-500">{changed.length} unsaved {changed.length === 1 ? "change" : "changes"}</span>}
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="outline" size="sm"><History />v{saved.version}</Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 max-h-96 overflow-y-auto">
            <div className="px-2 py-1.5 text-xs text-zinc-500">Version history</div>
            <DropdownMenuSeparator />
            {versions.map((v) => (
              <DropdownMenuItem key={v.version} disabled={v.version === saved.version || ro} onSelect={() => setRollback(v)} className="flex items-start gap-3">
                <span className="num w-8 shrink-0 pt-px text-zinc-900">v{v.version}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{v.note || "Saved"}</span>
                  <span className="num block text-xs text-zinc-500">{formatTime(v.created_at)}{v.user_email ? " · " + v.user_email : ""}</span>
                </span>
                <span className="shrink-0 pt-px text-xs text-zinc-500">{v.version === saved.version ? "Current" : ro ? "" : "Roll back"}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {editable && <Button variant="outline" size="sm" onClick={() => setTesting(true)}><Play />Test agent</Button>}
        {editable && <Button size="sm" onClick={save} disabled={!dirty || busy}>{busy ? "Saving…" : "Save"}</Button>}
      </div>
      <MetaRow agent={saved}>
        <ModeSwitch value={draft.mode || "single_prompt"} ro={ro} onChange={(v) => { set("mode", v); if (v === "flow" && !draft.flow) set("flow", starterFlow(draft.instructions)); }} />
        {voiceBar}
      </MetaRow>
      {error && <div className="border-b border-zinc-200 px-4 py-2"><Problems error={error} /></div>}

      {isFlow ? (
        <FlowEditor draft={draft} set={set} ro={ro} docs={kbDocs} agents={peers} voiceBar={voiceBar}
          more={<Accordion type="multiple">{renderMore()}</Accordion>} />
      ) : (<>
      {/* split panes */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <section className="flex min-h-[480px] flex-col gap-4 border-zinc-200 p-4 lg:w-[60%] lg:border-r">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="greeting">Welcome message</Label>
              <span className="text-xs text-zinc-500">The first thing the agent says. Use {"{{school_name}}"} for the school's name.</span>
            </div>
            <Textarea id="greeting" rows={2} maxLength={600} disabled={ro} value={draft.greeting} onChange={(e) => set("greeting", e.target.value)} placeholder="Thanks for calling {{school_name}}. How can I help?" className="resize-none leading-6" />
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="instructions">Instructions</Label>
              <span className="num text-xs text-zinc-500">{draft.instructions.length.toLocaleString()} characters</span>
            </div>
            <Textarea
              id="instructions" disabled={ro} spellCheck={false}
              value={draft.instructions} onChange={(e) => set("instructions", e.target.value)}
              className="min-h-[360px] flex-1 resize-none px-4 py-3 text-[13.5px] leading-6"
            />
          </div>
        </section>

        <aside className="min-h-0 overflow-y-auto px-4 lg:w-[40%]">
          <Accordion type="multiple" defaultValue={["provider", "voice"]}>
            <AccordionItem value="provider">
              <AccordionTrigger icon={Cpu}>Provider</AccordionTrigger>
              <AccordionContent className="grid grid-cols-2 gap-3">
                <Field label="Main provider">
                  <Select value={draft.provider} disabled={ro} onValueChange={(v) => { set("provider", v); if (draft.fallback_provider === v) set("fallback_provider", v === "grok" ? "openai" : "grok"); }}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="grok">Grok (xAI)</SelectItem><SelectItem value="openai">OpenAI Realtime</SelectItem></SelectContent>
                  </Select>
                </Field>
                <Field label="If it's down, use">
                  <Select value={draft.fallback_provider} disabled={ro} onValueChange={(v) => set("fallback_provider", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {draft.provider !== "openai" && <SelectItem value="openai">OpenAI Realtime</SelectItem>}
                      {draft.provider !== "grok" && <SelectItem value="grok">Grok (xAI)</SelectItem>}
                      <SelectItem value="none">No backup</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="voice">
              <AccordionTrigger icon={AudioLines}>Voice</AccordionTrigger>
              <AccordionContent className="space-y-3">
                <VoicePick label="Grok voice" provider="grok" list={voices.grok} value={draft.voice} disabled={ro} onChange={(v) => set("voice", v)} name={draft.name} main={draft.provider === "grok"} />
                <VoicePick label="OpenAI voice" provider="openai" list={voices.openai} value={draft.openai_voice} disabled={ro} onChange={(v) => set("openai_voice", v)} name={draft.name} main={draft.provider === "openai"} />
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="language">
              <AccordionTrigger icon={Languages}>Language</AccordionTrigger>
              <AccordionContent>
                <Select value={draft.language} disabled={ro} onValueChange={(v) => set("language", v)}>
                  <SelectTrigger aria-label="Language"><SelectValue /></SelectTrigger>
                  <SelectContent>{LANGUAGES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
                <p className="mt-1.5 text-xs text-zinc-500">"Detect automatically" answers in the caller's language.</p>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="speed">
              <AccordionTrigger icon={Gauge}>Speed and call length</AccordionTrigger>
              <AccordionContent className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between"><Label htmlFor="speed">Speaking speed</Label><span className="num text-zinc-700">{Number(draft.speed).toFixed(2)}×</span></div>
                  <input id="speed" type="range" min="0.75" max="1.5" step="0.05" disabled={ro} value={draft.speed} onChange={(e) => set("speed", Number(e.target.value))} className="w-full accent-brand-600" />
                  <p className="text-xs text-zinc-500">Applies to OpenAI voices. Grok voices speak at their normal pace.</p>
                </div>
                <Field label="Max call length (minutes)" id="maxm">
                  <Input id="maxm" type="number" min={1} max={120} className="num w-28" disabled={ro} value={draft.max_minutes} onChange={(e) => set("max_minutes", Number(e.target.value))} />
                </Field>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="knowledge">
              <AccordionTrigger icon={BookOpen}>Knowledge base</AccordionTrigger>
              <AccordionContent><AgentKnowledge docs={kbDocs} value={draft.knowledge} onChange={(v) => set("knowledge", v)} ro={ro} /></AccordionContent>
            </AccordionItem>
            {renderMore()}
          </Accordion>
        </aside>
      </div>
      </>)}

      <AlertDialog open={!!rollback} onOpenChange={(o) => !o && setRollback(null)}>
        {rollback && (
          <AlertDialogContent>
            <AlertDialogTitle>Roll back to v{rollback.version}?</AlertDialogTitle>
            <AlertDialogDescription>
              The settings and instructions from v{rollback.version} are saved as a new version, v{saved.version + 1}. Nothing is lost: you can roll forward again from the history.
              {dirty && " Your unsaved changes will be discarded."}
            </AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => doRollback(rollback)}>Roll back</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
      <TestAgent open={testing} onClose={() => setTesting(false)} schoolId={me.schoolId} agent={saved} dirty={dirty} draft={dirty ? Object.fromEntries(changed.map((k) => [k, draft[k]])) : null} />
    </div>
  );
}

// Single prompt or conversational flow. Switching keeps both; only the active one is used.
function ModeSwitch({ value, onChange, ro }) {
  return (
    <div role="radiogroup" aria-label="How the agent is built" className="inline-flex h-8 items-stretch overflow-hidden rounded-md border border-zinc-200 bg-white text-sm">
      {[["single_prompt", "Single prompt", FileText], ["flow", "Flow", Workflow]].map(([k, l, Icon], i) => (
        <button key={k} type="button" role="radio" aria-checked={value === k} disabled={ro && value !== k} onClick={() => !ro && onChange(k)}
          className={"inline-flex items-center gap-1.5 px-2.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-zinc-900 " + (i ? "border-l border-zinc-200 " : "") + (value === k ? (k === "flow" ? "bg-violet-50 text-violet-800" : "bg-blue-50 text-blue-800") : "text-zinc-600 hover:bg-zinc-50")}>
          <Icon className="h-3.5 w-3.5" />{l}
        </button>
      ))}
    </div>
  );
}

// Control bar: model, voice and language pills (left), last edit and the agent id (right).
function MetaRow({ agent, children }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-zinc-200 bg-zinc-50 px-4 py-2 text-xs text-zinc-500">
      {children}
      <div className="flex-1" />
      <span className="hidden sm:inline">Edited <span className="num text-zinc-800">{formatTime(agent.updated_at)}</span></span>
      <button className="num inline-flex items-center gap-1.5 rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-zinc-600 hover:text-zinc-900" onClick={async () => { try { await navigator.clipboard.writeText(agent.id); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch (_) {} }}>
        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}ID
      </button>
    </div>
  );
}

// Lookup webhooks (n8n, Make, a CRM): the agent calls them during phone calls with the parameters below.
function Webhooks({ list, ro, onChange }) {
  const up = (i, k, v) => onChange(list.map((w, j) => (j === i ? { ...w, [k]: v } : w)));
  return (
    <div>
      <div className="flex items-center justify-between"><Label>Lookup webhooks</Label>
        {!ro && list.length < 8 && <Button type="button" variant="ghost" size="sm" onClick={() => onChange([...list, { name: "", url: "", description: "", params: [] }])}><Plus />Add</Button>}
      </div>
      <p className="mb-1.5 text-xs text-zinc-500">For example your n8n availability or student lookup. The agent sends the parameters as JSON and reads the answer. Needs the Look up permission.</p>
      <div className="space-y-2">
        {list.map((w, i) => (
          <div key={i} className="space-y-2 rounded-md border border-zinc-200 p-2.5">
            <div className="flex gap-2">
              <Input className="num" aria-label="Tool name" placeholder="lookup_student" disabled={ro} value={w.name} onChange={(e) => up(i, "name", e.target.value)} />
              {!ro && <Button type="button" variant="ghost" size="icon" aria-label="Remove webhook" onClick={() => onChange(list.filter((_, j) => j !== i))}><Trash2 /></Button>}
            </div>
            <Input className="num" aria-label="Webhook URL" placeholder="https://n8n.example.com/webhook/student" disabled={ro} value={w.url} onChange={(e) => up(i, "url", e.target.value)} />
            <Input aria-label="When to use it" placeholder="Find a student by phone number or name" disabled={ro} value={w.description} onChange={(e) => up(i, "description", e.target.value)} />
            <Input className="num" aria-label="Parameters" placeholder="Parameters, comma separated: phone, name" disabled={ro}
              value={(w.params || []).map((p) => p.name).join(", ")}
              onChange={(e) => up(i, "params", e.target.value.split(",").map((x) => x.trim()).filter(Boolean).map((n) => ({ name: n, description: "", required: false })))} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Field({ label, id, children }) {
  return <div className="space-y-1.5"><Label htmlFor={id} className="text-xs font-normal text-zinc-600">{label}</Label>{children}</div>;
}

function VoicePick({ label, provider, list, value, onChange, disabled, name, main }) {
  const [state, setState] = useState("idle"); // idle | loading | playing
  const [err, setErr] = useState("");
  const audio = useRef(null);
  const options = list && list.length ? (list.includes(value) ? list : [value, ...list]) : [value];
  useEffect(() => () => { if (audio.current) audio.current.pause(); }, []);
  async function listen() {
    if (state === "playing") { audio.current && audio.current.pause(); setState("idle"); return; }
    setErr(""); setState("loading");
    try {
      const r = await fetchApi("/voice-preview", { method: "POST", headers: { "Content-Type": "application/json", "X-Platform": "1" }, body: JSON.stringify({ provider, voice: value, name }) });
      if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error((d.problems && d.problems[0]) || "Could not play this voice."); }
      const url = URL.createObjectURL(await r.blob());
      const a = new Audio(url);
      audio.current = a;
      a.onended = () => { setState("idle"); URL.revokeObjectURL(url); };
      await a.play();
      setState("playing");
    } catch (e) { setErr(e.message); setState("idle"); }
  }
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-normal text-zinc-600">{label}{main ? <span className="ml-1.5 text-zinc-400">main</span> : <span className="ml-1.5 text-zinc-400">backup</span>}</Label>
      <div className="flex gap-2">
        <Select value={value} disabled={disabled} onValueChange={onChange}>
          <SelectTrigger aria-label={label}><SelectValue /></SelectTrigger>
          <SelectContent>{options.map((v) => <SelectItem key={v} value={v}>{cap(v)}</SelectItem>)}</SelectContent>
        </Select>
        <Button type="button" variant="outline" size="sm" className="h-9 w-24" onClick={listen} disabled={state === "loading" || disabled} aria-label={`Listen to ${value}`}>
          {state === "playing" ? <Square /> : <Play />}{state === "loading" ? "Loading" : state === "playing" ? "Stop" : "Listen"}
        </Button>
      </div>
      {err && <p className="text-xs text-danger">{err}</p>}
    </div>
  );
}
