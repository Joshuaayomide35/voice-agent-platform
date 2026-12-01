import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, MoreHorizontal, Plus, Bot, FileText, Workflow } from "lucide-react";
import { get, post, del, formatTime } from "@/lib/api";
import { useSession, canWrite } from "@/lib/session";
import { TYPE_LABEL, PROVIDER_LABEL, voiceOf, cap } from "@/lib/agents";
import { PageHeader, Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { Status, Tag } from "@/components/ui/status";

export default function Agents() {
  const nav = useNavigate();
  const { me } = useSession();
  const editable = canWrite(me);
  const P = `/schools/${me.schoolId}`;
  const [agents, setAgents] = useState(null);
  const [q, setQ] = useState("");
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const load = () => get(`${P}/agents`).then((r) => setAgents(r.agents)).catch(setError);
  useEffect(() => { load(); }, [me.schoolId]); // eslint-disable-line
  const act = async (fn) => { setError(null); try { await fn(); await load(); } catch (e) { setError(e); } };
  const shown = useMemo(() => (agents || []).filter((a) => !q.trim() || a.name.toLowerCase().includes(q.trim().toLowerCase())), [agents, q]);

  return (
    <div>
      <PageHeader title="Agents" description={agents ? `${agents.length} ${agents.length === 1 ? "agent" : "agents"}` : " "}>
        <div className="relative w-56">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
          <Input className="pl-8" placeholder="Search agents" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {editable && <Button onClick={() => setCreating(true)}><Plus />Create agent</Button>}
      </PageHeader>
      <div className="mb-3"><Problems error={error} /></div>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Agent name</TableHead><TableHead>Type</TableHead><TableHead>Provider</TableHead><TableHead>Voice</TableHead>
            <TableHead>Status</TableHead><TableHead>Version</TableHead><TableHead>Edited</TableHead><TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.map((a) => (
            <TableRow key={a.id} className="cursor-pointer" onClick={() => nav(`/agents/${a.id}`)}>
              <TableCell>
                <span className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50"><Bot className="h-4 w-4 text-zinc-500" /></span>
                  <span className="font-medium">{a.name}</span>
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap"><Tag>{TYPE_LABEL[a.type]}</Tag>{a.mode === "flow" && <Tag className="ml-1.5">Flow</Tag>}</TableCell>
              <TableCell className="text-zinc-700">{PROVIDER_LABEL[a.provider]}{a.fallback_provider !== "none" && <span className="text-zinc-400"> · {PROVIDER_LABEL[a.fallback_provider]} backup</span>}</TableCell>
              <TableCell className="text-zinc-700">{cap(voiceOf(a))}</TableCell>
              <TableCell>{a.status === "active" ? <Status tone="green">Active</Status> : <Status tone="amber">Paused</Status>}</TableCell>
              <TableCell className="num text-zinc-600">v{a.version}</TableCell>
              <TableCell className="num text-zinc-500">{formatTime(a.updated_at)}</TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions for ${a.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => nav(`/agents/${a.id}`)}>{editable ? "Edit" : "View"}</DropdownMenuItem>
                    {editable && <>
                      <DropdownMenuItem onSelect={() => act(async () => { const r = await post(`${P}/agents/${a.id}/copy`); nav(`/agents/${r.agent.id}`); })}>Copy</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => act(() => post(`${P}/agents/${a.id}/status`, { status: a.status === "active" ? "paused" : "active" }))}>{a.status === "active" ? "Pause" : "Resume"}</DropdownMenuItem>
                      {a.type !== "in_app_assistant" && <><DropdownMenuSeparator /><DropdownMenuItem destructive onSelect={() => setDeleting(a)}>Delete</DropdownMenuItem></>}
                    </>}
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
          {agents && !shown.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={8} className="py-10 text-center text-zinc-500">{agents.length ? "No agent matches that search." : "No agents yet. Create one from a template."}</TableCell></TableRow>}
          {!agents && !error && <TableRow className="hover:bg-transparent"><TableCell colSpan={8} className="py-10 text-center text-zinc-500">Loading…</TableCell></TableRow>}
        </TableBody>
      </Table>

      <TemplateDialog open={creating} onClose={() => setCreating(false)} onCreated={(a) => { setCreating(false); nav(`/agents/${a.id}`); }} P={P} />
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        {deleting && (
          <AlertDialogContent>
            <AlertDialogTitle>Delete {deleting.name}?</AlertDialogTitle>
            <AlertDialogDescription>The agent, all its versions and its private guides and files are deleted. Shared school guides stay. To stop it for now, pause it instead.</AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction destructive onClick={() => { const a = deleting; setDeleting(null); act(() => del(`${P}/agents/${a.id}`)); }}>Delete agent</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
}

function TemplateDialog({ open, onClose, onCreated, P }) {
  const [templates, setTemplates] = useState([]);
  const [pick, setPick] = useState("sales");
  const [mode, setMode] = useState("single_prompt");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => { if (open) { setError(null); setName(""); setMode("single_prompt"); get("/agent-templates").then((r) => setTemplates(r.templates)).catch(setError); } }, [open]);
  const chosen = templates.find((t) => t.key === pick);
  async function create(e) {
    e.preventDefault();
    setBusy(true); setError(null);
    try { const r = await post(`${P}/agents`, { template: pick, mode, name: name.trim() || undefined }); onCreated(r.agent); } catch (err) { setError(err); } finally { setBusy(false); }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogTitle>Create agent</DialogTitle>
        <DialogDescription>Pick how the agent is built and a starting point. You can change everything after.</DialogDescription>
        <form onSubmit={create} className="space-y-4">
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Agent type">
            {[["single_prompt", "Single prompt", "One prompt for the whole call. Best for short, simple calls.", FileText],
              ["flow", "Conversational flow", "Steps and transitions on a canvas. Best for structured calls.", Workflow]].map(([k, title, text, Icon]) => (
              <label key={k} className="flex cursor-pointer flex-col gap-1.5 rounded-md border border-zinc-200 p-3 hover:bg-zinc-50 has-[:checked]:border-zinc-900">
                <span className="flex items-center justify-between"><Icon className="h-4 w-4 text-zinc-700" /><input type="radio" name="mode" value={k} checked={mode === k} onChange={() => setMode(k)} className="accent-zinc-900" /></span>
                <span className="text-sm font-medium">{title}</span>
                <span className="text-xs text-zinc-500">{text}</span>
              </label>
            ))}
          </div>
          <div className="divide-y divide-zinc-200 rounded-md border border-zinc-200" role="radiogroup" aria-label="Template">
            {templates.map((t) => (
              <label key={t.key} className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-zinc-50 has-[:checked]:bg-zinc-50">
                <input type="radio" name="tpl" value={t.key} checked={pick === t.key} onChange={() => setPick(t.key)} className="mt-1 accent-zinc-900" />
                <span><span className="block text-sm font-medium">{t.name}</span><span className="block text-xs text-zinc-500">{t.description}</span></span>
              </label>
            ))}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="t-name">Agent name</Label>
            <Input id="t-name" maxLength={80} placeholder={chosen ? chosen.name : ""} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <Problems error={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy || !templates.length}>{busy ? "Creating…" : "Create agent"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
