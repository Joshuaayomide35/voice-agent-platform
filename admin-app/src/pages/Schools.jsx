import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, MoreHorizontal, Plus } from "lucide-react";
import { get, post, patch, api, formatTime } from "@/lib/api";
import { useSession } from "@/lib/session";
import { FEATURES } from "@/lib/options";
import { PageHeader, Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetBody, SheetFooter, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { Status } from "@/components/ui/status";
import TimeZoneSelect from "@/components/TimeZoneSelect";
import InviteLink from "@/components/InviteLink";

const EMPTY = { name: "", crm_school_id: "", timezone: "America/New_York", features: Object.fromEntries(FEATURES.map((f) => [f.key, ["web_assistant", "knowledge_upload"].includes(f.key)])), admin_email: "", admin_name: "" };

export default function Schools() {
  const nav = useNavigate();
  const { viewAs } = useSession();
  const [schools, setSchools] = useState(null);
  const [q, setQ] = useState("");
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // null | "new" | school
  const [confirm, setConfirm] = useState(null); // school to pause/resume
  const [invite, setInvite] = useState(null);
  const [deleting, setDeleting] = useState(null); // paused school to delete for good

  const load = async () => { try { setSchools((await get("/admin/schools")).schools); } catch (e) { setError(e); } };
  useEffect(() => { load(); }, []);

  const shown = useMemo(() => {
    if (!schools) return [];
    const s = q.trim().toLowerCase();
    return s ? schools.filter((x) => x.name.toLowerCase().includes(s) || (x.crm_school_id || "").toLowerCase().includes(s)) : schools;
  }, [schools, q]);

  async function openAs(s) { await viewAs(s.id); nav("/dashboard"); }
  async function toggleStatus(s) {
    try { await patch(`/admin/schools/${s.id}`, { status: s.status === "active" ? "paused" : "active" }); await load(); } catch (e) { setError(e); }
    setConfirm(null);
  }

  return (
    <div>
      <PageHeader title="Schools" description={schools ? `${schools.length} ${schools.length === 1 ? "school" : "schools"} on the platform` : " "}>
        <div className="relative w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
          <Input className="pl-8" placeholder="Search by name or CRM ID" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Button onClick={() => setEditing("new")}><Plus />Create school</Button>
      </PageHeader>
      <Problems error={error} />

      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>School</TableHead>
            <TableHead>CRM school ID</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Members</TableHead>
            <TableHead>Features on</TableHead>
            <TableHead>Time zone</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {schools && shown.map((s) => (
            <TableRow key={s.id} className="cursor-pointer" onClick={() => setEditing(s)}>
              <TableCell className="font-medium">{s.name}</TableCell>
              <TableCell className="num text-zinc-600">{s.crm_school_id || "–"}</TableCell>
              <TableCell>{s.status === "active" ? <Status tone="green">Active</Status> : <Status tone="amber">Paused</Status>}</TableCell>
              <TableCell className="num">{s.members}</TableCell>
              <TableCell className="num">{Object.values(s.features).filter(Boolean).length} of {FEATURES.length}</TableCell>
              <TableCell className="text-zinc-600">{s.timezone.replace(/_/g, " ")}</TableCell>
              <TableCell className="num text-zinc-500">{formatTime(s.created_at)}</TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions for ${s.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => setEditing(s)}>Edit school</DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => openAs(s)}>View as school</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem destructive={s.status === "active"} onSelect={() => setConfirm(s)}>{s.status === "active" ? "Pause school" : "Resume school"}</DropdownMenuItem>
                    {s.status === "paused" && <DropdownMenuItem destructive onSelect={() => setDeleting(s)}>Delete school</DropdownMenuItem>}
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
          {schools && !shown.length && (
            <TableRow className="hover:bg-transparent"><TableCell colSpan={8} className="py-10 text-center text-zinc-500">
              {schools.length ? "No school matches that search." : "No schools yet. Create the first one to give a driving school its own space."}
            </TableCell></TableRow>
          )}
          {!schools && !error && <TableRow className="hover:bg-transparent"><TableCell colSpan={8} className="py-10 text-center text-zinc-500">Loading…</TableCell></TableRow>}
        </TableBody>
      </Table>

      <SchoolSheet
        school={editing}
        onClose={() => setEditing(null)}
        onSaved={async (result) => { setEditing(null); await load(); if (result && result.invite) setInvite(result); }}
        onViewAs={openAs}
      />

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        {confirm && (
          <AlertDialogContent>
            <AlertDialogTitle>{confirm.status === "active" ? `Pause ${confirm.name}?` : `Resume ${confirm.name}?`}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm.status === "active"
                ? "Everyone at this school is signed out and can't sign in until you resume it. Their data stays as it is."
                : "People at this school can sign in again."}
            </AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction destructive={confirm.status === "active"} onClick={() => toggleStatus(confirm)}>{confirm.status === "active" ? "Pause school" : "Resume school"}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>

      <DeleteSchoolDialog school={deleting} onClose={() => setDeleting(null)} onDeleted={async () => { setDeleting(null); await load(); }} />

      <InviteLink invite={invite && invite.invite} email={invite && invite.email} onClose={() => setInvite(null)} />
    </div>
  );
}

function SchoolSheet({ school, onClose, onSaved, onViewAs }) {
  const isNew = school === "new";
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setError(null);
    if (isNew) setForm(EMPTY);
    else if (school) setForm({ name: school.name, crm_school_id: school.crm_school_id || "", timezone: school.timezone, features: { ...school.features } });
  }, [school, isNew]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  async function save(e) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const body = { name: form.name, crm_school_id: form.crm_school_id, timezone: form.timezone, features: form.features };
      if (isNew) {
        if (form.admin_email) { body.admin_email = form.admin_email; body.admin_name = form.admin_name; }
        const r = await post("/admin/schools", body);
        onSaved(r.invite ? { invite: r.invite, email: form.admin_email } : null);
      } else {
        await patch(`/admin/schools/${school.id}`, body);
        onSaved(null);
      }
    } catch (err) { setError(err); } finally { setBusy(false); }
  }

  return (
    <Sheet open={!!school} onOpenChange={(o) => !o && onClose()}>
      <SheetContent>
        <form onSubmit={save} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>{isNew ? "Create school" : "Edit school"}</SheetTitle>
            <SheetDescription>{isNew ? "Give a driving school its own space on the platform." : <span className="num text-xs">{school && school.id}</span>}</SheetDescription>
          </SheetHeader>
          <SheetBody className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="s-name">School name</Label>
              <Input id="s-name" required maxLength={120} value={form.name} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-crm">CRM school ID</Label>
              <Input id="s-crm" className="num" maxLength={64} value={form.crm_school_id} onChange={(e) => set("crm_school_id", e.target.value)} placeholder="The school's id in your CRM" />
              <p className="text-xs text-zinc-500">Links this school to its CRM login and its Nicky chats.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-tz">Time zone</Label>
              <TimeZoneSelect id="s-tz" value={form.timezone} onChange={(v) => set("timezone", v)} />
            </div>

            <div>
              <div className="mb-2 text-sm font-medium">Features</div>
              <div className="divide-y divide-zinc-200 rounded-md border border-zinc-200">
                {FEATURES.map((f) => (
                  <label key={f.key} className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2.5">
                    <span>
                      <span className="block text-sm">{f.label}</span>
                      <span className="block text-xs text-zinc-500">{f.help}</span>
                    </span>
                    <Switch checked={!!form.features[f.key]} onCheckedChange={(v) => set("features", { ...form.features, [f.key]: v })} aria-label={f.label} />
                  </label>
                ))}
              </div>
            </div>

            {isNew && (
              <div className="space-y-3">
                <div>
                  <div className="text-sm font-medium">First school admin</div>
                  <p className="text-xs text-zinc-500">Optional. They get a link to set their password.</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-ae">Email</Label>
                  <Input id="s-ae" type="email" value={form.admin_email} onChange={(e) => set("admin_email", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-an">Name</Label>
                  <Input id="s-an" value={form.admin_name} onChange={(e) => set("admin_name", e.target.value)} />
                </div>
              </div>
            )}
            <Problems error={error} />
          </SheetBody>
          <SheetFooter className="justify-between">
            {!isNew && school ? <Button type="button" variant="outline" onClick={() => onViewAs(school)}>View as school</Button> : <span />}
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy ? "Saving…" : isNew ? "Create school" : "Save changes"}</Button>
            </div>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

// Delete a paused school for good. The name has to be typed back, so it can't happen by a slip.
function DeleteSchoolDialog({ school, onClose, onDeleted }) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => { setTyped(""); setError(null); setBusy(false); }, [school]);
  const matches = school && typed.trim() === school.name;
  async function run(e) {
    e.preventDefault();
    if (!matches) return;
    setBusy(true); setError(null);
    try { await api("DELETE", `/admin/schools/${school.id}`, { confirm_name: typed.trim() }); await onDeleted(); }
    catch (err) { setError(err); setBusy(false); }
  }
  return (
    <AlertDialog open={!!school} onOpenChange={(o) => !o && onClose()}>
      {school && (
        <AlertDialogContent>
          <form onSubmit={run} className="space-y-4">
            <AlertDialogTitle>Delete {school.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes the school and everything in it for good: its agents, knowledge base, phone numbers, calls, campaigns and team logins. It can't be undone. The audit log keeps a record that it was deleted.
            </AlertDialogDescription>
            <div className="space-y-1.5">
              <Label htmlFor="del-school-name">Type <span className="font-medium text-zinc-900">{school.name}</span> to confirm</Label>
              <Input id="del-school-name" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
            </div>
            <Problems error={error} />
            <AlertDialogFooter>
              <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
              <Button type="submit" variant="destructive" disabled={!matches || busy}>{busy ? "Deleting…" : "Delete school"}</Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      )}
    </AlertDialog>
  );
}
