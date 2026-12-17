import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe, Loader2, Pause, Play, Settings } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { LANGUAGES, cap } from "@/lib/agents";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";

// The agent editor's control bar: model, voice (with inline preview) and
// language, as three compact pills. Everything edits the same draft as the
// side panels, so a change here shows as an unsaved change and saves normally.

export const PROVIDERS = [
  { key: "openai", name: "OpenAI Realtime", short: "OpenAI", note: "OpenAI voices, speaking speed" },
  { key: "grok", name: "Grok Voice", short: "Grok", note: "xAI voices" },
];

// Neutral monogram marks (not the companies' logos).
export function ProviderMark({ provider, className }) {
  return (
    <svg viewBox="0 0 20 20" className={cn("h-4 w-4 shrink-0", className)} aria-hidden="true">
      <rect x="0.5" y="0.5" width="19" height="19" rx="5" className="fill-zinc-900" />
      {provider === "openai"
        ? <circle cx="10" cy="10" r="4.6" fill="none" stroke="white" strokeWidth="2" />
        : <path d="M6 6 L14 14 M14 6 L6 14" stroke="white" strokeWidth="2" strokeLinecap="round" />}
    </svg>
  );
}

// ---------- voice preview (shared with the side panel) ----------
let current = null; // one preview plays at a time across the page
export function useVoicePreview() {
  const [state, setState] = useState({ key: null, status: "idle", error: "" }); // status: idle | loading | playing
  const audio = useRef(null);
  useEffect(() => () => { if (audio.current) audio.current.pause(); }, []);
  async function toggle({ provider, voice, name }) {
    const key = provider + ":" + voice;
    if (state.status !== "idle" && state.key === key) { if (audio.current) audio.current.pause(); setState({ key: null, status: "idle", error: "" }); return; }
    if (current && current !== audio.current) current.pause();
    if (audio.current) audio.current.pause();
    setState({ key, status: "loading", error: "" });
    try {
      const r = await fetchApi("/voice-preview", { method: "POST", headers: { "Content-Type": "application/json", "X-Platform": "1" }, body: JSON.stringify({ provider, voice, name }) });
      if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error((d.problems && d.problems[0]) || "Could not play this voice."); }
      const url = URL.createObjectURL(await r.blob());
      const a = new Audio(url);
      audio.current = a; current = a;
      const done = () => { setState((s) => (s.key === key ? { key: null, status: "idle", error: "" } : s)); URL.revokeObjectURL(url); };
      a.onended = done; a.onpause = done;
      await a.play();
      setState({ key, status: "playing", error: "" });
    } catch (e) { setState({ key: null, status: "idle", error: e.message }); }
  }
  return { ...state, toggle };
}

// ---------- voice avatar: a clean initial, shade picked from the name ----------
// Soft, distinct tints so each voice is easy to tell apart (initial always shown).
const SHADES = [["bg-rose-100", "text-rose-800"], ["bg-amber-100", "text-amber-800"], ["bg-emerald-100", "text-emerald-800"], ["bg-sky-100", "text-sky-800"], ["bg-violet-100", "text-violet-800"], ["bg-orange-100", "text-orange-800"], ["bg-teal-100", "text-teal-800"], ["bg-indigo-100", "text-indigo-800"]];
export function VoiceAvatar({ voice, className }) {
  const s = String(voice || "?");
  let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [bg, fg] = SHADES[h % SHADES.length];
  return <span aria-hidden="true" className={cn("inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold uppercase", bg, fg, className)}>{s.slice(0, 1)}</span>;
}

