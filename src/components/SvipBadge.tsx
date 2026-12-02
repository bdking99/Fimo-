import {Crown} from 'lucide-react';
import {getSvipTier, normalizeSvipLevel} from '../data/svipTiers';

interface SvipBadgeProps {
  level?: number | null;
  size?: 'xs' | 'sm' | 'md';
  showTitle?: boolean;
  className?: string;
}

export function SvipBadge({
  level,
  size = 'sm',
  showTitle = false,
  className = '',
}: SvipBadgeProps) {
  const safeLevel = normalizeSvipLevel(level);
  const tier = getSvipTier(safeLevel);
  if (!tier) return null;

  const sizeClass =
    size === 'xs'
      ? 'px-1.5 py-0.5 text-[10px] gap-1'
      : size === 'md'
        ? 'px-2.5 py-1 text-xs gap-1.5'
        : 'px-2 py-0.5 text-[11px] gap-1';

  const iconClass =
    size === 'xs' ? 'w-2.5 h-2.5' : size === 'md' ? 'w-3.5 h-3.5' : 'w-3 h-3';

  return (
    <span
      title={`${tier.code} · ${tier.title}`}
      style={{background: tier.badgeGradient}}
      className={`inline-flex items-center rounded-md font-extrabold tracking-wide uppercase border ${tier.borderClass} ${tier.textClass} shadow-sm tabular-nums ${sizeClass} ${className}`}
    >
      <Crown className={`${iconClass} shrink-0`} />
      <span>{tier.code}</span>
      {showTitle && <span className="opacity-90 font-bold normal-case">· {tier.title}</span>}
    </span>
  );
}
