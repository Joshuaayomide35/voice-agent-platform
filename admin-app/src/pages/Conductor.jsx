import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Plus, ArrowUp, Check, X, Bot, Bug, LineChart, Megaphone, Trash2, Loader2, CircleAlert, MessageSquare } from "lucide-react";
import { api } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Problems } from "@/layout/Shell";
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
  const [chat, setChat] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(null);   // the message being answered, shown until the reply comes
  const [error, setError] = useState(null);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  const loadList = () => api("GET", "/conductor/chats").then((r) => setChats(r.chats)).catch(() => setChats([]));
  useEffect(() => { loadList(); }, []);
  useEffect(() => {
    setError(null);
    if (!chatId) { setChat(null); return; }
    api("GET", `/conductor/chats/${chatId}`).then((r) => setChat(r.chat)).catch((e) => { setError(e); setChat(null); });
  }, [chatId]);
  useEffect(() => { if (endRef.current) endRef.current.scrollIntoView({ block: "end" }); }, [chat, waiting, busy]);

  async function send(t) {
    const msg = (t ?? text).trim();
    if (!msg || busy) return;
    setBusy(true); setError(null); setWaiting(msg); setText("");
    try {
      let id = chatId;
      if (!id) { const r = await api("POST", "/conductor/chats", {}); id = r.chat.id; }
      const r = await api("POST", `/conductor/chats/${id}/messages`, { text: msg });
      setChat(r.chat);
      if (!chatId) nav(`/conductor/${id}`, { replace: true });
      loadList();
    } catch (e) { setError(e); setText(msg); } finally { setBusy(false); setWaiting(null); setTimeout(() => inputRef.current && inputRef.current.focus(), 0); }
  }
  async function decide(approve) {
    if (busy || !chat) return;
    setBusy(true); setError(null);
    try { const r = await api("POST", `/conductor/chats/${chat.id}/decide`, { approve }); setChat(r.chat); } catch (e) { setError(e); } finally { setBusy(false); }
  }
  async function remove(id) {
    try { await api("DELETE", `/conductor/chats/${id}`); } catch (_) {}
    loadList(); if (id === chatId) nav("/conductor");
  }

  const items = chat ? chat.items : [];
  const empty = !chatId && !waiting;
  const pending = chat && chat.pending;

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
          {(chats || []).map((c) => (
            <div key={c.id} className={cn("group flex items-center rounded-md", c.id === chatId ? "bg-zinc-100" : "hover:bg-zinc-50")}>
              <Link to={`/conductor/${c.id}`} className="min-w-0 flex-1 px-2.5 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600">
                <span className="block truncate text-sm text-zinc-900">{c.title || "New chat"}</span>
                <span className="block truncate text-xs text-zinc-500">{me.role === "super_admin" ? (c.school_name || "All schools") + ", " : ""}{when(c.updated_at)}</span>
              </Link>
              <button type="button" onClick={() => remove(c.id)} aria-label={`Delete chat ${c.title || ""}`} className="mr-1 hidden rounded p-1.5 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700 focus-visible:block group-hover:block"><Trash2 className="h-3.5 w-3.5" /></button>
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
                    <button key={s.title} type="button" onClick={() => { setText(s.prompt); inputRef.current && inputRef.current.focus(); }}
                      className="flex items-start gap-3 rounded-md border border-zinc-200 bg-white p-3.5 text-left hover:border-zinc-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600">
                      <s.icon className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                      <span><span className="block text-sm font-medium text-zinc-900">{s.title}</span><span className="mt-0.5 block text-xs leading-relaxed text-zinc-500">{s.prompt}</span></span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <ol className="space-y-4" aria-live="polite">
                {group(items).map((it, i) => <Item key={i} it={it} />)}
                {waiting && <li className="flex justify-end"><div className="max-w-[85%] whitespace-pre-wrap rounded-md bg-zinc-900 px-3.5 py-2.5 text-sm text-white">{waiting}</div></li>}
                {busy && <li className="flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" />Working…</li>}
                {pending && !busy && <li><Confirm pending={pending} onDecide={decide} /></li>}
              </ol>
            )}
            {error && <div className="mt-4"><Problems error={error} /></div>}
            <div ref={endRef} />
          </div>
        </div>

        {/* composer */}
        <div className="border-t border-zinc-200 bg-white">
          <form className="mx-auto flex w-full max-w-3xl items-end gap-2 px-5 py-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <Textarea ref={inputRef} aria-label="Message Conductor" rows={1} maxLength={4000} value={text} disabled={busy}
              onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder={pending ? "Or tell Conductor what to change instead…" : "Ask Conductor to build, fix or check something…"} className="max-h-40 min-h-[40px] flex-1 resize-none" />
            <Button type="submit" size="icon" disabled={busy || !text.trim()} aria-label="Send"><ArrowUp /></Button>
          </form>
        </div>
      </section>
    </div>
  );
}

// Steps in a row become one block, so a long look-around reads as a short list.
function group(items) {
  const out = [];
  for (const it of items) {
    if (it.type === "step" && !it.write) { const last = out[out.length - 1]; if (last && last.type === "steps") last.list.push(it); else out.push({ type: "steps", list: [it] }); }
    else out.push(it);
  }
  return out;
}

