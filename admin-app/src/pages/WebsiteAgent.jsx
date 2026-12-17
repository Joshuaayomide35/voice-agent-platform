import { useEffect, useRef, useState } from "react";
import { Check, Copy, Eye, RotateCw } from "lucide-react";
import { get, put, post } from "@/lib/api";
import { PageHeader, Problems } from "@/layout/Shell";
import { useSession, canWrite } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Status } from "@/components/ui/status";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";

// Deploy > Website Agent: the school's chat and voice widget for its own website.
export default function WebsiteAgent() {
  const { me } = useSession();
  const editable = canWrite(me);
  const P = `/schools/${me.schoolId}/website`;
  const [d, setD] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState("");
  const [saved, setSaved] = useState(false);
  const [rotate, setRotate] = useState(false);
  const [copied, setCopied] = useState(false);
  const [preview, setPreview] = useState(false);

  const fromWidget = (w) => ({ enabled: w.enabled, agent_id: w.agent_id || "", origins: (w.allowed_origins || []).join("\n"), title: w.title, welcome: w.welcome, color: w.color, chat_enabled: w.chat_enabled, voice_enabled: w.voice_enabled, position: w.position });
  const apply = (r) => { setD(r); setForm(fromWidget(r.widget)); };
  useEffect(() => { get(P).then(apply).catch(setError); }, [P]);
  const set = (k, v) => { setSaved(false); setForm((f) => ({ ...f, [k]: v })); };
  const w = d && d.widget;
  const dirty = w && form && JSON.stringify(fromWidget(w)) !== JSON.stringify(form);
  const code = w && d ? `<script src="${d.script_url}" data-key="${w.public_key}" async></script>` : "";

  async function save(e) {
    e.preventDefault();
    setBusy("save"); setError(null);
    try {
      apply(await put(P, { enabled: form.enabled, agent_id: form.agent_id || null, allowed_origins: form.origins.split(/[\s,]+/).filter(Boolean), title: form.title, welcome: form.welcome, color: form.color, chat_enabled: form.chat_enabled, voice_enabled: form.voice_enabled, position: form.position }));
      setSaved(true);
    } catch (err) { setError(err); } finally { setBusy(""); }
  }

  return (
    <div>
      <PageHeader title="Website Agent" description="Chat and voice for students and parents on your school's own website. It answers from your agent's instructions and guides.">
        {w && <Button variant="outline" onClick={() => setPreview((p) => !p)} disabled={!w.enabled || dirty}><Eye />{preview ? "Hide preview" : "Preview on this page"}</Button>}
      </PageHeader>
      <Problems error={error} />
      {!form && !error && <p className="text-sm text-zinc-500">Loading…</p>}
      {form && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <form onSubmit={save} className="divide-y divide-zinc-200 self-start rounded-md border border-zinc-200 bg-white">
            <label htmlFor="wa-on" className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3">
              <span><span className="block text-sm font-medium text-zinc-900">Show on my website</span><span className="block text-xs text-zinc-500">Off hides it everywhere, even if the code is still on your pages.</span></span>
              <span className="flex items-center gap-3">{w.enabled ? <Status tone="green">Live</Status> : <Status tone="neutral">Off</Status>}<Switch id="wa-on" disabled={!editable} checked={form.enabled} onCheckedChange={(v) => set("enabled", v)} /></span>
            </label>
            <div className="space-y-1.5 px-4 py-3">
              <Label htmlFor="wa-agent">Agent that answers</Label>
              <Select value={form.agent_id || undefined} onValueChange={(v) => set("agent_id", v)} disabled={!editable}>
                <SelectTrigger id="wa-agent"><SelectValue placeholder="Pick an agent" /></SelectTrigger>
                <SelectContent>{d.agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}{a.status !== "active" ? " (paused)" : ""}</SelectItem>)}</SelectContent>
              </Select>
              <p className="text-xs text-zinc-500">{d.agents.length ? "Uses that agent's instructions and knowledge base guides." : "Create an agent first, in Agents."}</p>
            </div>
            <div className="space-y-1.5 px-4 py-3">
              <Label htmlFor="wa-sites">Your websites</Label>
              <Textarea id="wa-sites" rows={3} className="num text-sm" disabled={!editable} value={form.origins} onChange={(e) => set("origins", e.target.value)} placeholder={"https://www.yourschool.com\nhttps://yourschool.com"} />
              <p className="text-xs text-zinc-500">One per line. The widget only works on these addresses, so nobody can copy it to another site.</p>
            </div>
            <div className="grid gap-4 px-4 py-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="wa-title">Title</Label>
                <Input id="wa-title" maxLength={60} disabled={!editable} value={form.title} onChange={(e) => set("title", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wa-color">Colour</Label>
                <div className="flex items-center gap-2">
                  <input type="color" aria-label="Pick a colour" disabled={!editable} value={form.color} onChange={(e) => set("color", e.target.value.toUpperCase())} className="h-9 w-10 cursor-pointer rounded-md border border-zinc-200 bg-white p-1" />
                  <Input id="wa-color" className="num" maxLength={7} disabled={!editable} value={form.color} onChange={(e) => set("color", e.target.value)} />
                </div>
              </div>
            </div>
            <div className="space-y-1.5 px-4 py-3">
              <Label htmlFor="wa-welcome">First message</Label>
              <Input id="wa-welcome" maxLength={300} disabled={!editable} value={form.welcome} onChange={(e) => set("welcome", e.target.value)} placeholder={`Hi! Ask me anything about ${me.school ? me.school.name : "our school"}.`} />
            </div>
            <div className="grid gap-px bg-zinc-200 sm:grid-cols-3">
              {[["chat_enabled", "Text chat", "Visitors type questions."], ["voice_enabled", "Voice", "Visitors talk with the agent. Uses call minutes."]].map(([k, t, h]) => (
                <label key={k} htmlFor={"wa-" + k} className="flex cursor-pointer items-start justify-between gap-3 bg-white px-4 py-3">
                  <span><span className="block text-sm text-zinc-900">{t}</span><span className="block text-xs text-zinc-500">{h}</span></span>
                  <Switch id={"wa-" + k} disabled={!editable} checked={form[k]} onCheckedChange={(v) => set(k, v)} />
                </label>
              ))}
              <div className="space-y-1.5 bg-white px-4 py-3">
                <Label htmlFor="wa-pos">Button position</Label>
                <Select value={form.position} onValueChange={(v) => set("position", v)} disabled={!editable}>
                  <SelectTrigger id="wa-pos" className="h-8"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="right">Bottom right</SelectItem><SelectItem value="left">Bottom left</SelectItem></SelectContent>
                </Select>
              </div>
            </div>
            {editable && (
              <div className="flex items-center gap-3 px-4 py-3">
                <Button type="submit" disabled={!dirty || busy === "save"}>{busy === "save" ? "Saving…" : "Save changes"}</Button>
                {saved && !dirty && <span className="inline-flex items-center gap-1.5 text-sm text-zinc-700"><Check className="h-4 w-4 text-success" />Saved</span>}
              </div>
            )}
          </form>

          <aside className="space-y-4 self-start">
            <section className="rounded-md border border-zinc-200 bg-white">
              <div className="border-b border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-900">Add it to your website</div>
              <div className="space-y-3 px-4 py-3">
                <p className="text-sm text-zinc-600">Paste this before <span className="num">&lt;/body&gt;</span> on every page where it should appear, or send it to whoever runs your website.</p>
                <pre className="num overflow-x-auto whitespace-pre-wrap break-all rounded-md border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-800">{code}</pre>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(code).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => {})}>{copied ? <Check /> : <Copy />}{copied ? "Copied" : "Copy code"}</Button>
                  {editable && <Button size="sm" variant="ghost" onClick={() => setRotate(true)}><RotateCw />New code</Button>}
                </div>
              </div>
            </section>
            <p className="px-1 text-xs text-zinc-500">Conversations show up in Calls as web calls. Text chats are free; voice calls use your call minutes.</p>
          </aside>
        </div>
      )}
      {preview && w && <WidgetPreview src={d.script_url} widgetKey={w.public_key} />}
      <AlertDialog open={rotate} onOpenChange={setRotate}>
        <AlertDialogContent>
          <AlertDialogTitle>Make a new code?</AlertDialogTitle>
          <AlertDialogDescription>The code on your website stops working straight away. Paste the new code on your pages after this.</AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={async () => { setError(null); try { apply(await post(`${P}/new-key`)); } catch (e) { setError(e); } }}>Make new code</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// Loads the real widget on this page, exactly as a visitor would get it. Removed on unmount.
function WidgetPreview({ src, widgetKey }) {
  const added = useRef(null);
  useEffect(() => {
    const s = document.createElement("script");
    s.src = src + "?preview=" + Date.now(); s.async = true; s.setAttribute("data-key", widgetKey);
    document.body.appendChild(s);
    added.current = s;
    return () => {
      s.remove();
      const host = document.getElementById("dss-voice-widget");
      if (host) host.remove();
      window.__dssVoiceWidget = false;
    };
  }, [src, widgetKey]);
  return <p className="mt-4 text-sm text-zinc-600">The preview button is in the bottom corner of this page. It's live: chats and calls are saved in Calls.</p>;
}
