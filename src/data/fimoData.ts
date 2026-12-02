import type {
  AppNotification,
  ChatMessage,
  ChatThread,
  FimoLanguage,
  PartyRoom,
  PublicProfile,
  SocialPost,
  StoryItem,
} from '../types/fimo';

export const FIMO_LANGUAGE_NAMES: Record<FimoLanguage, string> = {
  en: 'English',
  bn: 'বাংলা',
  ar: 'العربية',
  hi: 'हिन्दी',
  zh: '中文',
};

export const FIMO_COUNTRY_CODES = [
  'BD', 'PK', 'AE', 'IN', 'SA', 'MY', 'SG', 'US', 'GB', 'CA',
  'QA', 'KW', 'OM', 'BH', 'ID', 'TR', 'EG', 'DE', 'FR', 'AU',
];

export function detectCountryCodeFromLocale(): string {
  const locale = typeof navigator !== 'undefined' ? navigator.language || 'en-BD' : 'en-BD';
  const match = locale.match(/[-_]([A-Z]{2})$/i);
  if (match) return match[1].toUpperCase();
  if (locale.toLowerCase().startsWith('bn')) return 'BD';
  return 'BD';
}

export function fimoCountryFlag(code: string): string {
  const clean = String(code || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(clean)) return '🌐';
  return String.fromCodePoint(...[...clean].map((c) => 127397 + c.charCodeAt(0)));
}

export function fimoCountryName(code: string): string {
  try {
    const lang = typeof navigator !== 'undefined' ? navigator.language || 'en' : 'en';
    return new Intl.DisplayNames([lang], {type: 'region'}).of(code) || code;
  } catch {
    return code || 'Global';
  }
}

export const PARTY_GIFTS = [
  {name: 'Rose', diamonds: 100, coins: 100, emoji: '🌹'},
  {name: 'Heart', diamonds: 300, coins: 300, emoji: '💖'},
  {name: 'Crown', diamonds: 1000, coins: 1000, emoji: '👑'},
  {name: 'Diamond', diamonds: 2500, coins: 2500, emoji: '💎'},
  {name: 'Rocket', diamonds: 5000, coins: 5000, emoji: '🚀'},
  {name: 'Castle', diamonds: 10000, coins: 10000, emoji: '🏰'},
];

export const PARTY_REACTION_EMOJIS = [
  '😊', '😂', '😍', '🥰', '😘', '👍', '❤️', '🎉', '🔥', '👏', '🥳', '💎',
];

export const WALLET_MERCHANT_NUMBER = '01733933999';
export const WALLET_DIAMOND_PRESETS = [10000, 50000, 100000, 500000, 1000000, 3000000];
export const WALLET_COIN_PRESETS = [10000, 50000, 100000, 250000, 500000];

export const FIMO_UI_COPY: Record<
  FimoLanguage,
  {
    homeTabs: {join: string; popular: string; game: string; latest: string};
    nav: {home: string; reels: string; chat: string; me: string};
    settingsHead: string;
    settingsSections: {
      profile: string;
      wallet: string;
      preferences: string;
      support: string;
      actions: string;
    };
    offlineText: string;
    installApp: string;
  }
