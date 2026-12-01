import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { timeZones } from "@/lib/options";

export default function TimeZoneSelect({ value, onChange, id, disabled }) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id={id}><SelectValue placeholder="Pick a time zone" /></SelectTrigger>
      <SelectContent>{timeZones().map((z) => <SelectItem key={z} value={z}>{z.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
    </Select>
  );
}
