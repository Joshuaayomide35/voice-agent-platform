import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

// Shows a one-time invite or reset link to pass on (until email sending is set up).
export default function InviteLink({ invite, email, onClose }) {
  const [copied, setCopied] = useState(false);
  if (!invite) return null;
  const copy = async () => { try { await navigator.clipboard.writeText(invite.link); setCopied(true); } catch (_) {} };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogTitle>{invite.emailed ? "Link sent" : "Send this link"}</DialogTitle>
        <DialogDescription>
          {invite.emailed ? `We emailed a link to ${email}. You can also copy it here.` : `Send this link to ${email}. It works once and expires in ${invite.expiresInHours} hours.`}
        </DialogDescription>
        <div className="flex items-center gap-2">
          <code className="num min-w-0 flex-1 truncate rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-xs">{invite.link}</code>
          <Button variant="outline" size="sm" onClick={copy}>{copied ? <Check /> : <Copy />}{copied ? "Copied" : "Copy"}</Button>
        </div>
        <div className="flex justify-end"><Button onClick={onClose}>Done</Button></div>
      </DialogContent>
    </Dialog>
  );
}
