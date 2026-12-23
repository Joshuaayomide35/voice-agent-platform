import { useEffect, useState } from "react";
import { CheckCircle2, PlugZap, Unplug } from "lucide-react";
import { get, post, formatTime } from "@/lib/api";
import { PageHeader, Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Status } from "@/components/ui/status";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";

// Platform > Telephony: the platform's one Twilio account. Connect it here with the
// Account SID and Auth Token (checked with Twilio, saved encrypted, used straight away),
// or leave it to the server settings. The token is never shown again.
export default function Telephony() {
  const [d, setD] = useState(null);
  const [test, setTest] = useState(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState(null);
  const [form, setForm] = useState({ account_sid: "", auth_token: "" });
  const [changing, setChanging] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);
  const [done, setDone] = useState("");

  const load = () => get("/admin/telephony").then(setD).catch(setError);
  useEffect(() => { load(); }, []);
  async function run(name, fn) {
    setBusy(name); setError(null); setDone("");
    try { await fn(); } catch (e) { setError(e); } finally { setBusy(""); }
  }
  const testIt = () => run("test", async () => setTest(await post("/admin/telephony/test")));
  const connect = (e) => {
    e.preventDefault();
    run("connect", async () => {
      const r = await post("/admin/telephony/connect", { account_sid: form.account_sid.trim(), auth_token: form.auth_token.trim() });
      setForm({ account_sid: "", auth_token: "" }); setChanging(false); setTest(null);
      setDone(`Connected to ${r.account.friendly_name || "Twilio"} (${r.account.type || "account"}).`);
      await load();
    });
  };
  const disconnect = () => run("disconnect", async () => { await post("/admin/telephony/disconnect"); setTest(null); setDone("Disconnected."); await load(); });

  const showForm = d && (!d.connected_here || changing);
  const Row = ({ label, children }) => <div className="grid grid-cols-[180px_1fr] gap-4 px-4 py-3 text-sm"><div className="text-zinc-500">{label}</div><div className="min-w-0">{children}</div></div>;

  return (
    <div>
      <PageHeader title="Telephony" description="The platform's Twilio account, used to buy numbers and place calls for every school." />
      <Problems error={error} />
      <section className="max-w-3xl divide-y divide-zinc-200 rounded-md border border-zinc-200 bg-white">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-medium"><PlugZap className="h-4 w-4 text-brand-600" />Twilio</div>
          {d && (d.configured ? <Status tone="green">Connected</Status> : <Status tone="amber">Not connected</Status>)}
        </div>
        {d && d.configured && (
          <>
            <Row label="Account">{d.friendly_name ? <span>{d.friendly_name} <span className="num text-zinc-500">({d.account_sid})</span></span> : <span className="num">{d.account_sid}</span>}</Row>
            <Row label="Auth token"><span className="text-zinc-600">Set (hidden)</span></Row>
            <Row label="Connected">{d.connected_here ? <>Here{d.connected_at ? `, ${formatTime(d.connected_at)}` : ""}{d.connected_by ? ` by ${d.connected_by}` : ""}</> : d.source}</Row>
          </>
        )}
        <Row label="Voice webhook"><span className="num break-all">{d ? d.voice_url || "Set TELEPHONY_PUBLIC_URL" : "…"}</span></Row>
        <Row label="Status callback"><span className="num break-all">{d ? d.status_url || "—" : "…"}</span></Row>

        {showForm && (
          <form onSubmit={connect} className="space-y-4 px-4 py-4">
            <div>
              <div className="text-sm font-medium text-zinc-900">{d.configured ? "Connect a different Twilio account" : "Connect your Twilio account"}</div>
              <p className="mt-0.5 text-xs text-zinc-500">Find both in the Twilio console, on the Account dashboard under "Account Info". We check them with Twilio before saving.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="tw-sid">Account SID</Label>
                <Input id="tw-sid" className="num" autoComplete="off" spellCheck={false} required value={form.account_sid} onChange={(e) => setForm((f) => ({ ...f, account_sid: e.target.value }))} placeholder="AC…" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tw-token">Auth Token</Label>
                <Input id="tw-token" className="num" type="password" autoComplete="new-password" spellCheck={false} required value={form.auth_token} onChange={(e) => setForm((f) => ({ ...f, auth_token: e.target.value }))} />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" disabled={busy === "connect" || !form.account_sid.trim() || !form.auth_token.trim()}><PlugZap />{busy === "connect" ? "Connecting…" : "Connect"}</Button>
              {changing && <Button type="button" variant="outline" onClick={() => { setChanging(false); setForm({ account_sid: "", auth_token: "" }); }}>Cancel</Button>}
            </div>
          </form>
        )}

        {d && d.configured && !showForm && (
          <div className="flex flex-wrap items-center gap-2 px-4 py-3">
            <Button onClick={testIt} disabled={!!busy}><PlugZap />{busy === "test" ? "Testing…" : "Test connection"}</Button>
            <Button variant="outline" onClick={() => setChanging(true)} disabled={!!busy}>Change account</Button>
            {d.connected_here && <Button variant="outline" onClick={() => setConfirmOff(true)} disabled={!!busy}><Unplug />Disconnect</Button>}
          </div>
        )}
        {(done || test) && (
          <div className="px-4 py-3 text-sm">
            {done && <span className="inline-flex items-center gap-1.5 text-zinc-700"><CheckCircle2 className="h-4 w-4 text-success" />{done}</span>}
            {test && test.ok && <span className="inline-flex items-center gap-1.5 text-zinc-700"><CheckCircle2 className="h-4 w-4 text-success" />Connected to {test.account.friendly_name || "Twilio"}: {test.account.type} account, {test.account.status}.</span>}
            {test && !test.ok && <span className="text-danger">{test.problems && test.problems[0]}</span>}
          </div>
        )}
        {test && test.ok && test.account.type === "Trial" && <p className="px-4 py-3 text-xs text-zinc-500">Trial accounts can hold one number and only call verified numbers. Upgrade in the Twilio console before buying numbers for schools.</p>}
      </section>
      <p className="mt-3 max-w-3xl text-xs text-zinc-500">
        {d && d.connected_here
          ? d.server_settings ? "If you disconnect, the platform goes back to the Twilio account in the server settings." : "If you disconnect, schools can't buy numbers or take calls until another account is connected."
          : "An account connected here is used instead of the one in the server settings."}
      </p>

      <AlertDialog open={confirmOff} onOpenChange={setConfirmOff}>
        <AlertDialogContent>
          <AlertDialogTitle>Disconnect this Twilio account?</AlertDialogTitle>
          <AlertDialogDescription>
            {d && d.server_settings
              ? "The platform will use the Twilio account from the server settings instead. Numbers bought on this account stop answering through the platform until it's connected again."
              : "Phone calls and buying numbers stop for every school until a Twilio account is connected again. Your numbers stay in your Twilio account."}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction destructive onClick={disconnect}>Disconnect</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
