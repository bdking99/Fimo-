export interface SvipTier {
  level: number;
  code: string;
  title: string;
  cumulativeDiamonds: number;
  accentHex: string;
  secondaryHex: string;
  badgeGradient: string;
  cardGradient: string;
  borderClass: string;
  textClass: string;
  perks: string[];
}

export const SVIP_TIERS: SvipTier[] = [
  {
    level: 1,
    code: 'SVIP 1',
    title: 'Noble Knight',
    cumulativeDiamonds: 1000,
    accentHex: '#94a3b8',
    secondaryHex: '#475569',
    badgeGradient: 'linear-gradient(135deg, #475569 0%, #94a3b8 55%, #334155 100%)',
    cardGradient: 'linear-gradient(145deg, #0d2347 0%, #16335e 55%, #0b1c3a 100%)',
    borderClass: 'border-slate-300/45',
    textClass: 'text-slate-100',
    perks: [
      'SVIP 1 Silver Crest on Profile',
      'Room Entry Highlight Tag',
      'Priority Customer Support',
    ],
  },
  {
    level: 2,
    code: 'SVIP 2',
    title: 'Azure Viscount',
    cumulativeDiamonds: 3000,
    accentHex: '#38bdf8',
    secondaryHex: '#0284c7',
    badgeGradient: 'linear-gradient(135deg, #0369a1 0%, #38bdf8 55%, #075985 100%)',
    cardGradient: 'linear-gradient(145deg, #082754 0%, #0e3d7a 55%, #071e42 100%)',
    borderClass: 'border-sky-400/55',
    textClass: 'text-sky-100',
    perks: [
      'SVIP 2 Azure Sapphire Crest',
      'Party Room Welcome Banner',
      'Custom Room Seat Aura',
    ],
  },
  {
    level: 3,
    code: 'SVIP 3',
    title: 'Emerald Earl',
    cumulativeDiamonds: 7000,
    accentHex: '#34d399',
    secondaryHex: '#059669',
    badgeGradient: 'linear-gradient(135deg, #047857 0%, #34d399 55%, #065f46 100%)',
    cardGradient: 'linear-gradient(145deg, #082b3b 0%, #0b4a4e 55%, #06212c 100%)',
    borderClass: 'border-emerald-400/55',
    textClass: 'text-emerald-100',
    perks: [
      'SVIP 3 Emerald Crest & Nameplate',
      'Priority Party Mic Queue',
      'Featured Search Listing Boost',
    ],
  },
  {
    level: 4,
    code: 'SVIP 4',
    title: 'Violet Marquis',
    cumulativeDiamonds: 15000,
    accentHex: '#a78bfa',
    secondaryHex: '#6d28d9',
    badgeGradient: 'linear-gradient(135deg, #5b21b6 0%, #a78bfa 55%, #4c1d95 100%)',
    cardGradient: 'linear-gradient(145deg, #1b1648 0%, #30206b 55%, #120f35 100%)',
    borderClass: 'border-violet-400/55',
    textClass: 'text-violet-100',
    perks: [
      'SVIP 4 Amethyst Royal Crest',
      'Animated Room Entrance Flash',
      'VIP Gift Dispatch Priority',
    ],
  },
  {
    level: 5,
    code: 'SVIP 5',
    title: 'Crimson Duke',
    cumulativeDiamonds: 30000,
    accentHex: '#fb7185',
    secondaryHex: '#e11d48',
    badgeGradient: 'linear-gradient(135deg, #9f1239 0%, #fb7185 55%, #881337 100%)',
    cardGradient: 'linear-gradient(145deg, #2d102a 0%, #56163b 55%, #1e0a1c 100%)',
    borderClass: 'border-rose-400/55',
    textClass: 'text-rose-100',
    perks: [
      'SVIP 5 Crimson Duke Crest',
      'Exclusive Room Seat Halo',
      'Top Ranked Party Host Tag',
    ],
  },
  {
    level: 6,
    code: 'SVIP 6',
    title: 'Golden Prince',
    cumulativeDiamonds: 60000,
    accentHex: '#fbbf24',
    secondaryHex: '#b45309',
    badgeGradient: 'linear-gradient(135deg, #92400e 0%, #fcd34d 50%, #b45309 100%)',
    cardGradient: 'linear-gradient(145deg, #2b1f0b 0%, #4d350f 55%, #1d1407 100%)',
    borderClass: 'border-amber-400/60',
    textClass: 'text-amber-100',
    perks: [
      'SVIP 6 Burnished Gold Crest',
      'Royal Golden Room Entrance',
      'Priority Host & Seat Access',
    ],
  },
  {
    level: 7,
    code: 'SVIP 7',
    title: 'Solar Monarch',
    cumulativeDiamonds: 120000,
    accentHex: '#f97316',
    secondaryHex: '#eab308',
    badgeGradient: 'linear-gradient(135deg, #c2410c 0%, #facc15 55%, #9a3412 100%)',
    cardGradient: 'linear-gradient(145deg, #32160a 0%, #5c270e 55%, #220e06 100%)',
    borderClass: 'border-orange-400/60',
    textClass: 'text-orange-100',
    perks: [
      'SVIP 7 Solar Flare Crown',
      'Global Broadcast Entrance Alert',
      'VIP Lounge & Fast Verification',
    ],
  },
  {
    level: 8,
    code: 'SVIP 8',
    title: 'Celestial Sovereign',
    cumulativeDiamonds: 250000,
    accentHex: '#22d3ee',
    secondaryHex: '#6366f1',
    badgeGradient: 'linear-gradient(135deg, #0284c7 0%, #22d3ee 45%, #6366f1 100%)',
    cardGradient: 'linear-gradient(145deg, #092145 0%, #15356e 50%, #1f1c59 100%)',
    borderClass: 'border-cyan-300/65',
    textClass: 'text-cyan-100',
    perks: [
      'SVIP 8 Aurora Prism Crest',
      'Sovereign Party Room Spotlight',
      'Zero-Wait Mic & Concierge Access',
    ],
  },
  {
    level: 9,
    code: 'SVIP 9',
    title: 'Imperial Legend',
    cumulativeDiamonds: 500000,
    accentHex: '#fde047',
    secondaryHex: '#f43f5e',
    badgeGradient: 'linear-gradient(135deg, #7f1d1d 0%, #f59e0b 50%, #fef08a 100%)',
    cardGradient: 'linear-gradient(145deg, #270c18 0%, #4a1526 50%, #3a2709 100%)',
    borderClass: 'border-yellow-300/70',
    textClass: 'text-yellow-100',
    perks: [
      'SVIP 9 Imperial Legend Crest',
      'Grand Entrance Banner Across Rooms',
      'Dedicated VIP Concierge Support',
    ],
  },
  {
    level: 10,
    code: 'SVIP 10',
    title: 'Supreme Emperor',
    cumulativeDiamonds: 1000000,
    accentHex: '#fef08a',
    secondaryHex: '#38bdf8',
    badgeGradient: 'linear-gradient(135deg, #1d4ed8 0%, #a855f7 35%, #f59e0b 75%, #fef08a 100%)',
    cardGradient: 'linear-gradient(145deg, #10173a 0%, #2b1854 48%, #472b09 100%)',
    borderClass: 'border-yellow-200/80',
    textClass: 'text-yellow-50',
    perks: [
      'SVIP 10 Supreme Emperor Prism Crown',
      'Ultimate Global Room Entrance & Aura',
      'Top Priority Everything Across Fimo',
    ],
  },
];

export function normalizeSvipLevel(level?: number | null): number {
  const n = Math.floor(Number(level) || 0);
  if (n <= 0) return 0;
  if (n >= 10) return 10;
  return n;
}

export function getSvipTier(level: number): SvipTier | null {
  const safe = normalizeSvipLevel(level);
  if (safe === 0) return null;
  return SVIP_TIERS.find((t) => t.level === safe) ?? null;
}

export function getSvipUpgradeCost(currentLevel: number, targetLevel: number): number {
  const cur = normalizeSvipLevel(currentLevel);
  const tgt = normalizeSvipLevel(targetLevel);
  if (tgt <= cur || tgt === 0) return 0;
  const targetTier = getSvipTier(tgt);
  if (!targetTier) return 0;
  const currentTier = getSvipTier(cur);
  return Math.max(0, targetTier.cumulativeDiamonds - (currentTier?.cumulativeDiamonds ?? 0));
}
