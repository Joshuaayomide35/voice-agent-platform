import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowDownRight, ArrowUpRight, Download, Minus, Pencil } from "lucide-react";
import { get, put, fetchApi } from "@/lib/api";
import { useSession } from "@/lib/session";
import { END_REASON_LABEL, STATUS_LABEL, MOOD_TONE, duration } from "@/lib/phone";
import { PageHeader, Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetBody, SheetFooter, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Status } from "@/components/ui/status";
import { BarChart, BarList } from "@/components/charts";
import ReportFilters, { ALL, rangeDates, reportQuery } from "@/components/ReportFilters";

const pct = (v) => (v == null ? "—" : (v * 100).toFixed(v < 0.1 && v > 0 ? 1 : 0) + "%");
const int = (v) => Math.round(Number(v) || 0).toLocaleString();
const mins = (v) => (Number(v) || 0).toLocaleString(undefined, { maximumFractionDigits: 1 });
const usd = (cents, d = 2) => "$" + ((Number(cents) || 0) / 100).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d });
const MOOD_LABEL = { happy: "Happy", neutral: "Neutral", frustrated: "Frustrated", unknown: "Not rated" };
const fmtDay = (s, bucket) => {
  const d = new Date(s + "T00:00:00");
  if (bucket === "month") return d.toLocaleDateString(undefined, { month: "short", year: "numeric" });
  return (bucket === "week" ? "Week of " : "") + d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};
const shortDay = (s, bucket) => { const d = new Date(s + "T00:00:00"); return bucket === "month" ? d.toLocaleDateString(undefined, { month: "short" }) : d.toLocaleDateString(undefined, { month: "numeric", day: "numeric" }); };

function useFilters(me) {
  const isSuper = me.role === "super_admin";
  return useState({ range: "7d", from: "", to: "", school: isSuper ? (me.schoolId || ALL) : me.schoolId, agent: ALL, channel: ALL });
}

export default function Analytics() {
  const { tab = "overview" } = useParams();
  const nav = useNavigate();
  const { me } = useSession();
  const isSuper = me.role === "super_admin";
  const [f, setF] = useFilters(me);
  const [options, setOptions] = useState({ schools: [], agents: [] });
  return (
    <div>
      <PageHeader title="Analytics" description={isSuper && f.school === ALL ? "Calls and web chats across all schools." : "Calls and web chats for this school. Test calls are not counted."} />
      <Tabs value={tab} onValueChange={(v) => nav(v === "overview" ? "/analytics" : `/analytics/${v}`)}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="usage">Usage & Cost</TabsTrigger>
        </TabsList>
        <TabsContent value="overview"><Overview f={f} setF={setF} isSuper={isSuper} options={options} setOptions={setOptions} /></TabsContent>
        <TabsContent value="usage"><Usage f={f} setF={setF} isSuper={isSuper} options={options} setOptions={setOptions} /></TabsContent>
      </Tabs>
    </div>
  );
}

// prevCalls: too few calls in the earlier period make the comparison meaningless.
function Delta({ now, prev, invert, days, rate, prevCalls }) {
  if (now == null || prev == null || !prevCalls) return <span className="text-xs text-zinc-500">No calls in the previous {days} days</span>;
  if (prevCalls < 10) return <span className="text-xs text-zinc-500">Too few calls in the previous {days} days to compare</span>;
  const diff = rate ? (now - prev) * 100 : prev ? ((now - prev) / prev) * 100 : now ? 100 : 0;
  const Icon = Math.abs(diff) < 0.5 ? Minus : diff > 0 ? ArrowUpRight : ArrowDownRight;
  const better = invert ? diff < 0 : diff > 0;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-zinc-500" title={better ? "Better than the previous period" : "Worse than or the same as the previous period"}>
      <Icon className="h-3.5 w-3.5 text-zinc-500" />
      <span className="num text-zinc-700">{(diff > 0 ? "+" : "") + diff.toFixed(rate ? 1 : 0) + (rate ? " pts" : "%")}</span>
      vs previous {days} days
    </span>
  );
}

function Kpi({ label, value, hint, delta }) {
  return (
    <div className="px-4 py-3">
      <div className="text-xs text-zinc-500">{label}</div>
      <div className="num mt-1 text-2xl font-semibold">{value}</div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">{delta}{hint && <span className="text-xs text-zinc-500">{hint}</span>}</div>
    </div>
  );
}

