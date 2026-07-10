import { clsx } from "@/lib/format";

/**
 * Traders Lens — monochrome brand mark.
 * Concentric lens rings + aperture blades + subtle focus tick (clarity / edge).
 */
export function LogoMark({
  className,
  size = 28,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      {/* Outer lens bezel */}
      <circle cx="16" cy="16" r="14.5" stroke="currentColor" strokeWidth="1.5" />
      {/* Mid ring */}
      <circle cx="16" cy="16" r="10.5" stroke="currentColor" strokeWidth="1.15" opacity="0.55" />
      {/* Aperture / iris hexagon */}
      <path
        d="M16 8.2 L22.2 11.8 L22.2 20.2 L16 23.8 L9.8 20.2 L9.8 11.8 Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
        opacity="0.9"
      />
      {/* Inner glass */}
      <circle cx="16" cy="16" r="4.2" fill="currentColor" />
      {/* Specular highlight on glass (matches inverted tile background) */}
      <circle cx="14.4" cy="14.4" r="1.15" fill="var(--text)" opacity="0.9" />
      {/* Focus tick — bottom right, like a viewfinder */}
      <path
        d="M24.5 24.5 L27.2 27.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LogoWordmark({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <span className={clsx("flex items-center gap-2 min-w-0", className)}>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-[var(--text)] text-[var(--text-inverse)]">
        <LogoMark size={18} />
      </span>
      <span className="font-semibold tracking-tight text-[0.95rem] truncate">
        {compact ? (
          "Traders Lens"
        ) : (
          <>
            Traders{" "}
            <span className="font-medium text-[var(--text-secondary)]">Lens</span>
          </>
        )}
      </span>
    </span>
  );
}
