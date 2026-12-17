import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Mic, PhoneOff, Send, Sparkles } from "lucide-react";
import { get, post } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

// Home > "Set up your school": the onboarding checklist (worked out from the school's data)
// and the setup guide assistant (chat, or a short voice call). Admins only.
const hideKey = (sid) => "dss_setup_hidden_" + sid;

export default function SetupGuide({ schoolId }) {
  const [p, setP] = useState(null);
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(hideKey(schoolId)) === "1"; } catch (_) { return false; } });
  useEffect(() => { get(`/schools/${schoolId}/setup-guide`).then(setP).catch(() => setP(null)); }, [schoolId]);
  if (!p || hidden) return open ? <GuidePanel schoolId={schoolId} open onClose={() => setOpen(false)} /> : null;
  const next = p.steps.find((s) => !s.done && s.to);
  const hide = () => { try { localStorage.setItem(hideKey(schoolId), "1"); } catch (_) {} setHidden(true); };

  return (
    <section className="mb-6 rounded-md border border-zinc-200 bg-white" aria-labelledby="setup-title">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3">
        <div>
          <h2 id="setup-title" className="text-sm font-semibold text-zinc-900">{p.complete ? "Your school is set up" : "Set up your school"}</h2>
          <p className="num mt-0.5 text-xs text-zinc-500">{p.done} of {p.total} done</p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}><Sparkles />Ask the setup guide</Button>
          {p.complete && <Button size="sm" variant="ghost" onClick={hide}>Hide</Button>}
        </div>
      </div>
      <div className="h-1 bg-zinc-100" aria-hidden="true"><div className="h-1 bg-brand-600 transition-[width]" style={{ width: `${Math.round((p.done / Math.max(1, p.total)) * 100)}%` }} /></div>
      <ol className="grid divide-y divide-zinc-200 md:grid-cols-2 md:divide-y-0">
        {p.steps.map((s, i) => (
          <li key={s.key} className={cn("flex items-start gap-3 px-4 py-3 md:border-zinc-200", i % 2 === 0 && "md:border-r", i >= 2 && "md:border-t")}>
            <span className={cn("mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px]", s.done ? "border-success bg-success text-white" : "border-zinc-300 text-zinc-500")}>
              {s.done ? <Check className="h-3 w-3" strokeWidth={3} /> : <span className="num">{i + 1}</span>}
            </span>
            <span className="min-w-0 flex-1">
              <span className={cn("block text-sm", s.done ? "text-zinc-500 line-through decoration-zinc-300" : "text-zinc-900")}>{s.title}</span>
              {!s.done && <span className="block text-xs text-zinc-500">{s.help}</span>}
            </span>
            {!s.done && s.to && <Link to={s.to} className={cn("shrink-0 text-sm font-medium underline-offset-4 hover:underline", next && next.key === s.key ? "text-brand-700" : "text-zinc-600")}>{next && next.key === s.key ? "Start" : "Open"}</Link>}
          </li>
        ))}
      </ol>
      <GuidePanel schoolId={schoolId} open={open} onClose={() => setOpen(false)} />
    </section>
  );
}

