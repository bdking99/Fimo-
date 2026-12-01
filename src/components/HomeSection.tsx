import {
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Crown,
  Gamepad2,
  Gift,
  Heart,
  Home,
  Lock,
  Megaphone,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import React, {useEffect, useMemo, useState} from 'react';
import {useFimo} from '../contexts/FimoContext';
import {FIMO_UI_COPY, fimoCountryFlag, matchesExactIdOrText} from '../data/fimoData';
import type {PartyCategory, PartyRoom} from '../types/fimo';
import {formatRelativeTime} from '../utils/imageCompress';
import {CreatePartyRoomModal} from './CreatePartyRoomModal';
import {PWAInstallButton} from './PWAInstallButton';
import {isGlobalLocationRole, resolveUserRoles} from './RoleBadge';

export function HomeSection() {
  const {
    myProfile,
    userPrivate,
    partyRooms,
    joinPartyRoom,
    posts,
    toggleLikePost,
    addCommentToPost,
    createPost,
    publicProfiles,
    visitUserProfile,
    notifications,
    unreadNotifCount,
    markAllNotificationsRead,
    canAccessAdminPanel,
    appConfig,
    homeBanners,
    dailyCheckInRewardCoins,
    claimDailyCheckIn,
    navigateTo,
    showToast,
  } = useFimo();

  const [homeTab, setHomeTab] = useState<'join' | 'popular' | 'game' | 'latest'>('popular');
  const [countryFilter, setCountryFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'all' | PartyCategory>('all');
  const [bannerIndex, setBannerIndex] = useState(0);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchKind, setSearchKind] = useState<'all' | 'users' | 'rooms' | 'posts'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifs, setShowNotifs] = useState(false);
  const [showDailyCheckIn, setShowDailyCheckIn] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all');
  const [featureModal, setFeatureModal] = useState<'ranking' | 'events' | null>(null);
  const [passwordRoom, setPasswordRoom] = useState<PartyRoom | null>(null);
  const [roomPassInput, setRoomPassInput] = useState('');
  const [quickPostText, setQuickPostText] = useState('');
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [gameChoice, setGameChoice] = useState<string | null>(null);
  const [gameResult, setGameResult] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [claimingCheckIn, setClaimingCheckIn] = useState(false);

  const copy = FIMO_UI_COPY[userPrivate.language || 'en'];
  const isLight = userPrivate.theme === 'light';

  const checkInCooldownMs = 24 * 60 * 60 * 1000;
  const nextCheckInAtMs = (userPrivate.lastDailyCheckInAtMs ?? 0) + checkInCooldownMs;
  const remainingCheckInMs = Math.max(0, nextCheckInAtMs - nowMs);
  const canClaimCheckIn = !userPrivate.lastDailyCheckInAtMs || remainingCheckInMs === 0;

  useEffect(() => {
    if (canClaimCheckIn) return;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [canClaimCheckIn]);

  const formatCheckInCountdown = (ms: number) => {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
  };

  const handleDailyCheckIn = async () => {
    if (!canClaimCheckIn || claimingCheckIn) return;
    setClaimingCheckIn(true);
    try {
      const ok = await claimDailyCheckIn();
      if (ok) {
        setNowMs(Date.now());
      }
    } finally {
      setClaimingCheckIn(false);
    }
  };

  const activeBannerCount = homeBanners.length > 0 ? homeBanners.length : 3;

  useEffect(() => {
    setBannerIndex((prev) => (prev >= activeBannerCount ? 0 : prev));
  }, [activeBannerCount]);

  useEffect(() => {
    if (activeBannerCount <= 1) return;
    const timer = setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % activeBannerCount);
    }, 3800);
    return () => clearInterval(timer);
  }, [activeBannerCount]);

  const filteredRooms = useMemo(() => {
    return partyRooms.filter((r) => {
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (countryFilter !== 'ALL' && (r.countryCode || 'BD') !== countryFilter) return false;
      return true;
    });
  }, [partyRooms, categoryFilter, countryFilter]);

  const myRooms = useMemo(
    () => partyRooms.filter((r) => r.ownerUid === myProfile.uid),
    [partyRooms, myProfile.uid],
  );

  const handleEnterRoom = (room: PartyRoom) => {
    if (room.hasPassword && room.ownerUid !== myProfile.uid) {
      setPasswordRoom(room);
      setRoomPassInput('');
      return;
    }
    void joinPartyRoom(room);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordRoom) return;
    if (passwordRoom.passwordLocal && roomPassInput !== passwordRoom.passwordLocal) {
      showToast('ভুল রুম পাসওয়ার্ড।', 'error');
      return;
    }
    const target = passwordRoom;
    setPasswordRoom(null);
    void joinPartyRoom(target);
  };

  const handleQuickPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPostText.trim()) return;
    await createPost({text: quickPostText, mediaType: 'none'});
    setQuickPostText('');
  };

  const playMiniGame = (pick: 'Rock' | 'Paper' | 'Scissors') => {
    const opts = ['Rock', 'Paper', 'Scissors'] as const;
    const cpu = opts[Math.floor(Math.random() * opts.length)];
    let res = 'Draw 🤝';
    if (
      (pick === 'Rock' && cpu === 'Scissors') ||
      (pick === 'Paper' && cpu === 'Rock') ||
      (pick === 'Scissors' && cpu === 'Paper')
    ) {
      res = 'You Win 🎉';
    } else if (pick !== cpu) {
      res = 'Fimo Bot Wins';
    }
    setGameChoice(`${pick} vs ${cpu}`);
    setGameResult(res);
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const isNumericIdQuery = /^\d+$/.test(q);
    const users = publicProfiles.filter((u) =>
      matchesExactIdOrText(searchQuery, {
        fimoId: u.fimoId,
        displayName: u.displayName,
      }),
    );
    const rooms = partyRooms.filter(
      (r) =>
        !q ||
        (isNumericIdQuery
          ? r.roomId.toLowerCase() === q || r.ownerFimoId.toLowerCase() === q
          : r.name.toLowerCase().includes(q) ||
            r.roomId.toLowerCase().includes(q) ||
            r.ownerName.toLowerCase().includes(q)),
    );
    const matchedPosts = posts.filter(
      (p) =>
        !q ||
        (isNumericIdQuery
          ? p.authorFimoId.toLowerCase() === q
          : p.text.toLowerCase().includes(q) || p.authorName.toLowerCase().includes(q)),
    );
    return {users, rooms, matchedPosts};
  }, [searchQuery, publicProfiles, partyRooms, posts]);

  const banners = [
    {
      title: 'ROOM SUPPORT',
      sub: '24/7 Official WhatsApp & Telegram Help',
      gradient: 'from-[#0d3c99] via-[#1c64dc] to-[#5621c4]',
    },
    {
      title: 'WELCOME TO FIMO',
      sub: 'Voice calls, chat & live party rooms',
      gradient: 'from-[#094e87] via-[#0c8ce0] to-[#3234b8]',
    },
    {
      title: 'COMMUNITY EVENTS',
      sub: 'Host a room & earn T Coins from gifts',
      gradient: 'from-[#391478] via-[#7c22d4] to-[#d92678]',
    },
  ];

  const visibleNotifs =
    notifFilter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <section className="pb-24">
      {/* Sticky Explore Toolbar */}
      <div
        className={`sticky top-0 z-30 px-4 py-2.5 flex items-center justify-between gap-2 border-b ${
          isLight
            ? 'bg-gradient-to-r from-[#166be8] to-[#3454d1] border-blue-700/20 text-white'
            : 'bg-[#08275d]/95 border-[#164b91] text-white'
        } backdrop-blur-md`}
      >
        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
          {(['join', 'popular', 'game', 'latest'] as const).map((tabKey) => (
            <button
              key={tabKey}
              type="button"
              onClick={() => setHomeTab(tabKey)}
              className={`py-1 text-sm whitespace-nowrap transition border-b-2 ${
                homeTab === tabKey
                  ? 'font-extrabold border-[#38a5ff] text-white scale-105'
                  : 'border-transparent text-blue-100/75 font-medium'
              }`}
            >
              {copy.homeTabs[tabKey]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton variant="pill" label={copy.installApp} />
          {canAccessAdminPanel && (
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              aria-label="Admin Panel"
              className="w-9 h-9 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shadow hover:opacity-95 transition"
            >
              <ShieldCheck className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowSearchModal(true)}
            aria-label="Search"
            className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowDailyCheckIn(true)}
            aria-label="Daily Check-In"
            title={
              canClaimCheckIn
                ? `Daily Check-In (+${dailyCheckInRewardCoins} T Coins)`
                : `Next Check-In in ${formatCheckInCountdown(remainingCheckInMs)}`
            }
            className={`relative w-9 h-9 rounded-full flex items-center justify-center transition ${
              canClaimCheckIn
                ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-md hover:brightness-105'
                : 'bg-white/10 text-amber-300 hover:bg-white/20'
            }`}
          >
            {canClaimCheckIn ? <Gift className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            {canClaimCheckIn && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#08275d] animate-pulse" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowNotifs(true)}
            aria-label="Notifications"
            className="relative w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#ef4444] text-[10px] font-bold flex items-center justify-center">
                {unreadNotifCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowCreateRoom(true)}
            aria-label="Create Room"
            className="w-9 h-9 rounded-full bg-[#1685f8] flex items-center justify-center shadow hover:opacity-95 transition"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="px-4 pt-4 max-w-2xl mx-auto space-y-4">
        {appConfig.announcementActive && appConfig.announcementText && (
          <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-500/20 to-[#1685f8]/20 px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-semibold">
            <Megaphone className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="leading-relaxed">{appConfig.announcementText}</span>
          </div>
        )}

        {/* JOIN TAB */}
        {homeTab === 'join' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">My &amp; Joined Rooms</h2>
              <button
                type="button"
                onClick={() => setShowCreateRoom(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1685f8] text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" /> Create Room
              </button>
            </div>
            {myRooms.length === 0 ? (
              <div
                className={`rounded-2xl border p-6 text-center ${
                  isLight
                    ? 'bg-white border-slate-200 text-slate-600'
                    : 'bg-[#0a2858] border-[#194783] text-[#c8dcf5]'
                }`}
              >
                <p className="text-sm mb-3">আপনার নিজস্ব কোনো Party Room এখনো তৈরি করা হয়নি।</p>
                <button
                  type="button"
                  onClick={() => setShowCreateRoom(true)}
                  className="px-4 py-2 rounded-xl bg-[#1685f8] text-white text-xs font-bold"
                >
                  ＋ Create Your First Room
                </button>
              </div>
            ) : (
              myRooms.map((room) => (
                <div
                  key={room.roomId}
                  onClick={() => handleEnterRoom(room)}
                  className={`flex items-center gap-3 p-3 rounded-2xl border cursor-pointer ${
                    isLight
                      ? 'bg-white border-slate-200'
                      : 'bg-[#0a2858] border-[#194783]'
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#286bb0] to-[#5c3ca0] overflow-hidden flex items-center justify-center text-white font-bold shrink-0">
                    {room.coverUrl ? (
                      <img src={room.coverUrl} alt={room.name} className="w-full h-full object-cover" />
                    ) : (
                      '🎙️'
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm truncate">{room.name}</div>
                    <div className="text-xs opacity-75">
                      {room.seatCount} seats · {room.memberCount} online
                    </div>
                  </div>
                  <span className="px-3 py-1.5 rounded-xl bg-[#1685f8] text-white text-xs font-bold">
                    Enter
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {/* POPULAR TAB */}
        {homeTab === 'popular' && (
          <>
            {/* Promo Banner Slider */}
            {homeBanners.length > 0 ? (
              (() => {
                const safeIdx = bannerIndex % homeBanners.length;
                const currentBanner = homeBanners[safeIdx];
                return (
                  <div className="relative rounded-2xl overflow-hidden bg-[#0a234c] shadow-lg border border-white/10">
                    <div className="relative w-full h-40 sm:h-48">
                      <img
                        src={currentBanner.imageUrl}
                        alt={currentBanner.title || `Fimo Banner ${safeIdx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {(currentBanner.title || currentBanner.subtitle) && (
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4 pt-8 text-white">
                          {currentBanner.title && (
                            <h2 className="text-base sm:text-lg font-extrabold tracking-tight leading-tight">
                              {currentBanner.title}
                            </h2>
                          )}
                          {currentBanner.subtitle && (
                            <p className="text-xs text-blue-100/90 mt-0.5 line-clamp-1">
                              {currentBanner.subtitle}
                            </p>
                          )}
                        </div>
                      )}

                      {homeBanners.length > 1 && (
                        <>
                          <button
                            type="button"
                            aria-label="Previous banner"
                            onClick={() =>
                              setBannerIndex(
                                (prev) => (prev - 1 + homeBanners.length) % homeBanners.length,
                              )
                            }
                            className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/45 text-white flex items-center justify-center backdrop-blur-sm hover:bg-black/65 transition"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Next banner"
                            onClick={() =>
                              setBannerIndex((prev) => (prev + 1) % homeBanners.length)
                            }
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/45 text-white flex items-center justify-center backdrop-blur-sm hover:bg-black/65 transition"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                          <div className="absolute bottom-2.5 right-3 flex gap-1.5">
                            {homeBanners.map((b, i) => (
                              <button
                                key={b.bannerId}
                                type="button"
                                aria-label={`Banner ${i + 1}`}
                                onClick={() => setBannerIndex(i)}
                                className={`h-1.5 rounded-full transition-all ${
                                  safeIdx === i ? 'w-5 bg-white' : 'w-2 bg-white/45'
                                }`}
                              />
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })()
            ) : (
              <div
                className={`relative rounded-2xl overflow-hidden bg-gradient-to-r ${banners[bannerIndex % banners.length].gradient} p-5 text-white shadow-lg`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold tracking-wider mb-2">
                      FIMO OFFICIAL
                    </span>
                    <h2 className="text-xl font-extrabold tracking-tight">
                      {banners[bannerIndex % banners.length].title}
                    </h2>
                    <p className="text-xs text-blue-100 mt-1">
                      {banners[bannerIndex % banners.length].sub}
                    </p>
                  </div>
                  <Sparkles className="w-10 h-10 text-cyan-200/80 shrink-0" />
                </div>
                <div className="flex gap-1.5 mt-4">
                  {[0, 1, 2].map((i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={`Banner ${i + 1}`}
                      onClick={() => setBannerIndex(i)}
                      className={`h-1.5 rounded-full transition-all ${
                        bannerIndex % banners.length === i ? 'w-5 bg-white' : 'w-2 bg-white/40'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Ranking & Events Quick Cards */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFeatureModal('ranking')}
                className="rounded-2xl p-4 text-left bg-gradient-to-br from-[#f59e0b] to-[#d97706] text-white shadow-md flex items-center justify-between active:scale-[0.99] transition"
              >
                <div>
                  <b className="block text-sm font-extrabold">Ranking List</b>
                  <span className="text-[11px] opacity-90">Top Hosts &amp; Gifters</span>
                </div>
                <Crown className="w-7 h-7 text-yellow-100" />
              </button>
              <button
                type="button"
                onClick={() => setFeatureModal('events')}
                className="rounded-2xl p-4 text-left bg-gradient-to-br from-[#ec4899] to-[#8b5cf6] text-white shadow-md flex items-center justify-between active:scale-[0.99] transition"
              >
                <div>
                  <b className="block text-sm font-extrabold">Events</b>
                  <span className="text-[11px] opacity-90">Weekly Rewards</span>
                </div>
                <Sparkles className="w-7 h-7 text-pink-100" />
              </button>
            </div>

            {/* Country Filter Chips */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
              {[
                {code: 'ALL', label: '🌐 All'},
                {code: 'BD', label: '🇧🇩 Bangladesh'},
                {code: 'PK', label: '🇵🇰 Pakistan'},
                {code: 'AE', label: '🇦🇪 UAE'},
                {code: 'IN', label: '🇮🇳 India'},
              ].map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setCountryFilter(c.code)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                    countryFilter === c.code
                      ? 'bg-[#1685f8] border-[#1685f8] text-white'
                      : isLight
                        ? 'bg-white border-slate-200 text-slate-700'
                        : 'bg-[#0b2a55] border-[#204878] text-[#c8dcf5]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </>
        )}

        {/* GAME TAB */}
        {homeTab === 'game' && (
          <div
            className={`rounded-2xl border p-5 ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#0a2858] border-[#194783]'
            }`}
          >
            <div className="flex items-center gap-2 mb-3">
              <Gamepad2 className="w-5 h-5 text-[#38a5ff]" />
              <h2 className="text-base font-bold">Fimo Quick Games</h2>
            </div>
            <p className="text-xs opacity-80 mb-4">
              Play Rock-Paper-Scissors right here or join a Party Room to play with friends!
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {(['Rock', 'Paper', 'Scissors'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => playMiniGame(opt)}
                  className="py-3 rounded-xl bg-gradient-to-b from-[#1685f8] to-[#125ec0] text-white font-bold text-sm active:scale-95 transition"
                >
                  {opt === 'Rock' ? '✊ Rock' : opt === 'Paper' ? '✋ Paper' : '✌️ Scissors'}
                </button>
              ))}
            </div>
            {gameResult && (
              <div className="mt-4 rounded-xl bg-[#071a38] text-white p-3 text-center">
                <div className="text-xs text-[#9bb9dc]">{gameChoice}</div>
                <div className="text-base font-extrabold text-[#38a5ff] mt-0.5">{gameResult}</div>
              </div>
            )}
          </div>
        )}

        {/* LIVE PARTY ROOMS SECTION (visible on Popular & Join) */}
        {(homeTab === 'popular' || homeTab === 'latest') && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold flex items-center gap-2">
                <span>🔥 Live Party Rooms</span>
                <span className="text-xs font-normal opacity-75">({filteredRooms.length})</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateRoom(true)}
                className="text-xs font-bold text-[#38a5ff]"
              >
                ＋ Create Room
              </button>
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {(['all', 'chat', 'music', 'friends', 'fun'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border ${
                    categoryFilter === cat
                      ? 'bg-[#174a83] border-[#38a5ff] text-white'
                      : isLight
                        ? 'bg-white border-slate-200 text-slate-600'
                        : 'bg-[#092149] border-[#1f497d] text-[#a9c6ed]'
                  }`}
                >
                  {cat === 'all'
                    ? 'All'
                    : cat === 'chat'
                      ? '💬 Chat'
                      : cat === 'music'
                        ? '🎵 Music'
                        : cat === 'friends'
                          ? '👥 Friends'
                          : '🎉 Fun'}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredRooms.map((room) => (
                <div
                  key={room.roomId}
                  onClick={() => handleEnterRoom(room)}
                  className={`rounded-2xl border p-3.5 cursor-pointer transition hover:border-[#38a5ff] ${
                    isLight
                      ? 'bg-white border-slate-200 shadow-sm'
                      : 'bg-gradient-to-br from-[#103568] to-[#0b244b] border-[#24558e]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#286bb0] to-[#5c3ca0] overflow-hidden flex items-center justify-center text-2xl shrink-0">
                      {room.coverUrl ? (
                        <img
                          src={room.coverUrl}
                          alt={room.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        '🎙️'
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <strong className="text-sm font-bold truncate">{room.name}</strong>
                        {room.hasPassword && <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                      </div>
                      <p className="text-xs opacity-75 truncate mt-0.5">
                        {fimoCountryFlag(room.countryCode || 'BD')} {room.ownerName}
                      </p>
                      <div className="flex items-center justify-between text-[11px] opacity-80 mt-1.5">
                        <span>{room.seatCount} Seats</span>
                        <span className="flex items-center gap-1 text-[#22e879] font-semibold">
                          <Users className="w-3 h-3" /> {room.memberCount}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ONLINE COMMUNITY MEMBERS STRIP */}
        {homeTab === 'popular' && (
          <div
            className={`rounded-2xl border p-3.5 ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#0b2551] border-[#244b83]'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#22e879] shadow-[0_0_8px_#22e879]" />
                <h3 className="text-sm font-bold">Active Members</h3>
              </div>
              <span className="text-xs text-[#38a5ff] font-semibold">
                {publicProfiles.length} online
              </span>
            </div>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {publicProfiles.map((u) => (
                <button
                  key={u.uid}
                  type="button"
                  onClick={() =>
                    void visitUserProfile({uid: u.uid, fimoId: u.fimoId, fallbackProfile: u})
                  }
                  className="flex flex-col items-center w-16 shrink-0 text-center"
                >
                  <div className="relative w-12 h-12 rounded-full border-2 border-[#1cbcff] bg-gradient-to-br from-[#3478c6] to-[#633eb8] flex items-center justify-center text-white font-bold overflow-hidden">
                    {u.avatarUrl ? (
                      <img src={u.avatarUrl} alt={u.displayName} className="w-full h-full object-cover" />
                    ) : (
                      u.displayName.charAt(0).toUpperCase()
                    )}
                    <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#22e879] border-2 border-[#0b2551]" />
                  </div>
                  <span className="text-[11px] font-semibold truncate w-full mt-1">
                    {u.displayName}
                  </span>
                  <span className="text-[10px] opacity-70">
                    {isGlobalLocationRole(
                      resolveUserRoles({
                        role: u.role,
                        roles: u.roles,
                        isReseller: u.isReseller,
                        fimoId: u.fimoId,
                      }),
                      u.fimoId,
                    )
                      ? '🌐'
                      : fimoCountryFlag(u.countryCode)}{' '}
                    ID:{u.fimoId}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* QUICK COMPOSER + COMMUNITY FEED */}
        <div className="space-y-3 pt-1">
          <form
            onSubmit={handleQuickPost}
            className={`rounded-2xl border p-3 flex items-center gap-2.5 ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#0d2a54] border-[#1d4778]'
            }`}
          >
            <div className="w-9 h-9 rounded-full bg-[#1685f8] text-white font-bold flex items-center justify-center shrink-0 overflow-hidden">
              {myProfile.avatarUrl ? (
                <img src={myProfile.avatarUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                myProfile.displayName.charAt(0).toUpperCase()
              )}
            </div>
            <input
              type="text"
              value={quickPostText}
              onChange={(e) => setQuickPostText(e.target.value)}
              placeholder="What's on your mind on Fimo?"
              maxLength={500}
              className={`flex-1 bg-transparent text-sm outline-none ${
                isLight ? 'text-slate-900 placeholder:text-slate-400' : 'text-white placeholder:text-[#9bb9dc]'
              }`}
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-xl bg-[#1685f8] text-white text-xs font-bold shrink-0"
            >
              Post
            </button>
          </form>

          {posts.map((post) => (
              <article
                key={post.id}
                className={`rounded-2xl border overflow-hidden ${
                  isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#0d2a54] border-[#1c4678]'
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    void visitUserProfile({
                      uid: post.authorUid,
                      fimoId: post.authorFimoId,
                      fallbackProfile: {
                        uid: post.authorUid,
                        fimoId: post.authorFimoId,
                        displayName: post.authorName,
                        avatarUrl: post.authorAvatar,
                      },
                    })
                  }
                  className="w-full flex items-center gap-2.5 p-3.5 pb-2 text-left hover:opacity-90 transition"
                >
                  <div className="w-9 h-9 rounded-full bg-[#1c5795] text-white font-bold flex items-center justify-center overflow-hidden shrink-0">
                    {post.authorAvatar ? (
                      <img src={post.authorAvatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      post.authorName.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <b className="block text-sm truncate">{post.authorName}</b>
                    <small className="text-[11px] opacity-70">
                      ID: {post.authorFimoId} · {formatRelativeTime(post.createdAtMs)}
                    </small>
                  </div>
                </button>

              {post.text && (
                <p className="px-3.5 pb-2.5 text-sm leading-relaxed whitespace-pre-wrap">
                  {post.text}
                </p>
              )}

              {post.mediaType === 'photo' && post.mediaUrl && (
                <img
                  src={post.mediaUrl}
                  alt="Post attachment"
                  className="w-full max-h-80 object-cover bg-black"
                />
              )}

              {post.mediaType === 'video' && post.mediaUrl && (
                <video
                  src={post.mediaUrl}
                  controls
                  playsInline
                  className="w-full max-h-80 bg-black"
                />
              )}

              {post.mediaType === 'voice' && post.mediaUrl && (
                <audio src={post.mediaUrl} controls className="w-full px-3.5 pb-2" />
              )}

              <div className="flex items-center justify-between px-3.5 py-2 border-t border-white/10 text-xs">
                <button
                  type="button"
                  onClick={() => void toggleLikePost(post.id)}
                  className={`flex items-center gap-1.5 font-semibold py-1 px-2 rounded-lg ${
                    post.likedByMe ? 'text-[#ff477e]' : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${post.likedByMe ? 'fill-current' : ''}`} />
                  <span>{post.likesCount} Likes</span>
                </button>
                <span className="flex items-center gap-1.5 opacity-80">
                  <MessageSquare className="w-4 h-4" />
                  <span>{post.commentsCount} Comments</span>
                </span>
              </div>

              {post.comments && post.comments.length > 0 && (
                <div className="px-3.5 pb-2 space-y-1.5">
                  {post.comments.slice(-2).map((c) => (
                    <div
                      key={c.id}
                      className={`rounded-xl px-3 py-1.5 text-xs ${
                        isLight ? 'bg-slate-100 text-slate-800' : 'bg-[#102f59] text-[#d8e8fa]'
                      }`}
                    >
                      <b className="mr-1.5">{c.authorName}:</b>
                      <span>{c.text}</span>
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const val = commentInputs[post.id] || '';
                  if (!val.trim()) return;
                  void addCommentToPost(post.id, val);
                  setCommentInputs((prev) => ({...prev, [post.id]: ''}));
                }}
                className="flex items-center gap-2 px-3.5 pb-3 pt-1"
              >
                <input
                  type="text"
                  value={commentInputs[post.id] || ''}
                  onChange={(e) =>
                    setCommentInputs((prev) => ({...prev, [post.id]: e.target.value}))
                  }
                  placeholder="Write a comment..."
                  maxLength={500}
                  className={`flex-1 rounded-full px-3.5 py-1.5 text-xs outline-none border ${
                    isLight
                      ? 'bg-slate-50 border-slate-200 text-slate-900'
                      : 'bg-[#071f40] border-[#315780] text-white'
                  }`}
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-full bg-[#1685f8] text-white text-xs font-bold"
                >
                  Send
                </button>
              </form>
            </article>
          ))}
        </div>
      </div>

      {/* Create Room Modal */}
      <CreatePartyRoomModal open={showCreateRoom} onClose={() => setShowCreateRoom(false)} />

      {/* Room Password Dialog */}
      {passwordRoom && (
        <div
          className="fixed inset-0 z-[10070] bg-black/75 flex items-center justify-center p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPasswordRoom(null);
          }}
        >
          <form
            onSubmit={handlePasswordSubmit}
            className="w-full max-w-sm rounded-2xl border border-[#2a5789] bg-[#0a234c] text-white p-5"
          >
            <h3 className="text-base font-bold mb-1">🔒 Locked Room</h3>
            <p className="text-xs text-[#9db9dc] mb-3">
              Enter password to join <b>{passwordRoom.name}</b>
            </p>
            <input
              type="password"
              value={roomPassInput}
              onChange={(e) => setRoomPassInput(e.target.value)}
              placeholder="Room password"
              autoFocus
              className="w-full rounded-xl border border-[#2b5688] bg-[#071a38] px-3.5 py-2.5 text-sm text-white outline-none mb-3"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPasswordRoom(null)}
                className="flex-1 py-2.5 rounded-xl bg-[#163a70] text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-[#1685f8] text-sm font-bold"
              >
                Join
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search Modal */}
      {showSearchModal && (
        <div
          className="fixed inset-0 z-[10060] bg-black/75 backdrop-blur-sm flex items-start justify-center p-4 pt-12 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSearchModal(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-[#2a5789] bg-[#0a234c] text-white p-4 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold">🔍 Search Fimo</h2>
              <button
                type="button"
                onClick={() => setShowSearchModal(false)}
                className="p-1.5 rounded-lg bg-[#163a70]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Name, User ID, room name or keywords..."
              autoFocus
              className="w-full rounded-xl border border-[#2b5688] bg-[#071a38] px-3.5 py-2.5 text-sm text-white outline-none mb-3"
            />
            <div className="flex gap-1.5 mb-3">
              {(['all', 'users', 'rooms', 'posts'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSearchKind(k)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold capitalize ${
                    searchKind === k ? 'bg-[#1685f8] text-white' : 'bg-[#123363] text-[#a9c6ed]'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
            <div className="max-h-72 overflow-y-auto space-y-2">
              {(searchKind === 'all' || searchKind === 'users') &&
                /^\d{3,10}$/.test(searchQuery.trim()) && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = searchQuery.trim();
                      setShowSearchModal(false);
                      void visitUserProfile({fimoId: targetId});
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl bg-[#1685f8]/25 border border-[#38a5ff]/50 text-left"
                  >
                    <span className="text-xs font-bold">
                      🔎 Visit User ID: <b className="text-[#38a5ff]">{searchQuery.trim()}</b>
                    </span>
                    <span className="text-xs font-extrabold text-[#38a5ff]">Visit →</span>
                  </button>
                )}
              {(searchKind === 'all' || searchKind === 'users') &&
                searchResults.users.map((u) => (
                  <div
                    key={u.uid}
                    onClick={() => {
                      setShowSearchModal(false);
                      void visitUserProfile({uid: u.uid, fimoId: u.fimoId, fallbackProfile: u});
                    }}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#0f2f60] cursor-pointer hover:bg-[#153e7c] transition"
                  >
                    <div className="w-9 h-9 rounded-full bg-[#1685f8] flex items-center justify-center font-bold overflow-hidden shrink-0">
                      {u.avatarUrl ? (
                        <img
                          src={u.avatarUrl}
                          alt={u.displayName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        u.displayName.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <b className="block text-xs truncate">{u.displayName}</b>
                      <small className="text-[11px] text-[#9bb9dc]">
                        {isGlobalLocationRole(
                          resolveUserRoles({
                            role: u.role,
                            roles: u.roles,
                            isReseller: u.isReseller,
                            fimoId: u.fimoId,
                          }),
                          u.fimoId,
                        )
                          ? '🌐 Global'
                          : fimoCountryFlag(u.countryCode)}{' '}
                        · ID: {u.fimoId}
                      </small>
                    </div>
                    <span className="text-xs text-[#38a5ff] font-bold">Visit</span>
                  </div>
                ))}

              {(searchKind === 'all' || searchKind === 'rooms') &&
                searchResults.rooms.map((r) => (
                  <div
                    key={r.roomId}
                    onClick={() => {
                      setShowSearchModal(false);
                      handleEnterRoom(r);
                    }}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#0f2f60] cursor-pointer"
                  >
                    <span className="text-xl">🎙️</span>
                    <div className="flex-1 min-w-0">
                      <b className="block text-xs truncate">{r.name}</b>
                      <small className="text-[11px] text-[#9bb9dc]">
                        Host: {r.ownerName} · {r.memberCount} online
                      </small>
                    </div>
                    <span className="text-xs text-[#22e879]">Join</span>
                  </div>
                ))}

              {(searchKind === 'all' || searchKind === 'posts') &&
                searchResults.matchedPosts.map((p) => (
                  <div key={p.id} className="p-2.5 rounded-xl bg-[#0f2f60]">
                    <b className="block text-xs">{p.authorName}</b>
                    <p className="text-xs text-[#c8dcf5] line-clamp-2 mt-0.5">{p.text}</p>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Notifications Modal */}
      {showNotifs && (
        <div
          className="fixed inset-0 z-[10060] bg-black/75 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowNotifs(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-[#2a5789] bg-[#0a234c] text-white p-4 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold">🔔 Notifications</h2>
              <button
                type="button"
                onClick={() => setShowNotifs(false)}
                className="p-1.5 rounded-lg bg-[#163a70]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex gap-2">
                {(['all', 'unread'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setNotifFilter(f)}
                    className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${
                      notifFilter === f ? 'bg-[#1685f8] text-white' : 'bg-[#123363] text-[#a9c6ed]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="text-xs text-[#38a5ff] font-semibold"
              >
                Mark all read
              </button>
            </div>
            {/* Daily Check-In Inside Notifications */}
            <div className="mb-3 rounded-xl border border-amber-400/35 bg-gradient-to-r from-[#133368] to-[#1a295e] p-3 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                    canClaimCheckIn
                      ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950'
                      : 'bg-[#0e2854] text-amber-300 border border-amber-400/30'
                  }`}
                >
                  {canClaimCheckIn ? <Gift className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <b className="text-xs font-extrabold block text-amber-200">
                    Daily Check-In · +{dailyCheckInRewardCoins} T Coins
                  </b>
                  <small className="text-[11px] text-[#bdd4ef] block truncate">
                    {canClaimCheckIn
                      ? 'আজকের ফ্রি রিওয়ার্ড সংগ্রহ করুন'
                      : `পরবর্তী রিওয়ার্ড: ${formatCheckInCountdown(remainingCheckInMs)}`}
                  </small>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleDailyCheckIn()}
                disabled={!canClaimCheckIn || claimingCheckIn}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-extrabold transition ${
                  canClaimCheckIn && !claimingCheckIn
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow hover:brightness-105'
                    : 'bg-[#0b2046] text-[#9cb8dc] border border-[#244e86] cursor-not-allowed'
                }`}
              >
                {claimingCheckIn
                  ? 'Claiming...'
                  : canClaimCheckIn
                    ? `Claim +${dailyCheckInRewardCoins}`
                    : formatCheckInCountdown(remainingCheckInMs)}
              </button>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {visibleNotifs.map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-xl border ${
                    n.isRead
                      ? 'bg-[#091f44] border-[#193b6b]'
                      : 'bg-[#113368] border-[#38a5ff]/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <b className="text-xs">{n.title}</b>
                    <small className="text-[10px] text-[#9bb9dc]">
                      {formatRelativeTime(n.createdAtMs)}
                    </small>
                  </div>
                  <p className="text-xs text-[#c8dcf5] mt-1">{n.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Daily Check-In Modal */}
      {showDailyCheckIn && (
        <div
          className="fixed inset-0 z-[10060] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDailyCheckIn(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#2a5789] bg-[#0a234c] text-white p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    canClaimCheckIn
                      ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950'
                      : 'bg-[#123873] text-amber-300'
                  }`}
                >
                  {canClaimCheckIn ? <Gift className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                </div>
                <div>
                  <h2 className="text-base font-extrabold">Daily Check-In</h2>
                  <p className="text-xs text-[#9ec2eb]">
                    Wallet: 🪙 {userPrivate.tCoins.toLocaleString()} T Coins
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDailyCheckIn(false)}
                className="p-1.5 rounded-lg bg-[#163a70]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl border border-amber-400/35 bg-gradient-to-br from-amber-500/15 to-[#113368] p-4 text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 text-xs font-extrabold">
                <Coins className="w-3.5 h-3.5" /> +{dailyCheckInRewardCoins} T Coins
              </div>
              <p className="text-xs text-[#d6e6fb]">
                {canClaimCheckIn
                  ? 'প্রতি ২৪ ঘণ্টায় একবার ফ্রি Daily Check-In রিওয়ার্ড সংগ্রহ করুন।'
                  : `আজকের রিওয়ার্ড নেওয়া হয়েছে! পরবর্তী চেক-ইন ${formatCheckInCountdown(remainingCheckInMs)} পর।`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void handleDailyCheckIn()}
              disabled={!canClaimCheckIn || claimingCheckIn}
              className={`w-full py-2.5 rounded-xl text-sm font-extrabold transition flex items-center justify-center gap-2 ${
                canClaimCheckIn && !claimingCheckIn
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-md hover:brightness-105'
                  : 'bg-[#143c7a] text-blue-200/80 border border-[#24539c] cursor-not-allowed'
              }`}
            >
              {claimingCheckIn ? (
                'Claiming...'
              ) : canClaimCheckIn ? (
                <>
                  <Gift className="w-4 h-4" />
                  <span>Claim +{dailyCheckInRewardCoins} T Coins</span>
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4" />
                  <span>Next in {formatCheckInCountdown(remainingCheckInMs)}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Ranking / Events Feature Modal */}
      {featureModal && (
        <div
          className="fixed inset-0 z-[10060] bg-black/75 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFeatureModal(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-[#2a5789] bg-[#0a234c] text-white p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold">
                {featureModal === 'ranking' ? '👑 Top Fimo Ranking' : '🎉 Community Events'}
              </h3>
              <button
                type="button"
                onClick={() => setFeatureModal(null)}
                className="p-1.5 rounded-lg bg-[#163a70]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {featureModal === 'ranking' ? (
              <div className="space-y-2">
                {publicProfiles.slice(0, 5).map((u, idx) => (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={() => {
                      setFeatureModal(null);
                      void visitUserProfile({uid: u.uid, fimoId: u.fimoId, fallbackProfile: u});
                    }}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-[#103266] text-left hover:bg-[#164286] transition"
                  >
                    <span className="w-6 text-center font-extrabold text-amber-300">
                      #{idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <b className="block text-sm truncate">{u.displayName}</b>
                      <small className="block text-[11px] text-[#9bb9dc]">
                        ID: {u.fimoId} · {u.followersCount} followers
                      </small>
                    </div>
                    <span>
                      {isGlobalLocationRole(
                        resolveUserRoles({
                          role: u.role,
                          roles: u.roles,
                          isReseller: u.isReseller,
                          fimoId: u.fimoId,
                        }),
                        u.fimoId,
                      )
                        ? '🌐'
                        : fimoCountryFlag(u.countryCode)}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-2.5 text-xs text-[#d4e4f8]">
                <div className="p-3 rounded-xl bg-[#103266]">
                  <b className="block text-sm text-white mb-1">🎙️ Weekend Voice Party Bonus</b>
                  <p>Host a room with 10+ seats and invite friends to earn extra T Coins!</p>
                </div>
                <div className="p-3 rounded-xl bg-[#103266]">
                  <b className="block text-sm text-white mb-1">💎 Diamond Recharge Support</b>
                  <p>Official recharge available via bKash, Nagad &amp; Rocket in Wallet.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
