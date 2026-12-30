import React, { useId } from 'react';

export type VartenoraLogoSize = 'xs' | 'sm' | 'md' | 'lg';

interface VartenoraLogoProps {
  variant?: 'full' | 'compact' | 'white' | 'emblem';
  size?: VartenoraLogoSize;
  className?: string;
  showTagline?: boolean;
}

const SIZE_CONFIG: Record<
  VartenoraLogoSize,
  {
    gap: string;
    emblem: string;
    title: string;
    tracking: string;
    iris: string;
    pupil: string;
    glint: string;
    subtitle: string;
    subtitleGap: string;
    line: string;
    tagline: string;
  }
> = {
  xs: {
    gap: 'gap-1.5',
    emblem: 'h-7 w-7',
    title: 'text-[13px]',
    tracking: '0.04em',
    iris: 'h-[5px] w-[5px]',
    pupil: 'h-[2px] w-[2px]',
    glint: 'h-[1px] w-[1px]',
    subtitle: 'text-[6.5px] tracking-[0.1em]',
    subtitleGap: 'gap-1 mt-0.5',
    line: 'w-2',
    tagline: 'text-[8.5px]',
  },
  sm: {
    gap: 'gap-2',
    emblem: 'h-9 w-9',
    title: 'text-[17px] sm:text-lg',
    tracking: '0.06em',
    iris: 'h-2 w-2',
    pupil: 'h-[3px] w-[3px]',
    glint: 'h-[1.5px] w-[1.5px]',
    subtitle: 'text-[7.5px] sm:text-[8px] tracking-[0.14em]',
    subtitleGap: 'gap-1 mt-0.5',
    line: 'w-2.5 sm:w-3',
    tagline: 'text-[9.5px]',
  },
  md: {
    gap: 'gap-2 sm:gap-2.5',
    emblem: 'h-9 w-9 sm:h-11 sm:w-11',
    title: 'text-lg sm:text-2xl',
    tracking: '0.06em',
    iris: 'h-2 w-2 sm:h-2.5 sm:w-2.5',
    pupil: 'h-[3px] w-[3px] sm:h-1 sm:w-1',
    glint: 'h-[1.5px] w-[1.5px]',
    subtitle: 'text-[7.5px] sm:text-[9.5px] tracking-[0.14em] sm:tracking-[0.2em]',
    subtitleGap: 'gap-1 sm:gap-1.5 mt-0.5 sm:mt-1',
    line: 'w-2.5 sm:w-4',
    tagline: 'text-[9.5px] sm:text-[10.5px]',
  },
  lg: {
    gap: 'gap-2 sm:gap-3',
    emblem: 'h-9 w-9 sm:h-12 sm:w-12 lg:h-14 lg:w-14',
    title: 'text-[17px] sm:text-2xl lg:text-[31px]',
    tracking: '0.055em',
    iris: 'h-2 w-2 sm:h-2.5 sm:w-2.5 lg:h-3 lg:w-3',
    pupil: 'h-[3px] w-[3px] lg:h-1 lg:w-1',
    glint: 'h-[1.5px] w-[1.5px] lg:h-0.5 lg:w-0.5',
    subtitle: 'text-[7.5px] sm:text-[10px] lg:text-[11px] tracking-[0.12em] sm:tracking-[0.2em] lg:tracking-[0.24em]',
    subtitleGap: 'gap-1 sm:gap-2 mt-0.5 sm:mt-1',
    line: 'w-2.5 sm:w-4 lg:w-5',
    tagline: 'text-[9.5px] sm:text-[11px]',
  },
};

