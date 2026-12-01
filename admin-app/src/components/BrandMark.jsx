// Voice Agents mark: a road that turns into a voice wave, in brand green.
export default function BrandMark({ className = "h-6 w-6" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} role="img" aria-label="Voice Agents">
      <rect width="24" height="24" rx="6" fill="#167248" />
      <path d="M5 16.5 L9 7.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 14.5 V9.5 M15.5 16.5 V7.5 M19 13.5 V10.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <path d="M9 7.5 L12 14.5" stroke="#A8D8BC" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
