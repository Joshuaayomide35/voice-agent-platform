import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { MoreHorizontal, Plus } from "lucide-react";
import { get, patch, post, del, formatTime } from "@/lib/api";
import { useSession, canWrite, ROLE_LABEL } from "@/lib/session";
import { DAYS } from "@/lib/options";
import { PageHeader, Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { SchoolMinutes } from "@/components/Minutes";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { Status, Tag } from "@/components/ui/status";
import TimeZoneSelect from "@/components/TimeZoneSelect";
import InviteLink from "@/components/InviteLink";
import AuditTable from "@/components/AuditTable";
import { InviteDialog } from "./PlatformTeam";
import NotificationSettings from "@/components/NotificationSettings";

export function MemberStatus({ status }) {
  if (status === "active") return <Status tone="green">Active</Status>;
  if (status === "invited") return <Status tone="neutral">Invited</Status>;
  return <Status tone="red">Turned off</Status>;
}

export default function Settings() {
  const { tab = "general" } = useParams();
  const nav = useNavigate();
  const { me, reload } = useSession();
  const editable = canWrite(me);
  return (
    <div>
      <PageHeader title="Settings" description={editable ? "School details, opening hours and who can sign in." : "You can view these settings. Ask a school admin to change them."} />
      <Tabs value={tab} onValueChange={(v) => nav(v === "general" ? "/settings" : `/settings/${v}`)}>
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="hours">Working hours</TabsTrigger>
          <TabsTrigger value="team">Team members</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="minutes">Minutes</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>
        <TabsContent value="general"><General school={me.school} editable={editable} onSaved={reload} /></TabsContent>
        <TabsContent value="hours"><Hours school={me.school} editable={editable} onSaved={reload} /></TabsContent>
        <TabsContent value="team"><Team schoolId={me.schoolId} me={me} editable={editable} /></TabsContent>
        <TabsContent value="notifications"><NotificationSettings schoolId={me.schoolId} editable={editable} /></TabsContent>
        <TabsContent value="minutes"><SchoolMinutes schoolId={me.schoolId} /></TabsContent>
        <TabsContent value="activity"><Activity schoolId={me.schoolId} /></TabsContent>
      </Tabs>
    </div>
  );
}

function SaveBar({ busy, saved, error, editable, label = "Save changes" }) {
  if (!editable) return null;
  return (
    <div className="flex items-center gap-3 pt-2">
      <Button type="submit" disabled={busy}>{busy ? "Saving…" : label}</Button>
      {saved && <span className="text-sm text-zinc-500">Saved</span>}
      <div className="flex-1"><Problems error={error} /></div>
    </div>
  );
}

function General({ school, editable, onSaved }) {
  const [name, setName] = useState(school.name);
  const [tz, setTz] = useState(school.timezone);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);
  async function save(e) {
    e.preventDefault();
    setBusy(true); setError(null); setSaved(false);
    try { await patch(`/schools/${school.id}`, { name, timezone: tz }); await onSaved(); setSaved(true); } catch (err) { setError(err); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={save} className="max-w-lg space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="g-name">School name</Label>
        <Input id="g-name" required maxLength={120} disabled={!editable} value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} />
        <p className="text-xs text-zinc-500">Agents use this name when they greet callers.</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="g-tz">Time zone</Label>
        <TimeZoneSelect id="g-tz" value={tz} disabled={!editable} onChange={(v) => { setTz(v); setSaved(false); }} />
        <p className="text-xs text-zinc-500">Used for working hours, call times and reports.</p>
      </div>
      <div className="space-y-1.5">
        <Label>CRM school ID</Label>
        <div className="num flex h-9 items-center rounded-md border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-600">{school.crm_school_id || "Not linked"}</div>
        <p className="text-xs text-zinc-500">Set by platform support.</p>
      </div>
      <SaveBar busy={busy} saved={saved} error={error} editable={editable} />
    </form>
  );
}

function Hours({ school, editable, onSaved }) {
  const init = () => Object.fromEntries(DAYS.map(([d]) => [d, school.working_hours && school.working_hours[d] ? { ...school.working_hours[d] } : null]));
  const [hours, setHours] = useState(init);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);
  const set = (d, v) => { setHours((h) => ({ ...h, [d]: v })); setSaved(false); };
  async function save(e) {
    e.preventDefault();
    setBusy(true); setError(null); setSaved(false);
    try { await patch(`/schools/${school.id}`, { working_hours: hours }); await onSaved(); setSaved(true); } catch (err) { setError(err); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={save} className="max-w-xl space-y-4">
      <p className="text-sm text-zinc-500">When your office is open. Outside these hours, agents take a message and book a callback. Times are in {school.timezone.replace(/_/g, " ")}.</p>
      <div className="divide-y divide-zinc-200 rounded-md border border-zinc-200">
        {DAYS.map(([d, label]) => {
          const v = hours[d];
          return (
            <div key={d} className="flex flex-wrap items-center gap-3 px-3 py-2">
              <Switch checked={!!v} disabled={!editable} onCheckedChange={(on) => set(d, on ? { open: "09:00", close: "17:00" } : null)} aria-label={`Open on ${label}`} />
              <span className="w-24 text-sm">{label}</span>
              {v ? (
                <span className="flex items-center gap-2">
                  <Input type="time" className="num h-8 w-28" disabled={!editable} value={v.open} onChange={(e) => set(d, { ...v, open: e.target.value })} aria-label={`${label} opens`} />
                  <span className="text-zinc-400">to</span>
                  <Input type="time" className="num h-8 w-28" disabled={!editable} value={v.close} onChange={(e) => set(d, { ...v, close: e.target.value })} aria-label={`${label} closes`} />
                </span>
              ) : <span className="text-sm text-zinc-500">Closed</span>}
            </div>
          );
        })}
      </div>
      <SaveBar busy={busy} saved={saved} error={error} editable={editable} label="Save hours" />
    </form>
  );
}

