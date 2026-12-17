import { useEffect, useState } from "react";
import { MoreHorizontal, Plus } from "lucide-react";
import { get, post, patch, del, formatTime } from "@/lib/api";
import { PageHeader, Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Status, Tag } from "@/components/ui/status";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetBody, SheetFooter } from "@/components/ui/sheet";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { PROVIDER_LABEL } from "@/lib/agents";

// Platform > Agent Templates: starting points every school sees in "Create agent".
export default function AgentTemplates() {
  const [own, setOwn] = useState(null);
  const [builtIn, setBuiltIn] = useState([]);
  const [editing, setEditing] = useState(null);   // "new" | template
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState(null);

  async function load() {
    try {
      const [a, b] = await Promise.all([get("/admin/agent-templates"), get("/agent-templates")]);
      setOwn(a.templates); setBuiltIn(b.templates.filter((t) => t.built_in));
    } catch (e) { setError(e); }
  }
  useEffect(() => { load(); }, []);
  const act = async (fn) => { setError(null); try { await fn(); await load(); } catch (e) { setError(e); } };

  return (
    <div>
      <PageHeader title="Agent Templates" description="Starting points schools can pick when they create an agent. A new agent is a copy: changing a template later doesn't change agents made from it.">
        <Button onClick={() => setEditing("new")}><Plus />New template</Button>
      </PageHeader>
      <Problems error={error} />

      <h2 className="mb-2 text-sm font-semibold text-zinc-900">Your templates</h2>
      <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white">
        <Table className="min-w-[760px] table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[42%]">Template</TableHead>
              <TableHead className="w-[14%]">Voice</TableHead>
              <TableHead className="w-[14%]">Schools see it</TableHead>
              <TableHead className="w-[24%]">Edited</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {own && own.map((t) => (
              <TableRow key={t.id} className="cursor-pointer" onClick={() => setEditing(t)}>
                <TableCell className="min-w-0">
                  <div className="truncate font-medium text-zinc-900">{t.name}</div>
                  <div className="truncate text-xs text-zinc-500">{t.description || (t.mode === "flow" ? "Conversational flow" : "Single prompt")}</div>
                </TableCell>
                <TableCell className="text-zinc-700">{PROVIDER_LABEL[t.provider] || "OpenAI"}</TableCell>
                <TableCell>{t.status === "active" ? <Status tone="green">Shown</Status> : <Status tone="neutral">Hidden</Status>}</TableCell>
                <TableCell className="whitespace-nowrap text-zinc-500">{formatTime(t.updated_at)}{t.by_name ? `, ${t.by_name}` : ""}</TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions for ${t.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setEditing(t)}>Edit</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => act(() => patch(`/admin/agent-templates/${t.id}`, { status: t.status === "active" ? "hidden" : "active" }))}>{t.status === "active" ? "Hide from schools" : "Show to schools"}</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem destructive onSelect={() => setDeleting(t)}>Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
            {own && !own.length && (
              <TableRow className="hover:bg-transparent"><TableCell colSpan={5} className="py-8 text-center text-sm text-zinc-500">
                No templates of your own yet. Write one here, or open a school's agent list and choose "Save as template" on a good agent.
              </TableCell></TableRow>
            )}
            {!own && !error && <TableRow className="hover:bg-transparent"><TableCell colSpan={5} className="py-8 text-center text-sm text-zinc-500">Loading…</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>

      <h2 className="mb-2 mt-6 text-sm font-semibold text-zinc-900">Built in</h2>
      <ul className="divide-y divide-zinc-200 rounded-md border border-zinc-200 bg-white">
        {builtIn.map((t) => (
          <li key={t.key} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <div className="min-w-0"><div className="text-sm text-zinc-900">{t.name}</div><div className="truncate text-xs text-zinc-500">{t.description}</div></div>
            <Tag>Built in</Tag>
          </li>
        ))}
      </ul>

      <TemplateSheet template={editing} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await load(); }} />
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        {deleting && (
          <AlertDialogContent>
            <AlertDialogTitle>Delete {deleting.name}?</AlertDialogTitle>
            <AlertDialogDescription>Schools won't see it any more. Agents already made from it stay as they are.</AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction destructive onClick={() => { const t = deleting; setDeleting(null); act(() => del(`/admin/agent-templates/${t.id}`)); }}>Delete template</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
}

const EMPTY = { name: "", description: "", greeting: "", instructions: "", provider: "openai" };

function TemplateSheet({ template, onClose, onSaved }) {
  const isNew = template === "new";
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const flow = !isNew && template && template.mode === "flow";
  useEffect(() => {
    setError(null);
    if (isNew) setForm(EMPTY);
    else if (template) setForm({ name: template.name, description: template.description, greeting: template.body.greeting || "", instructions: template.body.instructions || "", provider: template.body.provider === "grok" ? "grok" : "openai" });
  }, [template, isNew]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  async function save(e) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      if (isNew) await post("/admin/agent-templates", form);
      else await patch(`/admin/agent-templates/${template.id}`, form);
      onSaved();
    } catch (err) { setError(err); } finally { setBusy(false); }
  }
  return (
    <Sheet open={!!template} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-xl">
        <form onSubmit={save} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>{isNew ? "New template" : `Edit ${template ? template.name : ""}`}</SheetTitle>
            <SheetDescription>Use {"{{school_name}}"} where the school's name should go.</SheetDescription>
          </SheetHeader>
          <SheetBody className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="tp-name">Name</Label>
              <Input id="tp-name" required maxLength={80} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Road test reminders" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tp-desc">What it's for</Label>
              <Input id="tp-desc" maxLength={300} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Shown to schools under the name" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tp-voice">Voice</Label>
              <Select value={form.provider} onValueChange={(v) => set("provider", v)}>
                <SelectTrigger id="tp-voice"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="openai">OpenAI Realtime</SelectItem><SelectItem value="grok">Grok Voice</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tp-greet">Welcome message</Label>
              <Textarea id="tp-greet" rows={2} maxLength={600} value={form.greeting} onChange={(e) => set("greeting", e.target.value)} placeholder="Thanks for calling {{school_name}}. How can I help?" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tp-ins">{flow ? "Global prompt" : "Instructions"}</Label>
              <Textarea id="tp-ins" rows={14} required={isNew} className="font-mono text-xs" value={form.instructions} onChange={(e) => set("instructions", e.target.value)} placeholder={"# Role\nYou are the front desk of {{school_name}}..."} />
              {flow && <p className="text-xs text-zinc-500">This template is a conversational flow. Its steps came from the saved agent; to change them, edit an agent and save it as a template again.</p>}
            </div>
            <Problems error={error} />
          </SheetBody>
          <SheetFooter className="justify-end">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : isNew ? "Create template" : "Save changes"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