export const VartenoraLogo: React.FC<VartenoraLogoProps> = ({
  variant = 'full',
  size,
  className = '',
  showTagline = true,
}) => {
  const uid = useId().replace(/:/g, '');
  const isWhite = variant === 'white';
  const isCompact = variant === 'compact';
  const isEmblemOnly = variant === 'emblem';

  const resolvedSize: VartenoraLogoSize = size || (isCompact ? 'md' : 'lg');
  const s = SIZE_CONFIG[resolvedSize];

  const goldGradId = `vGoldGrad-${uid}`;
  const goldBevelId = `vGoldBevel-${uid}`;
  const blueGradId = `vBlueGrad-${uid}`;
  const blueBevelId = `vBlueBevel-${uid}`;
  const globeGradId = `vGlobeGrad-${uid}`;
  const globeAtmId = `vGlobeAtm-${uid}`;
  const glowFilterId = `vGlow-${uid}`;

  return (
    <div
      translate="no"
      className={`notranslate inline-flex items-center ${s.gap} max-w-full min-w-0 select-none ${className}`}
      aria-label="Vartenora News & Media Network"
    >
      {/* 3D EMBLEM: GOLD & BLUE 'V' + GLOWING 3D EARTH GLOBE + GOLDEN ORBITAL RING */}
      <div className={`relative shrink-0 flex items-center justify-center ${s.emblem}`}>
        <svg viewBox="0 0 140 140" className="h-full w-full drop-shadow-md" fill="none">
          <defs>
            <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="25%" stopColor="#fbbf24" />
              <stop offset="65%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
            <linearGradient id={goldBevelId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="35%" stopColor="#fef08a" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#b45309" stopOpacity="0.2" />
            </linearGradient>

            <linearGradient id={blueGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="30%" stopColor="#2563eb" />
              <stop offset="70%" stopColor="#1d4ed8" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <linearGradient id={blueBevelId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#bfdbfe" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.1" />
            </linearGradient>

            <radialGradient id={globeGradId} cx="38%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="35%" stopColor="#0284c7" />
              <stop offset="70%" stopColor="#0369a1" />
              <stop offset="95%" stopColor="#082f49" />
              <stop offset="100%" stopColor="#021526" />
            </radialGradient>
            <radialGradient id={globeAtmId} cx="50%" cy="50%" r="50%">
              <stop offset="75%" stopColor="#38bdf8" stopOpacity="0" />
              <stop offset="95%" stopColor="#38bdf8" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.9" />
            </radialGradient>

            <filter id={glowFilterId} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Back Arc of Golden Orbital Ring */}
          <g transform="translate(70, 68) rotate(-24)">
            <path
              d="M -54 0 C -54 -16, 54 -16, 54 0"
              fill="none"
              stroke={`url(#${goldGradId})`}
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeOpacity="0.85"
            />
          </g>

          {/* 3D Earth Globe */}
          <g transform="translate(70, 64)">
            <circle cx="0" cy="0" r="36" fill={`url(#${globeAtmId})`} />
            <circle cx="0" cy="0" r="34" fill={`url(#${globeGradId})`} />

            <path
              d="M -4 -16 Q 10 -22 18 -12 Q 22 -6 16 0 Q 8 -2 4 8 Q 2 16 -2 18 Q -4 14 -1 10 Q 2 4 -5 3 Q -12 2 -14 -8 Z"
              fill="#e0f2fe"
              fillOpacity="0.85"
            />
            <path
              d="M 0 4 Q 5 7 4 12 Q 2 17 -1 19 Q -2 15 -1 11 Q -3 8 0 4 Z"
              fill="#ffffff"
              fillOpacity="0.95"
            />
            <path d="M 20 -2 Q 24 5 22 12 Q 18 10 19 3 Z" fill="#bae6fd" fillOpacity="0.8" />
            <path d="M -22 -14 Q -16 -16 -12 -10 Q -10 -4 -16 2 Q -22 6 -24 0 Z" fill="#bae6fd" fillOpacity="0.75" />

            <ellipse cx="0" cy="0" rx="20" ry="33" fill="none" stroke="#7dd3fc" strokeWidth="0.5" strokeDasharray="1.5 2" strokeOpacity="0.4" />
            <ellipse cx="0" cy="0" rx="33" ry="14" fill="none" stroke="#7dd3fc" strokeWidth="0.5" strokeDasharray="1.5 2" strokeOpacity="0.4" />

            <circle cx="16" cy="-16" r="3" fill="#ffffff" filter={`url(#${glowFilterId})`} />
            <path d="M 16 -22 L 16 -10 M 10 -16 L 22 -16" stroke="#ffffff" strokeWidth="1" strokeLinecap="round" />
          </g>

          {/* 3D "V" Left Wing: Polished Gold */}
          <g>
            <path d="M 22 24 L 46 24 L 70 94 L 50 94 Z" fill={`url(#${goldGradId})`} />
            <path d="M 22 24 L 30 20 L 54 20 L 46 24 Z" fill="#fef08a" />
            <path d="M 22 24 L 30 20 L 54 88 L 50 94 Z" fill={`url(#${goldBevelId})`} />
          </g>

          {/* 3D "V" Right Wing: Royal Blue */}
          <g>
            <path d="M 70 94 L 94 24 L 118 24 L 88 94 Z" fill={`url(#${blueGradId})`} />
            <path d="M 94 24 L 88 20 L 112 20 L 118 24 Z" fill="#93c5fd" />
            <path d="M 70 94 L 74 90 L 88 20 L 94 24 Z" fill={`url(#${blueBevelId})`} />
            <path d="M 118 24 L 112 20 L 84 90 L 88 94 Z" fill="#1e3a8a" />
          </g>

          <path d="M 50 94 L 70 94 L 88 94 L 70 100 Z" fill="#b45309" />

          {/* Front Arc of Golden Orbit Swoosh */}
          <g transform="translate(70, 68) rotate(-24)">
            <path
              d="M -58 2 C -38 26, 40 26, 60 2"
              fill="none"
              stroke={`url(#${goldGradId})`}
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M -56 1 C -38 24, 38 24, 58 1"
              fill="none"
              stroke="#fffbeb"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>

      {/* BRAND TYPOGRAPHY */}
      {!isEmblemOnly && (
        <div className="flex flex-col justify-center leading-none min-w-0">
          <div className="flex items-center">
            <span
              className={`font-black uppercase inline-flex items-center whitespace-nowrap ${s.title} ${
                isWhite
                  ? 'text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]'
                  : 'text-slate-900 drop-shadow-xs'
              }`}
              style={{
                fontFamily: "'Cinzel', 'Plus Jakarta Sans', -apple-system, sans-serif",
                letterSpacing: s.tracking,
              }}
            >
              VARTEN
              <span className="relative inline-flex items-center justify-center px-[1px]">
                <span>O</span>
                <span
                  className={`absolute inset-0 m-auto ${s.iris} rounded-full bg-gradient-to-tr from-amber-600 via-amber-400 to-yellow-200 ring-1 ring-amber-300 shadow-xs`}
                  aria-hidden="true"
                >
                  <span className={`absolute inset-0 m-auto ${s.pupil} rounded-full bg-amber-900`} />
                  <span className={`absolute top-[1px] left-[1px] ${s.glint} rounded-full bg-white`} />
                </span>
              </span>
              RA
            </span>
          </div>

          <div className={`flex items-center whitespace-nowrap ${s.subtitleGap}`}>
            <span
              className={`h-[1.5px] shrink-0 ${s.line} bg-gradient-to-r from-transparent via-amber-500 to-amber-500 rounded-full`}
              aria-hidden="true"
            />
            <span
              className={`font-black uppercase whitespace-nowrap ${s.subtitle} ${
                isWhite ? 'text-amber-400' : 'text-amber-600'
              }`}
            >
              NEWS &amp; MEDIA NETWORK
            </span>
            <span
              className={`h-[1.5px] shrink-0 ${s.line} bg-gradient-to-l from-transparent via-amber-500 to-amber-500 rounded-full`}
              aria-hidden="true"
            />
          </div>

          {showTagline && !isCompact && (
            <div className="flex flex-col mt-0.5 sm:mt-1" translate="no">
              <span
                translate="no"
                className={`notranslate font-bold tracking-normal whitespace-nowrap ${s.tagline} ${
                  isWhite ? 'text-slate-200' : 'text-slate-800'
                }`}
              >
                हर खबर, हर आवाज़, हर जगह
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
