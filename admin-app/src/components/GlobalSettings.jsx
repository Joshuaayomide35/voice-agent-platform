import { useState } from "react";
import { AudioLines, BookOpen, Brain, Captions, Eye, Phone, Plus, ShieldCheck, Shuffle, Trash2, Webhook, ListChecks, Lock } from "lucide-react";
import { get } from "@/lib/api";
import { cn } from "@/lib/utils";
import { LANGUAGES } from "@/lib/agents";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { AgentKnowledge } from "@/components/KnowledgePicker";

// Agent Editor > Global settings. Everything here is part of the agent's
// versioned config: speed, language, max_minutes, fallback_* in their own
// columns; the rest in agent.settings (see src/platform/agent-settings.js).

export const SETTINGS_DEFAULTS = {
  transition_mode: "flex",
  speech: { responsiveness: 0.5, interruption: 0.5, background: "none" },
  transcription: { keywords: [] },
  call: { silence_timeout_sec: 30, voicemail_detection: true },
  security: { pii_redaction: false, opt_out: true },
  extraction: [],
  memory: { enabled: false, days: 30 },
  webhook: { url: "", events: ["call.ended"] },
};
const EVENTS = [["call.started", "Call started"], ["call.ended", "Call ended (with extracted fields)"], ["booking.created", "Booking created"], ["message.taken", "Message taken"], ["needs_attention", "Needs attention"]];
const merged = (s) => {
  const o = s || {};
  const d = SETTINGS_DEFAULTS;
  return { ...d, ...o, speech: { ...d.speech, ...(o.speech || {}) }, transcription: { ...d.transcription, ...(o.transcription || {}) }, call: { ...d.call, ...(o.call || {}) },
    security: { ...d.security, ...(o.security || {}) }, memory: { ...d.memory, ...(o.memory || {}) }, webhook: { ...d.webhook, ...(o.webhook || {}) }, extraction: o.extraction || [] };
};

// Flex / Rigid radio cards (conversational flow agents).
export function TransitionFlexibility({ draft, set, ro }) {
  const s = merged(draft.settings);
  const pick = (v) => set("settings", { ...s, transition_mode: v });
  return (
    <div className="space-y-2" role="radiogroup" aria-label="Transition flexibility">
      <div className="text-sm font-medium">Transition flexibility</div>
      {[["flex", "Flex mode", "Can jump to the step that fits when the caller changes topic.", Shuffle, "bg-emerald-600 text-white"],
        ["rigid", "Rigid mode", "Only follows the transitions you drew, step by step.", Lock, "bg-sky-600 text-white"]].map(([k, title, text, Icon, tile]) => (
        <label key={k} className={cn("flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5", s.transition_mode === k ? "border-brand-600 bg-brand-50/40" : "border-zinc-200 hover:bg-zinc-50", ro && "cursor-default")}>
          <span className={"inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full " + tile}><Icon className="h-4 w-4" /></span>
          <span className="min-w-0 flex-1"><span className="block text-sm">{title}</span><span className="block text-xs text-zinc-500">{text}</span></span>
          <input type="radio" name="transition" className="accent-brand-600" disabled={ro} checked={s.transition_mode === k} onChange={() => pick(k)} />
        </label>
      ))}
    </div>
  );
}

