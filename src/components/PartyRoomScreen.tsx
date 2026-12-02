import {
  Gamepad2,
  Gift,
  Lock,
  Mic,
  MicOff,
  Send,
  Settings,
  Share2,
  Smile,
  Users,
  X,
} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {useFimo} from '../contexts/FimoContext';
import {PARTY_GIFTS, PARTY_REACTION_EMOJIS} from '../data/fimoData';
import {FramedAvatar} from './AvatarFrame';

export function PartyRoomScreen() {
  const {
    activeRoom,
    activeRoomSeats,
    activeRoomMembers,
    activeRoomMessages,
    myProfile,
    userPrivate,
    publicProfiles,
    isFirebaseConnected,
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
    visitUserProfile,
    showToast,
  } = useFimo();

  const [chatText, setChatText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGiftPanel, setShowGiftPanel] = useState(false);
  const [selectedGiftName, setSelectedGiftName] = useState(PARTY_GIFTS[0].name);
  const [selectedRecipientUid, setSelectedRecipientUid] = useState<string>('');
  const [sendingGift, setSendingGift] = useState(false);
  const [showGamePanel, setShowGamePanel] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [showExitMenu, setShowExitMenu] = useState(false);
  const [showRoomSettings, setShowRoomSettings] = useState(false);
  const [floatingEmoji, setFloatingEmoji] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editNotice, setEditNotice] = useState('');
  const [seatMenuIdx, setSeatMenuIdx] = useState<number | null>(null);
  const feedRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [activeRoomMessages.length]);

  useEffect(() => {
    if (activeRoom) {
      setEditName(activeRoom.name);
      setEditNotice(activeRoom.notice || '');
    }
  }, [activeRoom]);

  const giftRecipients = useMemo(() => {
    if (!activeRoom) return [];
    const seen = new Set<string>([myProfile.uid]);
    const list: Array<{
      uid: string;
      fimoId?: string;
      displayName: string;
      avatarUrl?: string;
      roleLabel: string;
    }> = [];

    if (activeRoom.ownerUid && !seen.has(activeRoom.ownerUid)) {
      seen.add(activeRoom.ownerUid);
      const prof = publicProfiles.find((p) => p.uid === activeRoom.ownerUid);
      list.push({
        uid: activeRoom.ownerUid,
        fimoId: activeRoom.ownerFimoId || prof?.fimoId,
        displayName: activeRoom.ownerName || prof?.displayName || 'Host',
        avatarUrl: prof?.avatarUrl,
        roleLabel: 'Host',
      });
    }

    for (const s of activeRoomSeats) {
      if (s.occupantUid && !seen.has(s.occupantUid)) {
        seen.add(s.occupantUid);
        const prof = publicProfiles.find((p) => p.uid === s.occupantUid);
        list.push({
          uid: s.occupantUid,
          fimoId: prof?.fimoId,
          displayName: s.occupantName || prof?.displayName || 'Speaker',
          avatarUrl: s.occupantAvatar || prof?.avatarUrl,
          roleLabel: `Seat ${s.seatIndex + 1}`,
        });
      }
    }

    for (const m of activeRoomMembers) {
      if (m.uid && !seen.has(m.uid)) {
        seen.add(m.uid);
        list.push({
          uid: m.uid,
          fimoId: m.fimoId,
          displayName: m.displayName,
          avatarUrl: m.avatarUrl,
          roleLabel: m.role,
        });
      }
    }

    if (list.length === 0) {
      for (const p of publicProfiles) {
        if (!p.uid || seen.has(p.uid)) continue;
        if (isFirebaseConnected && p.uid.startsWith('seed_')) continue;
        seen.add(p.uid);
        list.push({
          uid: p.uid,
          fimoId: p.fimoId,
          displayName: p.displayName,
          avatarUrl: p.avatarUrl,
          roleLabel: `ID ${p.fimoId}`,
        });
      }
    }

    return list;
  }, [activeRoom, activeRoomSeats, activeRoomMembers, publicProfiles, myProfile.uid, isFirebaseConnected]);

  useEffect(() => {
    if (giftRecipients.length === 0) {
      setSelectedRecipientUid('');
      return;
    }
    if (!giftRecipients.some((r) => r.uid === selectedRecipientUid)) {
      setSelectedRecipientUid(giftRecipients[0].uid);
    }
  }, [giftRecipients, selectedRecipientUid]);

  if (!activeRoom) return null;

  const isOwner = activeRoom.ownerUid === myProfile.uid;
  const mySeat = activeRoomSeats.find((s) => s.occupantUid === myProfile.uid);
  const isMicMuted = mySeat ? mySeat.isMuted : true;

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    await sendPartyMessage(chatText, 'text');
    setChatText('');
  };

  const handleReaction = async (emoji: string) => {
    setFloatingEmoji(emoji);
    setShowEmojiPicker(false);
    await sendPartyMessage(emoji, 'emoji');
    setTimeout(() => setFloatingEmoji(null), 1600);
  };

  const handleQuickGame = async (choice: 'Rock' | 'Paper' | 'Scissors') => {
    const opts = ['Rock', 'Paper', 'Scissors'] as const;
    const cpu = opts[Math.floor(Math.random() * opts.length)];
    const outcome =
      choice === cpu
        ? 'Draw'
        : (choice === 'Rock' && cpu === 'Scissors') ||
            (choice === 'Paper' && cpu === 'Rock') ||
            (choice === 'Scissors' && cpu === 'Paper')
          ? 'You Win!'
          : 'Try again!';
    setShowGamePanel(false);
    await sendPartyMessage(`🎮 ${choice} vs ${cpu} → ${outcome}`, 'game');
  };

  const handleSendGift = async () => {
    if (sendingGift) return;
    const recipient = giftRecipients.find((r) => r.uid === selectedRecipientUid);
    setSendingGift(true);
    try {
      const ok = await sendPartyGift(selectedGiftName, recipient);
      if (ok) setShowGiftPanel(false);
    } finally {
      setSendingGift(false);
    }
  };

  const handleShare = async () => {
    const text = `Join "${activeRoom.name}" on Fimo! Room ID: ${activeRoom.roomId}`;
    try {
      if (navigator.share) {
        await navigator.share({title: activeRoom.name, text});
      } else {
        await navigator.clipboard.writeText(text);
        showToast('Room invite link copied!', 'success');
      }
    } catch {
      showToast('Room invite ready to share.', 'info');
    }
  };

  return (
    <section
      aria-label="Party Room"
      data-fimo-theme="dark"
      className="fixed inset-0 z-[600] flex flex-col bg-[radial-gradient(circle_at_50%_0%,#1a3f85_0%,#091c45_52%,#040e26_100%)] text-white"
    >
      {/* Top Bar */}
      <div className="flex items-center gap-2.5 px-3.5 py-3 bg-black/25 border-b border-white/10">
        <button
          type="button"
          onClick={() => isOwner && setShowRoomSettings(true)}
          className="w-10 h-10 rounded-xl overflow-hidden bg-gradient-to-br from-[#286bb0] to-[#5c3ca0] flex items-center justify-center shrink-0 border border-white/20"
        >
          {activeRoom.coverUrl ? (
            <img src={activeRoom.coverUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            '🎙️'
          )}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <b className="text-sm font-extrabold truncate">{activeRoom.name}</b>
            {isOwner && (
              <button
                type="button"
                onClick={() => setShowRoomSettings(true)}
                aria-label="Room Settings"
                className="p-1 rounded-full bg-white/10 text-blue-200"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowMembersModal(true)}
            className="inline-flex items-center gap-1 text-[11px] text-[#a9c8f3] mt-0.5"
          >
            <Users className="w-3 h-3 text-[#22e879]" />
            <span>{Math.max(activeRoom.memberCount, activeRoomMembers.length)} online</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleShare}
          aria-label="Share room"
          className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"
        >
          <Share2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setShowExitMenu(true)}
          aria-label="Room exit options"
          className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Room Notice */}
      {activeRoom.notice && (
        <div className="mx-3.5 mt-2.5 px-3 py-1.5 rounded-xl bg-white/10 text-[11px] text-[#d6e7fb] truncate">
          📢 {activeRoom.notice}
        </div>
      )}

      {/* Golden 5-Column Microphone Seats Grid */}
      <div className="relative px-3.5 py-4 grid grid-cols-5 gap-y-4 gap-x-2">
        {floatingEmoji && (
          <div className="pointer-events-none fixed inset-x-0 top-1/3 z-50 flex justify-center animate-bounce text-6xl drop-shadow-xl">
            {floatingEmoji}
          </div>
        )}

        {activeRoomSeats.map((seat) => {
          const occupied = Boolean(seat.occupantUid);
          const isMe = seat.occupantUid === myProfile.uid;
          const occupantProf = seat.occupantUid
            ? publicProfiles.find((p) => p.uid === seat.occupantUid)
            : undefined;
          const seatDisplayName = isMe
            ? myProfile.displayName || seat.occupantName
            : occupantProf?.displayName || seat.occupantName;
          const seatAvatarUrl = isMe
            ? myProfile.avatarUrl || seat.occupantAvatar
            : occupantProf?.avatarUrl || seat.occupantAvatar;
          const seatFrameId = isMe
            ? myProfile.avatarFrame ?? userPrivate.avatarFrame ?? seat.occupantFrame
            : occupantProf?.avatarFrame ?? seat.occupantFrame;
          return (
            <button
              key={seat.seatIndex}
              type="button"
              onClick={() => {
                if (isOwner || isMe) {
                  setSeatMenuIdx(seat.seatIndex);
                } else if (occupied && seat.occupantUid) {
                  void visitUserProfile({
                    uid: seat.occupantUid,
                    fallbackProfile: {
                      uid: seat.occupantUid,
                      displayName: seatDisplayName,
                      avatarUrl: seatAvatarUrl,
                      avatarFrame: seatFrameId,
                    },
                  });
                } else if (!occupied && !seat.isLocked) {
                  void takePartySeat(seat.seatIndex);
                }
              }}
              className="flex flex-col items-center text-center group"
            >
              <div
                className={`relative w-13 h-13 sm:w-14 sm:h-14 rounded-full flex items-center justify-center transition ${
                  occupied
                    ? seatFrameId
                      ? 'overflow-visible'
                      : 'border-2 border-[#fbbf24] bg-gradient-to-br from-[#2a5da8] to-[#5e38a8] shadow-[0_0_14px_rgba(251,191,36,0.35)]'
                    : seat.isLocked
                      ? 'border-2 border-red-400/40 bg-white/5 text-red-300'
                      : 'border-2 border-[#fbbf24]/50 bg-white/10 text-[#fbbf24] hover:border-[#fbbf24]'
                }`}
              >
                {occupied ? (
                  <FramedAvatar
                    src={seatAvatarUrl}
                    name={seatDisplayName || 'U'}
                    frameId={seatFrameId}
                    size="md"
                    showUnframedRing={false}
                    fallbackClassName="bg-gradient-to-br from-[#2a5da8] to-[#5e38a8] text-white"
                  />
                ) : seat.isLocked ? (
                  <Lock className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4 opacity-80" />
                )}

                {occupied && seat.isMuted && (
                  <span className="absolute -bottom-0.5 -right-0.5 z-20 w-5 h-5 rounded-full bg-red-600 border-2 border-[#081a3d] flex items-center justify-center">
                    <MicOff className="w-2.5 h-2.5 text-white" />
                  </span>
                )}
              </div>
              <span className="text-[10px] text-[#dbeafe] truncate max-w-[60px] mt-1 font-medium">
                {occupied
                  ? seatDisplayName
                  : seat.isLocked
                    ? 'Locked'
                    : seat.seatIndex === 0
                      ? 'Host'
                      : `Seat ${seat.seatIndex + 1}`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Live Chat Messages Stream */}
      <div
        ref={feedRef}
        className="flex-1 min-h-0 overflow-y-auto px-3.5 py-2 space-y-2"
      >
        {activeRoomMessages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-xs leading-relaxed ${
              m.msgType === 'gift'
                ? 'bg-gradient-to-r from-amber-500/30 to-pink-500/30 border border-amber-400/40 text-amber-100'
                : m.msgType === 'system'
                  ? 'bg-white/10 text-[#a9c8f3]'
                  : 'bg-black/30 text-white'
            }`}
          >
            {m.msgType === 'system' ? (
              <span>🎙️ {m.text}</span>
            ) : (
              <>
                <b className="text-[#69c0ff] mr-1.5">{m.senderName}:</b>
                <span>{m.text}</span>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Emoji Picker Bar */}
      {showEmojiPicker && (
        <div className="mx-3.5 mb-2 p-2.5 rounded-2xl bg-[#0d2a5c] border border-[#2a5c9a] flex flex-wrap gap-2 justify-center shadow-xl">
          {PARTY_REACTION_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => void handleReaction(em)}
              className="text-2xl hover:scale-125 transition"
            >
              {em}
            </button>
          ))}
        </div>
      )}

      {/* Compose & Action Bar */}
      <div className="px-3 py-3 bg-black/35 border-t border-white/10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => void toggleMyMicMute()}
          aria-label="Toggle microphone"
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition ${
            mySeat && !isMicMuted
              ? 'bg-[#22c55e] text-white shadow-[0_0_12px_rgba(34,197,94,0.45)]'
              : 'bg-white/15 text-white'
          }`}
        >
          {mySeat && !isMicMuted ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
        </button>

        <form
          onSubmit={handleSendChat}
          className="flex-1 flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1.5"
        >
          <input
            type="text"
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            placeholder="Say Hi..."
            maxLength={300}
            className="flex-1 min-w-0 bg-transparent text-xs text-white placeholder:text-blue-200/70 outline-none"
          />
          <button
            type="button"
            onClick={() => setShowEmojiPicker((v) => !v)}
            aria-label="Reactions"
            className="text-blue-200 hover:text-white"
          >
            <Smile className="w-4 h-4" />
          </button>
          {chatText.trim() && (
            <button
              type="submit"
              aria-label="Send"
              className="w-7 h-7 rounded-full bg-[#1685f8] text-white flex items-center justify-center"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        <button
          type="button"
          onClick={() => setShowGamePanel(true)}
          aria-label="Games"
          className="w-10 h-10 rounded-full bg-indigo-600/80 flex items-center justify-center shrink-0"
        >
          <Gamepad2 className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => setShowGiftPanel(true)}
          aria-label="Send Gift"
          className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-500 to-amber-500 flex items-center justify-center shrink-0 shadow"
        >
          <Gift className="w-5 h-5" />
        </button>
      </div>

      {/* Seat Menu Modal */}
      {seatMenuIdx !== null && (
        <div
          className="fixed inset-0 z-[700] bg-black/70 flex items-end sm:items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSeatMenuIdx(null);
          }}
        >
          <div className="w-full max-w-xs rounded-2xl bg-[#0b2754] border border-[#2a5c9a] p-4 space-y-2">
            <h4 className="text-sm font-bold text-center mb-2">Seat #{seatMenuIdx + 1}</h4>
            {activeRoomSeats[seatMenuIdx]?.occupantUid === myProfile.uid ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    void toggleMyMicMute();
                    setSeatMenuIdx(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#163d78] text-sm font-semibold"
                >
                  {activeRoomSeats[seatMenuIdx]?.isMuted ? 'Unmute Mic' : 'Mute Mic'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void leaveMyPartySeat();
                    setSeatMenuIdx(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-red-600/80 text-sm font-semibold"
                >
                  Leave Mic Seat
                </button>
              </>
            ) : (
              !activeRoomSeats[seatMenuIdx]?.occupantUid &&
              !activeRoomSeats[seatMenuIdx]?.isLocked && (
                <button
                  type="button"
                  onClick={() => {
                    void takePartySeat(seatMenuIdx);
                    setSeatMenuIdx(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#1685f8] text-sm font-bold"
                >
                  Take Mic Seat
                </button>
              )
            )}
            {activeRoomSeats[seatMenuIdx]?.occupantUid &&
              activeRoomSeats[seatMenuIdx]?.occupantUid !== myProfile.uid && (
                <button
                  type="button"
                  onClick={() => {
                    const seat = activeRoomSeats[seatMenuIdx];
                    setSeatMenuIdx(null);
                    if (seat?.occupantUid) {
                      void visitUserProfile({
                        uid: seat.occupantUid,
                        fallbackProfile: {
                          uid: seat.occupantUid,
                          displayName: seat.occupantName,
                          avatarUrl: seat.occupantAvatar,
                        },
                      });
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#1685f8] text-sm font-bold"
                >
                  View Profile
                </button>
              )}
            {isOwner &&
              activeRoomSeats[seatMenuIdx]?.occupantUid &&
              activeRoomSeats[seatMenuIdx]?.occupantUid !== myProfile.uid && (
                <button
                  type="button"
                  onClick={() => {
                    void vacatePartySeat(seatMenuIdx);
                    setSeatMenuIdx(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-red-600/80 text-sm font-semibold"
                >
                  Remove from Seat
                </button>
              )}
            {isOwner && (
              <button
                type="button"
                onClick={() => {
                  void toggleSeatLock(seatMenuIdx);
                  setSeatMenuIdx(null);
                }}
                className="w-full py-2.5 rounded-xl bg-[#163d78] text-sm font-semibold"
              >
                {activeRoomSeats[seatMenuIdx]?.isLocked ? 'Unlock Seat' : 'Lock Seat'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setSeatMenuIdx(null)}
              className="w-full py-2.5 rounded-xl bg-white/10 text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Gift Panel */}
      {showGiftPanel && (
        <div
          className="fixed inset-0 z-[700] bg-black/75 flex items-end sm:items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGiftPanel(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0b2754] border border-[#2a5c9a] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-base font-bold">🎁 Send Party Gift</h4>
                <small className="text-xs text-[#38a5ff] font-semibold">
                  Diamond Balance: {userPrivate.diamonds.toLocaleString()} 💎
                </small>
              </div>
              <button
                type="button"
                onClick={() => setShowGiftPanel(false)}
                className="p-1.5 rounded-lg bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Receiver Selection */}
            <div>
              <span className="block text-[11px] text-blue-200 mb-1.5 font-semibold">
                Send To (Receiver gets T Coins):
              </span>
              {giftRecipients.length === 0 ? (
                <div className="rounded-xl bg-[#081d40] border border-white/10 px-3 py-2 text-xs text-amber-200">
                  Gift পাঠানোর জন্য রুমে অন্য একজন ইউজার জয়েন করতে হবে।
                </div>
              ) : (
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {giftRecipients.map((r) => (
                      <button
                        key={r.uid}
                        type="button"
                        onClick={() => setSelectedRecipientUid(r.uid)}
                        className={`shrink-0 flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-left transition ${
                          selectedRecipientUid === r.uid
                            ? 'border-[#fbbf24] bg-[#16458f] text-white'
                            : 'border-white/15 bg-[#081d40] text-blue-100'
                        }`}
                      >
                        <div className="w-7 h-7 rounded-full bg-[#1685f8] flex items-center justify-center text-xs font-bold overflow-hidden shrink-0">
                          {r.avatarUrl ? (
                            <img src={r.avatarUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            r.displayName.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <b className="block text-[11px] truncate max-w-[90px]">{r.displayName}</b>
                          <small className="block text-[9px] text-amber-300">{r.roleLabel}</small>
                        </div>
                      </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {PARTY_GIFTS.map((g) => (
                <button
                  key={g.name}
                  type="button"
                  onClick={() => setSelectedGiftName(g.name)}
                  className={`p-3 rounded-xl border text-center transition ${
                    selectedGiftName === g.name
                      ? 'border-[#fbbf24] bg-[#16458f]'
                      : 'border-white/15 bg-[#081d40]'
                  }`}
                >
                  <span className="block text-2xl mb-1">{g.emoji}</span>
                  <b className="block text-xs">{g.name}</b>
                  <small className="block text-[10px] text-[#38a5ff] font-bold">
                    {g.diamonds.toLocaleString()} 💎
                  </small>
                  <small className="block text-[9px] text-amber-300/90">
                    +{g.coins.toLocaleString()} T Coin
                  </small>
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={sendingGift || giftRecipients.length === 0}
              onClick={() => void handleSendGift()}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-pink-500 to-amber-500 font-bold text-sm text-white disabled:opacity-50"
            >
              {sendingGift
                ? 'Sending...'
                : `Send ${selectedGiftName} (${(PARTY_GIFTS.find((g) => g.name === selectedGiftName)?.diamonds || 0).toLocaleString()} 💎)`}
            </button>
          </div>
        </div>
      )}

      {/* Game Panel */}
      {showGamePanel && (
        <div
          className="fixed inset-0 z-[700] bg-black/75 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGamePanel(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#0b2754] border border-[#2a5c9a] p-5 text-center">
            <h4 className="text-base font-bold mb-3">🎮 Quick Room Game</h4>
            <div className="grid grid-cols-3 gap-2.5 mb-4">
              {(['Rock', 'Paper', 'Scissors'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => void handleQuickGame(opt)}
                  className="py-3 rounded-xl bg-[#1685f8] font-bold text-xs"
                >
                  {opt}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowGamePanel(false)}
              className="w-full py-2 rounded-xl bg-white/10 text-xs"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Audience Modal */}
      {showMembersModal && (
        <div
          className="fixed inset-0 z-[700] bg-black/75 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowMembersModal(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#0b2754] border border-[#2a5c9a] p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold">
                Room Audience ({Math.max(activeRoom.memberCount, activeRoomMembers.length)})
              </h4>
              <button
                type="button"
                onClick={() => setShowMembersModal(false)}
                className="p-1 rounded-lg bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {activeRoomMembers.map((m) => (
                  <button
                    key={m.uid}
                    type="button"
                    onClick={() => {
                      setShowMembersModal(false);
                      void visitUserProfile({
                        uid: m.uid,
                        fimoId: m.fimoId,
                        fallbackProfile: {
                          uid: m.uid,
                          fimoId: m.fimoId,
                          displayName: m.displayName,
                          avatarUrl: m.avatarUrl,
                        },
                      });
                    }}
                    className="w-full flex items-center gap-2.5 p-2 rounded-xl bg-white/5 hover:bg-white/10 text-left transition"
                  >
                    <div className="w-8 h-8 rounded-full bg-[#1685f8] flex items-center justify-center text-xs font-bold overflow-hidden shrink-0">
                      {m.avatarUrl ? (
                        <img src={m.avatarUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        m.displayName.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <b className="block text-xs truncate">{m.displayName}</b>
                      <small className="text-[10px] text-blue-200">ID: {m.fimoId}</small>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold">
                      {m.role}
                    </span>
                  </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Exit Menu */}
      {showExitMenu && (
        <div
          className="fixed inset-0 z-[700] bg-black/75 flex items-center justify-center p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowExitMenu(false);
          }}
        >
          <div className="w-full max-w-xs rounded-2xl bg-[#0b2754] border border-[#2a5c9a] p-4 space-y-2.5 text-center">
            <button
              type="button"
              onClick={() => {
                setShowExitMenu(false);
                minimizePartyRoom();
              }}
              className="w-full py-3 rounded-xl bg-[#1685f8] font-bold text-sm"
            >
              Minimize Room
            </button>
            <button
              type="button"
              onClick={() => {
                setShowExitMenu(false);
                void leavePartyRoom();
              }}
              className="w-full py-3 rounded-xl bg-red-600 font-bold text-sm"
            >
              Leave Room
            </button>
            <button
              type="button"
              onClick={() => setShowExitMenu(false)}
              className="w-full py-2.5 rounded-xl bg-white/10 text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Owner Room Settings */}
      {showRoomSettings && isOwner && (
        <div
          className="fixed inset-0 z-[700] bg-black/75 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowRoomSettings(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#0b2754] border border-[#2a5c9a] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold">Room Settings</h4>
              <button
                type="button"
                onClick={() => setShowRoomSettings(false)}
                className="p-1 rounded-lg bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block text-xs text-blue-200">
              Room Name
              <input
                type="text"
                maxLength={40}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="mt-1 w-full rounded-xl bg-[#061838] border border-[#2a5c9a] px-3 py-2 text-sm text-white"
              />
            </label>
            <label className="block text-xs text-blue-200">
              Room Notice / Announcement
              <input
                type="text"
                maxLength={200}
                value={editNotice}
                onChange={(e) => setEditNotice(e.target.value)}
                className="mt-1 w-full rounded-xl bg-[#061838] border border-[#2a5c9a] px-3 py-2 text-sm text-white"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                void updateActiveRoomSettings({name: editName, notice: editNotice});
                setShowRoomSettings(false);
              }}
              className="w-full py-2.5 rounded-xl bg-[#1685f8] font-bold text-sm"
            >
              Save Settings
            </button>
            <button
              type="button"
              onClick={() => {
                setShowRoomSettings(false);
                void closeActivePartyRoom();
              }}
              className="w-full py-2.5 rounded-xl bg-red-600/80 font-bold text-sm"
            >
              Close Room Permanently
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
