import {
  BadgeCheck,
  Camera,
  Copy,
  Heart,
  Image as ImageIcon,
  Mic,
  Plus,
  Settings,
  Share2,
  ShieldCheck,
  Square,
  Video,
  X,
} from 'lucide-react';
import React, {useMemo, useRef, useState} from 'react';
import {useFimo} from '../contexts/FimoContext';
import {
  fimoCountryFlag,
  fimoCountryName,
} from '../data/fimoData';
import type {StoryItem} from '../types/fimo';
import {compressImageFile, formatRelativeTime} from '../utils/imageCompress';
import {buildProfileShareUrl, copyToClipboard} from '../utils/shareLink';
import {isGlobalLocationRole, RoleBadgeList} from './RoleBadge';

export function MeSection() {
  const {
    myProfile,
    userPrivate,
    updateProfile,
    posts,
    stories,
    createPost,
    createStory,
    toggleLikePost,
    followingUids,
    followerUids,
    publicProfiles,
    visitUserProfile,
    canAccessAdminPanel,
    myRoles,
    navigateTo,
    showToast,
  } = useFimo();

  const [profileTab, setProfileTab] = useState<'all' | 'photos' | 'reels'>('all');

  const [postText, setPostText] = useState('');
  const [postMediaType, setPostMediaType] = useState<'none' | 'photo' | 'video' | 'voice'>('none');
  const [postMediaUrl, setPostMediaUrl] = useState<string>('');
  const [isRecording, setIsRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const [showStoryModal, setShowStoryModal] = useState(false);
  const [storyText, setStoryText] = useState('');
  const [storyMediaUrl, setStoryMediaUrl] = useState('');
  const [viewerStory, setViewerStory] = useState<StoryItem | null>(null);
  const [connectionsModal, setConnectionsModal] = useState<'followers' | 'following' | 'friends' | null>(null);

  const isLight = userPrivate.theme === 'light';

  const myPosts = useMemo(
    () => posts.filter((p) => p.authorUid === myProfile.uid),
    [posts, myProfile.uid],
  );
  const myPhotos = useMemo(
    () => myPosts.filter((p) => p.mediaType === 'photo' && p.mediaUrl),
    [myPosts],
  );
  const myReels = useMemo(
    () => myPosts.filter((p) => p.isReel || p.mediaType === 'video'),
    [myPosts],
  );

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

  const handlePostMedia = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'photo' | 'video',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (kind === 'photo') {
      const url = await compressImageFile(file, 800, 0.75);
      setPostMediaType('photo');
      setPostMediaUrl(url);
    } else {
      if (file.size > 4 * 1024 * 1024) {
        showToast('ভিডিও ৪ MB-এর কম হতে হবে।', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setPostMediaType('video');
        setPostMediaUrl(String(reader.result || ''));
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleVoiceRecording = async () => {
    if (isRecording && recorderRef.current) {
      recorderRef.current.stop();
      setIsRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {type: 'audio/webm'});
        const reader = new FileReader();
        reader.onload = () => {
          setPostMediaType('voice');
          setPostMediaUrl(String(reader.result || ''));
        };
        reader.readAsDataURL(blob);
      };
      recorderRef.current = rec;
      rec.start();
      setIsRecording(true);
    } catch {
      showToast('ভয়েস রেকর্ডিংয়ের জন্য মাইক্রোফোন অনুমতি প্রয়োজন।', 'error');
    }
  };

  const handlePublishPost = async () => {
    if (!postText.trim() && !postMediaUrl) return;
    await createPost({
      text: postText,
      mediaType: postMediaType,
      mediaUrl: postMediaUrl || undefined,
      isReel: postMediaType === 'video',
    });
    setPostText('');
    setPostMediaType('none');
    setPostMediaUrl('');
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
          <div className="relative w-24 h-24 -mt-12 mx-auto rounded-full border-4 border-[#0a2858] bg-[#123b70] overflow-visible">
            <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center text-3xl font-extrabold text-white">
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
            <label className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#1685f8] border-2 border-white text-white flex items-center justify-center cursor-pointer">
              <Camera className="w-3.5 h-3.5" />
              <input type="file" accept="image/*" hidden onChange={handleAvatarUpload} />
            </label>
          </div>

          <div className="flex items-center justify-center gap-1.5 mt-2.5 flex-wrap">
            <h2 className="text-xl font-extrabold">{myProfile.displayName}</h2>
            {myProfile.isVerified && (
              <BadgeCheck className="w-5 h-5 text-[#1685f8] fill-[#1685f8]/20" />
            )}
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
            {isGlobalLocationRole(myRoles, myProfile.fimoId) ? (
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

      {/* Stories */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold">Stories</h3>
          <button
            type="button"
            onClick={() => setShowStoryModal(true)}
            className="text-xs font-bold text-[#38a5ff]"
          >
            ＋ Add Story
          </button>
        </div>
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
          {stories.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setViewerStory(st)}
              className="flex flex-col items-center w-16 shrink-0"
            >
              <div className="w-14 h-14 rounded-full p-0.5 bg-gradient-to-tr from-[#27a5ff] via-[#7b5cff] to-[#ff5c9a]">
                <div className="w-full h-full rounded-full bg-[#174477] text-white font-bold flex items-center justify-center overflow-hidden border-2 border-[#071b3e]">
                  {st.mediaUrl ? (
                    <img src={st.mediaUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    st.authorName.charAt(0).toUpperCase()
                  )}
                </div>
              </div>
              <span className="text-[11px] truncate w-full text-center mt-1">{st.authorName}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Composer */}
      <div
        className={`rounded-2xl border p-3.5 ${
          isLight ? 'bg-white border-slate-200' : 'bg-[#0d2a54] border-[#1d4778]'
        }`}
      >
        <textarea
          rows={2}
          maxLength={1000}
          value={postText}
          onChange={(e) => setPostText(e.target.value)}
          placeholder="What's on your mind?"
          className="w-full bg-transparent text-sm outline-none resize-none"
        />
        {postMediaUrl && (
          <div className="relative my-2">
            {postMediaType === 'photo' && (
              <img src={postMediaUrl} alt="" className="max-h-44 rounded-xl object-cover" />
            )}
            {postMediaType === 'video' && (
              <video src={postMediaUrl} controls className="max-h-44 rounded-xl" />
            )}
            {postMediaType === 'voice' && <audio src={postMediaUrl} controls className="w-full" />}
            <button
              type="button"
              onClick={() => {
                setPostMediaType('none');
                setPostMediaUrl('');
              }}
              className="mt-1 text-xs text-red-400 font-semibold"
            >
              Remove attachment
            </button>
          </div>
        )}
        <div className="flex items-center gap-2 pt-2.5 border-t border-white/10">
          <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#153a68] text-white text-xs cursor-pointer">
            <ImageIcon className="w-3.5 h-3.5" /> Photo
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => void handlePostMedia(e, 'photo')}
            />
          </label>
          <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#153a68] text-white text-xs cursor-pointer">
            <Video className="w-3.5 h-3.5" /> Video
            <input
              type="file"
              accept="video/*"
              hidden
              onChange={(e) => void handlePostMedia(e, 'video')}
            />
          </label>
          <button
            type="button"
            onClick={() => void toggleVoiceRecording()}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-white ${
              isRecording ? 'bg-red-600 animate-pulse' : 'bg-[#153a68]'
            }`}
          >
            {isRecording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            <span>{isRecording ? 'Stop' : 'Voice'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handlePublishPost()}
            className="ml-auto inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-[#1685f8] text-white text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" /> Post
          </button>
        </div>
      </div>

      {/* Profile Content Tabs */}
      <div
        className={`flex p-1 rounded-xl ${
          isLight ? 'bg-slate-200/80' : 'bg-[#0b2448]'
        }`}
      >
        {(['all', 'photos', 'reels'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setProfileTab(t)}
            className={`flex-1 py-2 rounded-lg text-xs font-bold capitalize ${
              profileTab === t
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

      {profileTab === 'all' && (
        <div className="space-y-3">
          {myPosts.length === 0 ? (
            <div className="p-6 text-center text-xs opacity-70 rounded-2xl border border-dashed border-white/20">
              No posts yet. Share your first moment above!
            </div>
          ) : (
            myPosts.map((p) => (
              <div
                key={p.id}
                className={`rounded-2xl border p-3.5 ${
                  isLight ? 'bg-white border-slate-200' : 'bg-[#0d2a54] border-[#1c4678]'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-2">
                  <b>{p.authorName}</b>
                  <span className="opacity-65">{formatRelativeTime(p.createdAtMs)}</span>
                </div>
                {p.text && <p className="text-sm mb-2">{p.text}</p>}
                {p.mediaType === 'photo' && p.mediaUrl && (
                  <img src={p.mediaUrl} alt="" className="w-full max-h-64 rounded-xl object-cover mb-2" />
                )}
                <button
                  type="button"
                  onClick={() => void toggleLikePost(p.id)}
                  className="inline-flex items-center gap-1 text-xs opacity-80"
                >
                  <Heart className={`w-4 h-4 ${p.likedByMe ? 'fill-[#ff477e] text-[#ff477e]' : ''}`} />
                  <span>{p.likesCount}</span>
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {profileTab === 'photos' && (
        <div className="grid grid-cols-3 gap-2">
          {myPhotos.length === 0 ? (
            <p className="col-span-3 text-center text-xs opacity-70 py-6">No photos yet.</p>
          ) : (
            myPhotos.map((p) => (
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

      {profileTab === 'reels' && (
        <div className="grid grid-cols-2 gap-2">
          {myReels.length === 0 ? (
            <p className="col-span-2 text-center text-xs opacity-70 py-6">No reels yet.</p>
          ) : (
            myReels.map((p) => (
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

      {/* Story Modal */}
      {showStoryModal && (
        <div
          className="fixed inset-0 z-[10060] bg-black/75 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowStoryModal(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#2c6094] bg-[#0a234c] text-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">New Story</h3>
              <button
                type="button"
                onClick={() => setShowStoryModal(false)}
                className="p-1 rounded-lg bg-[#173657]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={3}
              maxLength={300}
              value={storyText}
              onChange={(e) => setStoryText(e.target.value)}
              placeholder="Write a story..."
              className="w-full rounded-xl bg-[#071f42] border border-[#315b8c] p-3 text-sm"
            />
            <label className="block text-center py-2.5 rounded-xl bg-[#153a68] text-xs font-semibold cursor-pointer">
              📷 Add Photo
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setStoryMediaUrl(await compressImageFile(f, 720, 0.75));
                }}
              />
            </label>
            <button
              type="button"
              onClick={async () => {
                await createStory({
                  text: storyText,
                  mediaType: storyMediaUrl ? 'photo' : 'none',
                  mediaUrl: storyMediaUrl || undefined,
                });
                setStoryText('');
                setStoryMediaUrl('');
                setShowStoryModal(false);
              }}
              className="w-full py-2.5 rounded-xl bg-[#1685f8] font-bold text-sm"
            >
              Share Story
            </button>
          </div>
        </div>
      )}

      {/* Story Viewer */}
      {viewerStory && (
        <div
          className="fixed inset-0 z-[10070] bg-black/90 flex items-center justify-center p-5"
          onClick={() => setViewerStory(null)}
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#0b2754] border border-[#2c6094] p-5 text-center text-white">
            <b className="block text-base mb-2">{viewerStory.authorName}</b>
            {viewerStory.mediaUrl && (
              <img
                src={viewerStory.mediaUrl}
                alt=""
                className="max-h-72 mx-auto rounded-xl object-contain mb-3"
              />
            )}
            <p className="text-sm text-[#dbeafe]">{viewerStory.text}</p>
          </div>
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
