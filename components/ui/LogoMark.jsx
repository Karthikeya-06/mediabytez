// mediabytez logo mark — a rounded "byte tile" with a geometric m and a byte dot.
// Gradient uses the theme's neon tokens (with fixed fallbacks) so it adapts to light/dark.
export default function LogoMark({ className = "w-7 h-7", rounded = 15 }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="mediabytez">
      <defs>
        <linearGradient id="mbzGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--neon-1, #ff4d97)" />
          <stop offset="0.55" stopColor="var(--neon-2, #b45cff)" />
          <stop offset="1" stopColor="var(--neon-3, #42b4ff)" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx={rounded} fill="url(#mbzGrad)" />
      <path
        d="M20 42 V33 a6 6 0 0 1 12 0 V42 M32 33 a6 6 0 0 1 12 0 V42"
        fill="none"
        stroke="#fff"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="47.5" cy="19" r="3.1" fill="#fff" />
    </svg>
  );
}
