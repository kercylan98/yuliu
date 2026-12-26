import { useId } from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'h-7 w-7 rounded-[9px]',
  md: 'h-8 w-8 rounded-[10px]',
  lg: 'h-10 w-10 rounded-xl',
};

/**
 * Language-agnostic geometric brand mark for Yuliu (预流):
 * A luminous ascending cashflow trajectory over a subtle safety floor,
 * culminating in a foresight beacon dot. Works identically across all 5 locales & light/dark themes.
 */
export function BrandMark({ size = 'sm', className = '' }: BrandMarkProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `bm-bg-${uid}`;
  const strokeId = `bm-st-${uid}`;
  const fillId = `bm-fl-${uid}`;

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden shadow-xs ring-1 ring-black/10 dark:ring-white/15 ${SIZE_MAP[size]} ${className}`}
    >
      <svg viewBox="0 0 40 40" className="h-full w-full">
        <defs>
          <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#132026" />
            <stop offset="55%" stopColor="#0E151B" />
            <stop offset="100%" stopColor="#171728" />
          </linearGradient>
          <linearGradient id={strokeId} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#2DD4BF" />
            <stop offset="60%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#A5B4FC" />
          </linearGradient>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width="40" height="40" fill={`url(#${bgId})`} />

        {/* Subtle safety-floor horizon */}
        <line
          x1="7"
          y1="29.5"
          x2="33"
          y2="29.5"
          stroke="#2DD4BF"
          strokeOpacity="0.28"
          strokeWidth="1.2"
          strokeDasharray="2.5 2.5"
          strokeLinecap="round"
        />

        {/* Soft glowing area under the cashflow curve */}
        <path
          d="M 7.5 26.5 C 12.5 26.5, 14.5 21, 18.5 22.5 C 22.5 24, 25 14.5, 31.5 11.5 L 31.5 29.5 L 7.5 29.5 Z"
          fill={`url(#${fillId})`}
        />

        {/* Crisp ascending cashflow trajectory */}
        <path
          d="M 7.5 26.5 C 12.5 26.5, 14.5 21, 18.5 22.5 C 22.5 24, 25 14.5, 31.5 11.5"
          fill="none"
          stroke={`url(#${strokeId})`}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Foresight apex beacon */}
        <circle cx="31.5" cy="11.5" r="4.5" fill="#2DD4BF" fillOpacity="0.24" />
        <circle cx="31.5" cy="11.5" r="2.2" fill="#F8FAFC" />
      </svg>
    </span>
  );
}
