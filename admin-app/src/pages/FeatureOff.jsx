import { Link } from "react-router-dom";
import { PageHeader } from "@/layout/Shell";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/session";
import { PAGE_NEEDS, featureLabel } from "@/lib/features";

const TITLE = { "/website-agent": "Website Agent", "/phone-numbers": "Phone Numbers", "/campaigns": "Campaigns", "/crm-api": "CRM & API", "/api-docs": "API Docs" };

// Shown when someone opens a page whose switch is off for their school.
export default function FeatureOff({ page }) {
  const { me } = useSession();
  const labels = (PAGE_NEEDS[page] || []).map(featureLabel);
  const names = labels.join(" and ");
  const plural = labels.length > 1 || /s$| and /.test(names);
  return (
    <div>
      <PageHeader title={TITLE[page] || "Not available"} />
      <div className="rounded-md border border-zinc-200 bg-white px-5 py-8">
        <p className="text-sm font-medium text-zinc-900">{names} {plural ? "are" : "is"} turned off for {me.school ? me.school.name : "this school"}.</p>
        <p className="mt-1 text-sm text-zinc-500">The platform admin turns this on in Schools. Until then it stays hidden here and the school can't use it.</p>
        <Button asChild variant="outline" className="mt-4"><Link to="/dashboard">Go to Home</Link></Button>
      </div>
    </div>
  );
}
