import React, {useId} from 'react';
import type {PublicProfile, RelationshipType, UserRelationship} from '../types/fimo';

export const RELATIONSHIP_TYPES: RelationshipType[] = ['cp', 'brother', 'sister'];

export const RELATIONSHIP_META: Record<
  RelationshipType,
  {
    type: RelationshipType;
    label: string;
    shortLabel: string;
    subtitle: string;
    plateBg: string;
    cardBg: string;
    borderClass: string;
    textClass: string;
    accentText: string;
    shadowStyle: string;
  }
> = {
  cp: {
    type: 'cp',
    label: 'CP (Couple)',
    shortLabel: 'CP',
    subtitle: 'Official Couple Bond',
    plateBg: 'linear-gradient(125deg, #4c0519 0%, #be185d 48%, #db2777 78%, #701a75 100%)',
    cardBg: 'linear-gradient(135deg, rgba(131,24,67,0.45) 0%, rgba(88,28,135,0.4) 100%)',
    borderClass: 'border-pink-400/65',
    textClass: 'text-pink-50',
    accentText: 'text-pink-300',
    shadowStyle: '0 2px 10px rgba(236, 72, 153, 0.35)',
  },
  brother: {
    type: 'brother',
    label: 'Brother',
    shortLabel: 'Brother',
    subtitle: 'Sworn Brotherhood',
    plateBg: 'linear-gradient(125deg, #082f49 0%, #0369a1 48%, #0284c7 78%, #1e3a8a 100%)',
    cardBg: 'linear-gradient(135deg, rgba(7,89,133,0.42) 0%, rgba(30,58,138,0.4) 100%)',
    borderClass: 'border-sky-400/65',
    textClass: 'text-sky-50',
    accentText: 'text-sky-300',
    shadowStyle: '0 2px 10px rgba(56, 189, 248, 0.32)',
  },
  sister: {
    type: 'sister',
    label: 'Sister',
    shortLabel: 'Sister',
    subtitle: 'Forever Sisterhood',
    plateBg: 'linear-gradient(125deg, #3b0764 0%, #7e22ce 48%, #a855f7 78%, #831843 100%)',
    cardBg: 'linear-gradient(135deg, rgba(107,33,168,0.42) 0%, rgba(131,24,67,0.36) 100%)',
    borderClass: 'border-purple-400/65',
    textClass: 'text-purple-50',
    accentText: 'text-purple-300',
    shadowStyle: '0 2px 10px rgba(168, 85, 247, 0.32)',
  },
};

