import { useId } from 'react';

interface AcaraviaLogoProps {
  variant?: 'horizontal' | 'vertical' | 'icon';
  theme?: 'dark' | 'light';
  showSubtitle?: boolean;
  className?: string;
}

/**
 * Custom ACARAVIA aperture-lens + integrated "A" monogram SVG logo.
 * Sharp vector output across all sizes and high contrast on both dark and light surfaces.
 */
export function AcaraviaLogo({
  variant = 'horizontal',
  theme = 'dark',
  showSubtitle = false,
  className = '',
}: AcaraviaLogoProps) {
  const gradId = useId().replace(/:/g, '');
  const textColor = theme === 'dark' ? 'text-white' : 'text-zinc-950';
  const subColor = theme === 'dark' ? 'text-zinc-400' : 'text-zinc-600';
  const cutout = theme === 'dark' ? '#070709' : '#FFFFFF';

  const IconMark = ({ size = 32 }: { size?: number }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#06B6D4" />
          <stop offset="35%" stopColor="#3B82F6" />
          <stop offset="70%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>
      </defs>
      {/* Outer camera aperture ring */}
      <circle cx="32" cy="32" r="27" stroke={`url(#${gradId})`} strokeWidth="2.5" />
      {/* Subtle aperture blade ticks */}
      <path
        d="M32 5V11.5M59 32H52.5M32 59V52.5M5 32H11.5"
        stroke={`url(#${gradId})`}
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Diagonal shutter accents */}
      <path
        d="M12.9 12.9L17.4 17.4M51.1 12.9L46.6 17.4M51.1 51.1L46.6 46.6M12.9 51.1L17.4 46.6"
        stroke={`url(#${gradId})`}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.4"
      />
      {/* Integrated creative "A" aperture mark */}
      <path d="M32 13L47.5 47H40.3L32 28.2L23.7 47H16.5L32 13Z" fill={`url(#${gradId})`} />
      {/* Aperture iris crossbar */}
      <path d="M23.5 39H40.5" stroke={cutout} strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="32" cy="39" r="3" fill={`url(#${gradId})`} />
    </svg>
  );

  if (variant === 'icon') {
    return (
      <span className={`inline-flex items-center justify-center ${className}`}>
        <IconMark size={36} />
      </span>
    );
  }

  if (variant === 'vertical') {
    return (
      <span className={`inline-flex flex-col items-center gap-2.5 text-center ${className}`}>
        <IconMark size={48} />
        <span className="flex flex-col items-center leading-none">
          <span className={`font-display text-xl font-bold tracking-[0.2em] ${textColor}`}>
            ACARAVIA
          </span>
          {showSubtitle && (
            <span className={`mt-1.5 text-[11px] font-medium tracking-[0.08em] ${subColor}`}>
              Photography &amp; Videography Studio
            </span>
          )}
        </span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <IconMark size={30} />
      <span className="flex flex-col leading-none">
        <span className={`font-display text-base sm:text-[17px] font-bold tracking-[0.18em] ${textColor}`}>
          ACARAVIA
        </span>
        {showSubtitle && (
          <span className={`mt-1 text-[10px] font-medium tracking-[0.06em] ${subColor}`}>
            Photography &amp; Videography Studio
          </span>
        )}
      </span>
    </span>
  );
}
