export type FimoLanguage = 'en' | 'bn' | 'ar' | 'hi' | 'zh';
export type FimoTheme = 'dark' | 'light';
export type FimoPage =
  | 'home'
  | 'reels'
  | 'chat'
  | 'me'
  | 'partyRoom'
  | 'settings'
  | 'wallet'
  | 'shop'
  | 'svip'
  | 'kyc'
  | 'admin';
export type UserStatus = 'Online' | 'Busy' | 'Live' | 'Party' | 'Offline';
export type PartyCategory = 'chat' | 'music' | 'friends' | 'fun';
export type UserRole = 'user' | 'reseller' | 'admin' | 'super_admin' | 'official' | 'ceo';

export interface PublicProfile {
  uid: string;
  fimoId: string;
  displayName: string;
  bio: string;
  avatarUrl?: string;
  coverUrl?: string;
  avatarFrame?: string;
  svipLevel?: number;
  countryCode: string;
  showLocation: boolean;
  isSearchable: boolean;
  status: UserStatus;
  isVerified: boolean;
  isReseller?: boolean;
  role?: UserRole;
  roles?: UserRole[];
  assignedCountry?: string;
  hideTags?: boolean;
  followersCount: number;
  followingCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface UserPrivate {
  uid: string;
  fimoId: string;
  email?: string;
  phone?: string;
  tCoins: number;
  diamonds: number;
  kycVerified: boolean;
  kycVerifiedAt?: number;
  language: FimoLanguage;
  theme: FimoTheme;
  isSuspended?: boolean;
  isReseller?: boolean;
  role?: UserRole;
  roles?: UserRole[];
  assignedCountry?: string;
  hideTags?: boolean;
  countryCode?: string;
  ownedFrames?: string[];
  avatarFrame?: string;
  svipLevel?: number;
  lastDailyCheckInAtMs?: number;
  lastGiftReceiverUid?: string;
  lastResellReceiverUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface SocialComment {
  id: string;
  authorUid: string;
  authorName: string;
  text: string;
  createdAtMs: number;
}

export interface SocialPost {
  id: string;
  authorUid: string;
  authorFimoId: string;
  authorName: string;
  authorAvatar?: string;
  text: string;
  mediaType: 'none' | 'photo' | 'video' | 'voice';
  mediaUrl?: string;
  isReel: boolean;
  visibility: 'public' | 'friends';
  countryCode?: string;
  likesCount: number;
  commentsCount: number;
  likedByMe?: boolean;
  comments?: SocialComment[];
  createdAtMs: number;
}

export interface StoryItem {
  id: string;
  authorUid: string;
  authorName: string;
  text: string;
  mediaType: 'none' | 'photo';
  mediaUrl?: string;
  isActive: boolean;
  createdAtMs: number;
}

export interface PartySeat {
  seatIndex: number;
  occupantUid?: string;
  occupantName?: string;
  occupantAvatar?: string;
  occupantFrame?: string;
  isLocked: boolean;
  isMuted: boolean;
}

export interface PartyMember {
  uid: string;
  fimoId: string;
  displayName: string;
  avatarUrl?: string;
  role: 'Owner' | 'Admin' | 'Member';
  isMuted: boolean;
}

export interface PartyMessage {
  id: string;
  senderUid: string;
  senderName: string;
  text: string;
  msgType: 'text' | 'emoji' | 'gift' | 'game' | 'system';
  createdAtMs: number;
}

export interface PartyRoom {
  roomId: string;
  ownerUid: string;
  ownerFimoId: string;
  ownerName: string;
  name: string;
  category: PartyCategory;
  coverUrl?: string;
  description?: string;
  notice?: string;
  seatCount: number;
  hasPassword: boolean;
  passwordLocal?: string;
  isLocked: boolean;
  isMutedAll: boolean;
  countryCode?: string;
  memberCount: number;
  isActive: boolean;
  createdAtMs: number;
}

export interface ChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  text: string;
  mediaUrl?: string;
  createdAtMs: number;
}

export interface ChatThread {
  chatId: string;
  isGroup: boolean;
  name: string;
  description?: string;
  participantUids: string[];
  ownerUid: string;
  lastMessage: string;
  unreadCount: number;
  online?: boolean;
  countryCode?: string;
  updatedAtMs: number;
}

export interface WalletTransaction {
  id: string;
  uid: string;
  fimoId: string;
  type:
    | 'recharge'
    | 'withdraw'
    | 'convert'
    | 'gift'
    | 'gift_receive'
    | 'admin'
    | 'checkin'
    | 'resell'
    | 'resell_receive'
    | 'shop'
    | 'svip';
  amountDiamonds: number;
  amountCoins: number;
  amountBdt: number;
  provider?: string;
  accountNumber?: string;
  trxId?: string;
  status: 'pending' | 'completed' | 'rejected';
  note?: string;
  createdAtMs: number;
}

export interface AppConfig {
  merchantNumber: string;
  whatsappNumber: string;
  telegramHandle: string;
  supportEmail: string;
  diamondPricePer10k: number;
  coinPayoutPer10k: number;
  minWithdrawCoins: number;
  announcementText: string;
  announcementActive: boolean;
  maintenanceMode: boolean;
  updatedAtMs?: number;
}

export interface HomeBanner {
  bannerId: string;
  imageUrl: string;
  title?: string;
  subtitle?: string;
  isActive: boolean;
  order: number;
  createdByUid: string;
  createdAtMs: number;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  displayName: string;
  role?: 'admin' | 'super_admin' | 'official';
  roles?: Array<'admin' | 'super_admin' | 'official'>;
  assignedCountry?: string;
  addedByUid: string;
  createdAtMs?: number;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAtMs: number;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'info' | 'success' | 'error';
}

export type RelationshipType = 'cp' | 'brother' | 'sister';
export type RelationshipStatus = 'pending' | 'active';

export interface UserRelationship {
  relId: string;
  type: RelationshipType;
  status: RelationshipStatus;
  requesterUid: string;
  requesterFimoId?: string;
  requesterName?: string;
  targetUid: string;
  targetFimoId?: string;
  targetName?: string;
  participantUids: string[];
  note?: string;
  createdAtMs: number;
  updatedAtMs: number;
}
