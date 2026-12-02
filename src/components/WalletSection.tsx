import {
  ArrowLeft,
  ArrowRightLeft,
  Clock,
  Coins,
  Copy,
  Diamond,
  PlusCircle,
  Send,
  ShoppingBag,
  Store,
  X,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {useFimo} from '../contexts/FimoContext';
import {
  fimoCountryFlag,
  fimoCountryName,
  WALLET_COIN_PRESETS,
  WALLET_DIAMOND_PRESETS,
} from '../data/fimoData';
import {formatRelativeTime} from '../utils/imageCompress';
import {RoleBadgeList} from './RoleBadge';

export function WalletSection() {
  const {
    goBack,
    userPrivate,
    myProfile,
    myRoles,
    isCEO,
    publicProfiles,
    appConfig,
    walletTransactions,
    submitRechargeRequest,
    submitWithdrawRequest,
    convertCoinsToDiamonds,
    resellerSendDiamonds,
    visitUserProfile,
    navigateTo,
    showToast,
  } = useFimo();

  const isLight = userPrivate.theme === 'light';

  const [showRechargeModal, setShowRechargeModal] = useState(false);
  const [selectedDiamonds, setSelectedDiamonds] = useState<number>(10000);
  const [customDiamonds, setCustomDiamonds] = useState<string>('');
  const [provider, setProvider] = useState<'bKash' | 'Nagad' | 'Rocket'>('bKash');
  const [rechargeType, setRechargeType] = useState<'Send Money' | 'Cash out' | 'Payment'>(
    'Send Money',
  );
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [submittingRecharge, setSubmittingRecharge] = useState(false);

  const [coinMode, setCoinMode] = useState<'withdraw' | 'convert'>('withdraw');
  const [coinAmount, setCoinAmount] = useState<number>(50000);
  const [customCoins, setCustomCoins] = useState<string>('');
  const [withdrawProvider, setWithdrawProvider] = useState<'bKash' | 'Nagad' | 'Rocket'>('bKash');
  const [withdrawAccount, setWithdrawAccount] = useState('');

  const [resellTargetId, setResellTargetId] = useState('');
  const [resellDiamonds, setResellDiamonds] = useState('');
  const [resellNote, setResellNote] = useState('');
  const [sendingResell, setSendingResell] = useState(false);

  const isReseller =
    isCEO || myRoles.includes('reseller') || Boolean(userPrivate.isReseller || myProfile.isReseller);
  const activeResellers = useMemo(
    () =>
      publicProfiles.filter(
        (p) =>
          !p.hideTags &&
          (Boolean(p.isReseller) || p.role === 'reseller' || Boolean(p.roles?.includes('reseller'))),
      ),
    [publicProfiles],
  );
  const matchedBuyer = useMemo(() => {
    const cleanId = resellTargetId.trim().toLowerCase();
    if (!cleanId) return null;
    return publicProfiles.find((p) => p.fimoId.toLowerCase() === cleanId) || null;
  }, [resellTargetId, publicProfiles]);

  const activeDiamonds =
    customDiamonds.trim() && Number(customDiamonds) > 0
      ? Math.floor(Number(customDiamonds))
      : selectedDiamonds;
  const diamondRatePerOne = (appConfig.diamondPricePer10k || 150) / 10000;
  const rechargeBdt = (activeDiamonds * diamondRatePerOne).toFixed(2);

  const activeCoins =
    customCoins.trim() && Number(customCoins) > 0 ? Math.floor(Number(customCoins)) : coinAmount;
  const coinRatePerOne = (appConfig.coinPayoutPer10k || 100) / 10000;
  const minWithdraw = appConfig.minWithdrawCoins || 50000;
  const withdrawBdt = (activeCoins * coinRatePerOne).toFixed(2);
  const convertedDiamonds = Math.floor(activeCoins * 0.666);

  const copyMerchant = async () => {
    try {
      await navigator.clipboard.writeText(appConfig.merchantNumber);
      showToast(`Merchant নম্বর ${appConfig.merchantNumber} কপি হয়েছে!`, 'success');
    } catch {
      showToast(`Number: ${appConfig.merchantNumber}`, 'info');
    }
  };

  const handleRechargeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activeDiamonds <= 0) {
      showToast('সঠিক Diamond পরিমাণ নির্বাচন করুন।', 'error');
      return;
    }
    if (!senderNumber.trim() || !trxId.trim()) {
      showToast('প্রেরকের নম্বর এবং Transaction ID (TrxID) লিখুন।', 'error');
      return;
    }
    setSubmittingRecharge(true);
    try {
      await submitRechargeRequest({
        diamonds: activeDiamonds,
        provider,
        rechargeType,
        senderNumber: senderNumber.trim(),
        trxId: trxId.trim(),
      });
      setSenderNumber('');
      setTrxId('');
      setShowRechargeModal(false);
    } finally {
      setSubmittingRecharge(false);
    }
  };

  const handleCoinAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (coinMode === 'withdraw') {
      if (activeCoins < minWithdraw) {
        showToast(
          `Withdraw করতে কমপক্ষে ${minWithdraw.toLocaleString()} T Coin প্রয়োজন।`,
          'error',
        );
        return;
      }
      if (!withdrawAccount.trim()) {
        showToast('আপনার bKash/Nagad/Rocket নম্বর লিখুন।', 'error');
        return;
      }
      await submitWithdrawRequest({
        coins: activeCoins,
        provider: withdrawProvider,
        accountNumber: withdrawAccount.trim(),
      });
      setWithdrawAccount('');
    } else {
      if (activeCoins < 10000) {
        showToast('Convert করতে কমপক্ষে ১০,০০০ T Coin প্রয়োজন।', 'error');
        return;
      }
      await convertCoinsToDiamonds(activeCoins);
    }
  };

  const handleResellSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sendingResell) return;
    setSendingResell(true);
    try {
      const ok = await resellerSendDiamonds({
        targetFimoId: resellTargetId,
        diamonds: Number(resellDiamonds),
        note: resellNote,
      });
      if (ok) {
        setResellTargetId('');
        setResellDiamonds('');
        setResellNote('');
      }
    } finally {
      setSendingResell(false);
    }
  };

  return (
    <section
      aria-label="Fimo Wallet"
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
            className={`w-9 h-9 rounded-full flex items-center justify-center ${
              isLight ? 'bg-slate-100' : 'bg-[#10305f]'
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-extrabold leading-tight">Fimo Wallet</h1>
            <p className="text-[11px] opacity-70">ID: {userPrivate.fimoId}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowRechargeModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1685f8] text-white text-xs font-extrabold shadow-md"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Recharge</span>
        </button>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-4 space-y-5">
        {/* Balance Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* T Coins Card */}
          <div className="rounded-2xl p-4 bg-gradient-to-br from-[#f59e0b] via-[#d97706] to-[#92400e] text-white shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider opacity-90">T Coins</span>
              <Coins className="w-5 h-5" />
            </div>
            <p className="text-3xl font-extrabold mt-2">{userPrivate.tCoins.toLocaleString()}</p>
            <p className="text-[11px] opacity-90 mt-1">
              10K T Coins = {appConfig.coinPayoutPer10k} BDT · Min Withdraw:{' '}
              {minWithdraw.toLocaleString()}
            </p>
          </div>

          {/* Diamonds Card */}
          <div className="rounded-2xl p-4 bg-gradient-to-br from-[#1685f8] via-[#2563eb] to-[#1e3a8a] text-white shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider opacity-90">Diamonds</span>
              <Diamond className="w-5 h-5" />
            </div>
            <p className="text-3xl font-extrabold mt-2">{userPrivate.diamonds.toLocaleString()}</p>
            <div className="flex items-center justify-between mt-2">
              <span className="text-[11px] opacity-90">
                10,000 💎 = {appConfig.diamondPricePer10k} BDT
              </span>
              <button
                type="button"
                onClick={() => setShowRechargeModal(true)}
                className="px-2.5 py-1 rounded-full bg-white/20 hover:bg-white/30 text-[11px] font-bold"
              >
                + Buy
              </button>
            </div>
          </div>
        </div>

        {/* SVGA Frame Shop Quick Link */}
        <button
          type="button"
          onClick={() => navigateTo('shop')}
          className={`w-full rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition ${
            isLight
              ? 'bg-white border-slate-200 hover:border-blue-400'
              : 'bg-[#0a234c] border-[#1c4b85] hover:border-[#38a5ff]'
          }`}
        >
          <div className="flex items-center gap-3 text-left min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#1685f8]/20 text-[#38a5ff] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <b className="text-sm font-extrabold block truncate">SVGA Avatar Frame Shop</b>
              <small className="text-xs opacity-75 block truncate">
                Use your Diamonds to unlock animated SVGA frames
              </small>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-[#1685f8] text-white text-xs font-extrabold shrink-0">
            Open Shop
          </span>
        </button>

        {/* Withdraw / Convert T Coins */}
        <div
          className={`rounded-2xl border p-4 space-y-4 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
          }`}
        >
          <div
            className={`flex p-1 rounded-xl ${
              isLight ? 'bg-slate-100' : 'bg-[#061836]'
            }`}
          >
            <button
              type="button"
              onClick={() => setCoinMode('withdraw')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                coinMode === 'withdraw'
                  ? 'bg-[#1685f8] text-white'
                  : isLight
                    ? 'text-slate-600'
                    : 'text-[#a5c1e5]'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Withdraw T Coins</span>
            </button>
            <button
              type="button"
              onClick={() => setCoinMode('convert')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                coinMode === 'convert'
                  ? 'bg-[#1685f8] text-white'
                  : isLight
                    ? 'text-slate-600'
                    : 'text-[#a5c1e5]'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>Convert to Diamonds</span>
            </button>
          </div>

          <form onSubmit={handleCoinAction} className="space-y-3">
            <div>
              <p className="text-xs font-bold mb-2 opacity-80">Select T Coin Amount</p>
              <div className="flex flex-wrap gap-2">
                {WALLET_COIN_PRESETS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      setCoinAmount(amt);
                      setCustomCoins('');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                      !customCoins && coinAmount === amt
                        ? 'bg-[#1685f8] border-[#60b5ff] text-white'
                        : isLight
                          ? 'bg-slate-50 border-slate-200 text-slate-700'
                          : 'bg-[#0f2d5e] border-[#24528c] text-[#d5e7fc]'
                    }`}
                  >
                    🪙 {amt.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="number"
              min={10000}
              step={1000}
              value={customCoins}
              onChange={(e) => setCustomCoins(e.target.value)}
              placeholder={
                coinMode === 'withdraw'
                  ? 'Custom amount (Min 50,000 T Coins)'
                  : 'Custom amount (Min 10,000 T Coins)'
              }
              className={`w-full rounded-xl border px-3 py-2.5 text-sm outline-none ${
                isLight
                  ? 'bg-slate-50 border-slate-300 text-slate-900'
                  : 'bg-[#061836] border-[#2d588a] text-white'
              }`}
            />

            {coinMode === 'withdraw' ? (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {(['bKash', 'Nagad', 'Rocket'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setWithdrawProvider(m)}
                      className={`py-2 rounded-xl text-xs font-bold border ${
                        withdrawProvider === m
                          ? 'bg-amber-500 border-amber-300 text-slate-950'
                          : isLight
                            ? 'bg-slate-50 border-slate-200 text-slate-700'
                            : 'bg-[#0f2d5e] border-[#24528c] text-white'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <input
                  type="tel"
                  maxLength={24}
                  value={withdrawAccount}
                  onChange={(e) => setWithdrawAccount(e.target.value)}
                  placeholder={`${withdrawProvider} Personal Number (01XXXXXXXXX)`}
                  className={`w-full rounded-xl border px-3 py-2.5 text-sm outline-none ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-900'
                      : 'bg-[#061836] border-[#2d588a] text-white'
                  }`}
                />
                <div className="flex items-center justify-between text-xs px-1 opacity-85">
                  <span>Estimated Payout:</span>
                  <b className="text-sm text-emerald-400">{withdrawBdt} BDT</b>
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-extrabold text-sm"
                >
                  Request Withdraw ({activeCoins.toLocaleString()} T Coins)
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between text-xs px-1 opacity-85">
                  <span>You will receive:</span>
                  <b className="text-sm text-[#38a5ff]">
                    💎 {convertedDiamonds.toLocaleString()} Diamonds
                  </b>
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-[#1685f8] text-white font-extrabold text-sm"
                >
                  Convert {activeCoins.toLocaleString()} T Coins
                </button>
              </>
            )}
          </form>
        </div>

        {/* Reseller Diamond Transfer Card (Only visible to approved Diamond Resellers) */}
        {isReseller && (
          <form
            onSubmit={handleResellSubmit}
            className={`rounded-2xl border p-4 space-y-3 ${
              isLight
                ? 'bg-cyan-50/70 border-cyan-200'
                : 'bg-gradient-to-br from-[#0b2f5c] to-[#082043] border-cyan-400/35'
            }`}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Store className="w-4 h-4 text-cyan-400" />
                <h2 className="text-sm font-extrabold">Diamond Reseller Transfer (বিক্রয়)</h2>
              </div>
              <RoleBadgeList
                roles={['reseller']}
                countryCode={myProfile.countryCode}
                hideTags={Boolean(myProfile.hideTags ?? userPrivate.hideTags)}
                size="xs"
              />
            </div>
            <p className="text-[11px] opacity-85">
              🌐 <b>Global User Diamond Transfer</b> — বিশ্বের যেকোনো দেশের Fimo ইউজার আইডিতে ডায়মন্ড বিক্রি ও ট্রান্সফার করতে পারবেন।
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={resellTargetId}
                onChange={(e) => setResellTargetId(e.target.value)}
                placeholder="Buyer Exact User ID (যেমন: 1005)"
                className={`w-full rounded-xl border px-3 py-2.5 text-sm outline-none ${
                  isLight
                    ? 'bg-white border-slate-300 text-slate-900'
                    : 'bg-[#061836] border-[#2d588a] text-white'
                }`}
              />
              <input
                type="number"
                min={1}
                max={userPrivate.diamonds}
                required
                value={resellDiamonds}
                onChange={(e) => setResellDiamonds(e.target.value)}
                placeholder="Diamond পরিমাণ"
                className={`w-full rounded-xl border px-3 py-2.5 text-sm outline-none ${
                  isLight
                    ? 'bg-white border-slate-300 text-slate-900'
                    : 'bg-[#061836] border-[#2d588a] text-white'
                }`}
              />
            </div>

            {resellTargetId.trim() !== '' && (
              <div className="text-xs px-1 space-y-0.5">
                {matchedBuyer ? (
                  <span className="text-emerald-400 font-bold block">
                    ✓ Receiver: {matchedBuyer.displayName} (ID: {matchedBuyer.fimoId}) ·{' '}
                    {fimoCountryFlag(matchedBuyer.countryCode || 'BD')}{' '}
                    {(matchedBuyer.countryCode || '').toUpperCase() || fimoCountryName('BD')}
                  </span>
                ) : (
                  <span className="text-amber-400 font-semibold">
                    সঠিক User ID দিন (শুধু Exact ID ম্যাচ হবে)
                  </span>
                )}
              </div>
            )}

            <input
              type="text"
              maxLength={120}
              value={resellNote}
              onChange={(e) => setResellNote(e.target.value)}
              placeholder="Note (Optional)"
              className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${
                isLight
                  ? 'bg-white border-slate-300 text-slate-900'
                  : 'bg-[#061836] border-[#2d588a] text-white'
              }`}
            />

            <button
              type="submit"
              disabled={sendingResell}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#1685f8] to-cyan-500 text-white font-extrabold text-sm disabled:opacity-60"
            >
              {sendingResell ? 'Sending Diamonds...' : 'Send Diamonds to User'}
            </button>
          </form>
        )}

        {/* Official Diamond Resellers List */}
        {activeResellers.length > 0 && (
          <div
            className={`rounded-2xl border p-4 space-y-2.5 ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold flex items-center gap-1.5">
                <Store className="w-4 h-4 text-cyan-400" />
                <span>Official Diamond Resellers</span>
              </h2>
              <span className="text-[11px] opacity-70">{activeResellers.length} verified</span>
            </div>
            <div className="space-y-2">
              {activeResellers.map((reseller) => (
                <button
                  key={reseller.uid}
                  type="button"
                  onClick={() =>
                    void visitUserProfile({
                      uid: reseller.uid,
                      fimoId: reseller.fimoId,
                      fallbackProfile: reseller,
                    })
                  }
                  className={`w-full rounded-xl border p-2.5 flex items-center justify-between gap-2 text-left transition ${
                    isLight
                      ? 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                      : 'bg-[#0f2c5b] border-[#214f8a] hover:border-[#38a5ff]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-cyan-600 text-white font-bold flex items-center justify-center overflow-hidden shrink-0">
                      {reseller.avatarUrl ? (
                        <img
                          src={reseller.avatarUrl}
                          alt={reseller.displayName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        reseller.displayName.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <b className="block text-xs truncate">{reseller.displayName}</b>
                      <span className="text-[11px] opacity-75">ID: {reseller.fimoId}</span>
                    </div>
                  </div>
                  <RoleBadgeList
                    roles={reseller.roles}
                    role={reseller.role}
                    isReseller={reseller.isReseller}
                    fimoId={reseller.fimoId}
                    assignedCountry={reseller.assignedCountry}
                    countryCode={reseller.countryCode}
                    hideTags={Boolean(reseller.hideTags)}
                    size="xs"
                    className="shrink-0"
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Transaction History */}
        <div
          className={`rounded-2xl border p-4 space-y-3 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#0a234c] border-[#1a467e]'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#38a5ff]" />
              <span>Transaction History</span>
            </h2>
            <span className="text-xs opacity-65">{walletTransactions.length} records</span>
          </div>

          {walletTransactions.length === 0 ? (
            <p className="text-xs opacity-65 py-6 text-center">
              এখনো কোনো লেনদেন হয়নি। Recharge বা Convert করলে এখানে দেখা যাবে।
            </p>
          ) : (
            <div className="space-y-2">
              {walletTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className={`rounded-xl p-3 flex items-center justify-between gap-3 border ${
                    isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0f2c5b] border-[#214f8a]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <b className="text-xs capitalize">{tx.type.replace('_', ' ')}</b>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          tx.status === 'completed'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : tx.status === 'rejected'
                              ? 'bg-red-500/20 text-red-400'
                              : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {tx.status}
                      </span>
                    </div>
                    <p className="text-[11px] opacity-75 truncate mt-0.5">
                      {tx.note || tx.trxId || tx.provider || 'Fimo Wallet'}
                    </p>
                    <p className="text-[10px] opacity-55 mt-0.5">
                      {formatRelativeTime(tx.createdAtMs)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 text-xs font-extrabold">
                    {tx.amountDiamonds > 0 && (
                      <div
                        className={
                          tx.type === 'gift' || tx.type === 'resell' || tx.type === 'shop' || tx.type === 'svip'
                            ? 'text-pink-400'
                            : 'text-[#38a5ff]'
                        }
                      >
                        {tx.type === 'gift' || tx.type === 'resell' || tx.type === 'shop' || tx.type === 'svip' ? '-' : '+'}
                        {tx.amountDiamonds.toLocaleString()} 💎
                      </div>
                    )}
                    {tx.amountCoins > 0 && (
                      <div
                        className={
                          tx.type === 'gift_receive' || tx.type === 'checkin' || tx.type === 'admin'
                            ? 'text-emerald-400'
                            : 'text-amber-400'
                        }
                      >
                        {tx.type === 'gift_receive' || tx.type === 'checkin' || tx.type === 'admin'
                          ? '+'
                          : '-'}
                        {tx.amountCoins.toLocaleString()} 🪙
                      </div>
                    )}
                    {tx.amountBdt > 0 && <div className="text-[11px] opacity-75">{tx.amountBdt} ৳</div>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Diamond Recharge Modal */}
      {showRechargeModal && (
        <div
          className="fixed inset-0 z-[10080] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowRechargeModal(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-[#2b5e9c] bg-[#0a234c] text-white p-5 space-y-4 shadow-2xl my-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Diamond className="w-5 h-5 text-[#38a5ff]" />
                <span>Recharge Diamonds</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowRechargeModal(false)}
                className="p-1.5 rounded-lg bg-[#153a68]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Merchant Info */}
            <div className="rounded-xl bg-[#071938] border border-[#24528c] p-3 flex items-center justify-between gap-2">
              <div>
                <span className="text-[11px] text-[#9bb8de] block">
                  Official bKash / Nagad / Rocket Number
                </span>
                <b className="text-base tracking-wide text-[#38a5ff]">{appConfig.merchantNumber}</b>
              </div>
              <button
                type="button"
                onClick={() => void copyMerchant()}
                className="px-3 py-1.5 rounded-lg bg-[#1685f8] text-xs font-bold inline-flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" /> Copy
              </button>
            </div>

            <form onSubmit={handleRechargeSubmit} className="space-y-3">
              <div>
                <p className="text-xs text-[#bdd4ef] mb-1.5">Select Diamond Package</p>
                <div className="grid grid-cols-3 gap-2">
                  {WALLET_DIAMOND_PRESETS.map((pkg) => (
                    <button
                      key={pkg}
                      type="button"
                      onClick={() => {
                        setSelectedDiamonds(pkg);
                        setCustomDiamonds('');
                      }}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition ${
                        !customDiamonds && selectedDiamonds === pkg
                          ? 'bg-[#1685f8] border-[#60b5ff] text-white'
                          : 'bg-[#0f2d5e] border-[#25528d] text-[#d6e7fc]'
                      }`}
                    >
                      💎 {pkg >= 1000000 ? `${pkg / 1000000}M` : `${pkg / 1000}K`}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="number"
                min={100}
                value={customDiamonds}
                onChange={(e) => setCustomDiamonds(e.target.value)}
                placeholder="Or enter custom Diamond amount..."
                className="w-full rounded-xl bg-[#061836] border border-[#2d588a] px-3 py-2 text-sm text-white"
              />

              <div className="rounded-xl bg-[#102d5b] px-3 py-2 flex items-center justify-between text-xs">
                <span>Payable Amount:</span>
                <b className="text-base text-emerald-400">{rechargeBdt} BDT</b>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['bKash', 'Nagad', 'Rocket'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setProvider(m)}
                    className={`py-2 rounded-xl text-xs font-bold border ${
                      provider === m
                        ? 'bg-[#1685f8] border-[#60b5ff]'
                        : 'bg-[#0f2d5e] border-[#25528d]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['Send Money', 'Cash out', 'Payment'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setRechargeType(t)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                      rechargeType === t
                        ? 'bg-emerald-600 border-emerald-400'
                        : 'bg-[#0f2d5e] border-[#25528d]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <input
                type="tel"
                maxLength={24}
                required
                value={senderNumber}
                onChange={(e) => setSenderNumber(e.target.value)}
                placeholder="Your Sender Number (e.g. 017XXXXXXXX)"
                className="w-full rounded-xl bg-[#061836] border border-[#2d588a] px-3 py-2.5 text-sm text-white"
              />

              <input
                type="text"
                maxLength={60}
                required
                value={trxId}
                onChange={(e) => setTrxId(e.target.value)}
                placeholder="Transaction ID (TrxID)"
                className="w-full rounded-xl bg-[#061836] border border-[#2d588a] px-3 py-2.5 text-sm text-white"
              />

              <button
                type="submit"
                disabled={submittingRecharge}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#1685f8] to-[#4b4ce6] font-extrabold text-sm disabled:opacity-60"
              >
                {submittingRecharge
                  ? 'Submitting...'
                  : `Submit Recharge (${activeDiamonds.toLocaleString()} 💎)`}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