export function SvgaRelationshipEmblem({
  type,
  sizePx = 16,
}: {
  type: RelationshipType;
  sizePx?: number;
}) {
  const uid = useId().replace(/:/g, '');
  const g1 = `rel1-${uid}`;
  const g2 = `rel2-${uid}`;

  switch (type) {
    case 'cp':
      return (
        <svg
          width={sizePx}
          height={sizePx}
          viewBox="0 0 28 28"
          className="shrink-0 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fbcfe8" />
              <stop offset="50%" stopColor="#f472b6" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
          </defs>
          <circle
            cx="14"
            cy="14"
            r="12"
            fill="none"
            stroke="#f9a8d4"
            strokeWidth="1.15"
            strokeDasharray="6 4"
            className="fimo-spin-slow"
          />
          <g className="fimo-pulse-glow">
            <path
              d="M14 22.5C14 22.5 6 17.4 6 11.7C6 9 8.1 7 10.6 7C12.1 7 13.4 7.8 14 8.9C14.6 7.8 15.9 7 17.4 7C19.9 7 22 9 22 11.7C22 17.4 14 22.5 14 22.5Z"
              fill={`url(#${g1})`}
              stroke="#fff1f2"
              strokeWidth="0.9"
            />
          </g>
          <path
            d="M10.5 6.5L11.7 4.2L14 5.5L16.3 4.2L17.5 6.5Z"
            fill="#fde047"
            className="fimo-float-y"
          />
        </svg>
      );

    case 'brother':
      return (
        <svg
          width={sizePx}
          height={sizePx}
          viewBox="0 0 28 28"
          className="shrink-0 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#bae6fd" />
              <stop offset="55%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>
          </defs>
          <g className="fimo-spin-slow">
            <circle
              cx="14"
              cy="14"
              r="12"
              fill="none"
              stroke="#7dd3fc"
              strokeWidth="1.15"
              strokeDasharray="8 4"
            />
            <circle cx="14" cy="2" r="1.3" fill="#e0f2fe" />
          </g>
          <path
            d="M14 4.8L21.4 7.8V14.2C21.4 18.6 18.2 21.8 14 23.4C9.8 21.8 6.6 18.6 6.6 14.2V7.8Z"
            fill={`url(#${g1})`}
            stroke="#e0f2fe"
            strokeWidth="0.95"
            className="fimo-pulse-glow"
          />
          <polygon
            points="14,8.8 15.6,12.2 19.3,12.6 16.5,15 17.3,18.7 14,16.8 10.7,18.7 11.5,15 8.7,12.6 12.4,12.2"
            fill="#fef08a"
            stroke="#082f49"
            strokeWidth="0.5"
          />
        </svg>
      );

    case 'sister':
      return (
        <svg
          width={sizePx}
          height={sizePx}
          viewBox="0 0 28 28"
          className="shrink-0 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={g1} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f5d0fe" />
              <stop offset="55%" stopColor="#c084fc" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>
            <linearGradient id={g2} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#f472b6" />
            </linearGradient>
          </defs>
          <circle
            cx="14"
            cy="14"
            r="12"
            fill="none"
            stroke="#e9d5ff"
            strokeWidth="1.15"
            strokeDasharray="5 3.5"
            className="fimo-spin-rev"
          />
          <g className="fimo-float-y">
            <polygon
              points="14,5.5 21,11.5 14,22.5 7,11.5"
              fill={`url(#${g1})`}
              stroke="#fae8ff"
              strokeWidth="0.95"
              strokeLinejoin="round"
            />
            <polygon points="14,8.5 17.5,12 14,17.5 10.5,12" fill={`url(#${g2})`} opacity="0.9" />
          </g>
        </svg>
      );
  }
}

export const RelationshipBadge: React.FC<{
  type: RelationshipType;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}> = ({type, size = 'sm', className = ''}) => {
  const cfg = RELATIONSHIP_META[type];
  const sizeStyles =
    size === 'md'
      ? {box: 'px-2.5 py-1 text-[11px] gap-1.5', iconPx: 18}
      : size === 'xs'
        ? {box: 'px-1.5 py-0.5 text-[9.5px] gap-1', iconPx: 14}
        : {box: 'px-2 py-0.5 text-[10px] gap-1', iconPx: 16};

  return (
    <span
      style={{
        background: cfg.plateBg,
        boxShadow: cfg.shadowStyle,
      }}
      className={`relative overflow-hidden inline-flex items-center rounded-md border ${cfg.borderClass} font-extrabold tracking-wide uppercase leading-none whitespace-nowrap select-none ${cfg.textClass} ${sizeStyles.box} ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent fimo-svga-shimmer"
      />
      <SvgaRelationshipEmblem type={type} sizePx={sizeStyles.iconPx} />
      <span className="relative z-10 drop-shadow-[0_1px_1px_rgba(0,0,0,0.55)]">
        {cfg.shortLabel}
      </span>
    </span>
  );
};

export function resolveRelationshipPartner(
  rel: UserRelationship,
  ownerUid: string,
  profiles: PublicProfile[],
): {
  uid: string;
  fimoId: string;
  displayName: string;
  avatarUrl?: string;
  avatarFrame?: string;
  profile?: PublicProfile;
} {
  const isRequesterOwner = rel.requesterUid === ownerUid;
  const partnerUid = isRequesterOwner ? rel.targetUid : rel.requesterUid;
  const fallbackName = (isRequesterOwner ? rel.targetName : rel.requesterName) || 'Fimo User';
  const fallbackFimoId = (isRequesterOwner ? rel.targetFimoId : rel.requesterFimoId) || '';
  const profile = profiles.find((p) => p.uid === partnerUid);

  return {
    uid: partnerUid,
    fimoId: profile?.fimoId || fallbackFimoId,
    displayName: profile?.displayName || fallbackName,
    avatarUrl: profile?.avatarUrl,
    avatarFrame: profile?.avatarFrame,
    profile,
  };
}
