import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {
  detectCountryCodeFromLocale,
  PARTY_GIFTS,
  SEED_NOTIFICATIONS,
} from '../data/fimoData';
import {getSvgaFrameById} from '../data/svgaFrames';
import {getSvipTier, getSvipUpgradeCost, normalizeSvipLevel} from '../data/svipTiers';
import {auth, db, googleProvider, handleFirestoreError, OperationType} from '../firebase';
import type {
  AdminUserRecord,
  AppConfig,
  AppNotification,
  ChatMessage,
  ChatThread,
  FimoLanguage,
  FimoPage,
  FimoTheme,
  HomeBanner,
  PartyCategory,
  PartyMember,
  PartyMessage,
  PartyRoom,
  PartySeat,
  PublicProfile,
  RelationshipType,
  SocialPost,
  StoryItem,
  ToastMessage,
  UserPrivate,
  UserRelationship,
  UserRole,
  UserStatus,
  WalletTransaction,
} from '../types/fimo';
import {
  ROLE_ORDER,
  resolveUserRole,
  resolveUserRoles,
  type StaffAdminDocRole,
  type StaffBadgeRole,
} from '../components/RoleBadge';

const DAILY_CHECKIN_REWARD_COINS = 500;

interface FimoContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  isDemoSession: boolean;
  isLoggedIn: boolean;
  isFirebaseConnected: boolean;
  currentPage: FimoPage;
  setCurrentPage: (page: FimoPage) => void;
  previousPage: FimoPage;
  navigateTo: (page: FimoPage) => void;
  goBack: () => void;

  // User & Profile
  userPrivate: UserPrivate;
  myProfile: PublicProfile;
  publicProfiles: PublicProfile[];
  visitedProfile: PublicProfile | null;
  visitUserProfile: (target: {
    uid?: string;
    fimoId?: string;
    fallbackProfile?: Partial<PublicProfile>;
  }) => Promise<PublicProfile | null>;
  closeVisitedProfile: () => void;
  updateProfile: (patch: Partial<PublicProfile>) => Promise<void>;
  updateAccountContact: (patch: {email?: string; phone?: string}) => Promise<void>;
  setLanguage: (lang: FimoLanguage) => Promise<void>;
  setTheme: (theme: FimoTheme) => Promise<void>;
  completeKycVerification: () => Promise<void>;

  // Auth Actions
  signInWithGoogle: () => Promise<{ok: boolean; error?: string}>;
  enterDemoMode: (hint?: string) => void;
  logout: () => Promise<void>;

  // Social Feed & Reels & Stories
  posts: SocialPost[];
  stories: StoryItem[];
  createPost: (input: {
    text: string;
    mediaType: 'none' | 'photo' | 'video' | 'voice';
    mediaUrl?: string;
    isReel?: boolean;
  }) => Promise<boolean>;
  toggleLikePost: (postId: string) => Promise<void>;
  addCommentToPost: (postId: string, text: string) => Promise<void>;
  createStory: (input: {text: string; mediaType: 'none' | 'photo'; mediaUrl?: string}) => Promise<void>;

  // Follows & Relationships (CP, Brother, Sister)
  followingUids: string[];
  followerUids: string[];
  toggleFollow: (targetUid: string) => Promise<void>;
  relationships: UserRelationship[];
  incomingRelationshipRequests: UserRelationship[];
  outgoingRelationshipRequests: UserRelationship[];
  sendRelationshipRequest: (input: {
    targetUid?: string;
    targetFimoId?: string;
    type: RelationshipType;
    note?: string;
  }) => Promise<boolean>;
  acceptRelationshipRequest: (relId: string) => Promise<boolean>;
  removeRelationship: (relId: string) => Promise<boolean>;

  // Party Rooms
  partyRooms: PartyRoom[];
  activeRoom: PartyRoom | null;
  activeRoomSeats: PartySeat[];
  activeRoomMembers: PartyMember[];
  activeRoomMessages: PartyMessage[];
  minimizedRoomId: string | null;
  createPartyRoom: (input: {
    name: string;
    category: PartyCategory;
    seatCount: number;
    coverUrl?: string;
    password?: string;
    description?: string;
  }) => Promise<PartyRoom>;
  joinPartyRoom: (room: PartyRoom) => Promise<void>;
  leavePartyRoom: () => Promise<void>;
  minimizePartyRoom: () => void;
  takePartySeat: (seatIndex: number) => Promise<void>;
  leaveMyPartySeat: () => Promise<void>;
  vacatePartySeat: (seatIndex: number) => Promise<void>;
  toggleSeatLock: (seatIndex: number) => Promise<void>;
  toggleMyMicMute: () => Promise<void>;
  sendPartyMessage: (text: string, msgType?: PartyMessage['msgType']) => Promise<void>;
  sendPartyGift: (
    giftName: string,
    receiver?: {uid: string; fimoId?: string; displayName?: string},
  ) => Promise<boolean>;
  updateActiveRoomSettings: (patch: Partial<PartyRoom>) => Promise<void>;
  closeActivePartyRoom: () => Promise<void>;

  // Chats
  chatThreads: ChatThread[];
  activeChatId: string | null;
  activeChatMessages: ChatMessage[];
  openChatThread: (chatId: string) => void;
  closeChatThread: () => void;
  startDirectChat: (target: PublicProfile) => Promise<void>;
  createGroupChat: (input: {
    name: string;
    description?: string;
    memberUids: string[];
  }) => Promise<void>;
  sendChatMessage: (text: string, mediaUrl?: string) => Promise<void>;
  totalUnreadChats: number;

  // Wallet
  walletTransactions: WalletTransaction[];
  submitRechargeRequest: (input: {
    diamonds: number;
    provider: string;
    rechargeType: string;
    senderNumber: string;
    trxId: string;
  }) => Promise<void>;
  submitWithdrawRequest: (input: {
    coins: number;
    provider: string;
    accountNumber: string;
  }) => Promise<void>;
  convertCoinsToDiamonds: (coins: number) => Promise<void>;
  resellerSendDiamonds: (input: {
    targetFimoId: string;
    diamonds: number;
    note?: string;
  }) => Promise<boolean>;
  dailyCheckInRewardCoins: number;
  claimDailyCheckIn: () => Promise<boolean>;
  buySvgaFrame: (frameId: string) => Promise<boolean>;
  equipSvgaFrame: (frameId: string) => Promise<void>;
  upgradeSvipTier: (targetLevel: number) => Promise<boolean>;

  // Notifications & Toasts
  notifications: AppNotification[];
  unreadNotifCount: number;
  markAllNotificationsRead: () => void;
  toasts: ToastMessage[];
  showToast: (text: string, tone?: ToastMessage['tone']) => void;

  // App Config, Home Banners & Admin Panel
  appConfig: AppConfig;
  homeBanners: HomeBanner[];
  myRole: UserRole;
  myRoles: StaffBadgeRole[];
  isCEO: boolean;
  isOfficial: boolean;
  isGlobalPower: boolean;
  isCountrySuperAdmin: boolean;
  isCountryAdmin: boolean;
  staffCountry: string;
  canAccessAdminPanel: boolean;
  adminUsers: UserPrivate[];
  adminProfiles: PublicProfile[];
  adminWalletTxs: WalletTransaction[];
  adminRooms: PartyRoom[];
  adminAdmins: AdminUserRecord[];
  approveRechargeTx: (tx: WalletTransaction, adminNote?: string) => Promise<void>;
  approveWithdrawTx: (tx: WalletTransaction, adminNote?: string) => Promise<void>;
  rejectWalletTx: (tx: WalletTransaction, reason?: string) => Promise<void>;
  adminUpdateUser: (
    targetUid: string,
    patch: {
      tCoins?: number;
      diamonds?: number;
      kycVerified?: boolean;
      isSuspended?: boolean;
      isReseller?: boolean;
      isSearchable?: boolean;
      status?: UserStatus;
      note?: string;
    },
  ) => Promise<void>;
  adminAssignPosition: (input: {
    targetUid: string;
    role?: Exclude<UserRole, 'ceo'>;
    roles?: Array<Exclude<UserRole, 'ceo'>>;
    assignedCountry?: string;
    note?: string;
  }) => Promise<void>;
  ceoUpdateSecretTags: (input: {
    roles?: StaffBadgeRole[];
    hideTags?: boolean;
    assignedCountry?: string;
  }) => Promise<void>;
  adminAddHomeBanners: (
    items: Array<{imageUrl: string; title?: string; subtitle?: string}>,
  ) => Promise<void>;
  adminDeleteHomeBanner: (bannerId: string) => Promise<void>;
  adminModerateRoom: (
    roomId: string,
    action: 'lock' | 'unlock' | 'muteAll' | 'unmuteAll' | 'close' | 'reopen' | 'delete',
    notice?: string,
  ) => Promise<void>;
  adminDeletePost: (postId: string) => Promise<void>;
  adminDeleteStory: (storyId: string) => Promise<void>;
  adminSaveAppConfig: (next: Omit<AppConfig, 'updatedAtMs'>) => Promise<void>;
  adminSendNotification: (input: {
    targetUid: 'all' | string;
    title: string;
    body: string;
  }) => Promise<void>;
  adminGrantAdmin: (target: {uid: string; email: string; displayName: string}) => Promise<void>;
  adminRevokeAdmin: (uid: string) => Promise<void>;
  refreshAdminStats: () => Promise<void>;
}

const FimoContext = createContext<FimoContextValue | null>(null);

const STORAGE_KEYS = {
  demoSession: 'fimo_pwa_demo_session',
  userPrivate: 'fimo_pwa_user_private',
  myProfile: 'fimo_pwa_my_profile',
  posts: 'fimo_pwa_posts',
  stories: 'fimo_pwa_stories',
  rooms: 'fimo_pwa_rooms',
  chats: 'fimo_pwa_chats',
  chatMessages: 'fimo_pwa_chat_messages',
  walletTxs: 'fimo_pwa_wallet_txs',
  following: 'fimo_pwa_following',
  relationships: 'fimo_pwa_relationships',
  notifications: 'fimo_pwa_notifications',
  homeBanners: 'fimo_pwa_home_banners',
};

