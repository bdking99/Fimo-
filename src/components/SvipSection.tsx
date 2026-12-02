import {
  ArrowLeft,
  Check,
  Crown,
  Diamond,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {useFimo} from '../contexts/FimoContext';
import {
  getSvipTier,
  getSvipUpgradeCost,
  normalizeSvipLevel,
  SVIP_TIERS,
  type SvipTier,
} from '../data/svipTiers';
import {FramedAvatar} from './AvatarFrame';
import {SvipBadge} from './SvipBadge';

export function SvipSection() {
  const {
    goBack,
    navigateTo,
    userPrivate,
    myProfile,
    upgradeSvipTier,
  } = useFimo();

  const isLight = userPrivate.theme === 'light';
  const currentLevel = normalizeSvipLevel(userPrivate.svipLevel ?? myProfile.svipLevel);
  const currentTier = getSvipTier(currentLevel);

  const [selectedLevel, setSelectedLevel] = useState<number>(() =>
    currentLevel < 10 ? currentLevel + 1 : 10,
  );
  const [upgrading, setUpgrading] = useState(false);

  const selectedTier: SvipTier = useMemo(
    () => getSvipTier(selectedLevel) || SVIP_TIERS[0],
    [selectedLevel],
  );

  const upgradeCost = getSvipUpgradeCost(currentLevel, selectedTier.level);
  const isUnlocked = selectedTier.level <= currentLevel;
  const isCurrentTier = selectedTier.level === currentLevel;
  const canAfford = userPrivate.diamonds >= upgradeCost;
  const missingDiamonds = Math.max(0, upgradeCost - userPrivate.diamonds);

  const handleUpgrade = async (tier: SvipTier) => {
    if (upgrading) return;
    if (tier.level <= currentLevel) return;
    const cost = getSvipUpgradeCost(currentLevel, tier.level);
    if (userPrivate.diamonds < cost) {
      navigateTo('wallet');
      return;
    }

    setUpgrading(true);
    try {
      const ok = await upgradeSvipTier(tier.level);
      if (ok && tier.level < 10) {
        setSelectedLevel(tier.level + 1);
      }
    } finally {
      setUpgrading(false);
    }
  };

  return (
    <section
      aria-label="Fimo SVIP 1 to 10"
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
              <Crown className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Fimo SVIP 1–10</span>
            </h1>
            <p className="text-[11px] opacity-70 truncate">
              Royal Prestige Ranks &amp; Room Privileges
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigateTo('wallet')}
          className={`min-h-[44px] px-3 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 tabular-nums transition ${
            isLight
              ? 'bg-blue-50 border-blue-200 text-blue-900 hover:bg-blue-100'
              : 'bg-[#0e2d5e] border-[#2963ad] text-white hover:border-[#38a5ff]'
          }`}
        >
          <Diamond className="w-3.5 h-3.5 text-[#38a5ff]" />
          <span>{userPrivate.diamonds.toLocaleString()}</span>
          <Plus className="w-3.5 h-3.5 text-amber-400" />
        </button>
      </header>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-5">
        {/* Current Membership Status Strip */}
        <div
          style={currentTier ? {background: currentTier.cardGradient} : undefined}
          className={`rounded-2xl border p-4 shadow-md ${
            currentTier
              ? `${currentTier.borderClass} text-white`
              : isLight
                ? 'bg-white border-slate-200'
                : 'bg-[#0a234c] border-[#1c4a82] text-white'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <FramedAvatar
                src={myProfile.avatarUrl}
                name={myProfile.displayName}
                frameId={myProfile.avatarFrame || userPrivate.avatarFrame}
                size="md"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <b className="text-sm font-extrabold truncate">{myProfile.displayName}</b>
                  {currentLevel > 0 ? (
                    <SvipBadge level={currentLevel} size="xs" />
                  ) : (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/10 opacity-80">
                      SVIP 0 · Starter
                    </span>
                  )}
                </div>
                <p className="text-xs opacity-80 mt-0.5">
                  {currentTier
                    ? `${currentTier.code} · ${currentTier.title} Active`
                    : 'Activate SVIP 1–10 to unlock royal badges & room prestige'}
                </p>
              </div>
            </div>

            <div className="text-right shrink-0 tabular-nums">
              <span className="block text-[10px] uppercase tracking-wider opacity-70">Rank</span>
              <b className="text-base font-black text-amber-300">{currentLevel}/10</b>
            </div>
          </div>

          <div className="mt-3 h-2 w-full rounded-full bg-black/30 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#38a5ff] via-amber-400 to-yellow-300 transition-all duration-300"
              style={{width: `${(currentLevel / 10) * 100}%`}}
            />
          </div>
        </div>

        {/* Horizontal 1–10 Level Selector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-xs font-extrabold uppercase tracking-wider opacity-75">
              Select SVIP Level (1–10)
            </h2>
            <span className="text-[11px] opacity-70 tabular-nums">
              {currentLevel} of 10 unlocked
            </span>
          </div>

          <div
            className="flex gap-2 overflow-x-auto pb-1 no-scrollbar"
            role="tablist"
            aria-label="SVIP levels 1 to 10"
          >
            {SVIP_TIERS.map((tier) => {
              const selected = tier.level === selectedTier.level;
              const unlocked = tier.level <= currentLevel;
              return (
                <button
                  key={tier.level}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setSelectedLevel(tier.level)}
                  className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-extrabold whitespace-nowrap inline-flex items-center gap-1.5 transition shrink-0 tabular-nums ${
                    selected
                      ? 'bg-[#1685f8] border-[#60b6ff] text-white shadow-md'
                      : unlocked
                        ? isLight
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                          : 'bg-[#0e325c] border-emerald-400/45 text-emerald-200'
                        : isLight
                          ? 'bg-white border-slate-200 text-slate-700'
                          : 'bg-[#0a234c] border-[#1f4c85] text-[#c8dcf5]'
                  }`}
                >
                  {unlocked ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  )}
                  <span>{tier.code}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected SVIP Showcase Card */}
        <div
          style={{background: selectedTier.cardGradient}}
          className={`rounded-3xl border p-5 text-white shadow-xl space-y-4 ${selectedTier.borderClass}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <SvipBadge level={selectedTier.level} size="md" showTitle />
              <h3 className="text-xl font-black tracking-tight pt-1">
                {selectedTier.code} · {selectedTier.title}
              </h3>
              <p className="text-xs text-white/80 tabular-nums">
                Tier Value: {selectedTier.cumulativeDiamonds.toLocaleString()} 💎
                {!isUnlocked && currentLevel > 0 && (
                  <span className="ml-2 text-amber-200 font-bold">
                    (Upgrade Diff: {upgradeCost.toLocaleString()} 💎)
                  </span>
                )}
              </p>
            </div>

            <div
              style={{background: selectedTier.badgeGradient}}
              className={`w-14 h-14 rounded-2xl border ${selectedTier.borderClass} flex flex-col items-center justify-center shrink-0 shadow-lg tabular-nums`}
            >
              <Crown className="w-6 h-6 text-white drop-shadow" />
              <span className="text-[11px] font-black leading-none mt-0.5">
                L{selectedTier.level}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-black/25 border border-white/10 p-3.5 space-y-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Included Privileges</span>
            </p>
            <ul className="space-y-2">
              {selectedTier.perks.map((perk) => (
                <li key={perk} className="flex items-center gap-2 text-xs text-white/95">
                  <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>{perk}</span>
                </li>
              ))}
            </ul>
          </div>

          {isUnlocked ? (
            <div className="min-h-[46px] rounded-xl bg-emerald-500/20 border border-emerald-400/50 px-4 py-2.5 flex items-center justify-center gap-2 text-sm font-extrabold text-emerald-200">
              <Check className="w-4 h-4" />
              <span>
                {isCurrentTier
                  ? `${selectedTier.code} is Currently Active`
                  : `${selectedTier.code} Unlocked (Passed)`}
              </span>
            </div>
          ) : canAfford ? (
            <button
              type="button"
              disabled={upgrading}
              onClick={() => void handleUpgrade(selectedTier)}
              className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2 shadow-lg hover:brightness-105 disabled:opacity-60 tabular-nums transition"
            >
              <Crown className="w-4 h-4" />
              <span>
                {upgrading
                  ? 'Upgrading...'
                  : `Upgrade to ${selectedTier.code} · ${upgradeCost.toLocaleString()} 💎`}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigateTo('wallet')}
              className="w-full min-h-[46px] rounded-xl bg-[#1685f8] text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-lg hover:brightness-110 tabular-nums transition"
            >
              <Diamond className="w-4 h-4" />
              <span>Need {missingDiamonds.toLocaleString()} more 💎 · Recharge Wallet</span>
            </button>
          )}
        </div>

        {/* All 10 SVIP Tiers Overview */}
        <div className="space-y-2.5">
          <h2 className="text-xs font-extrabold uppercase tracking-wider opacity-75 px-0.5">
            All SVIP Tiers (SVIP 1 – SVIP 10)
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SVIP_TIERS.map((tier) => {
              const unlocked = tier.level <= currentLevel;
              const isActive = tier.level === currentLevel;
              const isSelected = tier.level === selectedTier.level;
              const diffCost = getSvipUpgradeCost(currentLevel, tier.level);
              const affordable = userPrivate.diamonds >= diffCost;

              return (
                <div
                  key={tier.level}
                  onClick={() => setSelectedLevel(tier.level)}
                  className={`rounded-2xl border p-3.5 cursor-pointer transition flex flex-col justify-between gap-3 ${
                    isSelected
                      ? isLight
                        ? 'bg-blue-50/90 border-[#1685f8] ring-1 ring-[#1685f8]'
                        : 'bg-[#0f3469] border-[#38a5ff] ring-1 ring-[#38a5ff]'
                      : isLight
                        ? 'bg-white border-slate-200 hover:border-slate-300'
                        : 'bg-[#0a234c] border-[#1a467e] hover:border-[#2e6cb5]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <SvipBadge level={tier.level} size="sm" />
                      <b className="block text-sm font-extrabold truncate pt-0.5">{tier.title}</b>
                      <p className="text-[11px] opacity-75 line-clamp-1">{tier.perks[0]}</p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <span className="block text-xs font-black text-[#38a5ff]">
                        💎 {tier.cumulativeDiamonds.toLocaleString()}
                      </span>
                      {!unlocked && currentLevel > 0 && (
                        <small className="text-[10px] opacity-70">
                          +{diffCost.toLocaleString()} diff
                        </small>
                      )}
                    </div>
                  </div>

                  {unlocked ? (
                    <span
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 ${
                        isActive
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-400/40'
                          : isLight
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-[#123368] text-[#9ec4ef]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isActive ? 'Active Rank' : 'Unlocked'}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={upgrading}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLevel(tier.level);
                        void handleUpgrade(tier);
                      }}
                      className={`min-h-[40px] w-full px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 tabular-nums transition ${
                        affordable
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 hover:brightness-105'
                          : isLight
                            ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            : 'bg-[#14396f] text-[#dbeafe] hover:bg-[#1b4a8e]'
                      }`}
                    >
                      {affordable ? (
                        <>
                          <Crown className="w-3.5 h-3.5" />
                          <span>Upgrade · {diffCost.toLocaleString()} 💎</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5 opacity-80" />
                          <span>Need {diffCost.toLocaleString()} 💎</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
