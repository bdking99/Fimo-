import React from 'react';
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

const STYLE_BY_ROLE: Record<
  StaffBadgeRole,
  {
    label: string;
    classes: string;
  }
> = {
  ceo: {
    label: 'CEO',
    classes:
      'text-[#fbbf24] drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] [[data-fimo-theme=light]_&]:text-[#b45309] [[data-fimo-theme=light]_&]:drop-shadow-none',
  },
  official: {
    label: 'OFFICIAL',
    classes:
      'text-[#38bdf8] drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] [[data-fimo-theme=light]_&]:text-[#0284c7] [[data-fimo-theme=light]_&]:drop-shadow-none',
  },
  super_admin: {
    label: 'SUPER ADMIN',
    classes:
      'text-[#c084fc] drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] [[data-fimo-theme=light]_&]:text-[#7c3aed] [[data-fimo-theme=light]_&]:drop-shadow-none',
  },
  admin: {
    label: 'ADMIN',
    classes:
      'text-[#fb7185] drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] [[data-fimo-theme=light]_&]:text-[#e11d48] [[data-fimo-theme=light]_&]:drop-shadow-none',
  },
  reseller: {
    label: 'RESELLER',
    classes:
      'text-[#34d399] drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] [[data-fimo-theme=light]_&]:text-[#059669] [[data-fimo-theme=light]_&]:drop-shadow-none',
  },
};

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

  const sizeClass =
    size === 'md'
      ? 'text-[10px]'
      : size === 'sm'
      ? 'text-[9px]'
      : 'text-[8.5px]';

  const scopedCountry =
    effectiveRole === 'super_admin' || effectiveRole === 'admin'
      ? assignedCountry || countryCode || ''
      : '';

  const cfg = STYLE_BY_ROLE[effectiveRole];

  return (
    <span
      className={`inline-flex items-center bg-transparent font-extrabold tracking-wider leading-none whitespace-nowrap ${sizeClass} ${cfg.classes} ${className}`}
      title={scopedCountry ? `${cfg.label} (${scopedCountry})` : cfg.label}
    >
      <span>{cfg.label}</span>
      {showCountry && scopedCountry && (
        <span className="ml-1 opacity-90">({scopedCountry})</span>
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
    <span className={`inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 ${className}`}>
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