function Team({ schoolId, me, editable }) {
  const [members, setMembers] = useState(null);
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);
  const [invite, setInvite] = useState(null);
  const [removing, setRemoving] = useState(null);
  const load = () => get(`/schools/${schoolId}/members`).then((r) => setMembers(r.members)).catch(setError);
  useEffect(() => { load(); }, [schoolId]); // eslint-disable-line
  const act = async (fn) => { setError(null); try { await fn(); await load(); } catch (e) { setError(e); } };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-zinc-500">{members ? `${members.length} ${members.length === 1 ? "person" : "people"}` : " "}</p>
        {editable && <Button size="sm" onClick={() => setAdding(true)}><Plus />Invite person</Button>}
      </div>
      <div className="mb-3"><Problems error={error} /></div>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead>Sign-in</TableHead><TableHead>Last sign-in</TableHead>{editable && <TableHead className="w-10" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {(members || []).map((m) => (
            <TableRow key={m.id}>
              <TableCell className="font-medium">{m.name || "–"}{m.id === me.user.id && <span className="ml-2 text-xs font-normal text-zinc-500">You</span>}</TableCell>
              <TableCell className="text-zinc-600">{m.email.endsWith(".sso.invalid") ? <span className="text-zinc-400">From CRM</span> : m.email}</TableCell>
              <TableCell>{m.role === "school_admin" ? "Admin" : "Staff"}</TableCell>
              <TableCell><MemberStatus status={m.status} /></TableCell>
              <TableCell>{m.sso ? <Tag>CRM</Tag> : <Tag>Password</Tag>}</TableCell>
              <TableCell className="num text-zinc-500">{m.last_login_at ? formatTime(m.last_login_at) : "Never"}</TableCell>
              {editable && (
                <TableCell>
                  {m.id !== me.user.id && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions for ${m.email}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => act(() => patch(`/schools/${schoolId}/members/${m.id}`, { role: m.role === "school_admin" ? "school_staff" : "school_admin" }))}>
                          {m.role === "school_admin" ? "Make staff (view only)" : "Make admin"}
                        </DropdownMenuItem>
                        {!m.sso && m.status !== "disabled" && (
                          <DropdownMenuItem onSelect={() => act(async () => { const r = await post(`/schools/${schoolId}/members/${m.id}/reset-link`); setInvite({ invite: r.invite, email: m.email }); })}>
                            {m.status === "invited" ? "Send invite again" : "Send password reset"}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onSelect={() => act(() => patch(`/schools/${schoolId}/members/${m.id}`, { status: m.status === "disabled" ? "active" : "disabled" }))}>
                          {m.status === "disabled" ? "Turn account on" : "Turn account off"}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem destructive onSelect={() => setRemoving(m)}>Remove from school</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </TableCell>
              )}
            </TableRow>
          ))}
          {!members && <TableRow className="hover:bg-transparent"><TableCell colSpan={7} className="py-10 text-center text-zinc-500">Loading…</TableCell></TableRow>}
        </TableBody>
      </Table>

      <InviteDialog open={adding} withRole onClose={() => setAdding(false)} onDone={(r) => { setAdding(false); load(); setInvite(r); }} path={`/schools/${schoolId}/members`} title="Invite person" description="They get a link to set their password. People who open this console from the CRM are added automatically." />
      <InviteLink invite={invite && invite.invite} email={invite && invite.email} onClose={() => setInvite(null)} />
      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        {removing && (
          <AlertDialogContent>
            <AlertDialogTitle>Remove {removing.name || removing.email}?</AlertDialogTitle>
            <AlertDialogDescription>They lose access to this school right away. To keep their history but block sign-in, turn the account off instead.</AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction destructive onClick={() => { const m = removing; setRemoving(null); act(() => del(`/schools/${schoolId}/members/${m.id}`)); }}>Remove person</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
}

function Activity({ schoolId }) {
  const [entries, setEntries] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState(null);
  const load = async (before) => {
    try {
      const r = await get(`/schools/${schoolId}/audit?limit=50${before ? "&before=" + before : ""}`);
      setEntries((cur) => (before ? [...(cur || []), ...r.entries] : r.entries));
      setHasMore(r.entries.length === 50);
    } catch (e) { setError(e); }
  };
  useEffect(() => { load(); }, [schoolId]); // eslint-disable-line
  return (
    <div>
      <Problems error={error} />
      <AuditTable entries={entries} onMore={() => load(entries[entries.length - 1].id)} hasMore={hasMore} />
    </div>
  );
}
