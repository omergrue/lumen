export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" role="img" aria-label="Lumen logo">
      <rect width="32" height="32" rx="7" fill="var(--logo-bg)" />
      <path
        d="M10 8v12.5A2.5 2.5 0 0 0 12.5 23H22"
        fill="none"
        stroke="var(--logo-fg)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="22" cy="10" r="2.5" fill="var(--logo-fg)" />
    </svg>
  );
}
