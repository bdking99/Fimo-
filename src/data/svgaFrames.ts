export type SvgaFrameCategory = 'all' | 'royal' | 'cyber' | 'celestial' | 'nature';

export interface SvgaFrameItem {
  id: string;
  name: string;
  category: Exclude<SvgaFrameCategory, 'all'>;
  priceDiamonds: number;
  tag: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  description: string;
}

export const SVGA_FRAMES: SvgaFrameItem[] = [
  {
    id: 'fimo_official',
    name: 'Fimo Official',
    category: 'royal',
    priceDiamonds: 2500,
    tag: 'Official',
    primaryColor: '#1685f8',
    secondaryColor: '#fbbf24',
    accentColor: '#93c5fd',
    description: 'Signature royal-blue & gold animated frame inscribed with Fimo Official.',
  },
  {
    id: 'emerald_mist',
    name: 'Emerald Mist',
    category: 'nature',
    priceDiamonds: 300,
    tag: 'Starter',
    primaryColor: '#10b981',
    secondaryColor: '#34d399',
    accentColor: '#a7f3d0',
    description: 'Luminous jade halo with orbiting emerald sparkles.',
  },
  {
    id: 'cyber_neon',
    name: 'Cyber Pulse',
    category: 'cyber',
    priceDiamonds: 500,
    tag: 'Popular',
    primaryColor: '#06b6d4',
    secondaryColor: '#d946ef',
    accentColor: '#67e8f9',
    description: 'High-voltage cyan and neon-magenta scanner ring.',
  },
  {
    id: 'sakura_orbit',
    name: 'Sakura Orbit',
    category: 'nature',
    priceDiamonds: 800,
    tag: 'Grace',
    primaryColor: '#f472b6',
    secondaryColor: '#fb7185',
    accentColor: '#fbcfe8',
    description: 'Soft blossom ring with gently drifting sakura petals.',
  },
  {
    id: 'royal_crown',
    name: 'Royal Crown',
    category: 'royal',
    priceDiamonds: 1200,
    tag: 'VIP',
    primaryColor: '#f59e0b',
    secondaryColor: '#fde047',
    accentColor: '#fef08a',
    description: 'Polished golden crest topped with a floating monarch crown.',
  },
  {
    id: 'angel_wings',
    name: 'Seraph Wings',
    category: 'celestial',
    priceDiamonds: 2000,
    tag: 'Radiant',
    primaryColor: '#38bdf8',
    secondaryColor: '#e0f2fe',
    accentColor: '#bae6fd',
    description: 'Feathered sky-silver wings crowned by a floating halo.',
  },
  {
    id: 'phoenix_flame',
    name: 'Phoenix Crest',
    category: 'celestial',
    priceDiamonds: 3500,
    tag: 'Hot',
    primaryColor: '#f97316',
    secondaryColor: '#ef4444',
    accentColor: '#fde047',
    description: 'Blazing solar corona with counter-spinning ember plumes.',
  },
  {
    id: 'dragon_jade',
    name: 'Jade Dragon',
    category: 'royal',
    priceDiamonds: 5000,
    tag: 'Mythic',
    primaryColor: '#14b8a6',
    secondaryColor: '#eab308',
    accentColor: '#99f6e4',
    description: 'Imperial jade coils fused with twin golden dragon horns.',
  },
  {
    id: 'diamond_tiara',
    name: 'Diamond Tiara',
    category: 'royal',
    priceDiamonds: 8500,
    tag: 'Luxury',
    primaryColor: '#60a5fa',
    secondaryColor: '#e2e8f0',
    accentColor: '#ffffff',
    description: 'Prism-cut crystal facets crowned with a starlight tiara.',
  },
  {
    id: 'nebula_orbit',
    name: 'Nebula Orbit',
    category: 'cyber',
    priceDiamonds: 15000,
    tag: 'Cosmic',
    primaryColor: '#8b5cf6',
    secondaryColor: '#22d3ee',
    accentColor: '#ddd6fe',
    description: 'Deep-space violet vortex with twin orbital moons.',
  },
  {
    id: 'imperial_sovereign',
    name: 'Imperial Sovereign',
    category: 'royal',
    priceDiamonds: 35000,
    tag: 'Supreme',
    primaryColor: '#fbbf24',
    secondaryColor: '#dc2626',
    accentColor: '#fef3c7',
    description: 'Flagship twin-winged gold & ruby regalia for Fimo icons.',
  },
];

export const getSvgaFrameById = (frameId?: string | null): SvgaFrameItem | null => {
  if (!frameId) return null;
  return SVGA_FRAMES.find((f) => f.id === frameId) ?? null;
};
