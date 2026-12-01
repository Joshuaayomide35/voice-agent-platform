import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Braces, Code2, Copy, Flag, Grid3x3, MessageSquare, MessageSquareText, Minus, PhoneForwarded, PhoneOff, Plus, Split, StickyNote, Trash2, Users, Variable } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { AgentKnowledge, DocChecklist } from "@/components/KnowledgePicker";

// Conversational flow editor: node palette (left), canvas (middle), inspector
// with Global settings and Node settings (right). The flow is plain data
// ({ global_prompt, start, nodes }) saved with the agent like any other field.

export const NODE_TYPES = [
  { type: "conversation", label: "Conversation", icon: MessageSquare, help: "The agent talks with the caller in this step." },
  { type: "subagent", label: "Subagent", icon: Bot, help: "A focused specialist for one task, like booking." },
  { type: "function", label: "Function", icon: Braces, help: "Call one of the agent's tools, then branch on the result." },
  { type: "call_transfer", label: "Call Transfer", icon: PhoneForwarded, help: "Hand the call to a person's phone." },
  { type: "press_digit", label: "Press Digit", icon: Grid3x3, help: "Press keys in an automated phone menu." },
  { type: "logic_split", label: "Logic Split", icon: Split, help: "Branch silently on what is known so far." },
  { type: "agent_transfer", label: "Agent Transfer", icon: Users, help: "Hand the call to another agent of the school." },
  { type: "sms", label: "In-Call SMS", icon: MessageSquareText, help: "Text the caller a message during the call." },
  { type: "extract_variable", label: "Extract Variable", icon: Variable, help: "Collect details like name or phone into variables." },
  { type: "code", label: "Code", icon: Code2, help: "A system step. Describe the logic; it is followed as written." },
  { type: "ending", label: "Ending", icon: PhoneOff, help: "Say goodbye and end the call." },
  { type: "note", label: "Note", icon: StickyNote, help: "A comment on the canvas. Not part of the call." },
];
// One soft colour per step type: the icon tile in the list, on the card and in the inspector.
const TILE = {
  conversation: "bg-blue-50 text-blue-700", subagent: "bg-violet-50 text-violet-700", function: "bg-amber-50 text-amber-700",
  call_transfer: "bg-emerald-50 text-emerald-700", press_digit: "bg-slate-100 text-slate-700", logic_split: "bg-orange-50 text-orange-700",
  agent_transfer: "bg-teal-50 text-teal-700", sms: "bg-sky-50 text-sky-700", extract_variable: "bg-pink-50 text-pink-700",
  code: "bg-zinc-100 text-zinc-700", ending: "bg-red-50 text-red-700", note: "bg-yellow-50 text-yellow-700",
};
export function StepIcon({ type, className }) {
  const t = TYPE[type] || TYPE.conversation;
  return <span className={cn("inline-flex h-6 w-6 shrink-0 items-center justify-center rounded", TILE[type] || TILE.conversation, className)}><t.icon className="h-3.5 w-3.5" /></span>;
}
const TYPE = Object.fromEntries(NODE_TYPES.map((t) => [t.type, t]));
const NO_PROMPT = new Set(["note", "ending", "press_digit", "sms", "call_transfer", "agent_transfer", "code"]);

// Fixed card geometry so edges can be drawn without measuring.
const W = 240, HEAD = 36, BODY = 44, ROW = 28;
const outY = (n, i) => n.y + HEAD + BODY + i * ROW + ROW / 2;
const inY = (n) => n.y + HEAD / 2;

