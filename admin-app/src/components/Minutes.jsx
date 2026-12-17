import { useEffect, useState } from "react";
import { get, post, patch, formatTime } from "@/lib/api";
import { Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Status } from "@/components/ui/status";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetBody } from "@/components/ui/sheet";

// Prepaid minutes (Milestone 2). The school sees its balance and history; the platform
// admin switches prepaid on, adds minutes and sets the warning level.

export const fmtMin = (n) => {
  const v = Math.round(Number(n || 0) * 100) / 100;
  return (Number.isInteger(v) ? v.toLocaleString() : v.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 }));
};

export function BalanceStatus({ m }) {
  if (!m || !m.enabled) return <Status tone="neutral">No limit</Status>;
  if (m.empty) return <Status tone="red">Used up</Status>;
  if (m.low) return <Status tone="amber">Running low</Status>;
  return <Status tone="green">Active</Status>;
}

const KIND = { top_up: "Added", correction: "Correction", call: "Call" };

export function MinutesHistory({ entries }) {
  if (!entries) return <p className="px-4 py-6 text-sm text-zinc-500">Loading…</p>;
  if (!entries.length) return <p className="px-4 py-6 text-sm text-zinc-500">No changes yet.</p>;
  return (
    <ul className="divide-y divide-zinc-200">
      {entries.map((e) => (
        <li key={e.id} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-2.5 text-sm">
          <div className="min-w-0">
            <div className="truncate text-zinc-900">{KIND[e.kind]}{e.note ? `: ${e.note}` : ""}</div>
            <div className="text-xs text-zinc-500">{formatTime(e.created_at)}{e.by_name ? `, by ${e.by_name}` : ""}</div>
          </div>
          <div className="text-right">
            <div className={"num " + (e.minutes > 0 ? "text-success" : "text-zinc-900")}>{e.minutes > 0 ? "+" : ""}{fmtMin(e.minutes)} min</div>
            <div className="num text-xs text-zinc-500">{fmtMin(e.balance_after)} left</div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Balance({ m, used }) {
  return (
    <div className="grid grid-cols-2 divide-x divide-zinc-200 rounded-md border border-zinc-200 bg-white">
      <div className="px-4 py-3">
        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">Balance <BalanceStatus m={m} /></div>
        <div className="num mt-1 text-2xl font-semibold text-zinc-900">{m && m.enabled ? fmtMin(m.balance) : "—"}<span className="ml-1 text-sm font-normal text-zinc-500">{m && m.enabled ? "min" : ""}</span></div>
      </div>
      <div className="px-4 py-3">
        <div className="text-xs text-zinc-500">Used this month</div>
        <div className="num mt-1 text-2xl font-semibold text-zinc-900">{fmtMin(used)}<span className="ml-1 text-sm font-normal text-zinc-500">min</span></div>
      </div>
    </div>
  );
}

// School Settings > Minutes (read only for the school).
export function SchoolMinutes({ schoolId }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => { get(`/schools/${schoolId}/minutes`).then(setD).catch(setError); }, [schoolId]);
  const m = d && d.minutes;
  return (
    <div className="max-w-3xl space-y-4">
      <Problems error={error} />
      <Balance m={m} used={d ? d.used_this_month : 0} />
      <p className="text-sm text-zinc-600">
        {!m ? " " : !m.enabled
          ? "Your school has no minute limit right now."
          : m.empty
            ? "Your minutes are used up, so new calls aren't answered. Contact your platform admin to add more."
            : `Phone calls, website chats and built-in assistant calls use minutes, counted by the second. We email your admins when ${fmtMin(m.low_alert)} minutes are left. Test calls from the agent editor are free.`}
      </p>
      <div className="rounded-md border border-zinc-200 bg-white">
        <div className="border-b border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-900">History</div>
        <MinutesHistory entries={d ? d.entries : null} />
      </div>
    </div>
  );
}

// Platform admin: Schools > Minutes.
export function MinutesSheet({ school, onClose, onChanged }) {
  const [d, setD] = useState(null);
  const [form, setForm] = useState({ enabled: false, low_alert: "30" });
  const [add, setAdd] = useState({ minutes: "", note: "" });
  const [busy, setBusy] = useState("");
  const [error, setError] = useState(null);
  const [flash, setFlash] = useState("");

  async function load(sid) {
    const r = await get(`/schools/${sid}/minutes`);
    setD(r);
    setForm({ enabled: r.minutes.enabled, low_alert: String(r.minutes.low_alert) });
  }
  useEffect(() => {
    setD(null); setError(null); setFlash(""); setAdd({ minutes: "", note: "" });
    if (school) load(school.id).catch(setError);
  }, [school]);

  async function run(name, fn, msg) {
    setBusy(name); setError(null); setFlash("");
    try { await fn(); await load(school.id); setFlash(msg); onChanged && onChanged(); return true; } catch (e) { setError(e); return false; } finally { setBusy(""); }
  }
  const m = d && d.minutes;
  const settingsDirty = m && (form.enabled !== m.enabled || String(form.low_alert) !== String(m.low_alert));
  const n = Number(add.minutes);

  return (
    <Sheet open={!!school} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Minutes for {school ? school.name : ""}</SheetTitle>
          <SheetDescription>Prepaid call minutes. Off means the school has no limit.</SheetDescription>
        </SheetHeader>
        <SheetBody className="space-y-5">
          <Balance m={m} used={d ? d.used_this_month : 0} />

          <section className="rounded-md border border-zinc-200 bg-white">
            <label htmlFor="mn-on" className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3">
              <span><span className="block text-sm text-zinc-900">Prepaid minutes</span><span className="block text-xs text-zinc-500">At zero, new calls stop. A call already running finishes.</span></span>
              <Switch id="mn-on" checked={form.enabled} onCheckedChange={(v) => setForm((f) => ({ ...f, enabled: v }))} disabled={!m} />
            </label>
            <div className="flex items-end justify-between gap-3 border-t border-zinc-200 px-4 py-3">
              <div className="space-y-1.5">
                <Label htmlFor="mn-low">Warn the school at</Label>
                <div className="flex items-center gap-2"><Input id="mn-low" className="num w-28" type="number" min={0} max={100000} value={form.low_alert} onChange={(e) => setForm((f) => ({ ...f, low_alert: e.target.value }))} /><span className="text-sm text-zinc-500">minutes left</span></div>
              </div>
              <Button variant="outline" disabled={!settingsDirty || !!busy} onClick={() => run("save", () => patch(`/admin/schools/${school.id}/minutes`, { enabled: form.enabled, low_alert: Number(form.low_alert) }), "Saved.")}>{busy === "save" ? "Saving…" : "Save"}</Button>
            </div>
          </section>

          <form className="rounded-md border border-zinc-200 bg-white px-4 py-3" onSubmit={(e) => { e.preventDefault(); run("add", () => post(`/admin/schools/${school.id}/minutes/top-up`, { minutes: n, note: add.note }), n > 0 ? `Added ${fmtMin(n)} minutes.` : `Took off ${fmtMin(-n)} minutes.`).then((ok) => ok && setAdd({ minutes: "", note: "" })); }}>
            <div className="mb-3 text-sm font-medium text-zinc-900">Add minutes</div>
            <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
              <div className="space-y-1.5">
                <Label htmlFor="mn-add">Minutes</Label>
                <Input id="mn-add" className="num" type="number" step="1" required value={add.minutes} onChange={(e) => setAdd((a) => ({ ...a, minutes: e.target.value }))} placeholder="500" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mn-note">Note <span className="font-normal text-zinc-500">(optional)</span></Label>
                <Input id="mn-note" maxLength={300} value={add.note} onChange={(e) => setAdd((a) => ({ ...a, note: e.target.value }))} placeholder="December pack, invoice 1042" />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-xs text-zinc-500">Use a minus number, like -20, to take minutes off.</p>
              <Button type="submit" disabled={!m || !add.minutes || !Number.isFinite(n) || n === 0 || !!busy}>{busy === "add" ? "Adding…" : n < 0 ? "Take off minutes" : "Add minutes"}</Button>
            </div>
          </form>
          {flash && <p className="text-sm text-zinc-700">{flash}</p>}
          <Problems error={error} />

          <section className="rounded-md border border-zinc-200 bg-white">
            <div className="border-b border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-900">History</div>
            <MinutesHistory entries={d ? d.entries : null} />
          </section>
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
