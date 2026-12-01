import { useEffect, useRef, useState } from "react";
import { post, BACKEND_ORIGIN } from "@/lib/api";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import WebCall from "@/components/WebCall";

// The Nicky chat window (/widget/) in a slide-over, running this agent's saved
// settings through Nicky's normal relay. We play the "CRM page" side: hand it a
// short-lived test token, and answer screen questions with "no screen here".
const NO_SCREEN = { error: "This is a test chat outside the CRM, so there is no screen to read or change." };

// Two ways to test: a live OpenAI web call (voice), or the Nicky chat window.
export default function TestAgent({ open, onClose, schoolId, agent, dirty, draft }) {
  const frame = useRef(null);
  const [mode, setMode] = useState("call");

  useEffect(() => {
    if (!open) return;
    function onMessage(e) {
      const win = frame.current && frame.current.contentWindow;
      if (!win || e.source !== win || e.origin !== BACKEND_ORIGIN) return;
      const m = e.data || {};
      if (typeof m.nicky !== "string") return;
      const reply = (o) => win.postMessage({ ...o, nicky: m.nicky, rid: m.rid }, BACKEND_ORIGIN);
      if (m.nicky === "ready") {
        win.postMessage({ nicky: "shell", on: true }, BACKEND_ORIGIN);
        win.postMessage({ nicky: "page", page: { id: "agent-test", title: "Agent test" }, pages: [], actions: [] }, BACKEND_ORIGIN);
        win.postMessage({ nicky: "opened", reason: "user" }, BACKEND_ORIGIN);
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
  }, [open, schoolId, agent && agent.id, mode]);

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-[520px]">
        <SheetHeader>
          <SheetTitle>Test {agent && agent.name}</SheetTitle>
          <SheetDescription>
            Web call: this agent's {dirty ? "current draft" : <>saved version <span className="num">v{agent && agent.version}</span></>}, OpenAI voice and attached knowledge only. Chat: the saved version. Web calls are kept in Calls as tests.
          </SheetDescription>
          <Tabs value={mode} onValueChange={setMode} className="mt-3"><TabsList><TabsTrigger value="call">Web call</TabsTrigger><TabsTrigger value="chat">Chat</TabsTrigger></TabsList></Tabs>
        </SheetHeader>
        {open && agent && mode === "call" && <WebCall key={agent.id + ":" + agent.version} schoolId={schoolId} agent={agent} dirty={dirty} draft={dirty ? draft : null} />}
        {open && agent && mode === "chat" && <>
          {dirty && <p className="mx-5 mt-3 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">You have unsaved changes. Save first to test them.</p>}
          <iframe
            ref={frame}
            key={agent.id + ":" + agent.version}
            title={`Test chat with ${agent.name}`}
            src={BACKEND_ORIGIN + "/widget/?agentName=" + encodeURIComponent(agent.name)}
            allow="microphone; autoplay"
            className="min-h-0 w-full flex-1 border-0"
          />
        </>}
      </SheetContent>
    </Sheet>
  );
}