// The accordion items (render inside an <Accordion>).
export default function GlobalSettings({ draft, set, ro, docs, voices, hoursUI, schoolId, agentId }) {
  const s = merged(draft.settings);
  const put = (k, v) => set("settings", { ...s, [k]: v });
  const backupProvider = draft.provider === "openai" ? "grok" : "openai";
  const backupVoiceKey = backupProvider === "openai" ? "openai_voice" : "voice";
  const backupVoices = (backupProvider === "openai" ? voices.openai : voices.grok) || [];
  const [secret, setSecret] = useState("");
  return (
    <>
      <AccordionItem value="kb">
        <AccordionTrigger icon={BookOpen}>Knowledge Base & Memory</AccordionTrigger>
        <AccordionContent><AgentKnowledge docs={docs} value={draft.knowledge} onChange={(v) => set("knowledge", v)} ro={ro} /></AccordionContent>
      </AccordionItem>

      <AccordionItem value="speech">
        <AccordionTrigger icon={AudioLines}>Speech settings</AccordionTrigger>
        <AccordionContent className="space-y-4">
          <Slider id="gs-speed" label="Voice speed" value={Number(draft.speed)} min={0.75} max={1.5} step={0.05} fmt={(v) => v.toFixed(2) + "×"} ro={ro} onChange={(v) => set("speed", v)} hint={draft.provider !== "openai" ? "Applies to OpenAI voices." : null} />
          <Slider id="gs-resp" label="Responsiveness" value={s.speech.responsiveness} min={0} max={1} step={0.05} fmt={(v) => (v < 0.34 ? "Patient" : v < 0.67 ? "Balanced" : "Quick")} ro={ro} onChange={(v) => put("speech", { ...s.speech, responsiveness: v })} hint="How long the agent waits after the caller stops talking." />
          <Slider id="gs-int" label="Interruption sensitivity" value={s.speech.interruption} min={0} max={1} step={0.05} fmt={(v) => (v < 0.34 ? "Low" : v < 0.67 ? "Medium" : "High")} ro={ro} onChange={(v) => put("speech", { ...s.speech, interruption: v })} hint="How easily the caller can cut in while the agent speaks." />
          <Row label="Background sound">
            <Select value={s.speech.background} disabled={ro} onValueChange={(v) => put("speech", { ...s.speech, background: v })}>
              <SelectTrigger className="h-8 w-40"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="none">None</SelectItem><SelectItem value="office">Office</SelectItem><SelectItem value="cafe">Café</SelectItem><SelectItem value="call_center">Call center</SelectItem></SelectContent>
            </Select>
          </Row>
          {s.speech.background !== "none" && <p className="text-xs text-zinc-500">Saved with the agent. Ambient sound isn't mixed into calls yet.</p>}
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="transcription">
        <AccordionTrigger icon={Captions}>Realtime transcription settings</AccordionTrigger>
        <AccordionContent className="space-y-4">
          <Row label="Language">
            <Select value={draft.language} disabled={ro} onValueChange={(v) => set("language", v)}>
              <SelectTrigger className="h-8 w-48"><SelectValue /></SelectTrigger>
              <SelectContent>{LANGUAGES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </Row>
          <div className="space-y-1.5">
            <Label htmlFor="gs-kw" className="text-xs font-normal text-zinc-600">Boosted keywords</Label>
            <Textarea id="gs-kw" rows={2} disabled={ro} value={(s.transcription.keywords || []).join(", ")} onChange={(e) => put("transcription", { keywords: e.target.value.split(",").map((x) => x.trimStart()).slice(0, 50) })} placeholder="Danubenet, road test, learner's permit, Mariya" />
            <p className="text-xs text-zinc-500">Names and words the speech recognizer should expect. Comma separated.</p>
          </div>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="call">
        <AccordionTrigger icon={Phone}>Call settings</AccordionTrigger>
        <AccordionContent className="space-y-4">
          <Row label="Max call duration"><Num value={draft.max_minutes} min={1} max={120} unit="min" ro={ro} onChange={(v) => set("max_minutes", v)} /></Row>
          <Row label="End the call after silence of"><Num value={s.call.silence_timeout_sec} min={5} max={300} unit="sec" ro={ro} onChange={(v) => put("call", { ...s.call, silence_timeout_sec: v })} /></Row>
          <Toggle label="Voicemail detection" hint="Outbound campaign calls: detect answering machines and leave the voicemail message." checked={s.call.voicemail_detection} ro={ro} onChange={(v) => put("call", { ...s.call, voicemail_detection: v })} />
          {hoursUI && <div className="space-y-2 border-t border-zinc-100 pt-3"><div className="text-sm">Working hours</div>{hoursUI}</div>}
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="security">
        <AccordionTrigger icon={ShieldCheck}>Security & fallback settings</AccordionTrigger>
        <AccordionContent className="space-y-4">
          <Row label="If the voice provider is down">
            <Select value={draft.fallback_provider} disabled={ro} onValueChange={(v) => set("fallback_provider", v)}>
              <SelectTrigger className="h-8 w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={backupProvider}>Use {backupProvider === "openai" ? "OpenAI Realtime" : "Grok Voice"}</SelectItem>
                <SelectItem value="none">No backup</SelectItem>
              </SelectContent>
            </Select>
          </Row>
          {draft.fallback_provider !== "none" && (
            <Row label="Backup voice">
              <Select value={draft[backupVoiceKey]} disabled={ro} onValueChange={(v) => set(backupVoiceKey, v)}>
                <SelectTrigger className="h-8 w-48"><SelectValue /></SelectTrigger>
                <SelectContent>{(backupVoices.includes(draft[backupVoiceKey]) ? backupVoices : [draft[backupVoiceKey], ...backupVoices]).filter(Boolean).map((v) => <SelectItem key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1)}</SelectItem>)}</SelectContent>
              </Select>
            </Row>
          )}
          <Toggle label="PII redaction" hint="Masks card numbers, account and ID numbers in saved transcripts, and tells the agent never to read them back." checked={s.security.pii_redaction} ro={ro} onChange={(v) => put("security", { ...s.security, pii_redaction: v })} />
          <Toggle label="Opt-out handling" hint="If a caller asks not to be contacted again, the agent confirms and ends the call (ending reason: opt-out)." checked={s.security.opt_out} ro={ro} onChange={(v) => put("security", { ...s.security, opt_out: v })} />
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="extraction">
        <AccordionTrigger icon={ListChecks}>Post call extraction</AccordionTrigger>
        <AccordionContent className="space-y-3">
          <p className="text-xs text-zinc-500">Filled from the transcript after every phone call, shown in the call and sent with the call.ended webhook.</p>
          {s.extraction.map((f, i) => {
            const upd = (p) => put("extraction", s.extraction.map((x, j) => (j === i ? { ...x, ...p } : x)));
            return (
              <div key={i} className="space-y-2 rounded-md border border-zinc-200 p-2.5">
                <div className="flex gap-2">
                  <Input aria-label="Field name" className="num" disabled={ro} placeholder="student_age" value={f.name} onChange={(e) => upd({ name: e.target.value.replace(/[^A-Za-z0-9_]/g, "_").toLowerCase() })} />
                  <Select value={f.type || "text"} disabled={ro} onValueChange={(v) => upd({ type: v })}>
                    <SelectTrigger aria-label="Type" className="w-32"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="text">Text</SelectItem><SelectItem value="number">Number</SelectItem><SelectItem value="boolean">Yes / no</SelectItem><SelectItem value="enum">One of</SelectItem></SelectContent>
                  </Select>
                  {!ro && <Button type="button" variant="ghost" size="icon" aria-label="Remove field" onClick={() => put("extraction", s.extraction.filter((_, j) => j !== i))}><Trash2 /></Button>}
                </div>
                <Input aria-label="Description" disabled={ro} placeholder="What it means, e.g. Age of the student" value={f.description || ""} onChange={(e) => upd({ description: e.target.value })} />
                {f.type === "enum" && <Input aria-label="Options" disabled={ro} placeholder="Options, comma separated: basic, premium" value={(f.options || []).join(", ")} onChange={(e) => upd({ options: e.target.value.split(",").map((x) => x.trimStart()) })} />}
              </div>
            );
          })}
          {!ro && s.extraction.length < 25 && <Button type="button" variant="outline" size="sm" onClick={() => put("extraction", [...s.extraction, { name: "", type: "text", description: "", options: [] }])}><Plus />Add field</Button>}
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="memory">
        <AccordionTrigger icon={Brain}>Post call memory settings</AccordionTrigger>
        <AccordionContent className="space-y-4">
          <Toggle label="Remember repeat callers" hint="On phone calls, the agent sees the summaries of this caller's recent calls (matched by phone number, this school only)." checked={s.memory.enabled} ro={ro} onChange={(v) => put("memory", { ...s.memory, enabled: v })} />
          {s.memory.enabled && <Row label="Look back"><Num value={s.memory.days} min={1} max={365} unit="days" ro={ro} onChange={(v) => put("memory", { ...s.memory, days: v })} /></Row>}
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="webhook">
        <AccordionTrigger icon={Webhook}>Webhook settings</AccordionTrigger>
        <AccordionContent className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="gs-wh" className="text-xs font-normal text-zinc-600">Agent webhook URL</Label>
            <Input id="gs-wh" className="num" disabled={ro} placeholder="https://n8n.example.com/webhook/agent-calls" value={s.webhook.url} onChange={(e) => put("webhook", { ...s.webhook, url: e.target.value })} />
            <p className="text-xs text-zinc-500">This agent's events only, signed like CRM & API webhooks (X-Platform-Signature). Sent once; for retries use CRM & API webhooks.</p>
          </div>
          <div className="space-y-1.5">
            {EVENTS.map(([k, l]) => (
              <label key={k} className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="accent-brand-600" disabled={ro} checked={s.webhook.events.includes(k)} onChange={(e) => put("webhook", { ...s.webhook, events: e.target.checked ? [...s.webhook.events, k] : s.webhook.events.filter((x) => x !== k) })} />
                {l}<span className="num text-xs text-zinc-400">{k}</span>
              </label>
            ))}
          </div>
          {agentId && schoolId && (
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={async () => { const r = await get(`/schools/${schoolId}/agents/${agentId}/webhook-secret`); setSecret(r.secret); }}><Eye />Show signing secret</Button>
              {secret && <code className="num truncate rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-700">{secret}</code>}
            </div>
          )}
        </AccordionContent>
      </AccordionItem>
    </>
  );
}

