import { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { post } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Problems } from "@/layout/Shell";
import { AuthFrame } from "./Login";

// The CRM opens /app/sso#token=<signed RS256 login token>.
// The token sits after "#", so it never reaches server logs.
export default function Sso() {
  const nav = useNavigate();
  const { reload } = useSession();
  const [error, setError] = useState(null);
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token") || "";
    history.replaceState(null, "", window.location.pathname);
    (async () => {
      try {
        if (!token) throw { problems: ["The sign-in link from your CRM is incomplete. Open it again from the CRM."] };
        await post("/auth/sso", { token });
        await reload();
        nav("/", { replace: true });
      } catch (err) { setError(err); }
    })();
  }, [nav, reload]);

  if (!error) return <AuthFrame title="Signing you in" description="Checking your login from the CRM." />;
  return (
    <AuthFrame title="Couldn't sign you in">
      <Problems error={error} />
      <p className="mt-4 text-sm text-zinc-600">You can also <Link to="/login" className="underline">sign in with email</Link>.</p>
    </AuthFrame>
  );
}
