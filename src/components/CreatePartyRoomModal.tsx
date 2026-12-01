import {Camera, X} from 'lucide-react';
import React, {useState} from 'react';
import {useFimo} from '../contexts/FimoContext';
import type {PartyCategory} from '../types/fimo';
import {compressImageFile} from '../utils/imageCompress';

export function CreatePartyRoomModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {createPartyRoom, showToast} = useFimo();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<PartyCategory>('chat');
  const [seatCount, setSeatCount] = useState(10);
  const [password, setPassword] = useState('');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleCoverPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 640, 0.75);
      setCoverUrl(compressed);
    } catch {
      showToast('ছবি প্রসেস করা যায়নি।', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('রুমের নাম লিখুন।', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await createPartyRoom({
        name: name.trim(),
        category,
        seatCount,
        coverUrl: coverUrl || undefined,
        password: password.trim() || undefined,
        description: description.trim() || undefined,
      });
      setName('');
      setPassword('');
      setDescription('');
      setCoverUrl('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[10060] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#2a5789] bg-[#0a234c] text-white p-5 shadow-2xl my-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">🎙️ Create Party Room</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#163a70] text-white"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <span className="block text-xs font-semibold text-[#c8dcf5] mb-1.5">
              Cover Photo (Optional)
            </span>
            <label className="flex items-center justify-center gap-2 h-24 rounded-xl border border-dashed border-[#3b6ca8] bg-[#071a38] cursor-pointer overflow-hidden">
              {coverUrl ? (
                <img src={coverUrl} alt="Room cover" className="w-full h-full object-cover" />
              ) : (
                <span className="flex items-center gap-2 text-xs text-[#9ec4f0]">
                  <Camera className="w-5 h-5 text-[#38a5ff]" />
                  <span>Upload Room Cover</span>
                </span>
              )}
              <input type="file" accept="image/*" hidden onChange={handleCoverPick} />
            </label>
          </div>

          <label className="block text-xs font-semibold text-[#c8dcf5]">
            Room Name *
            <input
              type="text"
              maxLength={40}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter room name"
              className="mt-1.5 w-full rounded-xl border border-[#2b5688] bg-[#071a38] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#38a5ff]"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-[#c8dcf5]">
              Category
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PartyCategory)}
                className="mt-1.5 w-full rounded-xl border border-[#2b5688] bg-[#071a38] px-3 py-2.5 text-sm text-white outline-none"
              >
                <option value="chat">💬 Chat</option>
                <option value="music">🎵 Music</option>
                <option value="friends">👥 Friends</option>
                <option value="fun">🎉 Fun</option>
              </select>
            </label>

            <label className="block text-xs font-semibold text-[#c8dcf5]">
              Microphone Seats
              <select
                value={seatCount}
                onChange={(e) => setSeatCount(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-[#2b5688] bg-[#071a38] px-3 py-2.5 text-sm text-white outline-none"
              >
                <option value={5}>5 Seats</option>
                <option value={10}>10 Seats</option>
                <option value={15}>15 Seats</option>
                <option value={20}>20 Seats</option>
              </select>
            </label>
          </div>

          <label className="block text-xs font-semibold text-[#c8dcf5]">
            Room Password (Optional)
            <input
              type="password"
              maxLength={20}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Leave empty for public room"
              className="mt-1.5 w-full rounded-xl border border-[#2b5688] bg-[#071a38] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#38a5ff]"
            />
          </label>

          <label className="block text-xs font-semibold text-[#c8dcf5]">
            Description (Optional)
            <textarea
              rows={2}
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write something about your room..."
              className="mt-1.5 w-full rounded-xl border border-[#2b5688] bg-[#071a38] px-3.5 py-2 text-sm text-white outline-none focus:border-[#38a5ff]"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#1685f8] to-[#5246e8] font-bold text-sm text-white shadow-lg disabled:opacity-60"
          >
            {submitting ? 'Creating Room...' : '＋ Create Room'}
          </button>
        </form>
      </div>
    </div>
  );
}
