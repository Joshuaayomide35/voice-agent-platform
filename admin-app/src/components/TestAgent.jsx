import { useEffect, useRef } from "react";
import { post } from "@/lib/api";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";

// The Nicky chat window (/widget/) in a slide-over, running this agent's saved
// settings through Nicky's normal relay. We play the "CRM page" side: hand it a
// short-lived test token, and answer screen questions with "no screen here".
const NO_SCREEN = { error: "This is a test chat outside the CRM, so there is no screen to read or change." };

export default function TestAgent({ open, onClose, schoolId, agent, dirty }) {
  const frame = useRef(null);

  useEffect(() => {
    if (!open) return;
    function onMessage(e) {
      const win = frame.current && frame.current.contentWindow;
      if (!win || e.source !== win || e.origin !== window.location.origin) return;
      const m = e.data || {};
      if (typeof m.nicky !== "string") return;
      const reply = (o) => win.postMessage({ ...o, nicky: m.nicky, rid: m.rid }, window.location.origin);
      if (m.nicky === "ready") {
        win.postMessage({ nicky: "shell", on: true }, window.location.origin);
        win.postMessage({ nicky: "page", page: { id: "agent-test", title: "Agent test" }, pages: [], actions: [] }, window.location.origin);
        win.postMessage({ nicky: "opened", reason: "user" }, window.location.origin);
        return;
      }
      if (m.nicky === "token") {
        post(`/schools/${schoolId}/agents/${agent.id}/test-token`)
          .then((r) => reply({ token: r.token }))
          .catch((err) => reply({ error: err.message }));
        return;
      }
      if (m.rid) reply(m.nicky === "scan" ? { result: { note: NO_SCREEN.error, fields: [] } } : { result: NO_SCREEN });
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [open, schoolId, agent && agent.id]);

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-[440px]">
        <SheetHeader>
          <SheetTitle>Test {agent && agent.name}</SheetTitle>
          <SheetDescription>
            Talks with the saved version <span className="num">v{agent && agent.version}</span>, its voice and its knowledge. Test chats aren't saved.
          </SheetDescription>
          {dirty && <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">You have unsaved changes. Save first to test them.</p>}
        </SheetHeader>
        {open && agent && (
          <iframe
            ref={frame}
            key={agent.id + ":" + agent.version}
            title={`Test chat with ${agent.name}`}
            src={"/widget/?agentName=" + encodeURIComponent(agent.name)}
            allow="microphone; autoplay"
            className="min-h-0 w-full flex-1 border-0"
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
