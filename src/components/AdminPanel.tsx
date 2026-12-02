import {
  Activity,
  ArrowLeft,
  BadgeCheck,
  Ban,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Crown,
  Diamond,
  Eye,
  EyeOff,
  Film,
  Globe,
  ImagePlus,
  LayoutDashboard,
  Lock,
  Megaphone,
  MessageSquareText,
  MicOff,
  Radio,
  RefreshCw,
  Search,
  Settings2,
  Shield,
  ShieldCheck,
  ShieldPlus,
  Sparkles,
  Store,
  Trash2,
  Unlock,
  UserCheck,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import React, {useEffect, useMemo, useState} from 'react';
import {useFimo} from '../contexts/FimoContext';
import {
  FIMO_COUNTRY_CODES,
  fimoCountryFlag,
  fimoCountryName,
  matchesExactIdOrText,
} from '../data/fimoData';
import type {AppConfig, UserPrivate, UserRole, WalletTransaction} from '../types/fimo';
import {compressImageFile, formatRelativeTime} from '../utils/imageCompress';
import {
  isCeoLocationRole,
  isGlobalLocationRole,
  ROLE_ORDER,
  RoleBadge,
  RoleBadgeList,
  resolveUserRoles,
  type StaffBadgeRole,
} from './RoleBadge';

type AdminTab =
  | 'overview'
  | 'roles'
  | 'wallet'
  | 'users'
  | 'resellers'
  | 'banners'
  | 'content'
  | 'settings';

type EditablePositionRole = Exclude<UserRole, 'ceo' | 'user'>;

const POSITION_ORDER: EditablePositionRole[] = ['official', 'super_admin', 'admin', 'reseller'];

export function AdminPanel() {
  const {
    goBack,
    myRoles,
    isCEO,
    isOfficial,
    isGlobalPower,
    isCountrySuperAdmin,
    isCountryAdmin,
    staffCountry,
    canAccessAdminPanel,
    firebaseUser,
    signInWithGoogle,
    userPrivate,
    myProfile,
    appConfig,
    homeBanners,
    adminUsers,
    adminProfiles,
    adminWalletTxs,
    adminRooms,
    adminAdmins,
    posts,
    stories,
    approveRechargeTx,
    approveWithdrawTx,
    rejectWalletTx,
    adminUpdateUser,
    adminAssignPosition,
    ceoUpdateSecretTags,
    adminAddHomeBanners,
    adminDeleteHomeBanner,
    adminModerateRoom,
    adminDeletePost,
    adminDeleteStory,
    adminSaveAppConfig,
    adminSendNotification,
    adminRevokeAdmin,
    refreshAdminStats,
    showToast,
  } = useFimo();

  const isLight = userPrivate.theme === 'light';
  const isCeoTagsHidden = Boolean(userPrivate.hideTags ?? myProfile.hideTags);
  const [ceoCountryChoice, setCeoCountryChoice] = useState<string>(
    (userPrivate.assignedCountry || myProfile.assignedCountry || myProfile.countryCode || 'BD').toUpperCase(),
  );
  const [savingCeoSecret, setSavingCeoSecret] = useState(false);
  const [tab, setTab] = useState<AdminTab>('overview');
  const [isRefreshingStats, setIsRefreshingStats] = useState(false);

  // Wallet filters
  const [txStatusFilter, setTxStatusFilter] = useState<'pending' | 'completed' | 'rejected' | 'all'>(
    'pending',
  );
  const [txTypeFilter, setTxTypeFilter] = useState<'all' | 'recharge' | 'withdraw' | 'convert' | 'admin'>(
    'all',
  );
  const [txSearch, setTxSearch] = useState('');
  const [rejectTarget, setRejectTarget] = useState<WalletTransaction | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Position / Role assignment tab state
  const [roleSearch, setRoleSearch] = useState('');
  const [rolesChoiceByUid, setRolesChoiceByUid] = useState<
    Record<string, EditablePositionRole[]>
  >({});
  const [countryChoiceByUid, setCountryChoiceByUid] = useState<Record<string, string>>({});

  // User search & edit modal
  const [userSearch, setUserSearch] = useState('');
  const [resellerSearch, setResellerSearch] = useState('');
  const [editingUser, setEditingUser] = useState<UserPrivate | null>(null);
  const [editDiamonds, setEditDiamonds] = useState('');
  const [editTCoins, setEditTCoins] = useState('');
  const [editKyc, setEditKyc] = useState(false);
  const [editRoles, setEditRoles] = useState<EditablePositionRole[]>([]);
  const [editAssignedCountry, setEditAssignedCountry] = useState('BD');
  const [editSuspended, setEditSuspended] = useState(false);
  const [editNote, setEditNote] = useState('');

  // Home Banners upload state
  const [uploadingBanners, setUploadingBanners] = useState(false);
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');

  // Content moderation sub-tab
  const [contentSubTab, setContentSubTab] = useState<'rooms' | 'posts' | 'stories'>('rooms');
  const [confirmDelete, setConfirmDelete] = useState<{
    kind: 'room' | 'post' | 'story';
    id: string;
    label: string;
  } | null>(null);

  // App config editor state
  const [cfgForm, setCfgForm] = useState<Omit<AppConfig, 'updatedAtMs'>>({
    merchantNumber: appConfig.merchantNumber,
    whatsappNumber: appConfig.whatsappNumber,
    telegramHandle: appConfig.telegramHandle,
    supportEmail: appConfig.supportEmail,
    diamondPricePer10k: appConfig.diamondPricePer10k,
    coinPayoutPer10k: appConfig.coinPayoutPer10k,
    minWithdrawCoins: appConfig.minWithdrawCoins,
    announcementText: appConfig.announcementText,
    announcementActive: appConfig.announcementActive,
    maintenanceMode: appConfig.maintenanceMode,
  });

  useEffect(() => {
    setCfgForm({
      merchantNumber: appConfig.merchantNumber,
      whatsappNumber: appConfig.whatsappNumber,
      telegramHandle: appConfig.telegramHandle,
      supportEmail: appConfig.supportEmail,
      diamondPricePer10k: appConfig.diamondPricePer10k,
      coinPayoutPer10k: appConfig.coinPayoutPer10k,
      minWithdrawCoins: appConfig.minWithdrawCoins,
      announcementText: appConfig.announcementText,
      announcementActive: appConfig.announcementActive,
      maintenanceMode: appConfig.maintenanceMode,
    });
  }, [appConfig]);

  // Broadcast notification state
  const [notifTarget, setNotifTarget] = useState<string>('all');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');

  const profileMap = useMemo(() => {
    const m = new Map<string, (typeof adminProfiles)[number]>();
    adminProfiles.forEach((p) => m.set(p.uid, p));
    return m;
  }, [adminProfiles]);

  const adminRecordMap = useMemo(() => {
    const m = new Map<string, (typeof adminAdmins)[number]>();
    adminAdmins.forEach((a) => m.set(a.uid, a));
    return m;
  }, [adminAdmins]);

  const getUserEffectiveRoles = (u: UserPrivate): StaffBadgeRole[] => {
    const prof = profileMap.get(u.uid);
    const adm = adminRecordMap.get(u.uid);
    return resolveUserRoles({
      role: u.role || prof?.role,
      roles: u.roles || prof?.roles,
      isReseller: u.isReseller || prof?.isReseller,
      fimoId: u.fimoId,
      adminRole: adm?.role,
      adminRoles: adm?.roles,
    });
  };

  const togglePosition = (
    list: EditablePositionRole[],
    pos: EditablePositionRole,
  ): EditablePositionRole[] => {
    const exists = list.includes(pos);
    const next = exists ? list.filter((r) => r !== pos) : [...list, pos];
    return POSITION_ORDER.filter((r) => next.includes(r));
  };

  const canModifyTargetUser = (
    targetRolesInput: StaffBadgeRole[] | UserRole,
    targetFimoId?: string,
  ): boolean => {
    const rolesArr: StaffBadgeRole[] = Array.isArray(targetRolesInput)
      ? targetRolesInput
      : targetRolesInput === 'user'
        ? []
        : [targetRolesInput];
    if (rolesArr.includes('ceo') || targetFimoId === '1000') return false;
    if (isGlobalPower) return true;
    if (isCountrySuperAdmin) {
      return !rolesArr.includes('official') && !rolesArr.includes('super_admin');
    }
    if (isCountryAdmin) {
      return (
        !rolesArr.includes('official') &&
        !rolesArr.includes('super_admin') &&
        !rolesArr.includes('admin')
      );
    }
    return false;
  };

  const stats = useMemo(() => {
    const now = Date.now();
    const dayAgo = now - 24 * 60 * 60 * 1000;

    const pendingRecharges = adminWalletTxs.filter(
      (t) => t.status === 'pending' && t.type === 'recharge',
    );
    const pendingWithdraws = adminWalletTxs.filter(
      (t) => t.status === 'pending' && t.type === 'withdraw',
    );
    const approvedRechargeBdt = adminWalletTxs
      .filter((t) => t.status === 'completed' && t.type === 'recharge')
      .reduce((acc, t) => acc + (t.amountBdt || 0), 0);
    const approvedWithdrawBdt = adminWalletTxs
      .filter((t) => t.status === 'completed' && t.type === 'withdraw')
      .reduce((acc, t) => acc + (t.amountBdt || 0), 0);

    const nonSuspendedUsers = adminUsers.filter((u) => !u.isSuspended);
    const activeUsers = nonSuspendedUsers.filter((u) => {
      const prof = profileMap.get(u.uid);
      return (prof?.status ?? 'Online') !== 'Offline';
    }).length;

    const dauSet = new Set<string>();
    adminUsers.forEach((u) => {
      if (u.isSuspended) return;
      if ((u.updatedAtMs && u.updatedAtMs >= dayAgo) || (u.createdAtMs && u.createdAtMs >= dayAgo)) {
        dauSet.add(u.uid);
      }
    });
    adminProfiles.forEach((p) => {
      const userRec = adminUsers.find((u) => u.uid === p.uid);
      if (userRec?.isSuspended) return;
      if ((p.updatedAtMs && p.updatedAtMs >= dayAgo) || (p.createdAtMs && p.createdAtMs >= dayAgo)) {
        dauSet.add(p.uid);
      }
    });
    adminWalletTxs.forEach((tx) => {
      if (tx.uid && tx.createdAtMs >= dayAgo) dauSet.add(tx.uid);
    });
    adminRooms.forEach((rm) => {
      if (rm.ownerUid && rm.createdAtMs >= dayAgo) dauSet.add(rm.ownerUid);
    });
    posts.forEach((post) => {
      if (post.authorUid && !post.id.startsWith('seed_') && post.createdAtMs >= dayAgo) {
        dauSet.add(post.authorUid);
      }
    });

    const newUsersToday = adminUsers.filter(
      (u) => u.createdAtMs !== undefined && u.createdAtMs >= dayAgo,
    ).length;
    const totalRoomMembers = adminRooms
      .filter((r) => r.isActive)
      .reduce((acc, r) => acc + (r.memberCount || 0), 0);
    const dauPercent =
      adminUsers.length > 0 ? Math.round((dauSet.size / adminUsers.length) * 100) : 0;

    return {
      totalUsers: adminUsers.length,
      nonSuspendedUsers: nonSuspendedUsers.length,
      activeUsers,
      dailyActiveUsers: dauSet.size,
      dauPercent,
      newUsersToday,
      verifiedUsers: adminUsers.filter((u) => u.kycVerified).length,
      suspendedUsers: adminUsers.filter((u) => u.isSuspended).length,
      totalRooms: adminRooms.length,
      activeRooms: adminRooms.filter((r) => r.isActive).length,
      totalRoomMembers,
      totalPosts: posts.filter((p) => !p.id.startsWith('seed_')).length,
      pendingRechargeCount: pendingRecharges.length,
      pendingWithdrawCount: pendingWithdraws.length,
      totalPendingCount: pendingRecharges.length + pendingWithdraws.length,
      approvedRechargeBdt,
      approvedWithdrawBdt,
    };
  }, [adminUsers, adminProfiles, profileMap, adminWalletTxs, adminRooms, posts]);

  const handleRefreshStats = async () => {
    setIsRefreshingStats(true);
    try {
      await refreshAdminStats();
    } finally {
      setIsRefreshingStats(false);
    }
  };

  const filteredTxs = useMemo(() => {
    return adminWalletTxs.filter((tx) => {
      if (txStatusFilter !== 'all' && tx.status !== txStatusFilter) return false;
      if (txTypeFilter !== 'all' && tx.type !== txTypeFilter) return false;
      const prof = profileMap.get(tx.uid);
      return matchesExactIdOrText(txSearch, {
        fimoId: tx.fimoId,
        displayName: prof?.displayName,
        uid: tx.uid,
        extraExact: [tx.trxId, tx.accountNumber, tx.provider],
      });
    });
  }, [adminWalletTxs, profileMap, txStatusFilter, txTypeFilter, txSearch]);

  const filteredUsers = useMemo(() => {
    return adminUsers.filter((u) => {
      const prof = profileMap.get(u.uid);
      return matchesExactIdOrText(userSearch, {
        fimoId: u.fimoId,
        displayName: prof?.displayName,
        email: u.email,
        uid: u.uid,
      });
    });
  }, [adminUsers, profileMap, userSearch]);

  const isCeoAccount = (u: UserPrivate) =>
    u.fimoId === '1000' || getUserEffectiveRoles(u).includes('ceo');

  const officialUsers = useMemo(
    () =>
      adminUsers.filter(
        (u) => !isCeoAccount(u) && getUserEffectiveRoles(u).includes('official'),
      ),
    [adminUsers, adminProfiles, adminAdmins],
  );

  const superAdminStaffUsers = useMemo(
    () =>
      adminUsers.filter(
        (u) => !isCeoAccount(u) && getUserEffectiveRoles(u).includes('super_admin'),
      ),
    [adminUsers, adminProfiles, adminAdmins],
  );

  const adminStaffUsers = useMemo(
    () =>
      adminUsers.filter(
        (u) => !isCeoAccount(u) && getUserEffectiveRoles(u).includes('admin'),
      ),
    [adminUsers, adminProfiles, adminAdmins],
  );

  const resellerUsers = useMemo(
    () =>
      adminUsers.filter(
        (u) => !isCeoAccount(u) && getUserEffectiveRoles(u).includes('reseller'),
      ),
    [adminUsers, adminProfiles, adminAdmins],
  );

  const matchedRoleCandidates = useMemo(() => {
    const q = roleSearch.trim();
    if (!q) return [];
    return adminUsers.filter((u) => {
      const prof = profileMap.get(u.uid);
      return matchesExactIdOrText(q, {
        fimoId: u.fimoId,
        displayName: prof?.displayName,
        email: u.email,
        uid: u.uid,
      });
    });
  }, [adminUsers, profileMap, roleSearch]);

  const matchedResellerCandidates = useMemo(() => {
    const q = resellerSearch.trim();
    if (!q) return [];
    return adminUsers.filter((u) => {
      const prof = profileMap.get(u.uid);
      return matchesExactIdOrText(q, {
        fimoId: u.fimoId,
        displayName: prof?.displayName,
        email: u.email,
        uid: u.uid,
      });
    });
  }, [adminUsers, profileMap, resellerSearch]);

  const scopedPosts = useMemo(() => {
    if (isGlobalPower) return posts;
    const targetCountry = staffCountry.toUpperCase();
    return posts.filter((p) => {
      if (p.id.startsWith('seed_')) return false;
      const postCountry = (p.countryCode || profileMap.get(p.authorUid)?.countryCode || '').toUpperCase();
      return postCountry === targetCountry;
    });
  }, [posts, isGlobalPower, staffCountry, profileMap]);

  const handleBannerFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploadingBanners(true);
    try {
      const prepared: Array<{imageUrl: string; title?: string; subtitle?: string}> = [];
      for (const file of files) {
        const compressed = await compressImageFile(file, 960, 0.72);
        if (compressed.length <= 350000) {
          prepared.push({
            imageUrl: compressed,
            title: bannerTitle.trim() || undefined,
            subtitle: bannerSubtitle.trim() || undefined,
          });
        }
      }
      if (prepared.length === 0) {
        showToast('ব্যানার ইমেজ কম্প্রেস করে আপলোড করা যায়নি।', 'error');
        return;
      }
      await adminAddHomeBanners(prepared);
      setBannerTitle('');
      setBannerSubtitle('');
    } finally {
      setUploadingBanners(false);
    }
  };

  const openUserEditor = (u: UserPrivate) => {
    const prof = profileMap.get(u.uid);
    const currentRoles = getUserEffectiveRoles(u);
    setEditingUser(u);
    setEditDiamonds(String(u.diamonds));
    setEditTCoins(String(u.tCoins));
    setEditKyc(u.kycVerified);
    setEditRoles(
      currentRoles.filter((r): r is EditablePositionRole => r !== 'ceo'),
    );
    setEditAssignedCountry(
      (
        u.assignedCountry ||
        prof?.assignedCountry ||
        prof?.countryCode ||
        u.countryCode ||
        staffCountry ||
        'BD'
      ).toUpperCase(),
    );
    setEditSuspended(Boolean(u.isSuspended));
    setEditNote('');
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    const currentRoles = getUserEffectiveRoles(editingUser);
    if (!canModifyTargetUser(currentRoles, editingUser.fimoId)) {
      showToast('এই পজিশনের ইউজার পরিবর্তন করার অনুমতি নেই।', 'error');
      return;
    }

    const patch: Parameters<typeof adminUpdateUser>[1] = {
      kycVerified: editKyc,
      isSuspended: editSuspended,
      isSearchable: !editSuspended,
      note: editNote || (isGlobalPower ? 'Global Staff adjustment' : 'Country Staff adjustment'),
    };
    if (isGlobalPower) {
      patch.diamonds = Math.max(0, Math.floor(Number(editDiamonds) || 0));
      patch.tCoins = Math.max(0, Math.floor(Number(editTCoins) || 0));
    }
    await adminUpdateUser(editingUser.uid, patch);

    const prevCountry = (
      editingUser.assignedCountry ||
      profileMap.get(editingUser.uid)?.assignedCountry ||
      ''
    ).toUpperCase();
    const prevEditable = currentRoles.filter(
      (r): r is EditablePositionRole => r !== 'ceo',
    );
    const rolesChanged = prevEditable.join(',') !== editRoles.join(',');
    const needsCountry = editRoles.includes('super_admin') || editRoles.includes('admin');
    const countryChanged = needsCountry && editAssignedCountry.toUpperCase() !== prevCountry;

    if (rolesChanged || countryChanged) {
      await adminAssignPosition({
        targetUid: editingUser.uid,
        roles: editRoles.length > 0 ? editRoles : ['user'],
        assignedCountry: editAssignedCountry,
        note: editNote,
      });
    }
    setEditingUser(null);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminSaveAppConfig(cfgForm);
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifBody.trim()) {
      showToast('টাইটেল এবং মেসেজ লিখুন।', 'error');
      return;
    }
    await adminSendNotification({
      targetUid: notifTarget,
      title: notifTitle,
      body: notifBody,
    });
    setNotifTitle('');
    setNotifBody('');
  };

  if (!canAccessAdminPanel) {
    return (
      <section className="min-h-screen bg-[#04142c] text-white flex flex-col">
        <header className="flex items-center gap-3 px-4 py-3 border-b border-[#183f73] bg-[#061c3d]">
          <button
            type="button"
            onClick={goBack}
            aria-label="Back"
            className="w-9 h-9 rounded-full bg-[#10305f] flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-base font-extrabold">Fimo Control Panel</h1>
        </header>

        <div className="flex-1 flex items-center justify-center p-5">
          <div className="w-full max-w-md rounded-3xl border border-[#24538d] bg-[#0a234c] p-6 text-center space-y-4 shadow-2xl">
            <div className="w-16 h-16 rounded-2xl bg-[#1685f8]/20 border border-[#38a5ff]/40 mx-auto flex items-center justify-center">
              <ShieldCheck className="w-9 h-9 text-[#38a5ff]" />
            </div>
            <h2 className="text-xl font-extrabold">Staff Authentication Required</h2>
            <p className="text-xs text-[#c5dbf7] leading-relaxed">
              Fimo Control Panel ব্যবহার করার জন্য আপনার নির্ধারিত CEO, Official, Super Admin বা Admin Google অ্যাকাউন্ট দিয়ে সাইন-ইন করুন।
            </p>
            {firebaseUser?.email && (
              <p className="text-[11px] px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-200">
                বর্তমান লগইন: {firebaseUser.email}
              </p>
            )}
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="w-full py-3 rounded-xl bg-[#1685f8] font-bold text-sm hover:opacity-95"
            >
              Sign in with Google Account
            </button>
            <button
              type="button"
              onClick={goBack}
              className="w-full py-2.5 rounded-xl bg-[#133568] font-semibold text-xs text-[#cde1fa]"
            >
              Back to App
            </button>
          </div>
        </div>
      </section>
    );
  }

  const navTabs: Array<{
    id: AdminTab;
    label: string;
    Icon: React.ComponentType<{className?: string}>;
  }> = [
    {id: 'overview', label: 'Overview', Icon: LayoutDashboard},
    ...(isGlobalPower || isCountrySuperAdmin
      ? [{id: 'roles' as const, label: 'Positions', Icon: Crown}]
      : []),
    ...(isGlobalPower
      ? [{id: 'wallet' as const, label: `Requests (${stats.totalPendingCount})`, Icon: Wallet}]
      : []),
    {
      id: 'users',
      label: isGlobalPower ? `Users (${stats.totalUsers})` : `${staffCountry} Users (${stats.totalUsers})`,
      Icon: Users,
    },
    {id: 'resellers', label: `Resellers (${resellerUsers.length})`, Icon: Store},
    ...(isGlobalPower
      ? [{id: 'banners' as const, label: `Banners (${homeBanners.length})`, Icon: ImagePlus}]
      : []),
    {id: 'content', label: 'Rooms & Posts', Icon: Radio},
    {
      id: 'settings',
      label: isGlobalPower ? 'App Control' : 'Notify Users',
      Icon: Settings2,
    },
  ];

  return (
    <section
      aria-label="Fimo Admin Control Center"
      className={`min-h-screen pb-14 ${
        isLight ? 'bg-[#f1f5fb] text-slate-900' : 'bg-[#04142c] text-[#eef6ff]'
      }`}
    >
      {/* Top Bar */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          isLight
            ? 'bg-white/95 border-slate-200 text-slate-900'
            : 'bg-[#061c3d]/95 border-[#173f73] text-white'
        }`}
      >
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={goBack}
              aria-label="Back"
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                isLight ? 'bg-slate-100' : 'bg-[#10305f]'
              }`}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="text-base font-extrabold truncate">
                  {isCEO
                    ? 'Fimo CEO Panel'
                    : isOfficial
                      ? 'Fimo Official Panel (Global)'
                      : isCountrySuperAdmin
                        ? `Fimo Super Admin (${staffCountry})`
                        : `Fimo Admin (${staffCountry})`}
                </h1>
                <RoleBadgeList
                  roles={myRoles}
                  role={
                    isCEO
                      ? 'ceo'
                      : isOfficial
                        ? 'official'
                        : isCountrySuperAdmin
                          ? 'super_admin'
                          : 'admin'
                  }
                  assignedCountry={userPrivate.assignedCountry || myProfile.assignedCountry || staffCountry}
                  countryCode={myProfile.countryCode}
                  hideTags={isCeoTagsHidden}
                  size="sm"
                />
              </div>
              <p className="text-[11px] opacity-70 truncate">
                User ID: <b>{userPrivate.fimoId}</b> · {isCEO ? '🌎' : isGlobalPower ? '🌐 Global' : `${fimoCountryFlag(staffCountry)} ${staffCountry}`} · {firebaseUser?.email}
              </p>
            </div>
          </div>

          {isGlobalPower && stats.totalPendingCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setTab('wallet');
                setTxStatusFilter('pending');
              }}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500 text-slate-950 text-xs font-extrabold shadow animate-pulse"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>{stats.totalPendingCount} Pending</span>
            </button>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-5xl mx-auto px-4 pb-2.5 flex gap-1.5 overflow-x-auto no-scrollbar">
          {navTabs.map(({id, label, Icon}) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                tab === id
                  ? 'bg-[#1685f8] text-white shadow'
                  : isLight
                    ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    : 'bg-[#0e2a58] text-[#bdd5f2] hover:bg-[#153a76]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 pt-4 space-y-5">
        {/* TAB 1: OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-4">
            {!isGlobalPower && (
              <div className="rounded-2xl border border-purple-400/40 bg-purple-500/15 p-4 flex items-center justify-between gap-3">
                <div>
                  <b className="text-sm text-purple-200 block">
                    {isCountrySuperAdmin
                      ? `Country Super Admin Scope: ${fimoCountryFlag(staffCountry)} ${fimoCountryName(staffCountry)} (${staffCountry})`
                      : `Country Admin Scope: ${fimoCountryFlag(staffCountry)} ${fimoCountryName(staffCountry)} (${staffCountry})`}
                  </b>
                  <p className="text-xs opacity-85 mt-0.5">
                    {isCountrySuperAdmin
                      ? 'আপনি আপনার দেশের Admin, Reseller, User, KYC, রুম ও পোস্ট পরিচালনা করতে পারবেন।'
                      : 'Country Super Admin-এর সহযোগী হিসেবে আপনি আপনার দেশের Reseller, User, KYC, রুম ও পোস্ট পরিচালনা করতে পারবেন।'}
                  </p>
                </div>
              </div>
            )}

            {isGlobalPower && stats.totalPendingCount > 0 && (
              <div className="rounded-2xl border border-amber-400/40 bg-amber-500/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <b className="text-sm text-amber-300 block">
                    {stats.pendingRechargeCount}টি Recharge ও {stats.pendingWithdrawCount}টি Withdraw অনুরোধ অপেক্ষমান আছে
                  </b>
                  <p className="text-xs opacity-85 mt-0.5">
                    TrxID যাচাই করে অনুমোদন বা বাতিল করতে Requests ট্যাবে যান।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTab('wallet');
                    setTxStatusFilter('pending');
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold shrink-0"
                >
                  Review Requests
                </button>
              </div>
            )}

            {/* Firestore Summary Statistics Widget */}
            <section
              aria-label="Firestore Summary Statistics"
              className={`rounded-2xl border p-4 space-y-3 ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-[#38a5ff]" />
                    <span>Summary Statistics</span>
                  </h2>
                  <p className="text-[11px] opacity-70 mt-0.5">
                    {!isGlobalPower
                      ? `Live overview for ${staffCountry} region`
                      : '🌐 Global live overview from Firestore collections'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRefreshStats()}
                  disabled={isRefreshingStats}
                  aria-label="Refresh Firestore statistics"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    isLight
                      ? 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                      : 'bg-[#12366d] text-[#d6e7ff] hover:bg-[#19468b]'
                  } disabled:opacity-60`}
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isRefreshingStats ? 'animate-spin' : ''}`}
                  />
                  <span>{isRefreshingStats ? 'Syncing...' : 'Refresh'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div
                  className={`rounded-xl border p-3.5 ${
                    isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#061836] border-[#1f4c85]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold opacity-75">Active Users</span>
                    <Users className="w-4 h-4 text-emerald-400" />
                  </div>
                  <p className="text-2xl font-extrabold mt-1.5 text-emerald-400">
                    {stats.activeUsers.toLocaleString()}
                  </p>
                  <p className="text-[11px] opacity-75 mt-1">
                    {stats.nonSuspendedUsers.toLocaleString()} active accounts ·{' '}
                    {stats.suspendedUsers} suspended
                  </p>
                </div>

                <div
                  className={`rounded-xl border p-3.5 ${
                    isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#061836] border-[#1f4c85]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold opacity-75">Total Party Rooms</span>
                    <Radio className="w-4 h-4 text-[#38a5ff]" />
                  </div>
                  <p className="text-2xl font-extrabold mt-1.5 text-[#38a5ff]">
                    {stats.totalRooms.toLocaleString()}
                  </p>
                  <p className="text-[11px] opacity-75 mt-1">
                    {stats.activeRooms.toLocaleString()} live now ·{' '}
                    {stats.totalRoomMembers.toLocaleString()} members
                  </p>
                </div>

                <div
                  className={`rounded-xl border p-3.5 ${
                    isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#061836] border-[#1f4c85]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold opacity-75">
                      Daily Active Users (24h)
                    </span>
                    <CalendarClock className="w-4 h-4 text-amber-400" />
                  </div>
                  <p className="text-2xl font-extrabold mt-1.5 text-amber-400">
                    {stats.dailyActiveUsers.toLocaleString()}
                  </p>
                  <p className="text-[11px] opacity-75 mt-1">
                    {stats.dauPercent}% of {stats.totalUsers.toLocaleString()} users ·{' '}
                    {stats.newUsersToday} new today
                  </p>
                </div>
              </div>
            </section>

            <div className={`grid grid-cols-2 ${isGlobalPower ? 'sm:grid-cols-4' : 'sm:grid-cols-2'} gap-3`}>
              <div
                className={`rounded-2xl border p-4 ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
                }`}
              >
                <span className="text-[11px] opacity-70 font-semibold">Total Users</span>
                <p className="text-2xl font-extrabold mt-1">{stats.totalUsers}</p>
                <span className="text-[11px] text-[#38a5ff]">
                  {stats.verifiedUsers} KYC Verified
                </span>
              </div>

              <div
                className={`rounded-2xl border p-4 ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
                }`}
              >
                <span className="text-[11px] opacity-70 font-semibold">Active Party Rooms</span>
                <p className="text-2xl font-extrabold mt-1">{stats.activeRooms}</p>
                <span className="text-[11px] text-emerald-400">
                  {adminRooms.length} Total Rooms
                </span>
              </div>

              {isGlobalPower && (
                <>
                  <div
                    className={`rounded-2xl border p-4 ${
                      isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
                    }`}
                  >
                    <span className="text-[11px] opacity-70 font-semibold">Approved Recharges</span>
                    <p className="text-2xl font-extrabold mt-1 text-[#38a5ff]">
                      ৳{stats.approvedRechargeBdt.toLocaleString()}
                    </p>
                    <span className="text-[11px] opacity-70">
                      {stats.pendingRechargeCount} pending
                    </span>
                  </div>

                  <div
                    className={`rounded-2xl border p-4 ${
                      isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
                    }`}
                  >
                    <span className="text-[11px] opacity-70 font-semibold">Paid Withdrawals</span>
                    <p className="text-2xl font-extrabold mt-1 text-amber-400">
                      ৳{stats.approvedWithdrawBdt.toLocaleString()}
                    </p>
                    <span className="text-[11px] opacity-70">
                      {stats.pendingWithdrawCount} pending
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Quick Actions */}
            <div
              className={`rounded-2xl border p-4 space-y-3 ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
              }`}
            >
              <h2 className="text-sm font-extrabold">Quick Controls</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {isCEO && (
                  <button
                    type="button"
                    onClick={() => setTab('roles')}
                    className="p-3 rounded-xl bg-gradient-to-br from-[#2a1947] to-[#17285e] border border-amber-400/40 text-amber-200 text-xs font-extrabold flex flex-col items-start gap-1.5 hover:opacity-95"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>
                      CEO Secret Power {isCeoTagsHidden ? '(Hidden)' : `(${myRoles.length} Tags)`}
                    </span>
                  </button>
                )}
                {(isGlobalPower || isCountrySuperAdmin) && (
                  <button
                    type="button"
                    onClick={() => setTab('roles')}
                    className="p-3 rounded-xl bg-[#12366d] text-white text-xs font-bold flex flex-col items-start gap-1.5 hover:bg-[#18468c]"
                  >
                    <Crown className="w-4 h-4 text-amber-300" />
                    <span>Positions &amp; Roles</span>
                  </button>
                )}
                {isGlobalPower && (
                  <button
                    type="button"
                    onClick={() => setTab('wallet')}
                    className="p-3 rounded-xl bg-[#12366d] text-white text-xs font-bold flex flex-col items-start gap-1.5 hover:bg-[#18468c]"
                  >
                    <Diamond className="w-4 h-4 text-[#38a5ff]" />
                    <span>Approve Recharges</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setTab('resellers')}
                  className="p-3 rounded-xl bg-[#12366d] text-white text-xs font-bold flex flex-col items-start gap-1.5 hover:bg-[#18468c]"
                >
                  <Store className="w-4 h-4 text-cyan-300" />
                  <span>Diamond Resellers ({resellerUsers.length})</span>
                </button>
                {isGlobalPower && (
                  <button
                    type="button"
                    onClick={() => setTab('banners')}
                    className="p-3 rounded-xl bg-[#12366d] text-white text-xs font-bold flex flex-col items-start gap-1.5 hover:bg-[#18468c]"
                  >
                    <ImagePlus className="w-4 h-4 text-violet-300" />
                    <span>Home Banners ({homeBanners.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setTab('users')}
                  className="p-3 rounded-xl bg-[#12366d] text-white text-xs font-bold flex flex-col items-start gap-1.5 hover:bg-[#18468c]"
                >
                  <UserCheck className="w-4 h-4 text-emerald-400" />
                  <span>{isGlobalPower ? 'Manage Users & Coins' : `Manage ${staffCountry} Users`}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('content')}
                  className="p-3 rounded-xl bg-[#12366d] text-white text-xs font-bold flex flex-col items-start gap-1.5 hover:bg-[#18468c]"
                >
                  <Radio className="w-4 h-4 text-pink-400" />
                  <span>Moderate Rooms &amp; Posts</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('settings')}
                  className="p-3 rounded-xl bg-[#12366d] text-white text-xs font-bold flex flex-col items-start gap-1.5 hover:bg-[#18468c]"
                >
                  <Megaphone className="w-4 h-4 text-amber-400" />
                  <span>{isGlobalPower ? 'Rates & Broadcast' : 'Send Notification'}</span>
                </button>
              </div>
            </div>

            {/* Staff Hierarchy & Appointed Team */}
            {(isGlobalPower || isCountrySuperAdmin) && (
              <div
                className={`rounded-2xl border p-4 space-y-3 ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold flex items-center gap-1.5">
                    <Crown className="w-4 h-4 text-amber-400" />
                    <span>Appointed Team ({adminAdmins.length})</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('roles')}
                    className="text-xs font-bold text-[#38a5ff]"
                  >
                    Manage Positions →
                  </button>
                </div>
                {(() => {
                  const ceoUserRec = adminUsers.find((u) => u.fimoId === '1000');
                  const ceoProfRec = ceoUserRec ? profileMap.get(ceoUserRec.uid) : undefined;
                  const ceoHidden = Boolean(
                    ceoUserRec?.hideTags ?? ceoProfRec?.hideTags ?? (isCEO ? isCeoTagsHidden : false),
                  );
                  const ceoDisplayRoles = ceoUserRec
                    ? getUserEffectiveRoles(ceoUserRec)
                    : isCEO
                      ? myRoles
                      : (['ceo'] as StaffBadgeRole[]);
                  return (
                    <div className="text-xs p-3 rounded-xl bg-amber-500/10 border border-amber-400/25 flex items-center justify-between gap-2">
                      <div>
                        <b className="block">fimolive.bd@gmail.com (ID: 1000) · 🌐 Global</b>
                        <span className="opacity-75">Global All Power · Permanent CEO</span>
                      </div>
                      <RoleBadgeList
                        roles={ceoDisplayRoles}
                        fimoId="1000"
                        assignedCountry={ceoUserRec?.assignedCountry || ceoProfRec?.assignedCountry}
                        countryCode={ceoProfRec?.countryCode || ceoUserRec?.countryCode}
                        hideTags={ceoHidden}
                        size="sm"
                      />
                    </div>
                  );
                })()}
                {adminAdmins.map((adm) => {
                  const admProf = profileMap.get(adm.uid);
                  const admUser = adminUsers.find((u) => u.uid === adm.uid);
                  const admRoles = resolveUserRoles({
                    adminRole: adm.role,
                    adminRoles: adm.roles,
                    role: admUser?.role || admProf?.role,
                    roles: admUser?.roles || admProf?.roles,
                    isReseller: admUser?.isReseller || admProf?.isReseller,
                    fimoId: admUser?.fimoId || admProf?.fimoId,
                  });
                  const canRevoke =
                    isGlobalPower ||
                    (isCountrySuperAdmin &&
                      !admRoles.includes('official') &&
                      !admRoles.includes('super_admin') &&
                      adm.assignedCountry?.toUpperCase() === staffCountry);
                  return (
                    <div
                      key={adm.uid}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                        isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0f2c5b] border-[#214f8a]'
                      }`}
                    >
                      <div className="min-w-0">
                        <b className="truncate block">{adm.displayName}</b>
                        <span className="opacity-75 truncate block mt-0.5">
                          {isGlobalLocationRole(admRoles, admUser?.fimoId || admProf?.fimoId)
                            ? '🌐 Global'
                            : adm.assignedCountry
                              ? `${fimoCountryFlag(adm.assignedCountry)} ${adm.assignedCountry}`
                              : fimoCountryFlag(admProf?.countryCode || 'BD')}{' '}
                          · {adm.email || adm.uid}
                        </span>
                        <RoleBadgeList
                          roles={admRoles}
                          assignedCountry={adm.assignedCountry}
                          countryCode={admProf?.countryCode}
                          hideTags={Boolean(admUser?.hideTags ?? admProf?.hideTags)}
                          size="xs"
                          className="mt-1"
                        />
                      </div>
                      {canRevoke && (
                        <button
                          type="button"
                          onClick={() => void adminRevokeAdmin(adm.uid)}
                          className="px-2.5 py-1 rounded-lg bg-red-500/20 text-red-400 font-bold shrink-0"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB: POSITIONS & ROLE MANAGEMENT */}
        {tab === 'roles' && (isGlobalPower || isCountrySuperAdmin) && (
          <div className="space-y-4">
            {/* CEO SECRET POWER (Strictly visible only to CEO) */}
            {isCEO && (
              <div className="rounded-2xl border border-amber-400/45 bg-gradient-to-br from-[#23153c] via-[#171d4d] to-[#0a234c] text-white p-4 space-y-3.5 shadow-lg">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5 text-amber-300" />
                    </span>
                    <div>
                      <h2 className="text-sm font-extrabold text-amber-200">
                        CEO Secret Power (Self Tags &amp; Stealth Mode)
                      </h2>
                      <p className="text-[11px] text-amber-100/80">
                        নিজের আইডিতে (ID: {userPrivate.fimoId}) একসাথে সব ট্যাগ যোগ করুন অথবা সব ট্যাগ Hide রাখুন — ট্যাগ Hide করলেও ক্ষমতা একবিন্দুও কমবে না।
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={savingCeoSecret}
                    onClick={async () => {
                      setSavingCeoSecret(true);
                      try {
                        await ceoUpdateSecretTags({
                          hideTags: !isCeoTagsHidden,
                          assignedCountry: ceoCountryChoice,
                        });
                      } finally {
                        setSavingCeoSecret(false);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border transition disabled:opacity-60 ${
                      isCeoTagsHidden
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                    }`}
                  >
                    {isCeoTagsHidden ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Stealth ON · ট্যাগ দেখান</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>সব ট্যাগ Hide করুন</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Private CEO-only live preview */}
                <div className="rounded-xl bg-black/25 border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-amber-200/80 font-bold">Saved Tags Preview:</span>
                    <RoleBadgeList
                      roles={myRoles}
                      assignedCountry={userPrivate.assignedCountry || ceoCountryChoice}
                      countryCode={myProfile.countryCode}
                      hideTags={false}
                      size="xs"
                    />
                  </div>
                  <span
                    className={`text-[11px] font-extrabold ${
                      isCeoTagsHidden ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    {isCeoTagsHidden
                      ? 'Public View: Hidden (Power 100% Active)'
                      : 'Public View: Visible'}
                  </span>
                </div>

                {/* 1-click presets & individual tag toggles */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={savingCeoSecret}
                    onClick={async () => {
                      setSavingCeoSecret(true);
                      try {
                        await ceoUpdateSecretTags({
                          roles: [...ROLE_ORDER],
                          assignedCountry: ceoCountryChoice,
                        });
                      } finally {
                        setSavingCeoSecret(false);
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 text-xs font-extrabold shadow disabled:opacity-60"
                  >
                    সব ট্যাগ Add করুন (All 5 Tags)
                  </button>
                  <button
                    type="button"
                    disabled={savingCeoSecret}
                    onClick={async () => {
                      setSavingCeoSecret(true);
                      try {
                        await ceoUpdateSecretTags({
                          roles: ['ceo'],
                        });
                      } finally {
                        setSavingCeoSecret(false);
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-[#102d5c] border border-[#2a599c] text-white text-xs font-bold disabled:opacity-60"
                  >
                    শুধু CEO রাখুন
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {ROLE_ORDER.map((r) => {
                    const active = myRoles.includes(r);
                    const isCeoLocked = r === 'ceo';
                    const label =
                      r === 'ceo'
                        ? 'CEO (Permanent)'
                        : r === 'official'
                          ? 'Official'
                          : r === 'super_admin'
                            ? 'Super Admin'
                            : r === 'admin'
                              ? 'Admin'
                              : 'Reseller';
                    return (
                      <button
                        key={r}
                        type="button"
                        disabled={isCeoLocked || savingCeoSecret}
                        onClick={async () => {
                          if (isCeoLocked) return;
                          const next = active
                            ? myRoles.filter((item) => item !== r)
                            : [...myRoles, r];
                          setSavingCeoSecret(true);
                          try {
                            await ceoUpdateSecretTags({
                              roles: ROLE_ORDER.filter(
                                (item) => item === 'ceo' || next.includes(item),
                              ),
                              assignedCountry: ceoCountryChoice,
                            });
                          } finally {
                            setSavingCeoSecret(false);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold transition ${
                          active
                            ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                            : 'bg-[#071a38] border-[#254f88] text-[#9cb8dc]'
                        } ${isCeoLocked ? 'opacity-90 cursor-default' : 'disabled:opacity-60'}`}
                      >
                        {active ? '✓ ' : '+ '}
                        {label}
                      </button>
                    );
                  })}

                  {(myRoles.includes('super_admin') || myRoles.includes('admin')) && (
                    <select
                      value={ceoCountryChoice}
                      onChange={async (e) => {
                        const nextCode = e.target.value;
                        setCeoCountryChoice(nextCode);
                        setSavingCeoSecret(true);
                        try {
                          await ceoUpdateSecretTags({
                            roles: myRoles,
                            assignedCountry: nextCode,
                          });
                        } finally {
                          setSavingCeoSecret(false);
                        }
                      }}
                      className="rounded-xl bg-[#071a38] border border-amber-400/40 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      {FIMO_COUNTRY_CODES.map((c) => (
                        <option key={c} value={c}>
                          {fimoCountryFlag(c)} {c}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            )}

            {/* Hierarchy Powers Overview */}
            <div
              className={`rounded-2xl border p-4 space-y-3 ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
              }`}
            >
              <h2 className="text-sm font-extrabold flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-400" />
                <span>পজিশন এবং পাওয়ার সিস্টেম (Global &amp; Country Hierarchy)</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 space-y-1">
                  <RoleBadge role="ceo" size="sm" />
                  <p className="opacity-90 mt-1">
                    🌐 গ্লোবাল Power 💪 — সম্পূর্ণ অ্যাপ, Global Config ও সব পজিশনের পূর্ণ ক্ষমতা। প্রোফাইলে 🌐 Global দেখাবে।
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-400/30 space-y-1">
                  <RoleBadge role="official" size="sm" />
                  <p className="opacity-90 mt-1">
                    🌐 CEO-এর সহযোগী — CEO-কে রিমুভ করা ছাড়া সম্পূর্ণ অ্যাপের সব গ্লোবাল Power। প্রোফাইলে 🌐 Global দেখাবে।
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-400/30 space-y-1">
                  <RoleBadge role="super_admin" assignedCountry="BD" size="sm" />
                  <p className="opacity-90 mt-1">
                    দেশ ভিত্তিক সব Power — নির্ধারিত দেশের Admin, Reseller ও ইউজার, KYC এবং রুম/পোস্ট পরিচালনা। নিজ দেশের পতাকা দেখাবে।
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-400/30 space-y-1">
                  <RoleBadge role="admin" assignedCountry="BD" size="sm" />
                  <p className="opacity-90 mt-1">
                    দেশ ভিত্তিক Super Admin-এর সহযোগী — নির্ধারিত দেশের Reseller ও ইউজার পরিচালনা। নিজ দেশের পতাকা দেখাবে।
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/30 space-y-1">
                  <RoleBadge role="reseller" size="sm" />
                  <p className="opacity-90 mt-1">
                    Global User Diamond Transfer 🌐 — বিশ্বের যেকোনো দেশের ইউজারকে ডায়মন্ড ট্রান্সফার করতে পারবে। নিজ দেশের পতাকা দেখাবে।
                  </p>
                </div>
              </div>
            </div>

            {/* Search & Assign Position */}
            <div
              className={`rounded-2xl border p-4 space-y-3 ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
              }`}
            >
              <div>
                <h2 className="text-sm font-extrabold flex items-center gap-2">
                  <ShieldPlus className="w-4 h-4 text-[#38a5ff]" />
                  <span>ইউজার ID সার্চ করে পজিশন সেট করুন</span>
                </h2>
                <p className="text-xs opacity-75 mt-0.5">
                  {isGlobalPower
                    ? 'যেকোনো ইউজারকে ১টি বা একাধিক পজিশন (Official, Super Admin, Admin, Reseller) দিন — সাথে সাথে তার প্রোফাইলে ট্যাগ চলে যাবে।'
                    : `${staffCountry} দেশের ইউজারদের Admin বা Reseller পজিশন নির্ধারণ করুন।`}
                </p>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={roleSearch}
                  onChange={(e) => setRoleSearch(e.target.value)}
                  placeholder="User ID (যেমন: 1005), নাম বা ইমেইল লিখে Search করুন..."
                  className={`w-full rounded-xl border pl-10 pr-4 py-2.5 text-sm outline-none ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-[#061836] border-[#2d588a] text-white'
                  }`}
                />
              </div>

              {roleSearch.trim() !== '' && (
                <div className="space-y-2.5 pt-1">
                  {matchedRoleCandidates.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/20 p-4 text-center text-xs opacity-75">
                      "{roleSearch.trim()}" দিয়ে কোনো ইউজার পাওয়া যায়নি।
                    </div>
                  ) : (
                    matchedRoleCandidates.map((u) => {
                      const prof = profileMap.get(u.uid);
                      const currentRoles = getUserEffectiveRoles(u);
                      const defaultEditable = currentRoles.filter(
                        (r): r is EditablePositionRole => r !== 'ceo',
                      );
                      const selectedRoles = rolesChoiceByUid[u.uid] ?? defaultEditable;
                      const selectedCountry =
                        countryChoiceByUid[u.uid] ??
                        (isCountrySuperAdmin && !isGlobalPower
                          ? staffCountry
                          : (
                              u.assignedCountry ||
                              prof?.assignedCountry ||
                              prof?.countryCode ||
                              u.countryCode ||
                              'BD'
                            ).toUpperCase());
                      const allowedToEdit = canModifyTargetUser(currentRoles, u.fimoId);
                      const needsCountryPicker =
                        selectedRoles.includes('super_admin') || selectedRoles.includes('admin');
                      const userIsGlobal = isGlobalLocationRole(currentRoles, u.fimoId);

                      return (
                        <div
                          key={u.uid}
                          className={`rounded-xl border p-3.5 space-y-3 ${
                            isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#061836] border-[#214f8a]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-10 h-10 rounded-full bg-[#1685f8] text-white font-extrabold flex items-center justify-center overflow-hidden shrink-0">
                                {prof?.avatarUrl ? (
                                  <img
                                    src={prof.avatarUrl}
                                    alt=""
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  (prof?.displayName || 'F').charAt(0).toUpperCase()
                                )}
                              </div>
                              <div className="min-w-0">
                                <b className="text-sm truncate block">{prof?.displayName || 'Fimo User'}</b>
                                <p className="text-xs opacity-75 truncate">
                                  ID: <b>{u.fimoId}</b> ·{' '}
                                  {isCeoLocationRole(currentRoles, u.fimoId, u.role)
                                    ? '🌎'
                                    : userIsGlobal
                                      ? '🌐 Global'
                                      : `${fimoCountryFlag(prof?.countryCode || u.countryCode || 'BD')} ${prof?.countryCode || u.countryCode || 'BD'}`}{' '}
                                  · {u.email || u.uid}
                                </p>
                                <RoleBadgeList
                                  roles={currentRoles}
                                  fimoId={u.fimoId}
                                  assignedCountry={u.assignedCountry || prof?.assignedCountry}
                                  countryCode={prof?.countryCode || u.countryCode}
                                  hideTags={Boolean(u.hideTags ?? prof?.hideTags)}
                                  size="xs"
                                  className="mt-1"
                                />
                              </div>
                            </div>
                          </div>

                          {!allowedToEdit ? (
                            <p className="text-[11px] text-amber-300 font-semibold">
                              এই পজিশনটি পরিবর্তন করার অনুমতি নেই।
                            </p>
                          ) : (
                            <div className="space-y-2.5">
                              <div className="flex flex-wrap gap-2">
                                {isGlobalPower && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRolesChoiceByUid((prev) => ({
                                          ...prev,
                                          [u.uid]: togglePosition(selectedRoles, 'official'),
                                        }))
                                      }
                                      className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold transition ${
                                        selectedRoles.includes('official')
                                          ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                                          : isLight
                                            ? 'bg-white border-slate-300 text-slate-700'
                                            : 'bg-[#0a234c] border-[#2d588a] text-[#bdd5f2]'
                                      }`}
                                    >
                                      {selectedRoles.includes('official') ? '✓ ' : ''}Official (Global)
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRolesChoiceByUid((prev) => ({
                                          ...prev,
                                          [u.uid]: togglePosition(selectedRoles, 'super_admin'),
                                        }))
                                      }
                                      className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold transition ${
                                        selectedRoles.includes('super_admin')
                                          ? 'bg-purple-500/25 border-purple-400 text-purple-200'
                                          : isLight
                                            ? 'bg-white border-slate-300 text-slate-700'
                                            : 'bg-[#0a234c] border-[#2d588a] text-[#bdd5f2]'
                                      }`}
                                    >
                                      {selectedRoles.includes('super_admin') ? '✓ ' : ''}Super Admin (Country)
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRolesChoiceByUid((prev) => ({
                                      ...prev,
                                      [u.uid]: togglePosition(selectedRoles, 'admin'),
                                    }))
                                  }
                                  className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold transition ${
                                    selectedRoles.includes('admin')
                                      ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                                      : isLight
                                        ? 'bg-white border-slate-300 text-slate-700'
                                        : 'bg-[#0a234c] border-[#2d588a] text-[#bdd5f2]'
                                  }`}
                                >
                                  {selectedRoles.includes('admin') ? '✓ ' : ''}Admin (Country)
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRolesChoiceByUid((prev) => ({
                                      ...prev,
                                      [u.uid]: togglePosition(selectedRoles, 'reseller'),
                                    }))
                                  }
                                  className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold transition ${
                                    selectedRoles.includes('reseller')
                                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                                      : isLight
                                        ? 'bg-white border-slate-300 text-slate-700'
                                        : 'bg-[#0a234c] border-[#2d588a] text-[#bdd5f2]'
                                  }`}
                                >
                                  {selectedRoles.includes('reseller') ? '✓ ' : ''}Reseller (Global)
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRolesChoiceByUid((prev) => ({
                                      ...prev,
                                      [u.uid]: [],
                                    }))
                                  }
                                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
                                    selectedRoles.length === 0
                                      ? 'bg-[#1685f8]/25 border-[#38a5ff] text-[#93c5fd]'
                                      : isLight
                                        ? 'bg-white border-slate-300 text-slate-600'
                                        : 'bg-[#0a234c] border-[#2d588a] text-[#9bb9dc]'
                                  }`}
                                >
                                  {selectedRoles.length === 0 ? '✓ ' : ''}General User
                                </button>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {needsCountryPicker && (
                                  <select
                                    value={selectedCountry}
                                    disabled={!isGlobalPower}
                                    onChange={(e) =>
                                      setCountryChoiceByUid((prev) => ({
                                        ...prev,
                                        [u.uid]: e.target.value,
                                      }))
                                    }
                                    className={`rounded-xl border px-3 py-2 text-xs font-bold outline-none disabled:opacity-70 ${
                                      isLight
                                        ? 'bg-white border-slate-300 text-slate-900'
                                        : 'bg-[#0a234c] border-[#2d588a] text-white'
                                    }`}
                                  >
                                    {FIMO_COUNTRY_CODES.map((code) => (
                                      <option key={code} value={code}>
                                        {fimoCountryFlag(code)} {fimoCountryName(code)} ({code})
                                      </option>
                                    ))}
                                  </select>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    void adminAssignPosition({
                                      targetUid: u.uid,
                                      roles: selectedRoles.length > 0 ? selectedRoles : ['user'],
                                      assignedCountry: selectedCountry,
                                    })
                                  }
                                  className="px-4 py-2 rounded-xl bg-[#1685f8] text-white text-xs font-extrabold shadow"
                                >
                                  Save Positions ({selectedRoles.length > 0 ? selectedRoles.length : 'User'})
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Staff Directory */}
            <div
              className={`rounded-2xl border p-4 space-y-4 ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
              }`}
            >
              <h3 className="text-sm font-extrabold flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#38a5ff]" />
                <span>সক্রিয় পজিশন তালিকা (Active Staff Directory)</span>
              </h3>

              {/* Global Officials */}
              {isGlobalPower && (
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider opacity-70">
                    Global Officials ({officialUsers.length})
                  </p>
                  {officialUsers.length === 0 ? (
                    <p className="text-xs opacity-60">কোনো Global Official নিয়োগ দেওয়া হয়নি।</p>
                  ) : (
                    officialUsers.map((u) => {
                      const prof = profileMap.get(u.uid);
                      const userRoles = getUserEffectiveRoles(u);
                      const remaining = userRoles.filter(
                        (r): r is EditablePositionRole => r !== 'ceo' && r !== 'official',
                      );
                      return (
                        <div
                          key={u.uid}
                          className={`rounded-xl border p-3 flex items-center justify-between gap-2 text-xs ${
                            isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0f2c5b] border-[#214f8a]'
                          }`}
                        >
                          <div className="min-w-0">
                            <b className="truncate block">{prof?.displayName || 'Official'}</b>
                            <span className="opacity-75 truncate block mt-0.5">
                              ID: {u.fimoId} · 🌐 Global · {u.email || u.uid}
                            </span>
                            <RoleBadgeList
                              roles={userRoles}
                              fimoId={u.fimoId}
                              assignedCountry={u.assignedCountry || prof?.assignedCountry}
                              countryCode={prof?.countryCode || u.countryCode}
                              hideTags={Boolean(u.hideTags ?? prof?.hideTags)}
                              size="xs"
                              className="mt-1"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void adminAssignPosition({
                                targetUid: u.uid,
                                roles: remaining.length > 0 ? remaining : ['user'],
                                assignedCountry: u.assignedCountry || prof?.assignedCountry,
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 font-bold shrink-0"
                          >
                            Remove Official
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Country Super Admins */}
              {isGlobalPower && (
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <p className="text-[11px] font-bold uppercase tracking-wider opacity-70">
                    Country Super Admins ({superAdminStaffUsers.length})
                  </p>
                  {superAdminStaffUsers.length === 0 ? (
                    <p className="text-xs opacity-60">কোনো Country Super Admin নিয়োগ দেওয়া হয়নি।</p>
                  ) : (
                    superAdminStaffUsers.map((u) => {
                      const prof = profileMap.get(u.uid);
                      const userRoles = getUserEffectiveRoles(u);
                      const remaining = userRoles.filter(
                        (r): r is EditablePositionRole => r !== 'ceo' && r !== 'super_admin',
                      );
                      const cCode = (
                        u.assignedCountry ||
                        prof?.assignedCountry ||
                        prof?.countryCode ||
                        'BD'
                      ).toUpperCase();
                      return (
                        <div
                          key={u.uid}
                          className={`rounded-xl border p-3 flex items-center justify-between gap-2 text-xs ${
                            isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0f2c5b] border-[#214f8a]'
                          }`}
                        >
                          <div className="min-w-0">
                            <b className="truncate block">{prof?.displayName || 'Super Admin'}</b>
                            <span className="opacity-75 truncate block mt-0.5">
                              ID: {u.fimoId} · Country: {fimoCountryFlag(cCode)} {fimoCountryName(cCode)}
                            </span>
                            <RoleBadgeList
                              roles={userRoles}
                              fimoId={u.fimoId}
                              assignedCountry={cCode}
                              countryCode={prof?.countryCode || u.countryCode}
                              hideTags={Boolean(u.hideTags ?? prof?.hideTags)}
                              size="xs"
                              className="mt-1"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void adminAssignPosition({
                                targetUid: u.uid,
                                roles: remaining.length > 0 ? remaining : ['user'],
                                assignedCountry: cCode,
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 font-bold shrink-0"
                          >
                            Remove Super Admin
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Country Admins */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <p className="text-[11px] font-bold uppercase tracking-wider opacity-70">
                  Country Admins ({adminStaffUsers.length})
                </p>
                {adminStaffUsers.length === 0 ? (
                  <p className="text-xs opacity-60">কোনো Admin নিয়োগ দেওয়া হয়নি।</p>
                ) : (
                  adminStaffUsers.map((u) => {
                    const prof = profileMap.get(u.uid);
                    const userRoles = getUserEffectiveRoles(u);
                    const canRemoveAdmin = canModifyTargetUser(userRoles, u.fimoId);
                    const remaining = userRoles.filter(
                      (r): r is EditablePositionRole => r !== 'ceo' && r !== 'admin',
                    );
                    const cCode = (
                      u.assignedCountry ||
                      prof?.assignedCountry ||
                      prof?.countryCode ||
                      'BD'
                    ).toUpperCase();
                    return (
                      <div
                        key={u.uid}
                        className={`rounded-xl border p-3 flex items-center justify-between gap-2 text-xs ${
                          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0f2c5b] border-[#214f8a]'
                        }`}
                      >
                        <div className="min-w-0">
                          <b className="truncate block">{prof?.displayName || 'Admin'}</b>
                          <span className="opacity-75 truncate block mt-0.5">
                            ID: {u.fimoId} · {fimoCountryFlag(cCode)} {fimoCountryName(cCode)} · {u.email || u.uid}
                          </span>
                          <RoleBadgeList
                            roles={userRoles}
                            fimoId={u.fimoId}
                            assignedCountry={cCode}
                            countryCode={prof?.countryCode || u.countryCode}
                            hideTags={Boolean(u.hideTags ?? prof?.hideTags)}
                            size="xs"
                            className="mt-1"
                          />
                        </div>
                        {canRemoveAdmin && (
                          <button
                            type="button"
                            onClick={() =>
                              void adminAssignPosition({
                                targetUid: u.uid,
                                roles: remaining.length > 0 ? remaining : ['user'],
                                assignedCountry: cCode,
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 font-bold shrink-0"
                          >
                            Remove Admin
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Global Diamond Resellers */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <p className="text-[11px] font-bold uppercase tracking-wider opacity-70">
                  Global Diamond Resellers ({resellerUsers.length})
                </p>
                {resellerUsers.length === 0 ? (
                  <p className="text-xs opacity-60">কোনো Reseller নিয়োগ দেওয়া হয়নি।</p>
                ) : (
                  resellerUsers.map((u) => {
                    const prof = profileMap.get(u.uid);
                    const userRoles = getUserEffectiveRoles(u);
                    const canRemoveReseller = canModifyTargetUser(userRoles, u.fimoId);
                    const remaining = userRoles.filter(
                      (r): r is EditablePositionRole => r !== 'ceo' && r !== 'reseller',
                    );
                    const cCode = (prof?.countryCode || u.countryCode || 'BD').toUpperCase();
                    return (
                      <div
                        key={u.uid}
                        className={`rounded-xl border p-3 flex items-center justify-between gap-2 text-xs ${
                          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0f2c5b] border-[#214f8a]'
                        }`}
                      >
                        <div className="min-w-0">
                          <b className="truncate block">{prof?.displayName || 'Reseller'}</b>
                          <span className="opacity-75 truncate block mt-0.5">
                            ID: {u.fimoId} · Stock: 💎 {u.diamonds.toLocaleString()} · 🌐 Global Transfer · {fimoCountryFlag(cCode)} {cCode}
                          </span>
                          <RoleBadgeList
                            roles={userRoles}
                            fimoId={u.fimoId}
                            assignedCountry={u.assignedCountry || prof?.assignedCountry}
                            countryCode={cCode}
                            hideTags={Boolean(u.hideTags ?? prof?.hideTags)}
                            size="xs"
                            className="mt-1"
                          />
                        </div>
                        {canRemoveReseller && (
                          <button
                            type="button"
                            onClick={() =>
                              void adminAssignPosition({
                                targetUid: u.uid,
                                roles: remaining.length > 0 ? remaining : ['user'],
                                assignedCountry: u.assignedCountry || prof?.assignedCountry,
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 font-bold shrink-0"
                          >
                            Remove Reseller
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: WALLET REQUESTS */}
        {tab === 'wallet' && (
          <div className="space-y-4">
            <div
              className={`rounded-2xl border p-3.5 space-y-3 ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
              }`}
            >
              <div className="flex flex-wrap gap-1.5">
                {(['pending', 'completed', 'rejected', 'all'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setTxStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize ${
                      txStatusFilter === st
                        ? 'bg-[#1685f8] text-white'
                        : isLight
                          ? 'bg-slate-100 text-slate-700'
                          : 'bg-[#0f2d5e] text-[#c3d9f5]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
                <span className="mx-1 opacity-20">|</span>
                {(['all', 'recharge', 'withdraw', 'convert', 'admin'] as const).map((tp) => (
                  <button
                    key={tp}
                    type="button"
                    onClick={() => setTxTypeFilter(tp)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize ${
                      txTypeFilter === tp
                        ? 'bg-amber-500 text-slate-950'
                        : isLight
                          ? 'bg-slate-100 text-slate-700'
                          : 'bg-[#0f2d5e] text-[#c3d9f5]'
                    }`}
                  >
                    {tp}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  placeholder="Search by Fimo ID, TrxID, phone number, or bKash/Nagad..."
                  className={`w-full rounded-xl border pl-9 pr-3 py-2 text-xs outline-none ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-[#061836] border-[#2d588a] text-white'
                  }`}
                />
              </div>
            </div>

            {filteredTxs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/20 p-8 text-center text-xs opacity-70">
                এই ফিল্টারে কোনো লেনদেন পাওয়া যায়নি।
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredTxs.map((tx) => {
                  const prof = profileMap.get(tx.uid);
                  return (
                    <div
                      key={tx.id}
                      className={`rounded-2xl border p-4 space-y-3 ${
                        isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-extrabold uppercase px-2 py-0.5 rounded-lg bg-[#1685f8]/20 text-[#38a5ff]">
                              {tx.type}
                            </span>
                            <span
                              className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                                tx.status === 'completed'
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : tx.status === 'rejected'
                                    ? 'bg-red-500/20 text-red-400'
                                    : 'bg-amber-500/20 text-amber-300'
                              }`}
                            >
                              {tx.status}
                            </span>
                            <span className="text-xs font-bold">
                              {prof?.displayName || 'User'} (ID: {tx.fimoId})
                            </span>
                          </div>
                          <p className="text-xs opacity-80 mt-1.5">
                            {tx.provider && <b>{tx.provider} · </b>}
                            {tx.accountNumber && <span>No: {tx.accountNumber} · </span>}
                            {tx.trxId && (
                              <span className="text-[#38a5ff] font-bold">TrxID: {tx.trxId}</span>
                            )}
                          </p>
                          {tx.note && <p className="text-[11px] opacity-70 mt-1">{tx.note}</p>}
                          <p className="text-[10px] opacity-55 mt-1">
                            {formatRelativeTime(tx.createdAtMs)}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          {tx.amountDiamonds > 0 && (
                            <p className="text-sm font-extrabold text-[#38a5ff]">
                              {tx.amountDiamonds.toLocaleString()} 💎
                            </p>
                          )}
                          {tx.amountCoins > 0 && (
                            <p className="text-sm font-extrabold text-amber-400">
                              {tx.amountCoins.toLocaleString()} 🪙
                            </p>
                          )}
                          {tx.amountBdt > 0 && (
                            <p className="text-xs font-bold text-emerald-400">৳{tx.amountBdt}</p>
                          )}
                        </div>
                      </div>

                      {tx.status === 'pending' && (
                        <div className="flex gap-2 pt-2 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => {
                              if (tx.type === 'recharge') {
                                void approveRechargeTx(tx);
                              } else if (tx.type === 'withdraw') {
                                void approveWithdrawTx(tx);
                              }
                            }}
                            className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                              {tx.type === 'recharge' ? 'Approve & Credit Diamonds' : 'Mark as Paid'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectTarget(tx);
                              setRejectReason('');
                            }}
                            className="px-4 py-2 rounded-xl bg-red-600/80 hover:bg-red-600 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Reject</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: USERS & BALANCES */}
        {tab === 'users' && (
          <div className="space-y-4">
            {!isGlobalPower && (
              <div className="rounded-xl border border-sky-400/35 bg-sky-500/15 px-3.5 py-2.5 text-xs text-sky-200">
                আপনি শুধুমাত্র {fimoCountryFlag(staffCountry)}{' '}
                <b>{fimoCountryName(staffCountry)} ({staffCountry})</b> দেশের ইউজার পরিচালনা করতে পারবেন।
              </div>
            )}

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users by Name, Fimo ID, Email, or UID..."
                className={`w-full rounded-2xl border pl-10 pr-4 py-3 text-sm outline-none ${
                  isLight
                    ? 'bg-white border-slate-200 text-slate-900'
                    : 'bg-[#0a234c] border-[#1f4d87] text-white'
                }`}
              />
            </div>

            <div className="space-y-2.5">
              {filteredUsers.map((u) => {
                const prof = profileMap.get(u.uid);
                const targetRoles = getUserEffectiveRoles(u);
                const canManageTarget = canModifyTargetUser(targetRoles, u.fimoId);
                const hasAdminRole = targetRoles.includes('admin');
                const isTargetCeo = targetRoles.includes('ceo') || u.fimoId === '1000';
                const userIsGlobal = isGlobalLocationRole(targetRoles, u.fimoId);
                return (
                  <div
                    key={u.uid}
                    className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-full bg-[#1685f8] text-white font-extrabold flex items-center justify-center overflow-hidden shrink-0">
                        {prof?.avatarUrl ? (
                          <img
                            src={prof.avatarUrl}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (prof?.displayName || 'F').charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <b className="text-sm truncate">{prof?.displayName || 'Fimo User'}</b>
                          {u.kycVerified && (
                            <BadgeCheck className="w-4 h-4 text-[#38a5ff] shrink-0" />
                          )}
                          {userIsGlobal ? (
                            <span className="text-xs" title="Global">
                              🌐
                            </span>
                          ) : (
                            (prof?.countryCode || u.countryCode) && (
                              <span className="text-xs">
                                {fimoCountryFlag(prof?.countryCode || u.countryCode || 'BD')}
                              </span>
                            )
                          )}
                          {u.isSuspended && (
                            <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-[10px] font-extrabold">
                              SUSPENDED
                            </span>
                          )}
                        </div>
                        <p className="text-xs opacity-75 truncate">
                          ID: <b>{u.fimoId}</b> · {u.email || u.uid}
                        </p>
                        <RoleBadgeList
                          roles={targetRoles}
                          fimoId={u.fimoId}
                          assignedCountry={u.assignedCountry || prof?.assignedCountry}
                          countryCode={prof?.countryCode || u.countryCode}
                          hideTags={Boolean(u.hideTags ?? prof?.hideTags)}
                          size="xs"
                          className="mt-1"
                        />
                        <div className="flex items-center gap-3 text-xs mt-1 font-bold">
                          <span className="text-[#38a5ff]">💎 {u.diamonds.toLocaleString()}</span>
                          <span className="text-amber-400">🪙 {u.tCoins.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      {canManageTarget && (
                        <button
                          type="button"
                          onClick={() => openUserEditor(u)}
                          className="px-3 py-1.5 rounded-xl bg-[#1685f8] text-white text-xs font-bold"
                        >
                          {isGlobalPower ? 'Edit Balance & Position' : 'Manage User'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setNotifTarget(u.uid);
                          setTab('settings');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#14376d] text-white text-xs font-bold inline-flex items-center gap-1"
                      >
                        <BellRing className="w-3.5 h-3.5" />
                        <span>Notify</span>
                      </button>

                      {(isGlobalPower || isCountrySuperAdmin) && !isTargetCeo && canManageTarget && (
                        <button
                          type="button"
                          onClick={() => {
                            const editable = targetRoles.filter(
                              (r): r is EditablePositionRole => r !== 'ceo',
                            );
                            const nextRoles = togglePosition(editable, 'admin');
                            void adminAssignPosition({
                              targetUid: u.uid,
                              roles: nextRoles.length > 0 ? nextRoles : ['user'],
                              assignedCountry:
                                (!isGlobalPower ? staffCountry : u.assignedCountry || prof?.assignedCountry) ||
                                prof?.countryCode ||
                                u.countryCode,
                            });
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 ${
                            hasAdminRole
                              ? 'bg-red-500/20 text-red-400'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          <ShieldPlus className="w-3.5 h-3.5" />
                          <span>{hasAdminRole ? 'Revoke Admin' : 'Make Admin'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB: DIAMOND RESELLERS */}
        {tab === 'resellers' && (
          <div className="space-y-4">
            <div
              className={`rounded-2xl border p-4 space-y-3 ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
              }`}
            >
              <div>
                <h2 className="text-sm font-extrabold flex items-center gap-2">
                  <Store className="w-4 h-4 text-cyan-400" />
                  <span>ডায়মন্ড বিক্রেতা (Global Diamond Reseller) যুক্ত করুন</span>
                </h2>
                <p className="text-xs opacity-75 mt-0.5">
                  কোনো ইউজার Reseller নিতে চাইলে তার সঠিক Fimo User ID নাম্বার Search করে রিসেলার অনুমোদন দিন। Reseller যেকোনো দেশের ইউজারদের কাছে ডায়মন্ড বিক্রি করতে পারবেন।
                </p>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
                <input
                  type="text"
                  value={resellerSearch}
                  onChange={(e) => setResellerSearch(e.target.value)}
                  placeholder="Exact User ID নাম্বার লিখুন (যেমন: 1005) বা নাম..."
                  className={`w-full rounded-xl border pl-10 pr-4 py-2.5 text-sm outline-none ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-[#061836] border-[#2d588a] text-white'
                  }`}
                />
              </div>

              {resellerSearch.trim() !== '' && (
                <div className="space-y-2 pt-1">
                  {matchedResellerCandidates.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/20 p-4 text-center text-xs opacity-75">
                      ID "{resellerSearch.trim()}" দিয়ে কোনো ইউজার পাওয়া যায়নি।
                    </div>
                  ) : (
                    matchedResellerCandidates.map((u) => {
                      const prof = profileMap.get(u.uid);
                      const currentRoles = getUserEffectiveRoles(u);
                      const isRes = currentRoles.includes('reseller');
                      const canToggleReseller = canModifyTargetUser(currentRoles, u.fimoId);
                      const userIsGlobal = isGlobalLocationRole(currentRoles, u.fimoId);
                      const cCode = (prof?.countryCode || u.countryCode || 'BD').toUpperCase();

                      return (
                        <div
                          key={u.uid}
                          className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#061836] border-[#214f8a]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 rounded-full bg-[#1685f8] text-white font-extrabold flex items-center justify-center overflow-hidden shrink-0">
                              {prof?.avatarUrl ? (
                                <img
                                  src={prof.avatarUrl}
                                  alt=""
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                (prof?.displayName || 'F').charAt(0).toUpperCase()
                              )}
                            </div>
                            <div className="min-w-0">
                              <b className="text-sm truncate block">{prof?.displayName || 'Fimo User'}</b>
                              <p className="text-xs opacity-75 truncate">
                                ID: <b>{u.fimoId}</b> · 💎 {u.diamonds.toLocaleString()} ·{' '}
                                {isCeoLocationRole(currentRoles, u.fimoId, u.role)
                                  ? '🌎'
                                  : userIsGlobal
                                    ? '🌐 Global'
                                    : `${fimoCountryFlag(cCode)} ${cCode}`}
                              </p>
                              <RoleBadgeList
                                roles={currentRoles}
                                fimoId={u.fimoId}
                                assignedCountry={u.assignedCountry || prof?.assignedCountry}
                                countryCode={cCode}
                                hideTags={Boolean(u.hideTags ?? prof?.hideTags)}
                                size="xs"
                                className="mt-1"
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {canToggleReseller && (
                              <button
                                type="button"
                                onClick={() => {
                                  const editable = currentRoles.filter(
                                    (r): r is EditablePositionRole => r !== 'ceo',
                                  );
                                  const nextRoles = togglePosition(editable, 'reseller');
                                  void adminAssignPosition({
                                    targetUid: u.uid,
                                    roles: nextRoles.length > 0 ? nextRoles : ['user'],
                                    assignedCountry: u.assignedCountry || prof?.assignedCountry,
                                  });
                                }}
                                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 ${
                                  isRes
                                    ? 'bg-red-500/20 text-red-400 border border-red-400/30'
                                    : 'bg-gradient-to-r from-[#1685f8] to-cyan-500 text-white shadow'
                                }`}
                              >
                                <Store className="w-3.5 h-3.5" />
                                <span>{isRes ? 'Remove Reseller' : 'Make Reseller'}</span>
                              </button>
                            )}
                            {isGlobalPower && canToggleReseller && (
                              <button
                                type="button"
                                onClick={() => openUserEditor(u)}
                                className="px-3 py-2 rounded-xl bg-[#14376d] text-white text-xs font-bold"
                              >
                                + Add Diamonds
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div
              className={`rounded-2xl border p-4 space-y-3 ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold">
                  সক্রিয় ডায়মন্ড বিক্রেতা ({resellerUsers.length})
                </h3>
                <span className="text-[11px] opacity-70">🌐 Global Diamond Transfer</span>
              </div>

              {resellerUsers.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/20 p-6 text-center text-xs opacity-75">
                  এখনো কোনো Diamond Reseller যুক্ত করা হয়নি। উপরে User ID দিয়ে Search করে রিসেলার দিন।
                </div>
              ) : (
                <div className="space-y-2.5">
                  {resellerUsers.map((u) => {
                    const prof = profileMap.get(u.uid);
                    const userRoles = getUserEffectiveRoles(u);
                    const canRemoveReseller = canModifyTargetUser(userRoles, u.fimoId);
                    const remaining = userRoles.filter(
                      (r): r is EditablePositionRole => r !== 'ceo' && r !== 'reseller',
                    );
                    const cCode = (prof?.countryCode || u.countryCode || 'BD').toUpperCase();
                    return (
                      <div
                        key={u.uid}
                        className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0f2c5b] border-[#214f8a]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-full bg-cyan-600 text-white font-extrabold flex items-center justify-center overflow-hidden shrink-0">
                            {prof?.avatarUrl ? (
                              <img
                                src={prof.avatarUrl}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              (prof?.displayName || 'R').charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <b className="text-sm truncate block">{prof?.displayName || 'Reseller'}</b>
                            <p className="text-xs opacity-80 truncate">
                              ID: <b>{u.fimoId}</b> · Stock:{' '}
                              <b className="text-[#38a5ff]">💎 {u.diamonds.toLocaleString()}</b> ·{' '}
                              {fimoCountryFlag(cCode)} {fimoCountryName(cCode)}
                            </p>
                            <RoleBadgeList
                              roles={userRoles}
                              fimoId={u.fimoId}
                              assignedCountry={u.assignedCountry || prof?.assignedCountry}
                              countryCode={cCode}
                              hideTags={Boolean(u.hideTags ?? prof?.hideTags)}
                              size="xs"
                              className="mt-1"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 shrink-0">
                          {isGlobalPower && (
                            <button
                              type="button"
                              onClick={() => openUserEditor(u)}
                              className="px-3 py-1.5 rounded-xl bg-[#1685f8] text-white text-xs font-bold"
                            >
                              Add Diamonds
                            </button>
                          )}
                          {canRemoveReseller && (
                            <button
                              type="button"
                              onClick={() =>
                                void adminAssignPosition({
                                  targetUid: u.uid,
                                  roles: remaining.length > 0 ? remaining : ['user'],
                                  assignedCountry: u.assignedCountry || prof?.assignedCountry,
                                })
                              }
                              className="px-3 py-1.5 rounded-xl bg-red-500/20 text-red-400 text-xs font-bold"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: HOME BANNERS */}
        {tab === 'banners' && (
          <div className="space-y-4">
            <div
              className={`rounded-2xl border p-4 space-y-3.5 ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
              }`}
            >
              <div>
                <h2 className="text-sm font-extrabold flex items-center gap-2">
                  <ImagePlus className="w-4 h-4 text-[#38a5ff]" />
                  <span>হোম পেজ ব্যানার আপলোড (Ranking List-এর উপরে)</span>
                </h2>
                <p className="text-xs opacity-75 mt-0.5">
                  আইডির কভার ফটোর মতো একসাথে ১ বা একাধিক ব্যানার ছবি সিলেক্ট করে আপলোড করুন। হোম পেজে এগুলো স্লাইডার হিসেবে দেখাবে।
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="block text-xs">
                  Optional Banner Title
                  <input
                    type="text"
                    maxLength={80}
                    value={bannerTitle}
                    onChange={(e) => setBannerTitle(e.target.value)}
                    placeholder="যেমন: FIMO VIP OFFER (ঐচ্ছিক)"
                    className={`mt-1 w-full rounded-xl border px-3 py-2 text-xs ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-900'
                        : 'bg-[#061836] border-[#2d588a] text-white'
                    }`}
                  />
                </label>
                <label className="block text-xs">
                  Optional Subtitle
                  <input
                    type="text"
                    maxLength={140}
                    value={bannerSubtitle}
                    onChange={(e) => setBannerSubtitle(e.target.value)}
                    placeholder="ছোট বিবরণ (ঐচ্ছিক)"
                    className={`mt-1 w-full rounded-xl border px-3 py-2 text-xs ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-900'
                        : 'bg-[#061836] border-[#2d588a] text-white'
                    }`}
                  />
                </label>
              </div>

              <label
                className={`w-full rounded-2xl border-2 border-dashed p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition ${
                  uploadingBanners
                    ? 'opacity-60 pointer-events-none border-[#38a5ff]/40'
                    : 'border-[#38a5ff]/50 hover:border-[#38a5ff] hover:bg-[#1685f8]/10'
                }`}
              >
                <ImagePlus className="w-8 h-8 text-[#38a5ff]" />
                <span className="text-sm font-extrabold">
                  {uploadingBanners
                    ? 'ব্যানার আপলোড হচ্ছে...'
                    : 'এক বা একাধিক ব্যানার ছবি সিলেক্ট করুন'}
                </span>
                <span className="text-[11px] opacity-70">
                  গ্যালারি থেকে একসাথে একাধিক ছবি বেছে নেওয়া যাবে (Cover Photo স্টাইল)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  disabled={uploadingBanners}
                  onChange={(e) => void handleBannerFilesUpload(e)}
                />
              </label>
            </div>

            <div
              className={`rounded-2xl border p-4 space-y-3 ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold">
                  আপলোড করা হোম ব্যানার ({homeBanners.length})
                </h3>
                <span className="text-[11px] opacity-70">Home Slider</span>
              </div>

              {homeBanners.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/20 p-6 text-center text-xs opacity-75">
                  এখনো কোনো কাস্টম ব্যানার আপলোড করা হয়নি (বর্তমানে ডিফল্ট Fimo ব্যানার দেখাচ্ছে)।
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {homeBanners.map((b, idx) => (
                    <div
                      key={b.bannerId}
                      className={`rounded-xl border overflow-hidden ${
                        isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#061836] border-[#214f8a]'
                      }`}
                    >
                      <div className="relative h-32 bg-black/30">
                        <img
                          src={b.imageUrl}
                          alt={b.title || `Banner ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-extrabold">
                          #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => void adminDeleteHomeBanner(b.bannerId)}
                          aria-label={`Delete banner ${idx + 1}`}
                          className="absolute top-2 right-2 w-8 h-8 rounded-full bg-red-600/90 text-white flex items-center justify-center shadow hover:bg-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      {(b.title || b.subtitle) && (
                        <div className="p-2.5">
                          {b.title && <b className="block text-xs truncate">{b.title}</b>}
                          {b.subtitle && <span className="block text-[11px] opacity-70 truncate">{b.subtitle}</span>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: ROOMS & CONTENT MODERATION */}
        {tab === 'content' && (
          <div className="space-y-4">
            <div
              className={`flex p-1 rounded-xl ${
                isLight ? 'bg-slate-200/80' : 'bg-[#0a234c]'
              }`}
            >
              {(
                [
                  ['rooms', `Party Rooms (${adminRooms.length})`, Radio],
                  ['posts', `Posts & Moments (${scopedPosts.length})`, Film],
                  ...(isGlobalPower
                    ? [['stories', `Stories (${stories.length})`, MessageSquareText] as const]
                    : []),
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setContentSubTab(id)}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
                    contentSubTab === id ? 'bg-[#1685f8] text-white' : 'opacity-75'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {contentSubTab === 'rooms' && (
              <div className="space-y-2.5">
                {adminRooms.length === 0 ? (
                  <p className="text-center text-xs opacity-70 py-8">
                    এখনো কোনো লাইভ Firestore Party Room তৈরি হয়নি।
                  </p>
                ) : (
                  adminRooms.map((rm) => (
                    <div
                      key={rm.roomId}
                      className={`rounded-2xl border p-4 space-y-3 ${
                        isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <b className="text-sm truncate">{rm.name}</b>
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
                                rm.isActive
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : 'bg-slate-500/20 text-slate-400'
                              }`}
                            >
                              {rm.isActive ? 'ACTIVE' : 'CLOSED'}
                            </span>
                            {rm.isLocked && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold">
                                LOCKED
                              </span>
                            )}
                          </div>
                          <p className="text-xs opacity-75 mt-0.5">
                            Host: {rm.ownerName} (ID: {rm.ownerFimoId}) · {rm.memberCount} members ·{' '}
                            {rm.seatCount} mics
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void adminModerateRoom(rm.roomId, rm.isLocked ? 'unlock' : 'lock')
                          }
                          className="px-3 py-1.5 rounded-xl bg-[#14376d] text-white text-xs font-bold inline-flex items-center gap-1"
                        >
                          {rm.isLocked ? (
                            <Unlock className="w-3.5 h-3.5" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                          <span>{rm.isLocked ? 'Unlock' : 'Lock'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void adminModerateRoom(
                              rm.roomId,
                              rm.isMutedAll ? 'unmuteAll' : 'muteAll',
                            )
                          }
                          className="px-3 py-1.5 rounded-xl bg-[#14376d] text-white text-xs font-bold inline-flex items-center gap-1"
                        >
                          <MicOff className="w-3.5 h-3.5" />
                          <span>{rm.isMutedAll ? 'Unmute All' : 'Mute All'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void adminModerateRoom(rm.roomId, rm.isActive ? 'close' : 'reopen')
                          }
                          className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 text-xs font-bold"
                        >
                          {rm.isActive ? 'Close Room' : 'Reopen Room'}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({kind: 'room', id: rm.roomId, label: rm.name})
                          }
                          className="px-3 py-1.5 rounded-xl bg-red-500/20 text-red-400 text-xs font-bold inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {contentSubTab === 'posts' && (
              <div className="space-y-2.5">
                {scopedPosts.map((p) => {
                  const isSeed = p.id.startsWith('seed_');
                  return (
                    <div
                      key={p.id}
                      className={`rounded-2xl border p-4 flex items-start justify-between gap-3 ${
                        isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs">
                          <b>{p.authorName}</b>
                          <span className="opacity-65">ID: {p.authorFimoId}</span>
                          {p.isReel && (
                            <span className="px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 text-[10px] font-bold">
                              REEL
                            </span>
                          )}
                          {isSeed && (
                            <span className="px-2 py-0.5 rounded-full bg-slate-500/20 text-slate-300 text-[10px] font-bold">
                              DEMO SEED
                            </span>
                          )}
                        </div>
                        <p className="text-xs opacity-90 mt-1 line-clamp-2">{p.text}</p>
                        <p className="text-[10px] opacity-55 mt-1">
                          ❤️ {p.likesCount} · 💬 {p.commentsCount} ·{' '}
                          {formatRelativeTime(p.createdAtMs)}
                        </p>
                      </div>
                      {!isSeed && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              kind: 'post',
                              id: p.id,
                              label: p.text.slice(0, 30) || 'this post',
                            })
                          }
                          className="p-2 rounded-xl bg-red-500/20 text-red-400 shrink-0"
                          aria-label="Delete post"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {contentSubTab === 'stories' && (
              <div className="space-y-2.5">
                {stories.map((st) => {
                  const isSeed = st.id.startsWith('seed_');
                  return (
                    <div
                      key={st.id}
                      className={`rounded-2xl border p-4 flex items-center justify-between gap-3 ${
                        isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
                      }`}
                    >
                      <div className="min-w-0">
                        <b className="text-xs block">{st.authorName}</b>
                        <p className="text-xs opacity-80 truncate">{st.text || 'Photo Story'}</p>
                      </div>
                      {!isSeed && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDelete({
                              kind: 'story',
                              id: st.id,
                              label: `${st.authorName}'s story`,
                            })
                          }
                          className="p-2 rounded-xl bg-red-500/20 text-red-400 shrink-0"
                          aria-label="Delete story"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: APP CONFIG & BROADCAST */}
        {tab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Global App Config (CEO & Official) */}
            {isGlobalPower ? (
              <form
                onSubmit={handleSaveConfig}
                className={`rounded-2xl border p-4 space-y-3 ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
                }`}
              >
                <h2 className="text-sm font-extrabold flex items-center gap-2">
                  <Settings2 className="w-4 h-4 text-[#38a5ff]" />
                  <span>Global App Configuration (CEO &amp; Official)</span>
                </h2>

              <label className="block text-xs">
                Official bKash / Nagad / Rocket Merchant Number
                <input
                  type="text"
                  maxLength={32}
                  required
                  value={cfgForm.merchantNumber}
                  onChange={(e) => setCfgForm({...cfgForm, merchantNumber: e.target.value})}
                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-[#061836] border-[#2d588a] text-white'
                  }`}
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block text-xs">
                  WhatsApp Support
                  <input
                    type="text"
                    maxLength={32}
                    required
                    value={cfgForm.whatsappNumber}
                    onChange={(e) => setCfgForm({...cfgForm, whatsappNumber: e.target.value})}
                    className={`mt-1 w-full rounded-xl border px-3 py-2 text-xs ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-900'
                        : 'bg-[#061836] border-[#2d588a] text-white'
                    }`}
                  />
                </label>

                <label className="block text-xs">
                  Telegram Handle
                  <input
                    type="text"
                    maxLength={64}
                    required
                    value={cfgForm.telegramHandle}
                    onChange={(e) => setCfgForm({...cfgForm, telegramHandle: e.target.value})}
                    className={`mt-1 w-full rounded-xl border px-3 py-2 text-xs ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-900'
                        : 'bg-[#061836] border-[#2d588a] text-white'
                    }`}
                  />
                </label>
              </div>

              <label className="block text-xs">
                Support Email
                <input
                  type="email"
                  maxLength={160}
                  required
                  value={cfgForm.supportEmail}
                  onChange={(e) => setCfgForm({...cfgForm, supportEmail: e.target.value})}
                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-xs ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-[#061836] border-[#2d588a] text-white'
                  }`}
                />
              </label>

              <div className="grid grid-cols-3 gap-2">
                <label className="block text-[11px]">
                  10K 💎 Price (BDT)
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    value={cfgForm.diamondPricePer10k}
                    onChange={(e) =>
                      setCfgForm({...cfgForm, diamondPricePer10k: Number(e.target.value)})
                    }
                    className={`mt-1 w-full rounded-xl border px-2.5 py-2 text-xs ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-900'
                        : 'bg-[#061836] border-[#2d588a] text-white'
                    }`}
                  />
                </label>

                <label className="block text-[11px]">
                  10K 🪙 Payout (BDT)
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    value={cfgForm.coinPayoutPer10k}
                    onChange={(e) =>
                      setCfgForm({...cfgForm, coinPayoutPer10k: Number(e.target.value)})
                    }
                    className={`mt-1 w-full rounded-xl border px-2.5 py-2 text-xs ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-900'
                        : 'bg-[#061836] border-[#2d588a] text-white'
                    }`}
                  />
                </label>

                <label className="block text-[11px]">
                  Min Withdraw 🪙
                  <input
                    type="number"
                    min={1000}
                    step={1000}
                    value={cfgForm.minWithdrawCoins}
                    onChange={(e) =>
                      setCfgForm({...cfgForm, minWithdrawCoins: Number(e.target.value)})
                    }
                    className={`mt-1 w-full rounded-xl border px-2.5 py-2 text-xs ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-900'
                        : 'bg-[#061836] border-[#2d588a] text-white'
                    }`}
                  />
                </label>
              </div>

              <label className="block text-xs">
                Home Announcement Banner Text
                <textarea
                  rows={2}
                  maxLength={280}
                  value={cfgForm.announcementText}
                  onChange={(e) => setCfgForm({...cfgForm, announcementText: e.target.value})}
                  placeholder="অফিসিয়াল ঘোষণা বা অফার লিখুন..."
                  className={`mt-1 w-full rounded-xl border p-2.5 text-xs ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-[#061836] border-[#2d588a] text-white'
                  }`}
                />
              </label>

              <div className="flex flex-col gap-2 text-xs">
                <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#123266]/60">
                  <span>Show Announcement Banner on Home</span>
                  <input
                    type="checkbox"
                    checked={cfgForm.announcementActive}
                    onChange={(e) =>
                      setCfgForm({...cfgForm, announcementActive: e.target.checked})
                    }
                    className="w-4 h-4 accent-[#1685f8]"
                  />
                </label>

                <label className="flex items-center justify-between p-2.5 rounded-xl bg-red-500/10 border border-red-400/20">
                  <span>Maintenance Notice Mode</span>
                  <input
                    type="checkbox"
                    checked={cfgForm.maintenanceMode}
                    onChange={(e) => setCfgForm({...cfgForm, maintenanceMode: e.target.checked})}
                    className="w-4 h-4 accent-red-500"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#1685f8] text-white font-extrabold text-sm"
              >
                Save Global Configuration
              </button>
            </form>
            ) : (
              <div
                className={`rounded-2xl border p-4 space-y-2 h-fit ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
                }`}
              >
                <h2 className="text-sm font-extrabold flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-400" />
                  <span>Global App Configuration</span>
                </h2>
                <p className="text-xs opacity-80 leading-relaxed">
                  অ্যাপের গ্লোবাল রেট, মার্চেন্ট নম্বর ও মেইনটেনেন্স সেটিংস শুধুমাত্র <b>CEO</b> এবং <b>Global Official</b> পরিবর্তন করতে পারবেন।
                </p>
              </div>
            )}

            {/* Broadcast Notification */}
            <form
              onSubmit={handleSendBroadcast}
              className={`rounded-2xl border p-4 space-y-3 h-fit ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
              }`}
            >
              <h2 className="text-sm font-extrabold flex items-center gap-2">
                <BellRing className="w-4 h-4 text-amber-400" />
                <span>
                  {!isGlobalPower
                    ? `Notify ${staffCountry} Users`
                    : 'Send Notification / Broadcast'}
                </span>
              </h2>

              <label className="block text-xs">
                Recipient
                <select
                  value={notifTarget}
                  onChange={(e) => setNotifTarget(e.target.value)}
                  className={`mt-1 w-full rounded-xl border px-3 py-2.5 text-xs ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-[#061836] border-[#2d588a] text-white'
                  }`}
                >
                  <option value="all">
                    {!isGlobalPower
                      ? `All ${fimoCountryName(staffCountry)} Users (${adminUsers.length})`
                      : `All Registered Users (${adminUsers.length})`}
                  </option>
                  {adminUsers.map((u) => {
                    const prof = profileMap.get(u.uid);
                    return (
                      <option key={u.uid} value={u.uid}>
                        {prof?.displayName || 'User'} (ID: {u.fimoId})
                      </option>
                    );
                  })}
                </select>
              </label>

              <label className="block text-xs">
                Notification Title
                <input
                  type="text"
                  maxLength={80}
                  required
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  placeholder="e.g. Official Fimo Offer 💎"
                  className={`mt-1 w-full rounded-xl border px-3 py-2.5 text-sm ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-[#061836] border-[#2d588a] text-white'
                  }`}
                />
              </label>

              <label className="block text-xs">
                Message Body
                <textarea
                  rows={4}
                  maxLength={240}
                  required
                  value={notifBody}
                  onChange={(e) => setNotifBody(e.target.value)}
                  placeholder="ইউজারদের ইনবক্সে পাঠানোর মেসেজ লিখুন..."
                  className={`mt-1 w-full rounded-xl border p-3 text-sm ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-[#061836] border-[#2d588a] text-white'
                  }`}
                />
              </label>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-extrabold text-sm"
              >
                Send Notification Now
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-[10100] bg-black/75 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRejectTarget(null);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#2c6094] bg-[#0a234c] text-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">Reject {rejectTarget.type} Request</h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="p-1 rounded-lg bg-[#153a68]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#c3d9f5]">
              {rejectTarget.type === 'withdraw'
                ? `বাতিল করলে ${rejectTarget.amountCoins.toLocaleString()} T Coins স্বয়ংক্রিয়ভাবে ইউজারকে ফেরত দেওয়া হবে।`
                : `ID ${rejectTarget.fimoId}-এর Recharge অনুরোধ বাতিল করা হবে।`}
            </p>
            <input
              type="text"
              maxLength={160}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason (e.g. Invalid TrxID)"
              className="w-full rounded-xl bg-[#061836] border border-[#2d588a] px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="flex-1 py-2.5 rounded-xl bg-[#153a68] text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = rejectTarget;
                  setRejectTarget(null);
                  void rejectWalletTx(target, rejectReason || 'Rejected by Admin');
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-600 text-xs font-extrabold"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div
          className="fixed inset-0 z-[10100] bg-black/80 flex items-center justify-center p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingUser(null);
          }}
        >
          <form
            data-fimo-theme="dark"
            onSubmit={handleSaveUserEdit}
            className="w-full max-w-md rounded-2xl border border-[#2c6094] bg-[#0a234c] text-white p-5 space-y-3 my-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-extrabold">
                  Manage User (ID: {editingUser.fimoId})
                </h3>
                <RoleBadgeList
                  roles={getUserEffectiveRoles(editingUser)}
                  fimoId={editingUser.fimoId}
                  assignedCountry={editingUser.assignedCountry}
                  countryCode={editingUser.countryCode}
                  hideTags={Boolean(
                    editingUser.hideTags ?? profileMap.get(editingUser.uid)?.hideTags,
                  )}
                  size="xs"
                />
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="p-1 rounded-lg bg-[#153a68]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isGlobalPower ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs text-[#bdd4ef]">
                    Diamonds 💎
                    <input
                      type="number"
                      min={0}
                      max={1000000000}
                      value={editDiamonds}
                      onChange={(e) => setEditDiamonds(e.target.value)}
                      className="mt-1 w-full rounded-xl bg-[#061836] border border-[#2d588a] px-3 py-2 text-sm text-white"
                    />
                  </label>
                  <label className="block text-xs text-[#bdd4ef]">
                    T Coins 🪙
                    <input
                      type="number"
                      min={0}
                      max={1000000000}
                      value={editTCoins}
                      onChange={(e) => setEditTCoins(e.target.value)}
                      className="mt-1 w-full rounded-xl bg-[#061836] border border-[#2d588a] px-3 py-2 text-sm text-white"
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditDiamonds(String((Number(editDiamonds) || 0) + 10000))}
                    className="flex-1 py-1.5 rounded-lg bg-[#14376d] text-[11px] font-bold"
                  >
                    +10K 💎
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditTCoins(String((Number(editTCoins) || 0) + 10000))}
                    className="flex-1 py-1.5 rounded-lg bg-[#14376d] text-[11px] font-bold"
                  >
                    +10K 🪙
                  </button>
                </div>
              </>
            ) : (
              <div className="rounded-xl bg-[#061836] border border-[#2d588a] px-3 py-2.5 flex items-center justify-between text-xs">
                <span className="opacity-80">Wallet Balance:</span>
                <div className="flex items-center gap-3 font-extrabold">
                  <span className="text-[#38a5ff]">💎 {editingUser.diamonds.toLocaleString()}</span>
                  <span className="text-amber-400">🪙 {editingUser.tCoins.toLocaleString()}</span>
                </div>
              </div>
            )}

            <div className="rounded-xl bg-[#102e5e] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#93c5fd]">
                  <Crown className="w-3.5 h-3.5 text-amber-300" />
                  <span>ID Positions &amp; Power</span>
                </div>
                {editRoles.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setEditRoles([])}
                    className="text-[10px] font-bold text-[#9bb9dc] hover:text-white"
                  >
                    Reset to User
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {isGlobalPower && (
                  <>
                    <button
                      type="button"
                      onClick={() => setEditRoles((prev) => togglePosition(prev, 'official'))}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-extrabold transition ${
                        editRoles.includes('official')
                          ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                          : 'bg-[#061836] border-[#2d588a] text-[#bdd4ef]'
                      }`}
                    >
                      {editRoles.includes('official') ? '✓ ' : ''}Official (Global)
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditRoles((prev) => togglePosition(prev, 'super_admin'))}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-extrabold transition ${
                        editRoles.includes('super_admin')
                          ? 'bg-purple-500/25 border-purple-400 text-purple-200'
                          : 'bg-[#061836] border-[#2d588a] text-[#bdd4ef]'
                      }`}
                    >
                      {editRoles.includes('super_admin') ? '✓ ' : ''}Super Admin (Country)
                    </button>
                  </>
                )}
                {(isGlobalPower || isCountrySuperAdmin) && (
                  <button
                    type="button"
                    onClick={() => setEditRoles((prev) => togglePosition(prev, 'admin'))}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-extrabold transition ${
                      editRoles.includes('admin')
                        ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                        : 'bg-[#061836] border-[#2d588a] text-[#bdd4ef]'
                    }`}
                  >
                    {editRoles.includes('admin') ? '✓ ' : ''}Admin (Country)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditRoles((prev) => togglePosition(prev, 'reseller'))}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-extrabold transition ${
                    editRoles.includes('reseller')
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                      : 'bg-[#061836] border-[#2d588a] text-[#bdd4ef]'
                  }`}
                >
                  {editRoles.includes('reseller') ? '✓ ' : ''}Reseller (Global)
                </button>
              </div>

              {(editRoles.includes('super_admin') || editRoles.includes('admin')) && (
                <select
                  value={editAssignedCountry}
                  disabled={!isGlobalPower}
                  onChange={(e) => setEditAssignedCountry(e.target.value)}
                  className="w-full rounded-xl bg-[#061836] border border-[#2d588a] px-2.5 py-2 text-xs font-bold text-white disabled:opacity-70"
                >
                  {FIMO_COUNTRY_CODES.map((c) => (
                    <option key={c} value={c}>
                      {fimoCountryFlag(c)} {fimoCountryName(c)} ({c})
                    </option>
                  ))}
                </select>
              )}

              {editRoles.length === 0 && (
                <p className="text-[11px] opacity-75">
                  বর্তমানে General User হিসেবে সেট আছে (কোনো স্টাফ ট্যাগ নেই)।
                </p>
              )}
            </div>

            <label className="block text-xs text-[#bdd4ef]">
              Staff Note (Optional)
              <input
                type="text"
                maxLength={160}
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                placeholder="e.g. Position / KYC update"
                className="mt-1 w-full rounded-xl bg-[#061836] border border-[#2d588a] px-3 py-2 text-sm text-white"
              />
            </label>

            <label className="flex items-center justify-between p-2.5 rounded-xl bg-[#102e5e] text-xs">
              <span className="flex items-center gap-1.5 font-bold">
                <BadgeCheck className="w-4 h-4 text-[#38a5ff]" />
                Verified Blue Badge (KYC)
              </span>
              <input
                type="checkbox"
                checked={editKyc}
                onChange={(e) => setEditKyc(e.target.checked)}
                className="w-4 h-4 accent-[#1685f8]"
              />
            </label>

            <label className="flex items-center justify-between p-2.5 rounded-xl bg-red-500/15 border border-red-400/25 text-xs">
              <span className="flex items-center gap-1.5 font-bold text-red-200">
                <Ban className="w-4 h-4 text-red-400" />
                Suspend Account
              </span>
              <input
                type="checkbox"
                checked={editSuspended}
                onChange={(e) => setEditSuspended(e.target.checked)}
                className="w-4 h-4 accent-red-500"
              />
            </label>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="flex-1 py-2.5 rounded-xl bg-[#153a68] text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-[#1685f8] text-xs font-extrabold"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Content Confirmation Modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-[10100] bg-black/75 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDelete(null);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#2c6094] bg-[#0a234c] text-white p-5 space-y-4">
            <h3 className="text-base font-extrabold">Confirm Delete</h3>
            <p className="text-xs text-[#cde1fa]">
              আপনি কি নিশ্চিতভাবে <b>{confirmDelete.label}</b> স্থায়ীভাবে ডিলিট করতে চান?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="flex-1 py-2.5 rounded-xl bg-[#153a68] text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const item = confirmDelete;
                  setConfirmDelete(null);
                  if (item.kind === 'room') void adminModerateRoom(item.id, 'delete');
                  if (item.kind === 'post') void adminDeletePost(item.id);
                  if (item.kind === 'story') void adminDeleteStory(item.id);
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-600 text-xs font-extrabold"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
