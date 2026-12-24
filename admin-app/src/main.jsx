import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./index.css";
import { SessionProvider, RequireAuth, useSession } from "@/lib/session";
import Shell from "@/layout/Shell";
import Login from "@/pages/Login";
import SetPassword from "@/pages/SetPassword";
import Sso from "@/pages/Sso";
import Schools from "@/pages/Schools";
import Audit from "@/pages/Audit";
import PlatformTeam from "@/pages/PlatformTeam";
import Dashboard from "@/pages/Dashboard";
import Settings from "@/pages/Settings";
import Upcoming from "@/pages/Upcoming";
import Agents from "@/pages/Agents";
import AgentEditor from "@/pages/AgentEditor";
import Knowledge from "@/pages/Knowledge";
import PhoneNumbers from "@/pages/PhoneNumbers";
import Calls from "@/pages/Calls";
import Campaigns, { CampaignDetail } from "@/pages/Campaigns";
import Integrations, { ApiReference } from "@/pages/Integrations";
import Analytics from "@/pages/Analytics";
import LiveNow from "@/pages/LiveNow";
import FollowUps from "@/pages/FollowUps";
import Telephony from "@/pages/Telephony";
import FeatureOff from "@/pages/FeatureOff";
import CrmLogs from "@/pages/CrmLogs";
import AgentTemplates from "@/pages/AgentTemplates";
import WebsiteAgent from "@/pages/WebsiteAgent";
import Conductor from "@/pages/Conductor";
import { pageOn } from "@/lib/features";

function Home() {
  const { me } = useSession();
  return <Navigate to={me.schoolId ? "/dashboard" : "/schools"} replace />;
}
function SuperOnly({ children }) {
  const { me } = useSession();
  return me.role === "super_admin" ? children : <Navigate to="/dashboard" replace />;
}
function SchoolOnly({ children, page }) {
  const { me } = useSession();
  if (!me.schoolId) return <Navigate to="/schools" replace />;
  return page && !pageOn(me, page) ? <FeatureOff page={page} /> : children;
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter basename="/app">
      <SessionProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/set-password" element={<SetPassword />} />
          <Route path="/sso" element={<Sso />} />
          <Route element={<RequireAuth><Shell /></RequireAuth>}>
            <Route index element={<Home />} />
            <Route path="schools" element={<SuperOnly><Schools /></SuperOnly>} />
            <Route path="audit" element={<SuperOnly><Audit /></SuperOnly>} />
            <Route path="platform-team" element={<SuperOnly><PlatformTeam /></SuperOnly>} />
            <Route path="dashboard" element={<SchoolOnly><Dashboard /></SchoolOnly>} />
            <Route path="settings" element={<SchoolOnly><Settings /></SchoolOnly>} />
            <Route path="settings/:tab" element={<SchoolOnly><Settings /></SchoolOnly>} />
            <Route path="platform-knowledge" element={<SuperOnly><Knowledge mode="global" /></SuperOnly>} />
            <Route path="agents" element={<SchoolOnly><Agents /></SchoolOnly>} />
            <Route path="agents/:id" element={<SchoolOnly><AgentEditor /></SchoolOnly>} />
            <Route path="knowledge" element={<SchoolOnly><Knowledge /></SchoolOnly>} />
            <Route path="phone-numbers" element={<SchoolOnly page="/phone-numbers"><PhoneNumbers /></SchoolOnly>} />
            <Route path="calls" element={<SchoolOnly><Calls /></SchoolOnly>} />
            <Route path="campaigns" element={<SchoolOnly page="/campaigns"><Campaigns /></SchoolOnly>} />
            <Route path="campaigns/:id" element={<SchoolOnly page="/campaigns"><CampaignDetail /></SchoolOnly>} />
            <Route path="crm-api" element={<SchoolOnly page="/crm-api"><Integrations /></SchoolOnly>} />
            <Route path="crm-api/:tab" element={<SchoolOnly page="/crm-api"><Integrations /></SchoolOnly>} />
            <Route path="website-agent" element={<SchoolOnly page="/website-agent"><WebsiteAgent /></SchoolOnly>} />
            <Route path="api-docs" element={<SchoolOnly page="/api-docs"><ApiReference /></SchoolOnly>} />
            <Route path="conductor" element={<Conductor />} />
            <Route path="conductor/:chatId" element={<Conductor />} />
            <Route path="live" element={<LiveNow />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="analytics/:tab" element={<Analytics />} />
            <Route path="follow-ups" element={<FollowUps />} />
            <Route path="platform-telephony" element={<Telephony />} />
            <Route path="crm-call-logs" element={<CrmLogs />} />
            <Route path="agent-templates" element={<AgentTemplates />} />
            <Route path=":section" element={<SchoolOnly><Upcoming /></SchoolOnly>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SessionProvider>
    </BrowserRouter>
  </React.StrictMode>
);