// Same starter as the server's: welcome -> answer questions -> goodbye.
export function starterFlow(globalPrompt = "") {
  return {
    global_prompt: globalPrompt || "You are the voice assistant for {{school_name}}, a driving school. Be warm and brief. Ask one question at a time.",
    start: "welcome",
    nodes: [
      { id: "welcome", type: "conversation", name: "Welcome", x: 80, y: 80, prompt: "Greet the caller and find out what they need.", kb_ids: [], data: {},
        transitions: [{ id: "t1", condition: "The caller has a question about lessons, prices or the school", to: "answer" }, { id: "t2", condition: "The caller is done", to: "goodbye" }] },
      { id: "answer", type: "conversation", name: "Answer questions", x: 400, y: 40, prompt: "Answer from the knowledge base. If you can't find the answer, offer to take a message.", kb_ids: [], data: {},
        transitions: [{ id: "t3", condition: "The caller has no more questions", to: "goodbye" }] },
      { id: "goodbye", type: "ending", name: "Goodbye", x: 400, y: 240, prompt: "", kb_ids: [], data: { message: "Thanks for calling {{school_name}}. Have a great day!" }, transitions: [] },
    ],
  };
}

const VARS = ["school_name", "agent_name", "current_date", "current_time"];
let seq = 0;
const newId = (nodes, type) => { let id; do { id = type.replace(/_/g, "-").slice(0, 12) + "-" + (Date.now() % 100000).toString(36) + (seq++).toString(36); } while (nodes.some((n) => n.id === id)); return id; };

