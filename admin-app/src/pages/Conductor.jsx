import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Plus, Bot, Bug, LineChart, Megaphone, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { useConductor, ConductorThread, ConductorComposer } from "@/components/ConductorChat";
import { cn } from "@/lib/utils";

// Conductor: an assistant that does the work in DSS Voice for you. It reads by itself and
// asks before it changes anything (the Confirm card).
const START = [
  { icon: Bot, title: "Build an agent", prompt: "Build me a front desk agent that answers questions about our lessons and prices, books lessons, and takes a message when the office is closed." },
  { icon: Bug, title: "Test and debug", prompt: "Look at our last few calls and tell me where the agent went wrong, then fix its prompt." },
  { icon: LineChart, title: "Look at calls", prompt: "Summarise this week's calls: what people asked about most, and which calls still need someone to follow up." },
  { icon: Megaphone, title: "Set up the Dialer", prompt: "Set up an auto-enroll campaign that calls back anyone who asked for a callback, 10 minutes after their call." },
];

export default function Conductor() {
  const { chatId } = useParams();
  const nav = useNavigate();
  const { me } = useSession();
  const [chats, setChats] = useState(null);
  const loadList = () => api("GET", "/conductor/chats").then((r) => setChats(r.chats)).catch(() => setChats([]));
  useEffect(() => { loadList(); }, []);
  const c = useConductor({ chatId, onStarted: (id) => nav(`/conductor/${id}`, { replace: true }), onReply: loadList });
  const { busy } = c;

  async function remove(id) {
    try { await api("DELETE", `/conductor/chats/${id}`); } catch (_) {}
    loadList(); if (id === chatId) nav("/conductor");
  }

  const empty = !chatId && c.empty;

  return (
    <div className="flex h-full min-h-[calc(100vh-3rem)] lg:min-h-0">
      {/* history */}
      <aside className="hidden w-[232px] shrink-0 flex-col border-r border-zinc-200 bg-white lg:flex" aria-label="Chats">
        <div className="flex h-12 items-center justify-between border-b border-zinc-200 px-3">
          <span className="text-sm font-semibold">Conductor</span>
          <Button size="sm" variant="outline" onClick={() => nav("/conductor")} disabled={busy}><Plus />New chat</Button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {chats && !chats.length && <p className="px-2 py-3 text-xs text-zinc-500">Your chats show here.</p>}
          {(chats || []).map((x) => (
            <div key={x.id} className={cn("group flex items-center rounded-md", x.id === chatId ? "bg-zinc-100" : "hover:bg-zinc-50")}>
              <Link to={`/conductor/${x.id}`} className="min-w-0 flex-1 px-2.5 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600">
                <span className="block truncate text-sm text-zinc-900">{x.title || "New chat"}</span>
                <span className="block truncate text-xs text-zinc-500">{me.role === "super_admin" ? (x.school_name || "All schools") + ", " : ""}{when(x.updated_at)}</span>
              </Link>
              <button type="button" onClick={() => remove(x.id)} aria-label={`Delete chat ${x.title || ""}`} className="mr-1 hidden rounded p-1.5 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700 focus-visible:block group-hover:block"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>
      </aside>

      {/* conversation */}
      <section className="flex min-w-0 flex-1 flex-col bg-zinc-50/60">
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-3xl px-5 py-6">
            {empty ? (
              <div className="pt-10 sm:pt-20">
                <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">What should we work on?</h1>
                <p className="mt-1.5 max-w-xl text-sm text-zinc-500">
                  Conductor builds and fixes your agents, writes guides, reads calls, and sets up the Dialer. It looks around by itself and asks you before it changes anything.
                </p>
                <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
                  {START.map((s) => (
                    <button key={s.title} type="button" onClick={() => { c.setText(s.prompt); c.inputRef.current && c.inputRef.current.focus(); }}
                      className="flex items-start gap-3 rounded-md border border-zinc-200 bg-white p-3.5 text-left hover:border-zinc-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600">
                      <s.icon className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                      <span><span className="block text-sm font-medium text-zinc-900">{s.title}</span><span className="mt-0.5 block text-xs leading-relaxed text-zinc-500">{s.prompt}</span></span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <ConductorThread c={c} />
            )}
            {empty && c.error && <p className="mt-4 text-sm text-red-700">{c.error.message}</p>}
          </div>
        </div>

        {/* composer */}
        <div className="border-t border-zinc-200 bg-white">
          <ConductorComposer c={c} className="mx-auto w-full max-w-3xl px-5" placeholder="Ask Conductor to build, fix or check something…" />
        </div>
      </section>
    </div>
  );
}

function when(t) {
  if (!t) return "";
  const d = new Date(t); const now = new Date();
  return d.toDateString() === now.toDateString() ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : d.toLocaleDateString([], { month: "short", day: "numeric" });
}
