import {
  ChevronLeft,
  Image as ImageIcon,
  Phone,
  Plus,
  Search,
  Send,
  Smile,
  Users,
  Video,
  X,
} from 'lucide-react';
import React, {useMemo, useRef, useState} from 'react';
import {useFimo} from '../contexts/FimoContext';
import {fimoCountryFlag, matchesExactIdOrText} from '../data/fimoData';
import {compressImageFile, formatRelativeTime} from '../utils/imageCompress';
import {FramedAvatar} from './AvatarFrame';
import {isCeoLocationRole, isGlobalLocationRole, resolveUserRoles} from './RoleBadge';

export function ChatSection() {
  const {
    myProfile,
    userPrivate,
    publicProfiles,
    chatThreads,
    activeChatId,
    activeChatMessages,
    openChatThread,
    closeChatThread,
    startDirectChat,
    createGroupChat,
    sendChatMessage,
    visitUserProfile,
    showToast,
  } = useFimo();

  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showUserSearch, setShowUserSearch] = useState(false);
  const [userSearchText, setUserSearchText] = useState('');
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [messageText, setMessageText] = useState('');
  const [callState, setCallState] = useState<{mode: 'Audio' | 'Video'; name: string} | null>(null);
  const listBottomRef = useRef<HTMLDivElement | null>(null);

  const isLight = userPrivate.theme === 'light';

  const activeThread = useMemo(
    () => chatThreads.find((c) => c.chatId === activeChatId) || null,
    [chatThreads, activeChatId],
  );

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return chatThreads.filter((c) => {
      if (filter === 'unread' && !c.unreadCount) return false;
      if (q && !`${c.name} ${c.chatId}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [chatThreads, filter, searchQuery]);

  const searchableUsers = useMemo(() => {
    return publicProfiles.filter(
      (u) =>
        u.uid !== myProfile.uid &&
        matchesExactIdOrText(userSearchText, {
          fimoId: u.fimoId,
          displayName: u.displayName,
        }),
    );
  }, [publicProfiles, myProfile.uid, userSearchText]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) return;
    await sendChatMessage(messageText);
    setMessageText('');
    setTimeout(() => listBottomRef.current?.scrollIntoView({behavior: 'smooth'}), 50);
  };

  const handleAttachPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await compressImageFile(file, 720, 0.74);
      await sendChatMessage('📷 Photo', url);
    } catch {
      showToast('ছবি পাঠানো যায়নি।', 'error');
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    await createGroupChat({
      name: groupName.trim(),
      description: groupDesc.trim(),
      memberUids: selectedMembers,
    });
    setGroupName('');
    setGroupDesc('');
    setSelectedMembers([]);
    setShowGroupModal(false);
  };

  return (
    <section className="px-4 pt-4 pb-24 max-w-2xl mx-auto">
      {!activeThread ? (
        <>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-extrabold">Messages</h2>
              <p className="text-xs opacity-70">আপনার কথোপকথন</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowUserSearch(true)}
                aria-label="Find users"
                className={`w-9 h-9 rounded-full border flex items-center justify-center ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#0a2858] border-[#245187]'
                }`}
              >
                <Search className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowGroupModal(true)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#123f75] border border-[#267bd0] text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" /> Group
              </button>
            </div>
          </div>

          <div
            className={`flex items-center gap-2 px-3 rounded-xl border h-11 mb-3 ${
              isLight ? 'bg-white border-slate-200' : 'bg-[#0a2858] border-[#245187]'
            }`}
          >
            <Search className="w-4 h-4 text-[#8ecaff]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="নাম বা User ID দিয়ে খুঁজুন"
              className="flex-1 bg-transparent text-sm outline-none"
            />
          </div>

          <div className="flex gap-2 mb-3">
            {(['all', 'unread'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize border ${
                  filter === f
                    ? 'bg-[#147ee8] border-[#147ee8] text-white'
                    : isLight
                      ? 'bg-white border-slate-200 text-slate-600'
                      : 'bg-[#0b2a55] border-[#204878] text-[#b9d1ed]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="divide-y divide-white/10">
            {filteredThreads.length === 0 ? (
              <div className="py-12 text-center text-xs opacity-70">
                কোনো চ্যাট পাওয়া যায়নি। নতুন মেসেজ শুরু করতে Search বাটনে চাপ দিন।
              </div>
            ) : (
              filteredThreads.map((chat) => {
                const partnerUid = !chat.isGroup
                  ? chat.participantUids.find((x) => x !== myProfile.uid)
                  : undefined;
                const partnerProfile = partnerUid
                  ? publicProfiles.find((p) => p.uid === partnerUid)
                  : undefined;
                return (
                <div
                  key={chat.chatId}
                  onClick={() => openChatThread(chat.chatId)}
                  className="flex items-center gap-3 py-3 cursor-pointer hover:opacity-90"
                >
                  <div className="relative flex items-center justify-center shrink-0">
                    {chat.isGroup ? (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#1d9bff] to-[#164c9b] text-white font-bold text-lg flex items-center justify-center">
                        <Users className="w-5 h-5" />
                      </div>
                    ) : (
                      <FramedAvatar
                        src={partnerProfile?.avatarUrl}
                        name={chat.name}
                        frameId={partnerProfile?.avatarFrame}
                        size="sm"
                        fallbackClassName="bg-gradient-to-br from-[#1d9bff] to-[#164c9b] text-white"
                      />
                    )}
                    {chat.online && (
                      <span className="absolute bottom-0 right-0 z-20 w-3 h-3 rounded-full bg-[#35dc8b] border-2 border-[#061a40]" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <b className="text-sm truncate">{chat.name}</b>
                      {chat.countryCode && (
                        <span className="text-xs">{fimoCountryFlag(chat.countryCode)}</span>
                      )}
                    </div>
                    <p className="text-xs opacity-70 truncate mt-0.5">{chat.lastMessage}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <small className="block text-[10px] opacity-65">
                      {formatRelativeTime(chat.updatedAtMs)}
                    </small>
                    {chat.unreadCount > 0 && (
                      <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 mt-1 rounded-full bg-[#1685f8] text-white text-[10px] font-bold">
                        {chat.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
                );
              })
            )}
          </div>
        </>
      ) : (
        /* Active Thread View */
        <div
          className={`rounded-2xl border overflow-hidden flex flex-col h-[calc(100vh-120px)] ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#071f43] border-[#1c4779]'
          }`}
        >
          <div className="flex items-center gap-2.5 p-3 bg-[#0b2d5d] text-white border-b border-[#1b4778]">
            <button type="button" onClick={closeChatThread} aria-label="Back" className="p-1">
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeThread.isGroup) return;
                const partnerUid = activeThread.participantUids.find((x) => x !== myProfile.uid);
                if (partnerUid) {
                  void visitUserProfile({
                    uid: partnerUid,
                    fallbackProfile: {uid: partnerUid, displayName: activeThread.name},
                  });
                }
              }}
              className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
            >
              {(() => {
                const partnerUid = !activeThread.isGroup
                  ? activeThread.participantUids.find((x) => x !== myProfile.uid)
                  : undefined;
                const partnerProfile = partnerUid
                  ? publicProfiles.find((p) => p.uid === partnerUid)
                  : undefined;
                return (
                  <FramedAvatar
                    src={partnerProfile?.avatarUrl}
                    name={activeThread.name}
                    frameId={partnerProfile?.avatarFrame}
                    size="xs"
                  />
                );
              })()}
              <div className="flex-1 min-w-0">
                <b className="block text-sm truncate">{activeThread.name}</b>
                <small className="text-[10px] text-[#4ce0a0]">
                  ● Online {!activeThread.isGroup ? '· Tap to view profile' : ''}
                </small>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setCallState({mode: 'Audio', name: activeThread.name})}
              aria-label="Audio call"
              className="p-2 rounded-full hover:bg-white/10"
            >
              <Phone className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCallState({mode: 'Video', name: activeThread.name})}
              aria-label="Video call"
              className="p-2 rounded-full hover:bg-white/10"
            >
              <Video className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
            {activeChatMessages.map((m) => {
              const mine = m.senderUid === myProfile.uid;
              return (
                <div
                  key={m.id}
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                    mine
                      ? 'ml-auto bg-[#126dc5] text-white rounded-br-sm'
                      : isLight
                        ? 'bg-slate-100 text-slate-900'
                        : 'bg-[#123965] text-[#e7f3ff]'
                  }`}
                >
                  {!mine && activeThread.isGroup && (
                    <b className="block text-[10px] text-[#7cc4ff] mb-0.5">{m.senderName}</b>
                  )}
                  {m.mediaUrl && (
                    <img
                      src={m.mediaUrl}
                      alt="Chat media"
                      className="rounded-xl max-h-48 object-cover mb-1.5"
                    />
                  )}
                  <p className="whitespace-pre-wrap break-words">{m.text}</p>
                  <small className="block text-right text-[9px] opacity-70 mt-1">
                    {formatRelativeTime(m.createdAtMs)}
                  </small>
                </div>
              );
            })}
            <div ref={listBottomRef} />
          </div>

          <div className="px-3 pt-2 flex items-center gap-3 text-xs text-[#38a5ff]">
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <ImageIcon className="w-4 h-4" />
              <span>Photo</span>
              <input type="file" accept="image/*" hidden onChange={handleAttachPhoto} />
            </label>
            <button
              type="button"
              onClick={() => setMessageText((t) => `${t} 😊`)}
              className="inline-flex items-center gap-1"
            >
              <Smile className="w-4 h-4" />
              <span>Emoji</span>
            </button>
          </div>

          <form onSubmit={handleSend} className="flex items-center gap-2 p-3">
            <input
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="মেসেজ লিখুন..."
              maxLength={2000}
              className={`flex-1 rounded-full px-4 py-2.5 text-sm outline-none border ${
                isLight
                  ? 'bg-slate-50 border-slate-300 text-slate-900'
                  : 'bg-[#0a2a52] border-[#285887] text-white'
              }`}
            />
            <button
              type="submit"
              aria-label="Send message"
              className="w-10 h-10 rounded-full bg-[#1685f8] text-white flex items-center justify-center shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Search Users Overlay */}
      {showUserSearch && (
        <div
          className="fixed inset-0 z-[10060] bg-black/75 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowUserSearch(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-[#2a5789] bg-[#0a234c] text-white p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold">Search Users</h3>
              <button
                type="button"
                onClick={() => setShowUserSearch(false)}
                className="p-1.5 rounded-lg bg-[#163a70]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="search"
              value={userSearchText}
              onChange={(e) => setUserSearchText(e.target.value)}
              placeholder="নাম বা User ID দিয়ে খুঁজুন..."
              autoFocus
              className="w-full rounded-xl bg-[#071832] border border-[#2a4f7b] px-3.5 py-2.5 text-sm mb-3 outline-none"
            />
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {/^\d{3,10}$/.test(userSearchText.trim()) && (
                <button
                  type="button"
                  onClick={() => {
                    const targetId = userSearchText.trim();
                    setShowUserSearch(false);
                    void visitUserProfile({fimoId: targetId});
                  }}
                  className="w-full flex items-center justify-between p-2.5 rounded-xl bg-[#1685f8]/25 border border-[#38a5ff]/50 text-left"
                >
                  <span className="text-xs font-bold">
                    🔎 Visit ID: <b className="text-[#38a5ff]">{userSearchText.trim()}</b>
                  </span>
                  <span className="text-xs font-extrabold text-[#38a5ff]">Visit →</span>
                </button>
              )}
              {searchableUsers.map((u) => (
                <div
                  key={u.uid}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-[#102d5c]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserSearch(false);
                      void visitUserProfile({uid: u.uid, fimoId: u.fimoId, fallbackProfile: u});
                    }}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left"
                  >
                    <FramedAvatar
                      src={u.avatarUrl}
                      name={u.displayName}
                      frameId={u.avatarFrame}
                      size="xs"
                    />
                    <div className="flex-1 min-w-0">
                      <b className="block text-xs truncate">{u.displayName}</b>
                      <small className="text-[11px] text-[#9bb9dc]">
                        {isCeoLocationRole(u.roles, u.fimoId, u.role)
                          ? '🌎'
                          : isGlobalLocationRole(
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
                        ID: {u.fimoId}
                      </small>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserSearch(false);
                      void visitUserProfile({uid: u.uid, fimoId: u.fimoId, fallbackProfile: u});
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#163d78] text-[11px] font-bold text-[#cde1fa]"
                  >
                    Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserSearch(false);
                      void startDirectChat(u);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#1685f8] text-[11px] font-bold text-white"
                  >
                    Chat
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Create Group Modal */}
      {showGroupModal && (
        <div
          className="fixed inset-0 z-[10060] bg-black/75 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGroupModal(false);
          }}
        >
          <form
            onSubmit={handleCreateGroup}
            className="w-full max-w-md rounded-2xl border border-[#2a5789] bg-[#0a234c] text-white p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">👥 Create a Group</h3>
              <button
                type="button"
                onClick={() => setShowGroupModal(false)}
                className="p-1.5 rounded-lg bg-[#163a70]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              maxLength={40}
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group name (e.g. Fimo Friends)"
              className="w-full rounded-xl bg-[#071832] border border-[#2a4f7b] px-3.5 py-2.5 text-sm outline-none"
            />
            <textarea
              rows={2}
              maxLength={120}
              value={groupDesc}
              onChange={(e) => setGroupDesc(e.target.value)}
              placeholder="Group description (optional)"
              className="w-full rounded-xl bg-[#071832] border border-[#2a4f7b] px-3.5 py-2 text-sm outline-none"
            />
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              <p className="text-xs text-[#bcd4f0]">Add Members:</p>
              {publicProfiles
                .filter((u) => u.uid !== myProfile.uid)
                .map((u) => (
                  <label
                    key={u.uid}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-[#091c3a] text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedMembers.includes(u.uid)}
                      onChange={(e) =>
                        setSelectedMembers((prev) =>
                          e.target.checked ? [...prev, u.uid] : prev.filter((x) => x !== u.uid),
                        )
                      }
                      className="accent-[#1685f8]"
                    />
                    <span>
                      {u.displayName} (ID: {u.fimoId})
                    </span>
                  </label>
                ))}
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#1685f8] font-bold text-sm"
            >
              Create Group
            </button>
          </form>
        </div>
      )}

      {/* Call Modal */}
      {callState && (
        <div className="fixed inset-0 z-[10080] bg-[#04122d]/95 flex flex-col items-center justify-center text-white p-6 text-center">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#1685f8] to-[#5d3fd3] flex items-center justify-center text-3xl font-bold mb-4 animate-pulse">
            {callState.name.charAt(0).toUpperCase()}
          </div>
          <h3 className="text-xl font-bold">{callState.name}</h3>
          <p className="text-sm text-[#9bb9dc] mt-1">
            Fimo {callState.mode} Call Connecting...
          </p>
          <button
            type="button"
            onClick={() => setCallState(null)}
            className="mt-10 px-8 py-3 rounded-full bg-red-600 font-bold text-sm shadow-lg"
          >
            End Call
          </button>
        </div>
      )}
    </section>
  );
}
