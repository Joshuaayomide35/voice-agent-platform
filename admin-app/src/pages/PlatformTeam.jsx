import { useEffect, useState } from "react";
import { MoreHorizontal, Plus } from "lucide-react";
import { get, post, patch, formatTime } from "@/lib/api";
import { useSession } from "@/lib/session";
import { PageHeader, Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { MemberStatus } from "./Settings";
import InviteLink from "@/components/InviteLink";

export default function PlatformTeam() {
  const { me } = useSession();
  const [members, setMembers] = useState(null);
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);
  const [invite, setInvite] = useState(null);
  const load = () => get("/admin/team").then((r) => setMembers(r.members)).catch(setError);
  useEffect(() => { load(); }, []);

  const act = async (fn) => { setError(null); try { await fn(); await load(); } catch (e) { setError(e); } };

  return (
    <div>
      <PageHeader title="Platform Team" description="People who manage every school on the platform.">
        <Button onClick={() => setAdding(true)}><Plus />Invite platform admin</Button>
      </PageHeader>
      <Problems error={error} />
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Status</TableHead><TableHead>Last sign-in</TableHead><TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {(members || []).map((m) => (
            <TableRow key={m.id}>
              <TableCell className="font-medium">{m.name || "–"}{m.id === me.user.id && <span className="ml-2 text-xs text-zinc-500">You</span>}</TableCell>
              <TableCell className="text-zinc-600">{m.email}</TableCell>
              <TableCell><MemberStatus status={m.status} /></TableCell>
              <TableCell className="num text-zinc-500">{m.last_login_at ? formatTime(m.last_login_at) : "Never"}</TableCell>
              <TableCell>
                {m.id !== me.user.id && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions for ${m.email}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => act(async () => { const r = await post(`/admin/team/${m.id}/reset-link`); setInvite({ invite: r.invite, email: m.email }); })}>
                        {m.status === "invited" ? "New invite link" : "Password reset link"}
                      </DropdownMenuItem>
                      <DropdownMenuItem destructive={m.status !== "disabled"} onSelect={() => act(() => patch(`/admin/team/${m.id}`, { status: m.status === "disabled" ? "active" : "disabled" }))}>
                        {m.status === "disabled" ? "Turn account on" : "Turn account off"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </TableCell>
            </TableRow>
          ))}
          {!members && <TableRow className="hover:bg-transparent"><TableCell colSpan={5} className="py-10 text-center text-zinc-500">Loading…</TableCell></TableRow>}
        </TableBody>
      </Table>
      <InviteDialog open={adding} onClose={() => setAdding(false)} onDone={(r) => { setAdding(false); load(); setInvite(r); }} path="/admin/team" title="Invite platform admin" description="They can manage every school, so only invite your own team." />
      <InviteLink invite={invite && invite.invite} email={invite && invite.email} onClose={() => setInvite(null)} />
    </div>
  );
}

export function InviteDialog({ open, onClose, onDone, path, title, description, withRole }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("school_staff");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => { if (open) { setEmail(""); setName(""); setRole("school_staff"); setError(null); } }, [open]);
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError(null);
    try { const r = await post(path, withRole ? { email, name, role } : { email, name }); onDone({ invite: r.invite, email }); }
    catch (err) { setError(err); } finally { setBusy(false); }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5"><Label htmlFor="i-email">Email</Label><Input id="i-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="i-name">Name</Label><Input id="i-name" value={name} onChange={(e) => setName(e.target.value)} /></div>
          {withRole && (
            <fieldset className="space-y-2">
              <legend className="mb-1.5 text-sm font-medium">Role</legend>
              {[["school_admin", "Admin", "Can change settings and invite people"], ["school_staff", "Staff", "Can see everything, can't change anything"]].map(([v, l, h]) => (
                <label key={v} className="flex cursor-pointer items-start gap-2.5 rounded-md border border-zinc-200 px-3 py-2 has-[:checked]:border-zinc-900">
                  <input type="radio" name="role" value={v} checked={role === v} onChange={() => setRole(v)} className="mt-0.5 accent-brand-600" />
                  <span><span className="block text-sm">{l}</span><span className="block text-xs text-zinc-500">{h}</span></span>
                </label>
              ))}
            </fieldset>
          )}
          <Problems error={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Inviting…" : "Send invite"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
