import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { formatTime } from "@/lib/api";
import { actionLabel, changeSummary } from "@/lib/audit";

export default function AuditTable({ entries, showSchool, onMore, hasMore }) {
  return (
    <>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Time</TableHead>
            {showSchool && <TableHead>School</TableHead>}
            <TableHead>Person</TableHead>
            <TableHead>Action</TableHead>
            <TableHead>Change</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries && entries.map((e) => (
            <TableRow key={e.id}>
              <TableCell className="num whitespace-nowrap text-zinc-500">{formatTime(e.at)}</TableCell>
              {showSchool && <TableCell className="whitespace-nowrap">{e.school_name || <span className="text-zinc-400">Platform</span>}</TableCell>}
              <TableCell className="text-zinc-700">{e.user_email || <span className="text-zinc-400">System</span>}</TableCell>
              <TableCell>{actionLabel(e.action)}</TableCell>
              <TableCell className="max-w-md truncate text-zinc-600" title={changeSummary(e)}>{changeSummary(e) || <span className="text-zinc-400">–</span>}</TableCell>
            </TableRow>
          ))}
          {entries && !entries.length && <TableRow className="hover:bg-transparent"><TableCell colSpan={showSchool ? 5 : 4} className="py-10 text-center text-zinc-500">No changes recorded yet.</TableCell></TableRow>}
          {!entries && <TableRow className="hover:bg-transparent"><TableCell colSpan={showSchool ? 5 : 4} className="py-10 text-center text-zinc-500">Loading…</TableCell></TableRow>}
        </TableBody>
      </Table>
      {hasMore && <div className="mt-3 flex justify-center"><Button variant="outline" size="sm" onClick={onMore}>Show older</Button></div>}
    </>
  );
}
