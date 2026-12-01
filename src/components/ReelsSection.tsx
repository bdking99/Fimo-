import {ChevronLeft, Heart, MessageCircle, Plus, Share2, Video} from 'lucide-react';
import React, {useMemo} from 'react';
import {useFimo} from '../contexts/FimoContext';

export function ReelsSection() {
  const {posts, toggleLikePost, navigateTo, createPost, visitUserProfile, showToast} = useFimo();

  const reelPosts = useMemo(
    () => posts.filter((p) => p.isReel || p.mediaType === 'video'),
    [posts],
  );

  const handleVideoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('অনুগ্রহ করে ৫ MB-এর কম সাইজের শর্ট ভিডিও আপলোড করুন।', 'error');
      return;
    }
    const url = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.readAsDataURL(file);
    });
    await createPost({
      text: 'Shared a new Fimo Reel 🎬',
      mediaType: 'video',
      mediaUrl: url,
      isReel: true,
    });
  };

  return (
    <section
      aria-label="Reels Feed"
      className="fixed inset-x-0 top-0 bottom-[68px] z-20 bg-black text-white flex flex-col"
    >
      <div className="h-[54px] px-3.5 flex items-center gap-3 bg-black/80 border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => navigateTo('home')}
          aria-label="Back to Home"
          className="p-1.5 rounded-full hover:bg-white/10"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h2 className="text-lg font-extrabold">Reels</h2>
        <span className="text-xs text-slate-400">Short Videos</span>
        <label className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1685f8] text-xs font-bold cursor-pointer">
          <Plus className="w-3.5 h-3.5" />
          <span>Upload</span>
          <input type="file" accept="video/*" hidden onChange={handleVideoPick} />
        </label>
      </div>

      <div className="flex-1 overflow-y-auto snap-y snap-mandatory">
        {reelPosts.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center text-slate-300">
            <Video className="w-12 h-12 text-[#38a5ff] mb-3 opacity-80" />
            <p className="text-sm font-semibold mb-2">এখনো কোনো Short Video নেই।</p>
            <p className="text-xs text-slate-400 max-w-xs mb-4">
              উপরের Upload বাটনে চাপ দিয়ে আপনার শর্ট ভিডিও শেয়ার করুন অথবা Home ফিড দেখুন।
            </p>
          </div>
        ) : (
          reelPosts.map((reel) => (
            <div
              key={reel.id}
              className="h-full min-h-full relative snap-start bg-black flex items-center justify-center overflow-hidden"
            >
              <video
                src={reel.mediaUrl}
                controls
                playsInline
                loop
                className="w-full h-full object-contain"
              />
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
                  onClick={() => showToast('Reel link copied!', 'success')}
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
    </section>
  );
}
