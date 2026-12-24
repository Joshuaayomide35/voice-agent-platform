import { NavLink, Link, Outlet, useNavigate, useMatch } from "react-router-dom";
import BrandMark from "@/components/BrandMark";
import {
  Bot, BookOpen, Phone, Megaphone, History, Radio, LineChart, Plug, Settings as SettingsIcon,
  Building2, ScrollText, Users, LayoutGrid, LogOut, EyeOff, ChevronsUpDown, Library, Inbox, PhoneCall, Send, LayoutTemplate, Globe, Sparkles } from "lucide-react";
import { useSession, ROLE_LABEL } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { pageOn, pageHiddenFromSchool } from "@/lib/features";

const SCHOOL_NAV = [
  { group: null, items: [{ to: "/dashboard", label: "Home", icon: LayoutGrid }, { to: "/conductor", label: "Conductor", icon: Sparkles, writers: true }] },
  { group: "Build", items: [{ to: "/agents", label: "Agents", icon: Bot }, { to: "/knowledge", label: "Knowledge Base", icon: BookOpen }] },
  { group: "Deploy", items: [{ to: "/phone-numbers", label: "Phone Numbers", icon: Phone }, { to: "/campaigns", label: "Dialer", icon: Megaphone }, { to: "/website-agent", label: "Website Agent", icon: Globe }] },
  { group: "Data", items: [{ to: "/calls", label: "Calls", icon: History }] },
  { group: "Monitor", items: [{ to: "/live", label: "Live Now", icon: Radio }, { to: "/analytics", label: "Analytics", icon: LineChart }] },
  { group: "System", items: [{ to: "/crm-api", label: "CRM & API", icon: Plug }, { to: "/settings", label: "Settings", icon: SettingsIcon }] },
];
// Platform admins outside a school: reports across every school.
const PLATFORM_MONITOR = { group: "Monitor", items: [{ to: "/live", label: "Live Now", icon: Radio }, { to: "/analytics", label: "Analytics", icon: LineChart }, { to: "/follow-ups", label: "Follow-ups", icon: Inbox }] };
const PLATFORM_NAV = { group: "Platform", items: [{ to: "/conductor", label: "Conductor", icon: Sparkles, noSchool: true }, { to: "/schools", label: "Schools", icon: Building2 }, { to: "/platform-knowledge", label: "Platform Library", icon: Library }, { to: "/platform-telephony", label: "Telephony", icon: PhoneCall }, { to: "/crm-call-logs", label: "CRM Call Logs", icon: Send }, { to: "/agent-templates", label: "Agent Templates", icon: LayoutTemplate }, { to: "/audit", label: "Audit Log", icon: ScrollText }, { to: "/platform-team", label: "Platform Team", icon: Users }] };

function NavItem({ to, label, icon: Icon, hidden }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => cn(
        "flex h-8 items-center gap-2.5 rounded-md px-2.5 text-sm text-zinc-700 hover:bg-zinc-100",
        isActive && "bg-brand-50 text-brand-800 font-medium hover:bg-brand-50"
      )}
    >
      {({ isActive }) => <><Icon className={cn("h-4 w-4", isActive ? "text-brand-600" : "text-zinc-500")} />{label}{hidden && <EyeOff className="ml-auto h-3.5 w-3.5 shrink-0 text-zinc-400" aria-label="Hidden from this school" title="Turned off for this school. Only platform admins see this." />}</>}
    </NavLink>
  );
}

