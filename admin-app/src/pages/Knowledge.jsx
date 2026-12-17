import { useEffect, useRef, useState } from "react";
import { isBuiltIn } from "@/lib/agents";
import { featureOn } from "@/lib/features";
import { useSearchParams } from "react-router-dom";
import { Upload, Plus, MoreHorizontal, FileText, Image as ImageIcon, Film, FileType, Bot, Users, Globe } from "lucide-react";
import { get, post, patch, del, upload, formatTime, fileUrl } from "@/lib/api";
import { useSession, canWrite } from "@/lib/session";
import { PageHeader, Problems } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetBody, SheetFooter, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { Tag } from "@/components/ui/status";
import { cn } from "@/lib/utils";

const size = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : n >= 1024 ? Math.round(n / 1024) + " KB" : n + " B");
const ACCEPT = ".docx,.md,.txt,.png,.jpg,.jpeg,.webp,.gif,.mp4,.webm,.pdf";
const kindIcon = (mime) => (mime.startsWith("image/") ? ImageIcon : mime.startsWith("video/") ? Film : FileType);

// mode "school": scopes = shared, each agent, platform library (read only unless super admin).
// mode "global": platform admins manage the platform library.
export default function Knowledge({ mode = "school" }) {
  const { me } = useSession();
  const [params, setParams] = useSearchParams();
  const [agents, setAgents] = useState([]);
  const scope = mode === "global" ? "global" : params.get("scope") || "school";
  const isGlobal = scope === "global";
  const uploadsOff = mode === "school" && !isGlobal && !featureOn(me, "knowledge_upload");
  const editable = canWrite(me) && (!isGlobal || me.role === "super_admin") && !uploadsOff;
  const S = mode === "school" ? `/schools/${me.schoolId}` : null;
  const base = mode === "global" ? "/admin/knowledge" : isGlobal ? `${S}/knowledge/global` : `${S}/knowledge`;
  const writeBase = mode === "global" || (isGlobal && me.role === "super_admin") ? "/admin/knowledge" : `${S}/knowledge`;
  const agentQ = !isGlobal && scope !== "school" ? scope : null;

  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [doc, setDoc] = useState(null);      // open guide (or "new")
  const [preview, setPreview] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [uploading, setUploading] = useState("");
  const fileRef = useRef(null);

  useEffect(() => { if (mode === "school") get(`${S}/agents`).then((r) => setAgents(r.agents.filter((a) => !isBuiltIn(a)))).catch(() => {}); }, [mode, S]);
  const load = () => {
    setData(null);
    const url = mode === "global" || isGlobal ? base : `${base}${agentQ ? "?agent=" + agentQ : ""}`;
    return get(url).then(setData).catch(setError);
  };
  useEffect(() => { load(); }, [scope, me.schoolId]); // eslint-disable-line

  async function onFiles(files) {
    setError(null);
    const list = Array.from(files || []);
    for (let i = 0; i < list.length; i++) {
      setUploading(`Uploading ${i + 1} of ${list.length}…`);
      try { await upload(`${writeBase}/upload?name=${encodeURIComponent(list[i].name)}${agentQ ? "&agent=" + agentQ : ""}`, list[i]); }
      catch (e) { setError(e); break; }
    }
    setUploading(""); if (fileRef.current) fileRef.current.value = ""; load();
  }
  async function openDoc(d) {
    setError(null);
    try {
      const path = mode === "global" ? `/admin/knowledge/docs/${d.id}` : isGlobal ? `${S}/knowledge/global/docs/${d.id}` : `${S}/knowledge/docs/${d.id}`;
      setDoc((await get(path)).doc);
    } catch (e) { setError(e); }
  }
  async function remove(item) {
    setRemoving(null);
    try { await del(item.mime ? `${writeBase}/media/${item.id}` : `${writeBase}/docs/${item.id}`); load(); } catch (e) { setError(e); }
  }

  const scopes = mode === "school" ? [
    { key: "school", label: "Shared with all agents", icon: Users },
    ...agents.map((a) => ({ key: a.id, label: a.name, icon: Bot })),
    { key: "global", label: "Platform library", icon: Globe },
  ] : [];
  const current = scopes.find((s) => s.key === scope);
  const title = mode === "global" ? "Platform library" : current ? current.label : "Knowledge Base";
  const desc = mode === "global" ? "Guides every agent in every school can use. Only platform admins can change them."
    : isGlobal ? (editable ? "Guides every agent in every school can use." : "Guides from the platform that every agent can use. View only.")
    : scope === "school" ? "Every agent in this school can use these guides."
    : "Only this agent uses these guides. It also sees the shared and platform guides.";

  return (
    <div>
      <PageHeader title="Knowledge Base" description="Guides and files your agents answer from." />
      <div className="flex flex-col gap-5 md:flex-row">
        {mode === "school" && (
          <nav className="shrink-0 md:w-56" aria-label="Knowledge sources">
            <div className="space-y-0.5">
              {scopes.map((s) => (
                <button key={s.key} onClick={() => setParams(s.key === "school" ? {} : { scope: s.key })}
                  className={cn("flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-sm text-zinc-700 hover:bg-zinc-100", scope === s.key && "bg-zinc-100 font-medium text-zinc-900")}>
                  <s.icon className="h-4 w-4 shrink-0 text-zinc-500" /><span className="truncate">{s.label}</span>
                </button>
              ))}
            </div>
          </nav>
        )}
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">{title}</h2>
              <p className="mt-0.5 text-sm text-zinc-500">{desc}</p>
              {uploadsOff && <p className="mt-2 text-sm text-zinc-700">Uploads are turned off for this school. You can read these guides; the platform admin can turn uploads on.</p>}
            </div>
            {editable && (
              <div className="flex items-center gap-2">
                {uploading && <span className="text-sm text-zinc-500">{uploading}</span>}
                <input ref={fileRef} type="file" multiple accept={ACCEPT} className="hidden" onChange={(e) => onFiles(e.target.files)} />
                <Button variant="outline" onClick={() => fileRef.current && fileRef.current.click()} disabled={!!uploading}><Upload />Upload files</Button>
                <Button onClick={() => setDoc("new")}><Plus />Add guide</Button>
              </div>
            )}
          </div>
          <div className="mb-3"><Problems error={error} /></div>

          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Guide</TableHead><TableHead>Folder</TableHead><TableHead>Size</TableHead><TableHead>Updated</TableHead>{editable && <TableHead className="w-10" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data && data.docs.map((d) => (
                <TableRow key={d.id} className="cursor-pointer" onClick={() => openDoc(d)}>
                  <TableCell><span className="flex items-center gap-2"><FileText className="h-4 w-4 text-zinc-500" /><span className="font-medium">{d.title || d.name}</span></span></TableCell>
                  <TableCell>{d.folder ? <Tag>{d.folder}</Tag> : <span className="text-zinc-400">–</span>}</TableCell>
                  <TableCell className="num text-zinc-600">{size(d.size)}</TableCell>
                  <TableCell className="num text-zinc-500">{formatTime(d.updated_at)}</TableCell>
                  {editable && <TableCell onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions for ${d.title}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => openDoc(d)}>Edit</DropdownMenuItem>
                        <DropdownMenuItem destructive onSelect={() => setRemoving(d)}>Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>}
                </TableRow>
              ))}
              {data && !data.docs.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={5} className="py-8 text-center text-zinc-500">{editable ? "No guides here yet. Upload a Word file or add a guide." : "No guides here."}</TableCell></TableRow>}
              {!data && !error && <TableRow className="hover:bg-transparent"><TableCell colSpan={5} className="py-8 text-center text-zinc-500">Loading…</TableCell></TableRow>}
            </TableBody>
          </Table>

          {data && data.media.length > 0 && (
            <div className="mt-6">
              <h3 className="mb-2 text-sm font-medium">Files <span className="num font-normal text-zinc-500">{data.media.length}</span></h3>
              <Table>
                <TableHeader><TableRow className="hover:bg-transparent"><TableHead>Name</TableHead><TableHead>Link to use in guides</TableHead><TableHead>Size</TableHead><TableHead>Added</TableHead>{editable && <TableHead className="w-10" />}</TableRow></TableHeader>
                <TableBody>
                  {data.media.map((m) => {
                    const Icon = kindIcon(m.mime);
                    return (
                      <TableRow key={m.id} className="cursor-pointer" onClick={() => setPreview(m)}>
                        <TableCell><span className="flex items-center gap-2"><Icon className="h-4 w-4 text-zinc-500" />{m.filename}</span></TableCell>
                        <TableCell className="num max-w-[16rem] truncate text-zinc-500">{m.url}</TableCell>
                        <TableCell className="num text-zinc-600">{size(m.size)}</TableCell>
                        <TableCell className="num text-zinc-500">{formatTime(m.created_at)}</TableCell>
                        {editable && <TableCell onClick={(e) => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions for ${m.filename}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => navigator.clipboard && navigator.clipboard.writeText(`![${m.filename}](${m.url})`)}>Copy link for a guide</DropdownMenuItem>
                              <DropdownMenuItem destructive onSelect={() => setRemoving(m)}>Delete</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>

      <GuideSheet doc={doc} editable={editable} writeBase={writeBase} agentId={agentQ} onClose={() => setDoc(null)} onSaved={() => { setDoc(null); load(); }} onDelete={(d) => { setDoc(null); setRemoving(d); }} />
      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        {preview && (
          <DialogContent className="max-w-3xl">
            <DialogTitle className="pr-6">{preview.filename}</DialogTitle>
            {preview.mime.startsWith("image/") && <img src={fileUrl(preview.url)} alt={preview.filename} className="max-h-[70vh] w-full rounded-md border border-zinc-200 object-contain" />}
            {preview.mime.startsWith("video/") && <video src={fileUrl(preview.url)} controls className="max-h-[70vh] w-full rounded-md border border-zinc-200" />}
            {preview.mime === "application/pdf" && <a className="text-sm underline" href={fileUrl(preview.url)} target="_blank" rel="noreferrer">Open the PDF in a new tab</a>}
          </DialogContent>
        )}
      </Dialog>
      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        {removing && (
          <AlertDialogContent>
            <AlertDialogTitle>Delete {removing.title || removing.filename}?</AlertDialogTitle>
            <AlertDialogDescription>{removing.mime ? "Guides that show this file will have a broken picture." : "Agents stop using this guide from the next chat."}</AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction destructive onClick={() => remove(removing)}>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
}

function GuideSheet({ doc, editable, writeBase, agentId, onClose, onSaved, onDelete }) {
  const isNew = doc === "new";
  const [title, setTitle] = useState("");
  const [folder, setFolder] = useState("");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    setError(null);
    if (isNew) { setTitle(""); setFolder(""); setContent(""); }
    else if (doc) { setTitle(doc.title); setFolder(doc.folder); setContent(doc.content); }
  }, [doc, isNew]);
  async function save(e) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      if (isNew) await post(`${writeBase}/docs`, { title, folder, content, agentId });
      else await patch(`${writeBase}/docs/${doc.id}`, { folder, content });
      onSaved();
    } catch (err) { setError(err); } finally { setBusy(false); }
  }
  return (
    <Sheet open={!!doc} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-2xl">
        <form onSubmit={save} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>{isNew ? "Add guide" : doc && doc.title}</SheetTitle>
            <SheetDescription>{editable ? "Write in plain text or Markdown. Start with a # heading; ## headings split it into sections the agent can find." : "View only."}</SheetDescription>
          </SheetHeader>
          <SheetBody className="flex flex-col gap-4">
            {isNew && <div className="space-y-1.5"><Label htmlFor="g-title">Title</Label><Input id="g-title" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} /></div>}
            <div className="space-y-1.5"><Label htmlFor="g-folder">Folder</Label><Input id="g-folder" maxLength={60} disabled={!editable} placeholder="For example Locations or Scheduling" value={folder} onChange={(e) => setFolder(e.target.value)} /></div>
            <div className="flex min-h-0 flex-1 flex-col space-y-1.5">
              <div className="flex justify-between"><Label htmlFor="g-content">Content</Label><span className="num text-xs text-zinc-500">{content.length.toLocaleString()} characters</span></div>
              <Textarea id="g-content" required disabled={!editable} spellCheck={false} value={content} onChange={(e) => setContent(e.target.value)} className="min-h-[320px] flex-1 font-mono text-[13px] leading-6" />
            </div>
            <Problems error={error} />
          </SheetBody>
          {editable && (
            <SheetFooter className="justify-between">
              {!isNew ? <Button type="button" variant="outline" className="text-danger" onClick={() => onDelete(doc)}>Delete guide</Button> : <span />}
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
                <Button type="submit" disabled={busy}>{busy ? "Saving…" : isNew ? "Add guide" : "Save changes"}</Button>
              </div>
            </SheetFooter>
          )}
        </form>
      </SheetContent>
    </Sheet>
  );
}
