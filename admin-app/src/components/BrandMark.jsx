import dssLogo from "@/assets/dss-logo.png";

// DSS Voice lockup: the DrivingSchoolSoftware.com logo (the client's own file) with the product name beside it.
// size "sm" for the sidebar, "md" for sign-in pages.
export default function BrandMark({ size = "sm" }) {
  const h = size === "md" ? "h-7" : "h-[22px]";
  return (
    <span className="inline-flex items-center gap-2.5">
      <img src={dssLogo} alt="DrivingSchoolSoftware.com" className={h + " w-auto select-none"} draggable="false" />
      <span className="h-4 w-px bg-zinc-300" aria-hidden="true" />
      <span className={(size === "md" ? "text-base" : "text-sm") + " font-semibold text-brand-600"}>Voice</span>
    </span>
  );
}
