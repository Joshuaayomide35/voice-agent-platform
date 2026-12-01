import { useEffect, useState } from "react";
import { CheckCircle2, PlugZap } from "lucide-react";
import { get, post } from "@/lib/api";
import { PageHeader, Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Status } from "@/components/ui/status";

// Platform Settings > Telephony: the platform Twilio account (credentials come
// from Key Vault or the server settings; the token is never shown).
export default function Telephony() {
  const [d, setD] = useState(null);
  const [test, setTest] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => { get("/admin/telephony").then(setD).catch(setError); }, []);
  async function run() {
    setBusy(true); setError(null);
    try { setTest(await post("/admin/telephony/test")); } catch (e) { setError(e); } finally { setBusy(false); }
  }
  const Row = ({ label, children }) => <div className="grid grid-cols-[180px_1fr] gap-4 px-4 py-3 text-sm"><div className="text-zinc-500">{label}</div><div className="min-w-0">{children}</div></div>;
  return (
    <div>
      <PageHeader title="Telephony" description="The platform's Twilio account, used to buy numbers and place calls for every school." />
      <Problems error={error} />
      <section className="max-w-3xl divide-y divide-zinc-200 rounded-md border border-zinc-200">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-medium"><PlugZap className="h-4 w-4 text-brand-600" />Twilio</div>
          {d && (d.configured ? <Status tone="green">Connected</Status> : <Status tone="amber">Not set up</Status>)}
        </div>
        <Row label="Account SID"><span className="num">{d ? d.account_sid || "—" : "…"}</span></Row>
        <Row label="Auth token"><span className="text-zinc-600">{d && d.configured ? "Set (hidden)" : "Missing"}</span></Row>
        <Row label="Read from">{d ? d.source : "…"}</Row>
        <Row label="Voice webhook"><span className="num break-all">{d ? d.voice_url || "Set TELEPHONY_PUBLIC_URL" : "…"}</span></Row>
        <Row label="Status callback"><span className="num break-all">{d ? d.status_url || "—" : "…"}</span></Row>
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <Button onClick={run} disabled={busy || !d}><PlugZap />{busy ? "Testing…" : "Test Twilio connection"}</Button>
          {test && test.ok && <span className="inline-flex items-center gap-1.5 text-sm text-zinc-700"><CheckCircle2 className="h-4 w-4 text-success" />Connected to {test.account.friendly_name || "Twilio"}: {test.account.type} account, {test.account.status}.</span>}
          {test && !test.ok && <span className="text-sm text-danger">{test.problems && test.problems[0]}</span>}
        </div>
        {test && test.ok && test.account.type === "Trial" && <p className="px-4 py-3 text-xs text-zinc-500">Trial accounts can hold one number and only call verified numbers. Upgrade in the Twilio console before buying numbers for schools.</p>}
      </section>
      <p className="mt-3 max-w-3xl text-xs text-zinc-500">To change the account, set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in Azure Key Vault (production) or the Render environment (preview), then restart the service.</p>
    </div>
  );
}
