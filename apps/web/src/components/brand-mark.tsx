export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`brand-logo ${className}`.trim()}
      viewBox="0 0 64 64"
      width="64"
      height="64"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="64" height="64" rx="16" fill="#163246" />
      <rect x="10" y="12" width="19" height="40" rx="3" fill="#f4f8fa" />
      <rect x="35" y="12" width="19" height="40" rx="3" fill="#d7eef1" />
      <rect x="14" y="18" width="11" height="2.2" rx="1.1" fill="#102433" />
      <rect x="14" y="24" width="11" height="2.2" rx="1.1" fill="#4d6270" />
      <rect x="14" y="30" width="8" height="2.2" rx="1.1" fill="#4d6270" />
      <rect x="39" y="18" width="11" height="2.2" rx="1.1" fill="#102433" />
      <rect x="39" y="24" width="9" height="2.2" rx="1.1" fill="#1d6a78" />
      <rect x="39" y="30" width="11" height="2.2" rx="1.1" fill="#1d6a78" />
      <rect x="14" y="42" width="36" height="3" rx="1.5" fill="#7ec8d1" />
    </svg>
  );
}