function Row({ label, children }) {
  return <div className="flex items-center justify-between gap-3"><span className="text-sm text-zinc-700">{label}</span>{children}</div>;
}
function Num({ value, min, max, unit, ro, onChange }) {
  return <span className="flex items-center gap-1.5"><Input type="number" min={min} max={max} className="num h-8 w-20" disabled={ro} value={value} onChange={(e) => onChange(Number(e.target.value))} /><span className="text-xs text-zinc-500">{unit}</span></span>;
}
function Toggle({ label, hint, checked, ro, onChange }) {
  return (
    <label className="flex items-start justify-between gap-4">
      <span><span className="block text-sm">{label}</span>{hint && <span className="block text-xs text-zinc-500">{hint}</span>}</span>
      <Switch checked={!!checked} disabled={ro} onCheckedChange={onChange} aria-label={label} className="mt-0.5" />
    </label>
  );
}
function Slider({ id, label, value, min, max, step, fmt, ro, onChange, hint }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between"><Label htmlFor={id} className="text-sm font-normal text-zinc-700">{label}</Label><span className="num text-xs text-zinc-600">{fmt(Number(value))}</span></div>
      <input id={id} type="range" min={min} max={max} step={step} disabled={ro} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-brand-600" />
      {hint && <p className="text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}