function Item({ it }) {
  if (it.type === "user") return <li className="flex justify-end"><div className="max-w-[85%] whitespace-pre-wrap rounded-md bg-zinc-900 px-3.5 py-2.5 text-sm text-white">{it.text}</div></li>;
  if (it.type === "assistant") return <li className="text-sm leading-relaxed text-zinc-800"><Text text={it.text} /></li>;
  if (it.type === "steps") {
    const names = [...new Set(it.list.map((s) => s.label))];
    return <li className="flex flex-wrap gap-1.5">{names.map((n) => <span key={n} className="inline-flex items-center gap-1.5 rounded border border-zinc-200 bg-white px-2 py-0.5 text-xs text-zinc-600"><Check className="h-3 w-3 text-zinc-400" />{n}</span>)}</li>;
  }
  // a change
  return (
    <li className={cn("flex items-start gap-2.5 rounded-md border px-3 py-2.5 text-sm", it.ok ? "border-emerald-200 bg-emerald-50 text-emerald-900" : it.cancelled ? "border-zinc-200 bg-white text-zinc-500" : "border-red-200 bg-red-50 text-red-900")}>
      {it.ok ? <Check className="mt-0.5 h-4 w-4 shrink-0" /> : it.cancelled ? <X className="mt-0.5 h-4 w-4 shrink-0" /> : <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />}
      <span className="min-w-0 flex-1">
        <span className={cn(it.cancelled && "line-through")}>{it.label}</span>
        {it.cancelled && <span className="ml-1.5">Cancelled</span>}
        {it.error && <span className="block text-xs">{it.error}</span>}
      </span>
      {it.link && <Link to={it.link} className="shrink-0 text-xs font-medium underline underline-offset-2">Open</Link>}
    </li>
  );
}

function Confirm({ pending, onDecide }) {
  const [open, setOpen] = useState({});
  return (
    <div className="rounded-md border border-zinc-300 bg-white">
      <div className="border-b border-zinc-200 px-4 py-3">
        <div className="text-sm font-semibold text-zinc-900">{pending.length === 1 ? "Confirm this change" : `Confirm ${pending.length} changes`}</div>
        <p className="mt-0.5 text-xs text-zinc-500">Nothing changes until you confirm. It's saved like a change you made in the app.</p>
      </div>
      <ul className="divide-y divide-zinc-200">
        {pending.map((a) => (
          <li key={a.id} className="px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-medium text-zinc-900"><MessageSquare className="h-4 w-4 text-zinc-400" />{a.summary}</div>
            {a.details.length > 0 && (
              <dl className="mt-2 space-y-1.5 text-sm">
                {a.details.map((d) => (
                  <div key={d.label} className="grid grid-cols-[120px_1fr] gap-3">
                    <dt className="text-zinc-500">{d.label}</dt>
                    <dd className="min-w-0 text-zinc-800">
                      {d.long ? (
                        <>
                          <pre className={cn("whitespace-pre-wrap break-words rounded border border-zinc-200 bg-zinc-50 px-2.5 py-2 font-sans text-xs leading-relaxed", !open[a.id + d.label] && "max-h-24 overflow-hidden")}>{d.value}</pre>
                          <button type="button" className="mt-1 text-xs font-medium text-zinc-600 underline underline-offset-2" onClick={() => setOpen({ ...open, [a.id + d.label]: !open[a.id + d.label] })}>{open[a.id + d.label] ? "Show less" : "Show all"}</button>
                        </>
                      ) : d.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        ))}
      </ul>
      <div className="flex justify-end gap-2 border-t border-zinc-200 px-4 py-3">
        <Button variant="outline" onClick={() => onDecide(false)}>Cancel</Button>
        <Button onClick={() => onDecide(true)}><Check />{pending.length === 1 ? "Confirm" : "Confirm all"}</Button>
      </div>
    </div>
  );
}

// Small, safe text formatting: paragraphs, lists, **bold** and `code`.
function Text({ text }) {
  const blocks = []; let list = null;
  for (const line of String(text || "").split("\n")) {
    const m = /^\s*(?:[-*]|\d+[.)])\s+(.*)$/.exec(line);
    if (m) { if (!list) { list = { ordered: /^\s*\d/.test(line), items: [] }; blocks.push(list); } list.items.push(m[1]); continue; }
    list = null;
    if (line.trim()) blocks.push({ p: line.replace(/^#+\s*/, "") , heading: /^#+\s/.test(line) });
  }
  return (
    <div className="space-y-2">
      {blocks.map((b, i) => b.items
        ? (b.ordered ? <ol key={i} className="list-decimal space-y-1 pl-5">{b.items.map((x, j) => <li key={j}><Inline s={x} /></li>)}</ol>
          : <ul key={i} className="list-disc space-y-1 pl-5">{b.items.map((x, j) => <li key={j}><Inline s={x} /></li>)}</ul>)
        : <p key={i} className={cn(b.heading && "font-semibold text-zinc-900")}><Inline s={b.p} /></p>)}
    </div>
  );
}
function Inline({ s }) {
  return String(s).split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={i} className="font-semibold text-zinc-900">{part.slice(2, -2)}</strong>
      : part.startsWith("`") && part.endsWith("`") ? <code key={i} className="rounded bg-zinc-100 px-1 py-0.5 text-[0.85em]">{part.slice(1, -1)}</code>
        : part);
}

function when(t) {
  if (!t) return "";
  const d = new Date(t); const now = new Date();
  return d.toDateString() === now.toDateString() ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : d.toLocaleDateString([], { month: "short", day: "numeric" });
}
