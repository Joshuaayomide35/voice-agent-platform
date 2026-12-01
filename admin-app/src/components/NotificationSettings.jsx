import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { get, put, post, formatTime } from "@/lib/api";
import { Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Status } from "@/components/ui/status";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";

const PROVIDER = { resend: "Resend", sendgrid: "SendGrid", smtp: "SMTP" };
const KIND = { callback: "Callback", needs_attention: "Needs attention", test: "Test" };
const STATUS = { sent: ["green", "Sent"], logged: ["neutral", "Logged only"], failed: ["red", "Failed"] };

// School Settings > Notifications: who gets an email when a caller asks for a
// call back or a call is flagged for a person.
export default function NotificationSettings({ schoolId, editable }) {
  const P = `/schools/${schoolId}/notifications`;
  const [d, setD] = useState(null);
  const [emails, setEmails] = useState("");
  const [onCallback, setOnCallback] = useState(true);
  const [onAttention, setOnAttention] = useState(true);
  const [busy, setBusy] = useState(null);
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    get(P).then((r) => { setD(r); setEmails(r.settings.emails.join("\n")); setOnCallback(r.settings.on_callback); setOnAttention(r.settings.on_needs_attention); }).catch(setError);
  }, [P]);
  const list = emails.split(/[\s,;]+/).map((e) => e.trim()).filter(Boolean);

  async function save(e) {
    e.preventDefault();
    setBusy("save"); setError(null); setSaved(null);
    try { await put(P, { emails: list, on_callback: onCallback, on_needs_attention: onAttention }); setSaved("Saved"); }
    catch (err) { setError(err); } finally { setBusy(null); }
  }
  async function test() {
    setBusy("test"); setError(null); setSaved(null);
    try {
      const r = await post(`${P}/test`);
      setD((x) => ({ ...x, log: r.log }));
      setSaved(r.result.status === "sent" ? "Test email sent." : r.result.status === "logged" ? "No email service is set up on the server, so the test was written to the log below." : "The test email failed: " + (r.result.error || "unknown error"));
    } catch (err) { setError(err); } finally { setBusy(null); }
  }

  return (
    <div className="space-y-8">
      <form onSubmit={save} className="max-w-lg space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="n-emails">Send alerts to</Label>
          <Textarea id="n-emails" rows={3} className="num" disabled={!editable} placeholder={"office@yourschool.com\nmanager@yourschool.com"} value={emails} onChange={(e) => { setEmails(e.target.value); setSaved(null); }} />
          <p className="text-xs text-zinc-500">One address per line, up to 20.</p>
        </div>
        <div className="space-y-3">
          <label className="flex items-center justify-between gap-4 rounded-md border border-zinc-200 px-3 py-2.5">
            <span><span className="block text-sm">A caller asks for a call back</span><span className="block text-xs text-zinc-500">Includes their number, message and best time to call.</span></span>
            <Switch checked={onCallback} disabled={!editable} onCheckedChange={(v) => { setOnCallback(v); setSaved(null); }} />
          </label>
          <label className="flex items-center justify-between gap-4 rounded-md border border-zinc-200 px-3 py-2.5">
            <span><span className="block text-sm">A call needs attention</span><span className="block text-xs text-zinc-500">Frustrated caller, failed transfer, or a message for the team.</span></span>
            <Switch checked={onAttention} disabled={!editable} onCheckedChange={(v) => { setOnAttention(v); setSaved(null); }} />
          </label>
        </div>
        {d && (
          <p className="text-sm text-zinc-600">
            Email service: {d.provider ? <span className="text-zinc-900">{PROVIDER[d.provider]}</span> : <>not set up. Alerts are kept in the log below until a platform admin adds Resend, SendGrid or SMTP on the server.</>}
          </p>
        )}
        {editable && (
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={!!busy}>{busy === "save" ? "Saving…" : "Save changes"}</Button>
            <Button type="button" variant="outline" disabled={!!busy || !list.length} onClick={test}><Send />{busy === "test" ? "Sending…" : "Send test email"}</Button>
            {saved && <span className="text-sm text-zinc-500">{saved}</span>}
          </div>
        )}
        <Problems error={error} />
      </form>

      <section>
        <h2 className="mb-2 text-sm font-medium">Recent alerts</h2>
        <div className="overflow-x-auto">
          <Table className="min-w-[760px]">
            <TableHeader><TableRow className="hover:bg-transparent"><TableHead>Time</TableHead><TableHead>Type</TableHead><TableHead>Subject</TableHead><TableHead>To</TableHead><TableHead>Result</TableHead></TableRow></TableHeader>
            <TableBody>
              {d && d.log.map((l) => (
                <TableRow key={l.id} title={l.body}>
                  <TableCell className="num whitespace-nowrap text-zinc-700">{formatTime(l.created_at)}</TableCell>
                  <TableCell className="whitespace-nowrap">{KIND[l.kind] || l.kind}</TableCell>
                  <TableCell className="max-w-[320px] truncate">{l.subject}</TableCell>
                  <TableCell className="num max-w-[220px] truncate text-zinc-600">{l.recipients.join(", ") || "—"}</TableCell>
                  <TableCell className="whitespace-nowrap"><Status tone={STATUS[l.status][0]}>{STATUS[l.status][1]}</Status>{l.error && <span className="ml-2 text-xs text-zinc-500">{l.error}</span>}</TableCell>
                </TableRow>
              ))}
              {d && !d.log.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={5} className="py-8 text-center text-zinc-500">No alerts yet.</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
