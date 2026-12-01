import { useEffect, useState } from "react";
import { get } from "@/lib/api";

// Agent details strip: estimated cost per minute, reply latency and tokens per
// turn, each with a breakdown on hover or keyboard focus. Numbers come from
// GET agents/:id/details (OpenAI prices in src/platform/openai-pricing.js).

const money = (v) => "$" + Number(v || 0).toFixed(3);
const k = (n) => (n >= 1000 ? (n / 1000).toFixed(1) + "k" : String(n));

function Tip({ label, value, children }) {
  return (
    <span className="group relative inline-flex items-center gap-1.5">
      <span className="text-zinc-500">{label}</span>
      <button type="button" className="num cursor-help border-b border-dotted border-zinc-400 text-zinc-800 outline-none focus-visible:border-zinc-900" aria-describedby={undefined}>{value}</button>
      <span role="tooltip" className="pointer-events-none absolute left-0 top-full z-30 mt-2 hidden w-72 rounded-md border border-zinc-200 bg-white p-3 text-xs text-zinc-600 shadow-md group-focus-within:block group-hover:block">
        {children}
      </span>
    </span>
  );
}
const Row = ({ k: key, v }) => <div className="flex justify-between gap-3 py-0.5"><span>{key}</span><span className="num text-zinc-900">{v}</span></div>;

export default function AgentDetails({ schoolId, agentId, version }) {
  const [d, setD] = useState(null);
  useEffect(() => { get(`/schools/${schoolId}/agents/${agentId}/details`).then(setD).catch(() => setD(null)); }, [schoolId, agentId, version]);
  if (!d) return null;
  const r = d.rates;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <Tip label="Cost" value={`${money(d.cost.low.total)}-${money(d.cost.high.total)}/min`}>
        <p className="mb-1.5 font-medium text-zinc-900">Per minute of call, estimated</p>
        <Row k={`OpenAI (${d.model})`} v={`${money(d.cost.low.ai)}-${money(d.cost.high.ai)}`} />
        <Row k="Telephony (Twilio)" v={d.cost.phone ? `$${(d.cost.carrier_cents_per_min / 100).toFixed(4)}` : "None (no number)"} />
        <div className="mt-2 border-t border-zinc-100 pt-2 text-zinc-500">
          Rates per 1M tokens: audio in ${r.audio_in}, cached ${r.cached_audio_in}, audio out ${r.audio_out}, text ${r.text_in}/${r.text_out}. Range: a quiet call to a busy one. Each call's exact credit is in Calls.
        </div>
      </Tip>
      <Tip label="Latency" value={`${d.latency.low}-${d.latency.high}ms`}>
        <p className="mb-1.5 font-medium text-zinc-900">Caller stops talking → agent starts</p>
        <Row k="Model" v={d.tier === "mini" ? "Mini, faster" : "Full model"} />
        <Row k="Phone leg" v={d.cost.phone ? "+150-300ms" : "+60-120ms (web)"} />
        <Row k="Knowledge lookups" v={d.tokens.guides ? "up to +450ms" : "none"} />
        {d.latency.observed && <Row k={`Measured, last ${d.latency.observed.calls} calls`} v={`${d.latency.observed.low}-${d.latency.observed.high}ms`} />}
      </Tip>
      <Tip label="Tokens" value={`${k(d.tokens.low)} - ${k(d.tokens.high)}`}>
        <p className="mb-1.5 font-medium text-zinc-900">Context sent with each reply</p>
        <Row k="Prompt" v={k(d.tokens.prompt)} />
        <Row k="Tools" v={k(d.tokens.tools)} />
        <Row k={`Knowledge (${d.tokens.guides} guides)`} v={d.tokens.knowledge ? "up to " + k(d.tokens.knowledge) : "0"} />
        <p className="mt-2 border-t border-zinc-100 pt-2 text-zinc-500">The prompt is mostly cached after the first reply, so it's billed at the cached rate.</p>
      </Tip>
    </div>
  );
}
