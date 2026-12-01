import { useEffect, useState } from "react";
import { get } from "@/lib/api";
import { PageHeader, Problems } from "@/layout/Shell";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import AuditTable from "@/components/AuditTable";

const PAGE = 50;

export default function Audit() {
  const [schools, setSchools] = useState([]);
  const [schoolId, setSchoolId] = useState("all");
  const [entries, setEntries] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => { get("/admin/schools").then((r) => setSchools(r.schools)).catch(setError); }, []);
  const load = async (before) => {
    try {
      const qs = new URLSearchParams({ limit: PAGE });
      if (schoolId !== "all") qs.set("schoolId", schoolId);
      if (before) qs.set("before", before);
      const r = await get("/admin/audit?" + qs);
      setEntries((cur) => (before ? [...(cur || []), ...r.entries] : r.entries));
      setHasMore(r.entries.length === PAGE);
    } catch (e) { setError(e); }
  };
  useEffect(() => { setEntries(null); load(); }, [schoolId]); // eslint-disable-line

  return (
    <div>
      <PageHeader title="Audit Log" description="Who changed what, across all schools.">
        <div className="w-60">
          <Select value={schoolId} onValueChange={setSchoolId}>
            <SelectTrigger aria-label="Filter by school"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All schools</SelectItem>
              {schools.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </PageHeader>
      <Problems error={error} />
      <AuditTable entries={entries} showSchool onMore={() => load(entries[entries.length - 1].id)} hasMore={hasMore} />
    </div>
  );
}
