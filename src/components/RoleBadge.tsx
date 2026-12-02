import React, {useId} from 'react';
import type {UserRole} from '../types/fimo';

export type StaffBadgeRole = Exclude<UserRole, 'user'>;
export type StaffAdminDocRole = 'official' | 'super_admin' | 'admin';

export const ROLE_ORDER: StaffBadgeRole[] = [
  'ceo',
  'official',
  'super_admin',
  'admin',
  'reseller',
];

const STAFF_ROLES_SET = new Set<string>(ROLE_ORDER);

export function resolveUserRoles(opts?: {
  role?: UserRole | string;
  roles?: Array<UserRole | string>;
  isReseller?: boolean;
  fimoId?: string;
  adminRole?: StaffAdminDocRole;
  adminRoles?: StaffAdminDocRole[];
}): StaffBadgeRole[] {
  if (!opts) return [];
  const found = new Set<StaffBadgeRole>();

  if (opts.fimoId === '1000' || opts.role === 'ceo') {
    found.add('ceo');
  }
  if (Array.isArray(opts.roles)) {
    for (const r of opts.roles) {
      if (typeof r === 'string' && STAFF_ROLES_SET.has(r)) {
        found.add(r as StaffBadgeRole);
      }
    }
  }
  if (Array.isArray(opts.adminRoles)) {
    for (const r of opts.adminRoles) {
      if (typeof r === 'string' && STAFF_ROLES_SET.has(r)) {
        found.add(r as StaffBadgeRole);
      }
    }
  }
  if (opts.role && STAFF_ROLES_SET.has(opts.role)) {
    found.add(opts.role as StaffBadgeRole);
  }
  if (opts.adminRole && STAFF_ROLES_SET.has(opts.adminRole)) {
    found.add(opts.adminRole);
  }
  if (opts.isReseller) {
    found.add('reseller');
  }

  // Migrate legacy owner super_admin flag cleanly to CEO only when ceo wasn't explicitly saved in roles
  const explicitlyHasCeo = Array.isArray(opts.roles) && opts.roles.includes('ceo');
  if (found.has('ceo') && !explicitlyHasCeo) {
    found.delete('super_admin');
  }

  return ROLE_ORDER.filter((r) => found.has(r));
}

export function resolveUserRole(opts?: {
  role?: UserRole | string;
  roles?: Array<UserRole | string>;
  isReseller?: boolean;
  fimoId?: string;
  adminRole?: StaffAdminDocRole;
  adminRoles?: StaffAdminDocRole[];
}): UserRole {
  const ordered = resolveUserRoles(opts);
  return ordered[0] ?? 'user';
}

export function isGlobalLocationRole(
  roles?: Array<UserRole | string>,
  fimoId?: string,
): boolean {
  if (fimoId === '1000') return true;
  if (!Array.isArray(roles)) return false;
  return roles.includes('ceo') || roles.includes('official');
}

export function isCeoLocationRole(
  roles?: Array<UserRole | string>,
  fimoId?: string,
  role?: UserRole | string,
): boolean {
  if (fimoId === '1000' || role === 'ceo') return true;
  if (!Array.isArray(roles)) return false;
  return roles.includes('ceo');
}

interface RoleBadgeProps {
  role?: UserRole | string;
  isReseller?: boolean;
  fimoId?: string;
  assignedCountry?: string;
  countryCode?: string;
  size?: 'xs' | 'sm' | 'md';
  showCountry?: boolean;
  className?: string;
}

const SVGA_TAG_CONFIG: Record<
  StaffBadgeRole,
  {
    label: string;
    plateBg: string;
    borderStyle: string;
    shadowStyle: string;
    textColor: string;
  }
> = {
  ceo: {
    label: 'CEO',
    plateBg: 'linear-gradient(125deg, #451a03 0%, #92400e 42%, #b45309 72%, #3b1402 100%)',
    borderStyle: 'border-amber-300/75',
    shadowStyle: '0 2px 10px rgba(245, 158, 11, 0.38)',
    textColor: 'text-amber-50',
  },
  official: {
    label: 'OFFICIAL',
    plateBg: 'linear-gradient(125deg, #082f49 0%, #0369a1 48%, #0284c7 76%, #0c4a6e 100%)',
    borderStyle: 'border-sky-300/70',
    shadowStyle: '0 2px 10px rgba(56, 189, 248, 0.34)',
    textColor: 'text-sky-50',
  },
  super_admin: {
    label: 'SUPER ADMIN',
    plateBg: 'linear-gradient(125deg, #2e1065 0%, #5b21b6 48%, #7c3aed 76%, #3b0764 100%)',
    borderStyle: 'border-violet-300/70',
    shadowStyle: '0 2px 10px rgba(167, 139, 250, 0.34)',
    textColor: 'text-violet-50',
  },
  admin: {
    label: 'ADMIN',
    plateBg: 'linear-gradient(125deg, #4c0519 0%, #9f1239 48%, #e11d48 76%, #500724 100%)',
    borderStyle: 'border-rose-300/70',
    shadowStyle: '0 2px 10px rgba(244, 63, 94, 0.34)',
    textColor: 'text-rose-50',
  },
  reseller: {
    label: 'RESELLER',
    plateBg: 'linear-gradient(125deg, #022c22 0%, #047857 48%, #059669 76%, #064e3b 100%)',
    borderStyle: 'border-emerald-300/75',
    shadowStyle: '0 2px 10px rgba(16, 185, 129, 0.34)',
    textColor: 'text-emerald-50',
  },
};

