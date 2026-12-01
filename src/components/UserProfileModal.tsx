import {
  BadgeCheck,
  Copy,
  Heart,
  MessageSquare,
  Share2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {useFimo} from '../contexts/FimoContext';
import {fimoCountryFlag, fimoCountryName} from '../data/fimoData';
import {formatRelativeTime} from '../utils/imageCompress';
import {buildProfileShareUrl, copyToClipboard} from '../utils/shareLink';
import {isGlobalLocationRole, resolveUserRoles, RoleBadgeList} from './RoleBadge';

export function UserProfileModal() {
  const {
    visitedProfile,
    closeVisitedProfile,
    myProfile,
    userPrivate,
    posts,
    followingUids,
    toggleFollow,
    toggleLikePost,
    startDirectChat,
    showToast,
  } = useFimo();

  const [tab, setTab] = useState<'all' | 'photos' | 'reels'>('all');

  const isLight = userPrivate.theme === 'light';

  const userPosts = useMemo(() => {
    if (!visitedProfile) return [];
    return posts.filter(
      (p) =>
        p.authorUid === visitedProfile.uid ||
        (visitedProfile.fimoId && p.authorFimoId === visitedProfile.fimoId),
    );
  }, [posts, visitedProfile]);

  const userPhotos = useMemo(
    () => userPosts.filter((p) => p.mediaType === 'photo' && p.mediaUrl),
    [userPosts],
  );

  const userReels = useMemo(
    () => userPosts.filter((p) => p.isReel || p.mediaType === 'video'),
    [userPosts],
  );

  if (!visitedProfile) return null;

  const isMe = visitedProfile.uid === myProfile.uid;
  const isFollowing = followingUids.includes(visitedProfile.uid);
  const displayFollowers = Math.max(
    visitedProfile.followersCount || 0,
    isFollowing ? 1 : 0,
  );

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(visitedProfile.fimoId);
      showToast(`Fimo ID ${visitedProfile.fimoId} কপি হয়েছে!`, 'success');
    } catch {
      showToast(`ID: ${visitedProfile.fimoId}`, 'info');
    }
  };

  const shareUserProfile = async () => {
    const profileUrl = buildProfileShareUrl(visitedProfile.fimoId, visitedProfile.uid);
    const copied = await copyToClipboard(profileUrl);
    if (copied) {
      showToast('Profile link copied to clipboard!', 'success');
    } else {
      showToast(profileUrl, 'info');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${visitedProfile.displayName} Profile`}
      className="fixed inset-0 z-[10075] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeVisitedProfile();
      }}
    >
      <div
        className={`w-full sm:max-w-lg max-h-[92vh] rounded-t-3xl sm:rounded-3xl border overflow-hidden flex flex-col shadow-2xl ${
          isLight
            ? 'bg-white border-slate-200 text-slate-900'
            : 'bg-[#0a234c] border-[#265692] text-white'
        }`}
      >
        {/* Cover & Header Actions */}
        <div className="relative h-36 bg-gradient-to-r from-[#123d78] via-[#071a36] to-[#1768b7] shrink-0">
          {visitedProfile.coverUrl && (
            <img
              src={visitedProfile.coverUrl}
              alt={`${visitedProfile.displayName} cover`}
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
            <button
              type="button"
              onClick={closeVisitedProfile}
              aria-label="Close profile"
              className="w-9 h-9 rounded-full bg-black/55 text-white flex items-center justify-center backdrop-blur-sm hover:bg-black/75"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void shareUserProfile()}
              aria-label="Share profile"
              className="w-9 h-9 rounded-full bg-black/55 text-white flex items-center justify-center backdrop-blur-sm hover:bg-black/75"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 pb-6">
          <div className="text-center">
            <div
              className={`relative w-22 h-22 -mt-11 mx-auto rounded-full border-4 overflow-hidden flex items-center justify-center text-2xl font-extrabold text-white bg-gradient-to-br from-[#1685f8] to-[#633eb8] ${
                isLight ? 'border-white' : 'border-[#0a234c]'
              }`}
            >
              {visitedProfile.avatarUrl ? (
                <img
                  src={visitedProfile.avatarUrl}
                  alt={visitedProfile.displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                visitedProfile.displayName.charAt(0).toUpperCase()
              )}
            </div>

            <div className="flex items-center justify-center gap-1.5 mt-2.5 flex-wrap">
              <h2 className="text-lg font-extrabold">{visitedProfile.displayName}</h2>
              {visitedProfile.isVerified && (
                <BadgeCheck className="w-5 h-5 text-[#1685f8] fill-[#1685f8]/20" />
              )}
            </div>

            <div className="flex items-center justify-center gap-1.5 text-xs opacity-80 mt-0.5">
              <span>
                ID: <b>{visitedProfile.fimoId}</b>
              </span>
              <button
                type="button"
                onClick={() => void copyId()}
                aria-label="Copy user ID"
                className="text-[#38a5ff]"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center justify-center gap-3 text-xs mt-1.5 opacity-85">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    visitedProfile.status === 'Offline' ? 'bg-slate-400' : 'bg-[#35d58a]'
                  }`}
                />
                {visitedProfile.status || 'Online'}
              </span>
              {isGlobalLocationRole(
                resolveUserRoles({
                  roles: visitedProfile.roles,
                  role: visitedProfile.role,
                  isReseller: visitedProfile.isReseller,
                  fimoId: visitedProfile.fimoId,
                }),
                visitedProfile.fimoId,
              ) ? (
                <span>🌐 Global</span>
              ) : (
                visitedProfile.showLocation !== false &&
                visitedProfile.countryCode && (
                  <span>
                    {fimoCountryFlag(visitedProfile.countryCode)}{' '}
                    {fimoCountryName(visitedProfile.countryCode)}
                  </span>
                )
              )}
            </div>

            <RoleBadgeList
              roles={visitedProfile.roles}
              role={visitedProfile.role}
              isReseller={visitedProfile.isReseller}
              fimoId={visitedProfile.fimoId}
              assignedCountry={visitedProfile.assignedCountry}
              countryCode={visitedProfile.countryCode}
              hideTags={Boolean(visitedProfile.hideTags)}
              size="sm"
              className="justify-center mt-2"
            />

            {/* Stats Row */}
            <div className="flex items-center justify-center gap-6 my-3.5 text-xs">
              <div className="text-center">
                <b className="block text-base">{displayFollowers}</b>
                <span className="opacity-70">Followers</span>
              </div>
              <span className="opacity-20">|</span>
              <div className="text-center">
                <b className="block text-base">{visitedProfile.followingCount || 0}</b>
                <span className="opacity-70">Following</span>
              </div>
              <span className="opacity-20">|</span>
              <div className="text-center">
                <b className="block text-base">{userPosts.length}</b>
                <span className="opacity-70">Posts</span>
              </div>
            </div>

            {visitedProfile.bio && (
              <p className="text-xs opacity-85 max-w-sm mx-auto mb-4 leading-relaxed">
                {visitedProfile.bio}
              </p>
            )}

            {/* Follow, Message & Share Actions */}
            {!isMe ? (
              <div className="flex gap-2 max-w-sm mx-auto mb-5">
                <button
                  type="button"
                  onClick={() => void toggleFollow(visitedProfile.uid)}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition ${
                    isFollowing
                      ? isLight
                        ? 'bg-slate-200 text-slate-800'
                        : 'bg-[#163a70] text-[#cde1fa]'
                      : 'bg-[#1685f8] text-white shadow'
                  }`}
                >
                  {isFollowing ? (
                    <>
                      <UserCheck className="w-4 h-4" />
                      <span>Following</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>Follow</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = visitedProfile;
                    closeVisitedProfile();
                    void startDirectChat(target);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#1685f8] to-[#4b4ce6] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Message</span>
                </button>
                <button
                  type="button"
                  onClick={() => void shareUserProfile()}
                  aria-label="Copy profile link"
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1 ${
                    isLight
                      ? 'bg-slate-200 text-slate-800'
                      : 'bg-[#14396f] text-[#dbeafe]'
                  }`}
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share</span>
                </button>
              </div>
            ) : (
              <div className="max-w-xs mx-auto mb-5">
                <button
                  type="button"
                  onClick={() => void shareUserProfile()}
                  className="w-full py-2.5 rounded-xl bg-[#1685f8] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Copy Profile Link</span>
                </button>
              </div>
            )}
          </div>

          {/* Profile Content Tabs */}
          <div
            className={`flex p-1 rounded-xl mb-3 ${
              isLight ? 'bg-slate-100' : 'bg-[#071a38]'
            }`}
          >
            {(['all', 'photos', 'reels'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`flex-1 py-2 rounded-lg text-xs font-bold capitalize ${
                  tab === t
                    ? 'bg-[#174a83] text-white'
                    : isLight
                      ? 'text-slate-600'
                      : 'text-[#aac6e5]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {tab === 'all' && (
            <div className="space-y-2.5">
              {userPosts.length === 0 ? (
                <div className="p-6 text-center text-xs opacity-70 rounded-2xl border border-dashed border-white/20">
                  এখনো কোনো পোস্ট নেই।
                </div>
              ) : (
                userPosts.map((p) => (
                  <div
                    key={p.id}
                    className={`rounded-2xl border p-3 ${
                      isLight
                        ? 'bg-slate-50 border-slate-200'
                        : 'bg-[#0d2a54] border-[#1c4678]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <b>{p.authorName}</b>
                      <span className="opacity-65">{formatRelativeTime(p.createdAtMs)}</span>
                    </div>
                    {p.text && <p className="text-xs leading-relaxed mb-2">{p.text}</p>}
                    {p.mediaType === 'photo' && p.mediaUrl && (
                      <img
                        src={p.mediaUrl}
                        alt=""
                        className="w-full max-h-56 rounded-xl object-cover mb-2"
                      />
                    )}
                    {p.mediaType === 'video' && p.mediaUrl && (
                      <video
                        src={p.mediaUrl}
                        controls
                        playsInline
                        className="w-full max-h-56 rounded-xl bg-black mb-2"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => void toggleLikePost(p.id)}
                      className="inline-flex items-center gap-1 text-xs opacity-85"
                    >
                      <Heart
                        className={`w-4 h-4 ${p.likedByMe ? 'fill-[#ff477e] text-[#ff477e]' : ''}`}
                      />
                      <span>{p.likesCount}</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'photos' && (
            <div className="grid grid-cols-3 gap-2">
              {userPhotos.length === 0 ? (
                <p className="col-span-3 text-center text-xs opacity-70 py-6">কোনো ছবি নেই।</p>
              ) : (
                userPhotos.map((p) => (
                  <img
                    key={p.id}
                    src={p.mediaUrl}
                    alt=""
                    className="aspect-square w-full rounded-xl object-cover"
                  />
                ))
              )}
            </div>
          )}

          {tab === 'reels' && (
            <div className="grid grid-cols-2 gap-2">
              {userReels.length === 0 ? (
                <p className="col-span-2 text-center text-xs opacity-70 py-6">কোনো রিলস নেই।</p>
              ) : (
                userReels.map((p) => (
                  <video
                    key={p.id}
                    src={p.mediaUrl}
                    controls
                    className="aspect-[9/16] w-full rounded-xl bg-black object-cover"
                  />
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