// ---------- language flags (simple, circular) ----------
const H = (colors) => colors.map((c, i) => <rect key={i} x="0" y={(20 / colors.length) * i} width="20" height={20 / colors.length + 0.2} fill={c} />);
const V = (colors) => colors.map((c, i) => <rect key={i} y="0" x={(20 / colors.length) * i} height="20" width={20 / colors.length + 0.2} fill={c} />);
const star = (cx, cy, r, fill) => {
  const p = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.4 : r; return (cx + rr * Math.cos(a)).toFixed(2) + "," + (cy + rr * Math.sin(a)).toFixed(2); }).join(" ");
  return <polygon points={p} fill={fill} />;
};
const FLAGS = {
  US: <>{H(["#B22234", "#fff", "#B22234", "#fff", "#B22234", "#fff", "#B22234"])}<rect width="10" height="11" fill="#3C3B6E" /></>,
  GB: <><rect width="20" height="20" fill="#012169" /><path d="M0 0L20 20M20 0L0 20" stroke="#fff" strokeWidth="4" /><path d="M0 0L20 20M20 0L0 20" stroke="#C8102E" strokeWidth="1.4" /><path d="M10 0V20M0 10H20" stroke="#fff" strokeWidth="6" /><path d="M10 0V20M0 10H20" stroke="#C8102E" strokeWidth="3.4" /></>,
  ES: <><rect width="20" height="20" fill="#AA151B" /><rect y="5" width="20" height="10" fill="#F1BF00" /></>,
  FR: V(["#0055A4", "#fff", "#EF4135"]),
  DE: H(["#000", "#DD0000", "#FFCE00"]),
  PT: <><rect width="20" height="20" fill="#DA291C" /><rect width="8" height="20" fill="#046A38" /></>,
  IT: V(["#009246", "#fff", "#CE2B37"]),
  RU: H(["#fff", "#0039A6", "#D52B1E"]),
  UA: H(["#0057B7", "#FFD700"]),
  PL: H(["#fff", "#DC143C"]),
  IN: <>{H(["#FF9933", "#fff", "#138808"])}<circle cx="10" cy="10" r="2.4" fill="none" stroke="#000080" strokeWidth="0.8" /></>,
  CN: <><rect width="20" height="20" fill="#DE2910" />{star(6, 6, 3.2, "#FFDE00")}</>,
  VN: <><rect width="20" height="20" fill="#DA251D" />{star(10, 10.5, 5, "#FFCD00")}</>,
  KR: <><rect width="20" height="20" fill="#fff" /><path d="M5.5 10a4.5 4.5 0 0 1 9 0z" fill="#CD2E3A" /><path d="M5.5 10a4.5 4.5 0 0 0 9 0z" fill="#0047A0" /></>,
  PH: <><rect width="20" height="10" fill="#0038A8" /><rect y="10" width="20" height="10" fill="#CE1126" /><path d="M0 0L10 10L0 20z" fill="#fff" /></>,
};
const LANG_FLAG = { "en-US": "US", "en-GB": "GB", es: "ES", fr: "FR", de: "DE", pt: "PT", it: "IT", ru: "RU", uk: "UA", pl: "PL", hi: "IN", zh: "CN", vi: "VN", ko: "KR", tl: "PH" };
export function Flag({ lang, className }) {
  const f = FLAGS[LANG_FLAG[lang]];
  if (!f) return <span className={cn("inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white", className)}><Globe className="h-3.5 w-3.5 text-zinc-500" /></span>;
  const id = "flag-" + lang;
  return (
    <svg viewBox="0 0 20 20" className={cn("h-5 w-5 shrink-0", className)} aria-hidden="true">
      <defs><clipPath id={id}><circle cx="10" cy="10" r="10" /></clipPath></defs>
      <g clipPath={`url(#${id})`}>{f}</g>
      <circle cx="10" cy="10" r="9.6" fill="none" stroke="#E4E4E7" strokeWidth="0.8" />
    </svg>
  );
}
const splitLang = (label) => { const m = /^(.*?)\s*\((.+)\)$/.exec(label); return m ? [m[1], m[2]] : [label, ""]; };

// ---------- the bar ----------
const pill = "inline-flex h-8 items-stretch overflow-hidden rounded-md border border-zinc-200 bg-white text-sm text-zinc-900";
const part = "inline-flex items-center gap-2 px-2.5 hover:bg-zinc-50 focus-visible:outline-none focus-visible:bg-zinc-100 disabled:cursor-default disabled:hover:bg-white";
const Divider = () => <span className="w-px self-stretch bg-zinc-200" aria-hidden="true" />;