function SvgaRoleEmblem({
  role,
  sizePx,
}: {
  role: StaffBadgeRole;
  sizePx: number;
}) {
  const uid = useId().replace(/:/g, '');
  const gA = `rga-${uid}`;
  const gB = `rgb-${uid}`;

  switch (role) {
    case 'ceo':
      return (
        <svg
          width={sizePx}
          height={sizePx}
          viewBox="0 0 28 28"
          className="shrink-0 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gA} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <circle
            cx="14"
            cy="14"
            r="12"
            fill="none"
            stroke="#fde047"
            strokeWidth="1.2"
            strokeDasharray="4 3"
            className="fimo-spin-slow"
          />
          <circle cx="14" cy="14" r="9.5" fill="#78350f" opacity="0.65" className="fimo-pulse-glow" />
          <g className="fimo-float-y">
            <path
              d="M6.5 19.5L5.5 10.5L10.2 14L14 7.5L17.8 14L22.5 10.5L21.5 19.5Z"
              fill={`url(#${gA})`}
              stroke="#fef9c3"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            <circle cx="14" cy="6.6" r="1.3" fill="#fef9c3" />
          </g>
        </svg>
      );

    case 'official':
      return (
        <svg
          width={sizePx}
          height={sizePx}
          viewBox="0 0 28 28"
          className="shrink-0 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gA} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#bae6fd" />
              <stop offset="50%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          <g className="fimo-spin-slow">
            <circle cx="14" cy="14" r="12" fill="none" stroke="#7dd3fc" strokeWidth="1.1" strokeDasharray="7 4" />
            <circle cx="14" cy="2" r="1.4" fill="#e0f2fe" />
          </g>
          <path
            d="M14 4.5L21.5 7.5V14C21.5 18.6 18.2 21.8 14 23.5C9.8 21.8 6.5 18.6 6.5 14V7.5Z"
            fill={`url(#${gA})`}
            stroke="#e0f2fe"
            strokeWidth="1"
            className="fimo-pulse-glow"
          />
          <polygon
            points="14,8.7 15.4,12.1 19,12.4 16.2,14.8 17.1,18.4 14,16.4 10.9,18.4 11.8,14.8 9,12.4 12.6,12.1"
            fill="#082f49"
            stroke="#f0f9ff"
            strokeWidth="0.6"
          />
        </svg>
      );

    case 'super_admin':
      return (
        <svg
          width={sizePx}
          height={sizePx}
          viewBox="0 0 28 28"
          className="shrink-0 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gA} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ddd6fe" />
              <stop offset="50%" stopColor="#a78bfa" />
              <stop offset="100%" stopColor="#7c3aed" />
            </linearGradient>
          </defs>
          <polygon
            points="14,2 24.4,8 24.4,20 14,26 3.6,20 3.6,8"
            fill="none"
            stroke="#c4b5fd"
            strokeWidth="1.15"
            strokeDasharray="6 3"
            className="fimo-spin-rev"
          />
          <g className="fimo-pulse-glow">
            <polygon
              points="14,6 20.5,14 14,22 7.5,14"
              fill={`url(#${gA})`}
              stroke="#f5f3ff"
              strokeWidth="1"
            />
            <polygon points="14,9.5 17.5,14 14,18.5 10.5,14" fill="#fef08a" opacity="0.9" />
          </g>
        </svg>
      );

    case 'admin':
      return (
        <svg
          width={sizePx}
          height={sizePx}
          viewBox="0 0 28 28"
          className="shrink-0 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gA} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fecdd3" />
              <stop offset="55%" stopColor="#fb7185" />
              <stop offset="100%" stopColor="#e11d48" />
            </linearGradient>
          </defs>
          <circle
            cx="14"
            cy="14"
            r="11.8"
            fill="none"
            stroke="#fda4af"
            strokeWidth="1.2"
            strokeDasharray="10 5"
            className="fimo-spin-fast"
          />
          <path
            d="M14 5L21 8.2V13.8C21 18.2 18 21.4 14 23C10 21.4 7 18.2 7 13.8V8.2Z"
            fill={`url(#${gA})`}
            stroke="#fff1f2"
            strokeWidth="0.95"
            className="fimo-pulse-glow"
          />
          <path
            d="M10.6 14.1L12.9 16.4L17.6 11.4"
            fill="none"
            stroke="#4c0519"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'reseller':
      return (
        <svg
          width={sizePx}
          height={sizePx}
          viewBox="0 0 28 28"
          className="shrink-0 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gA} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#a7f3d0" />
              <stop offset="50%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
            <linearGradient id={gB} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <g className="fimo-spin-slow">
            <circle cx="14" cy="14" r="12" fill="none" stroke={`url(#${gB})`} strokeWidth="1.3" strokeDasharray="5 3" />
            <circle cx="25.5" cy="14" r="1.4" fill="#fef08a" />
          </g>
          <g className="fimo-float-y">
            <polygon
              points="9.2,8.5 18.8,8.5 22,12.8 14,21.8 6,12.8"
              fill={`url(#${gA})`}
              stroke="#ecfdf5"
              strokeWidth="0.95"
              strokeLinejoin="round"
            />
            <polyline points="6,12.8 22,12.8" fill="none" stroke="#ecfdf5" strokeWidth="0.8" opacity="0.85" />
            <polyline points="11.2,8.5 14,21.8 16.8,8.5" fill="none" stroke="#fef08a" strokeWidth="0.75" opacity="0.9" />
          </g>
        </svg>
      );
  }
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({
  role,
  isReseller,
  fimoId,
  assignedCountry,
  countryCode,
  size = 'xs',
  showCountry = true,
  className = '',
}) => {
  const effectiveRole = resolveUserRole({role, isReseller, fimoId});
  if (effectiveRole === 'user') return null;

  const sizeStyles =
    size === 'md'
      ? {box: 'px-2.5 py-1 text-[11px] gap-1.5', iconPx: 18}
      : size === 'sm'
        ? {box: 'px-2 py-0.5 text-[10px] gap-1', iconPx: 16}
        : {box: 'px-1.5 py-0.5 text-[9px] gap-1', iconPx: 14};

  const scopedCountry =
    effectiveRole === 'super_admin' || effectiveRole === 'admin'
      ? assignedCountry || countryCode || ''
      : '';

  const cfg = SVGA_TAG_CONFIG[effectiveRole];

  return (
    <span
      style={{
        background: cfg.plateBg,
        boxShadow: cfg.shadowStyle,
      }}
      className={`relative overflow-hidden inline-flex items-center rounded-md border ${cfg.borderStyle} font-black tracking-wider leading-none whitespace-nowrap select-none ${cfg.textColor} ${sizeStyles.box} ${className}`}
      title={scopedCountry ? `${cfg.label} (${scopedCountry})` : cfg.label}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent fimo-svga-shimmer"
      />
      <SvgaRoleEmblem role={effectiveRole} sizePx={sizeStyles.iconPx} />
      <span className="relative z-10 drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]">{cfg.label}</span>
      {showCountry && scopedCountry && (
        <span className="relative z-10 opacity-90 font-extrabold">({scopedCountry})</span>
      )}
    </span>
  );
};

interface RoleBadgeListProps {
  role?: UserRole | string;
  roles?: Array<UserRole | string>;
  isReseller?: boolean;
  fimoId?: string;
  adminRole?: StaffAdminDocRole;
  adminRoles?: StaffAdminDocRole[];
  assignedCountry?: string;
  countryCode?: string;
  size?: 'xs' | 'sm' | 'md';
  showCountry?: boolean;
  hideTags?: boolean;
  className?: string;
}

export const RoleBadgeList: React.FC<RoleBadgeListProps> = ({
  role,
  roles,
  isReseller,
  fimoId,
  adminRole,
  adminRoles,
  assignedCountry,
  countryCode,
  size = 'xs',
  showCountry = true,
  hideTags = false,
  className = '',
}) => {
  if (hideTags) return null;
  const resolved = resolveUserRoles({
    role,
    roles,
    isReseller,
    fimoId,
    adminRole,
    adminRoles,
  });
  if (resolved.length === 0) return null;

  return (
    <span className={`inline-flex flex-wrap items-center gap-1.5 ${className}`}>
      {resolved.map((r) => (
        <RoleBadge
          key={r}
          role={r}
          assignedCountry={assignedCountry}
          countryCode={countryCode}
          size={size}
          showCountry={showCountry}
        />
      ))}
    </span>
  );
};
