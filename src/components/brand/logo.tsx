/**
 * ABC Co's brand mark: a phone inside a circular "renew" arrow (trade in → reuse). Drawn as inline SVG so it
 * follows the theme colours. The same shape is the favicon (src/app/icon.svg).
 */
export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="11" className="fill-primary" />
      {/* renew arrow: an open circle with an arrowhead */}
      <path
        d="M30.5 15.5A11.5 11.5 0 1 0 31 24"
        fill="none"
        className="stroke-primary-foreground"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M31.8 10.8l-.9 5.6-5.4-1.6"
        fill="none"
        className="stroke-primary-foreground"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* phone */}
      <rect x="15.2" y="11.5" width="9.6" height="17" rx="2.2" className="fill-primary-foreground" />
      <rect x="16.8" y="13.6" width="6.4" height="11.4" rx="0.8" className="fill-primary" />
      <circle cx="20" cy="26.6" r="0.9" className="fill-primary" />
    </svg>
  );
}

/** Mark + wordmark. The visible text "ABC Co" is the link's accessible name. */
export function Logo({ tagline = false, inverse = false }: { tagline?: boolean; inverse?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={34} />
      <span className="leading-none">
        <span
          className={`font-sans block text-lg font-extrabold tracking-tight ${inverse ? "text-primary-foreground" : "text-foreground"}`}
        >
          ABC <span className={inverse ? "text-primary-foreground" : "text-primary"}>Co</span>
        </span>
        {tagline ? (
          <span
            className={`mt-1 block text-[11px] font-medium ${inverse ? "text-primary-foreground" : "text-muted-foreground"}`}
          >
            Phone trade-in, made simple
          </span>
        ) : null}
      </span>
    </span>
  );
}