function GuidePanel({ schoolId, open, onClose }) {
  const [msgs, setMsgs] = useState([]);   // { role: user|assistant, content }
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [call, setCall] = useState("idle"); // idle | connecting | live
  const v = useRef(null);
  const end = useRef(null);
  useEffect(() => { if (end.current) end.current.scrollIntoView({ block: "nearest" }); }, [msgs.length, busy]);
  useEffect(() => () => hangup(), []); // eslint-disable-line
  useEffect(() => { if (!open) hangup(); }, [open]); // eslint-disable-line

  async function ask(q) {
    const question = (q || text).trim();
    if (!question || busy) return;
    const next = [...msgs, { role: "user", content: question }];
    setMsgs(next); setText(""); setBusy(true); setErr("");
    try { const r = await post(`/schools/${schoolId}/setup-guide/chat`, { messages: next }); setMsgs((m) => [...m, { role: "assistant", content: r.reply }]); }
    catch (e) { setErr((e.problems && e.problems[0]) || e.message); }
    finally { setBusy(false); }
  }

  async function talk() {
    setErr(""); setCall("connecting");
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (_) { setCall("idle"); setErr("Allow microphone access to talk to the setup guide."); return; }
    try {
      const s = await post(`/schools/${schoolId}/setup-guide/voice`);
      const pc = new RTCPeerConnection();
      const audio = new Audio(); audio.autoplay = true;
      pc.ontrack = (ev) => { audio.srcObject = ev.streams[0]; };
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      const dc = pc.createDataChannel("oai-events");
      v.current = { pc, dc, stream, audio };
      dc.onopen = () => { setCall("live"); dc.send(JSON.stringify({ type: "response.create", response: { instructions: `Say this, naturally: "${s.greeting}"` } })); };
      dc.onmessage = (m) => {
        let e; try { e = JSON.parse(m.data); } catch (_) { return; }
        if (e.type === "conversation.item.input_audio_transcription.completed" && (e.transcript || "").trim()) setMsgs((x) => [...x, { role: "user", content: e.transcript.trim() }]);
        if (e.type === "response.output_audio_transcript.done" && e.transcript) setMsgs((x) => [...x, { role: "assistant", content: e.transcript }]);
      };
      dc.onclose = () => hangup();
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const res = await fetch(s.calls_url, { method: "POST", body: offer.sdp, headers: { Authorization: "Bearer " + s.client_secret, "Content-Type": "application/sdp" } });
      if (!res.ok) throw new Error("The voice call couldn't connect. Use the chat instead.");
      await pc.setRemoteDescription({ type: "answer", sdp: await res.text() });
    } catch (e) {
      stream.getTracks().forEach((t) => t.stop());
      hangup(); setErr((e.problems && e.problems[0]) || e.message);
    }
  }
  function hangup() {
    const c = v.current;
    v.current = null;
    if (c) { try { c.dc.close(); } catch (_) {} try { c.pc.close(); } catch (_) {} c.stream.getTracks().forEach((t) => t.stop()); c.audio.srcObject = null; }
    setCall("idle");
  }

  const SUGGEST = ["What should I do first?", "How do I add our prices?", "How do I test my agent?", "How do I put the chat on our website?"];
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="flex flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Setup guide</SheetTitle>
          <SheetDescription>Ask how to set up anything in DSS Voice. It knows what you've done so far.</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-zinc-50 px-5 py-4" role="log" aria-live="polite">
          {!msgs.length && (
            <div className="space-y-2">
              <p className="text-sm text-zinc-600">Try one of these, or ask your own question.</p>
              {SUGGEST.map((q) => <button key={q} type="button" onClick={() => ask(q)} className="block w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-left text-sm text-zinc-800 hover:bg-zinc-50">{q}</button>)}
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={cn("max-w-[88%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm leading-relaxed", m.role === "user" ? "ml-auto bg-brand-600 text-white" : "border border-zinc-200 bg-white text-zinc-900")}>{m.content}</div>
          ))}
          {busy && <p className="text-xs text-zinc-500">Thinking…</p>}
          {err && <p className="text-sm text-danger">{err}</p>}
          <div ref={end} />
        </div>
        <div className="border-t border-zinc-200 px-5 py-3">
          {call !== "idle" ? (
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-zinc-700">{call === "connecting" ? "Connecting…" : "On a call with the setup guide"}</span>
              <Button variant="destructive" size="sm" onClick={hangup}><PhoneOff />End call</Button>
            </div>
          ) : (
            <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); ask(); }}>
              <Textarea aria-label="Your question" rows={1} maxLength={1500} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(); } }} placeholder="How do I…" className="max-h-28 min-h-[38px] flex-1 resize-none" />
              <Button type="submit" size="icon" aria-label="Send" disabled={busy || !text.trim()}><Send /></Button>
              <Button type="button" variant="outline" size="icon" aria-label="Talk to the setup guide" title="Talk" onClick={talk}><Mic /></Button>
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
