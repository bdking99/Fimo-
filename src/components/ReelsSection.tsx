import {
  ChevronLeft,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  MessageSquare,
  Plus,
  Share2,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {useFimo} from '../contexts/FimoContext';
import {compressImageFile, formatRelativeTime} from '../utils/imageCompress';
import {prepareVideoDataUrl} from '../utils/videoMedia';
import {FramedAvatar} from './AvatarFrame';
import {PlayableVideo} from './PlayableVideo';

export function ReelsSection() {
  const {
    myProfile,
    userPrivate,
    publicProfiles,
    posts,
    toggleLikePost,
    addCommentToPost,
    navigateTo,
    createPost,
    visitUserProfile,
    showToast,
  } = useFimo();

  const [momentTab, setMomentTab] = useState<'feed' | 'videos'>('feed');
  const [postText, setPostText] = useState('');
  const [postMediaType, setPostMediaType] = useState<'none' | 'photo' | 'video'>('none');
  const [postMediaUrl, setPostMediaUrl] = useState('');
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [posting, setPosting] = useState(false);
  const [processingVideo, setProcessingVideo] = useState(false);

  const isLight = userPrivate.theme === 'light';

  const reelPosts = useMemo(
    () => posts.filter((p) => (p.isReel || p.mediaType === 'video') && Boolean(p.mediaUrl)),
    [posts],
  );

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const url = await compressImageFile(file, 800, 0.75);
      setPostMediaType('photo');
      setPostMediaUrl(url);
    } catch {
      showToast('ছবি প্রসেস করা যায়নি।', 'error');
    }
  };

  const handleVideoPick = async (
    e: React.ChangeEvent<HTMLInputElement>,
    directPublish = false,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || processingVideo) return;

    setProcessingVideo(true);
    try {
      const url = await prepareVideoDataUrl(file, 760_000);
      if (directPublish) {
        const ok = await createPost({
          text: 'Shared a new Fimo Moment 🎬',
          mediaType: 'video',
          mediaUrl: url,
          isReel: true,
        });
        if (ok) {
          setMomentTab('videos');
        }
      } else {
        setPostMediaType('video');
        setPostMediaUrl(url);
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'ভিডিও প্রসেস করা যায়নি। অনুগ্রহ করে ছোট MP4 ভিডিও দিন।';
      showToast(msg, 'error');
    } finally {
      setProcessingVideo(false);
    }
  };

  const handlePublishMoment = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!postText.trim() && !postMediaUrl) || posting || processingVideo) return;
    setPosting(true);
    try {
      const ok = await createPost({
        text: postText,
        mediaType: postMediaType,
        mediaUrl: postMediaUrl || undefined,
        isReel: postMediaType === 'video',
      });
      if (ok) {
        setPostText('');
        setPostMediaType('none');
        setPostMediaUrl('');
      }
    } finally {
      setPosting(false);
    }
  };

  return (
    <section
      aria-label="Social Moments"
      className={
        momentTab === 'videos'
          ? 'fixed inset-x-0 top-0 bottom-[68px] z-20 bg-black text-white flex flex-col'
          : `min-h-screen pb-24 ${isLight ? 'bg-[#f4f7fb] text-slate-900' : 'bg-[#04142c] text-[#eef6ff]'}`
      }
    >
      {/* Top Bar */}
      <header
        className={`sticky top-0 z-30 h-[54px] px-3.5 flex items-center justify-between gap-2 border-b shrink-0 backdrop-blur-md ${
          momentTab === 'videos'
            ? 'bg-black/85 border-white/10 text-white'
            : isLight
              ? 'bg-gradient-to-r from-[#166be8] to-[#3454d1] border-blue-700/20 text-white'
              : 'bg-[#08275d]/95 border-[#164b91] text-white'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            aria-label="Back to Home"
            className="p-1.5 rounded-full hover:bg-white/10 shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          <h2 className="text-base font-extrabold truncate">Moment</h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex p-0.5 rounded-full bg-black/25 border border-white/15">
            <button
              type="button"
              onClick={() => setMomentTab('feed')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                momentTab === 'feed' ? 'bg-[#1685f8] text-white shadow' : 'text-blue-100/80'
              }`}
            >
              Moments
            </button>
            <button
              type="button"
              onClick={() => setMomentTab('videos')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                momentTab === 'videos' ? 'bg-[#1685f8] text-white shadow' : 'text-blue-100/80'
              }`}
            >
              Videos
            </button>
          </div>
          <label
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#1685f8] text-white text-xs font-bold shadow ${
              processingVideo ? 'opacity-60 pointer-events-none' : 'cursor-pointer'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{processingVideo ? 'Processing...' : 'Video'}</span>
            <input
              type="file"
              accept="video/*"
              hidden
              disabled={processingVideo}
              onChange={(e) => void handleVideoPick(e, true)}
            />
          </label>
        </div>
      </header>

      {processingVideo && (
        <div className="bg-[#1685f8]/20 border-b border-[#38a5ff]/35 px-4 py-2 text-center text-xs font-semibold text-[#cde7ff]">
          ভিডিও প্রস্তুত ও কমপ্রেস করা হচ্ছে, অনুগ্রহ করে কয়েক সেকেন্ড অপেক্ষা করুন...
        </div>
      )}

      {momentTab === 'feed' ? (
        <div className="px-4 pt-4 max-w-2xl mx-auto space-y-3">
          {/* Social Moment Post Composer */}
          <form
            onSubmit={handlePublishMoment}
            className={`rounded-2xl border p-3.5 space-y-3 ${
              isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#0d2a54] border-[#1d4778]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <FramedAvatar
                src={myProfile.avatarUrl}
                name={myProfile.displayName}
                frameId={myProfile.avatarFrame || userPrivate.avatarFrame}
                size="sm"
              />
              <textarea
                rows={2}
                value={postText}
                onChange={(e) => setPostText(e.target.value)}
                placeholder="Share your moment on Fimo..."
                maxLength={500}
                className={`flex-1 bg-transparent text-sm outline-none resize-none pt-1 ${
                  isLight
                    ? 'text-slate-900 placeholder:text-slate-400'
                    : 'text-white placeholder:text-[#9bb9dc]'
                }`}
              />
            </div>

            {postMediaUrl && (
              <div className="relative rounded-xl overflow-hidden bg-black/40 border border-white/15">
                {postMediaType === 'photo' && (
                  <img src={postMediaUrl} alt="Preview" className="w-full max-h-60 object-cover" />
                )}
                {postMediaType === 'video' && (
                  <PlayableVideo src={postMediaUrl} controls className="w-full max-h-60 bg-black" />
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPostMediaType('none');
                    setPostMediaUrl('');
                  }}
                  aria-label="Remove media"
                  className="absolute top-2 right-2 p-1 rounded-full bg-black/75 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
              <div className="flex items-center gap-2">
                <label
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    isLight ? 'bg-slate-100 text-slate-700' : 'bg-[#13386d] text-[#c7dffb]'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5 text-[#38a5ff]" />
                  <span>Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => void handlePhotoPick(e)}
                  />
                </label>
                <label
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    processingVideo ? 'opacity-50 pointer-events-none' : 'cursor-pointer'
                  } ${isLight ? 'bg-slate-100 text-slate-700' : 'bg-[#13386d] text-[#c7dffb]'}`}
                >
                  <Video className="w-3.5 h-3.5 text-pink-400" />
                  <span>{processingVideo ? 'Processing...' : 'Video'}</span>
                  <input
                    type="file"
                    accept="video/*"
                    hidden
                    disabled={processingVideo}
                    onChange={(e) => void handleVideoPick(e, false)}
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={posting || processingVideo || (!postText.trim() && !postMediaUrl)}
                className="px-4 py-1.5 rounded-xl bg-[#1685f8] text-white text-xs font-bold shrink-0 disabled:opacity-50"
              >
                {posting ? 'Posting...' : 'Post Moment'}
              </button>
            </div>
          </form>

          {/* Social Moment Community Feed */}
          {posts.length === 0 ? (
            <div
              className={`rounded-2xl border p-8 text-center text-xs ${
                isLight ? 'bg-white border-slate-200 text-slate-500' : 'bg-[#0d2a54] border-[#1c4678] text-[#aac6e5]'
              }`}
            >
              এখনো কোনো Moment পোস্ট করা হয়নি। উপরে আপনার প্রথম Moment শেয়ার করুন!
            </div>
          ) : (
            posts.map((post) => (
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
                  <FramedAvatar
                    src={post.authorAvatar}
                    name={post.authorName}
                    frameId={
                      post.authorUid === myProfile.uid
                        ? myProfile.avatarFrame || userPrivate.avatarFrame
                        : publicProfiles.find((p) => p.uid === post.authorUid)?.avatarFrame
                    }
                    size="xs"
                    fallbackClassName="bg-[#1c5795] text-white"
                  />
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
                  <PlayableVideo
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
            ))
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto snap-y snap-mandatory">
          {reelPosts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center text-slate-300">
              <Video className="w-12 h-12 text-[#38a5ff] mb-3 opacity-80" />
              <p className="text-sm font-semibold mb-2">এখনো কোনো Video Moment নেই।</p>
              <p className="text-xs text-slate-400 max-w-xs mb-4">
                উপরের Video বাটনে চাপ দিয়ে শর্ট ভিডিও শেয়ার করুন অথবা Moments ফিড দেখুন।
              </p>
            </div>
          ) : (
            reelPosts.map((reel) => (
              <div
                key={reel.id}
                className="h-full min-h-full relative snap-start bg-black flex items-center justify-center overflow-hidden"
              >
                {reel.mediaUrl && (
                  <PlayableVideo
                    src={reel.mediaUrl}
                    controls
                    playsInline
                    loop
                    className="w-full h-full object-contain"
                  />
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute left-4 right-16 bottom-6 z-10">
                  <button
                    type="button"
                    onClick={() =>
                      void visitUserProfile({
                        uid: reel.authorUid,
                        fimoId: reel.authorFimoId,
                        fallbackProfile: {
                          uid: reel.authorUid,
                          fimoId: reel.authorFimoId,
                          displayName: reel.authorName,
                          avatarUrl: reel.authorAvatar,
                        },
                      })
                    }
                    className="block text-left mb-1 hover:underline"
                  >
                    <b className="text-sm font-bold">@{reel.authorName}</b>
                    {reel.authorFimoId && (
                      <span className="ml-1.5 text-[11px] text-[#7cc4ff]">
                        (ID: {reel.authorFimoId})
                      </span>
                    )}
                  </button>
                  <p className="text-xs text-slate-200 line-clamp-2">{reel.text}</p>
                </div>
                <div className="absolute right-3 bottom-6 z-10 flex flex-col items-center gap-4">
                  <button
                    type="button"
                    onClick={() => void toggleLikePost(reel.id)}
                    className="flex flex-col items-center gap-1 text-xs"
                  >
                    <Heart
                      className={`w-7 h-7 ${
                        reel.likedByMe ? 'fill-[#ff477e] text-[#ff477e]' : 'text-white'
                      }`}
                    />
                    <span>{reel.likesCount}</span>
                  </button>
                  <div className="flex flex-col items-center gap-1 text-xs">
                    <MessageCircle className="w-7 h-7" />
                    <span>{reel.commentsCount}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => showToast('Moment link copied!', 'success')}
                    className="flex flex-col items-center gap-1 text-xs"
                  >
                    <Share2 className="w-6 h-6" />
                    <span>Share</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