export default function FlowEditor({ draft, set, ro, docs, agents, voiceBar, more }) {
  const flow = draft.flow || { global_prompt: "", start: "", nodes: [] };
  const setFlow = (f) => set("flow", f);
  const [sel, setSel] = useState(flow.start || (flow.nodes[0] && flow.nodes[0].id) || null);
  const [tab, setTab] = useState("global");
  const [zoom, setZoom] = useState(1);
  const canvas = useRef(null);
  const node = flow.nodes.find((n) => n.id === sel) || null;

  const update = (id, patch) => setFlow({ ...flow, nodes: flow.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) });
  // New steps go next to the selected one (or after the rightmost), in a free spot.
  function spot() {
    const h = (n) => HEAD + BODY + (n.transitions || []).length * ROW;
    const from = flow.nodes.find((n) => n.id === sel);
    let x = from ? from.x + W + 100 : Math.max(80, ...flow.nodes.map((n) => n.x + W + 100));
    let y = from ? from.y : 80;
    if (!flow.nodes.length) x = 80;
    const hit = (y0) => flow.nodes.some((n) => x < n.x + W + 40 && x + W + 40 > n.x && y0 < n.y + h(n) + 30 && y0 + HEAD + BODY + 30 > n.y);
    for (let i = 0; i < 40 && hit(y); i++) y += 40;
    return { x, y };
  }
  function add(type) {
    const { x, y } = spot();
    const id = newId(flow.nodes, type);
    const n = { id, type, name: TYPE[type].label, x, y, prompt: "", transitions: [], kb_ids: [], data: type === "note" ? { text: "" } : {} };
    setFlow({ ...flow, start: flow.start || (type !== "note" ? id : ""), nodes: [...flow.nodes, n] });
    setSel(id); setTab("node");
  }
  function remove(id) {
    const nodes = flow.nodes.filter((n) => n.id !== id).map((n) => ({ ...n, transitions: n.transitions.filter((t) => t.to !== id) }));
    setFlow({ ...flow, nodes, start: flow.start === id ? ((nodes.find((n) => n.type !== "note") || {}).id || "") : flow.start });
    setSel(null); setTab("global");
  }
  function duplicate(n) {
    const id = newId(flow.nodes, n.type);
    setFlow({ ...flow, nodes: [...flow.nodes, { ...n, id, name: (n.name + " copy").slice(0, 60), x: n.x + 30, y: n.y + 30, transitions: [] }] });
    setSel(id);
  }

  // Drag a node by its header.
  const drag = useRef(null);
  function onDown(e, n) {
    if (ro || e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    setSel(n.id); setTab("node");
    drag.current = { id: n.id, sx: e.clientX, sy: e.clientY, x: n.x, y: n.y, moved: false };
    const move = (ev) => {
      const d = drag.current; if (!d) return;
      const x = Math.max(0, Math.round(d.x + (ev.clientX - d.sx) / zoom)), y = Math.max(0, Math.round(d.y + (ev.clientY - d.sy) / zoom));
      d.moved = true; d.nx = x; d.ny = y;
      const el = document.getElementById("fn-" + d.id); if (el) { el.style.left = x + "px"; el.style.top = y + "px"; }
      setLive({ id: d.id, x, y });
    };
    const up = () => {
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up);
      const d = drag.current; drag.current = null; setLive(null);
      if (d && d.moved) update(d.id, { x: d.nx, y: d.ny });
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  }
  const [live, setLive] = useState(null);
  const pos = (n) => (live && live.id === n.id ? { ...n, x: live.x, y: live.y } : n);
  const byId = useMemo(() => new Map(flow.nodes.map((n) => [n.id, pos(n)])), [flow.nodes, live]); // eslint-disable-line
  const width = Math.max(1600, ...flow.nodes.map((n) => n.x + W + 400)), height = Math.max(900, ...flow.nodes.map((n) => n.y + 400));

  useEffect(() => { if (sel && !flow.nodes.some((n) => n.id === sel)) setSel(null); }, [flow.nodes, sel]);

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      {/* palette */}
      <nav aria-label="Add a step" className="shrink-0 border-zinc-200 p-3 lg:w-48 lg:border-r">
        <div className="mb-2 text-xs text-zinc-500">Add a step</div>
        <ul className="grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-1">
          {NODE_TYPES.map((t) => (
            <li key={t.type}>
              <button type="button" disabled={ro} onClick={() => add(t.type)} title={t.help}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-900">
                <StepIcon type={t.type} />{t.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* canvas */}
      <div className="relative min-h-[520px] min-w-0 flex-1 border-zinc-200 bg-zinc-50 lg:border-r">
        <div ref={canvas} className="absolute inset-0 overflow-auto" onPointerDown={(e) => { if (e.target === e.currentTarget || e.target.dataset.canvas) { setSel(null); setTab("global"); } }}>
          <div data-canvas="1" className="relative origin-top-left" style={{ width, height, transform: `scale(${zoom})` }}>
            <svg className="pointer-events-none absolute inset-0" width={width} height={height} aria-hidden="true">
              <defs><marker id="arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L8,4 L0,8 z" className="fill-zinc-400" /></marker><marker id="arrow-hot" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L8,4 L0,8 z" className="fill-brand-600" /></marker></defs>
              {flow.nodes.map((n0) => { const n = byId.get(n0.id); return n.transitions.map((t, i) => {
                const to = byId.get(t.to); if (!to) return null;
                const x1 = n.x + W, y1 = outY(n, i), x2 = to.x - 2, y2 = inY(to);
                const dx = Math.max(40, Math.abs(x2 - x1) / 2);
                const hot = sel === n.id || sel === to.id;
                return <path key={n.id + t.id} d={`M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`} fill="none" strokeWidth={hot ? 1.75 : 1.25} className={hot ? "stroke-brand-600" : "stroke-zinc-300"} markerEnd={hot ? "url(#arrow-hot)" : "url(#arrow)"} />;
              }); })}
            </svg>
            {flow.nodes.map((n0) => { const n = byId.get(n0.id); return <NodeCard key={n.id} n={n} start={flow.start === n.id} selected={sel === n.id} onDown={(e) => onDown(e, n)} onSelect={() => { setSel(n.id); setTab("node"); }} />; })}
            {!flow.nodes.length && <div data-canvas="1" className="absolute left-10 top-10 text-sm text-zinc-500">Add a step from the list to start the flow.</div>}
          </div>
        </div>
        <div className="absolute bottom-3 left-3 inline-flex overflow-hidden rounded-md border border-zinc-200 bg-white">
          <button type="button" className="px-2 py-1 hover:bg-zinc-50" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.1).toFixed(2)))}><Minus className="h-3.5 w-3.5" /></button>
          <span className="num border-x border-zinc-200 px-2 py-1 text-xs text-zinc-600">{Math.round(zoom * 100)}%</span>
          <button type="button" className="px-2 py-1 hover:bg-zinc-50" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(2)))}><Plus className="h-3.5 w-3.5" /></button>
        </div>
      </div>

      {/* inspector */}
      <aside className="min-h-0 overflow-y-auto lg:w-[360px] lg:shrink-0">
        <Tabs value={tab} onValueChange={setTab}>
          <div className="sticky top-0 z-10 border-b border-zinc-200 bg-white px-4 pt-3"><TabsList><TabsTrigger value="global">Global settings</TabsTrigger><TabsTrigger value="node" disabled={!node}>Node settings</TabsTrigger></TabsList></div>
          <TabsContent value="global" className="space-y-6 p-4">
            <section className="space-y-2"><h3 className="text-sm font-medium">Voice & language</h3>{voiceBar}</section>
            <section className="space-y-1.5">
              <div className="flex items-center justify-between"><Label htmlFor="gp">Global prompt</Label><span className="num text-xs text-zinc-500">{(flow.global_prompt || "").length.toLocaleString()}</span></div>
              <Textarea id="gp" rows={10} disabled={ro} spellCheck={false} value={flow.global_prompt || ""} onChange={(e) => setFlow({ ...flow, global_prompt: e.target.value })} className="text-[13px] leading-6" placeholder="Who the agent is and how it talks. Applies in every step." />
              <p className="text-xs text-zinc-500">Variables: {VARS.map((v) => <code key={v} className="num mr-1.5 rounded bg-zinc-100 px-1 text-zinc-700">{`{{${v}}}`}</code>)} and any variable an Extract Variable step collects.</p>
            </section>
            <section className="space-y-2"><h3 className="text-sm font-medium">Knowledge base</h3><AgentKnowledge docs={docs} value={draft.knowledge} onChange={(v) => set("knowledge", v)} ro={ro} /></section>
            {more && <section className="-mx-4 border-t border-zinc-200 px-4">{more}</section>}
          </TabsContent>
          <TabsContent value="node" className="p-4">
            {node && <NodeSettings key={node.id} n={node} flow={flow} ro={ro} docs={docs} agents={agents} isStart={flow.start === node.id}
              onChange={(p) => update(node.id, p)} onStart={() => setFlow({ ...flow, start: node.id })} onDelete={() => remove(node.id)} onDuplicate={() => duplicate(node)} />}
          </TabsContent>
        </Tabs>
      </aside>
    </div>
  );
}

