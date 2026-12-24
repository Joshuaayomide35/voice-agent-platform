import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConductor, ConductorThread, ConductorComposer } from "@/components/ConductorChat";

// Conductor beside the agent editor. It already knows which agent is open, and the editor
// stays usable next to it. onChanged reloads the agent after a confirmed change.
const ASK = [
  "Read this agent's prompt and tell me what to improve.",
  "Look at this agent's last calls, find what went wrong, and fix it.",
  "Make the answers shorter and more friendly.",
];

export default function ConductorPanel({ open, onClose, agent, dirty, onSave, saving, onChanged }) {
  const c = useConductor({ start: { agent_id: agent.id, school_id: agent.school_id }, onChanged });
  useEffect(() => { if (open) setTimeout(() => c.inputRef.current && c.inputRef.current.focus(), 0); }, [open]); // eslint-disable-line
  if (!open) return null;   // the chat itself is kept until you leave the agent
  return (
    <aside aria-label="Conductor" onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
      className="fixed inset-0 z-40 flex min-h-0 flex-col bg-white lg:static lg:z-auto lg:w-[380px] lg:shrink-0 lg:border-l lg:border-zinc-200">
      <div className="flex h-12 shrink-0 items-center gap-1 border-b border-zinc-200 pl-4 pr-2">
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">Conductor</h2>
        {c.chat && <Button variant="ghost" size="sm" onClick={c.reset} disabled={c.busy}><Plus />New chat</Button>}
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close Conductor"><X /></Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {c.empty ? (
          <>
            <p className="text-sm font-medium text-zinc-900">What should we fix on {agent.name}?</p>
            <p className="mt-1 text-sm text-zinc-500">Say it in your own words. You confirm every change before it's saved.</p>
            <div className="mt-4 divide-y divide-zinc-200 rounded-md border border-zinc-200">
              {ASK.map((q) => <button key={q} type="button" onClick={() => c.send(q)} disabled={c.busy} className="block w-full px-3 py-2.5 text-left text-sm text-zinc-700 first:rounded-t-md last:rounded-b-md hover:bg-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600">{q}</button>)}
            </div>
            {c.error && <p className="mt-4 text-sm text-red-700">{c.error.message}</p>}
          </>
        ) : <ConductorThread c={c} blocked={dirty ? "Save your own edits first" : null} />}
      </div>
      {dirty && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-50 px-4 py-2 text-xs text-zinc-600">
          <span>Conductor works on the saved version. You have unsaved edits.</span>
          <Button size="sm" variant="outline" onClick={onSave} disabled={saving}>{saving ? "Saving…" : "Save edits"}</Button>
        </div>
      )}
      <div className="shrink-0 border-t border-zinc-200"><ConductorComposer c={c} className="px-4" placeholder="Tell Conductor what to fix…" />
        {c.chat && <p className="-mt-1 px-4 pb-2.5 text-xs text-zinc-500"><Link to={`/conductor/${c.chat.id}`} className="underline underline-offset-2 hover:text-zinc-900">Open this chat in Conductor</Link></p>}
      </div>
    </aside>
  );
}
