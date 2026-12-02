import React, { useId } from 'react';
import { getSvgaFrameById } from '../data/svgaFrames';

export type FramedAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

interface FramedAvatarProps {
  src?: string;
  name: string;
  frameId?: string;
  size?: FramedAvatarSize;
  className?: string;
  imgClassName?: string;
  fallbackClassName?: string;
  showUnframedRing?: boolean;
}

const SIZE_MAP: Record<FramedAvatarSize, { px: number; text: string; padPct: number }> = {
  xs: { px: 34, text: 'text-xs', padPct: 26 },
  sm: { px: 42, text: 'text-sm', padPct: 26 },
  md: { px: 54, text: 'text-base', padPct: 28 },
  lg: { px: 68, text: 'text-xl', padPct: 28 },
  xl: { px: 88, text: 'text-2xl', padPct: 30 },
  '2xl': { px: 108, text: 'text-3xl', padPct: 30 },
};

export const SvgaFrameVector: React.FC<{ frameId: string }> = ({ frameId }) => {
  const uid = useId().replace(/:/g, '');
  const frame = getSvgaFrameById(frameId);
  if (!frame) return null;

  const g1 = `fg1-${uid}`;
  const g2 = `fg2-${uid}`;

  switch (frame.id) {
    case 'fimo_official':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#1685f8" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
            <linearGradient id={g2} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#082454" />
              <stop offset="50%" stopColor="#0f3c87" />
              <stop offset="100%" stopColor="#082454" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="49" fill="none" stroke={`url(#${g1})`} strokeWidth="4.6" />
          <g className="fimo-spin-slow">
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="1.8"
              strokeDasharray="22 10 5 10"
              strokeLinecap="round"
            />
            <circle cx="60" cy="6" r="3" fill="#fef08a" />
            <circle cx="10" cy="60" r="2.6" fill="#38bdf8" />
            <circle cx="110" cy="60" r="2.6" fill="#38bdf8" />
          </g>
          <g className="fimo-pulse-glow">
            <path d="M13 62 C3 53, 3 38, 12 31 C13 40, 17 45, 22 49 Z" fill={`url(#${g1})`} opacity="0.92" />
            <path d="M107 62 C117 53, 117 38, 108 31 C107 40, 103 45, 98 49 Z" fill={`url(#${g1})`} opacity="0.92" />
          </g>
          <g className="fimo-float-y">
            <polygon points="60,2 64,9 60,15 56,9" fill="#fbbf24" stroke="#fef9c3" strokeWidth="1" />
          </g>
          <rect
            x="17"
            y="98"
            width="86"
            height="17"
            rx="8.5"
            fill={`url(#${g2})`}
            stroke="#fbbf24"
            strokeWidth="1.5"
          />
          <text
            x="60"
            y="109.6"
            textAnchor="middle"
            fill="#fef3c7"
            fontSize="8.6"
            fontWeight="800"
            letterSpacing="0.35"
            fontFamily="Inter, system-ui, sans-serif"
          >
            Fimo Official
          </text>
        </svg>
      );

    case 'emerald_mist':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="50%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#a7f3d0" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="49" fill="none" stroke={`url(#${g1})`} strokeWidth="4" className="fimo-pulse-glow" />
          <g className="fimo-spin-slow">
            <circle cx="60" cy="60" r="53" fill="none" stroke="#6ee7b7" strokeWidth="1.8" strokeDasharray="16 10 4 10" strokeLinecap="round" />
            <circle cx="60" cy="7" r="3.4" fill="#a7f3d0" />
            <circle cx="60" cy="113" r="3" fill="#34d399" />
          </g>
          <g className="fimo-float-y">
            <path d="M53 11 C57 4, 63 4, 67 11 C63 14, 57 14, 53 11 Z" fill={`url(#${g1})`} stroke="#ecfdf5" strokeWidth="1" />
          </g>
        </svg>
      );

    case 'cyber_neon':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#06b6d4" />
              <stop offset="50%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#d946ef" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="49" fill="none" stroke={`url(#${g1})`} strokeWidth="3.8" />
          <g className="fimo-spin-fast">
            <circle cx="60" cy="60" r="54" fill="none" stroke="#22d3ee" strokeWidth="2.4" strokeDasharray="28 14 8 14" strokeLinecap="round" />
          </g>
          <g className="fimo-spin-rev">
            <circle cx="60" cy="60" r="51" fill="none" stroke="#e879f9" strokeWidth="1.6" strokeDasharray="12 22" strokeLinecap="round" />
            <rect x="57" y="4" width="6" height="6" rx="1.5" fill="#67e8f9" />
            <rect x="57" y="110" width="6" height="6" rx="1.5" fill="#f0abfc" />
          </g>
        </svg>
      );

    case 'sakura_orbit':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fbcfe8" />
              <stop offset="50%" stopColor="#f472b6" />
              <stop offset="100%" stopColor="#fb7185" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="49" fill="none" stroke={`url(#${g1})`} strokeWidth="4" className="fimo-pulse-glow" />
          <g className="fimo-spin-slow">
            <circle cx="60" cy="60" r="53" fill="none" stroke="#fbcfe8" strokeWidth="1.5" strokeDasharray="8 12" />
            <g transform="translate(60, 8)">
              <circle cx="0" cy="-3" r="3" fill="#fbcfe8" />
              <circle cx="3" cy="0" r="3" fill="#f9a8d4" />
              <circle cx="0" cy="3" r="3" fill="#fbcfe8" />
              <circle cx="-3" cy="0" r="3" fill="#f9a8d4" />
              <circle cx="0" cy="0" r="1.6" fill="#fde047" />
            </g>
            <g transform="translate(105, 86)">
              <circle cx="0" cy="-2.6" r="2.6" fill="#f9a8d4" />
              <circle cx="2.6" cy="0" r="2.6" fill="#fbcfe8" />
              <circle cx="0" cy="2.6" r="2.6" fill="#f9a8d4" />
              <circle cx="-2.6" cy="0" r="2.6" fill="#fbcfe8" />
              <circle cx="0" cy="0" r="1.4" fill="#fef08a" />
            </g>
          </g>
        </svg>
      );

    case 'royal_crown':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="49" fill="none" stroke={`url(#${g1})`} strokeWidth="4.6" />
          <g className="fimo-spin-slow">
            <circle cx="60" cy="60" r="53.5" fill="none" stroke="#fde047" strokeWidth="1.6" strokeDasharray="18 10 3 10" />
            <circle cx="12" cy="60" r="2.8" fill="#fef08a" />
            <circle cx="108" cy="60" r="2.8" fill="#fef08a" />
          </g>
          <g className="fimo-float-y">
            <path d="M44 15 L47 4 L55 10 L60 1 L65 10 L73 4 L76 15 Z" fill={`url(#${g1})`} stroke="#fef9c3" strokeWidth="1.1" strokeLinejoin="round" />
            <circle cx="60" cy="11" r="2" fill="#ef4444" />
          </g>
        </svg>
      );

    case 'angel_wings':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="#7dd3fc" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="48.5" fill="none" stroke={`url(#${g1})`} strokeWidth="4" />
          <g className="fimo-pulse-glow">
            <path d="M12 64 C-2 54, -4 34, 8 28 C10 38, 16 44, 21 50 C14 48, 10 53, 14 59 Z" fill={`url(#${g1})`} opacity="0.95" />
            <path d="M108 64 C122 54, 124 34, 112 28 C110 38, 104 44, 99 50 C106 48, 110 53, 106 59 Z" fill={`url(#${g1})`} opacity="0.95" />
          </g>
          <g className="fimo-float-y">
            <ellipse cx="60" cy="7" rx="16" ry="4" fill="none" stroke="#bae6fd" strokeWidth="2.4" />
          </g>
        </svg>
      );

    case 'phoenix_flame':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#dc2626" />
              <stop offset="50%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#fde047" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="49" fill="none" stroke={`url(#${g1})`} strokeWidth="4.8" />
          <g className="fimo-spin-fast">
            <circle cx="60" cy="60" r="54" fill="none" stroke="#fb923c" strokeWidth="2.4" strokeDasharray="20 8 6 8" strokeLinecap="round" />
            <circle cx="60" cy="6" r="3.4" fill="#fde047" />
            <circle cx="22" cy="98" r="2.8" fill="#fb7185" />
          </g>
          <g className="fimo-float-y">
            <path d="M51 15 C51 7, 57 3, 60 0 C63 4, 69 8, 69 15 C64 12, 56 12, 51 15 Z" fill={`url(#${g1})`} stroke="#fef08a" strokeWidth="1" />
          </g>
        </svg>
      );

    case 'dragon_jade':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#5eead4" />
              <stop offset="50%" stopColor="#0d9488" />
              <stop offset="100%" stopColor="#eab308" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="49" fill="none" stroke={`url(#${g1})`} strokeWidth="4.6" />
          <g className="fimo-spin-slow">
            <circle cx="60" cy="60" r="54" fill="none" stroke="#facc15" strokeWidth="2" strokeDasharray="24 10 4 10" strokeLinecap="round" />
            <circle cx="60" cy="6" r="3.6" fill="#facc15" stroke="#ffffff" strokeWidth="0.9" />
            <circle cx="60" cy="114" r="3.2" fill="#2dd4bf" />
          </g>
          <g className="fimo-pulse-glow">
            <path d="M22 25 L10 10 L26 16 Z" fill="#facc15" stroke="#0f766e" strokeWidth="1" />
            <path d="M98 25 L110 10 L94 16 Z" fill="#facc15" stroke="#0f766e" strokeWidth="1" />
          </g>
        </svg>
      );

    case 'diamond_tiara':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#93c5fd" />
              <stop offset="100%" stopColor="#3b82f6" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="49" fill="none" stroke={`url(#${g1})`} strokeWidth="4.5" />
          <g className="fimo-spin-rev">
            <circle cx="60" cy="60" r="54" fill="none" stroke="#dbeafe" strokeWidth="1.8" strokeDasharray="10 10" />
            <polygon points="10,60 15,56 15,64" fill="#ffffff" />
            <polygon points="110,60 105,56 105,64" fill="#ffffff" />
          </g>
          <g className="fimo-float-y">
            <polygon points="60,0 67,10 60,17 53,10" fill="#e0f2fe" stroke="#3b82f6" strokeWidth="1.1" />
            <polygon points="44,8 49,13 44,17 39,13" fill="#bfdbfe" stroke="#3b82f6" strokeWidth="0.9" />
            <polygon points="76,8 81,13 76,17 71,13" fill="#bfdbfe" stroke="#3b82f6" strokeWidth="0.9" />
          </g>
        </svg>
      );

    case 'nebula_orbit':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#a78bfa" />
              <stop offset="50%" stopColor="#7c3aed" />
              <stop offset="100%" stopColor="#22d3ee" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="49" fill="none" stroke={`url(#${g1})`} strokeWidth="4.5" />
          <g className="fimo-spin-slow">
            <ellipse cx="60" cy="60" rx="58" ry="48" fill="none" stroke="#c4b5fd" strokeWidth="1.6" opacity="0.85" />
            <circle cx="118" cy="60" r="4" fill="#22d3ee" />
          </g>
          <g className="fimo-spin-rev">
            <ellipse cx="60" cy="60" rx="48" ry="58" fill="none" stroke="#67e8f9" strokeWidth="1.6" opacity="0.75" />
            <circle cx="60" cy="2" r="3.6" fill="#ddd6fe" />
          </g>
        </svg>
      );

    case 'imperial_sovereign':
    default:
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible pointer-events-none" aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="45%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#dc2626" />
            </linearGradient>
            <linearGradient id={g2} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="49.5" fill="none" stroke={`url(#${g1})`} strokeWidth="5" />
          <g className="fimo-spin-slow">
            <circle cx="60" cy="60" r="55" fill="none" stroke="#fde047" strokeWidth="2" strokeDasharray="18 8 4 8" strokeLinecap="round" />
            <circle cx="6" cy="60" r="3.4" fill="#ef4444" stroke="#fef08a" strokeWidth="1" />
            <circle cx="114" cy="60" r="3.4" fill="#ef4444" stroke="#fef08a" strokeWidth="1" />
          </g>
          <g className="fimo-pulse-glow">
            <path d="M12 66 C-1 57, -2 38, 9 32 C12 42, 16 48, 22 52 Z" fill={`url(#${g2})`} />
            <path d="M108 66 C121 57, 122 38, 111 32 C108 42, 104 48, 98 52 Z" fill={`url(#${g2})`} />
          </g>
          <g className="fimo-float-y">
            <path d="M40 16 L44 3 L53 10 L60 -2 L67 10 L76 3 L80 16 Z" fill={`url(#${g1})`} stroke="#fef9c3" strokeWidth="1.2" strokeLinejoin="round" />
            <circle cx="60" cy="11" r="2.5" fill="#dc2626" stroke="#fef08a" strokeWidth="0.8" />
          </g>
        </svg>
      );
  }
};

