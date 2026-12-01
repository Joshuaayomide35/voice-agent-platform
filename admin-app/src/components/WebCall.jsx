import { useEffect, useRef, useState } from "react";
import { BookOpen, Mic, MicOff, Phone, PhoneOff, Search } from "lucide-react";
import { fetchApi, post } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Status, Tag } from "@/components/ui/status";

// Live OpenAI web call with the agent's saved prompt (or flow) and only its
// attached guides. The server mints a short-lived OpenAI client secret; the
// browser talks to OpenAI over WebRTC. Tool calls (knowledge search) go back
// to our server, which searches this agent's guides only.

const clock = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
const usd = (v) => (v == null ? "-" : "$" + Number(v).toFixed(Number(v) < 1 ? 4 : 2));
const kTok = (n) => (n >= 1000 ? (n / 1000).toFixed(1) + "k" : String(n || 0));

export default function WebCall({ schoolId, agent, dirty, draft }) {
  const P = `/schools/${schoolId}/agents/${agent.id}/web-call`;
  const [state, setState] = useState("idle");       // idle | connecting | live | ended
  const [error, setError] = useState("");
  const [lines, setLines] = useState([]);            // { key, role, content, done }
  const [queries, setQueries] = useState([]);        // { query, hits }
  const [kb, setKb] = useState(null);                // guides this call may read
  const [muted, setMuted] = useState(false);
  const [secs, setSecs] = useState(0);
  const [result, setResult] = useState(null);        // saved call: cost, tokens, latency
  const r = useRef({});                              // pc, dc, stream, audio, call, timer, ended, usage, latencies
  const linesRef = useRef([]);
  const end = useRef(null);
  linesRef.current = lines;

  // Leaving the page or the editor still saves the call (keepalive request).
  useEffect(() => {
    const away = () => hangup("closed", true);
    window.addEventListener("pagehide", away);
    return () => { window.removeEventListener("pagehide", away); hangup("closed", true); };
  }, []); // eslint-disable-line
  useEffect(() => { if (end.current) end.current.scrollIntoView({ block: "nearest" }); }, [lines.length, queries.length]);

  const upsert = (key, role, fn) => setLines((ls) => {
    const i = ls.findIndex((l) => l.key === key);
    if (i < 0) return [...ls, { key, role, ...fn({ content: "", done: false }) }];
    const next = ls.slice(); next[i] = { ...next[i], ...fn(next[i]) }; return next;
  });

  async function start() {
    setError(""); setLines([]); setQueries([]); setSecs(0); setResult(null); setState("connecting");
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (_) { setState("idle"); setError("Allow microphone access in your browser to start a web call."); return; }
    let call;
    try { call = await post(P, draft ? { draft } : {}); }
    catch (e) { stream.getTracks().forEach((t) => t.stop()); setState("idle"); setError((e.problems && e.problems[0]) || e.message); return; }
    setKb(call.knowledge || []);
    try {
      const pc = new RTCPeerConnection();
      const audio = new Audio(); audio.autoplay = true;
      pc.ontrack = (ev) => { audio.srcObject = ev.streams[0]; };
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      const dc = pc.createDataChannel("oai-events");
      r.current = { pc, dc, stream, audio, call, ended: false, t0: Date.now(), live: 0, usage: [], latencies: [], stoppedAt: 0 };
      dc.onopen = () => {
        setState("live");
        r.current.live = Date.now();
        r.current.timer = setInterval(() => setSecs(Math.round((Date.now() - r.current.t0) / 1000)), 1000);
        send({ type: "response.create", response: { instructions: call.greeting ? `Start the call now by saying this, naturally: "${call.greeting}"` : "Start the call now: greet the caller as your instructions say, then wait." } });
      };
      dc.onmessage = (m) => { try { onEvent(JSON.parse(m.data)); } catch (_) {} };
      pc.onconnectionstatechange = () => { if (["failed", "disconnected", "closed"].includes(pc.connectionState) && !r.current.ended) { setError("The connection to OpenAI dropped."); hangup("connection_lost"); } };
      dc.onclose = () => { if (!r.current.ended) hangup("connection_lost"); };
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const res = await fetch(call.calls_url, { method: "POST", body: offer.sdp, headers: { Authorization: "Bearer " + call.client_secret, "Content-Type": "application/sdp" } });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        let msg = ""; try { msg = JSON.parse(text).error.message; } catch (_) {}
        throw new Error(res.status === 429 ? "OpenAI has no credit or is busy (quota or rate limit). Check billing at platform.openai.com." : "OpenAI didn't accept the call" + (msg ? ": " + msg : ` (HTTP ${res.status}).`));
      }
      await pc.setRemoteDescription({ type: "answer", sdp: await res.text() });
    } catch (e) { setError(e.message || "The call couldn't start."); hangup("setup_failed"); }
  }

  function send(o) { const dc = r.current.dc; if (dc && dc.readyState === "open") dc.send(JSON.stringify(o)); }

  async function onEvent(e) {
    const c = r.current;
    switch (e.type) {
      // Reply latency: caller stops talking -> first agent audio.
      case "input_audio_buffer.speech_stopped": c.stoppedAt = performance.now(); break;
      case "input_audio_buffer.speech_started": c.stoppedAt = 0; break;
      case "output_audio_buffer.started": case "response.output_audio.delta": case "response.output_audio_transcript.delta":
        if (c.stoppedAt) { c.latencies.push(Math.round(performance.now() - c.stoppedAt)); c.stoppedAt = 0; }
        if (e.type === "response.output_audio_transcript.delta") upsert("a" + e.item_id, "agent", (l) => ({ content: (l.content || "") + (e.delta || "") }));
        break;
      // Exact token usage; the server prices it.
      case "response.done": if (e.response && e.response.usage) c.usage.push(e.response.usage); break;
      case "input_audio_buffer.committed": upsert("u" + e.item_id, "user", () => ({ content: "", done: false })); break;
      case "conversation.item.input_audio_transcription.delta": upsert("u" + e.item_id, "user", (l) => ({ content: (l.content || "") + (e.delta || "") })); break;
      case "conversation.item.input_audio_transcription.completed": upsert("u" + e.item_id, "user", () => ({ content: (e.transcript || "").trim() || "(inaudible)", done: true })); break;
      case "response.output_audio_transcript.done": upsert("a" + e.item_id, "agent", () => ({ content: e.transcript || "", done: true })); break;
      case "response.function_call_arguments.done": {
        let out = { output: { error: "Tool failed." } };
        try { out = await post(`${P}/${r.current.call.call_id}/tool`, { name: e.name, arguments: e.arguments }); }
        catch (err) { out = { output: { error: (err.problems && err.problems[0]) || err.message } }; }
        if (out.query !== undefined) setQueries((q) => [...q, { query: out.query, hits: out.hits || [] }]);
        send({ type: "conversation.item.create", item: { type: "function_call_output", call_id: e.call_id, output: JSON.stringify(out.output) } });
        if (out.end) { setTimeout(() => hangup("agent_ended"), 1500); return; }
        send({ type: "response.create" });
        break;
      }
      case "error": if (e.error && e.error.message) setError(e.error.message); break;
      default: break;
    }
  }

  function hangup(reason = "user_ended", leaving) {
    const c = r.current;
    if (!c.pc || c.ended) return;
    c.ended = true;
    clearInterval(c.timer);
    try { c.dc && c.dc.close(); } catch (_) {}
    try { c.pc.close(); } catch (_) {}
    c.stream && c.stream.getTracks().forEach((t) => t.stop());
    if (c.audio) c.audio.srcObject = null;
    // Always save the call in Calls (channel "web", Test), even if nobody spoke.
    const body = {
      reason,
      seconds: c.live ? Math.round((Date.now() - c.live) / 1000) : 0,
      transcript: linesRef.current.filter((l) => l.content).map((l) => ({ role: l.role, content: l.content })),
      usage: c.usage, latencies: c.latencies,
    };
    const url = `${P}/${c.call.call_id}/end`;
    if (leaving) {
      // keepalive survives the page closing; it allows ~64 KB, so trim the transcript if needed.
      let json = JSON.stringify(body);
      while (json.length > 60000 && body.transcript.length) { body.transcript = body.transcript.slice(Math.ceil(body.transcript.length / 4)); json = JSON.stringify(body); }
      fetchApi(url, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", "X-Platform": "1" }, body: json }).catch(() => {});
      return;
    }
    setState("ended");
    post(url, body).then((d) => setResult(d.call || null)).catch((e) => setError("The call ended but couldn't be saved: " + ((e.problems && e.problems[0]) || e.message)));
  }

  function mute() {
    const t = r.current.stream && r.current.stream.getAudioTracks()[0];
    if (!t) return;
    t.enabled = muted; setMuted(!muted);
  }

  const used = new Map();
  for (const q of queries) for (const h of q.hits) used.set(h.id, (used.get(h.id) || 0) + 1);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-3 border-b border-zinc-200 px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            {state === "live" ? <Status tone="green">Live</Status> : state === "connecting" ? <Status tone="blue">Connecting…</Status> : state === "ended" ? <Status tone="neutral">Ended</Status> : <span className="text-zinc-500">OpenAI Realtime, voice {agent.openai_voice}</span>}
            {(state === "live" || state === "ended") && <span className="num ml-3 text-zinc-700">{clock(secs)}</span>}
          </div>
          <div className="flex gap-2">
            {state === "live" && <Button variant="outline" size="sm" onClick={mute} aria-pressed={muted}>{muted ? <MicOff /> : <Mic />}{muted ? "Unmute" : "Mute"}</Button>}
            {state === "live" || state === "connecting"
              ? <Button size="sm" variant="outline" onClick={() => hangup()} disabled={state === "connecting"}><PhoneOff />End call</Button>
              : <Button size="sm" onClick={start}><Phone />{state === "ended" ? "Call again" : "Start web call"}</Button>}
          </div>
        </div>
        {dirty && <p className="rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs text-sky-800">Web calls use your unsaved changes. They aren't saved until you click Save.</p>}
        {state === "ended" && result && (
          <dl className="grid grid-cols-3 gap-3 rounded-md border border-zinc-200 px-3 py-2 text-xs">
            <div><dt className="text-zinc-500">OpenAI credit used</dt><dd className="num mt-0.5 text-sm text-zinc-900">{usd(result.openai_cost_usd)}</dd></div>
            <div><dt className="text-zinc-500">Tokens in / out</dt><dd className="num mt-0.5 text-sm text-zinc-900">{kTok(result.input_tokens)} / {kTok(result.output_tokens)}</dd></div>
            <div><dt className="text-zinc-500">Avg latency</dt><dd className="num mt-0.5 text-sm text-zinc-900">{result.avg_latency_ms ? result.avg_latency_ms + " ms" : "-"}</dd></div>
            <p className="col-span-3 text-zinc-500">Saved to Calls as a web test call.</p>
          </dl>
        )}
        {state === "ended" && !result && !error && <p className="text-xs text-zinc-500">Saving the call…</p>}
        {error && <p className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-800" role="alert">{error}</p>}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {!lines.length && state === "idle" && (
          <p className="text-sm text-zinc-500">A real voice call in your browser with {agent.name}: its saved {agent.mode === "flow" ? "conversational flow" : "prompt"}, voice and only the guides attached to it. Use headphones to avoid echo.</p>
        )}
        <ol className="space-y-3">
          {lines.map((l) => (
            <li key={l.key} className="grid grid-cols-[64px_1fr] gap-3">
              <span className={"pt-0.5 text-xs font-medium " + (l.role === "user" ? "text-zinc-900" : "text-zinc-500")}>{l.role === "user" ? "You" : "Agent"}</span>
              <p className={"whitespace-pre-wrap text-sm leading-relaxed " + (l.done ? "text-zinc-800" : "text-zinc-500")}>{l.content || "…"}</p>
            </li>
          ))}
        </ol>
        <div ref={end} />
      </div>

      <div className="max-h-[40%] overflow-y-auto border-t border-zinc-200 px-5 py-3">
        <h3 className="mb-2 flex items-center justify-between text-xs font-medium text-zinc-500"><span>Knowledge base</span>{kb && <span className="num">{kb.length} attached</span>}</h3>
        {!kb && <p className="text-xs text-zinc-500">The guides this agent can read appear here when the call starts.</p>}
        {kb && !kb.length && <p className="text-xs text-zinc-500">No guides attached. The agent can't look anything up.</p>}
        {kb && kb.length > 0 && (
          <ul className="space-y-1">
            {kb.map((d) => (
              <li key={d.id} className="flex items-center gap-2 text-sm">
                <BookOpen className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                <span className="min-w-0 flex-1 truncate">{d.title}</span>
                {used.get(d.id) ? <Tag tone="brand">Used {used.get(d.id)}×</Tag> : <span className="text-xs text-zinc-400">Not used</span>}
              </li>
            ))}
          </ul>
        )}
        {queries.length > 0 && (
          <ul className="mt-3 space-y-1 border-t border-zinc-100 pt-2">
            {queries.map((q, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-zinc-600">
                <Search className="mt-0.5 h-3 w-3 shrink-0 text-zinc-400" />
                <span className="min-w-0 flex-1">“{q.query}” <span className="text-zinc-400">→ {q.hits.length ? q.hits.map((h) => h.title).join(", ") : "nothing found"}</span></span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
