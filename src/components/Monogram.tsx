import type { SVGProps } from 'react';

export interface MonogramProps extends Omit<SVGProps<SVGSVGElement>, 'width' | 'height'> {
  size?: number;
  className?: string;
  decorative?: boolean;
}

/**
 * Geometric OBA monogram mark for Oussama Ben Allal (oussportfol.cv).
 * Precision hairline construction aligned to a 64x64 drafting grid.
 */
export function Monogram({
  size = 36,
  className,
  decorative = false,
  ...rest
}: MonogramProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : 'OBA — Oussama Ben Allal monogram'}
      aria-hidden={decorative ? true : undefined}
      {...rest}
    >
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="10"
        fill="var(--bg-surface)"
        stroke="var(--border-strong)"
        strokeWidth="2"
      />
      {/* Drafting baseline */}
      <line
        x1="10"
        y1="48"
        x2="54"
        y2="48"
        stroke="var(--border-subtle)"
        strokeWidth="1.5"
      />
      {/* O */}
      <rect
        x="10"
        y="17.5"
        width="12"
        height="22"
        rx="6"
        stroke="var(--text-primary)"
        strokeWidth="2.6"
      />
      {/* B */}
      <path
        d="M27.5 17.5H34.5C37.26 17.5 39.2 19.22 39.2 21.8C39.2 23.9 37.8 25.35 35.9 25.8C38.2 26.25 39.8 27.9 39.8 30.35C39.8 33.25 37.6 35.2 34.4 35.2H27.5V17.5Z"
        stroke="var(--text-primary)"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <line
        x1="27.5"
        y1="26"
        x2="35.6"
        y2="26"
        stroke="var(--text-primary)"
        strokeWidth="2.4"
      />
      {/* A */}
      <path
        d="M44 39.5L49.5 18L55 39.5"
        stroke="var(--text-primary)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="46"
        y1="33"
        x2="53"
        y2="33"
        stroke="var(--text-primary)"
        strokeWidth="2.4"
      />
      {/* Calibration dots: Autonomy / AI / Security */}
      <circle cx="13" cy="54" r="2.2" fill="var(--accent-orange)" />
      <circle cx="21" cy="54" r="2.2" fill="var(--accent-blue)" />
      <circle cx="29" cy="54" r="2.2" fill="var(--accent-teal)" />
    </svg>
  );
}