function makePairRelId(uidA: string, uidB: string): string {
  const [a, b] = [uidA, uidB].sort();
  return `${a}_${b}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function deterministicFimoId(
  uid: string,
  email?: string | null,
  emailVerified?: boolean,
): string {
  if (emailVerified && email?.toLowerCase() === 'fimolive.bd@gmail.com') {
    return '1000';
  }
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) % 8999;
  }
  return String(1001 + Math.abs(hash));
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors in local cache
  }
}

const DEFAULT_COUNTRY = detectCountryCodeFromLocale();

const DEFAULT_PRIVATE: UserPrivate = {
  uid: 'demo_user_10001',
  fimoId: '10001',
  tCoins: 25000,
  diamonds: 5000,
  kycVerified: false,
  language: 'en',
  theme: 'dark',
  ownedFrames: [],
  avatarFrame: '',
  svipLevel: 0,
};

const DEFAULT_PROFILE: PublicProfile = {
  uid: 'demo_user_10001',
  fimoId: '10001',
  displayName: 'Fimo User',
  bio: 'My Fimo Profile 💙',
  avatarFrame: '',
  svipLevel: 0,
  countryCode: DEFAULT_COUNTRY,
  showLocation: true,
  isSearchable: true,
  status: 'Online',
  isVerified: false,
  followersCount: 18,
  followingCount: 4,
};

const DEFAULT_APP_CONFIG: AppConfig = {
  merchantNumber: '01733933999',
  whatsappNumber: '+8801733933999',
  telegramHandle: '@hmhelalofficial',
  supportEmail: 'Fimolive.bd@gmail.com',
  diamondPricePer10k: 150,
  coinPayoutPer10k: 100,
  minWithdrawCoins: 50000,
  announcementText: '',
  announcementActive: false,
  maintenanceMode: false,
};

const CEO_EMAIL = 'fimolive.bd@gmail.com';

export function FimoProvider({children}: {children: React.ReactNode}) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isDemoSession, setIsDemoSession] = useState<boolean>(
    () => localStorage.getItem(STORAGE_KEYS.demoSession) === 'true',
  );
  const [currentPage, setCurrentPage] = useState<FimoPage>('home');
  const [previousPage, setPreviousPage] = useState<FimoPage>('home');

  const [userPrivate, setUserPrivate] = useState<UserPrivate>(() =>
    loadJson(STORAGE_KEYS.userPrivate, DEFAULT_PRIVATE),
  );
  const [myProfile, setMyProfile] = useState<PublicProfile>(() =>
    loadJson(STORAGE_KEYS.myProfile, DEFAULT_PROFILE),
  );
  const [remoteProfiles, setRemoteProfiles] = useState<PublicProfile[]>([]);
  const [visitedProfile, setVisitedProfile] = useState<PublicProfile | null>(null);
  const [posts, setPosts] = useState<SocialPost[]>(() =>
    loadJson<SocialPost[]>(STORAGE_KEYS.posts, []).filter(
      (p) => !p.id.startsWith('seed_') && !p.authorUid.startsWith('seed_'),
    ),
  );
  const [stories, setStories] = useState<StoryItem[]>(() =>
    loadJson<StoryItem[]>(STORAGE_KEYS.stories, []).filter(
      (s) => !s.id.startsWith('seed_') && !s.authorUid.startsWith('seed_'),
    ),
  );
  const [partyRooms, setPartyRooms] = useState<PartyRoom[]>(() =>
    loadJson<PartyRoom[]>(STORAGE_KEYS.rooms, []).filter(
      (r) => !r.ownerUid.startsWith('seed_'),
    ),
  );
  const [activeRoom, setActiveRoom] = useState<PartyRoom | null>(null);
  const [minimizedRoomId, setMinimizedRoomId] = useState<string | null>(null);
  const [activeRoomSeats, setActiveRoomSeats] = useState<PartySeat[]>([]);
  const [activeRoomMembers, setActiveRoomMembers] = useState<PartyMember[]>([]);
  const [activeRoomMessages, setActiveRoomMessages] = useState<PartyMessage[]>([]);

  const [chatThreads, setChatThreads] = useState<ChatThread[]>(() =>
    loadJson<ChatThread[]>(STORAGE_KEYS.chats, []).filter(
      (c) => !c.chatId.startsWith('seed_') && !c.ownerUid.startsWith('seed_'),
    ),
  );
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [chatMessagesMap, setChatMessagesMap] = useState<Record<string, ChatMessage[]>>(() => {
    const raw = loadJson<Record<string, ChatMessage[]>>(STORAGE_KEYS.chatMessages, {});
    const clean: Record<string, ChatMessage[]> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (!k.startsWith('seed_')) clean[k] = v;
    }
    return clean;
  });
  const [remoteChatMessages, setRemoteChatMessages] = useState<ChatMessage[]>([]);

  const [walletTransactions, setWalletTransactions] = useState<WalletTransaction[]>(() =>
    loadJson(STORAGE_KEYS.walletTxs, []),
  );
  const [followingUids, setFollowingUids] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_KEYS.following, []).filter((id) => !id.startsWith('seed_')),
  );
  const [followerUids, setFollowerUids] = useState<string[]>([]);
  const [myRelationshipsRemote, setMyRelationshipsRemote] = useState<UserRelationship[]>([]);
  const [activeRelationshipsRemote, setActiveRelationshipsRemote] = useState<UserRelationship[]>([]);
  const [demoRelationships, setDemoRelationships] = useState<UserRelationship[]>(() =>
    loadJson<UserRelationship[]>(STORAGE_KEYS.relationships, []),
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    loadJson(STORAGE_KEYS.notifications, SEED_NOTIFICATIONS),
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [appConfig, setAppConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [homeBanners, setHomeBanners] = useState<HomeBanner[]>(() =>
    loadJson(STORAGE_KEYS.homeBanners, []),
  );
  const [myStaffRecord, setMyStaffRecord] = useState<AdminUserRecord | null>(null);
  const [adminUsers, setAdminUsers] = useState<UserPrivate[]>([]);
  const [adminProfiles, setAdminProfiles] = useState<PublicProfile[]>([]);
  const [adminWalletTxs, setAdminWalletTxs] = useState<WalletTransaction[]>([]);
  const [adminRooms, setAdminRooms] = useState<PartyRoom[]>([]);
  const [adminAdmins, setAdminAdmins] = useState<AdminUserRecord[]>([]);

  const isFirebaseConnected = Boolean(firebaseUser && firebaseUser.emailVerified);
  const isLoggedIn = Boolean(firebaseUser) || isDemoSession;
  const isCEO = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === CEO_EMAIL,
  );
  const staffHasOfficial = Boolean(
    myStaffRecord &&
      (myStaffRecord.roles?.includes('official') || myStaffRecord.role === 'official'),
  );
  const staffHasSuperAdmin = Boolean(
    myStaffRecord &&
      (myStaffRecord.roles?.includes('super_admin') || myStaffRecord.role === 'super_admin') &&
      myStaffRecord.assignedCountry,
  );
  const staffHasAdmin = Boolean(
    myStaffRecord &&
      (myStaffRecord.roles?.includes('admin') ||
        myStaffRecord.role === 'admin' ||
        (!myStaffRecord.role && (!myStaffRecord.roles || myStaffRecord.roles.length === 0))) &&
      myStaffRecord.assignedCountry,
  );
  const isOfficial = Boolean(!isCEO && isFirebaseConnected && staffHasOfficial);
  const isGlobalPower = isCEO || isOfficial;
  const isCountrySuperAdmin = Boolean(!isGlobalPower && isFirebaseConnected && staffHasSuperAdmin);
  const isCountryAdmin = Boolean(
    !isGlobalPower && !isCountrySuperAdmin && isFirebaseConnected && staffHasAdmin,
  );
  const staffCountry =
    isCountrySuperAdmin || isCountryAdmin
      ? (myStaffRecord?.assignedCountry || '').toUpperCase()
      : '';
  const canAccessAdminPanel = isGlobalPower || isCountrySuperAdmin || isCountryAdmin;
  const myRoles: StaffBadgeRole[] = useMemo(
    () =>
      resolveUserRoles({
        role: userPrivate.role || myProfile.role || (isCEO ? 'ceo' : undefined),
        roles: userPrivate.roles || myProfile.roles,
        isReseller: userPrivate.isReseller || myProfile.isReseller,
        fimoId: userPrivate.fimoId || myProfile.fimoId,
        adminRole: myStaffRecord?.role,
        adminRoles: myStaffRecord?.roles,
      }),
    [
      isCEO,
      userPrivate.role,
      userPrivate.roles,
      userPrivate.isReseller,
      userPrivate.fimoId,
      myProfile.role,
      myProfile.roles,
      myProfile.isReseller,
      myProfile.fimoId,
      myStaffRecord?.role,
      myStaffRecord?.roles,
    ],
  );
  const myRole: UserRole = myRoles[0] ?? 'user';

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), {id, text, tone}]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Apply theme & lang to document
  useEffect(() => {
    document.documentElement.lang = userPrivate.language || 'en';
    document.body.dataset.theme = userPrivate.theme || 'dark';
  }, [userPrivate.language, userPrivate.theme]);

  // Persist demo cache when not connected to Firebase
  useEffect(() => {
    if (!isFirebaseConnected) {
      saveJson(STORAGE_KEYS.userPrivate, userPrivate);
      saveJson(STORAGE_KEYS.myProfile, myProfile);
      saveJson(STORAGE_KEYS.posts, posts);
      saveJson(STORAGE_KEYS.stories, stories);
      saveJson(STORAGE_KEYS.rooms, partyRooms);
      saveJson(STORAGE_KEYS.chats, chatThreads);
      saveJson(STORAGE_KEYS.chatMessages, chatMessagesMap);
      saveJson(STORAGE_KEYS.walletTxs, walletTransactions);
      saveJson(STORAGE_KEYS.following, followingUids);
      saveJson(STORAGE_KEYS.relationships, demoRelationships);
      saveJson(STORAGE_KEYS.homeBanners, homeBanners);
    }
    saveJson(STORAGE_KEYS.notifications, notifications);
  }, [
    isFirebaseConnected,
    userPrivate,
    myProfile,
    posts,
    stories,
    partyRooms,
    chatThreads,
    chatMessagesMap,
    walletTransactions,
    followingUids,
    demoRelationships,
    homeBanners,
    notifications,
  ]);

  const navigateTo = useCallback(
    (page: FimoPage) => {
      setCurrentPage((prev) => {
        if (
          prev !== page &&
          prev !== 'settings' &&
          prev !== 'wallet' &&
          prev !== 'shop' &&
          prev !== 'svip' &&
          prev !== 'kyc' &&
          prev !== 'admin'
        ) {
          setPreviousPage(prev);
        }
        return page;
      });
    },
    [],
  );

  const goBack = useCallback(() => {
    setCurrentPage(previousPage || 'me');
  }, [previousPage]);

  // Bootstrap Firebase Auth listener & provision user docs on login
  useEffect(() => {
    void getRedirectResult(auth).catch((err) => {
      const code = (err as {code?: string} | null)?.code;
      if (code === 'auth/unauthorized-domain') {
        showToast(
          `ডোমেইনটি (${window.location.hostname}) Firebase Auth Authorized domains-এ যুক্ত করুন।`,
          'error',
        );
      }
    });

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (!user) return;
      localStorage.removeItem(STORAGE_KEYS.demoSession);
      setIsDemoSession(false);
      const fimoId = deterministicFimoId(user.uid, user.email, user.emailVerified);
      const userDocRef = doc(db, 'users', user.uid);
      const publicDocRef = doc(db, 'publicProfiles', user.uid);

      try {
        const [userSnap, publicSnap] = await Promise.all([
          getDoc(userDocRef),
          getDoc(publicDocRef),
        ]);
        const tenMinAgo = Date.now() - 10 * 60 * 1000;
        const resolvedCountry =
          (publicSnap.exists() && typeof publicSnap.data()?.countryCode === 'string'
            ? publicSnap.data()?.countryCode
            : '') || detectCountryCodeFromLocale();

        if (!userSnap.exists()) {
          const initialPrivate = {
            uid: user.uid,
            fimoId,
            email: (user.email || '').slice(0, 160),
            tCoins: 0,
            diamonds: 0,
            kycVerified: false,
            language: userPrivate.language || 'en',
            theme: userPrivate.theme || 'dark',
            role: fimoId === '1000' ? 'ceo' : 'user',
            roles: fimoId === '1000' ? ['ceo'] : ['user'],
            countryCode: resolvedCountry,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userDocRef, initialPrivate);
        } else {
          const uData = userSnap.data();
          const needsCeoFix =
            fimoId === '1000' && (uData?.fimoId !== '1000' || uData?.role !== 'ceo');
          const needsCountrySync = !uData?.countryCode && user.emailVerified;
          const lastUserUpdate = uData?.updatedAt?.toMillis?.() ?? 0;
          if (needsCeoFix) {
            const existingRoles = Array.isArray(uData?.roles)
              ? (uData.roles as string[]).filter((r) => r !== 'user' && r !== 'super_admin')
              : [];
            await updateDoc(userDocRef, {
              fimoId: '1000',
              role: 'ceo',
              roles: Array.from(new Set(['ceo', ...existingRoles])),
              ...(!uData?.countryCode ? {countryCode: resolvedCountry} : {}),
              updatedAt: serverTimestamp(),
            });
          } else if (needsCountrySync || (user.emailVerified && lastUserUpdate < tenMinAgo)) {
            await updateDoc(userDocRef, {
              ...(needsCountrySync ? {countryCode: resolvedCountry} : {}),
              updatedAt: serverTimestamp(),
            });
          }
        }

        if (!publicSnap.exists()) {
          await setDoc(publicDocRef, {
            uid: user.uid,
            fimoId,
            displayName: (user.displayName || 'Fimo User').slice(0, 60),
            bio: 'Welcome to Fimo 💙',
            avatarUrl: user.photoURL ? user.photoURL.slice(0, 350000) : '',
            countryCode: resolvedCountry,
            showLocation: true,
            isSearchable: true,
            status: 'Online',
            isVerified: false,
            role: fimoId === '1000' ? 'ceo' : 'user',
            roles: fimoId === '1000' ? ['ceo'] : ['user'],
            followersCount: 0,
            followingCount: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const pubData = publicSnap.data();
          const needsCeoIdFix =
            fimoId === '1000' && (pubData?.fimoId !== '1000' || pubData?.role !== 'ceo');
          const isOffline = pubData?.status === 'Offline';
          const lastPubUpdate = pubData?.updatedAt?.toMillis?.() ?? 0;
          if (needsCeoIdFix) {
            const existingRoles = Array.isArray(pubData?.roles)
              ? (pubData.roles as string[]).filter((r) => r !== 'user' && r !== 'super_admin')
              : [];
            await updateDoc(publicDocRef, {
              fimoId: '1000',
              role: 'ceo',
              roles: Array.from(new Set(['ceo', ...existingRoles])),
              status: 'Online',
              updatedAt: serverTimestamp(),
            });
          } else if (user.emailVerified && (isOffline || lastPubUpdate < tenMinAgo)) {
            await updateDoc(publicDocRef, {
              ...(isOffline ? {status: 'Online'} : {}),
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Real-time Firestore listeners ONLY when authenticated with verified Google user
  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    const uid = firebaseUser.uid;
    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          if (snap.exists()) {
            const d = snap.data() as Partial<UserPrivate> & {
              lastDailyCheckInAt?: {toMillis?: () => number} | null;
            };
            const rawCheckIn = d.lastDailyCheckInAt;
            setUserPrivate((prev) => ({
              ...prev,
              ...d,
              uid,
              fimoId: d.fimoId || prev.fimoId,
              tCoins: Number(d.tCoins ?? 0),
              diamonds: Number(d.diamonds ?? 0),
              kycVerified: Boolean(d.kycVerified),
              isReseller: Boolean(d.isReseller),
              hideTags: Boolean(d.hideTags),
              roles: Array.isArray(d.roles) ? (d.roles as UserRole[]) : undefined,
              ownedFrames: Array.isArray(d.ownedFrames)
                ? d.ownedFrames.filter((x): x is string => typeof x === 'string')
                : [],
              avatarFrame: typeof d.avatarFrame === 'string' ? d.avatarFrame : '',
              svipLevel: normalizeSvipLevel(d.svipLevel),
              lastDailyCheckInAtMs: rawCheckIn?.toMillis
                ? rawCheckIn.toMillis()
                : rawCheckIn === null
                  ? prev.lastDailyCheckInAtMs
                  : undefined,
            }));
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
      ),
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'publicProfiles', uid),
        (snap) => {
          if (snap.exists()) {
            const d = snap.data() as Partial<PublicProfile>;
            setMyProfile((prev) => ({
              ...prev,
              ...d,
              uid,
              fimoId: d.fimoId || prev.fimoId,
              avatarFrame: typeof d.avatarFrame === 'string' ? d.avatarFrame : '',
              svipLevel: normalizeSvipLevel(d.svipLevel),
              hideTags: Boolean(d.hideTags),
              roles: Array.isArray(d.roles) ? (d.roles as UserRole[]) : prev.roles,
            }));
          }
        },
        (err) => handleFirestoreError(err, OperationType.GET, `publicProfiles/${uid}`),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'publicProfiles'), where('isSearchable', '==', true), limit(200)),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as PublicProfile);
          setRemoteProfiles(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'publicProfiles'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'posts'), where('visibility', '==', 'public'), limit(100)),
        (snap) => {
          const remote: SocialPost[] = snap.docs.map((d) => {
            const data = d.data();
            const ts = data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now();
            return {
              id: d.id,
              authorUid: String(data.authorUid || ''),
              authorFimoId: String(data.authorFimoId || ''),
              authorName: String(data.authorName || 'Fimo User'),
              authorAvatar: data.authorAvatar || '',
              text: String(data.text || ''),
              mediaType: (data.mediaType as SocialPost['mediaType']) || 'none',
              mediaUrl: data.mediaUrl || '',
              isReel: Boolean(data.isReel),
              visibility: 'public',
              countryCode: data.countryCode || 'BD',
              likesCount: Number(data.likesCount || 0),
              commentsCount: Number(data.commentsCount || 0),
              createdAtMs: ts,
            };
          });
          remote.sort((a, b) => b.createdAtMs - a.createdAtMs);
          setPosts(remote);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'posts'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'stories'), where('isActive', '==', true), limit(25)),
        (snap) => {
          const remote: StoryItem[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorUid: String(data.authorUid || ''),
              authorName: String(data.authorName || 'Fimo'),
              text: String(data.text || ''),
              mediaType: (data.mediaType as StoryItem['mediaType']) || 'none',
              mediaUrl: data.mediaUrl || '',
              isActive: Boolean(data.isActive),
              createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
            };
          });
          setStories(remote);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'stories'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'partyRooms'), where('isActive', '==', true), limit(30)),
        (snap) => {
          const remote: PartyRoom[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              roomId: d.id,
              ownerUid: String(data.ownerUid || ''),
              ownerFimoId: String(data.ownerFimoId || ''),
              ownerName: String(data.ownerName || 'Host'),
              name: String(data.name || 'Party Room'),
              category: (data.category as PartyCategory) || 'chat',
              coverUrl: data.coverUrl || '',
              description: data.description || '',
              notice: data.notice || '',
              seatCount: Number(data.seatCount || 10),
              hasPassword: Boolean(data.hasPassword),
              isLocked: Boolean(data.isLocked),
              isMutedAll: Boolean(data.isMutedAll),
              countryCode: data.countryCode || 'BD',
              memberCount: Number(data.memberCount || 1),
              isActive: Boolean(data.isActive),
              createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
            };
          });
          setPartyRooms(remote);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'partyRooms'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'chats'),
          where('participantUids', 'array-contains', uid),
          limit(30),
        ),
        (snap) => {
          const remote: ChatThread[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              chatId: d.id,
              isGroup: Boolean(data.isGroup),
              name: String(data.name || 'Chat'),
              description: data.description || '',
              participantUids: Array.isArray(data.participantUids) ? data.participantUids : [uid],
              ownerUid: String(data.ownerUid || uid),
              lastMessage: String(data.lastMessage || ''),
              unreadCount: 0,
              online: true,
              updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : Date.now(),
            };
          });
          remote.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
          setChatThreads(remote);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'chats'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'walletTransactions'),
          where('uid', '==', uid),
          orderBy('createdAt', 'desc'),
          limit(40),
        ),
        (snap) => {
          const txs: WalletTransaction[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              uid: String(data.uid || uid),
              fimoId: String(data.fimoId || ''),
              type: data.type as WalletTransaction['type'],
              amountDiamonds: Number(data.amountDiamonds || 0),
              amountCoins: Number(data.amountCoins || 0),
              amountBdt: Number(data.amountBdt || 0),
              provider: data.provider || '',
              accountNumber: data.accountNumber || '',
              trxId: data.trxId || '',
              status: data.status as WalletTransaction['status'],
              note: data.note || '',
              createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
            };
          });
          setWalletTransactions(txs);
        },
        () => {
          // Fallback query without composite index if index isn't built yet
          const fallbackUnsub = onSnapshot(
            query(collection(db, 'walletTransactions'), where('uid', '==', uid), limit(40)),
            (snap) => {
              const txs: WalletTransaction[] = snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  uid: String(data.uid || uid),
                  fimoId: String(data.fimoId || ''),
                  type: data.type as WalletTransaction['type'],
                  amountDiamonds: Number(data.amountDiamonds || 0),
                  amountCoins: Number(data.amountCoins || 0),
                  amountBdt: Number(data.amountBdt || 0),
                  provider: data.provider || '',
                  accountNumber: data.accountNumber || '',
                  trxId: data.trxId || '',
                  status: data.status as WalletTransaction['status'],
                  note: data.note || '',
                  createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
                };
              });
              txs.sort((a, b) => b.createdAtMs - a.createdAtMs);
              setWalletTransactions(txs);
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'walletTransactions'),
          );
          unsubs.push(fallbackUnsub);
        },
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'follows'), where('followerUid', '==', uid), limit(100)),
        (snap) => {
          setFollowingUids(snap.docs.map((d) => String(d.data().targetUid || '')));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'follows'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'follows'), where('targetUid', '==', uid), limit(100)),
        (snap) => {
          setFollowerUids(snap.docs.map((d) => String(d.data().followerUid || '')));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'follows'),
      ),
    );

    const mapRelDoc = (d: {id: string; data: () => Record<string, unknown>}): UserRelationship => {
      const data = d.data();
      const rawType = String(data.type || 'cp');
      const relType: RelationshipType =
        rawType === 'brother' || rawType === 'sister' ? rawType : 'cp';
      const createdAtObj = data.createdAt as {toMillis?: () => number} | undefined;
      const updatedAtObj = data.updatedAt as {toMillis?: () => number} | undefined;
      return {
        relId: String(data.relId || d.id),
        type: relType,
        status: data.status === 'active' ? 'active' : 'pending',
        requesterUid: String(data.requesterUid || ''),
        requesterFimoId: data.requesterFimoId ? String(data.requesterFimoId) : undefined,
        requesterName: data.requesterName ? String(data.requesterName) : undefined,
        targetUid: String(data.targetUid || ''),
        targetFimoId: data.targetFimoId ? String(data.targetFimoId) : undefined,
        targetName: data.targetName ? String(data.targetName) : undefined,
        participantUids: Array.isArray(data.participantUids)
          ? data.participantUids.map((x) => String(x))
          : [],
        note: data.note ? String(data.note) : undefined,
        createdAtMs: createdAtObj?.toMillis ? createdAtObj.toMillis() : Date.now(),
        updatedAtMs: updatedAtObj?.toMillis ? updatedAtObj.toMillis() : Date.now(),
      };
    };

    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'relationships'),
          where('participantUids', 'array-contains', uid),
          limit(100),
        ),
        (snap) => {
          setMyRelationshipsRemote(snap.docs.map((d) => mapRelDoc(d)));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'relationships'),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'relationships'), where('status', '==', 'active'), limit(250)),
        (snap) => {
          setActiveRelationshipsRemote(snap.docs.map((d) => mapRelDoc(d)));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'relationships'),
      ),
    );

    // Global App Config listener
    unsubs.push(
      onSnapshot(
        doc(db, 'appConfig', 'global'),
        (snap) => {
          if (snap.exists()) {
            const d = snap.data();
            setAppConfig({
              merchantNumber: String(d.merchantNumber || DEFAULT_APP_CONFIG.merchantNumber),
              whatsappNumber: String(d.whatsappNumber || DEFAULT_APP_CONFIG.whatsappNumber),
              telegramHandle: String(d.telegramHandle || DEFAULT_APP_CONFIG.telegramHandle),
              supportEmail: String(d.supportEmail || DEFAULT_APP_CONFIG.supportEmail),
              diamondPricePer10k: Number(
                d.diamondPricePer10k || DEFAULT_APP_CONFIG.diamondPricePer10k,
              ),
              coinPayoutPer10k: Number(d.coinPayoutPer10k || DEFAULT_APP_CONFIG.coinPayoutPer10k),
              minWithdrawCoins: Number(d.minWithdrawCoins || DEFAULT_APP_CONFIG.minWithdrawCoins),
              announcementText: String(d.announcementText || ''),
              announcementActive: Boolean(d.announcementActive),
              maintenanceMode: Boolean(d.maintenanceMode),
              updatedAtMs: d.updatedAt?.toMillis ? d.updatedAt.toMillis() : Date.now(),
            });
          }
        },
        () => {
          // Ignore missing config document until admin creates it
        },
      ),
    );

    // Home Banners listener
    unsubs.push(
      onSnapshot(
        query(collection(db, 'homeBanners'), where('isActive', '==', true), limit(25)),
        (snap) => {
          const list: HomeBanner[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              bannerId: String(data.bannerId || d.id),
              imageUrl: String(data.imageUrl || ''),
              title: data.title ? String(data.title) : undefined,
              subtitle: data.subtitle ? String(data.subtitle) : undefined,
              isActive: Boolean(data.isActive),
              order: Number(data.order ?? 0),
              createdByUid: String(data.createdByUid || ''),
              createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
            };
          });
          list.sort((a, b) => a.order - b.order || b.createdAtMs - a.createdAtMs);
          setHomeBanners(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'homeBanners'),
      ),
    );

    // Check if user is an appointed Official, Country Super Admin, or Country Admin
    unsubs.push(
      onSnapshot(
        doc(db, 'admins', uid),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            const parsedRoles = Array.isArray(data.roles)
              ? data.roles.filter(
                  (r): r is StaffAdminDocRole =>
                    r === 'official' || r === 'super_admin' || r === 'admin',
                )
              : undefined;
            const parsedRole: StaffAdminDocRole =
              data.role === 'official' || data.role === 'super_admin' || data.role === 'admin'
                ? data.role
                : 'admin';
            setMyStaffRecord({
              uid: String(data.uid || snap.id),
              email: String(data.email || ''),
              displayName: String(data.displayName || 'Staff'),
              role: parsedRole,
              roles: parsedRoles,
              assignedCountry: data.assignedCountry ? String(data.assignedCountry) : undefined,
              addedByUid: String(data.addedByUid || ''),
              createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
            });
          } else {
            setMyStaffRecord(null);
          }
        },
        () => {
          setMyStaffRecord(null);
        },
      ),
    );

    // User's live Firestore notifications
    unsubs.push(
      onSnapshot(
        query(collection(db, `users/${uid}/notifications`), where('uid', '==', uid), limit(40)),
        (snap) => {
          if (!snap.empty) {
            const remoteNotifs: AppNotification[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                title: String(data.title || 'Fimo'),
                body: String(data.body || ''),
                isRead: Boolean(data.isRead),
                createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
              };
            });
            remoteNotifs.sort((a, b) => b.createdAtMs - a.createdAtMs);
            setNotifications(remoteNotifs);
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/notifications`),
      ),
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, firebaseUser]);

  // Panel real-time listeners (strictly active only when verified Staff is signed in)
  useEffect(() => {
    if (!authReady || !firebaseUser || !canAccessAdminPanel) {
      setAdminUsers([]);
      setAdminProfiles([]);
      setAdminWalletTxs([]);
      setAdminRooms([]);
      setAdminAdmins([]);
      return;
    }

    const unsubs: Array<() => void> = [];

    const usersQuery = isGlobalPower
      ? query(collection(db, 'users'), limit(500))
      : query(collection(db, 'users'), where('countryCode', '==', staffCountry), limit(500));

    unsubs.push(
      onSnapshot(
        usersQuery,
        (snap) => {
          setAdminUsers(
            snap.docs.map((d) => {
              const data = d.data() as Partial<UserPrivate> & {
                createdAt?: {toMillis?: () => number};
                updatedAt?: {toMillis?: () => number};
              };
              return {
                uid: String(data.uid || d.id),
                fimoId: String(data.fimoId || ''),
                email: data.email || '',
                phone: data.phone || '',
                tCoins: Number(data.tCoins || 0),
                diamonds: Number(data.diamonds || 0),
                kycVerified: Boolean(data.kycVerified),
                kycVerifiedAt: data.kycVerifiedAt,
                language: (data.language as FimoLanguage) || 'en',
                theme: (data.theme as FimoTheme) || 'dark',
                isSuspended: Boolean(data.isSuspended),
                isReseller: Boolean(data.isReseller),
                role: data.role as UserRole | undefined,
                roles: Array.isArray(data.roles) ? (data.roles as UserRole[]) : undefined,
                assignedCountry: data.assignedCountry || undefined,
                hideTags: Boolean(data.hideTags),
                countryCode: data.countryCode || undefined,
                ownedFrames: Array.isArray(data.ownedFrames)
                  ? data.ownedFrames.filter((x): x is string => typeof x === 'string')
                  : [],
                avatarFrame: typeof data.avatarFrame === 'string' ? data.avatarFrame : '',
                svipLevel: normalizeSvipLevel(data.svipLevel),
                createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : undefined,
                updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : undefined,
              };
            }),
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'users'),
      ),
    );

    const profilesQuery = isGlobalPower
      ? query(collection(db, 'publicProfiles'), limit(500))
      : query(
          collection(db, 'publicProfiles'),
          where('countryCode', '==', staffCountry),
          limit(500),
        );

    unsubs.push(
      onSnapshot(
        profilesQuery,
        (snap) => {
          setAdminProfiles(
            snap.docs.map((d) => {
              const data = d.data() as PublicProfile & {
                createdAt?: {toMillis?: () => number};
                updatedAt?: {toMillis?: () => number};
              };
              return {
                ...data,
                uid: String(data.uid || d.id),
                createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : undefined,
                updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : undefined,
              };
            }),
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'publicProfiles'),
      ),
    );

    if (isGlobalPower) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'walletTransactions'), limit(200)),
          (snap) => {
            const list: WalletTransaction[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                uid: String(data.uid || ''),
                fimoId: String(data.fimoId || ''),
                type: data.type as WalletTransaction['type'],
                amountDiamonds: Number(data.amountDiamonds || 0),
                amountCoins: Number(data.amountCoins || 0),
                amountBdt: Number(data.amountBdt || 0),
                provider: data.provider || '',
                accountNumber: data.accountNumber || '',
                trxId: data.trxId || '',
                status: data.status as WalletTransaction['status'],
                note: data.note || '',
                createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
              };
            });
            list.sort((a, b) => b.createdAtMs - a.createdAtMs);
            setAdminWalletTxs(list);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'walletTransactions'),
        ),
      );
    } else {
      setAdminWalletTxs([]);
    }

    const roomsQuery = isGlobalPower
      ? query(collection(db, 'partyRooms'), limit(200))
      : query(
          collection(db, 'partyRooms'),
          where('countryCode', '==', staffCountry),
          limit(200),
        );

    unsubs.push(
      onSnapshot(
        roomsQuery,
        (snap) => {
          const list: PartyRoom[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              roomId: d.id,
              ownerUid: String(data.ownerUid || ''),
              ownerFimoId: String(data.ownerFimoId || ''),
              ownerName: String(data.ownerName || 'Host'),
              name: String(data.name || 'Party Room'),
              category: (data.category as PartyCategory) || 'chat',
              coverUrl: data.coverUrl || '',
              description: data.description || '',
              notice: data.notice || '',
              seatCount: Number(data.seatCount || 10),
              hasPassword: Boolean(data.hasPassword),
              isLocked: Boolean(data.isLocked),
              isMutedAll: Boolean(data.isMutedAll),
              countryCode: data.countryCode || 'BD',
              memberCount: Number(data.memberCount || 0),
              isActive: Boolean(data.isActive),
              createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
            };
          });
          list.sort((a, b) => b.createdAtMs - a.createdAtMs);
          setAdminRooms(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'partyRooms'),
      ),
    );

    if (isGlobalPower || staffCountry) {
      const adminsQuery = isGlobalPower
        ? query(collection(db, 'admins'), limit(50))
        : query(
            collection(db, 'admins'),
            where('assignedCountry', '==', staffCountry),
            limit(50),
          );

      unsubs.push(
        onSnapshot(
          adminsQuery,
          (snap) => {
            setAdminAdmins(
              snap.docs.map((d) => {
                const data = d.data();
                const parsedRoles = Array.isArray(data.roles)
                  ? data.roles.filter(
                      (r): r is StaffAdminDocRole =>
                        r === 'official' || r === 'super_admin' || r === 'admin',
                    )
                  : undefined;
                const parsedRole: StaffAdminDocRole =
                  data.role === 'official' || data.role === 'super_admin' || data.role === 'admin'
                    ? data.role
                    : 'admin';
                return {
                  uid: String(data.uid || d.id),
                  email: String(data.email || ''),
                  displayName: String(data.displayName || 'Staff'),
                  role: parsedRole,
                  roles: parsedRoles,
                  assignedCountry: data.assignedCountry ? String(data.assignedCountry) : undefined,
                  addedByUid: String(data.addedByUid || ''),
                  createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
                };
              }),
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'admins'),
        ),
      );
    } else {
      setAdminAdmins([]);
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, firebaseUser, canAccessAdminPanel, isGlobalPower, staffCountry]);

  // Listen to active chat messages in Firestore when signed in
  useEffect(() => {
    if (!isFirebaseConnected || !firebaseUser || !activeChatId) return;
    if (activeChatId.startsWith('seed_')) return;

    const path = `chats/${activeChatId}/messages`;
    const q = query(
      collection(db, path),
      where('participantUids', 'array-contains', firebaseUser.uid),
      limit(100),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const msgs: ChatMessage[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            senderUid: String(data.senderUid || ''),
            senderName: String(data.senderName || ''),
            text: String(data.text || ''),
            mediaUrl: data.mediaUrl || undefined,
            createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
          };
        });
        msgs.sort((a, b) => a.createdAtMs - b.createdAtMs);
        setRemoteChatMessages(msgs);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path),
    );
    return () => unsub();
  }, [isFirebaseConnected, firebaseUser, activeChatId]);

  // Listen to active Party Room seats, members, messages when signed in & room is remote
  useEffect(() => {
    if (!activeRoom) return;
    if (!isFirebaseConnected || activeRoom.roomId.startsWith('room_')) return;

    const roomId = activeRoom.roomId;
    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, `partyRooms/${roomId}/seats`), where('seatIndex', '>=', 0)),
        (snap) => {
          type RawSeat = PartySeat & {updatedAtMs: number};
          const rawSeats: RawSeat[] = snap.docs.map((d) => {
            const data = d.data();
            const ts = data.updatedAt as {toMillis?: () => number} | undefined;
            return {
              seatIndex: Number(data.seatIndex),
              occupantUid: data.occupantUid || undefined,
              occupantName: data.occupantName || undefined,
              occupantAvatar: data.occupantAvatar || undefined,
              occupantFrame: data.occupantFrame || undefined,
              isLocked: Boolean(data.isLocked),
              isMuted: Boolean(data.isMuted),
              updatedAtMs: ts?.toMillis ? ts.toMillis() : 0,
            };
          });

          // Enforce at most 1 active mic seat per user (keep the most recently updated seat)
          const bestSeatForUid = new Map<string, RawSeat>();
          for (const seat of rawSeats) {
            if (!seat.occupantUid) continue;
            const prev = bestSeatForUid.get(seat.occupantUid);
            if (
              !prev ||
              seat.updatedAtMs > prev.updatedAtMs ||
              (seat.updatedAtMs === prev.updatedAtMs && seat.seatIndex < prev.seatIndex)
            ) {
              bestSeatForUid.set(seat.occupantUid, seat);
            }
          }

          const duplicateSeatsToClear: RawSeat[] = [];
          const remoteSeats = new Map<number, PartySeat>();
          for (const seat of rawSeats) {
            const isWinningSeat =
              !seat.occupantUid ||
              bestSeatForUid.get(seat.occupantUid)?.seatIndex === seat.seatIndex;
            if (!isWinningSeat && seat.occupantUid) {
              duplicateSeatsToClear.push(seat);
            }
            remoteSeats.set(seat.seatIndex, {
              seatIndex: seat.seatIndex,
              occupantUid: isWinningSeat ? seat.occupantUid : undefined,
              occupantName: isWinningSeat ? seat.occupantName : undefined,
              occupantAvatar: isWinningSeat ? seat.occupantAvatar : undefined,
              occupantFrame: isWinningSeat ? seat.occupantFrame : undefined,
              isLocked: seat.isLocked,
              isMuted: isWinningSeat ? seat.isMuted : false,
            });
          }

          // Self-heal any pre-existing duplicate seat documents in Firestore that we are permitted to clear
          if (firebaseUser && duplicateSeatsToClear.length > 0) {
            const isRoomOwner = activeRoom.ownerUid === firebaseUser.uid;
            for (const dup of duplicateSeatsToClear) {
              if (dup.occupantUid === firebaseUser.uid || isRoomOwner) {
                void setDoc(doc(db, `partyRooms/${roomId}/seats`, `seat_${dup.seatIndex}`), {
                  seatIndex: dup.seatIndex,
                  isLocked: dup.isLocked,
                  isMuted: false,
                  updatedAt: serverTimestamp(),
                }).catch(() => {
                  // Ignore cleanup contention
                });
              }
            }
          }

          const full: PartySeat[] = Array.from({length: activeRoom.seatCount}, (_, i) => {
            return (
              remoteSeats.get(i) || {
                seatIndex: i,
                isLocked: false,
                isMuted: false,
              }
            );
          });
          setActiveRoomSeats(full);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `partyRooms/${roomId}/seats`),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, `partyRooms/${roomId}/members`), where('uid', '>', '')),
        (snap) => {
          setActiveRoomMembers(
            snap.docs.map((d) => {
              const data = d.data();
              return {
                uid: String(data.uid || d.id),
                fimoId: String(data.fimoId || ''),
                displayName: String(data.displayName || 'Member'),
                avatarUrl: data.avatarUrl || '',
                role: (data.role as PartyMember['role']) || 'Member',
                isMuted: Boolean(data.isMuted),
              };
            }),
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `partyRooms/${roomId}/members`),
      ),
    );

    unsubs.push(
      onSnapshot(
        query(
          collection(db, `partyRooms/${roomId}/messages`),
          where('senderUid', '>', ''),
          limit(60),
        ),
        (snap) => {
          const list: PartyMessage[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              senderUid: String(data.senderUid || ''),
              senderName: String(data.senderName || ''),
              text: String(data.text || ''),
              msgType: (data.msgType as PartyMessage['msgType']) || 'text',
              createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
            };
          });
          list.sort((a, b) => a.createdAtMs - b.createdAtMs);
          setActiveRoomMessages(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `partyRooms/${roomId}/messages`),
      ),
    );

    return () => unsubs.forEach((u) => u());
  }, [activeRoom, isFirebaseConnected]);

  const publicProfiles = useMemo(() => {
    const map = new Map<string, PublicProfile>();
    remoteProfiles.forEach((p) => {
      if (!p.uid.startsWith('seed_') && !p.uid.startsWith('demo_')) {
        map.set(p.uid, p);
      }
    });
    if (!isFirebaseConnected || !myProfile.uid.startsWith('demo_')) {
      map.set(myProfile.uid, myProfile);
    }
    return Array.from(map.values());
  }, [remoteProfiles, myProfile, isFirebaseConnected]);

  const closeVisitedProfile = useCallback(() => {
    setVisitedProfile(null);
  }, []);

  const visitUserProfile = useCallback(
    async (target: {
      uid?: string;
      fimoId?: string;
      fallbackProfile?: Partial<PublicProfile>;
    }): Promise<PublicProfile | null> => {
      const cleanUid = target.uid?.trim();
      const cleanFimoId = target.fimoId?.trim();

      if (
        (cleanUid && cleanUid === myProfile.uid) ||
        (cleanFimoId && cleanFimoId === myProfile.fimoId)
      ) {
        if (currentPage !== 'partyRoom') {
          setVisitedProfile(null);
          navigateTo('me');
          return myProfile;
        }
        setVisitedProfile(myProfile);
        return myProfile;
      }

      const cached = publicProfiles.find(
        (p) => (cleanUid && p.uid === cleanUid) || (cleanFimoId && p.fimoId === cleanFimoId),
      );
      if (cached) {
        setVisitedProfile(cached);
      }

      if (firebaseUser && (!cleanUid || !cleanUid.startsWith('seed_'))) {
        try {
          if (cleanUid) {
            const snap = await getDoc(doc(db, 'publicProfiles', cleanUid));
            if (snap.exists()) {
              const found = snap.data() as PublicProfile;
              setVisitedProfile(found);
              setRemoteProfiles((prev) =>
                prev.some((x) => x.uid === found.uid)
                  ? prev.map((x) => (x.uid === found.uid ? found : x))
                  : [...prev, found],
              );
              return found;
            }
          }
          if (cleanFimoId) {
            try {
              const snap = await getDocs(
                query(
                  collection(db, 'publicProfiles'),
                  where('isSearchable', '==', true),
                  where('fimoId', '==', cleanFimoId),
                  limit(1),
                ),
              );
              if (!snap.empty) {
                const found = snap.docs[0].data() as PublicProfile;
                setVisitedProfile(found);
                setRemoteProfiles((prev) =>
                  prev.some((x) => x.uid === found.uid)
                    ? prev.map((x) => (x.uid === found.uid ? found : x))
                    : [...prev, found],
                );
                return found;
              }
            } catch {
              const allSnap = await getDocs(
                query(collection(db, 'publicProfiles'), where('isSearchable', '==', true), limit(250)),
              );
              const matched = allSnap.docs
                .map((d) => d.data() as PublicProfile)
                .find((p) => p.fimoId === cleanFimoId);
              if (matched) {
                setVisitedProfile(matched);
                return matched;
              }
            }
          }
        } catch {
          // Fallback cleanly to cached or fallbackProfile below
        }
      }

      if (cached) return cached;

      if (target.fallbackProfile && (cleanUid || cleanFimoId)) {
        const synthesized: PublicProfile = {
          uid: cleanUid || `id_${cleanFimoId}`,
          fimoId: cleanFimoId || '1000',
          displayName: target.fallbackProfile.displayName || 'Fimo User',
          bio: target.fallbackProfile.bio || 'Fimo Community Member 💙',
          avatarUrl: target.fallbackProfile.avatarUrl || '',
          coverUrl: target.fallbackProfile.coverUrl || '',
          avatarFrame: target.fallbackProfile.avatarFrame || '',
          svipLevel: normalizeSvipLevel(target.fallbackProfile.svipLevel),
          countryCode: target.fallbackProfile.countryCode || 'BD',
          showLocation: target.fallbackProfile.showLocation ?? true,
          isSearchable: true,
          status: target.fallbackProfile.status || 'Online',
          isVerified: Boolean(target.fallbackProfile.isVerified),
          followersCount: Number(target.fallbackProfile.followersCount || 0),
          followingCount: Number(target.fallbackProfile.followingCount || 0),
        };
        setVisitedProfile(synthesized);
        return synthesized;
      }

      showToast('এই ID-এর কোনো প্রোফাইল পাওয়া যায়নি।', 'error');
      return null;
    },
    [myProfile, currentPage, navigateTo, publicProfiles, firebaseUser, showToast],
  );

  // Open shared profile link (?id=...&uid=...) once session is ready
  useEffect(() => {
    if (!authReady || !isLoggedIn) return;
    if (firebaseUser && myProfile.uid !== firebaseUser.uid) return;
    if (typeof window === 'undefined' || !window.location.search) return;

    const params = new URLSearchParams(window.location.search);
    const sharedFimoId = params.get('id')?.trim();
    const sharedUid = params.get('uid')?.trim();
    if (!sharedFimoId && !sharedUid) return;

    const cleanUrl = `${window.location.pathname}${window.location.hash || ''}`;
    window.history.replaceState({}, '', cleanUrl);
    void visitUserProfile({
      uid: sharedUid || undefined,
      fimoId: sharedFimoId || undefined,
    });
  }, [authReady, isLoggedIn, firebaseUser, myProfile.uid, visitUserProfile]);

  const signInWithGoogle = useCallback(async (): Promise<{ok: boolean; error?: string}> => {
    try {
      await signInWithPopup(auth, googleProvider);
      localStorage.removeItem(STORAGE_KEYS.demoSession);
      setIsDemoSession(false);
      showToast('Google দিয়ে Fimo অ্যাকাউন্ট সফলভাবে যুক্ত হয়েছে!', 'success');
      return {ok: true};
    } catch (err) {
      const code = (err as {code?: string} | null)?.code || '';
      if (code === 'auth/popup-blocked' && typeof window !== 'undefined' && window.self === window.top) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return {ok: true};
        } catch (redirectErr) {
          const msg =
            redirectErr instanceof Error
              ? redirectErr.message
              : 'Google Sign-In সম্পন্ন করা যায়নি।';
          showToast(msg, 'error');
          return {ok: false, error: msg};
        }
      }

      let friendlyMsg = 'Google Sign-In বাতিল হয়েছে বা ব্যর্থ হয়েছে।';
      if (code === 'auth/popup-blocked') {
        friendlyMsg =
          'ব্রাউজারে Pop-up ব্লক করা আছে। Pop-up অনুমতি দিন অথবা নতুন ট্যাবে অ্যাপটি খুলুন।';
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        friendlyMsg = 'Google লগইন পপআপ বন্ধ করা হয়েছে। আবার চেষ্টা করুন।';
      } else if (code === 'auth/unauthorized-domain') {
        friendlyMsg = `এই ডোমেইনটি (${window.location.hostname}) Firebase Console → Authentication → Settings → Authorized domains-এ যোগ করতে হবে।`;
      } else if (code === 'auth/operation-not-allowed') {
        friendlyMsg =
          'Firebase Console → Authentication → Sign-in method থেকে Google provider চালু (Enable) করতে হবে।';
      } else if (code === 'auth/network-request-failed') {
        friendlyMsg = 'ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।';
      } else if (err instanceof Error && err.message) {
        friendlyMsg = err.message;
      }

      showToast(friendlyMsg, 'error');
      return {ok: false, error: friendlyMsg};
    }
  }, [showToast]);

  const enterDemoMode = useCallback(
    (hint?: string) => {
      localStorage.setItem(STORAGE_KEYS.demoSession, 'true');
      setIsDemoSession(true);
      if (hint) {
        setUserPrivate((prev) => ({
          ...prev,
          email: hint.includes('@') ? hint : prev.email,
        }));
      }
      showToast('Fimo প্রিভিউ মোডে স্বাগতম! ক্লাউড সিঙ্কের জন্য Settings থেকে Google যুক্ত করুন।', 'info');
    },
    [showToast],
  );

  const logout = useCallback(async () => {
    if (firebaseUser) {
      if (firebaseUser.emailVerified) {
        try {
          await updateDoc(doc(db, 'publicProfiles', firebaseUser.uid), {
            status: 'Offline',
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Ignore presence update error during sign out
        }
      }
      await signOut(auth);
    }
    localStorage.removeItem(STORAGE_KEYS.demoSession);
    setIsDemoSession(false);
    setActiveRoom(null);
    setActiveChatId(null);
    setCurrentPage('home');
    showToast('সফলভাবে লগআউট সম্পন্ন হয়েছে।', 'info');
  }, [firebaseUser, showToast]);

  const updateProfile = useCallback(
    async (patch: Partial<PublicProfile>) => {
      const normalizedCountry = (patch.countryCode ?? myProfile.countryCode ?? 'BD')
        .trim()
        .toUpperCase()
        .slice(0, 8) || 'BD';
      const next: PublicProfile = {
        ...myProfile,
        ...patch,
        displayName: (patch.displayName ?? myProfile.displayName).trim().slice(0, 60) || 'Fimo User',
        bio: (patch.bio ?? myProfile.bio ?? '').slice(0, 240),
        avatarUrl: (patch.avatarUrl ?? myProfile.avatarUrl ?? '').slice(0, 350000),
        coverUrl: (patch.coverUrl ?? myProfile.coverUrl ?? '').slice(0, 350000),
        countryCode: normalizedCountry,
        showLocation: patch.showLocation ?? myProfile.showLocation ?? true,
        isSearchable: patch.isSearchable ?? myProfile.isSearchable ?? true,
        status: patch.status ?? myProfile.status ?? 'Online',
      };
      setMyProfile(next);
      if (normalizedCountry !== userPrivate.countryCode) {
        setUserPrivate((prev) => ({...prev, countryCode: normalizedCountry}));
      }

      if (isFirebaseConnected && firebaseUser) {
        const pubRef = doc(db, 'publicProfiles', firebaseUser.uid);
        const userRef = doc(db, 'users', firebaseUser.uid);
        try {
          const batch = writeBatch(db);
          batch.update(pubRef, {
            displayName: next.displayName,
            bio: next.bio,
            avatarUrl: next.avatarUrl || '',
            coverUrl: next.coverUrl || '',
            countryCode: next.countryCode,
            showLocation: next.showLocation,
            isSearchable: next.isSearchable,
            status: next.status,
            updatedAt: serverTimestamp(),
          });
          if (next.countryCode !== userPrivate.countryCode) {
            batch.update(userRef, {
              countryCode: next.countryCode,
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${firebaseUser.uid}`);
          return;
        }
      }
      showToast('প্রোফাইল আপডেট সংরক্ষিত হয়েছে।', 'success');
    },
    [myProfile, userPrivate.countryCode, isFirebaseConnected, firebaseUser, showToast],
  );

  const updateAccountContact = useCallback(
    async (patch: {email?: string; phone?: string}) => {
      setUserPrivate((prev) => ({...prev, ...patch}));
      if (isFirebaseConnected && firebaseUser) {
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            email: (patch.email ?? userPrivate.email ?? '').slice(0, 160),
            phone: (patch.phone ?? userPrivate.phone ?? '').slice(0, 32),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        }
      }
      showToast('অ্যাকাউন্ট তথ্য আপডেট হয়েছে।', 'success');
    },
    [isFirebaseConnected, firebaseUser, userPrivate.email, userPrivate.phone, showToast],
  );

  const setLanguage = useCallback(
    async (lang: FimoLanguage) => {
      setUserPrivate((prev) => ({...prev, language: lang}));
      if (isFirebaseConnected && firebaseUser) {
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            language: lang,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        }
      }
    },
    [isFirebaseConnected, firebaseUser],
  );

  const setTheme = useCallback(
    async (theme: FimoTheme) => {
      setUserPrivate((prev) => ({...prev, theme}));
      if (isFirebaseConnected && firebaseUser) {
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            theme,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        }
      }
    },
    [isFirebaseConnected, firebaseUser],
  );

  const completeKycVerification = useCallback(async () => {
    const now = Date.now();
    setUserPrivate((prev) => ({...prev, kycVerified: true, kycVerifiedAt: now}));
    setMyProfile((prev) => ({...prev, isVerified: true}));

    if (isFirebaseConnected && firebaseUser) {
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', firebaseUser.uid), {
          kycVerified: true,
          kycVerifiedAt: now,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'publicProfiles', firebaseUser.uid), {
          isVerified: true,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    }
    showToast('KYC সফল! আপনার অ্যাকাউন্টে নীল ভেরিফাইড ব্যাজ যুক্ত হয়েছে।', 'success');
  }, [isFirebaseConnected, firebaseUser, showToast]);

  const createPost = useCallback(
    async (input: {
      text: string;
      mediaType: 'none' | 'photo' | 'video' | 'voice';
      mediaUrl?: string;
      isReel?: boolean;
    }): Promise<boolean> => {
      const cleanText = input.text.trim().slice(0, 1200);
      if (!cleanText && !input.mediaUrl) return false;
      const postId = makeSafeId('post');
      const isReel = Boolean(input.isReel || input.mediaType === 'video');

      const newPost: SocialPost = {
        id: postId,
        authorUid: myProfile.uid,
        authorFimoId: myProfile.fimoId,
        authorName: myProfile.displayName,
        authorAvatar: myProfile.avatarUrl,
        text: cleanText,
        mediaType: input.mediaType,
        mediaUrl: input.mediaUrl,
        isReel,
        visibility: 'public',
        countryCode: myProfile.countryCode,
        likesCount: 0,
        commentsCount: 0,
        comments: [],
        createdAtMs: Date.now(),
      };

      if (isFirebaseConnected && firebaseUser) {
        if (input.mediaType !== 'none' && input.mediaUrl && input.mediaUrl.length > 780000) {
          showToast(
            'ভিডিও/মিডিয়া ফাইলটি অনেক বড়! অনুগ্রহ করে ১০–১৫ সেকেন্ডের ছোট ভিডিও আপলোড করুন।',
            'error',
          );
          return false;
        }
        const safeMediaUrl =
          input.mediaUrl && input.mediaUrl.length <= 780000 ? input.mediaUrl : undefined;
        const safeType = safeMediaUrl ? input.mediaType : 'none';
        const maxAvatarLen = safeMediaUrl
          ? Math.max(0, Math.min(350000, 920000 - safeMediaUrl.length))
          : 350000;
        const safeAuthorAvatar = (myProfile.avatarUrl || '').slice(0, maxAvatarLen);
        try {
          await setDoc(doc(db, 'posts', postId), {
            authorUid: firebaseUser.uid,
            authorFimoId: myProfile.fimoId,
            authorName: myProfile.displayName.slice(0, 60),
            authorAvatar: safeAuthorAvatar,
            text: cleanText || (safeType === 'none' ? 'Shared a moment on Fimo' : ''),
            mediaType: safeType,
            ...(safeMediaUrl ? {mediaUrl: safeMediaUrl} : {}),
            isReel: isReel && Boolean(safeMediaUrl),
            visibility: 'public',
            countryCode: myProfile.countryCode,
            likesCount: 0,
            commentsCount: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `posts/${postId}`);
          showToast('পোস্ট আপলোড করা যায়নি। আবার চেষ্টা করুন।', 'error');
          return false;
        }
      } else {
        setPosts((prev) => [newPost, ...prev]);
      }
      showToast('পোস্ট সফলভাবে প্রকাশিত হয়েছে!', 'success');
      return true;
    },
    [myProfile, isFirebaseConnected, firebaseUser, showToast],
  );

  const toggleLikePost = useCallback(
    async (postId: string) => {
      const target = posts.find((p) => p.id === postId);
      if (!target) return;

      if (isFirebaseConnected && firebaseUser && !postId.startsWith('seed_')) {
        const likeRef = doc(db, `posts/${postId}/likes`, firebaseUser.uid);
        const postRef = doc(db, 'posts', postId);
        try {
          const snap = await getDoc(likeRef);
          const batch = writeBatch(db);
          if (snap.exists()) {
            batch.delete(likeRef);
            batch.update(postRef, {
              likesCount: Math.max(0, target.likesCount - 1),
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.set(likeRef, {
              uid: firebaseUser.uid,
              createdAt: serverTimestamp(),
            });
            batch.update(postRef, {
              likesCount: target.likesCount + 1,
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `posts/${postId}/likes`);
        }
      } else {
        setPosts((prev) =>
          prev.map((p) => {
            if (p.id !== postId) return p;
            const liked = !p.likedByMe;
            return {
              ...p,
              likedByMe: liked,
              likesCount: Math.max(0, p.likesCount + (liked ? 1 : -1)),
            };
          }),
        );
      }
    },
    [posts, isFirebaseConnected, firebaseUser],
  );

  const addCommentToPost = useCallback(
    async (postId: string, text: string) => {
      const clean = text.trim().slice(0, 500);
      if (!clean) return;
      const commentId = makeSafeId('cmt');

      if (isFirebaseConnected && firebaseUser && !postId.startsWith('seed_')) {
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, `posts/${postId}/comments`, commentId), {
            authorUid: firebaseUser.uid,
            authorName: myProfile.displayName.slice(0, 60),
            text: clean,
            createdAt: serverTimestamp(),
          });
          batch.update(doc(db, 'posts', postId), {
            commentsCount: increment(1),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `posts/${postId}/comments/${commentId}`);
        }
      } else {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  commentsCount: p.commentsCount + 1,
                  comments: [
                    ...(p.comments || []),
                    {
                      id: commentId,
                      authorUid: myProfile.uid,
                      authorName: myProfile.displayName,
                      text: clean,
                      createdAtMs: Date.now(),
                    },
                  ],
                }
              : p,
          ),
        );
      }
    },
    [isFirebaseConnected, firebaseUser, myProfile],
  );

  const createStory = useCallback(
    async (input: {text: string; mediaType: 'none' | 'photo'; mediaUrl?: string}) => {
      const cleanText = input.text.trim().slice(0, 320);
      if (!cleanText && !input.mediaUrl) return;
      const storyId = makeSafeId('story');

      if (isFirebaseConnected && firebaseUser) {
        const safeMedia =
          input.mediaUrl && input.mediaUrl.length <= 440000 ? input.mediaUrl : undefined;
        try {
          await setDoc(doc(db, 'stories', storyId), {
            authorUid: firebaseUser.uid,
            authorName: myProfile.displayName.slice(0, 60),
            text: cleanText,
            mediaType: safeMedia ? 'photo' : 'none',
            ...(safeMedia ? {mediaUrl: safeMedia} : {}),
            isActive: true,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `stories/${storyId}`);
        }
      } else {
        setStories((prev) => [
          {
            id: storyId,
            authorUid: myProfile.uid,
            authorName: myProfile.displayName,
            text: cleanText,
            mediaType: input.mediaUrl ? 'photo' : 'none',
            mediaUrl: input.mediaUrl,
            isActive: true,
            createdAtMs: Date.now(),
          },
          ...prev,
        ]);
      }
      showToast('Story শেয়ার করা হয়েছে!', 'success');
    },
    [isFirebaseConnected, firebaseUser, myProfile, showToast],
  );

  const toggleFollow = useCallback(
    async (targetUid: string) => {
      if (!targetUid || targetUid === myProfile.uid) return;
      const already = followingUids.includes(targetUid);
      const edgeId = `${myProfile.uid}_${targetUid}`.replace(/[^a-zA-Z0-9_-]/g, '_');

      if (isFirebaseConnected && firebaseUser && !targetUid.startsWith('seed_')) {
        const ref = doc(db, 'follows', edgeId);
        try {
          if (already) {
            await deleteDoc(ref);
          } else {
            await setDoc(ref, {
              followerUid: firebaseUser.uid,
              targetUid,
              createdAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `follows/${edgeId}`);
        }
      } else {
        setFollowingUids((prev) =>
          already ? prev.filter((id) => id !== targetUid) : [...prev, targetUid],
        );
      }
    },
    [myProfile.uid, followingUids, isFirebaseConnected, firebaseUser],
  );

  const relationships = useMemo(() => {
    if (!isFirebaseConnected) return demoRelationships;
    const map = new Map<string, UserRelationship>();
    activeRelationshipsRemote.forEach((r) => map.set(r.relId, r));
    myRelationshipsRemote.forEach((r) => map.set(r.relId, r));
    return Array.from(map.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  }, [isFirebaseConnected, demoRelationships, activeRelationshipsRemote, myRelationshipsRemote]);

  const incomingRelationshipRequests = useMemo(
    () =>
      relationships.filter(
        (r) => r.status === 'pending' && r.targetUid === myProfile.uid,
      ),
    [relationships, myProfile.uid],
  );

  const outgoingRelationshipRequests = useMemo(
    () =>
      relationships.filter(
        (r) => r.status === 'pending' && r.requesterUid === myProfile.uid,
      ),
    [relationships, myProfile.uid],
  );

  const sendRelationshipRequest = useCallback(
    async (input: {
      targetUid?: string;
      targetFimoId?: string;
      type: RelationshipType;
      note?: string;
    }): Promise<boolean> => {
      const cleanUid = input.targetUid?.trim();
      const cleanFimoId = input.targetFimoId?.trim();
      let target: PublicProfile | undefined = publicProfiles.find(
        (p) =>
          (cleanUid && p.uid === cleanUid) ||
          (cleanFimoId && p.fimoId.toLowerCase() === cleanFimoId.toLowerCase()),
      );

      if (!target && isFirebaseConnected && cleanFimoId) {
        try {
          const snap = await getDocs(
            query(
              collection(db, 'publicProfiles'),
              where('isSearchable', '==', true),
              where('fimoId', '==', cleanFimoId),
              limit(1),
            ),
          );
          if (!snap.empty) {
            target = snap.docs[0].data() as PublicProfile;
          }
        } catch {
          // Ignore and check below
        }
      }

      if (!target) {
        showToast('সঠিক Fimo ID বা ইউজার খুঁজে পাওয়া যায়নি।', 'error');
        return false;
      }

      if (target.uid === myProfile.uid) {
        showToast('নিজের আইডিতে Relationship পাঠানো যাবে না।', 'error');
        return false;
      }

      const relId = makePairRelId(myProfile.uid, target.uid);
      const existingPair = relationships.find(
        (r) =>
          r.relId === relId ||
          (r.participantUids.includes(myProfile.uid) && r.participantUids.includes(target!.uid)),
      );

      if (existingPair) {
        showToast(
          existingPair.status === 'active'
            ? `${target.displayName}-এর সাথে আপনার ইতিমধ্যেই ${existingPair.type.toUpperCase()} সম্পর্ক আছে।`
            : `${target.displayName}-এর সাথে একটি রিকোয়েস্ট ইতিমধ্যেই অপেক্ষমাণ আছে।`,
          'info',
        );
        return false;
      }

      if (input.type === 'cp') {
        const myCp = relationships.find(
          (r) =>
            r.status === 'active' &&
            r.type === 'cp' &&
            r.participantUids.includes(myProfile.uid),
        );
        if (myCp) {
          showToast('আপনার ইতিমধ্যেই একটি Active CP আছে! নতুন CP করতে আগেরটি Remove করুন।', 'error');
          return false;
        }
        const targetCp = relationships.find(
          (r) =>
            r.status === 'active' &&
            r.type === 'cp' &&
            r.participantUids.includes(target!.uid),
        );
        if (targetCp) {
          showToast(`${target.displayName}-এর ইতিমধ্যেই একটি Active CP আছে।`, 'error');
          return false;
        }
      }

      const cleanNote = (input.note?.trim() || '').slice(0, 80);

      if (isFirebaseConnected && firebaseUser && !target.uid.startsWith('seed_')) {
        try {
          await setDoc(doc(db, 'relationships', relId), {
            relId,
            type: input.type,
            status: 'pending',
            requesterUid: firebaseUser.uid,
            requesterFimoId: myProfile.fimoId.slice(0, 32),
            requesterName: myProfile.displayName.slice(0, 60),
            targetUid: target.uid,
            targetFimoId: target.fimoId.slice(0, 32),
            targetName: target.displayName.slice(0, 60),
            participantUids: [firebaseUser.uid, target.uid],
            ...(cleanNote ? {note: cleanNote} : {}),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `relationships/${relId}`);
          showToast('Relationship রিকোয়েস্ট পাঠানো যায়নি। আবার চেষ্টা করুন।', 'error');
          return false;
        }
      } else {
        const now = Date.now();
        setDemoRelationships((prev) => [
          {
            relId,
            type: input.type,
            status: 'pending',
            requesterUid: myProfile.uid,
            requesterFimoId: myProfile.fimoId,
            requesterName: myProfile.displayName,
            targetUid: target!.uid,
            targetFimoId: target!.fimoId,
            targetName: target!.displayName,
            participantUids: [myProfile.uid, target!.uid],
            note: cleanNote || undefined,
            createdAtMs: now,
            updatedAtMs: now,
          },
          ...prev,
        ]);
      }

      const label =
        input.type === 'cp' ? 'CP' : input.type === 'brother' ? 'Brother' : 'Sister';
      showToast(`${target.displayName}-কে ${label} রিকোয়েস্ট পাঠানো হয়েছে!`, 'success');
      return true;
    },
    [
      publicProfiles,
      isFirebaseConnected,
      firebaseUser,
      myProfile.uid,
      myProfile.fimoId,
      myProfile.displayName,
      relationships,
      showToast,
    ],
  );

  const acceptRelationshipRequest = useCallback(
    async (relId: string): Promise<boolean> => {
      const rel = relationships.find((r) => r.relId === relId);
      if (!rel || rel.status !== 'pending' || rel.targetUid !== myProfile.uid) return false;

      if (rel.type === 'cp') {
        const myCp = relationships.find(
          (r) =>
            r.status === 'active' &&
            r.type === 'cp' &&
            r.participantUids.includes(myProfile.uid),
        );
        if (myCp) {
          showToast('আপনার ইতিমধ্যেই একটি Active CP আছে! নতুন CP গ্রহণ করতে আগেরটি Remove করুন।', 'error');
          return false;
        }
      }

      if (isFirebaseConnected && firebaseUser) {
        try {
          await updateDoc(doc(db, 'relationships', relId), {
            status: 'active',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `relationships/${relId}`);
          showToast('Relationship গ্রহণ করা যায়নি। আবার চেষ্টা করুন।', 'error');
          return false;
        }
      } else {
        setDemoRelationships((prev) =>
          prev.map((r) =>
            r.relId === relId ? {...r, status: 'active', updatedAtMs: Date.now()} : r,
          ),
        );
      }

      const label = rel.type === 'cp' ? 'CP' : rel.type === 'brother' ? 'Brother' : 'Sister';
      showToast(`${rel.requesterName || 'User'}-এর সাথে ${label} বন্ড যুক্ত হয়েছে!`, 'success');
      return true;
    },
    [relationships, myProfile.uid, isFirebaseConnected, firebaseUser, showToast],
  );

  const removeRelationship = useCallback(
    async (relId: string): Promise<boolean> => {
      const rel = relationships.find((r) => r.relId === relId);
      if (!rel) return false;

      if (isFirebaseConnected && firebaseUser) {
        try {
          await deleteDoc(doc(db, 'relationships', relId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `relationships/${relId}`);
          showToast('Relationship পরিবর্তন করা যায়নি।', 'error');
          return false;
        }
      } else {
        setDemoRelationships((prev) => prev.filter((r) => r.relId !== relId));
      }

      showToast(
        rel.status === 'pending' ? 'রিকোয়েস্ট বাতিল করা হয়েছে।' : 'Relationship সরানো হয়েছে।',
        'info',
      );
      return true;
    },
    [relationships, isFirebaseConnected, firebaseUser, showToast],
  );

  const joinPartyRoom = useCallback(
    async (room: PartyRoom) => {
      if (activeRoom?.roomId === room.roomId) {
        setMinimizedRoomId(null);
        setCurrentPage('partyRoom');
        return;
      }

      setActiveRoom(room);
      setMinimizedRoomId(null);
      setCurrentPage('partyRoom');

      const initialSeats: PartySeat[] = Array.from({length: room.seatCount}, (_, i) => ({
        seatIndex: i,
        occupantUid: i === 0 ? room.ownerUid : undefined,
        occupantName: i === 0 ? room.ownerName : undefined,
        isLocked: false,
        isMuted: false,
      }));
      setActiveRoomSeats(initialSeats);

      const isOwner = room.ownerUid === myProfile.uid;
      setActiveRoomMembers([
        {
          uid: myProfile.uid,
          fimoId: myProfile.fimoId,
          displayName: myProfile.displayName,
          avatarUrl: myProfile.avatarUrl,
          role: isOwner ? 'Owner' : 'Member',
          isMuted: false,
        },
      ]);
      setActiveRoomMessages([
        {
          id: makeSafeId('sys'),
          senderUid: myProfile.uid,
          senderName: 'Fimo',
          text: `${myProfile.displayName} joined ${room.name}`,
          msgType: 'system',
          createdAtMs: Date.now(),
        },
      ]);

      if (isFirebaseConnected && firebaseUser && !room.roomId.startsWith('room_')) {
        try {
          const memberRef = doc(db, `partyRooms/${room.roomId}/members`, firebaseUser.uid);
          const existingMemberSnap = await getDoc(memberRef);
          await setDoc(memberRef, {
            uid: firebaseUser.uid,
            fimoId: myProfile.fimoId,
            displayName: myProfile.displayName.slice(0, 60),
            avatarUrl: (myProfile.avatarUrl || '').slice(0, 350000),
            role: room.ownerUid === firebaseUser.uid ? 'Owner' : 'Member',
            isMuted: false,
            joinedAt: existingMemberSnap.exists()
              ? existingMemberSnap.data()?.joinedAt || serverTimestamp()
              : serverTimestamp(),
          });
          if (!existingMemberSnap.exists() && room.ownerUid !== firebaseUser.uid) {
            await setDoc(doc(db, `partyRooms/${room.roomId}/messages`, makeSafeId('msg')), {
              senderUid: firebaseUser.uid,
              senderName: myProfile.displayName.slice(0, 60),
              text: `${myProfile.displayName} joined the room`,
              msgType: 'system',
              createdAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.WRITE,
            `partyRooms/${room.roomId}/members/${firebaseUser.uid}`,
          );
        }
      }
    },
    [activeRoom?.roomId, myProfile, isFirebaseConnected, firebaseUser],
  );

  const createPartyRoom = useCallback(
    async (input: {
      name: string;
      category: PartyCategory;
      seatCount: number;
      coverUrl?: string;
      password?: string;
      description?: string;
    }) => {
      const roomId = makeSafeId('party');
      const newRoom: PartyRoom = {
        roomId,
        ownerUid: myProfile.uid,
        ownerFimoId: myProfile.fimoId,
        ownerName: myProfile.displayName,
        name: input.name.trim().slice(0, 40) || `${myProfile.displayName}'s Room`,
        category: input.category,
        coverUrl: input.coverUrl,
        description: (input.description || '').slice(0, 320),
        notice: 'Welcome! Be friendly and enjoy live voice party.',
        seatCount: input.seatCount,
        hasPassword: Boolean(input.password),
        passwordLocal: input.password,
        isLocked: false,
        isMutedAll: false,
        countryCode: myProfile.countryCode,
        memberCount: 1,
        isActive: true,
        createdAtMs: Date.now(),
      };

      if (isFirebaseConnected && firebaseUser) {
        try {
          await setDoc(doc(db, 'partyRooms', roomId), {
            roomId,
            ownerUid: firebaseUser.uid,
            ownerFimoId: myProfile.fimoId,
            ownerName: myProfile.displayName.slice(0, 60),
            name: newRoom.name,
            category: newRoom.category,
            coverUrl: (newRoom.coverUrl || '').slice(0, 350000),
            description: newRoom.description || '',
            notice: newRoom.notice || '',
            seatCount: newRoom.seatCount,
            hasPassword: newRoom.hasPassword,
            isLocked: false,
            isMutedAll: false,
            countryCode: myProfile.countryCode,
            memberCount: 1,
            isActive: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, `partyRooms/${roomId}/seats`, 'seat_0'), {
            seatIndex: 0,
            occupantUid: firebaseUser.uid,
            occupantName: myProfile.displayName.slice(0, 60),
            occupantAvatar: (myProfile.avatarUrl || '').slice(0, 350000),
            occupantFrame: (myProfile.avatarFrame || '').slice(0, 48),
            isLocked: false,
            isMuted: false,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `partyRooms/${roomId}`);
        }
      } else {
        setPartyRooms((prev) => [newRoom, ...prev]);
      }

      await joinPartyRoom(newRoom);
      return newRoom;
    },
    [myProfile, isFirebaseConnected, firebaseUser, joinPartyRoom],
  );

  const leavePartyRoom = useCallback(async () => {
    const room = activeRoom;
    const mySeats = activeRoomSeats.filter((s) => s.occupantUid === myProfile.uid);
    setActiveRoom(null);
    setMinimizedRoomId(null);
    setCurrentPage('home');
    if (room && isFirebaseConnected && firebaseUser && !room.roomId.startsWith('room_')) {
      try {
        if (mySeats.length > 0) {
          await Promise.all(
            mySeats.map((s) =>
              setDoc(doc(db, `partyRooms/${room.roomId}/seats`, `seat_${s.seatIndex}`), {
                seatIndex: s.seatIndex,
                isLocked: s.isLocked,
                isMuted: false,
                updatedAt: serverTimestamp(),
              }),
            ),
          );
        }
        await deleteDoc(doc(db, `partyRooms/${room.roomId}/members`, firebaseUser.uid));
      } catch {
        // Ignore cleanup failure on leave
      }
    }
  }, [activeRoom, activeRoomSeats, myProfile.uid, isFirebaseConnected, firebaseUser]);

  const minimizePartyRoom = useCallback(() => {
    if (activeRoom) {
      setMinimizedRoomId(activeRoom.roomId);
      setCurrentPage('home');
    }
  }, [activeRoom]);

  const takePartySeat = useCallback(
    async (seatIndex: number) => {
      if (!activeRoom) return;
      const targetSeat = activeRoomSeats.find((s) => s.seatIndex === seatIndex);
      if (targetSeat?.isLocked) {
        showToast('এই সিটটি লক করা আছে।', 'error');
        return;
      }
      if (targetSeat?.occupantUid && targetSeat.occupantUid !== myProfile.uid) {
        showToast('এই সিটে ইতিমধ্যে একজন আছেন।', 'info');
        return;
      }

      const previousSeats = activeRoomSeats.filter(
        (s) => s.occupantUid === myProfile.uid && s.seatIndex !== seatIndex,
      );

      setActiveRoomSeats((prev) =>
        prev.map((s) => {
          if (s.occupantUid === myProfile.uid && s.seatIndex !== seatIndex) {
            return {
              ...s,
              occupantUid: undefined,
              occupantName: undefined,
              occupantAvatar: undefined,
              occupantFrame: undefined,
              isMuted: false,
            };
          }
          if (s.seatIndex === seatIndex) {
            return {
              ...s,
              occupantUid: myProfile.uid,
              occupantName: myProfile.displayName,
              occupantAvatar: myProfile.avatarUrl,
              occupantFrame: myProfile.avatarFrame || '',
              isMuted: false,
            };
          }
          return s;
        }),
      );

      if (isFirebaseConnected && firebaseUser && !activeRoom.roomId.startsWith('room_')) {
        try {
          await Promise.all([
            ...previousSeats.map((prevSeat) =>
              setDoc(
                doc(db, `partyRooms/${activeRoom.roomId}/seats`, `seat_${prevSeat.seatIndex}`),
                {
                  seatIndex: prevSeat.seatIndex,
                  isLocked: Boolean(prevSeat.isLocked),
                  isMuted: false,
                  updatedAt: serverTimestamp(),
                },
              ),
            ),
            setDoc(doc(db, `partyRooms/${activeRoom.roomId}/seats`, `seat_${seatIndex}`), {
              seatIndex,
              occupantUid: firebaseUser.uid,
              occupantName: myProfile.displayName.slice(0, 60),
              occupantAvatar: (myProfile.avatarUrl || '').slice(0, 350000),
              occupantFrame: (myProfile.avatarFrame || '').slice(0, 48),
              isLocked: false,
              isMuted: false,
              updatedAt: serverTimestamp(),
            }),
          ]);
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.WRITE,
            `partyRooms/${activeRoom.roomId}/seats/seat_${seatIndex}`,
          );
        }
      }
    },
    [activeRoom, activeRoomSeats, myProfile, isFirebaseConnected, firebaseUser, showToast],
  );

  const leaveMyPartySeat = useCallback(async () => {
    if (!activeRoom) return;
    const mySeats = activeRoomSeats.filter((s) => s.occupantUid === myProfile.uid);
    if (mySeats.length === 0) return;

    setActiveRoomSeats((prev) =>
      prev.map((s) =>
        s.occupantUid === myProfile.uid
          ? {
              ...s,
              occupantUid: undefined,
              occupantName: undefined,
              occupantAvatar: undefined,
              occupantFrame: undefined,
              isMuted: false,
            }
          : s,
      ),
    );

    if (isFirebaseConnected && firebaseUser && !activeRoom.roomId.startsWith('room_')) {
      try {
        await Promise.all(
          mySeats.map((mySeat) =>
            setDoc(doc(db, `partyRooms/${activeRoom.roomId}/seats`, `seat_${mySeat.seatIndex}`), {
              seatIndex: mySeat.seatIndex,
              isLocked: mySeat.isLocked,
              isMuted: false,
              updatedAt: serverTimestamp(),
            }),
          ),
        );
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `partyRooms/${activeRoom.roomId}/seats/seat_${mySeats[0].seatIndex}`,
        );
      }
    }
  }, [activeRoom, activeRoomSeats, myProfile.uid, isFirebaseConnected, firebaseUser]);

  const vacatePartySeat = useCallback(
    async (seatIndex: number) => {
      if (!activeRoom) return;
      const target = activeRoomSeats.find((s) => s.seatIndex === seatIndex);
      if (!target || !target.occupantUid) return;
      const canVacate =
        activeRoom.ownerUid === myProfile.uid || target.occupantUid === myProfile.uid;
      if (!canVacate) return;

      setActiveRoomSeats((prev) =>
        prev.map((s) =>
          s.seatIndex === seatIndex
            ? {
                ...s,
                occupantUid: undefined,
                occupantName: undefined,
                occupantAvatar: undefined,
                occupantFrame: undefined,
                isMuted: false,
              }
            : s,
        ),
      );

      if (isFirebaseConnected && firebaseUser && !activeRoom.roomId.startsWith('room_')) {
        try {
          await setDoc(doc(db, `partyRooms/${activeRoom.roomId}/seats`, `seat_${seatIndex}`), {
            seatIndex,
            isLocked: target.isLocked,
            isMuted: false,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.UPDATE,
            `partyRooms/${activeRoom.roomId}/seats/seat_${seatIndex}`,
          );
        }
      }
    },
    [activeRoom, activeRoomSeats, myProfile.uid, isFirebaseConnected, firebaseUser],
  );

  const toggleSeatLock = useCallback(
    async (seatIndex: number) => {
      if (!activeRoom || activeRoom.ownerUid !== myProfile.uid) return;
      const target = activeRoomSeats.find((s) => s.seatIndex === seatIndex);
      if (!target) return;
      const nextLock = !target.isLocked;

      setActiveRoomSeats((prev) =>
        prev.map((s) =>
          s.seatIndex === seatIndex
            ? {...s, isLocked: nextLock, occupantUid: nextLock ? undefined : s.occupantUid}
            : s,
        ),
      );

      if (isFirebaseConnected && firebaseUser && !activeRoom.roomId.startsWith('room_')) {
        try {
          await setDoc(doc(db, `partyRooms/${activeRoom.roomId}/seats`, `seat_${seatIndex}`), {
            seatIndex,
            isLocked: nextLock,
            isMuted: false,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.WRITE,
            `partyRooms/${activeRoom.roomId}/seats/seat_${seatIndex}`,
          );
        }
      }
    },
    [activeRoom, activeRoomSeats, myProfile.uid, isFirebaseConnected, firebaseUser],
  );

  const toggleMyMicMute = useCallback(async () => {
    if (!activeRoom) return;
    const mySeat = activeRoomSeats.find((s) => s.occupantUid === myProfile.uid);
    if (!mySeat) {
      showToast('মাইক ব্যবহার করতে আগে একটি খালি সিটে বসুন।', 'info');
      return;
    }
    const nextMuted = !mySeat.isMuted;
    setActiveRoomSeats((prev) =>
      prev.map((s) => (s.seatIndex === mySeat.seatIndex ? {...s, isMuted: nextMuted} : s)),
    );

    if (isFirebaseConnected && firebaseUser && !activeRoom.roomId.startsWith('room_')) {
      try {
        await updateDoc(
          doc(db, `partyRooms/${activeRoom.roomId}/seats`, `seat_${mySeat.seatIndex}`),
          {
            isMuted: nextMuted,
            updatedAt: serverTimestamp(),
          },
        );
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `partyRooms/${activeRoom.roomId}/seats/seat_${mySeat.seatIndex}`,
        );
      }
    }
  }, [activeRoom, activeRoomSeats, myProfile.uid, isFirebaseConnected, firebaseUser, showToast]);

  const sendPartyMessage = useCallback(
    async (text: string, msgType: PartyMessage['msgType'] = 'text') => {
      if (!activeRoom) return;
      const clean = text.trim().slice(0, 300);
      if (!clean) return;
      const msgId = makeSafeId('pmsg');

      const msg: PartyMessage = {
        id: msgId,
        senderUid: myProfile.uid,
        senderName: myProfile.displayName,
        text: clean,
        msgType,
        createdAtMs: Date.now(),
      };

      if (isFirebaseConnected && firebaseUser && !activeRoom.roomId.startsWith('room_')) {
        try {
          await setDoc(doc(db, `partyRooms/${activeRoom.roomId}/messages`, msgId), {
            senderUid: firebaseUser.uid,
            senderName: myProfile.displayName.slice(0, 60),
            text: clean,
            msgType,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.CREATE,
            `partyRooms/${activeRoom.roomId}/messages/${msgId}`,
          );
        }
      } else {
        setActiveRoomMessages((prev) => [...prev.slice(-49), msg]);
      }
    },
    [activeRoom, myProfile, isFirebaseConnected, firebaseUser],
  );

  const sendPartyGift = useCallback(
    async (
      giftName: string,
      receiver?: {uid: string; fimoId?: string; displayName?: string},
    ): Promise<boolean> => {
      const gift = PARTY_GIFTS.find((g) => g.name === giftName);
      if (!gift || !activeRoom) return false;

      const targetUid = receiver?.uid || activeRoom.ownerUid;
      const targetName =
        receiver?.displayName ||
        (targetUid === activeRoom.ownerUid ? activeRoom.ownerName : 'Member');
      const targetFimoId =
        receiver?.fimoId ||
        (targetUid === activeRoom.ownerUid ? activeRoom.ownerFimoId : undefined) ||
        publicProfiles.find((p) => p.uid === targetUid)?.fimoId ||
        targetUid.slice(0, 12);

      if (!targetUid || targetUid === myProfile.uid) {
        showToast('কাকে Gift পাঠাবেন সেই Receiver সিলেক্ট করুন।', 'error');
        return false;
      }

      if (userPrivate.diamonds < gift.diamonds) {
        showToast('আপনার Wallet-এ পর্যাপ্ত Diamond নেই। অনুগ্রহ করে Recharge করুন।', 'error');
        return false;
      }

      const prevDiamonds = userPrivate.diamonds;
      const nextDiamonds = prevDiamonds - gift.diamonds;
      setUserPrivate((prev) => ({...prev, diamonds: nextDiamonds}));

      if (isFirebaseConnected && firebaseUser) {
        const senderTxId = makeSafeId('tx');
        const receiverTxId = makeSafeId('txr');
        const isSeedReceiver = targetUid.startsWith('seed_');
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'users', firebaseUser.uid), {
            diamonds: increment(-gift.diamonds),
            lastGiftReceiverUid: targetUid,
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'walletTransactions', senderTxId), {
            uid: firebaseUser.uid,
            fimoId: userPrivate.fimoId,
            type: 'gift',
            amountDiamonds: gift.diamonds,
            amountCoins: 0,
            amountBdt: 0,
            status: 'completed',
            note: `Sent ${gift.emoji} ${gift.name} to ${targetName} in ${activeRoom.name}`.slice(0, 200),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          if (!isSeedReceiver) {
            batch.update(doc(db, 'users', targetUid), {
              tCoins: increment(gift.coins),
              updatedAt: serverTimestamp(),
            });
            batch.set(doc(db, 'walletTransactions', receiverTxId), {
              uid: targetUid,
              fimoId: targetFimoId,
              type: 'gift_receive',
              amountDiamonds: 0,
              amountCoins: gift.coins,
              amountBdt: 0,
              status: 'completed',
              note: `Received ${gift.emoji} ${gift.name} from ${myProfile.displayName} in ${activeRoom.name}`.slice(0, 200),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        } catch (err) {
          setUserPrivate((prev) => ({...prev, diamonds: prevDiamonds}));
          handleFirestoreError(err, OperationType.WRITE, 'walletTransactions');
          return false;
        }
      } else {
        setWalletTransactions((prev) => [
          {
            id: makeSafeId('tx'),
            uid: myProfile.uid,
            fimoId: myProfile.fimoId,
            type: 'gift',
            amountDiamonds: gift.diamonds,
            amountCoins: 0,
            amountBdt: 0,
            status: 'completed',
            note: `Sent ${gift.emoji} ${gift.name} to ${targetName} in ${activeRoom.name}`,
            createdAtMs: Date.now(),
          },
          ...prev,
        ]);
      }

      await sendPartyMessage(
        `${gift.emoji} Sent ${gift.name} (${gift.diamonds.toLocaleString()} 💎) to ${targetName} → +${gift.coins.toLocaleString()} T Coins`,
        'gift',
      );
      showToast(
        `${gift.emoji} ${gift.name} পাঠানো হয়েছে! ${targetName} পেলেন +${gift.coins.toLocaleString()} T Coins`,
        'success',
      );
      return true;
    },
    [
      activeRoom,
      publicProfiles,
      myProfile.uid,
      myProfile.fimoId,
      myProfile.displayName,
      userPrivate.diamonds,
      userPrivate.fimoId,
      isFirebaseConnected,
      firebaseUser,
      sendPartyMessage,
      showToast,
    ],
  );

  const updateActiveRoomSettings = useCallback(
    async (patch: Partial<PartyRoom>) => {
      if (!activeRoom || activeRoom.ownerUid !== myProfile.uid) return;
      const next = {...activeRoom, ...patch};
      setActiveRoom(next);
      setPartyRooms((prev) => prev.map((r) => (r.roomId === next.roomId ? next : r)));

      if (isFirebaseConnected && firebaseUser && !activeRoom.roomId.startsWith('room_')) {
        try {
          await updateDoc(doc(db, 'partyRooms', activeRoom.roomId), {
            name: next.name.slice(0, 40),
            category: next.category,
            coverUrl: (next.coverUrl || '').slice(0, 350000),
            description: (next.description || '').slice(0, 320),
            notice: (next.notice || '').slice(0, 200),
            isLocked: next.isLocked,
            isMutedAll: next.isMutedAll,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `partyRooms/${activeRoom.roomId}`);
        }
      }
      showToast('Room সেটিংস আপডেট হয়েছে।', 'success');
    },
    [activeRoom, myProfile.uid, isFirebaseConnected, firebaseUser, showToast],
  );

  const closeActivePartyRoom = useCallback(async () => {
    if (!activeRoom || activeRoom.ownerUid !== myProfile.uid) return;
    const roomId = activeRoom.roomId;
    setActiveRoom(null);
    setMinimizedRoomId(null);
    setCurrentPage('home');
    setPartyRooms((prev) => prev.filter((r) => r.roomId !== roomId));

    if (isFirebaseConnected && firebaseUser && !roomId.startsWith('room_')) {
      try {
        await updateDoc(doc(db, 'partyRooms', roomId), {
          isActive: false,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `partyRooms/${roomId}`);
      }
    }
    showToast('Party Room বন্ধ করা হয়েছে।', 'info');
  }, [activeRoom, myProfile.uid, isFirebaseConnected, firebaseUser, showToast]);

  const openChatThread = useCallback((chatId: string) => {
    setActiveChatId(chatId);
    setChatThreads((prev) =>
      prev.map((c) => (c.chatId === chatId ? {...c, unreadCount: 0} : c)),
    );
  }, []);

  const closeChatThread = useCallback(() => {
    setActiveChatId(null);
  }, []);

  const startDirectChat = useCallback(
    async (target: PublicProfile) => {
      const existing = chatThreads.find(
        (c) => !c.isGroup && (c.participantUids.includes(target.uid) || c.name === target.displayName),
      );
      if (existing) {
        if (activeRoom) setMinimizedRoomId(activeRoom.roomId);
        setCurrentPage('chat');
        openChatThread(existing.chatId);
        return;
      }

      const pair = [myProfile.uid, target.uid].sort();
      const chatId =
        isFirebaseConnected && firebaseUser && !target.uid.startsWith('seed_')
          ? `dm_${pair[0]}_${pair[1]}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120)
          : makeSafeId('dm');

      const newThread: ChatThread = {
        chatId,
        isGroup: false,
        name: target.displayName,
        participantUids: [myProfile.uid, target.uid],
        ownerUid: myProfile.uid,
        lastMessage: 'Say hi on Fimo 👋',
        unreadCount: 0,
        online: target.status !== 'Offline',
        countryCode: target.countryCode,
        updatedAtMs: Date.now(),
      };

      if (isFirebaseConnected && firebaseUser && !target.uid.startsWith('seed_')) {
        try {
          await setDoc(doc(db, 'chats', chatId), {
            chatId,
            isGroup: false,
            name: target.displayName.slice(0, 60),
            participantUids: [firebaseUser.uid, target.uid].slice(0, 50),
            ownerUid: firebaseUser.uid,
            lastMessage: 'Say hi on Fimo 👋',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `chats/${chatId}`);
        }
      } else {
        setChatThreads((prev) => [newThread, ...prev]);
      }

      if (activeRoom) setMinimizedRoomId(activeRoom.roomId);
      setCurrentPage('chat');
      openChatThread(chatId);
    },
    [chatThreads, myProfile.uid, isFirebaseConnected, firebaseUser, openChatThread, activeRoom],
  );

  const createGroupChat = useCallback(
    async (input: {name: string; description?: string; memberUids: string[]}) => {
      const chatId = makeSafeId('grp');
      const participants = Array.from(new Set([myProfile.uid, ...input.memberUids])).slice(0, 50);
      const thread: ChatThread = {
        chatId,
        isGroup: true,
        name: input.name.trim().slice(0, 60),
        description: (input.description || '').slice(0, 160),
        participantUids: participants,
        ownerUid: myProfile.uid,
        lastMessage: 'Group created',
        unreadCount: 0,
        online: true,
        updatedAtMs: Date.now(),
      };

      if (isFirebaseConnected && firebaseUser) {
        try {
          await setDoc(doc(db, 'chats', chatId), {
            chatId,
            isGroup: true,
            name: thread.name,
            description: thread.description || '',
            participantUids: participants,
            ownerUid: firebaseUser.uid,
            lastMessage: 'Group created',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `chats/${chatId}`);
        }
      } else {
        setChatThreads((prev) => [thread, ...prev]);
      }

      openChatThread(chatId);
      showToast('Group সফলভাবে তৈরি হয়েছে!', 'success');
    },
    [myProfile.uid, isFirebaseConnected, firebaseUser, openChatThread, showToast],
  );

  const sendChatMessage = useCallback(
    async (text: string, mediaUrl?: string) => {
      if (!activeChatId) return;
      const thread = chatThreads.find((c) => c.chatId === activeChatId);
      if (!thread) return;
      const clean = text.trim().slice(0, 2000);
      if (!clean && !mediaUrl) return;
      const msgId = makeSafeId('msg');

      const msg: ChatMessage = {
        id: msgId,
        senderUid: myProfile.uid,
        senderName: myProfile.displayName,
        text: clean || '📷 Photo',
        mediaUrl,
        createdAtMs: Date.now(),
      };

      if (isFirebaseConnected && firebaseUser && !activeChatId.startsWith('seed_')) {
        const safeMedia = mediaUrl && mediaUrl.length <= 440000 ? mediaUrl : undefined;
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, `chats/${activeChatId}/messages`, msgId), {
            senderUid: firebaseUser.uid,
            senderName: myProfile.displayName.slice(0, 60),
            participantUids: thread.participantUids.slice(0, 50),
            text: msg.text,
            ...(safeMedia ? {mediaUrl: safeMedia} : {}),
            createdAt: serverTimestamp(),
          });
          batch.update(doc(db, 'chats', activeChatId), {
            lastMessage: msg.text.slice(0, 200),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.CREATE,
            `chats/${activeChatId}/messages/${msgId}`,
          );
        }
      } else {
        setChatMessagesMap((prev) => ({
          ...prev,
          [activeChatId]: [...(prev[activeChatId] || []), msg],
        }));
        setChatThreads((prev) =>
          prev.map((c) =>
            c.chatId === activeChatId
              ? {...c, lastMessage: msg.text, updatedAtMs: Date.now()}
              : c,
          ),
        );
      }
    },
    [activeChatId, chatThreads, myProfile, isFirebaseConnected, firebaseUser],
  );

  const activeChatMessages = useMemo(() => {
    if (!activeChatId) return [];
    if (isFirebaseConnected && !activeChatId.startsWith('seed_')) {
      return remoteChatMessages;
    }
    return chatMessagesMap[activeChatId] || [];
  }, [activeChatId, isFirebaseConnected, remoteChatMessages, chatMessagesMap]);

  const totalUnreadChats = useMemo(
    () => chatThreads.reduce((acc, c) => acc + (c.unreadCount || 0), 0),
    [chatThreads],
  );

  const submitRechargeRequest = useCallback(
    async (input: {
      diamonds: number;
      provider: string;
      rechargeType: string;
      senderNumber: string;
      trxId: string;
    }) => {
      const ratePerDiamond = (appConfig.diamondPricePer10k || 150) / 10000;
      const amountBdt = Number((input.diamonds * ratePerDiamond).toFixed(2));
      const txId = makeSafeId('rch');
      const note = `${input.provider} (${input.rechargeType}) · Sender: ${input.senderNumber}`.slice(
        0,
        200,
      );

      if (isFirebaseConnected && firebaseUser) {
        try {
          await setDoc(doc(db, 'walletTransactions', txId), {
            uid: firebaseUser.uid,
            fimoId: userPrivate.fimoId,
            type: 'recharge',
            amountDiamonds: Math.floor(input.diamonds),
            amountCoins: 0,
            amountBdt,
            provider: input.provider.slice(0, 32),
            accountNumber: input.senderNumber.slice(0, 32),
            trxId: input.trxId.slice(0, 64),
            status: 'pending',
            note,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `walletTransactions/${txId}`);
        }
      } else {
        setWalletTransactions((prev) => [
          {
            id: txId,
            uid: myProfile.uid,
            fimoId: myProfile.fimoId,
            type: 'recharge',
            amountDiamonds: Math.floor(input.diamonds),
            amountCoins: 0,
            amountBdt,
            provider: input.provider,
            accountNumber: input.senderNumber,
            trxId: input.trxId,
            status: 'pending',
            note,
            createdAtMs: Date.now(),
          },
          ...prev,
        ]);
      }
      showToast('Recharge অনুরোধ জমা হয়েছে (Pending Verification)।', 'success');
    },
    [
      appConfig.diamondPricePer10k,
      isFirebaseConnected,
      firebaseUser,
      userPrivate.fimoId,
      myProfile,
      showToast,
    ],
  );

  const submitWithdrawRequest = useCallback(
    async (input: {coins: number; provider: string; accountNumber: string}) => {
      const minCoins = appConfig.minWithdrawCoins || 50000;
      if (input.coins < minCoins || input.coins > userPrivate.tCoins) {
        showToast(
          `Withdraw করতে কমপক্ষে ${minCoins.toLocaleString()} T Coin ও পর্যাপ্ত ব্যালেন্স প্রয়োজন।`,
          'error',
        );
        return;
      }
      const ratePerCoin = (appConfig.coinPayoutPer10k || 100) / 10000;
      const amountBdt = Number((input.coins * ratePerCoin).toFixed(2));
      const nextCoins = userPrivate.tCoins - input.coins;
      const txId = makeSafeId('wdr');
      setUserPrivate((prev) => ({...prev, tCoins: nextCoins}));

      if (isFirebaseConnected && firebaseUser) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'users', firebaseUser.uid), {
            tCoins: nextCoins,
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'walletTransactions', txId), {
            uid: firebaseUser.uid,
            fimoId: userPrivate.fimoId,
            type: 'withdraw',
            amountDiamonds: 0,
            amountCoins: input.coins,
            amountBdt,
            provider: input.provider.slice(0, 32),
            accountNumber: input.accountNumber.slice(0, 32),
            status: 'pending',
            note: `Withdraw via ${input.provider}`.slice(0, 200),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'walletTransactions');
        }
      } else {
        setWalletTransactions((prev) => [
          {
            id: txId,
            uid: myProfile.uid,
            fimoId: myProfile.fimoId,
            type: 'withdraw',
            amountDiamonds: 0,
            amountCoins: input.coins,
            amountBdt,
            provider: input.provider,
            accountNumber: input.accountNumber,
            status: 'pending',
            note: `Withdraw via ${input.provider}`,
            createdAtMs: Date.now(),
          },
          ...prev,
        ]);
      }
      showToast('Withdraw অনুরোধ পাঠানো হয়েছে!', 'success');
    },
    [
      appConfig.minWithdrawCoins,
      appConfig.coinPayoutPer10k,
      userPrivate.tCoins,
      userPrivate.fimoId,
      isFirebaseConnected,
      firebaseUser,
      myProfile,
      showToast,
    ],
  );

  const convertCoinsToDiamonds = useCallback(
    async (coins: number) => {
      if (coins < 10000 || coins > userPrivate.tCoins) {
        showToast('Convert করতে কমপক্ষে ১০,০০০ T Coin প্রয়োজন।', 'error');
        return;
      }
      const gainedDiamonds = Math.floor(coins * 0.666);
      const nextCoins = userPrivate.tCoins - coins;
      const nextDiamonds = userPrivate.diamonds + gainedDiamonds;
      const txId = makeSafeId('cnv');

      setUserPrivate((prev) => ({...prev, tCoins: nextCoins, diamonds: nextDiamonds}));

      if (isFirebaseConnected && firebaseUser) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'users', firebaseUser.uid), {
            tCoins: nextCoins,
            diamonds: nextDiamonds,
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'walletTransactions', txId), {
            uid: firebaseUser.uid,
            fimoId: userPrivate.fimoId,
            type: 'convert',
            amountDiamonds: gainedDiamonds,
            amountCoins: coins,
            amountBdt: 0,
            status: 'completed',
            note: `Converted ${coins.toLocaleString()} T Coins to ${gainedDiamonds.toLocaleString()} Diamonds`,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'walletTransactions');
        }
      } else {
        setWalletTransactions((prev) => [
          {
            id: txId,
            uid: myProfile.uid,
            fimoId: myProfile.fimoId,
            type: 'convert',
            amountDiamonds: gainedDiamonds,
            amountCoins: coins,
            amountBdt: 0,
            status: 'completed',
            note: `Converted ${coins.toLocaleString()} T Coins to ${gainedDiamonds.toLocaleString()} Diamonds`,
            createdAtMs: Date.now(),
          },
          ...prev,
        ]);
      }
      showToast(`${gainedDiamonds.toLocaleString()} Diamonds সফলভাবে Convert হয়েছে!`, 'success');
    },
    [
      userPrivate.tCoins,
      userPrivate.diamonds,
      userPrivate.fimoId,
      isFirebaseConnected,
      firebaseUser,
      myProfile,
      showToast,
    ],
  );

  const claimDailyCheckIn = useCallback(async (): Promise<boolean> => {
    const cooldownMs = 24 * 60 * 60 * 1000;
    const now = Date.now();
    const lastMs = userPrivate.lastDailyCheckInAtMs ?? 0;
    if (lastMs > 0 && now - lastMs < cooldownMs) {
      const remainingMs = cooldownMs - (now - lastMs);
      const hrs = Math.floor(remainingMs / (60 * 60 * 1000));
      const mins = Math.floor((remainingMs % (60 * 60 * 1000)) / (60 * 1000));
      showToast(`Daily Check-In available again in ${hrs}h ${mins}m.`, 'info');
      return false;
    }

    const txId = makeSafeId('chk');
    const prevCoins = userPrivate.tCoins;
    const prevCheckIn = userPrivate.lastDailyCheckInAtMs;

    setUserPrivate((prev) => ({
      ...prev,
      tCoins: prev.tCoins + DAILY_CHECKIN_REWARD_COINS,
      lastDailyCheckInAtMs: now,
    }));

    if (isFirebaseConnected && firebaseUser) {
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', firebaseUser.uid), {
          tCoins: increment(DAILY_CHECKIN_REWARD_COINS),
          lastDailyCheckInAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'walletTransactions', txId), {
          uid: firebaseUser.uid,
          fimoId: userPrivate.fimoId,
          type: 'checkin',
          amountDiamonds: 0,
          amountCoins: DAILY_CHECKIN_REWARD_COINS,
          amountBdt: 0,
          status: 'completed',
          note: 'Daily 24h Check-In Reward',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (err) {
        setUserPrivate((prev) => ({
          ...prev,
          tCoins: prevCoins,
          lastDailyCheckInAtMs: prevCheckIn,
        }));
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
        showToast('Could not claim daily check-in right now. Please try again.', 'error');
        return false;
      }
    } else {
      setWalletTransactions((prev) => [
        {
          id: txId,
          uid: myProfile.uid,
          fimoId: myProfile.fimoId,
          type: 'checkin',
          amountDiamonds: 0,
          amountCoins: DAILY_CHECKIN_REWARD_COINS,
          amountBdt: 0,
          status: 'completed',
          note: 'Daily 24h Check-In Reward',
          createdAtMs: now,
        },
        ...prev,
      ]);
    }

    showToast(`+${DAILY_CHECKIN_REWARD_COINS} Free T Coins claimed!`, 'success');
    return true;
  }, [
    userPrivate.lastDailyCheckInAtMs,
    userPrivate.tCoins,
    userPrivate.fimoId,
    isFirebaseConnected,
    firebaseUser,
    myProfile,
    showToast,
  ]);

  const equipSvgaFrame = useCallback(
    async (frameId: string) => {
      const nextFrameId = frameId ? frameId.trim().slice(0, 48) : '';
      const owned = Array.isArray(userPrivate.ownedFrames) ? userPrivate.ownedFrames : [];

      if (nextFrameId) {
        const frame = getSvgaFrameById(nextFrameId);
        if (!frame) return;
        if (!owned.includes(nextFrameId)) {
          showToast('এই SVGA Frame ব্যবহার করতে প্রথমে এটি কিনুন।', 'error');
          return;
        }
      }

      const prevFrame = userPrivate.avatarFrame || myProfile.avatarFrame || '';
      const mySeat = activeRoom
        ? activeRoomSeats.find((s) => s.occupantUid === myProfile.uid)
        : undefined;

      setUserPrivate((prev) => ({...prev, avatarFrame: nextFrameId}));
      setMyProfile((prev) => ({...prev, avatarFrame: nextFrameId}));
      if (mySeat) {
        setActiveRoomSeats((prev) =>
          prev.map((s) =>
            s.seatIndex === mySeat.seatIndex ? {...s, occupantFrame: nextFrameId} : s,
          ),
        );
      }

      if (isFirebaseConnected && firebaseUser) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'users', firebaseUser.uid), {
            avatarFrame: nextFrameId,
            updatedAt: serverTimestamp(),
          });
          batch.update(doc(db, 'publicProfiles', firebaseUser.uid), {
            avatarFrame: nextFrameId,
            updatedAt: serverTimestamp(),
          });
          if (mySeat && activeRoom && !activeRoom.roomId.startsWith('room_')) {
            batch.update(
              doc(db, `partyRooms/${activeRoom.roomId}/seats`, `seat_${mySeat.seatIndex}`),
              {
                occupantFrame: nextFrameId,
                updatedAt: serverTimestamp(),
              },
            );
          }
          await batch.commit();
        } catch (err) {
          setUserPrivate((prev) => ({...prev, avatarFrame: prevFrame}));
          setMyProfile((prev) => ({...prev, avatarFrame: prevFrame}));
          if (mySeat) {
            setActiveRoomSeats((prev) =>
              prev.map((s) =>
                s.seatIndex === mySeat.seatIndex ? {...s, occupantFrame: prevFrame} : s,
              ),
            );
          }
          handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
          showToast('SVGA Frame আপডেট করা যায়নি। আবার চেষ্টা করুন।', 'error');
          return;
        }
      }

      showToast(
        nextFrameId ? 'SVGA Frame প্রোফাইলে সক্রিয় করা হয়েছে!' : 'SVGA Frame খুলে ফেলা হয়েছে।',
        'success',
      );
    },
    [
      userPrivate.ownedFrames,
      userPrivate.avatarFrame,
      myProfile.avatarFrame,
      myProfile.uid,
      activeRoom,
      activeRoomSeats,
      isFirebaseConnected,
      firebaseUser,
      showToast,
    ],
  );

  const buySvgaFrame = useCallback(
    async (frameId: string): Promise<boolean> => {
      const frame = getSvgaFrameById(frameId);
      if (!frame) return false;

      const currentOwned = Array.isArray(userPrivate.ownedFrames) ? userPrivate.ownedFrames : [];
      if (currentOwned.includes(frame.id)) {
        await equipSvgaFrame(frame.id);
        return true;
      }

      if (userPrivate.diamonds < frame.priceDiamonds) {
        showToast('পর্যাপ্ত Diamond নেই। অনুগ্রহ করে Wallet থেকে Recharge করুন।', 'error');
        return false;
      }

      const prevDiamonds = userPrivate.diamonds;
      const prevOwned = currentOwned;
      const prevFrame = userPrivate.avatarFrame || myProfile.avatarFrame || '';
      const nextDiamonds = prevDiamonds - frame.priceDiamonds;
      const nextOwned = [...currentOwned, frame.id];
      const txId = makeSafeId('shop');
      const mySeat = activeRoom
        ? activeRoomSeats.find((s) => s.occupantUid === myProfile.uid)
        : undefined;

      setUserPrivate((prev) => ({
        ...prev,
        diamonds: nextDiamonds,
        ownedFrames: nextOwned,
        avatarFrame: frame.id,
      }));
      setMyProfile((prev) => ({...prev, avatarFrame: frame.id}));
      if (mySeat) {
        setActiveRoomSeats((prev) =>
          prev.map((s) =>
            s.seatIndex === mySeat.seatIndex ? {...s, occupantFrame: frame.id} : s,
          ),
        );
      }

      if (isFirebaseConnected && firebaseUser) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'users', firebaseUser.uid), {
            diamonds: nextDiamonds,
            ownedFrames: nextOwned,
            avatarFrame: frame.id,
            updatedAt: serverTimestamp(),
          });
          batch.update(doc(db, 'publicProfiles', firebaseUser.uid), {
            avatarFrame: frame.id,
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'walletTransactions', txId), {
            uid: firebaseUser.uid,
            fimoId: userPrivate.fimoId,
            type: 'shop',
            amountDiamonds: frame.priceDiamonds,
            amountCoins: 0,
            amountBdt: 0,
            status: 'completed',
            note: `Purchased SVGA Frame: ${frame.name}`.slice(0, 200),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          if (mySeat && activeRoom && !activeRoom.roomId.startsWith('room_')) {
            batch.update(
              doc(db, `partyRooms/${activeRoom.roomId}/seats`, `seat_${mySeat.seatIndex}`),
              {
                occupantFrame: frame.id,
                updatedAt: serverTimestamp(),
              },
            );
          }
          await batch.commit();
        } catch (err) {
          setUserPrivate((prev) => ({
            ...prev,
            diamonds: prevDiamonds,
            ownedFrames: prevOwned,
            avatarFrame: prevFrame,
          }));
          setMyProfile((prev) => ({...prev, avatarFrame: prevFrame}));
          if (mySeat) {
            setActiveRoomSeats((prev) =>
              prev.map((s) =>
                s.seatIndex === mySeat.seatIndex ? {...s, occupantFrame: prevFrame} : s,
              ),
            );
          }
          handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
          showToast('SVGA Frame কেনা সম্ভব হয়নি। আবার চেষ্টা করুন।', 'error');
          return false;
        }
      } else {
        setWalletTransactions((prev) => [
          {
            id: txId,
            uid: myProfile.uid,
            fimoId: myProfile.fimoId,
            type: 'shop',
            amountDiamonds: frame.priceDiamonds,
            amountCoins: 0,
            amountBdt: 0,
            status: 'completed',
            note: `Purchased SVGA Frame: ${frame.name}`,
            createdAtMs: Date.now(),
          },
          ...prev,
        ]);
      }

      showToast(`${frame.name} SVGA Frame কেনা ও প্রোফাইলে সেট করা হয়েছে!`, 'success');
      return true;
    },
    [
      userPrivate.ownedFrames,
      userPrivate.diamonds,
      userPrivate.avatarFrame,
      userPrivate.fimoId,
      myProfile.avatarFrame,
      myProfile.uid,
      myProfile.fimoId,
      activeRoom,
      activeRoomSeats,
      isFirebaseConnected,
      firebaseUser,
      equipSvgaFrame,
      showToast,
    ],
  );

  const upgradeSvipTier = useCallback(
    async (targetLevel: number): Promise<boolean> => {
      const targetTier = getSvipTier(targetLevel);
      if (!targetTier) return false;

      const currentLevel = normalizeSvipLevel(userPrivate.svipLevel ?? myProfile.svipLevel);
      if (targetTier.level <= currentLevel) {
        showToast(`আপনি ইতিমধ্যেই SVIP ${currentLevel}-এ আছেন।`, 'info');
        return false;
      }

      const cost = getSvipUpgradeCost(currentLevel, targetTier.level);
      if (cost <= 0) return false;

      if (userPrivate.diamonds < cost) {
        showToast(
          `SVIP ${targetTier.level} আপগ্রেড করতে ${cost.toLocaleString()} Diamond প্রয়োজন। Wallet থেকে Recharge করুন।`,
          'error',
        );
        return false;
      }

      const prevDiamonds = userPrivate.diamonds;
      const prevSvipLevel = currentLevel;
      const nextDiamonds = prevDiamonds - cost;
      const txId = makeSafeId('svip');

      setUserPrivate((prev) => ({
        ...prev,
        diamonds: nextDiamonds,
        svipLevel: targetTier.level,
      }));
      setMyProfile((prev) => ({
        ...prev,
        svipLevel: targetTier.level,
      }));

      if (isFirebaseConnected && firebaseUser) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'users', firebaseUser.uid), {
            diamonds: nextDiamonds,
            svipLevel: targetTier.level,
            updatedAt: serverTimestamp(),
          });
          batch.update(doc(db, 'publicProfiles', firebaseUser.uid), {
            svipLevel: targetTier.level,
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'walletTransactions', txId), {
            uid: firebaseUser.uid,
            fimoId: userPrivate.fimoId,
            type: 'svip',
            amountDiamonds: cost,
            amountCoins: 0,
            amountBdt: 0,
            status: 'completed',
            note: `Upgraded to ${targetTier.code} (${targetTier.title})`.slice(0, 200),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          setUserPrivate((prev) => ({
            ...prev,
            diamonds: prevDiamonds,
            svipLevel: prevSvipLevel,
          }));
          setMyProfile((prev) => ({
            ...prev,
            svipLevel: prevSvipLevel,
          }));
          handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
          showToast('SVIP আপগ্রেড সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।', 'error');
          return false;
        }
      } else {
        setWalletTransactions((prev) => [
          {
            id: txId,
            uid: myProfile.uid,
            fimoId: myProfile.fimoId,
            type: 'svip',
            amountDiamonds: cost,
            amountCoins: 0,
            amountBdt: 0,
            status: 'completed',
            note: `Upgraded to ${targetTier.code} (${targetTier.title})`,
            createdAtMs: Date.now(),
          },
          ...prev,
        ]);
      }

      showToast(
        `অভিনন্দন! আপনার আইডি এখন ${targetTier.code} · ${targetTier.title}!`,
        'success',
      );
      return true;
    },
    [
      userPrivate.svipLevel,
      userPrivate.diamonds,
      userPrivate.fimoId,
      myProfile.svipLevel,
      myProfile.uid,
      myProfile.fimoId,
      isFirebaseConnected,
      firebaseUser,
      showToast,
    ],
  );

  const resellerSendDiamonds = useCallback(
    async (input: {targetFimoId: string; diamonds: number; note?: string}): Promise<boolean> => {
      const isActiveReseller =
        isCEO ||
        myRoles.includes('reseller') ||
        Boolean(userPrivate.isReseller) ||
        Boolean(myProfile.isReseller);
      if (!isActiveReseller) {
        showToast('শুধুমাত্র অনুমোদিত Diamond Reseller-রা এই সুবিধা পাবেন।', 'error');
        return false;
      }
      const cleanId = input.targetFimoId.trim();
      const amount = Math.floor(Number(input.diamonds) || 0);
      if (!cleanId) {
        showToast('ক্রেতার সঠিক Fimo ID লিখুন।', 'error');
        return false;
      }
      if (amount < 1 || amount > 10000000) {
        showToast('সঠিক Diamond পরিমাণ লিখুন।', 'error');
        return false;
      }
      if (amount > userPrivate.diamonds) {
        showToast('আপনার ওয়ালেটে পর্যাপ্ত Diamond নেই।', 'error');
        return false;
      }

      const targetProfile = publicProfiles.find(
        (p) => p.fimoId.toLowerCase() === cleanId.toLowerCase(),
      );
      if (!targetProfile) {
        showToast(`ID: ${cleanId} খুঁজে পাওয়া যায়নি। সঠিক ID দিন।`, 'error');
        return false;
      }
      if (targetProfile.uid === myProfile.uid) {
        showToast('নিজের আইডিতে ট্রান্সফার করা যাবে না।', 'error');
        return false;
      }

      const senderTxId = makeSafeId('rsl');
      const receiverTxId = makeSafeId('rslr');
      const cleanNote = (input.note?.trim() || '').slice(0, 120);

      if (isFirebaseConnected && firebaseUser) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'users', firebaseUser.uid), {
            diamonds: increment(-amount),
            lastResellReceiverUid: targetProfile.uid,
            updatedAt: serverTimestamp(),
          });
          batch.update(doc(db, 'users', targetProfile.uid), {
            diamonds: increment(amount),
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'walletTransactions', senderTxId), {
            uid: firebaseUser.uid,
            fimoId: userPrivate.fimoId,
            type: 'resell',
            amountDiamonds: amount,
            amountCoins: 0,
            amountBdt: 0,
            status: 'completed',
            note: `Sold ${amount.toLocaleString()} 💎 to ${targetProfile.displayName} (ID: ${targetProfile.fimoId})${cleanNote ? ` · ${cleanNote}` : ''}`.slice(
              0,
              200,
            ),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(db, 'walletTransactions', receiverTxId), {
            uid: targetProfile.uid,
            fimoId: targetProfile.fimoId,
            type: 'resell_receive',
            amountDiamonds: amount,
            amountCoins: 0,
            amountBdt: 0,
            status: 'completed',
            note: `Received ${amount.toLocaleString()} 💎 from Reseller ${myProfile.displayName} (ID: ${myProfile.fimoId})`.slice(
              0,
              200,
            ),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${targetProfile.uid}`);
          showToast('Diamond পাঠানো সম্ভব হয়নি। আবার চেষ্টা করুন।', 'error');
          return false;
        }
      } else {
        setUserPrivate((prev) => ({...prev, diamonds: Math.max(0, prev.diamonds - amount)}));
        setWalletTransactions((prev) => [
          {
            id: senderTxId,
            uid: myProfile.uid,
            fimoId: myProfile.fimoId,
            type: 'resell',
            amountDiamonds: amount,
            amountCoins: 0,
            amountBdt: 0,
            status: 'completed',
            note: `Sold ${amount.toLocaleString()} 💎 to ${targetProfile.displayName} (ID: ${targetProfile.fimoId})`,
            createdAtMs: Date.now(),
          },
          ...prev,
        ]);
      }

      showToast(
        `${targetProfile.displayName} (ID: ${targetProfile.fimoId})-কে ${amount.toLocaleString()} 💎 পাঠানো হয়েছে!`,
        'success',
      );
      return true;
    },
    [
      isCEO,
      myRoles,
      userPrivate.isReseller,
      userPrivate.diamonds,
      userPrivate.fimoId,
      myProfile.isReseller,
      myProfile.uid,
      myProfile.displayName,
      myProfile.fimoId,
      publicProfiles,
      isFirebaseConnected,
      firebaseUser,
      showToast,
    ],
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({...n, isRead: true})));
  }, []);

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications],
  );

  // Admin / Global Staff Operations
  const approveRechargeTx = useCallback(
    async (tx: WalletTransaction, adminNote?: string) => {
      if (!isGlobalPower || !firebaseUser || tx.status !== 'pending' || tx.type !== 'recharge') return;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'walletTransactions', tx.id), {
          status: 'completed',
          note: (adminNote?.trim() || `${tx.note || ''} · Approved by Staff`).slice(0, 200),
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', tx.uid), {
          diamonds: increment(Math.max(0, Math.floor(tx.amountDiamonds))),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        showToast(
          `Recharge অনুমোদিত! ${tx.amountDiamonds.toLocaleString()} Diamonds যোগ করা হয়েছে।`,
          'success',
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `walletTransactions/${tx.id}`);
      }
    },
    [isGlobalPower, firebaseUser, showToast],
  );

  const approveWithdrawTx = useCallback(
    async (tx: WalletTransaction, adminNote?: string) => {
      if (!isGlobalPower || !firebaseUser || tx.status !== 'pending' || tx.type !== 'withdraw') return;
      try {
        await updateDoc(doc(db, 'walletTransactions', tx.id), {
          status: 'completed',
          note: (adminNote?.trim() || `${tx.note || ''} · Paid by Staff`).slice(0, 200),
          updatedAt: serverTimestamp(),
        });
        showToast('Withdraw পেমেন্ট সম্পন্ন হিসেবে চিহ্নিত হয়েছে!', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `walletTransactions/${tx.id}`);
      }
    },
    [isGlobalPower, firebaseUser, showToast],
  );

  const rejectWalletTx = useCallback(
    async (tx: WalletTransaction, reason?: string) => {
      if (!isGlobalPower || !firebaseUser || tx.status !== 'pending') return;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'walletTransactions', tx.id), {
          status: 'rejected',
          note: (reason?.trim() || 'Rejected by Staff').slice(0, 200),
          updatedAt: serverTimestamp(),
        });
        // Refund T Coins automatically when rejecting a withdraw request
        if (tx.type === 'withdraw' && tx.amountCoins > 0) {
          batch.update(doc(db, 'users', tx.uid), {
            tCoins: increment(Math.floor(tx.amountCoins)),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        showToast(
          tx.type === 'withdraw'
            ? 'Withdraw বাতিল করে T Coins ইউজারকে ফেরত দেওয়া হয়েছে।'
            : 'Recharge অনুরোধ বাতিল করা হয়েছে।',
          'info',
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `walletTransactions/${tx.id}`);
      }
    },
    [isGlobalPower, firebaseUser, showToast],
  );

  const adminUpdateUser = useCallback(
    async (
      targetUid: string,
      patch: {
        tCoins?: number;
        diamonds?: number;
        kycVerified?: boolean;
        isSuspended?: boolean;
        isReseller?: boolean;
        isSearchable?: boolean;
        status?: UserStatus;
        note?: string;
      },
    ) => {
      if (!canAccessAdminPanel || !firebaseUser) return;
      const targetUser = adminUsers.find((u) => u.uid === targetUid);
      const targetProf = adminProfiles.find((p) => p.uid === targetUid);
      const targetAdmin = adminAdmins.find((a) => a.uid === targetUid);
      const targetRoles = resolveUserRoles({
        role: targetUser?.role || targetProf?.role,
        roles: targetUser?.roles || targetProf?.roles,
        isReseller: targetUser?.isReseller || targetProf?.isReseller,
        fimoId: targetUser?.fimoId || targetProf?.fimoId,
        adminRole: targetAdmin?.role,
        adminRoles: targetAdmin?.roles,
      });

      const targetIsCeo =
        targetRoles.includes('ceo') ||
        targetUser?.fimoId === '1000' ||
        targetProf?.fimoId === '1000' ||
        targetUser?.email?.toLowerCase() === CEO_EMAIL;

      if (targetIsCeo && !isCEO) {
        showToast('CEO প্রোফাইল পরিবর্তন করার অনুমতি নেই।', 'error');
        return;
      }

      if (!isGlobalPower) {
        const targetCountry = (targetProf?.countryCode || targetUser?.countryCode || '').toUpperCase();
        if (!targetCountry || targetCountry !== staffCountry) {
          showToast(`আপনি শুধুমাত্র ${staffCountry} দেশের ইউজার পরিচালনা করতে পারবেন।`, 'error');
          return;
        }
        if (targetRoles.includes('official') || targetRoles.includes('super_admin')) {
          showToast('Global Official বা Country Super Admin-কে পরিবর্তন করা যাবে না।', 'error');
          return;
        }
        if (isCountryAdmin && targetRoles.includes('admin')) {
          showToast('Admin অন্য Admin-কে পরিবর্তন করতে পারবেন না।', 'error');
          return;
        }
      }

      try {
        const batch = writeBatch(db);
        const userPatch: Record<string, unknown> = {updatedAt: serverTimestamp()};
        if (isGlobalPower && typeof patch.tCoins === 'number') {
          userPatch.tCoins = Math.max(0, Math.min(1000000000, Math.floor(patch.tCoins)));
        }
        if (isGlobalPower && typeof patch.diamonds === 'number') {
          userPatch.diamonds = Math.max(0, Math.min(1000000000, Math.floor(patch.diamonds)));
        }
        if (typeof patch.kycVerified === 'boolean') {
          userPatch.kycVerified = patch.kycVerified;
          if (patch.kycVerified) userPatch.kycVerifiedAt = Date.now();
        }
        if (typeof patch.isSuspended === 'boolean') {
          userPatch.isSuspended = patch.isSuspended;
        }
        let nextRolesForReseller: UserRole[] | null = null;
        let nextAssignedCountry = '';
        if (typeof patch.isReseller === 'boolean') {
          userPatch.isReseller = patch.isReseller;
          const withoutReseller = targetRoles.filter((r) => r !== 'reseller');
          const nextStaffRoles = patch.isReseller
            ? resolveUserRoles({roles: [...withoutReseller, 'reseller']})
            : withoutReseller;
          nextRolesForReseller = nextStaffRoles.length > 0 ? nextStaffRoles : ['user'];
          userPatch.roles = nextRolesForReseller;
          userPatch.role = nextRolesForReseller[0];
          const needsCountry =
            nextStaffRoles.includes('super_admin') || nextStaffRoles.includes('admin');
          nextAssignedCountry = needsCountry
            ? (
                targetUser?.assignedCountry ||
                targetProf?.assignedCountry ||
                targetProf?.countryCode ||
                targetUser?.countryCode ||
                staffCountry ||
                'BD'
              )
                .trim()
                .toUpperCase()
                .slice(0, 8)
            : '';
          userPatch.assignedCountry = nextAssignedCountry;
        }
        batch.update(doc(db, 'users', targetUid), userPatch);

        const publicPatch: Record<string, unknown> = {};
        if (typeof patch.kycVerified === 'boolean') publicPatch.isVerified = patch.kycVerified;
        if (typeof patch.isReseller === 'boolean' && nextRolesForReseller) {
          publicPatch.isReseller = patch.isReseller;
          publicPatch.roles = nextRolesForReseller;
          publicPatch.role = nextRolesForReseller[0];
          publicPatch.assignedCountry = nextAssignedCountry;
        }
        if (typeof patch.isSearchable === 'boolean') publicPatch.isSearchable = patch.isSearchable;
        if (isGlobalPower && patch.status) publicPatch.status = patch.status;
        if (Object.keys(publicPatch).length > 0) {
          publicPatch.updatedAt = serverTimestamp();
          batch.update(doc(db, 'publicProfiles', targetUid), publicPatch);
        }

        if (
          isGlobalPower &&
          targetUser &&
          (typeof patch.tCoins === 'number' || typeof patch.diamonds === 'number')
        ) {
          const deltaCoins =
            typeof patch.tCoins === 'number' ? Math.max(0, patch.tCoins - targetUser.tCoins) : 0;
          const deltaDiamonds =
            typeof patch.diamonds === 'number'
              ? Math.max(0, patch.diamonds - targetUser.diamonds)
              : 0;
          const txId = makeSafeId('adm');
          batch.set(doc(db, 'walletTransactions', txId), {
            uid: targetUid,
            fimoId: targetUser.fimoId,
            type: 'admin',
            amountDiamonds: deltaDiamonds,
            amountCoins: deltaCoins,
            amountBdt: 0,
            status: 'completed',
            note: (patch.note?.trim() || 'Updated by Fimo Global Staff').slice(0, 200),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        await batch.commit();
        showToast('ইউজার তথ্য সফলভাবে আপডেট হয়েছে!', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
      }
    },
    [
      canAccessAdminPanel,
      isCEO,
      isGlobalPower,
      isCountryAdmin,
      staffCountry,
      firebaseUser,
      adminUsers,
      adminProfiles,
      adminAdmins,
      showToast,
    ],
  );

  const adminAssignPosition = useCallback(
    async (input: {
      targetUid: string;
      role?: Exclude<UserRole, 'ceo'>;
      roles?: Array<Exclude<UserRole, 'ceo'>>;
      assignedCountry?: string;
      note?: string;
    }) => {
      if (!canAccessAdminPanel || !firebaseUser) return;
      const targetUser = adminUsers.find((u) => u.uid === input.targetUid);
      const targetProf = adminProfiles.find((p) => p.uid === input.targetUid);
      const existingAdmin = adminAdmins.find((a) => a.uid === input.targetUid);
      const currentRoles = resolveUserRoles({
        role: targetUser?.role || targetProf?.role,
        roles: targetUser?.roles || targetProf?.roles,
        isReseller: targetUser?.isReseller || targetProf?.isReseller,
        fimoId: targetUser?.fimoId || targetProf?.fimoId,
        adminRole: existingAdmin?.role,
        adminRoles: existingAdmin?.roles,
      });

      if (
        currentRoles.includes('ceo') ||
        targetProf?.fimoId === '1000' ||
        targetUser?.fimoId === '1000' ||
        targetUser?.email?.toLowerCase() === CEO_EMAIL
      ) {
        showToast('CEO পজিশন পরিবর্তন করা যাবে না।', 'error');
        return;
      }

      const rawInputRoles = input.roles ?? (input.role ? [input.role] : []);
      const cleanPositions = (['official', 'super_admin', 'admin', 'reseller'] as const).filter(
        (r) => rawInputRoles.includes(r),
      );

      if (!isGlobalPower) {
        const targetCountry = (targetProf?.countryCode || targetUser?.countryCode || '').toUpperCase();
        if (!targetCountry || targetCountry !== staffCountry) {
          showToast(`আপনি শুধুমাত্র ${staffCountry} দেশের ইউজার পরিচালনা করতে পারবেন।`, 'error');
          return;
        }
        if (
          currentRoles.includes('official') ||
          currentRoles.includes('super_admin') ||
          cleanPositions.includes('official') ||
          cleanPositions.includes('super_admin')
        ) {
          showToast('শুধুমাত্র CEO বা Global Official এই পজিশন পরিবর্তন করতে পারবেন।', 'error');
          return;
        }
        if (isCountryAdmin && (currentRoles.includes('admin') || cleanPositions.includes('admin'))) {
          showToast('Admin-এর পজিশন শুধুমাত্র Country Super Admin বা Global Staff পরিবর্তন করতে পারবেন।', 'error');
          return;
        }
      }

      const needsCountry =
        cleanPositions.includes('super_admin') || cleanPositions.includes('admin');
      const chosenCountry = needsCountry
        ? (
            (!isGlobalPower ? staffCountry : input.assignedCountry) ||
            targetUser?.assignedCountry ||
            targetProf?.assignedCountry ||
            targetProf?.countryCode ||
            targetUser?.countryCode ||
            'BD'
          )
            .trim()
            .toUpperCase()
            .slice(0, 8)
        : '';

      const primaryRole: UserRole = cleanPositions[0] ?? 'user';
      const rolesPayload: UserRole[] = cleanPositions.length > 0 ? [...cleanPositions] : ['user'];
      const isResellerFlag = cleanPositions.includes('reseller');
      const staffRoles = cleanPositions.filter(
        (r): r is StaffAdminDocRole =>
          r === 'official' || r === 'super_admin' || r === 'admin',
      );

      try {
        const batch = writeBatch(db);

        batch.update(doc(db, 'users', input.targetUid), {
          role: primaryRole,
          roles: rolesPayload,
          isReseller: isResellerFlag,
          assignedCountry: chosenCountry,
          updatedAt: serverTimestamp(),
        });

        batch.update(doc(db, 'publicProfiles', input.targetUid), {
          role: primaryRole,
          roles: rolesPayload,
          isReseller: isResellerFlag,
          assignedCountry: chosenCountry,
          updatedAt: serverTimestamp(),
        });

        if (staffRoles.length > 0) {
          const staffPayload: Record<string, unknown> = {
            uid: input.targetUid,
            email: (targetUser?.email || existingAdmin?.email || '').slice(0, 160),
            displayName: (
              targetProf?.displayName ||
              existingAdmin?.displayName ||
              'Staff'
            ).slice(0, 60),
            role: staffRoles[0],
            roles: staffRoles,
            addedByUid: firebaseUser.uid,
            createdAt: serverTimestamp(),
          };
          if (staffRoles.includes('super_admin') || staffRoles.includes('admin')) {
            staffPayload.assignedCountry = chosenCountry;
          }
          batch.set(doc(db, 'admins', input.targetUid), staffPayload);
        } else if (
          existingAdmin &&
          (isGlobalPower ||
            (isCountrySuperAdmin &&
              existingAdmin.role === 'admin' &&
              (!existingAdmin.roles || existingAdmin.roles.every((r) => r === 'admin')) &&
              existingAdmin.assignedCountry === staffCountry))
        ) {
          batch.delete(doc(db, 'admins', input.targetUid));
        }

        await batch.commit();
        const roleLabel =
          cleanPositions.length === 0
            ? 'General User'
            : cleanPositions
                .map((r) =>
                  r === 'official'
                    ? 'Official (Global)'
                    : r === 'super_admin'
                      ? `Super Admin (${chosenCountry})`
                      : r === 'admin'
                        ? `Admin (${chosenCountry})`
                        : 'Reseller (Global)',
                )
                .join(' + ');
        showToast(
          `${targetProf?.displayName || 'User'}-এর পজিশন এখন ${roleLabel}!`,
          'success',
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${input.targetUid}`);
      }
    },
    [
      canAccessAdminPanel,
      firebaseUser,
      adminUsers,
      adminProfiles,
      adminAdmins,
      isGlobalPower,
      isCountrySuperAdmin,
      isCountryAdmin,
      staffCountry,
      showToast,
    ],
  );

  const ceoUpdateSecretTags = useCallback(
    async (input: {roles?: StaffBadgeRole[]; hideTags?: boolean; assignedCountry?: string}) => {
      if (!isCEO || !firebaseUser) {
        showToast('শুধুমাত্র CEO এই সিক্রেট পাওয়ার ব্যবহার করতে পারবেন।', 'error');
        return;
      }

      const baseRoles = input.roles ?? myRoles;
      const orderedRoles = ROLE_ORDER.filter((r) => r === 'ceo' || baseRoles.includes(r));
      const nextHideTags =
        typeof input.hideTags === 'boolean'
          ? input.hideTags
          : Boolean(userPrivate.hideTags ?? myProfile.hideTags);
      const needsCountry =
        orderedRoles.includes('super_admin') || orderedRoles.includes('admin');
      const nextCountry = needsCountry
        ? (
            input.assignedCountry ||
            userPrivate.assignedCountry ||
            myProfile.assignedCountry ||
            myProfile.countryCode ||
            userPrivate.countryCode ||
            'BD'
          )
            .trim()
            .toUpperCase()
            .slice(0, 8)
        : '';
      const nextIsReseller = orderedRoles.includes('reseller');

      setUserPrivate((prev) => ({
        ...prev,
        role: 'ceo',
        roles: orderedRoles,
        isReseller: nextIsReseller,
        assignedCountry: nextCountry,
        hideTags: nextHideTags,
      }));
      setMyProfile((prev) => ({
        ...prev,
        role: 'ceo',
        roles: orderedRoles,
        isReseller: nextIsReseller,
        assignedCountry: nextCountry,
        hideTags: nextHideTags,
      }));

      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', firebaseUser.uid), {
          role: 'ceo',
          roles: orderedRoles,
          isReseller: nextIsReseller,
          assignedCountry: nextCountry,
          hideTags: nextHideTags,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'publicProfiles', firebaseUser.uid), {
          role: 'ceo',
          roles: orderedRoles,
          isReseller: nextIsReseller,
          assignedCountry: nextCountry,
          hideTags: nextHideTags,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        showToast(
          nextHideTags
            ? `CEO সিক্রেট মোড অন: সব ট্যাগ Hidden (${orderedRoles.length} ট্যাগ সংরক্ষিত, ক্ষমতা ১০০% অক্ষুণ্ণ)!`
            : `CEO আইডিতে ${orderedRoles.length}টি ট্যাগ যুক্ত করা হয়েছে!`,
          'success',
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    },
    [
      isCEO,
      firebaseUser,
      myRoles,
      userPrivate.hideTags,
      userPrivate.assignedCountry,
      userPrivate.countryCode,
      myProfile.hideTags,
      myProfile.assignedCountry,
      myProfile.countryCode,
      showToast,
    ],
  );

  const adminAddHomeBanners = useCallback(
    async (items: Array<{imageUrl: string; title?: string; subtitle?: string}>) => {
      if (!isGlobalPower || !firebaseUser) return;
      const validItems = items.filter((b) => b.imageUrl && b.imageUrl.length <= 350000);
      if (validItems.length === 0) {
        showToast('ব্যানার ইমেজ সঠিক সাইজের মধ্যে হতে হবে।', 'error');
        return;
      }

      const baseOrder =
        homeBanners.length > 0 ? Math.max(...homeBanners.map((b) => b.order || 0)) + 1 : 0;

      try {
        const batch = writeBatch(db);
        validItems.forEach((item, idx) => {
          const bannerId = makeSafeId('bnr');
          const payload: Record<string, unknown> = {
            bannerId,
            imageUrl: item.imageUrl.slice(0, 350000),
            isActive: true,
            order: baseOrder + idx,
            createdByUid: firebaseUser.uid,
            createdAt: serverTimestamp(),
          };
          if (item.title?.trim()) payload.title = item.title.trim().slice(0, 80);
          if (item.subtitle?.trim()) payload.subtitle = item.subtitle.trim().slice(0, 140);
          batch.set(doc(db, 'homeBanners', bannerId), payload);
        });
        await batch.commit();
        showToast(`${validItems.length}টি হোম ব্যানার সফলভাবে যোগ করা হয়েছে!`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'homeBanners');
      }
    },
    [isGlobalPower, firebaseUser, homeBanners, showToast],
  );

  const adminDeleteHomeBanner = useCallback(
    async (bannerId: string) => {
      if (!isGlobalPower || !firebaseUser) return;
      try {
        await deleteDoc(doc(db, 'homeBanners', bannerId));
        setHomeBanners((prev) => prev.filter((b) => b.bannerId !== bannerId));
        showToast('ব্যানারটি রিমুভ করা হয়েছে।', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `homeBanners/${bannerId}`);
      }
    },
    [isGlobalPower, firebaseUser, showToast],
  );

  const adminModerateRoom = useCallback(
    async (
      roomId: string,
      action: 'lock' | 'unlock' | 'muteAll' | 'unmuteAll' | 'close' | 'reopen' | 'delete',
      notice?: string,
    ) => {
      if (!canAccessAdminPanel || !firebaseUser) return;
      const room = adminRooms.find((r) => r.roomId === roomId) || partyRooms.find((r) => r.roomId === roomId);
      if (!isGlobalPower && (room?.countryCode || '').toUpperCase() !== staffCountry) {
        showToast(`আপনি শুধুমাত্র ${staffCountry} দেশের রুম পরিচালনা করতে পারবেন।`, 'error');
        return;
      }
      try {
        if (action === 'delete') {
          await deleteDoc(doc(db, 'partyRooms', roomId));
          showToast('Party Room স্থায়ীভাবে ডিলিট করা হয়েছে।', 'info');
          return;
        }
        const patch: Record<string, unknown> = {updatedAt: serverTimestamp()};
        if (action === 'lock') patch.isLocked = true;
        if (action === 'unlock') patch.isLocked = false;
        if (action === 'muteAll') patch.isMutedAll = true;
        if (action === 'unmuteAll') patch.isMutedAll = false;
        if (action === 'close') patch.isActive = false;
        if (action === 'reopen') patch.isActive = true;
        if (typeof notice === 'string') patch.notice = notice.slice(0, 200);
        await updateDoc(doc(db, 'partyRooms', roomId), patch);
        showToast('Party Room আপডেট সম্পন্ন!', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `partyRooms/${roomId}`);
      }
    },
    [canAccessAdminPanel, isGlobalPower, staffCountry, adminRooms, partyRooms, firebaseUser, showToast],
  );

  const adminDeletePost = useCallback(
    async (postId: string) => {
      if (!canAccessAdminPanel || !firebaseUser) return;
      const post = posts.find((p) => p.id === postId);
      if (!isGlobalPower && (post?.countryCode || '').toUpperCase() !== staffCountry) {
        showToast(`আপনি শুধুমাত্র ${staffCountry} দেশের পোস্ট ডিলিট করতে পারবেন।`, 'error');
        return;
      }
      try {
        await deleteDoc(doc(db, 'posts', postId));
        setPosts((prev) => prev.filter((p) => p.id !== postId));
        showToast('পোস্ট/রিলস ডিলিট করা হয়েছে।', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `posts/${postId}`);
      }
    },
    [canAccessAdminPanel, isGlobalPower, staffCountry, posts, firebaseUser, showToast],
  );

  const adminDeleteStory = useCallback(
    async (storyId: string) => {
      if (!isGlobalPower || !firebaseUser) return;
      try {
        await deleteDoc(doc(db, 'stories', storyId));
        setStories((prev) => prev.filter((s) => s.id !== storyId));
        showToast('Story ডিলিট করা হয়েছে।', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `stories/${storyId}`);
      }
    },
    [isGlobalPower, firebaseUser, showToast],
  );

  const adminSaveAppConfig = useCallback(
    async (next: Omit<AppConfig, 'updatedAtMs'>) => {
      if (!isGlobalPower || !firebaseUser) {
        showToast('শুধুমাত্র CEO এবং Official গ্লোবাল অ্যাপ সেটিংস পরিবর্তন করতে পারবেন।', 'error');
        return;
      }
      try {
        await setDoc(doc(db, 'appConfig', 'global'), {
          merchantNumber: next.merchantNumber.trim().slice(0, 32) || '01733933999',
          whatsappNumber: next.whatsappNumber.trim().slice(0, 32) || '+8801733933999',
          telegramHandle: next.telegramHandle.trim().slice(0, 64) || '@hmhelalofficial',
          supportEmail: next.supportEmail.trim().slice(0, 160) || 'Fimolive.bd@gmail.com',
          diamondPricePer10k: Math.max(1, Math.min(100000, Number(next.diamondPricePer10k) || 150)),
          coinPayoutPer10k: Math.max(1, Math.min(100000, Number(next.coinPayoutPer10k) || 100)),
          minWithdrawCoins: Math.max(
            1000,
            Math.min(10000000, Math.floor(Number(next.minWithdrawCoins) || 50000)),
          ),
          announcementText: next.announcementText.trim().slice(0, 280),
          announcementActive: Boolean(next.announcementActive),
          maintenanceMode: Boolean(next.maintenanceMode),
          updatedByUid: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        });
        showToast('অ্যাপ কনফিগারেশন সংরক্ষিত হয়েছে!', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'appConfig/global');
      }
    },
    [isGlobalPower, firebaseUser, showToast],
  );

  const adminSendNotification = useCallback(
    async (input: {targetUid: 'all' | string; title: string; body: string}) => {
      if (!canAccessAdminPanel || !firebaseUser) return;
      const cleanTitle = input.title.trim().slice(0, 80);
      const cleanBody = input.body.trim().slice(0, 240);
      if (!cleanTitle || !cleanBody) return;

      const targets =
        input.targetUid === 'all'
          ? adminUsers.map((u) => u.uid)
          : [input.targetUid.trim()].filter(Boolean);

      if (!isGlobalPower && input.targetUid !== 'all') {
        const targetProf = adminProfiles.find((p) => p.uid === input.targetUid.trim());
        const targetUsr = adminUsers.find((u) => u.uid === input.targetUid.trim());
        const tc = (targetProf?.countryCode || targetUsr?.countryCode || '').toUpperCase();
        if (!tc || tc !== staffCountry) {
          showToast(`শুধুমাত্র ${staffCountry} দেশের ইউজারকে নোটিফিকেশন পাঠানো যাবে।`, 'error');
          return;
        }
      }

      if (targets.length === 0) {
        showToast('নোটিফিকেশন পাঠানোর মতো কোনো ইউজার পাওয়া যায়নি।', 'error');
        return;
      }

      try {
        const batch = writeBatch(db);
        const notifId = makeSafeId('ntf');
        targets.slice(0, 400).forEach((uid) => {
          batch.set(doc(db, `users/${uid}/notifications`, notifId), {
            uid,
            title: cleanTitle,
            body: cleanBody,
            isRead: false,
            createdAt: serverTimestamp(),
          });
        });
        await batch.commit();
        showToast(`${targets.length} জন ইউজারকে নোটিফিকেশন পাঠানো হয়েছে!`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'users/notifications');
      }
    },
    [canAccessAdminPanel, isGlobalPower, staffCountry, firebaseUser, adminUsers, adminProfiles, showToast],
  );

  const adminGrantAdmin = useCallback(
    async (target: {uid: string; email: string; displayName: string}) => {
      if ((!isGlobalPower && !isCountrySuperAdmin) || !firebaseUser) {
        showToast('নতুন Admin নিয়োগ দেওয়ার অনুমতি নেই।', 'error');
        return;
      }
      const tu = adminUsers.find((u) => u.uid === target.uid);
      const tp = adminProfiles.find((p) => p.uid === target.uid);
      const ea = adminAdmins.find((a) => a.uid === target.uid);
      const existing = resolveUserRoles({
        role: tu?.role || tp?.role,
        roles: tu?.roles || tp?.roles,
        isReseller: tu?.isReseller || tp?.isReseller,
        fimoId: tu?.fimoId || tp?.fimoId,
        adminRole: ea?.role,
        adminRoles: ea?.roles,
      }).filter((r): r is Exclude<UserRole, 'ceo' | 'user'> => r !== 'ceo');
      const next = Array.from(new Set<Exclude<UserRole, 'ceo' | 'user'>>(['admin', ...existing]));
      await adminAssignPosition({
        targetUid: target.uid,
        roles: next,
        assignedCountry:
          isCountrySuperAdmin && !isGlobalPower
            ? staffCountry
            : tu?.assignedCountry || tp?.assignedCountry || ea?.assignedCountry,
      });
    },
    [
      isGlobalPower,
      isCountrySuperAdmin,
      staffCountry,
      firebaseUser,
      adminUsers,
      adminProfiles,
      adminAdmins,
      adminAssignPosition,
      showToast,
    ],
  );

  const adminRevokeAdmin = useCallback(
    async (uid: string) => {
      if ((!isGlobalPower && !isCountrySuperAdmin) || !firebaseUser) return;
      const tu = adminUsers.find((u) => u.uid === uid);
      const tp = adminProfiles.find((p) => p.uid === uid);
      const ea = adminAdmins.find((a) => a.uid === uid);
      const existing = resolveUserRoles({
        role: tu?.role || tp?.role,
        roles: tu?.roles || tp?.roles,
        isReseller: tu?.isReseller || tp?.isReseller,
        fimoId: tu?.fimoId || tp?.fimoId,
        adminRole: ea?.role,
        adminRoles: ea?.roles,
      }).filter((r): r is Exclude<UserRole, 'ceo' | 'user'> => r !== 'ceo');
      const remaining = isGlobalPower
        ? existing.filter((r) => r !== 'official' && r !== 'super_admin' && r !== 'admin')
        : existing.filter((r) => r !== 'admin');
      await adminAssignPosition({
        targetUid: uid,
        roles: remaining.length > 0 ? remaining : ['user'],
        assignedCountry: tu?.assignedCountry || tp?.assignedCountry || ea?.assignedCountry,
      });
    },
    [
      isGlobalPower,
      isCountrySuperAdmin,
      firebaseUser,
      adminUsers,
      adminProfiles,
      adminAdmins,
      adminAssignPosition,
    ],
  );

  const refreshAdminStats = useCallback(async () => {
    if (!canAccessAdminPanel || !firebaseUser) return;
    try {
      const usersQuery = isGlobalPower
        ? query(collection(db, 'users'), limit(500))
        : query(collection(db, 'users'), where('countryCode', '==', staffCountry), limit(500));
      const profilesQuery = isGlobalPower
        ? query(collection(db, 'publicProfiles'), limit(500))
        : query(
            collection(db, 'publicProfiles'),
            where('countryCode', '==', staffCountry),
            limit(500),
          );
      const roomsQuery = isGlobalPower
        ? query(collection(db, 'partyRooms'), limit(200))
        : query(
            collection(db, 'partyRooms'),
            where('countryCode', '==', staffCountry),
            limit(200),
          );

      const [usersSnap, profilesSnap, roomsSnap] = await Promise.all([
        getDocs(usersQuery),
        getDocs(profilesQuery),
        getDocs(roomsQuery),
      ]);
      setAdminUsers(
        usersSnap.docs.map((d) => {
          const data = d.data() as Partial<UserPrivate> & {
            createdAt?: {toMillis?: () => number};
            updatedAt?: {toMillis?: () => number};
          };
          return {
            uid: String(data.uid || d.id),
            fimoId: String(data.fimoId || ''),
            email: data.email || '',
            phone: data.phone || '',
            tCoins: Number(data.tCoins || 0),
            diamonds: Number(data.diamonds || 0),
            kycVerified: Boolean(data.kycVerified),
            kycVerifiedAt: data.kycVerifiedAt,
            language: (data.language as FimoLanguage) || 'en',
            theme: (data.theme as FimoTheme) || 'dark',
            isSuspended: Boolean(data.isSuspended),
            isReseller: Boolean(data.isReseller),
            role: data.role as UserRole | undefined,
            roles: Array.isArray(data.roles) ? (data.roles as UserRole[]) : undefined,
            assignedCountry: data.assignedCountry || undefined,
            hideTags: Boolean(data.hideTags),
            countryCode: data.countryCode || undefined,
            svipLevel: normalizeSvipLevel(data.svipLevel),
            createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : undefined,
            updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : undefined,
          };
        }),
      );
      setAdminProfiles(
        profilesSnap.docs.map((d) => {
          const data = d.data() as PublicProfile & {
            createdAt?: {toMillis?: () => number};
            updatedAt?: {toMillis?: () => number};
          };
          return {
            ...data,
            uid: String(data.uid || d.id),
            createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : undefined,
            updatedAtMs: data.updatedAt?.toMillis ? data.updatedAt.toMillis() : undefined,
          };
        }),
      );
      const roomList: PartyRoom[] = roomsSnap.docs.map((d) => {
        const data = d.data();
        return {
          roomId: d.id,
          ownerUid: String(data.ownerUid || ''),
          ownerFimoId: String(data.ownerFimoId || ''),
          ownerName: String(data.ownerName || 'Host'),
          name: String(data.name || 'Party Room'),
          category: (data.category as PartyCategory) || 'chat',
          coverUrl: data.coverUrl || '',
          description: data.description || '',
          notice: data.notice || '',
          seatCount: Number(data.seatCount || 10),
          hasPassword: Boolean(data.hasPassword),
          isLocked: Boolean(data.isLocked),
          isMutedAll: Boolean(data.isMutedAll),
          countryCode: data.countryCode || 'BD',
          memberCount: Number(data.memberCount || 0),
          isActive: Boolean(data.isActive),
          createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now(),
        };
      });
      roomList.sort((a, b) => b.createdAtMs - a.createdAtMs);
      setAdminRooms(roomList);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'users');
    }
  }, [canAccessAdminPanel, isGlobalPower, staffCountry, firebaseUser]);

  const value: FimoContextValue = {
    authReady,
    firebaseUser,
    isDemoSession,
    isLoggedIn,
    isFirebaseConnected,
    currentPage,
    setCurrentPage,
    previousPage,
    navigateTo,
    goBack,
    userPrivate,
    myProfile,
    publicProfiles,
    visitedProfile,
    visitUserProfile,
    closeVisitedProfile,
    updateProfile,
    updateAccountContact,
    setLanguage,
    setTheme,
    completeKycVerification,
    signInWithGoogle,
    enterDemoMode,
    logout,
    posts,
    stories,
    createPost,
    toggleLikePost,
    addCommentToPost,
    createStory,
    followingUids,
    followerUids,
    toggleFollow,
    relationships,
    incomingRelationshipRequests,
    outgoingRelationshipRequests,
    sendRelationshipRequest,
    acceptRelationshipRequest,
    removeRelationship,
    partyRooms,
    activeRoom,
    activeRoomSeats,
    activeRoomMembers,
    activeRoomMessages,
    minimizedRoomId,
    createPartyRoom,
    joinPartyRoom,
    leavePartyRoom,
    minimizePartyRoom,
    takePartySeat,
    leaveMyPartySeat,
    vacatePartySeat,
    toggleSeatLock,
    toggleMyMicMute,
    sendPartyMessage,
    sendPartyGift,
    updateActiveRoomSettings,
    closeActivePartyRoom,
    chatThreads,
    activeChatId,
    activeChatMessages,
    openChatThread,
    closeChatThread,
    startDirectChat,
    createGroupChat,
    sendChatMessage,
    totalUnreadChats,
    walletTransactions,
    submitRechargeRequest,
    submitWithdrawRequest,
    convertCoinsToDiamonds,
    resellerSendDiamonds,
    dailyCheckInRewardCoins: DAILY_CHECKIN_REWARD_COINS,
    claimDailyCheckIn,
    buySvgaFrame,
    equipSvgaFrame,
    upgradeSvipTier,
    notifications,
    unreadNotifCount,
    markAllNotificationsRead,
    toasts,
    showToast,
    appConfig,
    homeBanners,
    myRole,
    myRoles,
    isCEO,
    isOfficial,
    isGlobalPower,
    isCountrySuperAdmin,
    isCountryAdmin,
    staffCountry,
    canAccessAdminPanel,
    adminUsers,
    adminProfiles,
    adminWalletTxs,
    adminRooms,
    adminAdmins,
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
    adminGrantAdmin,
    adminRevokeAdmin,
    refreshAdminStats,
  };

  return <FimoContext.Provider value={value}>{children}</FimoContext.Provider>;
}

export function useFimo() {
  const ctx = useContext(FimoContext);
  if (!ctx) throw new Error('useFimo must be used inside FimoProvider');
  return ctx;
}
