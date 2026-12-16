// DSS Voice mark: a road that turns into a voice wave, in DSS blue and green.
export default function BrandMark({ className = "h-6 w-6" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} role="img" aria-label="DSS Voice">
      <rect width="24" height="24" rx="6" fill="#005696" />
      <path d="M5 16.5 L9 7.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 14.5 V9.5 M15.5 16.5 V7.5 M19 13.5 V10.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <path d="M9 7.5 L12 14.5" stroke="#46A73F" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