> = {
  en: {
    homeTabs: {join: 'Join', popular: 'Popular', game: 'Game', latest: 'Latest'},
    nav: {home: 'Home', reels: 'Moment', chat: 'Chat', me: 'Me'},
    settingsHead: 'Settings',
    settingsSections: {
      profile: 'PROFILE & ACCOUNT',
      wallet: 'WALLET & MEMBERSHIP',
      preferences: 'PREFERENCES & PRIVACY',
      support: 'HELP & INFORMATION',
      actions: 'ACCOUNT ACTIONS',
    },
    offlineText: 'You are offline — cached content is available',
    installApp: 'Install Fimo App',
  },
  bn: {
    homeTabs: {join: 'জয়েন', popular: 'পপুলার', game: 'গেম', latest: 'লেটেস্ট'},
    nav: {home: 'হোম', reels: 'মোমেন্ট', chat: 'চ্যাট', me: 'প্রোফাইল'},
    settingsHead: 'সেটিংস',
    settingsSections: {
      profile: 'প্রোফাইল ও অ্যাকাউন্ট',
      wallet: 'ওয়ালেট ও মেম্বারশিপ',
      preferences: 'পছন্দ ও প্রাইভেসি',
      support: 'সাহায্য ও তথ্য',
      actions: 'অ্যাকাউন্ট অ্যাকশন',
    },
    offlineText: 'আপনি অফলাইনে আছেন — সংরক্ষিত কনটেন্ট দেখা যাচ্ছে',
    installApp: 'Fimo অ্যাপ ইনস্টল করুন',
  },
  ar: {
    homeTabs: {join: 'انضمام', popular: 'شائع', game: 'ألعاب', latest: 'الأحدث'},
    nav: {home: 'الرئيسية', reels: 'اللحظات', chat: 'دردشة', me: 'أنا'},
    settingsHead: 'الإعدادات',
    settingsSections: {
      profile: 'الحساب والملف الشخصي',
      wallet: 'المحفظة والعضوية',
      preferences: 'التفضيلات والخصوصية',
      support: 'المساعدة والمعلومات',
      actions: 'إجراءات الحساب',
    },
    offlineText: 'أنت غير متصل — المحتوى المخزن متاح',
    installApp: 'تثبيت تطبيق Fimo',
  },
  hi: {
    homeTabs: {join: 'जॉइन', popular: 'पॉपुलर', game: 'गेम', latest: 'लेटेस्ट'},
    nav: {home: 'होम', reels: 'मोमेंट', chat: 'चैट', me: 'प्रोफ़ाइल'},
    settingsHead: 'सेटिंग्स',
    settingsSections: {
      profile: 'प्रोफ़ाइल और अकाउंट',
      wallet: 'वॉलेट और मेंबरशिप',
      preferences: 'पसंद और प्राइवेसी',
      support: 'सहायता और जानकारी',
      actions: 'अकाउंट एक्शन',
    },
    offlineText: 'आप ऑफ़लाइन हैं — सेव किया गया कंटेंट उपलब्ध है',
    installApp: 'Fimo ऐप इंस्टॉल करें',
  },
  zh: {
    homeTabs: {join: '加入', popular: '热门', game: '游戏', latest: '最新'},
    nav: {home: '首页', reels: '动态', chat: '聊天', me: '我的'},
    settingsHead: '设置',
    settingsSections: {
      profile: '资料与账号',
      wallet: '钱包与会员',
      preferences: '偏好与隐私',
      support: '帮助与信息',
      actions: '账号操作',
    },
    offlineText: '当前处于离线状态 — 已加载缓存内容',
    installApp: '安装 Fimo 应用',
  },
};

export function matchesExactIdOrText(
  rawQuery: string,
  fields: {
    fimoId?: string;
    displayName?: string;
    email?: string;
    uid?: string;
    extraExact?: Array<string | undefined>;
  },
): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const isNumericIdQuery = /^\d+$/.test(q);
  const id = (fields.fimoId || '').trim().toLowerCase();
  if (isNumericIdQuery) {
    if (id === q) return true;
    if (fields.extraExact?.some((v) => (v || '').trim().toLowerCase() === q)) return true;
    return false;
  }
  return (
    id === q ||
    (fields.displayName || '').toLowerCase().includes(q) ||
    (fields.email || '').toLowerCase().includes(q) ||
    (fields.uid || '').toLowerCase() === q ||
    Boolean(fields.extraExact?.some((v) => (v || '').toLowerCase().includes(q)))
  );
}

export const SEED_PUBLIC_PROFILES: PublicProfile[] = [];
export const SEED_PARTY_ROOMS: PartyRoom[] = [];
export const SEED_POSTS: SocialPost[] = [];
export const SEED_STORIES: StoryItem[] = [];
export const SEED_CHAT_THREADS: ChatThread[] = [];
export const SEED_CHAT_MESSAGES: Record<string, ChatMessage[]> = {};

export const SEED_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'n1',
    title: 'Welcome to Fimo',
    body: 'Install Fimo to your home screen for instant voice rooms and chat.',
    isRead: false,
    createdAtMs: Date.now() - 120_000,
  },
  {
    id: 'n2',
    title: 'Official Support',
    body: 'Need diamond recharge or account help? Contact WhatsApp +8801733933999.',
    isRead: false,
    createdAtMs: Date.now() - 3600_000,
  },
  {
    id: 'n3',
    title: 'Account Verification',
    body: 'Complete quick camera KYC in Settings to unlock your blue verified badge.',
    isRead: true,
    createdAtMs: Date.now() - 86400_000,
  },
];
