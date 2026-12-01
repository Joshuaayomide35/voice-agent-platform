import { cn } from "@/lib/utils";

// Status pill: the only place semantic colors appear (DESIGN.md).
const TONES = {
  green: "text-success",
  red: "text-danger",
  amber: "text-warning",
  neutral: "text-zinc-500",
};
const DOTS = { green: "bg-success", red: "bg-danger", amber: "bg-warning", neutral: "bg-zinc-400" };

export function Status({ tone = "neutral", children, className }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm", className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", DOTS[tone])} />
      <span className={TONES[tone] === "text-zinc-500" ? "text-zinc-600" : "text-zinc-900"}>{children}</span>
    </span>
  );
}

// Grey tag, like Retell's "Single Prompt" chip.
export function Tag({ children, className }) {
  return <span className={cn("inline-flex items-center rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-700", className)}>{children}</span>;
}
