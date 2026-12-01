import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { post } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Problems } from "@/layout/Shell";
import { AuthFrame } from "./Login";

// Opened from an invite or reset link: /app/set-password#token=...
export default function SetPassword() {
  const nav = useNavigate();
  const { reload } = useSession();
  const token = new URLSearchParams(window.location.hash.slice(1)).get("token") || "";
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(e) {
    e.preventDefault();
    if (pw !== pw2) { setError({ problems: ["The two passwords don't match."] }); return; }
    setBusy(true); setError(null);
    try {
      await post("/auth/set-password", { token, password: pw });
      history.replaceState(null, "", window.location.pathname); // drop the token from the address bar
      await reload();
      nav("/", { replace: true });
    } catch (err) { setError(err); } finally { setBusy(false); }
  }

  if (!token) return <AuthFrame title="Link not complete" description="This link is missing its code. Open the full link from your invite or reset message." />;
  return (
    <AuthFrame title="Set your password" description="At least 10 characters. You'll be signed in right after.">
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="pw">New password</Label>
          <Input id="pw" type="password" autoComplete="new-password" minLength={10} required value={pw} onChange={(e) => setPw(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pw2">Repeat password</Label>
          <Input id="pw2" type="password" autoComplete="new-password" minLength={10} required value={pw2} onChange={(e) => setPw2(e.target.value)} />
        </div>
        <Problems error={error} />
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Saving…" : "Set password"}</Button>
      </form>
    </AuthFrame>
  );
}
