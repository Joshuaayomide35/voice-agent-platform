import { useEffect, useRef, useState } from "react";
import { AlertCircle, Globe, Headphones, PhoneForwarded, PhoneIncoming, PhoneOutgoing } from "lucide-react";
import { get, post } from "@/lib/api";
import { useSession, canWrite } from "@/lib/session";
import { MOOD_TONE, isE164 } from "@/lib/phone";
import { PageHeader, Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetBody, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Status, Tag } from "@/components/ui/status";

const ALL = "__all";
const POLL_MS = 3000;
const MOOD_LABEL = { happy: "Happy", neutral: "Neutral", frustrated: "Frustrated" };
const clock = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s % 60).padStart(2, "0"); };

// One shared ticking clock so every timer on the page moves together.
function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

function Channel({ it }) {
  const Icon = it.channel === "web" ? Globe : it.direction === "inbound" ? PhoneIncoming : PhoneOutgoing;
  return <span className="inline-flex items-center gap-1.5 text-zinc-700"><Icon className="h-3.5 w-3.5 text-zinc-400" />{it.channel === "web" ? "Web chat" : "Phone"}{it.channel !== "web" && <span className="text-zinc-400">{it.direction === "inbound" ? "in" : "out"}</span>}</span>;
}

export default function LiveNow() {
  const { me } = useSession();
  const isSuper = me.role === "super_admin";
  const [school, setSchool] = useState(isSuper ? (me.schoolId || ALL) : me.schoolId);
  const [schools, setSchools] = useState([]);
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(null);
  const now = useNow();
  const qs = `school=${school === ALL ? "all" : school}`;
  useEffect(() => { if (isSuper) get("/admin/schools").then((r) => setSchools(r.schools)).catch(() => {}); }, [isSuper]);
  useEffect(() => {
    let stop = false, t;
    const tick = async () => {
      try { const r = await get(`/reports/live?${qs}`); if (!stop) { setItems(r.items); setError(null); } }
      catch (e) { if (!stop) setError(e); }
      if (!stop && document.visibilityState !== "hidden") t = setTimeout(tick, POLL_MS); else if (!stop) t = setTimeout(tick, POLL_MS * 3);
    };
    tick();
    return () => { stop = true; clearTimeout(t); };
  }, [qs]);
  const allSchools = isSuper && school === ALL;
  const attention = (items || []).filter((x) => x.attention).length;

  return (
    <div>
      <PageHeader title="Live Now" description={items ? `${items.length} active ${items.length === 1 ? "conversation" : "conversations"}${attention ? `, ${attention} may need someone` : ""}. Updates every few seconds.` : " "}>
        {isSuper && (
          <Select value={school} onValueChange={setSchool}>
            <SelectTrigger className="w-52" aria-label="School"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value={ALL}>All schools</SelectItem>{schools.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
          </Select>
        )}
      </PageHeader>
      <div className="mb-3"><Problems error={error} /></div>
      <div className="overflow-x-auto">
        <Table className="min-w-[880px]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {allSchools && <TableHead>School</TableHead>}
              <TableHead>Agent</TableHead><TableHead>Channel</TableHead><TableHead>Caller / student</TableHead><TableHead>Duration</TableHead><TableHead>Mood</TableHead><TableHead>Attention</TableHead><TableHead className="text-right">Turns</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(items || []).map((it) => (
              <TableRow key={it.key} className="cursor-pointer" onClick={() => setOpen(it)}>
                {allSchools && <TableCell className="text-zinc-600">{it.school_name}</TableCell>}
                <TableCell className="font-medium">{it.agent_name}</TableCell>
                <TableCell className="whitespace-nowrap"><Channel it={it} /></TableCell>
                <TableCell className="whitespace-nowrap"><div>{it.caller}</div>{it.number && it.number !== it.caller && <div className="num text-xs text-zinc-500">{it.number}</div>}{it.is_test && <Tag className="mt-0.5">Test</Tag>}</TableCell>
                <TableCell className="num whitespace-nowrap">{clock(now - Date.parse(it.started_at))}{it.state === "transferring" && <span className="ml-2 font-sans text-xs text-zinc-500">transferring</span>}</TableCell>
                <TableCell><Status tone={MOOD_TONE[it.mood]}>{MOOD_LABEL[it.mood]}</Status></TableCell>
                <TableCell className="whitespace-nowrap">{it.attention ? <Status tone="red">{it.attention_reason || "Needs attention"}</Status> : <span className="text-zinc-400">—</span>}</TableCell>
                <TableCell className="num text-right text-zinc-600">{it.turns}</TableCell>
              </TableRow>
            ))}
            {items && !items.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={allSchools ? 8 : 7} className="py-12 text-center text-zinc-500">No calls or web chats right now. They appear here as soon as they start.</TableCell></TableRow>}
            {!items && !error && <TableRow className="hover:bg-transparent"><TableCell colSpan={8} className="py-12 text-center text-zinc-500">Loading…</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <LiveSheet item={open} onClose={() => setOpen(null)} canAct={canWrite(me)} now={now} />
    </div>
  );
}

function LiveSheet({ item, onClose, canAct, now }) {
  const [d, setD] = useState(null);
  const [ended, setEnded] = useState(false);
  const [error, setError] = useState(null);
  const [note, setNote] = useState(null);
  const [takeover, setTakeover] = useState(false);
  const [number, setNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef(null);
  useEffect(() => {
    if (!item) return;
    setD(null); setEnded(false); setError(null); setNote(null); setTakeover(false);
    let stop = false, t;
    const tick = async () => {
      try { const r = await get(`/reports/live/${item.key}`); if (!stop) setD(r); }
      catch (e) { if (!stop) { if (e.status === 404) { setEnded(true); return; } setError(e); } }
      if (!stop) t = setTimeout(tick, 2000);
    };
    tick();
    return () => { stop = true; clearTimeout(t); };
  }, [item && item.key]); // eslint-disable-line
  const lines = d ? d.transcript : [];
  useEffect(() => { if (end.current) end.current.scrollIntoView({ block: "nearest" }); }, [lines.length]);
  const it = (d && d.item) || item;

  async function listen() {
    setError(null); setNote(null);
    try { await post(`/reports/live/${item.key}/listen`); } catch (e) { setNote(e.problems[0] || e.message); }
  }
  async function doTakeover(e) {
    e.preventDefault();
    setBusy(true); setError(null);
    try { await post(`/reports/live/${item.key}/takeover`, { number }); setNote("The agent is handing the call to " + number + ". Answer that phone."); setTakeover(false); }
    catch (err) { setError(err); } finally { setBusy(false); }
  }

  return (
    <Sheet open={!!item} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-[560px]">
        {it && <>
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">{it.caller}{ended ? <Status tone="neutral">Ended</Status> : <Status tone="green">Live</Status>}</SheetTitle>
            <SheetDescription asChild>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-500">
                <Channel it={it} />
                <span>{it.agent_name}</span>
                {it.school_name && <span>{it.school_name}</span>}
                <span className="num">{ended ? "—" : clock(now - Date.parse(it.started_at))}</span>
                <Status tone={MOOD_TONE[it.mood]}>{MOOD_LABEL[it.mood]}</Status>
              </div>
            </SheetDescription>
          </SheetHeader>
          <SheetBody className="space-y-4">
            {it.attention && !ended && (
              <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"><AlertCircle className="h-4 w-4" />{it.attention_reason || "This conversation may need someone."}</div>
            )}
            {canAct && !ended && (
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={listen}><Headphones />Listen</Button>
                {it.channel === "phone" && <Button variant="outline" size="sm" disabled={!it.can_takeover} onClick={() => setTakeover(!takeover)}><PhoneForwarded />Take over</Button>}
              </div>
            )}
            {takeover && (
              <form onSubmit={doTakeover} className="space-y-2 rounded-md border border-zinc-200 px-3 py-3">
                <Label htmlFor="to-number">Ring this phone and hand the call over</Label>
                <div className="flex gap-2">
                  <Input id="to-number" className="num" placeholder="+15551234567" value={number} onChange={(e) => setNumber(e.target.value)} />
                  <Button type="submit" disabled={busy || !isE164(number)}>{busy ? "Connecting…" : "Take over call"}</Button>
                </div>
                <p className="text-xs text-zinc-500">The agent tells the caller a colleague is joining, then the call rings this number.</p>
              </form>
            )}
            {note && <p className="text-sm text-zinc-600">{note}</p>}
            <Problems error={error} />
            {ended && <p className="text-sm text-zinc-500">This conversation has ended. Its full transcript and summary are in Calls.</p>}
            <section>
              <h3 className="mb-2 text-xs font-medium text-zinc-500">Live transcript</h3>
              {d && !lines.length && <p className="text-sm text-zinc-500">Nothing said yet.</p>}
              {!d && !ended && <p className="text-sm text-zinc-500">Loading…</p>}
              <ol className="space-y-3">
                {lines.map((m, i) => (
                  <li key={i} className="grid grid-cols-[88px_1fr] gap-3">
                    <div className="pt-0.5 text-xs">
                      <div className={m.role === "user" ? "font-medium text-zinc-900" : "font-medium text-zinc-500"}>{m.role === "user" ? (it.channel === "web" ? "User" : "Caller") : it.agent_name}</div>
                      <div className="num text-zinc-400">{new Date(m.at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" })}</div>
                    </div>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-800">{m.content}</p>
                  </li>
                ))}
              </ol>
              <div ref={end} />
            </section>
          </SheetBody>
        </>}
      </SheetContent>
    </Sheet>
  );
}
