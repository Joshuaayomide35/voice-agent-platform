import { cn } from "@/lib/utils";

// Status pill: semantic colour with a dot and a label (never colour alone).
// green = active / connected / sent, amber = warning / paused, red = needs attention / error,
// blue = information / in progress, neutral = off / ended.
const PILL = {
  green: "bg-green-50 text-green-800 border-green-200",
  red: "bg-red-50 text-red-800 border-red-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  blue: "bg-sky-50 text-sky-800 border-sky-200",
  neutral: "bg-zinc-50 text-zinc-700 border-zinc-200",
};
const DOTS = { green: "bg-success", red: "bg-danger", amber: "bg-warning", blue: "bg-sky-500", neutral: "bg-zinc-400" };

export function Status({ tone = "neutral", children, className }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium", PILL[tone] || PILL.neutral, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", DOTS[tone] || DOTS.neutral)} />
      {children}
    </span>
  );
}

// Small label. tone: grey (default), or a category colour (agent mode, step type).
const TAG = {
  zinc: "bg-zinc-100 text-zinc-700",
  brand: "bg-brand-50 text-brand-800",
  blue: "bg-blue-50 text-blue-700",
  violet: "bg-violet-50 text-violet-700",
};
export function Tag({ children, className, tone = "zinc" }) {
  return <span className={cn("inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs", TAG[tone] || TAG.zinc, className)}>{children}</span>;
}
