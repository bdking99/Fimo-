import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  ChevronRight,
  Crown,
  Eye,
  EyeOff,
  Globe,
  HelpCircle,
  Info,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Moon,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  User,
  Wallet,
  X,
} from 'lucide-react';
import React, {useState} from 'react';
import {useFimo} from '../contexts/FimoContext';
import {
  FIMO_COUNTRY_CODES,
  FIMO_LANGUAGE_NAMES,
  FIMO_UI_COPY,
  fimoCountryFlag,
  fimoCountryName,
} from '../data/fimoData';
import type {FimoLanguage} from '../types/fimo';
import {PWAInstallButton} from './PWAInstallButton';
import {isGlobalLocationRole, ROLE_ORDER, RoleBadgeList, type StaffBadgeRole} from './RoleBadge';

export function SettingsSection() {
  const {
    goBack,
    navigateTo,
    userPrivate,
    myProfile,
    updateAccountContact,
    updateProfile,
    setLanguage,
    setTheme,
    signInWithGoogle,
    isFirebaseConnected,
    canAccessAdminPanel,
    isCEO,
    isOfficial,
    isCountrySuperAdmin,
    staffCountry,
    myRoles,
    ceoUpdateSecretTags,
    appConfig,
    adminWalletTxs,
    logout,
    showToast,
  } = useFimo();

  const pendingAdminRequests = adminWalletTxs.filter((t) => t.status === 'pending').length;

  const isLight = userPrivate.theme === 'light';
  const lang = userPrivate.language || 'en';
  const copy = FIMO_UI_COPY[lang];
  const isCeoTagsHidden = Boolean(userPrivate.hideTags ?? myProfile.hideTags);

  const [activePanel, setActivePanel] = useState<
    | null
    | 'ceoSecret'
    | 'account'
    | 'svip'
    | 'privacy'
    | 'notifications'
    | 'chat'
    | 'language'
    | 'faq'
    | 'support'
    | 'feedback'
    | 'about'
    | 'logoutConfirm'
    | 'deleteConfirm'
  >(null);

  const [secretRoles, setSecretRoles] = useState<StaffBadgeRole[]>(myRoles.length > 0 ? myRoles : ['ceo']);
  const [secretHideTags, setSecretHideTags] = useState<boolean>(isCeoTagsHidden);
  const [secretCountry, setSecretCountry] = useState<string>(
    (userPrivate.assignedCountry || myProfile.assignedCountry || myProfile.countryCode || 'BD').toUpperCase(),
  );
  const [savingSecret, setSavingSecret] = useState(false);

  const [emailInput, setEmailInput] = useState(userPrivate.email || '');
  const [phoneInput, setPhoneInput] = useState(userPrivate.phone || '');
  const [feedbackText, setFeedbackText] = useState('');
  const [notifSettings, setNotifSettings] = useState({
    partyInvites: true,
    directMessages: true,
    giftsAndWallet: true,
    soundVibration: true,
  });
  const [chatSettings, setChatSettings] = useState({
    readReceipts: true,
    autoDownloadMedia: true,
    allowStrangerMessages: true,
  });
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const faqItems = [
    {
      q: 'How do I recharge Diamonds on Fimo?',
      a: `Go to Wallet & Coins → Recharge Diamonds. Send Money via bKash, Nagad, or Rocket to ${appConfig.merchantNumber} and submit your Transaction ID (TrxID).`,
    },
    {
      q: 'How can I withdraw my earned T Coins?',
      a: `Open Wallet & Coins → Withdraw T Coins. You need at least ${appConfig.minWithdrawCoins.toLocaleString()} T Coins (10,000 T Coins = ${appConfig.coinPayoutPer10k} BDT) to request a payout to bKash, Nagad, or Rocket.`,
    },
    {
      q: 'How do I get the Blue Verified Badge?',
      a: 'Open Account Verification in Settings and complete the quick live camera KYC check. Your verified badge activates immediately.',
    },
    {
      q: 'How do I install Fimo as an Android app?',
      a: 'Tap "Install Fimo App" in Settings or use your Chrome menu (⋮) → Install app / Add to Home screen.',
    },
  ];

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateAccountContact({
      email: emailInput.trim(),
      phone: phoneInput.trim(),
    });
    setActivePanel(null);
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;
    setFeedbackText('');
    setActivePanel(null);
    showToast('আপনার মূল্যবান মতামতের জন্য ধন্যবাদ! টিম Fimo এটি পর্যালোচনা করবে।', 'success');
  };

  const handleDeleteLocalData = async () => {
    setActivePanel(null);
    localStorage.clear();
    await logout();
    showToast('স্থানীয় ক্যাশ মুছে ফেলা হয়েছে এবং সাইন আউট সম্পন্ন হয়েছে।', 'info');
  };

  return (
    <section
      aria-label="Fimo Settings"
      className={`min-h-screen pb-10 ${
        isLight ? 'bg-[#f1f5fb] text-slate-900' : 'bg-[#04142c] text-[#eef6ff]'
      }`}
    >
      {/* Top Bar */}
      <header
        className={`sticky top-0 z-30 flex items-center justify-between px-4 py-3 border-b backdrop-blur-md ${
          isLight
            ? 'bg-white/95 border-slate-200 text-slate-900'
            : 'bg-[#061c3d]/95 border-[#173f73] text-white'
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={goBack}
            aria-label="Back"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
              isLight ? 'bg-slate-100 hover:bg-slate-200' : 'bg-[#10305f] hover:bg-[#17417d]'
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-extrabold">{copy.settingsHead}</h1>
        </div>

        <button
          type="button"
          onClick={() => void setTheme(isLight ? 'dark' : 'light')}
          aria-label="Toggle theme"
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
            isLight
              ? 'bg-slate-100 border-slate-300 text-slate-800'
              : 'bg-[#10305f] border-[#255594] text-[#dbeafe]'
          }`}
        >
          {isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5 text-amber-300" />}
          <span>{isLight ? 'Dark' : 'Light'}</span>
        </button>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-4 space-y-5">
        {/* User Summary Card */}
        <div
          className={`rounded-2xl border p-4 flex items-center gap-3.5 shadow-sm ${
            isLight
              ? 'bg-white border-slate-200'
              : 'bg-gradient-to-br from-[#0c2b59] to-[#081d3e] border-[#1c4b85]'
          }`}
        >
          <div className="w-14 h-14 rounded-full overflow-hidden bg-[#1685f8] text-white font-extrabold text-xl flex items-center justify-center shrink-0 border-2 border-[#38a5ff]">
            {myProfile.avatarUrl ? (
              <img
                src={myProfile.avatarUrl}
                alt={myProfile.displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              myProfile.displayName.charAt(0).toUpperCase()
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-base font-extrabold truncate">{myProfile.displayName}</h2>
              {myProfile.isVerified && (
                <BadgeCheck className="w-4 h-4 text-[#1685f8] shrink-0" />
              )}
            </div>
            <p className="text-xs opacity-75">
              ID: <b>{myProfile.fimoId}</b> · 💎 {userPrivate.diamonds.toLocaleString()} · 🪙{' '}
              {userPrivate.tCoins.toLocaleString()}
            </p>
            <RoleBadgeList
              roles={myRoles}
              role={myProfile.role || userPrivate.role}
              isReseller={myProfile.isReseller || userPrivate.isReseller}
              fimoId={myProfile.fimoId}
              assignedCountry={myProfile.assignedCountry || userPrivate.assignedCountry}
              countryCode={myProfile.countryCode}
              hideTags={isCeoTagsHidden}
              size="xs"
              className="mt-1.5"
            />
            {!isFirebaseConnected && (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1685f8] text-white text-[11px] font-bold hover:opacity-95"
              >
                <span>Connect Google Account</span>
              </button>
            )}
          </div>
        </div>

        {/* Staff Control Center Shortcut (Visible to CEO, Official, Country Super Admin & Admin) */}
        {canAccessAdminPanel && (
          <button
            type="button"
            onClick={() => navigateTo('admin')}
            className="w-full rounded-2xl border p-4 flex items-center justify-between gap-3 shadow-sm transition bg-gradient-to-r from-[#0e3673] to-[#1a4f9c] border-[#38a5ff]/50 text-white"
          >
            <div className="flex items-center gap-3 text-left">
              <span className="w-10 h-10 rounded-xl bg-[#1685f8]/25 border border-[#38a5ff]/40 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-[#38a5ff]" />
              </span>
              <div>
                <b className="text-sm font-extrabold block">
                  {isCEO
                    ? 'CEO Control Panel'
                    : isOfficial
                      ? 'Official Control Panel (Global)'
                      : isCountrySuperAdmin
                        ? `Super Admin Control Panel (${staffCountry})`
                        : `Admin Control Panel (${staffCountry})`}
                </b>
                <small className="text-[11px] opacity-80 block">
                  ID: {myProfile.fimoId}
                  {isGlobalLocationRole(myRoles, myProfile.fimoId) ? ' · 🌐 Global' : ''} · Manage
                  users, roles &amp; settings
                </small>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {pendingAdminRequests > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold">
                  {pendingAdminRequests}
                </span>
              )}
              <ChevronRight className="w-4 h-4 opacity-70" />
            </div>
          </button>
        )}

        {/* CEO Secret Power Quick Control (Strictly CEO only) */}
        {isCEO && (
          <button
            type="button"
            onClick={() => {
              setSecretRoles(myRoles.length > 0 ? myRoles : ['ceo']);
              setSecretHideTags(isCeoTagsHidden);
              setSecretCountry(
                (
                  userPrivate.assignedCountry ||
                  myProfile.assignedCountry ||
                  myProfile.countryCode ||
                  'BD'
                ).toUpperCase(),
              );
              setActivePanel('ceoSecret');
            }}
            className="w-full rounded-2xl border p-3.5 flex items-center justify-between gap-3 shadow-sm transition bg-gradient-to-r from-[#23153c] via-[#1c1a49] to-[#0f2957] border-amber-400/40 text-white"
          >
            <div className="flex items-center gap-3 text-left">
              <span className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                {isCeoTagsHidden ? (
                  <EyeOff className="w-5 h-5 text-amber-300" />
                ) : (
                  <Sparkles className="w-5 h-5 text-amber-300" />
                )}
              </span>
              <div>
                <b className="text-sm font-extrabold block text-amber-200">
                  CEO Secret Power
                </b>
                <small className="text-[11px] opacity-85 block">
                  {isCeoTagsHidden
                    ? 'Stealth Mode ON — সব ট্যাগ Hidden (সব ক্ষমতা অক্ষুণ্ণ)'
                    : `নিজের আইডিতে ${myRoles.length}টি ট্যাগ · ট্যাগ এড বা Hide করুন`}
                </small>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-amber-300 shrink-0" />
          </button>
        )}

        {/* PROFILE & ACCOUNT */}
        <div>
          <p className="text-[11px] font-bold tracking-wider opacity-60 px-1 mb-2">
            {copy.settingsSections.profile}
          </p>
          <div
            className={`rounded-2xl border overflow-hidden divide-y ${
              isLight
                ? 'bg-white border-slate-200 divide-slate-100'
                : 'bg-[#0a234c] border-[#19447a] divide-[#133466]'
            }`}
          >
            <button type="button" onClick={() => navigateTo('me')} className="settings-row">
              <span className="settings-icon">
                <User className="w-5 h-5" />
              </span>
              <span className="settings-row-copy">
                <b>Edit Profile</b>
                <small>Update name, bio, photo &amp; country</small>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button
              type="button"
              onClick={() => {
                setEmailInput(userPrivate.email || '');
                setPhoneInput(userPrivate.phone || '');
                setActivePanel('account');
              }}
              className="settings-row"
            >
              <span className="settings-icon">
                <Mail className="w-5 h-5" />
              </span>
              <span className="settings-row-copy">
                <b>Account Settings</b>
                <small>
                  {userPrivate.email || userPrivate.phone || 'Manage email, phone & sign-in'}
                </small>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button type="button" onClick={() => navigateTo('kyc')} className="settings-row">
              <span className="settings-icon">
                <BadgeCheck className="w-5 h-5 text-[#38a5ff]" />
              </span>
              <span className="settings-row-copy">
                <b>Account Verification (KYC)</b>
                <small>
                  {userPrivate.kycVerified
                    ? 'Verified — Blue check active'
                    : 'Verify face via camera to get blue badge'}
                </small>
              </span>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                  userPrivate.kycVerified
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {userPrivate.kycVerified ? 'Verified' : 'Verify'}
              </span>
            </button>
          </div>
        </div>

        {/* WALLET & MEMBERSHIP */}
        <div>
          <p className="text-[11px] font-bold tracking-wider opacity-60 px-1 mb-2">
            {copy.settingsSections.wallet}
          </p>
          <div
            className={`rounded-2xl border overflow-hidden divide-y ${
              isLight
                ? 'bg-white border-slate-200 divide-slate-100'
                : 'bg-[#0a234c] border-[#19447a] divide-[#133466]'
            }`}
          >
            <button type="button" onClick={() => navigateTo('wallet')} className="settings-row">
              <span className="settings-icon">
                <Wallet className="w-5 h-5 text-amber-400" />
              </span>
              <span className="settings-row-copy">
                <b>Wallet &amp; Coins</b>
                <small>
                  Recharge Diamonds, withdraw or convert T Coins
                </small>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button type="button" onClick={() => setActivePanel('svip')} className="settings-row">
              <span className="settings-icon">
                <Crown className="w-5 h-5 text-yellow-400" />
              </span>
              <span className="settings-row-copy">
                <b>Fimo SVIP Membership</b>
                <small>Exclusive room frames, entry badges &amp; priority seats</small>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
          </div>
        </div>

        {/* PREFERENCES & PRIVACY */}
        <div>
          <p className="text-[11px] font-bold tracking-wider opacity-60 px-1 mb-2">
            {copy.settingsSections.preferences}
          </p>
          <div
            className={`rounded-2xl border overflow-hidden divide-y ${
              isLight
                ? 'bg-white border-slate-200 divide-slate-100'
                : 'bg-[#0a234c] border-[#19447a] divide-[#133466]'
            }`}
          >
            <button type="button" onClick={() => setActivePanel('privacy')} className="settings-row">
              <span className="settings-icon">
                <Lock className="w-5 h-5" />
              </span>
              <span className="settings-row-copy">
                <b>Privacy &amp; Security</b>
                <small>Profile discoverability &amp; location display</small>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button
              type="button"
              onClick={() => setActivePanel('notifications')}
              className="settings-row"
            >
              <span className="settings-icon">
                <Bell className="w-5 h-5" />
              </span>
              <span className="settings-row-copy">
                <b>Notification Settings</b>
                <small>Party invites, messages &amp; wallet alerts</small>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button type="button" onClick={() => setActivePanel('chat')} className="settings-row">
              <span className="settings-icon">
                <MessageSquare className="w-5 h-5" />
              </span>
              <span className="settings-row-copy">
                <b>Chat Settings</b>
                <small>Read receipts, media download &amp; message privacy</small>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button
              type="button"
              onClick={() => setActivePanel('language')}
              className="settings-row"
            >
              <span className="settings-icon">
                <Globe className="w-5 h-5" />
              </span>
              <span className="settings-row-copy">
                <b>Language</b>
                <small>{FIMO_LANGUAGE_NAMES[lang]}</small>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <PWAInstallButton variant="row" label={copy.installApp} />
          </div>
        </div>

        {/* HELP & INFORMATION */}
        <div>
          <p className="text-[11px] font-bold tracking-wider opacity-60 px-1 mb-2">
            {copy.settingsSections.support}
          </p>
          <div
            className={`rounded-2xl border overflow-hidden divide-y ${
              isLight
                ? 'bg-white border-slate-200 divide-slate-100'
                : 'bg-[#0a234c] border-[#19447a] divide-[#133466]'
            }`}
          >
            <button type="button" onClick={() => setActivePanel('faq')} className="settings-row">
              <span className="settings-icon">
                <HelpCircle className="w-5 h-5" />
              </span>
              <span className="settings-row-copy">
                <b>Help &amp; FAQ</b>
                <small>Common questions about wallet, KYC &amp; party rooms</small>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button type="button" onClick={() => setActivePanel('support')} className="settings-row">
              <span className="settings-icon">
                <Send className="w-5 h-5 text-emerald-400" />
              </span>
              <span className="settings-row-copy">
                <b>Contact Support</b>
                <small>
                  WhatsApp {appConfig.whatsappNumber} · Telegram {appConfig.telegramHandle}
                </small>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button
              type="button"
              onClick={() => setActivePanel('feedback')}
              className="settings-row"
            >
              <span className="settings-icon">
                <MessageSquare className="w-5 h-5" />
              </span>
              <span className="settings-row-copy">
                <b>Send Feedback</b>
                <small>Report a bug or suggest a new Fimo feature</small>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button type="button" onClick={() => setActivePanel('about')} className="settings-row">
              <span className="settings-icon">
                <Info className="w-5 h-5" />
              </span>
              <span className="settings-row-copy">
                <b>About Fimo</b>
                <small>Version 2.0 PWA · Terms &amp; Privacy Policy</small>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
          </div>
        </div>

        {/* ACCOUNT ACTIONS */}
        <div>
          <p className="text-[11px] font-bold tracking-wider opacity-60 px-1 mb-2">
            {copy.settingsSections.actions}
          </p>
          <div
            className={`rounded-2xl border overflow-hidden divide-y ${
              isLight
                ? 'bg-white border-slate-200 divide-slate-100'
                : 'bg-[#0a234c] border-[#19447a] divide-[#133466]'
            }`}
          >
            <button
              type="button"
              onClick={() => setActivePanel('logoutConfirm')}
              className="settings-row"
            >
              <span className="settings-icon text-amber-400">
                <LogOut className="w-5 h-5" />
              </span>
              <span className="settings-row-copy">
                <b>Log Out</b>
                <small>Sign out from this device</small>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>

            <button
              type="button"
              onClick={() => setActivePanel('deleteConfirm')}
              className="settings-row text-red-400"
            >
              <span className="settings-icon text-red-400">
                <Trash2 className="w-5 h-5" />
              </span>
              <span className="settings-row-copy">
                <b>Reset / Clear App Session</b>
                <small>Clear local cache and sign out safely</small>
              </span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
          </div>
        </div>
      </div>

      {/* Modal Panels */}
      {activePanel && (
        <div
          className="fixed inset-0 z-[10080] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActivePanel(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-[#285a94] bg-[#0a234c] text-white p-5 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold">
                {activePanel === 'ceoSecret' && 'CEO Secret Power'}
                {activePanel === 'account' && 'Account Settings'}
                {activePanel === 'svip' && 'Fimo SVIP Membership'}
                {activePanel === 'privacy' && 'Privacy & Security'}
                {activePanel === 'notifications' && 'Notification Settings'}
                {activePanel === 'chat' && 'Chat Settings'}
                {activePanel === 'language' && 'Select Language'}
                {activePanel === 'faq' && 'Help & FAQ'}
                {activePanel === 'support' && 'Official Fimo Support'}
                {activePanel === 'feedback' && 'Send Feedback'}
                {activePanel === 'about' && 'About Fimo'}
                {activePanel === 'logoutConfirm' && 'Confirm Log Out'}
                {activePanel === 'deleteConfirm' && 'Reset App Session'}
              </h3>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                className="p-1.5 rounded-lg bg-[#153a68]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activePanel === 'ceoSecret' && isCEO && (
              <div className="space-y-3.5 text-xs">
                <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-amber-200">
                      {secretHideTags ? 'Stealth Mode Active (সব ট্যাগ Hidden)' : 'Tags Visible on Profile'}
                    </span>
                    <span className="text-[11px] text-emerald-300 font-bold">Power 100% Active</span>
                  </div>
                  <div className="pt-1 flex items-center gap-2 flex-wrap">
                    <span className="opacity-70">Saved Tags:</span>
                    <RoleBadgeList
                      roles={secretRoles}
                      assignedCountry={secretCountry}
                      countryCode={myProfile.countryCode}
                      hideTags={false}
                      size="xs"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSecretRoles([...ROLE_ORDER])}
                    className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-extrabold"
                  >
                    সব ট্যাগ Add করুন
                  </button>
                  <button
                    type="button"
                    onClick={() => setSecretRoles(['ceo'])}
                    className="py-2 px-3 rounded-xl bg-[#133568] border border-[#2b5b9e] font-bold"
                  >
                    শুধু CEO
                  </button>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold opacity-80">নিজের আইডির ট্যাগ সিলেক্ট করুন:</p>
                  <div className="flex flex-wrap gap-2">
                    {ROLE_ORDER.map((r) => {
                      const active = secretRoles.includes(r);
                      const isCeoTag = r === 'ceo';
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
                          disabled={isCeoTag}
                          onClick={() => {
                            if (isCeoTag) return;
                            setSecretRoles((prev) => {
                              const next = prev.includes(r)
                                ? prev.filter((item) => item !== r)
                                : [...prev, r];
                              return ROLE_ORDER.filter((roleItem) => roleItem === 'ceo' || next.includes(roleItem));
                            });
                          }}
                          className={`px-3 py-1.5 rounded-xl border font-extrabold transition ${
                            active
                              ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                              : 'bg-[#071a38] border-[#244e86] text-[#9cb8dc]'
                          } ${isCeoTag ? 'opacity-90 cursor-default' : ''}`}
                        >
                          {active ? '✓ ' : '+ '}
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(secretRoles.includes('super_admin') || secretRoles.includes('admin')) && (
                  <label className="block text-xs text-[#bdd4ef]">
                    Super Admin / Admin Tag Country
                    <select
                      value={secretCountry}
                      onChange={(e) => setSecretCountry(e.target.value)}
                      className="mt-1 w-full rounded-xl bg-[#061836] border border-[#2d588a] px-3 py-2 text-xs text-white"
                    >
                      {FIMO_COUNTRY_CODES.map((c) => (
                        <option key={c} value={c}>
                          {fimoCountryFlag(c)} {fimoCountryName(c)} ({c})
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="flex items-center justify-between p-3 rounded-xl bg-[#102d59] border border-amber-400/30 cursor-pointer">
                  <span className="pr-2">
                    <b className="block text-sm text-amber-200">সব ট্যাগ Hidden রাখুন (Stealth Mode)</b>
                    <span className="opacity-80 text-[11px]">
                      Hide করলেও CEO, Global Panel এবং Reseller ডায়মন্ড ট্রান্সফার ক্ষমতা একবিন্দুও কমবে না।
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={secretHideTags}
                    onChange={(e) => setSecretHideTags(e.target.checked)}
                    className="w-4 h-4 accent-amber-400 shrink-0"
                  />
                </label>

                <button
                  type="button"
                  disabled={savingSecret}
                  onClick={async () => {
                    setSavingSecret(true);
                    try {
                      await ceoUpdateSecretTags({
                        roles: secretRoles,
                        hideTags: secretHideTags,
                        assignedCountry: secretCountry,
                      });
                      setActivePanel(null);
                    } finally {
                      setSavingSecret(false);
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-extrabold text-sm disabled:opacity-60"
                >
                  {savingSecret ? 'Saving...' : 'Save CEO Secret Settings'}
                </button>
              </div>
            )}

            {activePanel === 'account' && (
              <form onSubmit={handleSaveAccount} className="space-y-3">
                <label className="block text-xs text-[#bdd4ef]">
                  Contact Email
                  <input
                    type="email"
                    maxLength={160}
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full rounded-xl bg-[#061836] border border-[#2d588a] px-3 py-2.5 text-sm"
                  />
                </label>
                <label className="block text-xs text-[#bdd4ef]">
                  Phone Number
                  <input
                    type="tel"
                    maxLength={32}
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="+8801XXXXXXXXX"
                    className="mt-1 w-full rounded-xl bg-[#061836] border border-[#2d588a] px-3 py-2.5 text-sm"
                  />
                </label>
                <p className="text-[11px] text-[#9cb8dc] leading-relaxed">
                  Google Sign-In ব্যবহার করলে পাসওয়ার্ড ও সিকিউরিটি সরাসরি Google অ্যাকাউন্ট দ্বারা সুরক্ষিত থাকে।
                </p>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#1685f8] font-bold text-sm"
                >
                  Save Account Info
                </button>
              </form>
            )}

            {activePanel === 'svip' && (
              <div className="space-y-3 text-sm">
                <div className="rounded-xl bg-gradient-to-r from-amber-500/20 to-yellow-500/10 border border-amber-400/40 p-4 text-center">
                  <Crown className="w-10 h-10 text-yellow-400 mx-auto mb-2" />
                  <b className="text-base block">Fimo Royal SVIP</b>
                  <p className="text-xs text-[#fde68a] mt-1">
                    Golden Room Entrance · Custom Avatar Frame · Priority Mic Access
                  </p>
                </div>
                <p className="text-xs text-[#c3d9f5]">
                  SVIP আনলক করতে বা ডায়মন্ড প্যাকেজ নিতে ওয়ালেট থেকে ডায়মন্ড রিচার্জ করুন অথবা অফিসিয়াল সাপোর্টে যোগাযোগ করুন।
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActivePanel(null);
                    navigateTo('wallet');
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-extrabold text-sm"
                >
                  Open Wallet
                </button>
              </div>
            )}

            {activePanel === 'privacy' && (
              <div className="space-y-3 text-xs">
                <label className="flex items-center justify-between p-3 rounded-xl bg-[#102d59]">
                  <span>
                    <b className="block text-sm">Searchable Public Profile</b>
                    <span className="opacity-75">Allow others to find you by Fimo ID</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={myProfile.isSearchable}
                    onChange={(e) => void updateProfile({isSearchable: e.target.checked})}
                    className="w-4 h-4 accent-[#1685f8]"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-xl bg-[#102d59]">
                  <span>
                    <b className="block text-sm">Show Country Flag</b>
                    <span className="opacity-75">Display region flag on profile &amp; rooms</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={myProfile.showLocation}
                    onChange={(e) => void updateProfile({showLocation: e.target.checked})}
                    className="w-4 h-4 accent-[#1685f8]"
                  />
                </label>
              </div>
            )}

            {activePanel === 'notifications' && (
              <div className="space-y-2.5 text-xs">
                {(
                  [
                    ['partyInvites', 'Party Room Invites'],
                    ['directMessages', 'Direct & Group Messages'],
                    ['giftsAndWallet', 'Gifts & Wallet Updates'],
                    ['soundVibration', 'In-App Sound & Alerts'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#102d59]"
                  >
                    <b className="text-sm">{label}</b>
                    <input
                      type="checkbox"
                      checked={notifSettings[key]}
                      onChange={(e) =>
                        setNotifSettings((prev) => ({...prev, [key]: e.target.checked}))
                      }
                      className="w-4 h-4 accent-[#1685f8]"
                    />
                  </label>
                ))}
              </div>
            )}

            {activePanel === 'chat' && (
              <div className="space-y-2.5 text-xs">
                {(
                  [
                    ['readReceipts', 'Read Receipts'],
                    ['autoDownloadMedia', 'Auto-load Photos in Chat'],
                    ['allowStrangerMessages', 'Allow Messages from Community'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#102d59]"
                  >
                    <b className="text-sm">{label}</b>
                    <input
                      type="checkbox"
                      checked={chatSettings[key]}
                      onChange={(e) =>
                        setChatSettings((prev) => ({...prev, [key]: e.target.checked}))
                      }
                      className="w-4 h-4 accent-[#1685f8]"
                    />
                  </label>
                ))}
              </div>
            )}

            {activePanel === 'language' && (
              <div className="space-y-2">
                {(Object.keys(FIMO_LANGUAGE_NAMES) as FimoLanguage[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={async () => {
                      await setLanguage(code);
                      setActivePanel(null);
                      showToast(`Language set to ${FIMO_LANGUAGE_NAMES[code]}`, 'success');
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold border transition ${
                      lang === code
                        ? 'bg-[#1685f8] border-[#60b5ff] text-white'
                        : 'bg-[#102d59] border-[#1f4b86] text-[#d5e7fc]'
                    }`}
                  >
                    <span>{FIMO_LANGUAGE_NAMES[code]}</span>
                    {lang === code && <span>✓</span>}
                  </button>
                ))}
              </div>
            )}

            {activePanel === 'faq' && (
              <div className="space-y-2">
                {faqItems.map((item, idx) => (
                  <div key={item.q} className="rounded-xl bg-[#102d59] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(openFaqIdx === idx ? null : idx)}
                      className="w-full text-left px-3.5 py-3 text-xs font-bold flex items-center justify-between"
                    >
                      <span>{item.q}</span>
                      <span>{openFaqIdx === idx ? '−' : '+'}</span>
                    </button>
                    {openFaqIdx === idx && (
                      <p className="px-3.5 pb-3 text-xs text-[#bdd4ef] leading-relaxed">
                        {item.a}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {activePanel === 'support' && (
              <div className="space-y-2.5 text-sm">
                <a
                  href={`https://wa.me/${appConfig.whatsappNumber.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="block w-full p-3.5 rounded-xl bg-emerald-600/20 border border-emerald-500/40 font-bold text-emerald-200 hover:bg-emerald-600/30"
                >
                  💬 WhatsApp Support: {appConfig.whatsappNumber}
                </a>
                <a
                  href={`https://t.me/${appConfig.telegramHandle.replace(/^@/, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="block w-full p-3.5 rounded-xl bg-sky-600/20 border border-sky-500/40 font-bold text-sky-200 hover:bg-sky-600/30"
                >
                  ✈️ Telegram: {appConfig.telegramHandle}
                </a>
                <a
                  href={`mailto:${appConfig.supportEmail}`}
                  className="block w-full p-3.5 rounded-xl bg-[#113366] border border-[#295a96] font-bold text-white hover:bg-[#174384]"
                >
                  📧 Email: {appConfig.supportEmail}
                </a>
              </div>
            )}

            {activePanel === 'feedback' && (
              <form onSubmit={handleFeedbackSubmit} className="space-y-3">
                <textarea
                  rows={4}
                  maxLength={500}
                  required
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="আপনার মতামত বা সমস্যার বিবরণ লিখুন..."
                  className="w-full rounded-xl bg-[#061836] border border-[#2d588a] p-3 text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#1685f8] font-bold text-sm"
                >
                  Submit Feedback
                </button>
              </form>
            )}

            {activePanel === 'about' && (
              <div className="space-y-3 text-xs text-[#cde1fa] leading-relaxed">
                <div className="flex items-center gap-3">
                  <img
                    src="/fimo-logo.png"
                    alt="Fimo"
                    className="w-12 h-12 rounded-2xl object-cover"
                  />
                  <div>
                    <b className="text-base text-white block">Fimo Live &amp; Party</b>
                    <span>Android/iOS Installable PWA · Firebase Cloud Sync</span>
                  </div>
                </div>
                <p>
                  Fimo হল লাইভ ভয়েস পার্টি রুম, রিলস, স্টোরিজ এবং সরাসরি চ্যাটের জন্য একটি আধুনিক সোশ্যাল প্ল্যাটফর্ম।
                </p>
                <p className="opacity-75">
                  Official Support: Fimolive.bd@gmail.com · Merchant: 01733933999
                </p>
              </div>
            )}

            {activePanel === 'logoutConfirm' && (
              <div className="space-y-4">
                <p className="text-xs text-[#cde1fa]">
                  আপনি কি নিশ্চিতভাবে এই ডিভাইস থেকে Fimo অ্যাকাউন্ট লগআউট করতে চান?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActivePanel(null)}
                    className="flex-1 py-2.5 rounded-xl bg-[#163666] text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActivePanel(null);
                      void logout();
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold"
                  >
                    Log Out
                  </button>
                </div>
              </div>
            )}

            {activePanel === 'deleteConfirm' && (
              <div className="space-y-4">
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-500/15 border border-red-500/35 text-xs text-red-200">
                  <ShieldAlert className="w-5 h-5 shrink-0 text-red-400" />
                  <span>
                    এটি এই ব্রাউজারে সংরক্ষিত স্থানীয় প্রিভিউ ক্যাশ মুছে দেবে এবং আপনাকে লগআউট করবে।
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActivePanel(null)}
                    className="flex-1 py-2.5 rounded-xl bg-[#163666] text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteLocalData()}
                    className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-xs font-extrabold"
                  >
                    Reset &amp; Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