function NodeCard({ n, start, selected, onDown, onSelect }) {
  const t = TYPE[n.type] || TYPE.conversation;
  const Icon = t.icon;
  const preview = n.type === "note" ? (n.data && n.data.text) : n.type === "ending" ? (n.data && n.data.message) : n.prompt;
  return (
    <div id={"fn-" + n.id} role="button" tabIndex={0} aria-label={`${t.label} step: ${n.name}`} onClick={onSelect} onKeyDown={(e) => e.key === "Enter" && onSelect()}
      className={cn("absolute select-none rounded-md border bg-white text-sm focus-visible:outline-none", n.type === "note" && "border-dashed bg-yellow-50/60",
        selected ? "border-brand-600 ring-1 ring-brand-600" : "border-zinc-200 hover:border-zinc-400")}
      style={{ left: n.x, top: n.y, width: W }}>
      <div onPointerDown={onDown} className="flex cursor-grab items-center gap-2 border-b border-zinc-200 px-2.5 active:cursor-grabbing" style={{ height: HEAD }}>
        <StepIcon type={n.type} className="h-5 w-5" />
        <span className="min-w-0 flex-1 truncate font-medium">{n.name}</span>
        {start && <span className="inline-flex items-center gap-1 rounded bg-brand-600 px-1.5 py-0.5 text-[11px] text-white"><Flag className="h-3 w-3" />Start</span>}
      </div>
      <div className="line-clamp-2 px-2.5 pt-1.5 text-xs leading-[18px] text-zinc-500" style={{ height: BODY }}>{preview || <span className="text-zinc-400">{t.help}</span>}</div>
      {n.transitions.map((tr) => (
        <div key={tr.id} className="flex items-center gap-2 border-t border-zinc-100 px-2.5 text-xs text-zinc-600" style={{ height: ROW }}>
          <span className="min-w-0 flex-1 truncate">{tr.condition || <span className="text-zinc-400">No condition</span>}</span>
          <span className="h-2 w-2 shrink-0 rounded-full border border-zinc-400 bg-white" aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}

function NodeSettings({ n, flow, ro, docs, agents, isStart, onChange, onStart, onDelete, onDuplicate }) {
  const t = TYPE[n.type];
  const d = n.data || {};
  const setData = (p) => onChange({ data: { ...d, ...p } });
  const targets = flow.nodes.filter((x) => x.id !== n.id && x.type !== "note");
  const tr = n.transitions || [];
  const setTr = (list) => onChange({ transitions: list });
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs text-zinc-500"><StepIcon type={n.type} />{t.label}<span className="text-zinc-400">{n.id}</span></div>
      <div className="space-y-1.5"><Label htmlFor="n-name">Name</Label><Input id="n-name" maxLength={60} disabled={ro} value={n.name} onChange={(e) => onChange({ name: e.target.value })} /></div>
      {n.type !== "note" && (
        <label className="flex items-center gap-2 text-sm"><input type="radio" className="accent-brand-600" disabled={ro} checked={isStart} onChange={onStart} />The call starts here</label>
      )}

      {n.type === "note" && <Field label="Note"><Textarea rows={6} disabled={ro} value={d.text || ""} onChange={(e) => setData({ text: e.target.value })} /></Field>}
      {!NO_PROMPT.has(n.type) && (
        <Field label={n.type === "logic_split" ? "What to check (optional)" : n.type === "function" ? "What to say or do around the call (optional)" : "What the agent does in this step"}>
          <Textarea rows={7} disabled={ro} spellCheck={false} className="text-[13px] leading-6" value={n.prompt} onChange={(e) => onChange({ prompt: e.target.value })}
            placeholder={n.type === "subagent" ? "You handle lesson bookings. Collect the student, the date and the time, then confirm." : "Ask what they need. Answer from the knowledge base."} />
        </Field>
      )}
      {n.type === "function" && <>
        <Field label="Tool name"><Input className="num" disabled={ro} placeholder="lookup_student" value={d.tool || ""} onChange={(e) => setData({ tool: e.target.value })} /></Field>
        <Field label="What it does"><Input disabled={ro} value={d.description || ""} onChange={(e) => setData({ description: e.target.value })} /></Field>
        <Field label="Say while it runs (optional)"><Input disabled={ro} placeholder="One moment while I check." value={d.speak_during || ""} onChange={(e) => setData({ speak_during: e.target.value })} /></Field>
      </>}
      {n.type === "call_transfer" && <Field label="Transfer to"><Input className="num" disabled={ro} placeholder="+15551234567 (or the agent's transfer number)" value={d.number || ""} onChange={(e) => setData({ number: e.target.value })} /></Field>}
      {n.type === "press_digit" && <>
        <Field label="Keys to press"><Input className="num" disabled={ro} placeholder="1" value={d.digits || ""} onChange={(e) => setData({ digits: e.target.value })} /></Field>
        <Field label="When"><Input disabled={ro} placeholder="The menu offers the front desk" value={d.when || ""} onChange={(e) => setData({ when: e.target.value })} /></Field>
      </>}
      {n.type === "agent_transfer" && (
        <Field label="Hand the call to">
          <Select value={d.agent_id || ""} disabled={ro} onValueChange={(v) => setData({ agent_id: v })}>
            <SelectTrigger><SelectValue placeholder="Pick an agent" /></SelectTrigger>
            <SelectContent>{(agents || []).map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
      )}
      {n.type === "sms" && <Field label="Message"><Textarea rows={3} disabled={ro} value={d.message || ""} onChange={(e) => setData({ message: e.target.value })} placeholder="Here's the link to book: ..." /></Field>}
      {n.type === "ending" && <Field label="Closing line"><Textarea rows={3} disabled={ro} value={d.message || ""} onChange={(e) => setData({ message: e.target.value })} placeholder="Thanks for calling {{school_name}}. Goodbye!" /></Field>}
      {n.type === "code" && <Field label="Logic"><Textarea rows={6} disabled={ro} className="num text-[12.5px]" value={d.code || ""} onChange={(e) => setData({ code: e.target.value })} placeholder="If the student is under 16, go to Parent consent." /></Field>}
      {n.type === "extract_variable" && (
        <div className="space-y-2">
          <Label>Variables</Label>
          {(d.variables || []).map((v, i) => (
            <div key={i} className="flex gap-2">
              <Input className="num w-36" aria-label="Variable name" disabled={ro} placeholder="student_name" value={v.name} onChange={(e) => setData({ variables: d.variables.map((x, j) => (j === i ? { ...x, name: e.target.value.replace(/[^A-Za-z0-9_]/g, "") } : x)) })} />
              <Input aria-label="What it is" disabled={ro} placeholder="Full name" value={v.description} onChange={(e) => setData({ variables: d.variables.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)) })} />
              {!ro && <Button type="button" variant="ghost" size="icon" aria-label="Remove variable" onClick={() => setData({ variables: d.variables.filter((_, j) => j !== i) })}><Trash2 /></Button>}
            </div>
          ))}
          {!ro && <Button type="button" variant="outline" size="sm" onClick={() => setData({ variables: [...(d.variables || []), { name: "", description: "" }] })}><Plus />Add variable</Button>}
        </div>
      )}

      {n.type !== "note" && n.type !== "ending" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between"><Label>Transitions</Label><span className="text-xs text-zinc-500">{n.type === "logic_split" ? "Checked in order" : "When to move on"}</span></div>
          {tr.map((x, i) => (
            <div key={x.id} className="space-y-1.5 rounded-md border border-zinc-200 p-2">
              <Input aria-label="Condition" disabled={ro} placeholder="The caller wants to book a lesson" value={x.condition} onChange={(e) => setTr(tr.map((y, j) => (j === i ? { ...y, condition: e.target.value } : y)))} />
              <div className="flex gap-2">
                <Select value={x.to || ""} disabled={ro} onValueChange={(v) => setTr(tr.map((y, j) => (j === i ? { ...y, to: v } : y)))}>
                  <SelectTrigger aria-label="Go to"><SelectValue placeholder="Go to step" /></SelectTrigger>
                  <SelectContent>{targets.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
                {!ro && <Button type="button" variant="ghost" size="icon" aria-label="Remove transition" onClick={() => setTr(tr.filter((_, j) => j !== i))}><Trash2 /></Button>}
              </div>
            </div>
          ))}
          {!ro && tr.length < 8 && <Button type="button" variant="outline" size="sm" disabled={!targets.length} onClick={() => setTr([...tr, { id: "t" + Date.now().toString(36), condition: "", to: "" }])}><Plus />Add transition</Button>}
        </div>
      )}

      {n.type !== "note" && (
        <div className="space-y-2">
          <Label>Knowledge base for this step</Label>
          <DocChecklist docs={docs} ids={n.kb_ids || []} onChange={(ids) => onChange({ kb_ids: ids })} ro={ro} lockOwn={false}
            hint="Ticked guides are attached to this agent too, and named in this step's instructions." />
        </div>
      )}

      {!ro && (
        <div className="flex gap-2 border-t border-zinc-200 pt-4">
          <Button type="button" variant="outline" size="sm" onClick={onDuplicate}><Copy />Duplicate</Button>
          <Button type="button" variant="outline" size="sm" onClick={onDelete}><Trash2 />Delete step</Button>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }) {
  return <div className="space-y-1.5"><Label className="text-xs font-normal text-zinc-600">{label}</Label>{children}</div>;
}