export default function AgentControlBar({ draft, set, voices, ro }) {
  const prov = PROVIDERS.find((p) => p.key === draft.provider) || PROVIDERS[0];
  const voiceKey = draft.provider === "openai" ? "openai_voice" : "voice";
  const voice = draft[voiceKey];
  const list = (draft.provider === "openai" ? voices.openai : voices.grok) || [];
  const options = list.includes(voice) ? list : [voice, ...list].filter(Boolean);
  const preview = useVoicePreview();
  const playing = preview.key === draft.provider + ":" + voice ? preview.status : "idle";
  const [langName, langRegion] = splitLang((LANGUAGES.find(([v]) => v === draft.language) || [draft.language, draft.language])[1]);

  function setProvider(v) {
    set("provider", v);
    if (draft.fallback_provider === v) set("fallback_provider", v === "grok" ? "openai" : "grok");   // same rule as the side panel
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* 1. model / provider + settings */}
      <div className={pill}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild disabled={ro}>
            <button type="button" className={part} aria-label={`Voice model: ${prov.name}. Change`}>
              <ProviderMark provider={prov.key} />
              <span className="font-medium">{prov.name}</span>
              {!ro && <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            {PROVIDERS.map((p) => (
              <DropdownMenuItem key={p.key} onSelect={() => setProvider(p.key)}>
                <ProviderMark provider={p.key} />
                <span className="flex-1"><span className="block">{p.name}</span><span className="block text-xs text-zinc-500">{voices.ready && voices.ready[p.key] === false ? "Key not set on the server yet" : p.note}</span></span>
                {p.key === draft.provider && <Check className="h-4 w-4 text-zinc-900" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Divider />
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className={cn(part, "px-2")} aria-label="Model settings: backup provider, speed, call length"><Settings className="h-4 w-4 text-zinc-500" /></button>
          </PopoverTrigger>
          <PopoverContent className="space-y-4">
            <div className="text-sm font-medium">Model settings</div>
            <div className="space-y-1.5">
              <Label className="text-xs font-normal text-zinc-600">If {prov.short} is down, use</Label>
              <Select value={draft.fallback_provider} disabled={ro} onValueChange={(v) => set("fallback_provider", v)}>
                <SelectTrigger className="h-8" aria-label="Backup provider"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PROVIDERS.filter((p) => p.key !== draft.provider).map((p) => <SelectItem key={p.key} value={p.key}>{p.name}</SelectItem>)}
                  <SelectItem value="none">No backup</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between"><Label htmlFor="pop-speed" className="text-xs font-normal text-zinc-600">Speaking speed</Label><span className="num text-zinc-700">{Number(draft.speed).toFixed(2)}×</span></div>
              <input id="pop-speed" type="range" min="0.75" max="1.5" step="0.05" disabled={ro} value={draft.speed} onChange={(e) => set("speed", Number(e.target.value))} className="w-full accent-brand-600" />
              {draft.provider !== "openai" && <p className="text-xs text-zinc-500">Grok voices speak at their normal pace.</p>}
              {voices.ready && voices.ready[draft.provider] === false && <p className="text-xs text-zinc-700">{prov.short} isn't set up on the server yet, so calls use the backup provider (if one is set) until the key is added.</p>}
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="pop-max" className="text-xs font-normal text-zinc-600">Max call length</Label>
              <span className="flex items-center gap-1.5"><Input id="pop-max" type="number" min={1} max={120} className="num h-8 w-20" disabled={ro} value={draft.max_minutes} onChange={(e) => set("max_minutes", Number(e.target.value))} /><span className="text-xs text-zinc-500">min</span></span>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* 2. voice with inline preview */}
      <div className={pill}>
        <button type="button" className={cn(part, "px-2")} onClick={() => preview.toggle({ provider: draft.provider, voice, name: draft.name })}
          aria-label={playing === "playing" ? `Stop the ${cap(voice)} preview` : `Play a preview of ${cap(voice)}`} title={preview.error || undefined} disabled={!voice}>
          {playing === "loading" ? <Loader2 className="h-4 w-4 animate-spin text-zinc-500" /> : playing === "playing" ? <Pause className="h-4 w-4 text-zinc-900" /> : <Play className="h-4 w-4 text-zinc-900" />}
        </button>
        <Divider />
        <DropdownMenu>
          <DropdownMenuTrigger asChild disabled={ro}>
            <button type="button" className={part} aria-label={`Voice: ${cap(voice)}. Change`}>
              <VoiceAvatar voice={voice} />
              <span className="font-medium">{cap(voice)}</span>
              {!ro && <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-80 w-56 overflow-y-auto">
            <div className="px-2 py-1.5 text-xs text-zinc-500">{prov.short} voices</div>
            {options.map((v) => (
              <DropdownMenuItem key={v} onSelect={() => set(voiceKey, v)}>
                <VoiceAvatar voice={v} />
                <span className="flex-1">{cap(v)}</span>
                {v === voice && <Check className="h-4 w-4 text-zinc-900" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* 3. language */}
      <div className={pill}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild disabled={ro}>
            <button type="button" className={part} aria-label={`Language: ${langName}${langRegion ? " (" + langRegion + ")" : ""}. Change`}>
              <Flag lang={draft.language} />
              <span className="font-medium">{langName}</span>
              {langRegion && <span className="text-zinc-500">({langRegion})</span>}
              {!ro && <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-80 w-60 overflow-y-auto">
            {LANGUAGES.map(([v, label], i) => {
              const [n, r] = splitLang(label);
              return (
                <div key={v}>
                  <DropdownMenuItem onSelect={() => set("language", v)}>
                    <Flag lang={v} />
                    <span className="flex-1">{n}{r && <span className="ml-1 text-zinc-500">({r})</span>}</span>
                    {v === draft.language && <Check className="h-4 w-4 text-zinc-900" />}
                  </DropdownMenuItem>
                  {i === 0 && <DropdownMenuSeparator />}
                </div>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {preview.error && <span className="text-xs text-danger">{preview.error}</span>}
    </div>
  );
}
