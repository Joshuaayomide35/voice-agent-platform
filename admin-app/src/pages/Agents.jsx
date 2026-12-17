import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, MoreHorizontal, Plus, Bot, FileText, Workflow, FilePlus2, LayoutTemplate } from "lucide-react";
import { get, post, del, formatTime } from "@/lib/api";
import { useSession, canWrite } from "@/lib/session";
import { PROVIDER_LABEL, voiceOf, cap, isBuiltIn, BUILT_IN_WHERE, BUILT_IN_JOB } from "@/lib/agents";
import { PageHeader, Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { Tag } from "@/components/ui/status";
import { VoiceAvatar } from "@/components/AgentControlBar";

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
  const own = shown.filter((a) => !isBuiltIn(a));
  const builtIn = shown.filter(isBuiltIn);
  const ownCount = (agents || []).filter((a) => !isBuiltIn(a)).length;
  const builtInCount = (agents || []).length - ownCount;
  const summary = agents ? `${ownCount} ${ownCount === 1 ? "agent" : "agents"}` + (builtInCount ? `, plus ${builtInCount} built-in ${builtInCount === 1 ? "assistant" : "assistants"}` : "") : " ";
  const rowProps = { nav, editable, act, P, onDelete: setDeleting };

  return (
    <div>
      <PageHeader title="Agents" description={summary}>
        <div className="relative w-56">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
          <Input className="pl-8" placeholder="Search agents" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {editable && <Button onClick={() => setCreating(true)}><Plus />Create agent</Button>}
      </PageHeader>
      <div className="mb-3"><Problems error={error} /></div>
      <AgentTable rows={own} {...rowProps}
        empty={!agents ? (error ? null : "Loading…") : ownCount ? (own.length ? null : "No agent matches that search.") : "No agents yet. Create one from a template."} />

      {(builtInCount > 0 && (builtIn.length > 0 || !q.trim())) && (
        <section className="mt-8" aria-labelledby="built-in-title">
          <h2 id="built-in-title" className="text-sm font-medium text-zinc-900">Built-in assistants</h2>
          <p className="mb-3 mt-0.5 text-sm text-zinc-500">Every school gets these. They work in the CRM and the student portal, never on a phone number. You can edit or pause them, not delete them.</p>
          <AgentTable rows={builtIn} {...rowProps} builtIn empty={builtIn.length ? null : "No built-in assistant matches that search."} />
        </section>
      )}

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

// One table for either section. Built-in rows show where they work instead of a phone number,
// and their menu only offers what is allowed (edit, pause).
function AgentTable({ rows, empty, builtIn = false, nav, editable, act, P, onDelete }) {
  return (
    <Table className="min-w-[860px] table-fixed">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-[32%]">Agent name</TableHead><TableHead className="w-[13%]">Type</TableHead><TableHead className="w-[12%]">Voice</TableHead>
          <TableHead className="w-[18%]">Where it works</TableHead><TableHead className="w-[21%]">Edited</TableHead><TableHead className="w-10" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((a) => (
          <TableRow key={a.id} className="cursor-pointer" onClick={() => nav(`/agents/${a.id}`)}>
            <TableCell>
              <span className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50"><Bot className="h-4 w-4 text-zinc-500" /></span>
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="font-medium">{a.name}</span>
                    {a.status === "paused" && <Tag tone="amber">Paused</Tag>}
                  </span>
                  {builtIn && <span className="block text-xs text-zinc-500">{BUILT_IN_JOB[a.type]}</span>}
                </span>
              </span>
            </TableCell>
            <TableCell className="whitespace-nowrap"><Tag tone={a.mode === "flow" ? "violet" : "blue"}>{a.mode === "flow" ? "Conversation Flow" : "Single Prompt"}</Tag></TableCell>
            <TableCell className="whitespace-nowrap text-zinc-700"><span className="flex items-center gap-2" title={`${PROVIDER_LABEL[a.provider]} voice`}><VoiceAvatar voice={voiceOf(a)} className="h-6 w-6 text-[11px]" />{cap(voiceOf(a))}</span></TableCell>
            <TableCell>
              {builtIn
                ? <span className="text-zinc-700">{BUILT_IN_WHERE[a.type]}</span>
                : (a.phone_numbers || []).length
                  ? <span className="flex flex-wrap gap-1">{a.phone_numbers.map((n) => <span key={n} className="num rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-xs text-zinc-700">{n}</span>)}</span>
                  : <span className="text-zinc-500">No phone number</span>}
            </TableCell>
            <TableCell className="num whitespace-nowrap text-zinc-500">{formatTime(a.updated_at)}</TableCell>
            <TableCell onClick={(e) => e.stopPropagation()}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions for ${a.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => nav(`/agents/${a.id}`)}>{editable ? "Edit" : "View"}</DropdownMenuItem>
                  {editable && <>
                    {!builtIn && <DropdownMenuItem onSelect={() => act(async () => { const r = await post(`${P}/agents/${a.id}/copy`); nav(`/agents/${r.agent.id}`); })}>Copy</DropdownMenuItem>}
                    <DropdownMenuItem onSelect={() => act(() => post(`${P}/agents/${a.id}/status`, { status: a.status === "active" ? "paused" : "active" }))}>{a.status === "active" ? "Pause" : "Resume"}</DropdownMenuItem>
                    {!builtIn && <><DropdownMenuSeparator /><DropdownMenuItem destructive onSelect={() => onDelete(a)}>Delete</DropdownMenuItem></>}
                  </>}
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        ))}
        {empty && <TableRow className="hover:bg-transparent"><TableCell colSpan={6} className="py-10 text-center text-zinc-500">{empty}</TableCell></TableRow>}
      </TableBody>
    </Table>
  );
}

// Create agent: pick the type (Single prompt / Conversational flow), then start
// from scratch (default, nothing pre-written) or, optionally, from a template.
function TemplateDialog({ open, onClose, onCreated, P }) {
  const [templates, setTemplates] = useState([]);
  const [start, setStart] = useState("blank");      // blank | template
  const [pick, setPick] = useState("sales");
  const [mode, setMode] = useState("single_prompt");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => { if (open) { setError(null); setName(""); setMode("single_prompt"); setStart("blank"); get("/agent-templates").then((r) => setTemplates(r.templates.filter((t) => t.key !== "custom"))).catch(setError); } }, [open]);
  const chosen = start === "template" ? templates.find((t) => t.key === pick) : null;
  async function create(e) {
    e.preventDefault();
    setBusy(true); setError(null);
    try { const r = await post(`${P}/agents`, { template: start === "blank" ? "blank" : pick, mode, name: name.trim() || undefined }); onCreated(r.agent); } catch (err) { setError(err); } finally { setBusy(false); }
  }
  const TYPES = [
    ["single_prompt", "Single prompt", "Easy to start. One prompt for free-form conversations.", FileText, "bg-blue-50 text-blue-700"],
    ["flow", "Conversational flow", "Steps and transitions on a canvas for predictable calls.", Workflow, "bg-violet-50 text-violet-700"],
  ];
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogTitle>Create agent</DialogTitle>
        <DialogDescription>Build it from scratch, or start from a template. You can change everything after.</DialogDescription>
        <form onSubmit={create} className="space-y-5">
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Type</legend>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Agent type">
              {TYPES.map(([k, title, text, Icon, tile]) => (
                <label key={k} className="flex cursor-pointer gap-3 rounded-md border border-zinc-200 p-3 hover:bg-zinc-50 has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50/40">
                  <span className={"inline-flex h-7 w-7 shrink-0 items-center justify-center rounded " + tile}><Icon className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{title}</span><span className="block text-xs text-zinc-500">{text}</span></span>
                  <input type="radio" name="mode" value={k} checked={mode === k} onChange={() => setMode(k)} className="sr-only" />
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Start from</legend>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Start from">
              {[["blank", "Scratch", mode === "flow" ? "One empty step and a blank global prompt." : "An empty prompt. Write it your way.", FilePlus2],
                ["template", "A template", "Sales, customer service, reminders and more, ready to edit.", LayoutTemplate]].map(([k, title, text, Icon]) => (
                <label key={k} className="flex cursor-pointer gap-3 rounded-md border border-zinc-200 p-3 hover:bg-zinc-50 has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50/40">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded bg-zinc-100 text-zinc-700"><Icon className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{title}</span><span className="block text-xs text-zinc-500">{text}</span></span>
                  <input type="radio" name="start" value={k} checked={start === k} onChange={() => setStart(k)} className="sr-only" />
                </label>
              ))}
            </div>
          </fieldset>
          {start === "template" && (
            <div className="max-h-56 divide-y divide-zinc-200 overflow-y-auto rounded-md border border-zinc-200" role="radiogroup" aria-label="Template">
              {templates.map((t) => (
                <label key={t.key} className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-zinc-50 has-[:checked]:bg-brand-50/40">
                  <input type="radio" name="tpl" value={t.key} checked={pick === t.key} onChange={() => setPick(t.key)} className="mt-1 accent-brand-600" />
                  <span><span className="block text-sm font-medium">{t.name}</span><span className="block text-xs text-zinc-500">{t.description}</span></span>
                </label>
              ))}
              {!templates.length && <p className="px-3 py-3 text-sm text-zinc-500">Loading templates…</p>}
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="t-name">Agent name</Label>
            <Input id="t-name" maxLength={80} placeholder={chosen ? chosen.name : "New agent"} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <Problems error={error} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy || (start === "template" && !templates.length)}>{busy ? "Creating…" : "Create agent"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
