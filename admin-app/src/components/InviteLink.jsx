import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

// After an invite or reset: says whether the email went out, with the link as a backup.
export default function InviteLink({ invite, email, onClose }) {
  const [copied, setCopied] = useState(false);
  if (!invite) return null;
  const copy = async () => { try { await navigator.clipboard.writeText(invite.link); setCopied(true); } catch (_) {} };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="grid-cols-[minmax(0,1fr)]">
        <DialogTitle>{invite.emailed ? "Invite sent" : "Email not sent"}</DialogTitle>
        <DialogDescription>
          {invite.emailed
            ? `We emailed ${email} a link to set their password. It works once and expires in ${invite.expiresInHours} hours.`
            : `${invite.emailError || "The email couldn't be sent."} The link works once and expires in ${invite.expiresInHours} hours.`}
        </DialogDescription>
        {invite.emailed && <p className="text-xs text-zinc-500">If it doesn't arrive, ask them to check spam, or copy the link and send it yourself.</p>}
        <div className="flex min-w-0 items-center gap-2">
          <code className="num min-w-0 flex-1 truncate rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-xs">{invite.link}</code>
          <Button variant="outline" size="sm" onClick={copy}>{copied ? <Check /> : <Copy />}{copied ? "Copied" : "Copy"}</Button>
        </div>
        <div className="flex justify-end"><Button onClick={onClose}>Done</Button></div>
      </DialogContent>
    </Dialog>
  );
}
