import {
  BadgeCheck,
  Check,
  Copy,
  HeartHandshake,
  MessageSquare,
  Share2,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {useFimo} from '../contexts/FimoContext';
import {fimoCountryFlag, fimoCountryName} from '../data/fimoData';
import {buildProfileShareUrl, copyToClipboard} from '../utils/shareLink';
import {FramedAvatar} from './AvatarFrame';
import {
  RELATIONSHIP_META,
  RELATIONSHIP_TYPES,
  RelationshipBadge,
  resolveRelationshipPartner,
  SvgaRelationshipEmblem,
} from './RelationshipBadge';
import {isCeoLocationRole, isGlobalLocationRole, resolveUserRoles, RoleBadgeList} from './RoleBadge';
import {SvipBadge} from './SvipBadge';

export function UserProfileModal() {
  const {
    visitedProfile,
    closeVisitedProfile,
    visitUserProfile,
    myProfile,
    userPrivate,
    posts,
    publicProfiles,
    followingUids,
    toggleFollow,
    relationships,
    sendRelationshipRequest,
    acceptRelationshipRequest,
    removeRelationship,
    startDirectChat,
    showToast,
  } = useFimo();

  const [relBusy, setRelBusy] = useState(false);

  const isLight = userPrivate.theme === 'light';

  const userPosts = useMemo(() => {
    if (!visitedProfile) return [];
    return posts.filter(
      (p) =>
        p.authorUid === visitedProfile.uid ||
        (visitedProfile.fimoId && p.authorFimoId === visitedProfile.fimoId),
    );
  }, [posts, visitedProfile]);

  const visitedActiveRelationships = useMemo(() => {
    if (!visitedProfile) return [];
    return relationships.filter(
      (r) => r.status === 'active' && r.participantUids.includes(visitedProfile.uid),
    );
  }, [relationships, visitedProfile]);

  const pairRelationship = useMemo(() => {
    if (!visitedProfile || visitedProfile.uid === myProfile.uid) return null;
    return (
      relationships.find(
        (r) =>
          r.participantUids.includes(myProfile.uid) &&
          r.participantUids.includes(visitedProfile.uid),
      ) || null
    );
  }, [relationships, myProfile.uid, visitedProfile]);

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
      className="fixed inset-0 z-[10075] bg-black/80 backdrop-blur-sm flex items-stretch sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeVisitedProfile();
      }}
    >
      <div
        className={`relative w-full h-[100dvh] sm:h-auto sm:max-w-lg sm:max-h-[92vh] rounded-none sm:rounded-3xl border-0 sm:border overflow-hidden flex flex-col shadow-2xl ${
          isLight
            ? 'bg-white border-slate-200 text-slate-900'
            : 'bg-[#0a234c] border-[#265692] text-white'
        }`}
      >
        {/* Floating Header Actions */}
        <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
          <button
            type="button"
            onClick={closeVisitedProfile}
            aria-label="Close profile"
            className="pointer-events-auto w-9 h-9 rounded-full bg-black/55 text-white flex items-center justify-center backdrop-blur-sm hover:bg-black/75"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => void shareUserProfile()}
            aria-label="Share profile"
            className="pointer-events-auto w-9 h-9 rounded-full bg-black/55 text-white flex items-center justify-center backdrop-blur-sm hover:bg-black/75"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Cover */}
          <div className="relative h-44 bg-gradient-to-r from-[#123d78] via-[#071a36] to-[#1768b7]">
            {visitedProfile.coverUrl && (
              <img
                src={visitedProfile.coverUrl}
                alt={`${visitedProfile.displayName} cover`}
                className="w-full h-full object-cover object-top"
              />
            )}
          </div>

          <div className="px-4 pb-6">
            <div className="text-center">
              <div className="relative z-10 w-24 h-24 -mt-12 mx-auto flex items-center justify-center overflow-visible">
                <div
                  className={`rounded-full p-0.5 ${
                    visitedProfile.avatarFrame
                      ? 'bg-transparent'
                      : isLight
                        ? 'bg-white'
                        : 'bg-[#0a234c]'
                  }`}
                >
                  <FramedAvatar
                    src={visitedProfile.avatarUrl}
                    name={visitedProfile.displayName}
                    frameId={visitedProfile.avatarFrame}
                    size="xl"
                    fallbackClassName="bg-gradient-to-br from-[#1685f8] to-[#633eb8] text-white"
                  />
                </div>
              </div>

            <div className="flex items-center justify-center gap-1.5 mt-2.5 flex-wrap">
              <h2 className="text-lg font-extrabold">{visitedProfile.displayName}</h2>
              {visitedProfile.isVerified && (
                <BadgeCheck className="w-5 h-5 text-[#1685f8] fill-[#1685f8]/20" />
              )}
              <SvipBadge level={visitedProfile.svipLevel} size="sm" />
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
              {isCeoLocationRole(visitedProfile.roles, visitedProfile.fimoId, visitedProfile.role) ? (
                <span>🌎</span>
              ) : isGlobalLocationRole(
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

            {/* Relationship Action & Showcase (CP · Brother · Sister) */}
            {(!isMe || visitedActiveRelationships.length > 0) && (
              <div
                className={`rounded-2xl border p-3.5 text-left space-y-3 ${
                  isLight
                    ? 'bg-slate-50 border-slate-200 text-slate-900'
                    : 'bg-[#081d41] border-[#1f4d8a] text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <HeartHandshake className="w-4 h-4 text-pink-400" />
                    <h3 className="text-xs font-extrabold uppercase tracking-wider">
                      Relationships
                    </h3>
                  </div>
                  <span className="text-[11px] opacity-70">CP · Brother · Sister</span>
                </div>

                {!isMe && (
                  <div>
                    {pairRelationship?.status === 'active' ? (
                      <div
                        style={{background: RELATIONSHIP_META[pairRelationship.type].cardBg}}
                        className={`rounded-xl border ${RELATIONSHIP_META[pairRelationship.type].borderClass} p-2.5 flex items-center justify-between gap-2 text-white`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <RelationshipBadge type={pairRelationship.type} size="sm" />
                          <span className="text-xs font-bold truncate">Linked with you</span>
                        </div>
                        <button
                          type="button"
                          disabled={relBusy}
                          onClick={async () => {
                            setRelBusy(true);
                            try {
                              await removeRelationship(pairRelationship.relId);
                            } finally {
                              setRelBusy(false);
                            }
                          }}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-black/35 hover:bg-black/55 text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Unlink</span>
                        </button>
                      </div>
                    ) : pairRelationship?.status === 'pending' &&
                      pairRelationship.targetUid === myProfile.uid ? (
                      <div
                        className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 ${
                          isLight
                            ? 'bg-pink-50 border-pink-200'
                            : 'bg-[#103064] border-pink-400/40'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <RelationshipBadge type={pairRelationship.type} size="xs" />
                          <span className="text-xs font-bold truncate">Requested you</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={relBusy}
                            onClick={async () => {
                              setRelBusy(true);
                              try {
                                await acceptRelationshipRequest(pairRelationship.relId);
                              } finally {
                                setRelBusy(false);
                              }
                            }}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Accept</span>
                          </button>
                          <button
                            type="button"
                            disabled={relBusy}
                            onClick={async () => {
                              setRelBusy(true);
                              try {
                                await removeRelationship(pairRelationship.relId);
                              } finally {
                                setRelBusy(false);
                              }
                            }}
                            className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50 ${
                              isLight
                                ? 'bg-slate-200 text-slate-700'
                                : 'bg-[#1a4380] text-white'
                            }`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : pairRelationship?.status === 'pending' ? (
                      <div
                        className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 ${
                          isLight
                            ? 'bg-white border-slate-200'
                            : 'bg-[#0c2652] border-[#255594]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <RelationshipBadge type={pairRelationship.type} size="xs" />
                          <span className="text-xs opacity-80 truncate">Request pending</span>
                        </div>
                        <button
                          type="button"
                          disabled={relBusy}
                          onClick={async () => {
                            setRelBusy(true);
                            try {
                              await removeRelationship(pairRelationship.relId);
                            } finally {
                              setRelBusy(false);
                            }
                          }}
                          className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 disabled:opacity-50 ${
                            isLight
                              ? 'bg-slate-200 text-slate-800'
                              : 'bg-[#173e78] text-[#d5e7ff]'
                          }`}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        {RELATIONSHIP_TYPES.map((t) => {
                          const meta = RELATIONSHIP_META[t];
                          return (
                            <button
                              key={t}
                              type="button"
                              disabled={relBusy}
                              style={{background: meta.cardBg}}
                              onClick={async () => {
                                setRelBusy(true);
                                try {
                                  await sendRelationshipRequest({
                                    targetUid: visitedProfile.uid,
                                    targetFimoId: visitedProfile.fimoId,
                                    type: t,
                                  });
                                } finally {
                                  setRelBusy(false);
                                }
                              }}
                              className={`min-h-[44px] rounded-xl border ${meta.borderClass} px-2 py-2 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 hover:brightness-110 transition disabled:opacity-50`}
                            >
                              <SvgaRelationshipEmblem type={t} sizePx={16} />
                              <span>+ {meta.shortLabel}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {visitedActiveRelationships.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {visitedActiveRelationships.map((rel) => {
                      const partner = resolveRelationshipPartner(
                        rel,
                        visitedProfile.uid,
                        publicProfiles,
                      );
                      const meta = RELATIONSHIP_META[rel.type];
                      return (
                        <button
                          key={rel.relId}
                          type="button"
                          onClick={() =>
                            void visitUserProfile({
                              uid: partner.uid,
                              fimoId: partner.fimoId,
                              fallbackProfile: partner.profile,
                            })
                          }
                          style={{background: meta.cardBg}}
                          className={`rounded-xl border ${meta.borderClass} p-2.5 text-white flex items-center gap-2.5 text-left hover:brightness-110 transition`}
                        >
                          <FramedAvatar
                            src={partner.avatarUrl}
                            name={partner.displayName}
                            frameId={partner.avatarFrame}
                            size="sm"
                            fallbackClassName="bg-[#1685f8] text-white"
                          />
                          <div className="min-w-0 flex-1">
                            <RelationshipBadge type={rel.type} size="xs" />
                            <b className="text-xs font-extrabold block truncate mt-1">
                              {partner.displayName}
                            </b>
                            <small className="text-[10px] text-white/75 block truncate">
                              ID: {partner.fimoId || partner.uid}
                            </small>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}
