import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUp, Check, X, Loader2, CircleAlert, MessageSquare } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Problems } from "@/layout/Shell";
import { cn } from "@/lib/utils";

// The Conductor conversation, shared by the Conductor page and the panel in the agent editor.
//   chatId     open this chat (null: a new one is made with the first message)
//   start      body for making the chat, e.g. { agent_id }
//   onStarted  (id) the first message made a chat
//   onChanged  a confirmed change was carried out
export function useConductor({ chatId = null, start = {}, onStarted, onReply, onChanged }) {
  const [chat, setChat] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(null);   // the message being answered, shown until the reply comes
  const [error, setError] = useState(null);
  const inputRef = useRef(null);
  const current = useRef(null);
  const show = (c) => { current.current = c ? c.id : null; setChat(c); };

  useEffect(() => {
    if (chatId && chatId === current.current) return;   // just made here: already on screen
    setError(null); show(null);
    if (chatId) api("GET", `/conductor/chats/${chatId}`).then((r) => show(r.chat)).catch(setError);
  }, [chatId]);

  // After a failed request the server may still have done part of it, so show what it has.
  const resync = async () => { if (current.current) try { const r = await api("GET", `/conductor/chats/${current.current}`); show(r.chat); } catch (_) {} };

  async function send(t) {
    const msg = (t ?? text).trim();
    if (!msg || busy) return;
    setBusy(true); setError(null); setWaiting(msg); setText("");
    try {
      let id = current.current; const isNew = !id;
      if (isNew) { const r = await api("POST", "/conductor/chats", start); id = r.chat.id; current.current = id; }
      const r = await api("POST", `/conductor/chats/${id}/messages`, { text: msg });
      show(r.chat);
      if (isNew && onStarted) onStarted(id);
      if (onReply) onReply();
    } catch (e) { setError(e); setText(msg); await resync(); }
    finally { setBusy(false); setWaiting(null); setTimeout(() => inputRef.current && inputRef.current.focus(), 0); }
  }
  async function decide(approve) {
    if (busy || !chat) return;
    setBusy(true); setError(null);
    try { const r = await api("POST", `/conductor/chats/${chat.id}/decide`, { approve }); show(r.chat); } catch (e) { setError(e); await resync(); }
    finally { setBusy(false); if (approve && onChanged) onChanged(); }
  }
  const reset = () => { show(null); setError(null); setText(""); };
  return { chat, text, setText, busy, waiting, error, inputRef, send, decide, reset, empty: !chat && !waiting };
}

export function ConductorThread({ c, blocked }) {
  const endRef = useRef(null);
  useEffect(() => { if (endRef.current) endRef.current.scrollIntoView({ block: "end" }); }, [c.chat, c.waiting, c.busy]);
  const pending = c.chat && c.chat.pending;
  return (
    <>
      <ol className="space-y-4" aria-live="polite">
        {group(c.chat ? c.chat.items : []).map((it, i) => <Item key={i} it={it} />)}
        {c.waiting && <li className="flex justify-end"><div className="max-w-[85%] whitespace-pre-wrap rounded-md bg-zinc-900 px-3.5 py-2.5 text-sm text-white">{c.waiting}</div></li>}
        {c.busy && <li className="flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" />Working…</li>}
        {pending && !c.busy && <li><Confirm pending={pending} onDecide={c.decide} blocked={blocked} /></li>}
      </ol>
      {c.error && <div className="mt-4"><Problems error={c.error} /></div>}
      <div ref={endRef} />
    </>
  );
}

export function ConductorComposer({ c, className, placeholder }) {
  return (
    <form className={cn("flex items-end gap-2 py-3", className)} onSubmit={(e) => { e.preventDefault(); c.send(); }}>
      <Textarea ref={c.inputRef} aria-label="Message Conductor" rows={1} maxLength={4000} value={c.text} disabled={c.busy}
        onChange={(e) => c.setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); c.send(); } }}
        placeholder={c.chat && c.chat.pending ? "Or say what to change…" : placeholder} className="max-h-40 min-h-[40px] flex-1 resize-none" />
      <Button type="submit" size="icon" className="h-10 w-10 shrink-0" disabled={c.busy || !c.text.trim()} aria-label="Send"><ArrowUp /></Button>
    </form>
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

function Confirm({ pending, onDecide, blocked }) {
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
                  <div key={d.label} className="grid grid-cols-[96px_1fr] gap-3">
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
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-zinc-200 px-4 py-3">
        {blocked && <span className="mr-auto text-xs text-zinc-500">{blocked}</span>}
        <Button variant="outline" size="sm" onClick={() => onDecide(false)}>Cancel</Button>
        <Button size="sm" onClick={() => onDecide(true)} disabled={!!blocked}><Check />{pending.length === 1 ? "Confirm" : "Confirm all"}</Button>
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
