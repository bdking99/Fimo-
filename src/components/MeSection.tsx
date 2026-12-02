import {
  BadgeCheck,
  Camera,
  Check,
  Copy,
  Crown,
  HeartHandshake,
  Pencil,
  Plus,
  Settings,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {useFimo} from '../contexts/FimoContext';
import {
  FIMO_COUNTRY_CODES,
  fimoCountryFlag,
  fimoCountryName,
} from '../data/fimoData';
import {getSvipTier, normalizeSvipLevel} from '../data/svipTiers';
import type {PublicProfile, RelationshipType} from '../types/fimo';
import {compressImageFile} from '../utils/imageCompress';
import {buildProfileShareUrl, copyToClipboard} from '../utils/shareLink';
import {FramedAvatar} from './AvatarFrame';
import {
  RELATIONSHIP_META,
  RELATIONSHIP_TYPES,
  RelationshipBadge,
  resolveRelationshipPartner,
  SvgaRelationshipEmblem,
} from './RelationshipBadge';
import {isCeoLocationRole, isGlobalLocationRole, RoleBadgeList} from './RoleBadge';
import {SvipBadge} from './SvipBadge';

export function MeSection() {
  const {
    myProfile,
    userPrivate,
    updateProfile,
    followingUids,
    followerUids,
    publicProfiles,
    relationships,
    incomingRelationshipRequests,
    outgoingRelationshipRequests,
    sendRelationshipRequest,
    acceptRelationshipRequest,
    removeRelationship,
    visitUserProfile,
    canAccessAdminPanel,
    myRoles,
    navigateTo,
    showToast,
  } = useFimo();

  const [connectionsModal, setConnectionsModal] = useState<'followers' | 'following' | 'friends' | null>(null);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editName, setEditName] = useState(myProfile.displayName);
  const [editBio, setEditBio] = useState(myProfile.bio || '');
  const [editCountry, setEditCountry] = useState((myProfile.countryCode || 'BD').toUpperCase());
  const [editStatus, setEditStatus] = useState<PublicProfile['status']>(myProfile.status || 'Online');
  const [savingProfile, setSavingProfile] = useState(false);

  const [showAddRelationship, setShowAddRelationship] = useState(false);
  const [relType, setRelType] = useState<RelationshipType>('cp');
  const [relTargetFimoId, setRelTargetFimoId] = useState('');
  const [relNote, setRelNote] = useState('');
  const [relBusyId, setRelBusyId] = useState<string | null>(null);
  const [sendingRel, setSendingRel] = useState(false);

  const myActiveRelationships = useMemo(
    () =>
      relationships.filter(
        (r) => r.status === 'active' && r.participantUids.includes(myProfile.uid),
      ),
    [relationships, myProfile.uid],
  );
  const myCpBond = useMemo(
    () => myActiveRelationships.find((r) => r.type === 'cp') || null,
    [myActiveRelationships],
  );
  const mySiblingBonds = useMemo(
    () => myActiveRelationships.filter((r) => r.type === 'brother' || r.type === 'sister'),
    [myActiveRelationships],
  );
  const quickPickUsers = useMemo(() => {
    const friendSet = new Set([...followingUids, ...followerUids]);
    const list = publicProfiles.filter((p) => p.uid !== myProfile.uid);
    list.sort((a, b) => Number(friendSet.has(b.uid)) - Number(friendSet.has(a.uid)));
    return list.slice(0, 8);
  }, [publicProfiles, followingUids, followerUids, myProfile.uid]);

  const openEditProfileModal = () => {
    setEditName(myProfile.displayName || '');
    setEditBio(myProfile.bio || '');
    setEditCountry((myProfile.countryCode || 'BD').toUpperCase());
    setEditStatus(myProfile.status || 'Online');
    setShowEditProfile(true);
  };

  const isLight = userPrivate.theme === 'light';
  const currentSvipLevel = normalizeSvipLevel(userPrivate.svipLevel ?? myProfile.svipLevel);
  const currentSvipTier = getSvipTier(currentSvipLevel);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await compressImageFile(file, 480, 0.78);
      await updateProfile({avatarUrl: url});
    } catch {
      showToast('প্রোফাইল ছবি আপলোড করা যায়নি।', 'error');
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await compressImageFile(file, 960, 0.75);
      await updateProfile({coverUrl: url});
    } catch {
      showToast('কভার ছবি আপলোড করা যায়নি।', 'error');
    }
  };

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(myProfile.fimoId);
      showToast(`Fimo ID ${myProfile.fimoId} কপি হয়েছে!`, 'success');
    } catch {
      showToast(`ID: ${myProfile.fimoId}`, 'info');
    }
  };

  const shareProfile = async () => {
    const profileUrl = buildProfileShareUrl(myProfile.fimoId, myProfile.uid);
    const copied = await copyToClipboard(profileUrl);
    if (copied) {
      showToast('Profile link copied to clipboard!', 'success');
    } else {
      showToast(profileUrl, 'info');
    }
  };

  return (
    <section className="px-4 pt-3 pb-24 max-w-2xl mx-auto space-y-4">
      {/* Profile Card */}
      <div
        className={`rounded-2xl border overflow-hidden shadow-md ${
          isLight ? 'bg-white border-slate-200' : 'bg-[#0a2858] border-[#194783]'
        }`}
      >
        <div className="relative h-44 bg-gradient-to-r from-[#123d78] via-[#071a36] to-[#1768b7]">
          {myProfile.coverUrl && (
            <img src={myProfile.coverUrl} alt="Cover" className="w-full h-full object-cover" />
          )}
          <div className="absolute top-3 right-3 flex items-center gap-2">
            {canAccessAdminPanel && (
              <button
                type="button"
                onClick={() => navigateTo('admin')}
                aria-label="Admin Panel"
                className="w-9 h-9 rounded-full bg-[#1685f8] text-white flex items-center justify-center shadow-lg"
              >
                <ShieldCheck className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={openEditProfileModal}
              aria-label="Edit Profile"
              className="w-9 h-9 rounded-full bg-black/50 text-white flex items-center justify-center backdrop-blur-sm"
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={shareProfile}
              aria-label="Share profile"
              className="w-9 h-9 rounded-full bg-black/50 text-white flex items-center justify-center backdrop-blur-sm"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigateTo('settings')}
              aria-label="Settings"
              className="w-9 h-9 rounded-full bg-black/50 text-white flex items-center justify-center backdrop-blur-sm"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
          <label className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 text-white text-[11px] font-bold cursor-pointer border border-white/20">
            <Camera className="w-3.5 h-3.5" />
            <span>Change Cover</span>
            <input type="file" accept="image/*" hidden onChange={handleCoverUpload} />
          </label>
        </div>

        <div className="px-4 pb-5 text-center">
          <div className="relative w-24 h-24 -mt-12 mx-auto flex items-center justify-center overflow-visible">
            <div
              className={`rounded-full p-0.5 ${
                myProfile.avatarFrame || userPrivate.avatarFrame
                  ? 'bg-transparent'
                  : isLight
                    ? 'bg-white'
                    : 'bg-[#0a2858]'
              }`}
            >
              <FramedAvatar
                src={myProfile.avatarUrl}
                name={myProfile.displayName}
                frameId={myProfile.avatarFrame || userPrivate.avatarFrame}
                size="xl"
                fallbackClassName="bg-[#123b70] text-white"
              />
            </div>
            <label className="absolute bottom-0 right-0 z-20 w-7 h-7 rounded-full bg-[#1685f8] border-2 border-white text-white flex items-center justify-center cursor-pointer shadow">
              <Camera className="w-3.5 h-3.5" />
              <input type="file" accept="image/*" hidden onChange={handleAvatarUpload} />
            </label>
          </div>

          <div className="flex items-center justify-center gap-1.5 mt-2.5 flex-wrap">
            <h2 className="text-xl font-extrabold">{myProfile.displayName}</h2>
            {myProfile.isVerified && (
              <BadgeCheck className="w-5 h-5 text-[#1685f8] fill-[#1685f8]/20" />
            )}
            <SvipBadge level={currentSvipLevel} size="sm" />
          </div>

          <div className="flex items-center justify-center gap-1.5 text-xs opacity-80 mt-1">
            <span>ID: <b>{myProfile.fimoId}</b></span>
            <button type="button" onClick={copyId} aria-label="Copy ID" className="text-[#38a5ff]">
              <Copy className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center justify-center gap-3 text-xs mt-1.5 opacity-85">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#35d58a]" />
              {myProfile.status}
            </span>
            {isCeoLocationRole(myRoles, myProfile.fimoId, myProfile.role || userPrivate.role) ? (
              <span>🌎</span>
            ) : isGlobalLocationRole(myRoles, myProfile.fimoId) ? (
              <span>🌐 Global</span>
            ) : (
              myProfile.showLocation && (
                <span>
                  {fimoCountryFlag(myProfile.countryCode)} {fimoCountryName(myProfile.countryCode)}
                </span>
              )
            )}
          </div>

          <RoleBadgeList
            roles={myRoles}
            role={myProfile.role || userPrivate.role}
            isReseller={myProfile.isReseller || userPrivate.isReseller}
            fimoId={myProfile.fimoId}
            assignedCountry={myProfile.assignedCountry || userPrivate.assignedCountry}
            countryCode={myProfile.countryCode}
            hideTags={Boolean(myProfile.hideTags ?? userPrivate.hideTags)}
            size="sm"
            className="justify-center mt-2"
          />

          <div className="flex items-center justify-center gap-6 my-3.5 text-xs">
            <button
              type="button"
              onClick={() => setConnectionsModal('followers')}
              className="text-center"
            >
              <b className="block text-base">{Math.max(followerUids.length, myProfile.followersCount)}</b>
              <span className="opacity-70">Followers</span>
            </button>
            <span className="opacity-20">|</span>
            <button
              type="button"
              onClick={() => setConnectionsModal('following')}
              className="text-center"
            >
              <b className="block text-base">{followingUids.length}</b>
              <span className="opacity-70">Following</span>
            </button>
            <span className="opacity-20">|</span>
            <button
              type="button"
              onClick={() => setConnectionsModal('friends')}
              className="text-center"
            >
              <b className="block text-base">
                {followingUids.filter((id) => followerUids.includes(id)).length}
              </b>
              <span className="opacity-70">Friends</span>
            </button>
          </div>

          <p className="text-xs opacity-85 max-w-sm mx-auto">{myProfile.bio}</p>
        </div>
      </div>

      {/* Quick Actions: SVGA Frame Shop & Fimo SVIP 1–10 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => navigateTo('shop')}
          className={`w-full rounded-2xl border p-4 flex items-center justify-between gap-3 shadow-sm transition ${
            isLight
              ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 text-slate-900 hover:border-blue-400'
              : 'bg-gradient-to-r from-[#0d2d63] via-[#133b7a] to-[#23266d] border-[#2e63a8] text-white hover:border-[#38a5ff]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0 text-left">
            <span className="w-11 h-11 rounded-2xl bg-[#1685f8]/25 border border-[#38a5ff]/40 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-[#38a5ff]" />
            </span>
            <div className="min-w-0">
              <b className="text-sm font-extrabold block truncate">SVGA Frame Shop</b>
              <small className="text-xs opacity-75 block truncate">
                {userPrivate.avatarFrame || myProfile.avatarFrame
                  ? 'Active frame equipped · Customize'
                  : 'Animated frames from 300 💎'}
              </small>
            </div>
          </div>
          <span className="min-h-[38px] px-3 py-2 rounded-xl bg-[#1685f8] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 shadow">
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Shop</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('svip')}
          className={`w-full rounded-2xl border p-4 flex items-center justify-between gap-3 shadow-sm transition ${
            isLight
              ? 'bg-gradient-to-r from-amber-50 to-yellow-50 border-amber-200 text-slate-900 hover:border-amber-400'
              : 'bg-gradient-to-r from-[#24163d] via-[#1c2356] to-[#3c270b] border-amber-400/40 text-white hover:border-amber-300'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0 text-left">
            <span className="w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5 text-amber-300" />
            </span>
            <div className="min-w-0">
              <b className="text-sm font-extrabold block truncate">Fimo SVIP 1–10</b>
              <small className="text-xs opacity-80 block truncate">
                {currentSvipTier
                  ? `${currentSvipTier.code} · ${currentSvipTier.title} active`
                  : 'Unlock SVIP 1 to SVIP 10 rank'}
              </small>
            </div>
          </div>
          <span className="min-h-[38px] px-3 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 shadow">
            <Crown className="w-3.5 h-3.5" />
            <span>{currentSvipLevel > 0 ? `SVIP ${currentSvipLevel}` : 'SVIP'}</span>
          </span>
        </button>
      </div>

      {/* Relationships: CP · Brother · Sister */}
      <div
        className={`rounded-2xl border p-4 shadow-md space-y-3.5 ${
          isLight
            ? 'bg-white border-slate-200 text-slate-900'
            : 'bg-[#0a2858] border-[#194783] text-white'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                isLight
                  ? 'bg-pink-50 border-pink-200 text-pink-600'
                  : 'bg-pink-500/15 border-pink-400/35 text-pink-300'
              }`}
            >
              <HeartHandshake className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-extrabold">Relationships</h3>
                {incomingRelationshipRequests.length > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-pink-500 text-white text-[10px] font-extrabold">
                    {incomingRelationshipRequests.length} Request
                    {incomingRelationshipRequests.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <p className="text-xs opacity-75 truncate">CP · Brother · Sister</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setRelType(myCpBond ? 'brother' : 'cp');
              setRelTargetFimoId('');
              setRelNote('');
              setShowAddRelationship(true);
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#1685f8] hover:bg-[#1070d8] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 shadow transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </div>

        {/* Incoming Relationship Requests */}
        {incomingRelationshipRequests.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-pink-400">
              Incoming Requests
            </p>
            {incomingRelationshipRequests.map((req) => {
              const sender = resolveRelationshipPartner(req, myProfile.uid, publicProfiles);
              const busy = relBusyId === req.relId;
              return (
                <div
                  key={req.relId}
                  className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isLight
                      ? 'bg-pink-50/70 border-pink-200'
                      : 'bg-[#0f3168] border-pink-400/35'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      void visitUserProfile({
                        uid: sender.uid,
                        fimoId: sender.fimoId,
                        fallbackProfile: sender.profile,
                      })
                    }
                    className="flex items-center gap-2.5 min-w-0 text-left"
                  >
                    <FramedAvatar
                      src={sender.avatarUrl}
                      name={sender.displayName}
                      frameId={sender.avatarFrame}
                      size="sm"
                      fallbackClassName="bg-[#1685f8] text-white"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-extrabold truncate">{sender.displayName}</span>
                        <RelationshipBadge type={req.type} size="xs" />
                      </div>
                      <p className="text-[11px] opacity-75 truncate">
                        ID: {sender.fimoId || sender.uid}
                        {req.note ? ` · "${req.note}"` : ''}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setRelBusyId(req.relId);
                        try {
                          await acceptRelationshipRequest(req.relId);
                        } finally {
                          setRelBusyId(null);
                        }
                      }}
                      className="min-h-[44px] flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1 disabled:opacity-50 transition"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setRelBusyId(req.relId);
                        try {
                          await removeRelationship(req.relId);
                        } finally {
                          setRelBusyId(null);
                        }
                      }}
                      className={`min-h-[44px] flex-1 sm:flex-none px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 disabled:opacity-50 transition ${
                        isLight
                          ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                          : 'bg-[#163d78] text-[#cde1fa] hover:bg-[#1e4d94]'
                      }`}
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Decline</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Featured CP Bond */}
        {myCpBond && (() => {
          const partner = resolveRelationshipPartner(myCpBond, myProfile.uid, publicProfiles);
          const busy = relBusyId === myCpBond.relId;
          return (
            <div
              style={{background: RELATIONSHIP_META.cp.cardBg}}
              className="rounded-2xl border border-pink-400/55 p-3.5 text-white shadow-md"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <RelationshipBadge type="cp" size="sm" />
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setRelBusyId(myCpBond.relId);
                    try {
                      await removeRelationship(myCpBond.relId);
                    } finally {
                      setRelBusyId(null);
                    }
                  }}
                  aria-label="Remove CP"
                  className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-black/35 hover:bg-black/55 text-pink-100 text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Unlink</span>
                </button>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <FramedAvatar
                    src={myProfile.avatarUrl}
                    name={myProfile.displayName}
                    frameId={myProfile.avatarFrame || userPrivate.avatarFrame}
                    size="md"
                    fallbackClassName="bg-[#123b70] text-white"
                  />
                  <div className="min-w-0">
                    <b className="text-xs font-extrabold block truncate">{myProfile.displayName}</b>
                    <small className="text-[10px] text-pink-100/80 block truncate">
                      ID: {myProfile.fimoId}
                    </small>
                  </div>
                </div>

                <div className="shrink-0 flex flex-col items-center justify-center px-1">
                  <SvgaRelationshipEmblem type="cp" sizePx={24} />
                </div>

                <button
                  type="button"
                  onClick={() =>
                    void visitUserProfile({
                      uid: partner.uid,
                      fimoId: partner.fimoId,
                      fallbackProfile: partner.profile,
                    })
                  }
                  className="flex items-center gap-2 min-w-0 flex-1 justify-end text-right hover:opacity-90 transition"
                >
                  <div className="min-w-0">
                    <b className="text-xs font-extrabold block truncate">{partner.displayName}</b>
                    <small className="text-[10px] text-pink-100/80 block truncate">
                      ID: {partner.fimoId || partner.uid}
                    </small>
                  </div>
                  <FramedAvatar
                    src={partner.avatarUrl}
                    name={partner.displayName}
                    frameId={partner.avatarFrame}
                    size="md"
                    fallbackClassName="bg-pink-600 text-white"
                  />
                </button>
              </div>
              {myCpBond.note && (
                <p className="mt-2.5 pt-2 border-t border-white/15 text-[11px] text-pink-100/90 text-center italic">
                  "{myCpBond.note}"
                </p>
              )}
            </div>
          );
        })()}

        {/* Brother & Sister Bonds */}
        {mySiblingBonds.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {mySiblingBonds.map((rel) => {
              const partner = resolveRelationshipPartner(rel, myProfile.uid, publicProfiles);
              const meta = RELATIONSHIP_META[rel.type];
              const busy = relBusyId === rel.relId;
              return (
                <div
                  key={rel.relId}
                  style={{background: meta.cardBg}}
                  className={`rounded-xl border ${meta.borderClass} p-3 text-white flex items-center justify-between gap-2.5`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      void visitUserProfile({
                        uid: partner.uid,
                        fimoId: partner.fimoId,
                        fallbackProfile: partner.profile,
                      })
                    }
                    className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                  >
                    <FramedAvatar
                      src={partner.avatarUrl}
                      name={partner.displayName}
                      frameId={partner.avatarFrame}
                      size="sm"
                      fallbackClassName="bg-[#1685f8] text-white"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <RelationshipBadge type={rel.type} size="xs" />
                      </div>
                      <b className="text-xs font-extrabold block truncate mt-1">
                        {partner.displayName}
                      </b>
                      <small className="text-[10px] text-white/75 block truncate">
                        ID: {partner.fimoId || partner.uid}
                        {rel.note ? ` · ${rel.note}` : ''}
                      </small>
                    </div>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setRelBusyId(rel.relId);
                      try {
                        await removeRelationship(rel.relId);
                      } finally {
                        setRelBusyId(null);
                      }
                    }}
                    aria-label={`Remove ${meta.shortLabel}`}
                    className="min-w-[40px] min-h-[40px] rounded-lg bg-black/30 hover:bg-black/50 text-white/85 flex items-center justify-center shrink-0 disabled:opacity-50 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Outgoing Pending Requests */}
        {outgoingRelationshipRequests.length > 0 && (
          <div className="space-y-2 pt-1">
            <p className="text-[11px] font-extrabold uppercase tracking-wider opacity-70">
              Sent Requests
            </p>
            {outgoingRelationshipRequests.map((req) => {
              const target = resolveRelationshipPartner(req, myProfile.uid, publicProfiles);
              const busy = relBusyId === req.relId;
              return (
                <div
                  key={req.relId}
                  className={`rounded-xl border p-2.5 flex items-center justify-between gap-2.5 ${
                    isLight
                      ? 'bg-slate-50 border-slate-200'
                      : 'bg-[#081f44] border-[#1d4b88]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FramedAvatar
                      src={target.avatarUrl}
                      name={target.displayName}
                      frameId={target.avatarFrame}
                      size="sm"
                      fallbackClassName="bg-[#1685f8] text-white"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold truncate">{target.displayName}</span>
                        <RelationshipBadge type={req.type} size="xs" />
                      </div>
                      <small className="text-[10px] opacity-70 block truncate">
                        ID: {target.fimoId || target.uid} · Waiting for accept
                      </small>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setRelBusyId(req.relId);
                      try {
                        await removeRelationship(req.relId);
                      } finally {
                        setRelBusyId(null);
                      }
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 disabled:opacity-50 ${
                      isLight
                        ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                        : 'bg-[#153a6e] text-[#cfe3ff] hover:bg-[#1b4a8a]'
                    }`}
                  >
                    Cancel
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Empty State */}
        {myActiveRelationships.length === 0 &&
          incomingRelationshipRequests.length === 0 &&
          outgoingRelationshipRequests.length === 0 && (
            <div
              className={`rounded-xl border border-dashed p-4 text-center space-y-2 ${
                isLight
                  ? 'border-slate-300 bg-slate-50/70'
                  : 'border-[#255594] bg-[#071d40]/70'
              }`}
            >
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <RelationshipBadge type="cp" size="xs" />
                <RelationshipBadge type="brother" size="xs" />
                <RelationshipBadge type="sister" size="xs" />
              </div>
              <p className="text-xs opacity-80">
                Link 1 CP and Brother or Sister bonds with your Fimo friends to display on your profile.
              </p>
            </div>
          )}
      </div>

      {/* Add Relationship Modal */}
      {showAddRelationship && (
        <div
          className="fixed inset-0 z-[10060] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddRelationship(false);
          }}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!relTargetFimoId.trim() || sendingRel) return;
              setSendingRel(true);
              try {
                const ok = await sendRelationshipRequest({
                  targetFimoId: relTargetFimoId.trim(),
                  type: relType,
                  note: relNote.trim(),
                });
                if (ok) {
                  setShowAddRelationship(false);
                  setRelTargetFimoId('');
                  setRelNote('');
                }
              } finally {
                setSendingRel(false);
              }
            }}
            className="w-full max-w-md rounded-2xl border border-[#285a94] bg-[#0a234c] text-white p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HeartHandshake className="w-5 h-5 text-pink-400" />
                <h3 className="text-base font-extrabold">Add Relationship</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddRelationship(false)}
                className="min-w-[36px] min-h-[36px] rounded-lg bg-[#153a68] flex items-center justify-center"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <span className="block text-xs text-[#bdd4ef] mb-2">Choose Relationship Type</span>
              <div className="grid grid-cols-3 gap-2">
                {RELATIONSHIP_TYPES.map((t) => {
                  const meta = RELATIONSHIP_META[t];
                  const selected = relType === t;
                  const disabledCp = t === 'cp' && Boolean(myCpBond);
                  return (
                    <button
                      key={t}
                      type="button"
                      disabled={disabledCp}
                      onClick={() => setRelType(t)}
                      style={selected ? {background: meta.cardBg} : undefined}
                      className={`min-h-[72px] rounded-xl border p-2.5 flex flex-col items-center justify-center gap-1.5 transition disabled:opacity-45 ${
                        selected
                          ? `${meta.borderClass} ring-2 ring-white/30`
                          : 'bg-[#071c3d] border-[#254f85] hover:border-[#3b77c2]'
                      }`}
                    >
                      <SvgaRelationshipEmblem type={t} sizePx={22} />
                      <span className="text-xs font-extrabold">{meta.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
              {myCpBond && (
                <p className="text-[11px] text-pink-300 mt-1.5">
                  You already have an active CP. Remove it first to link a new CP.
                </p>
              )}
            </div>

            <label className="block text-xs text-[#bdd4ef]">
              Partner Fimo ID
              <input
                type="text"
                required
                value={relTargetFimoId}
                onChange={(e) => setRelTargetFimoId(e.target.value)}
                placeholder="Enter Fimo ID (e.g. 100001)"
                className="mt-1 w-full min-h-[44px] rounded-xl bg-[#061836] border border-[#2d588a] px-3 py-2 text-sm text-white"
              />
            </label>

            {quickPickUsers.length > 0 && (
              <div>
                <span className="block text-[11px] text-[#9ec0e8] mb-1.5">Quick Pick</span>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {quickPickUsers.map((u) => {
                    const active =
                      relTargetFimoId.trim().toLowerCase() === u.fimoId.toLowerCase();
                    return (
                      <button
                        key={u.uid}
                        type="button"
                        onClick={() => setRelTargetFimoId(u.fimoId)}
                        className={`min-h-[36px] px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                          active
                            ? 'bg-[#1685f8] border-[#60b2ff] text-white'
                            : 'bg-[#081d40] border-[#28548a] text-[#d5e7ff] hover:border-[#38a5ff]'
                        }`}
                      >
                        <span className="truncate max-w-[100px]">{u.displayName}</span>
                        <small className="opacity-75">#{u.fimoId}</small>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <label className="block text-xs text-[#bdd4ef]">
              Bond Note (Optional)
              <input
                type="text"
                maxLength={80}
                value={relNote}
                onChange={(e) => setRelNote(e.target.value)}
                placeholder="e.g. Best duo on Fimo!"
                className="mt-1 w-full min-h-[44px] rounded-xl bg-[#061836] border border-[#2d588a] px-3 py-2 text-sm text-white"
              />
            </label>

            <button
              type="submit"
              disabled={sendingRel || !relTargetFimoId.trim()}
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-gradient-to-r from-[#1685f8] to-pink-500 font-extrabold text-sm text-white disabled:opacity-50 shadow"
            >
              {sendingRel ? 'Sending Request...' : `Send ${RELATIONSHIP_META[relType].shortLabel} Request`}
            </button>
          </form>
        </div>
      )}

      {/* Edit Profile Modal */}
      {showEditProfile && (
        <div
          className="fixed inset-0 z-[10060] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowEditProfile(false);
          }}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editName.trim() || savingProfile) return;
              setSavingProfile(true);
              try {
                await updateProfile({
                  displayName: editName.trim(),
                  bio: editBio.trim(),
                  countryCode: editCountry,
                  status: editStatus,
                });
                setShowEditProfile(false);
              } finally {
                setSavingProfile(false);
              }
            }}
            className="w-full max-w-md rounded-2xl border border-[#285a94] bg-[#0a234c] text-white p-5 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Edit Profile</h3>
              <button
                type="button"
                onClick={() => setShowEditProfile(false)}
                className="p-1.5 rounded-lg bg-[#153a68]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="block text-xs text-[#bdd4ef]">
              Display Name
              <input
                type="text"
                required
                maxLength={60}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Your display name"
                className="mt-1 w-full rounded-xl bg-[#061836] border border-[#2d588a] px-3 py-2 text-sm text-white"
              />
            </label>

            <label className="block text-xs text-[#bdd4ef]">
              Bio
              <textarea
                rows={3}
                maxLength={240}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                placeholder="Write something about yourself..."
                className="mt-1 w-full rounded-xl bg-[#061836] border border-[#2d588a] px-3 py-2 text-sm text-white"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs text-[#bdd4ef]">
                Country
                <select
                  value={editCountry}
                  onChange={(e) => setEditCountry(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-[#061836] border border-[#2d588a] px-2.5 py-2 text-xs text-white"
                >
                  {FIMO_COUNTRY_CODES.map((c) => (
                    <option key={c} value={c}>
                      {fimoCountryFlag(c)} {fimoCountryName(c)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs text-[#bdd4ef]">
                Status
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as PublicProfile['status'])}
                  className="mt-1 w-full rounded-xl bg-[#061836] border border-[#2d588a] px-2.5 py-2 text-xs text-white"
                >
                  {(['Online', 'Live', 'Party', 'Busy', 'Offline'] as const).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <button
              type="submit"
              disabled={savingProfile || !editName.trim()}
              className="w-full py-2.5 rounded-xl bg-[#1685f8] font-bold text-sm text-white disabled:opacity-50"
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </div>
      )}

      {/* Connections Modal */}
      {connectionsModal && (
        <div
          className="fixed inset-0 z-[10060] bg-black/75 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConnectionsModal(null);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#0a234c] border border-[#2c6094] text-white p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold capitalize">{connectionsModal}</h3>
              <button
                type="button"
                onClick={() => setConnectionsModal(null)}
                className="p-1 rounded-lg bg-[#173657]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {(connectionsModal === 'followers'
                ? followerUids
                : connectionsModal === 'following'
                  ? followingUids
                  : followingUids.filter((id) => followerUids.includes(id))
              ).map((uid) => {
                const u = publicProfiles.find((p) => p.uid === uid);
                return (
                  <button
                    key={uid}
                    type="button"
                    onClick={() => {
                      setConnectionsModal(null);
                      void visitUserProfile({uid, fimoId: u?.fimoId, fallbackProfile: u});
                    }}
                    className="w-full flex items-center justify-between gap-2.5 p-2 rounded-xl bg-[#102e5e] hover:bg-[#174082] text-left transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-[#1685f8] flex items-center justify-center text-xs font-bold overflow-hidden shrink-0">
                        {u?.avatarUrl ? (
                          <img src={u.avatarUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          (u?.displayName || 'F').charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="block text-xs font-semibold truncate">
                          {u?.displayName || uid}
                        </span>
                        {u?.fimoId && (
                          <small className="text-[10px] text-[#9bb9dc]">ID: {u.fimoId}</small>
                        )}
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-[#38a5ff] shrink-0">Visit</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