export default function Shell() {
  const { me, logout, exitView } = useSession();
  const nav = useNavigate();
  const isSuper = me.role === "super_admin";
  const schoolNav = SCHOOL_NAV.map((g) => ({ ...g, items: g.items.filter((it) => pageOn(me, it.to) && (!it.writers || me.role !== "school_staff")).map((it) => ({ ...it, hidden: isSuper && pageHiddenFromSchool(me, it.to) })) })).filter((g) => g.items.length);
  const groups = [...(me.schoolId ? schoolNav : []), ...(isSuper && !me.schoolId ? [PLATFORM_MONITOR] : []), ...(isSuper ? [{ ...PLATFORM_NAV, items: PLATFORM_NAV.items.filter((it) => !it.noSchool || !me.schoolId) }] : [])];
  const editor = useMatch("/agents/:id"); const conductorPage = useMatch("/conductor/*");
  const fullBleed = editor || conductorPage; // the agent editor and Conductor use the whole area

  return (
    <div className="flex h-full flex-col">
      {me.actingSchoolId && (
        <div className="flex h-9 shrink-0 items-center justify-between bg-warning px-4 text-sm text-white">
          <span>Viewing as: <span className="font-medium">{me.school && me.school.name}</span></span>
          <button className="rounded px-2 py-0.5 font-medium hover:bg-white/15 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white" onClick={async () => { await exitView(); nav("/schools"); }}>
            Exit view
          </button>
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-[220px] shrink-0 flex-col border-r border-zinc-200 bg-zinc-50 md:flex">
          <div className="flex h-12 items-center gap-2 px-4">
            <BrandMark size="sm" />
          </div>
          <div className="mx-3 mb-2 rounded-md border border-zinc-200 bg-white px-3 py-2">
            <div className="text-xs text-zinc-500">{me.schoolId ? "School" : "Workspace"}</div>
            <div className="truncate text-sm font-medium">{me.school ? me.school.name : "All schools"}</div>
          </div>
          <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-2">
            {groups.map((g, i) => (
              <div key={i} className="space-y-0.5">
                {g.group && <div className="px-2.5 pb-1 text-xs text-zinc-500">{g.group}</div>}
                {g.items.map((it) => <NavItem key={it.to} {...it} />)}
              </div>
            ))}
          </nav>
          <div className="border-t border-zinc-200 p-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex w-full items-center gap-2 rounded-md border border-zinc-200 bg-white px-2.5 py-2 text-left hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-900">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-xs font-medium text-zinc-700">{(me.user.name || me.user.email).slice(0, 1).toUpperCase()}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{me.user.name || me.user.email}</span>
                    <span className="block truncate text-xs text-zinc-500">{ROLE_LABEL[me.role]}</span>
                  </span>
                  <ChevronsUpDown className="h-4 w-4 text-zinc-500" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-[196px]">
                <div className="px-2 py-1.5 text-xs text-zinc-500 truncate">{me.user.email}</div>
                <DropdownMenuItem onSelect={async () => { await logout(); nav("/login"); }}><LogOut className="h-4 w-4 text-zinc-500" />Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </aside>
        <main className={cn("min-w-0 flex-1", fullBleed ? "flex flex-col overflow-hidden" : "overflow-y-auto")}>
          <MinutesNotice me={me} />
          <MobileBar groups={groups} />
          {fullBleed ? <div className="min-h-0 flex-1 overflow-y-auto lg:overflow-hidden"><Outlet /></div> : <div className="px-6 py-5"><Outlet /></div>}
        </main>
      </div>
    </div>
  );
}

// Phones and narrow windows: the sidebar becomes a row of links.
function MobileBar({ groups }) {
  const { logout } = useSession();
  const nav = useNavigate();
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-zinc-200 bg-zinc-50 px-3 py-2 md:hidden">
      {groups.flatMap((g) => g.items).map((it) => (
        <NavLink key={it.to} to={it.to} className={({ isActive }) => cn("whitespace-nowrap rounded-md px-2.5 py-1 text-sm text-zinc-700", isActive && "bg-brand-50 text-brand-800")}>{it.label}</NavLink>
      ))}
      <button onClick={async () => { await logout(); nav("/login"); }} className="whitespace-nowrap rounded-md px-2.5 py-1 text-sm text-zinc-500">Sign out</button>
    </div>
  );
}

export function PageHeader({ title, description, children }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-zinc-500">{description}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}

export function Problems({ error }) {
  if (!error) return null;
  const list = error.problems && error.problems.length ? error.problems : [error.message];
  return <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{list.map((p, i) => <div key={i}>{p}</div>)}</div>;
}

export { Button };

// A school with prepaid minutes that are low or used up sees it on every page.
function MinutesNotice({ me }) {
  const s = me && me.school;
  if (!s || !s.minutes_enabled) return null;
  const bal = Number(s.minutes_balance), low = Number(s.minutes_low_alert);
  if (bal > low) return null;
  const empty = bal <= 0;
  return (
    <div role="status" className={cn("border-b px-6 py-2 text-sm", empty ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-800")}>
      {empty ? "Your call minutes are used up, so new calls aren't answered. " : `Only ${Math.max(0, Math.floor(bal))} call minutes left. `}
      {me.role === "super_admin" ? "Add minutes in Schools." : "Contact your platform admin to add more."}
      {" "}<Link to="/settings/minutes" className="font-medium underline underline-offset-2">See minutes</Link>
    </div>
  );
}
