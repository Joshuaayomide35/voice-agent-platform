import { useEffect, useState } from "react";
import { PhoneOutgoing } from "lucide-react";
import { get, post } from "@/lib/api";
import { isE164 } from "@/lib/phone";
import { Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

// One outbound call from the admin: the agent calls a number from one of the school's lines.
export default function TestCallDialog({ open, onClose, P, defaults = {}, onPlaced }) {
  const [agents, setAgents] = useState([]);
  const [numbers, setNumbers] = useState([]);
  const [agentId, setAgentId] = useState("");
  const [numberId, setNumberId] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [placed, setPlaced] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null); setPlaced(null); setTo("");
    Promise.all([get(`${P}/agents`), get(`${P}/phone-numbers`)]).then(([a, n]) => {
      const phoneAgents = a.agents.filter((x) => !["in_app_assistant", "student_assistant"].includes(x.type) && x.status === "active");
      const lines = n.numbers.filter((x) => x.status === "active");
      setAgents(phoneAgents); setNumbers(lines);
      setAgentId(defaults.agentId || (phoneAgents[0] && phoneAgents[0].id) || "");
      setNumberId(defaults.numberId || (lines[0] && lines[0].id) || "");
    }).catch(setError);
  }, [open]); // eslint-disable-line

  async function call(e) {
    e.preventDefault();
    setBusy(true); setError(null);
    try { const r = await post(`${P}/calls/outbound`, { agent_id: agentId, phone_number_id: numberId, to }); setPlaced(r.call); onPlaced && onPlaced(r.call); }
    catch (err) { setError(err); } finally { setBusy(false); }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogTitle>Test call</DialogTitle>
        <DialogDescription>The agent calls this number now, from one of your lines. The call shows up in Calls.</DialogDescription>
        {placed ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-3 text-sm">
              <PhoneOutgoing className="mt-0.5 h-4 w-4 text-zinc-500" />
              <div>Calling <span className="num">{placed.to_number}</span> from <span className="num">{placed.from_number}</span>. Pick up to talk with {placed.agent_name}.</div>
            </div>
            <div className="flex justify-end"><Button onClick={onClose}>Done</Button></div>
          </div>
        ) : (
          <form onSubmit={call} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Agent</Label>
              <Select value={agentId} onValueChange={setAgentId}>
                <SelectTrigger aria-label="Agent"><SelectValue placeholder="Pick an agent" /></SelectTrigger>
                <SelectContent>{agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Call from</Label>
              <Select value={numberId} onValueChange={setNumberId}>
                <SelectTrigger aria-label="Call from"><SelectValue placeholder={numbers.length ? "Pick a number" : "Add a phone number first"} /></SelectTrigger>
                <SelectContent>{numbers.map((n) => <SelectItem key={n.id} value={n.id}><span className="num">{n.e164}</span>{n.label ? <span className="text-zinc-500"> · {n.label}</span> : null}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tc-to">Number to call</Label>
              <Input id="tc-to" className="num" placeholder="+15551234567" value={to} onChange={(e) => setTo(e.target.value)} />
              <p className="text-xs text-zinc-500">International format, starting with + and the country code.</p>
            </div>
            <Problems error={error} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={busy || !agentId || !numberId || !isE164(to)}><PhoneOutgoing />{busy ? "Calling…" : "Call now"}</Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
