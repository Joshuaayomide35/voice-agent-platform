import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { get, post, del } from "@/lib/api";

const Ctx = createContext(null);

export function SessionProvider({ children }) {
  const [state, setState] = useState({ loading: true, me: null });
  const reload = useCallback(async () => {
    try { const me = await get("/auth/me"); setState({ loading: false, me }); return me; }
    catch (_) { setState({ loading: false, me: null }); return null; }
  }, []);
  useEffect(() => { reload(); }, [reload]);
  const logout = async () => { try { await post("/auth/logout"); } catch (_) {} setState({ loading: false, me: null }); };
  const viewAs = async (schoolId) => { await post("/admin/view-as", { schoolId }); return reload(); };
  const exitView = async () => { await del("/admin/view-as"); return reload(); };
  return <Ctx.Provider value={{ ...state, reload, logout, viewAs, exitView }}>{children}</Ctx.Provider>;
}

export const useSession = () => useContext(Ctx);

export function RequireAuth({ children }) {
  const { loading, me } = useSession();
  const loc = useLocation();
  if (loading) return <div className="p-6 text-sm text-zinc-500">Loading…</div>;
  if (!me) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return children;
}

export const ROLE_LABEL = { super_admin: "Platform admin", school_admin: "Admin", school_staff: "Staff (view only)" };
export const canWrite = (me) => me && (me.role === "super_admin" || me.role === "school_admin");
