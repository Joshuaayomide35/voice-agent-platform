import { useMemo, useState } from "react";
import { BookOpen, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tag } from "@/components/ui/status";
import { cn } from "@/lib/utils";

const SCOPE = { agent_only: "This agent", school_shared: "School", global: "Platform library" };

// Agent-level knowledge: which guides this agent may read, and the strict rule.
// value = { mode: "school" | "selected", strict, ids }
export function AgentKnowledge({ docs, value, onChange, ro }) {
  const k = value || { mode: "school", strict: false, ids: [] };
  const set = (p) => onChange({ mode: k.mode, strict: !!k.strict, ids: k.ids || [], ...p });
  return (
    <div className="space-y-3">
      <div className="space-y-1.5" role="radiogroup" aria-label="Which guides this agent reads">
        {[["school", "All school guides", "This agent's own guides, every shared school guide and the platform library."],
          ["selected", "Only attached guides", "This agent's own guides plus the ones ticked below. Nothing else, no other agent's guides."]].map(([m, title, text]) => (
          <label key={m} className={cn("flex cursor-pointer items-start gap-2.5 rounded-md border px-3 py-2", k.mode === m ? "border-brand-600 bg-brand-50/40" : "border-zinc-200 hover:bg-zinc-50", ro && "cursor-default")}>
            <input type="radio" name="kb-mode" className="mt-1 accent-brand-600" disabled={ro} checked={k.mode === m} onChange={() => set({ mode: m })} />
            <span><span className="block text-sm">{title}</span><span className="block text-xs text-zinc-500">{text}</span></span>
          </label>
        ))}
      </div>
      {k.mode === "selected" && <DocChecklist docs={docs} ids={k.ids || []} onChange={(ids) => set({ ids })} ro={ro} />}
      <label className="flex items-center justify-between gap-4 rounded-md border border-zinc-200 px-3 py-2.5">
        <span><span className="block text-sm">Strict knowledge base only</span><span className="block text-xs text-zinc-500">The agent answers school facts only from its guides and tools, and says so when it doesn't know.</span></span>
        <Switch checked={!!k.strict} disabled={ro} onCheckedChange={(v) => set({ strict: v })} aria-label="Strict knowledge base only" />
      </label>
    </div>
  );
}

// A searchable checklist of guides. The agent's own guides are always included.
export function DocChecklist({ docs, ids, onChange, ro, hint, lockOwn = true }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => (docs || []).filter((d) => !q || (d.title + " " + d.folder + " " + d.name).toLowerCase().includes(q.toLowerCase())), [docs, q]);
  const on = new Set(ids);
  const toggle = (id) => onChange(on.has(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  if (!docs) return <p className="text-xs text-zinc-500">Loading guides…</p>;
  if (!docs.length) return <p className="rounded-md border border-dashed border-zinc-200 px-3 py-4 text-center text-xs text-zinc-500">No guides yet. Add them in Knowledge Base.</p>;
  return (
    <div className="rounded-md border border-zinc-200">
      <div className="flex items-center gap-2 border-b border-zinc-200 px-2.5">
        <Search className="h-3.5 w-3.5 text-zinc-400" />
        <Input aria-label="Search guides" placeholder="Search guides" value={q} onChange={(e) => setQ(e.target.value)} className="h-8 border-0 px-0 shadow-none focus-visible:ring-0" />
        <span className="num shrink-0 text-xs text-zinc-500">{docs.filter((d) => (lockOwn && d.own) || on.has(d.id)).length} attached</span>
      </div>
      <ul className="max-h-60 overflow-y-auto py-1">
        {list.map((d) => (
          <li key={d.id}>
            <label className={cn("flex items-center gap-2.5 px-2.5 py-1.5 text-sm", (lockOwn && d.own) || ro ? "cursor-default" : "cursor-pointer hover:bg-zinc-50")}>
              <input type="checkbox" className="accent-brand-600" disabled={ro || (lockOwn && d.own)} checked={(lockOwn && d.own) || on.has(d.id)} onChange={() => toggle(d.id)} />
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              <span className="min-w-0 flex-1 truncate">{d.title || d.name}{d.folder && <span className="ml-1.5 text-xs text-zinc-400">{d.folder}</span>}</span>
              <Tag className="shrink-0">{SCOPE[d.scope] || d.scope}</Tag>
            </label>
          </li>
        ))}
        {!list.length && <li className="px-2.5 py-3 text-center text-xs text-zinc-500">No guide matches.</li>}
      </ul>
      {hint && <p className="border-t border-zinc-200 px-2.5 py-1.5 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}
