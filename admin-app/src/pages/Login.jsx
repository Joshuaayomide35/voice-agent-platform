import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { post } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Problems } from "@/layout/Shell";

export function AuthFrame({ title, description, children }) {
  return (
    <div className="flex min-h-full items-center justify-center bg-zinc-50 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded bg-zinc-900 text-xs font-semibold text-white">VA</span>
          <span className="text-sm font-semibold">Voice Agents</span>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white p-6">
          <h1 className="text-lg font-semibold">{title}</h1>
          {description && <p className="mt-1 text-sm text-zinc-500">{description}</p>}
          <div className="mt-5">{children}</div>
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  const nav = useNavigate();
  const loc = useLocation();
  const { reload } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [forgot, setForgot] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      await post("/auth/login", { email, password });
      await reload();
      nav(loc.state && loc.state.from ? loc.state.from : "/", { replace: true });
    } catch (err) { setError(err); } finally { setBusy(false); }
  }
  async function sendReset() {
    setError(null);
    if (!email) { setError({ problems: ["Enter your email first."] }); return; }
    try { const r = await post("/auth/forgot", { email }); setForgot(r.message); } catch (err) { setError(err); }
  }

  return (
    <AuthFrame title="Sign in" description="Use your work email. If your school uses the CRM, open this console from the CRM instead.">
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <button type="button" onClick={sendReset} className="text-xs text-zinc-500 hover:text-zinc-900 hover:underline">Forgot password?</button>
          </div>
          <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Problems error={error} />
        {forgot && <p className="text-sm text-zinc-600">{forgot}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
      </form>
    </AuthFrame>
  );
}