export const FramedAvatar: React.FC<FramedAvatarProps> = ({
  src,
  name,
  frameId,
  size = 'md',
  className = '',
  imgClassName = '',
  fallbackClassName = 'bg-gradient-to-br from-[#38a5ff] to-[#0a4a9e] text-white',
  showUnframedRing = true,
}) => {
  const dim = SIZE_MAP[size];
  const activeFrame = getSvgaFrameById(frameId);
  const frameSize = Math.round(dim.px * (1 + dim.padPct / 100));
  const initial = (name?.trim()?.[0] || 'F').toUpperCase();

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: dim.px, height: dim.px }}
    >
      <div
        className={`w-full h-full rounded-full overflow-hidden flex items-center justify-center font-black ${
          !activeFrame && showUnframedRing ? 'ring-2 ring-white/25' : ''
        } ${src ? '' : `${fallbackClassName} ${dim.text}`}`}
      >
        {src ? (
          <img
            src={src}
            alt={name}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover object-top ${imgClassName}`}
          />
        ) : (
          <span>{initial}</span>
        )}
      </div>

      {activeFrame && (
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10"
          style={{ width: frameSize, height: frameSize }}
        >
          <SvgaFrameVector frameId={activeFrame.id} />
        </div>
      )}
    </div>
  );
};