function Overview({ f, setF, isSuper, options, setOptions }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const [bucket, setBucket] = useState("day");
  const [metric, setMetric] = useState("calls");
  const qs = reportQuery(f, { bucket }).toString();
  useEffect(() => {
    setError(null);
    get(`/reports/analytics?${qs}`).then((r) => { setD(r); setOptions(r.options); }).catch(setError);
  }, [qs]); // eslint-disable-line
  const k = d && d.kpis, p = d && d.previous, days = d ? d.range.days : 7;
  const points = useMemo(() => (d ? d.series.map((s) => ({ label: fmtDay(s.bucket, d.bucket), short: shortDay(s.bucket, d.bucket), value: metric === "calls" ? s.calls : s.minutes,
    sub: metric === "calls" ? `${mins(s.minutes)} minutes` : `${int(s.calls)} calls` })) : []), [d, metric]);
  const allSchools = isSuper && f.school === ALL;
  return (
    <div>
      <ReportFilters value={f} onChange={setF} options={options} isSuper={isSuper} />
      <Problems error={error} />
      <div className="grid grid-cols-1 divide-y divide-zinc-200 rounded-md border border-zinc-200 sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
        <Kpi label="Total calls" value={k ? int(k.calls) : "–"} hint={k ? `${int(k.answered)} answered` : null} delta={k && <Delta now={k.calls} prev={p.calls} days={days} prevCalls={p.calls} />} />
        <Kpi label="Total minutes" value={k ? mins(k.minutes) : "–"} hint={k && k.calls ? `${duration((k.minutes * 60) / k.calls)} average` : null} delta={k && <Delta now={k.minutes} prev={p.minutes} days={days} prevCalls={p.calls} />} />
        <Kpi label="Success rate" value={k ? pct(k.success_rate) : "–"} hint={k ? `${int(k.bookings)} ${k.bookings === 1 ? "booking" : "bookings"}` : null} delta={k && <Delta now={k.success_rate} prev={p.success_rate} days={days} rate prevCalls={p.calls} />} />
        <Kpi label="Missed or transferred" value={k ? pct(k.missed_transferred_rate) : "–"} hint={k ? `${int(k.missed)} missed, ${int(k.transferred)} transferred` : null} delta={k && <Delta now={k.missed_transferred_rate} prev={p.missed_transferred_rate} days={days} rate invert prevCalls={p.calls} />} />
      </div>

      <section className="mt-6 rounded-md border border-zinc-200">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-4 py-2.5">
          <h2 className="text-sm font-medium">{metric === "calls" ? "Calls" : "Minutes"} over time</h2>
          <div className="flex items-center gap-2">
            <Seg value={metric} onChange={setMetric} items={[["calls", "Calls"], ["minutes", "Minutes"]]} label="Measure" />
            <Seg value={bucket} onChange={setBucket} items={[["day", "Day"], ["week", "Week"], ["month", "Month"]]} label="Group by" />
          </div>
        </div>
        <div className="px-2 py-3">
          {d ? <BarChart points={points} format={metric === "calls" ? int : mins} unit={metric === "calls" ? "calls" : "minutes"} label={`${metric} per ${bucket}`} /> : <div className="h-[220px]" />}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-md border border-zinc-200">
          <h2 className="border-b border-zinc-200 px-4 py-2.5 text-sm font-medium">End reasons</h2>
          <div className="px-4 py-3">
            {d && <BarList items={d.end_reasons.slice(0, 8).map((r) => ({ key: r.key, label: END_REASON_LABEL[r.key] || STATUS_LABEL[r.key] || r.key, value: r.count }))} format={int} />}
          </div>
        </section>
        <section className="rounded-md border border-zinc-200">
          <h2 className="border-b border-zinc-200 px-4 py-2.5 text-sm font-medium">Caller mood</h2>
          <div className="px-4 py-3">
            {d && <BarList items={d.moods.filter((m) => m.mood !== "unknown" || m.count).map((m) => ({ key: m.mood, dim: m.mood === "unknown",
              label: m.mood === "unknown" ? <span className="text-zinc-500">Not rated</span> : <Status tone={MOOD_TONE[m.mood]}>{MOOD_LABEL[m.mood]}</Status>, value: m.count }))} format={int} />}
          </div>
        </section>
      </div>

      <section className="mt-6">
        <h2 className="mb-2 text-sm font-medium">Agent performance</h2>
        <div className="overflow-x-auto">
          <Table className="min-w-[980px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Agent</TableHead>{allSchools && <TableHead>School</TableHead>}
                <TableHead className="text-right">Calls</TableHead><TableHead className="text-right">Minutes</TableHead><TableHead className="text-right">Avg length</TableHead>
                <TableHead className="text-right">Success</TableHead><TableHead className="text-right">Bookings</TableHead><TableHead className="text-right">Missed or transferred</TableHead>
                <TableHead className="text-right">Frustrated</TableHead><TableHead className="text-right">Follow-ups</TableHead><TableHead className="text-right">Cost</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {d && d.agents.map((a) => (
                <TableRow key={(a.agent_id || "none") + a.school_name}>
                  <TableCell className="font-medium">{a.agent_name}</TableCell>{allSchools && <TableCell className="text-zinc-600">{a.school_name}</TableCell>}
                  <TableCell className="num text-right">{int(a.calls)}</TableCell>
                  <TableCell className="num text-right">{mins(a.minutes)}</TableCell>
                  <TableCell className="num text-right">{duration(a.avg_sec)}</TableCell>
                  <TableCell className="num text-right">{pct(a.success_rate)}</TableCell>
                  <TableCell className="num text-right">{int(a.bookings)}</TableCell>
                  <TableCell className="num text-right">{pct(a.missed_transferred_rate)}</TableCell>
                  <TableCell className="num text-right">{int(a.frustrated)}</TableCell>
                  <TableCell className="num text-right">{int(a.attention)}</TableCell>
                  <TableCell className="num text-right">{usd(a.cost_cents)}</TableCell>
                </TableRow>
              ))}
              {d && !d.agents.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={allSchools ? 11 : 10} className="py-10 text-center text-zinc-500">No calls or chats in this range.</TableCell></TableRow>}
              {!d && !error && <TableRow className="hover:bg-transparent"><TableCell colSpan={11} className="py-10 text-center text-zinc-500">Loading…</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}

// Small segmented control (one choice).
function Seg({ value, onChange, items, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-md border border-zinc-200 p-0.5">
      {items.map(([k, l]) => (
        <button key={k} role="radio" aria-checked={value === k} onClick={() => onChange(k)}
          className={"h-7 rounded px-2.5 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-900 " + (value === k ? "bg-brand-600 text-white" : "text-zinc-600 hover:bg-zinc-50")}>{l}</button>
      ))}
    </div>
  );
}

const GROUP_LABEL = { day: "Date", agent: "Agent", school: "School", provider: "Channel / voice" };
const PROVIDER_LABEL = { "phone/grok": "Phone, Grok", "phone/openai": "Phone, OpenAI", "phone/none": "Phone, not answered", "web/grok": "Web chat, Grok", "web/openai": "Web chat, OpenAI", "web/none": "Web chat" };

function Usage({ f, setF, isSuper, options, setOptions }) {
  const [group, setGroup] = useState("day");
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const [ratesOpen, setRatesOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const qs = reportQuery(f, { group }).toString();
  const load = () => { setError(null); return get(`/reports/usage?${qs}`).then(setD).catch(setError); };
  useEffect(() => { load(); }, [qs]); // eslint-disable-line
  useEffect(() => { if (!options.agents.length && !options.schools.length) get(`/reports/analytics?${reportQuery(f)}`).then((r) => setOptions(r.options)).catch(() => {}); }, []); // eslint-disable-line
  const t = (d && d.totals) || {};
  const allSchools = isSuper && f.school === ALL;
  async function exportCsv() {
    setBusy(true);
    try {
      const r = await fetchApi(`/reports/usage?${qs}&format=csv`);
      if (!r.ok) throw new Error("The export did not work. Try again.");
      const blob = await r.blob();
      const a = document.createElement("a");
      const { from, to } = rangeDates(f.range, f);
      a.href = URL.createObjectURL(blob); a.download = `usage-${group}-${from}-to-${to}.csv`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (e) { setError(e); } finally { setBusy(false); }
  }
  const dayPoints = d ? d.by_day.map((r) => ({ label: fmtDay(r.key, "day"), short: shortDay(r.key, "day"), value: r.total_cents, sub: `AI ${usd(r.ai_cents)}, phone ${usd(r.carrier_cents)}` })) : [];
  const rates = d && d.rates;
  return (
    <div>
      <ReportFilters value={f} onChange={setF} options={options} isSuper={isSuper}>
        <Select value={group} onValueChange={setGroup}>
          <SelectTrigger className="w-44" aria-label="Group rows by"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="day">By day</SelectItem>
            <SelectItem value="agent">By agent</SelectItem>
            {isSuper && <SelectItem value="school">By school</SelectItem>}
            <SelectItem value="provider">By channel and voice</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" onClick={exportCsv} disabled={busy || !d}><Download />{busy ? "Exporting…" : "Export CSV"}</Button>
      </ReportFilters>
      <Problems error={error} />
      <div className="grid grid-cols-2 divide-x divide-y divide-zinc-200 rounded-md border border-zinc-200 lg:grid-cols-5 lg:divide-y-0">
        <Kpi label="AI minutes" value={d ? mins(t.ai_seconds / 60) : "–"} hint={d ? `Grok ${mins(t.grok_seconds / 60)}, OpenAI ${mins(t.openai_seconds / 60)}` : null} />
        <Kpi label="Phone minutes (Twilio)" value={d ? int(t.carrier_minutes) : "–"} hint="Billed per started minute" />
        <Kpi label="AI cost" value={d ? usd(t.ai_cents) : "–"} />
        <Kpi label="Phone cost" value={d ? usd(t.carrier_cents) : "–"} />
        <Kpi label="Total cost" value={d ? usd(t.total_cents) : "–"} hint={d && t.calls ? `${usd(t.total_cents / t.calls, 3)} per call` : null} />
      </div>

      <section className="mt-6 rounded-md border border-zinc-200">
        <h2 className="border-b border-zinc-200 px-4 py-2.5 text-sm font-medium">Cost per day</h2>
        <div className="px-2 py-3">{d ? <BarChart points={dayPoints} format={(v) => usd(v)} label="Cost per day" /> : <div className="h-[220px]" />}</div>
      </section>

      <div className="mt-6 mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium">Usage {group === "day" ? "by day" : group === "agent" ? "by agent" : group === "school" ? "by school" : "by channel and voice"}</h2>
        {rates && (
          <div className="flex items-center gap-3 text-xs text-zinc-500">
            <span>Rates ({rates.source === "school" ? "this school" : rates.source === "platform" ? "platform default" : "default"}), cents per minute:
              <span className="num ml-1.5 text-zinc-700">Grok {rates.grok}, OpenAI {rates.openai}, Twilio in {rates.carrier_in}, out {rates.carrier_out}</span></span>
            {isSuper && <Button variant="outline" size="sm" onClick={() => setRatesOpen(true)}><Pencil />Edit rates</Button>}
          </div>
        )}
      </div>
      <div className="overflow-x-auto">
        <Table className="min-w-[900px]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>{GROUP_LABEL[group]}</TableHead>
              <TableHead className="text-right">Calls</TableHead><TableHead className="text-right">AI minutes</TableHead><TableHead className="text-right">Grok</TableHead><TableHead className="text-right">OpenAI</TableHead>
              <TableHead className="text-right">Phone minutes</TableHead><TableHead className="text-right">AI cost</TableHead><TableHead className="text-right">Phone cost</TableHead><TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {d && d.rows.map((r) => (
              <TableRow key={r.key}>
                <TableCell className={group === "day" ? "num" : "font-medium"}>{group === "day" ? fmtDay(r.key, "day") : group === "provider" ? PROVIDER_LABEL[r.key] || r.key : r.key || "Deleted agent"}{group === "agent" && allSchools && r.school && <span className="ml-2 text-xs font-normal text-zinc-500">{r.school}</span>}</TableCell>
                <TableCell className="num text-right">{int(r.calls)}</TableCell>
                <TableCell className="num text-right">{mins(r.ai_seconds / 60)}</TableCell>
                <TableCell className="num text-right text-zinc-600">{mins(r.grok_seconds / 60)}</TableCell>
                <TableCell className="num text-right text-zinc-600">{mins(r.openai_seconds / 60)}</TableCell>
                <TableCell className="num text-right">{int(r.carrier_minutes)}</TableCell>
                <TableCell className="num text-right">{usd(r.ai_cents, 3)}</TableCell>
                <TableCell className="num text-right">{usd(r.carrier_cents, 3)}</TableCell>
                <TableCell className="num text-right font-medium">{usd(r.total_cents, 3)}</TableCell>
              </TableRow>
            ))}
            {d && d.rows.length > 0 && (
              <TableRow className="bg-zinc-50 hover:bg-zinc-50">
                <TableCell className="font-medium">Total</TableCell>
                <TableCell className="num text-right">{int(t.calls)}</TableCell><TableCell className="num text-right">{mins(t.ai_seconds / 60)}</TableCell>
                <TableCell className="num text-right text-zinc-600">{mins(t.grok_seconds / 60)}</TableCell><TableCell className="num text-right text-zinc-600">{mins(t.openai_seconds / 60)}</TableCell>
                <TableCell className="num text-right">{int(t.carrier_minutes)}</TableCell><TableCell className="num text-right">{usd(t.ai_cents, 3)}</TableCell>
                <TableCell className="num text-right">{usd(t.carrier_cents, 3)}</TableCell><TableCell className="num text-right font-medium">{usd(t.total_cents, 3)}</TableCell>
              </TableRow>
            )}
            {d && !d.rows.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={9} className="py-10 text-center text-zinc-500">No usage in this range.</TableCell></TableRow>}
            {!d && !error && <TableRow className="hover:bg-transparent"><TableCell colSpan={9} className="py-10 text-center text-zinc-500">Loading…</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <p className="mt-2 text-xs text-zinc-500">Costs are estimates from the rates above. Totals are rebuilt when a call ends, every hour, and when rates change.</p>
      {isSuper && <RatesSheet open={ratesOpen} onClose={() => setRatesOpen(false)} school={f.school === ALL ? null : f.school} schoolName={(options.schools.find((s) => s.id === f.school) || {}).name} onSaved={load} />}
    </div>
  );
}

const RATE_FIELDS = [["grok", "Grok voice", "AI minute"], ["openai", "OpenAI voice", "AI minute"], ["carrier_in", "Twilio inbound", "started minute"], ["carrier_out", "Twilio outbound", "started minute"]];

function RatesSheet({ open, onClose, school, schoolName, onSaved }) {
  const [scope, setScope] = useState("platform");
  const [data, setData] = useState(null);
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);
  useEffect(() => {
    if (!open) return;
    setError(null); setDone(null);
    get(`/reports/rates?school=${school || "all"}`).then((r) => {
      setData(r);
      const sc = school && r.school && r.school.source === "school" ? "school" : "platform";
      setScope(sc);
      const src = sc === "school" ? r.school : r.platform;
      setForm(Object.fromEntries(RATE_FIELDS.map(([k]) => [k, String(src[k])])));
    }).catch(setError);
  }, [open, school]);
  function pickScope(v) {
    setScope(v);
    if (!data) return;
    const src = v === "school" && data.school ? data.school : data.platform;
    setForm(Object.fromEntries(RATE_FIELDS.map(([k]) => [k, String(src[k])])));
  }
  async function save(e) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const r = await put(`/reports/rates?school=${school || "all"}`, { scope, ...Object.fromEntries(RATE_FIELDS.map(([k]) => [k, Number(form[k])])) });
      setDone(`Saved. ${r.recalculated} usage rows recalculated.`);
      onSaved && onSaved();
    } catch (err) { setError(err); } finally { setBusy(false); }
  }
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-[440px]">
        <form onSubmit={save} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>Usage rates</SheetTitle>
            <SheetDescription>US cents per minute. Saving recalculates the usage already recorded.</SheetDescription>
          </SheetHeader>
          <SheetBody className="space-y-5">
            <div className="space-y-1.5">
              <Label>Applies to</Label>
              <Select value={scope} onValueChange={pickScope}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="platform">Platform default (all schools)</SelectItem>
                  {school && <SelectItem value="school">Only {schoolName || "this school"}</SelectItem>}
                </SelectContent>
              </Select>
              {!school && <p className="text-xs text-zinc-500">Pick a school in the filter to set rates for one school.</p>}
            </div>
            {RATE_FIELDS.map(([k, label, unit]) => (
              <div key={k} className="space-y-1.5">
                <Label htmlFor={"rate-" + k}>{label}</Label>
                <div className="flex items-center gap-2">
                  <Input id={"rate-" + k} className="num w-32" type="number" step="0.001" min="0" max="1000" required value={form[k] || ""} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                  <span className="text-sm text-zinc-500">cents per {unit}</span>
                </div>
              </div>
            ))}
            {data && <p className="text-xs text-zinc-500">Defaults from the server settings: <span className="num">Grok {data.defaults.grok}, OpenAI {data.defaults.openai}, in {data.defaults.carrier_in}, out {data.defaults.carrier_out}</span></p>}
            <Problems error={error} />
            {done && <p className="text-sm text-zinc-600">{done}</p>}
          </SheetBody>
          <SheetFooter>
            <Button type="button" variant="outline" onClick={onClose}>Close</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save rates"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
