import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

export const ALL = "__all";
const iso = (d) => d.toISOString().slice(0, 10);
export function rangeDates(range, custom) {
  const to = new Date();
  if (range === "custom" && custom.from && custom.to) return { from: custom.from, to: custom.to };
  const from = new Date(); from.setDate(from.getDate() - (range === "30d" ? 29 : 6));
  return { from: iso(from), to: iso(to) };
}

// The one filter row above every report: date range, school (platform
// admins), agent and channel. Value: { range, from, to, school, agent, channel }
export default function ReportFilters({ value, onChange, options, isSuper, showChannel = true, children }) {
  const set = (k, v) => {
    const next = { ...value, [k]: v, ...(k === "school" ? { agent: ALL } : {}) };
    if (k === "range" && v === "custom" && !(value.from && value.to)) Object.assign(next, rangeDates(value.range, {}));
    onChange(next);
  };
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <Select value={value.range} onValueChange={(v) => set("range", v)}>
        <SelectTrigger className="w-40" aria-label="Date range"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="7d">Last 7 days</SelectItem>
          <SelectItem value="30d">Last 30 days</SelectItem>
          <SelectItem value="custom">Custom range</SelectItem>
        </SelectContent>
      </Select>
      {value.range === "custom" && (
        <span className="flex items-center gap-1.5">
          <Input type="date" aria-label="From" className="num w-[150px]" value={value.from || ""} max={value.to || undefined} onChange={(e) => set("from", e.target.value)} />
          <span className="text-sm text-zinc-500">to</span>
          <Input type="date" aria-label="To" className="num w-[150px]" value={value.to || ""} min={value.from || undefined} onChange={(e) => set("to", e.target.value)} />
        </span>
      )}
      {isSuper && (
        <Select value={value.school} onValueChange={(v) => set("school", v)}>
          <SelectTrigger className="w-52" aria-label="School"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All schools</SelectItem>
            {(options.schools || []).map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      <Select value={value.agent} onValueChange={(v) => set("agent", v)}>
        <SelectTrigger className="w-48" aria-label="Agent"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All agents</SelectItem>
          {(options.agents || []).map((a) => <SelectItem key={a.id} value={a.id}>{a.name}{isSuper && value.school === ALL ? ` (${a.school_name})` : ""}</SelectItem>)}
        </SelectContent>
      </Select>
      {showChannel && (
        <Select value={value.channel} onValueChange={(v) => set("channel", v)}>
          <SelectTrigger className="w-36" aria-label="Channel"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All channels</SelectItem>
            <SelectItem value="phone">Phone</SelectItem>
            <SelectItem value="web">Web chat</SelectItem>
          </SelectContent>
        </Select>
      )}
      {children && <div className="ml-auto flex items-center gap-2">{children}</div>}
    </div>
  );
}

export function reportQuery(f, extra = {}) {
  const { from, to } = rangeDates(f.range, f);
  const qs = new URLSearchParams({ from, to, ...extra });
  qs.set("school", f.school === ALL ? "all" : f.school);
  if (f.agent !== ALL) qs.set("agent", f.agent);
  if (f.channel !== ALL) qs.set("channel", f.channel);
  return qs;
}
