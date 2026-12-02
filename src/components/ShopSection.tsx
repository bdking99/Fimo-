import {
  ArrowLeft,
  Check,
  Crown,
  Diamond,
  Plus,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {useFimo} from '../contexts/FimoContext';
import {getSvgaFrameById, SVGA_FRAMES, type SvgaFrameCategory, type SvgaFrameItem} from '../data/svgaFrames';
import {FramedAvatar} from './AvatarFrame';

type ShopFilterTab = SvgaFrameCategory | 'owned';

const CATEGORY_TABS: Array<{id: ShopFilterTab; label: string}> = [
  {id: 'all', label: 'All'},
  {id: 'royal', label: 'Royal'},
  {id: 'cyber', label: 'Cyber'},
  {id: 'celestial', label: 'Celestial'},
  {id: 'nature', label: 'Nature'},
  {id: 'owned', label: 'My Frames'},
];

export function ShopSection() {
  const {
    goBack,
    navigateTo,
    userPrivate,
    myProfile,
    buySvgaFrame,
    equipSvgaFrame,
  } = useFimo();

  const isLight = userPrivate.theme === 'light';
  const ownedFrames = useMemo(
    () => (Array.isArray(userPrivate.ownedFrames) ? userPrivate.ownedFrames : []),
    [userPrivate.ownedFrames],
  );
  const equippedFrameId = userPrivate.avatarFrame || myProfile.avatarFrame || '';

  const [activeTab, setActiveTab] = useState<ShopFilterTab>('all');
  const [previewFrameId, setPreviewFrameId] = useState<string>(
    equippedFrameId || SVGA_FRAMES[0].id,
  );
  const [busyFrameId, setBusyFrameId] = useState<string | null>(null);

  const previewFrame: SvgaFrameItem = useMemo(
    () => getSvgaFrameById(previewFrameId) || SVGA_FRAMES[0],
    [previewFrameId],
  );

  const visibleFrames = useMemo(() => {
    if (activeTab === 'all') return SVGA_FRAMES;
    if (activeTab === 'owned') {
      return SVGA_FRAMES.filter((f) => ownedFrames.includes(f.id));
    }
    return SVGA_FRAMES.filter((f) => f.category === activeTab);
  }, [activeTab, ownedFrames]);

  const previewIsOwned = ownedFrames.includes(previewFrame.id);
  const previewIsEquipped = equippedFrameId === previewFrame.id;
  const canAffordPreview = userPrivate.diamonds >= previewFrame.priceDiamonds;

  const handlePurchase = async (frame: SvgaFrameItem) => {
    if (busyFrameId) return;
    if (ownedFrames.includes(frame.id)) {
      setBusyFrameId(frame.id);
      try {
        await equipSvgaFrame(equippedFrameId === frame.id ? '' : frame.id);
      } finally {
        setBusyFrameId(null);
      }
      return;
    }

    if (userPrivate.diamonds < frame.priceDiamonds) {
      navigateTo('wallet');
      return;
    }

    setBusyFrameId(frame.id);
    try {
      await buySvgaFrame(frame.id);
      setPreviewFrameId(frame.id);
    } finally {
      setBusyFrameId(null);
    }
  };

  return (
    <section
      aria-label="Fimo SVGA Frame Shop"
      className={`min-h-screen pb-12 ${
        isLight ? 'bg-[#f1f5fb] text-slate-900' : 'bg-[#04142c] text-[#eef6ff]'
      }`}
    >
      {/* Top Bar */}
      <header
        className={`sticky top-0 z-30 flex items-center justify-between gap-2 px-4 py-2.5 border-b backdrop-blur-md ${
          isLight
            ? 'bg-white/95 border-slate-200 text-slate-900'
            : 'bg-[#061c3d]/95 border-[#173f73] text-white'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={goBack}
            aria-label="Back"
            className={`w-11 h-11 rounded-full flex items-center justify-center transition shrink-0 ${
              isLight ? 'bg-slate-100 hover:bg-slate-200' : 'bg-[#10305f] hover:bg-[#17417d]'
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-extrabold flex items-center gap-1.5 truncate">
              <ShoppingBag className="w-4 h-4 text-[#38a5ff] shrink-0" />
              <span className="truncate">SVGA Frame Shop</span>
            </h1>
            <p className="text-[11px] opacity-70 truncate">
              Animated Profile &amp; Party Room Borders
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigateTo('wallet')}
          className={`min-h-[44px] px-3 py-1.5 rounded-full border flex items-center gap-1.5 text-xs font-extrabold tabular-nums shrink-0 transition ${
            isLight
              ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
              : 'bg-[#0e2d5c] border-[#295c9e] text-[#7cc4ff] hover:border-[#38a5ff]'
          }`}
        >
          <Diamond className="w-3.5 h-3.5 text-[#38a5ff]" />
          <span>{userPrivate.diamonds.toLocaleString()}</span>
          <Plus className="w-3.5 h-3.5 opacity-80" />
        </button>
      </header>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-5">
        {/* Live Preview Stage */}
        <div
          className={`relative rounded-3xl border overflow-hidden p-5 shadow-lg ${
            isLight
              ? 'bg-gradient-to-br from-white via-blue-50/70 to-indigo-50 border-slate-200'
              : 'bg-[radial-gradient(circle_at_50%_0%,#153b7a_0%,#0a224a_58%,#061634_100%)] border-[#1f4d8a]'
          }`}
        >
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="relative py-2 px-3 shrink-0 flex items-center justify-center">
              <FramedAvatar
                src={myProfile.avatarUrl}
                name={myProfile.displayName}
                frameId={previewFrame.id}
                size="2xl"
              />
            </div>

            <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-400/15 text-amber-300 border border-amber-400/35">
                  <Sparkles className="w-3 h-3" />
                  SVGA · {previewFrame.tag}
                </span>
                {previewIsEquipped && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                    <Check className="w-3 h-3" /> Active on Avatar
                  </span>
                )}
              </div>

              <div>
                <h2 className="text-xl font-extrabold tracking-tight">{previewFrame.name}</h2>
                <p className="text-xs opacity-75 mt-0.5 leading-relaxed">
                  {previewFrame.description}
                </p>
              </div>

              <div className="flex items-center justify-center sm:justify-start gap-2.5 pt-1 flex-wrap">
                <button
                  type="button"
                  disabled={busyFrameId === previewFrame.id}
                  onClick={() => void handlePurchase(previewFrame)}
                  className={`min-h-[44px] px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow transition disabled:opacity-60 ${
                    previewIsEquipped
                      ? isLight
                        ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                        : 'bg-[#173e75] text-[#d6e7fc] hover:bg-[#1e4d8f]'
                      : previewIsOwned
                        ? 'bg-emerald-500 text-slate-950 hover:brightness-105'
                        : canAffordPreview
                          ? 'bg-gradient-to-r from-[#1685f8] to-[#4f46e5] text-white hover:brightness-110'
                          : 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 hover:brightness-105'
                  }`}
                >
                  {busyFrameId === previewFrame.id ? (
                    'Updating...'
                  ) : previewIsEquipped ? (
                    'Remove Frame'
                  ) : previewIsOwned ? (
                    'Use This Frame'
                  ) : canAffordPreview ? (
                    <>
                      <Diamond className="w-3.5 h-3.5" />
                      <span className="tabular-nums">
                        Buy &amp; Equip · {previewFrame.priceDiamonds.toLocaleString()} 💎
                      </span>
                    </>
                  ) : (
                    <>
                      <Diamond className="w-3.5 h-3.5" />
                      <span>
                        Need {previewFrame.priceDiamonds.toLocaleString()} 💎 · Recharge
                      </span>
                    </>
                  )}
                </button>

                {equippedFrameId && equippedFrameId !== previewFrame.id && (
                  <button
                    type="button"
                    disabled={Boolean(busyFrameId)}
                    onClick={() => void equipSvgaFrame('')}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                      isLight
                        ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                        : 'border-[#275896] text-[#bfd8f8] hover:bg-[#102d5c]'
                    }`}
                  >
                    Unequip Current
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {CATEGORY_TABS.map((tab) => {
            const active = activeTab === tab.id;
            const label =
              tab.id === 'owned' ? `${tab.label} (${ownedFrames.length})` : tab.label;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition ${
                  active
                    ? 'bg-[#1685f8] border-[#38a5ff] text-white shadow'
                    : isLight
                      ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      : 'bg-[#0a234c] border-[#1f487d] text-[#bfd6f5] hover:border-[#38a5ff]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* SVGA Frames Grid */}
        {visibleFrames.length === 0 ? (
          <div
            className={`rounded-2xl border p-8 text-center space-y-3 ${
              isLight ? 'bg-white border-slate-200 text-slate-600' : 'bg-[#0a234c] border-[#19447a] text-[#b8d1f0]'
            }`}
          >
            <Crown className="w-10 h-10 mx-auto text-amber-400 opacity-80" />
            <p className="text-sm font-bold">আপনার এখনো কোনো কেনা SVGA Frame নেই।</p>
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#1685f8] text-white text-xs font-extrabold"
            >
              Browse All Frames
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {visibleFrames.map((frame) => {
              const isOwned = ownedFrames.includes(frame.id);
              const isEquipped = equippedFrameId === frame.id;
              const isSelected = previewFrame.id === frame.id;
              const canAfford = userPrivate.diamonds >= frame.priceDiamonds;

              return (
                <div
                  key={frame.id}
                  onClick={() => setPreviewFrameId(frame.id)}
                  className={`rounded-2xl border p-3.5 flex flex-col items-center text-center cursor-pointer transition ${
                    isSelected
                      ? isLight
                        ? 'bg-blue-50/70 border-[#1685f8] ring-2 ring-[#1685f8]/25'
                        : 'bg-[#103266] border-[#38a5ff] ring-2 ring-[#38a5ff]/30'
                      : isLight
                        ? 'bg-white border-slate-200 hover:border-blue-300 shadow-sm'
                        : 'bg-[#0a234c] border-[#1a467d] hover:border-[#38a5ff]/60'
                  }`}
                >
                  <div className="w-full flex items-center justify-between text-[10px] font-extrabold mb-1">
                    <span
                      className="uppercase tracking-wider"
                      style={{color: frame.primaryColor}}
                    >
                      {frame.tag}
                    </span>
                    {isEquipped ? (
                      <span className="text-emerald-400">Active</span>
                    ) : isOwned ? (
                      <span className="text-[#38a5ff]">Owned</span>
                    ) : null}
                  </div>

                  <div className="my-2.5 flex items-center justify-center">
                    <FramedAvatar
                      src={myProfile.avatarUrl}
                      name={myProfile.displayName}
                      frameId={frame.id}
                      size="lg"
                    />
                  </div>

                  <h3 className="text-xs sm:text-sm font-extrabold truncate w-full mt-1">
                    {frame.name}
                  </h3>
                  <p className="text-[11px] font-bold tabular-nums opacity-85 mt-0.5 mb-2.5">
                    {isOwned ? (
                      <span className="text-emerald-400">Unlocked</span>
                    ) : (
                      <span className="text-[#38a5ff]">
                        💎 {frame.priceDiamonds.toLocaleString()}
                      </span>
                    )}
                  </p>

                  <button
                    type="button"
                    disabled={busyFrameId === frame.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPreviewFrameId(frame.id);
                      void handlePurchase(frame);
                    }}
                    className={`w-full min-h-[42px] px-2.5 py-2 rounded-xl text-xs font-extrabold transition whitespace-nowrap disabled:opacity-60 ${
                      isEquipped
                        ? isLight
                          ? 'bg-slate-200 text-slate-800'
                          : 'bg-[#173f78] text-[#dbeafe]'
                        : isOwned
                          ? 'bg-emerald-500 text-slate-950'
                          : canAfford
                            ? 'bg-[#1685f8] text-white'
                            : 'bg-amber-500/90 text-slate-950'
                    }`}
                  >
                    {busyFrameId === frame.id
                      ? '...'
                      : isEquipped
                        ? 'Unequip'
                        : isOwned
                          ? 'Equip'
                          : canAfford
                            ? 'Buy Now'
                            : 'Recharge'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
