import {Phone, ShieldCheck} from 'lucide-react';
import React, {useState} from 'react';
import {useFimo} from '../contexts/FimoContext';
import {PWAInstallButton} from './PWAInstallButton';

export function AuthGate() {
  const {signInWithGoogle, enterDemoMode} = useFimo();
  const [email, setEmail] = useState('');
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loadingGoogle, setLoadingGoogle] = useState(false);

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setStatusMsg(
      'লাইভ ক্লাউড সিঙ্কের জন্য "Continue with Google" ব্যবহার করুন, অথবা প্রিভিউ মোডে প্রবেশ করুন।',
    );
    enterDemoMode(trimmed);
  };

  const handleGoogle = async () => {
    setLoadingGoogle(true);
    setStatusMsg(null);
    try {
      const result = await signInWithGoogle();
      if (!result.ok && result.error) {
        setStatusMsg(result.error);
      }
    } finally {
      setLoadingGoogle(false);
    }
  };

  return (
    <section
      id="fimoAuthGate"
      aria-label="Fimo account access"
      className="min-h-screen w-full flex flex-col items-center justify-center px-5 py-8 bg-[radial-gradient(circle_at_50%_10%,#123d7d_0,#081f4b_45%,#04132f_100%)] text-white"
    >
      <div className="w-full max-w-[420px] rounded-3xl border border-[#6bb1ff]/25 bg-gradient-to-b from-[#0f305e]/95 to-[#051634]/98 p-6 shadow-2xl">
        <div className="w-[70px] h-[70px] mx-auto mb-3.5 rounded-full overflow-hidden shadow-[0_8px_24px_rgba(34,66,216,0.4)]">
          <img src="/fimo-logo.png" alt="Fimo Logo" className="w-full h-full object-cover" />
        </div>

        <h1 className="text-center text-[28px] font-extrabold tracking-tight text-white">Fimo</h1>
        <p className="text-center text-[13px] text-[#b9cce8] mt-1 mb-5">
          Voice calls, chat &amp; live party rooms
        </p>

        {statusMsg && (
          <div
            role="status"
            className="mb-4 rounded-xl bg-[#4a2d22] border border-amber-400/30 px-3.5 py-2.5 text-xs text-[#ffe0c2] leading-relaxed"
          >
            {statusMsg}
          </div>
        )}

        <button
          type="button"
          disabled={loadingGoogle}
          onClick={handleGoogle}
          className="w-full min-h-[48px] rounded-xl bg-white text-[#17243a] font-bold text-sm flex items-center justify-center gap-2.5 shadow-md hover:bg-slate-100 active:scale-[0.99] transition disabled:opacity-60"
        >
          <svg className="w-5 h-5" viewBox="0 0 48 48" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z"
            />
            <path
              fill="#34A853"
              d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z"
            />
            <path
              fill="#FBBC05"
              d="M12.6 27.5a12 12 0 0 1 0-7.1v-5.3H5.8a20 20 0 0 0 0 17.7l6.8-5.3Z"
            />
            <path
              fill="#EA4335"
              d="M24 12c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 6.1 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.3C14.2 15.6 18.7 12 24 12Z"
            />
          </svg>
          <span>{loadingGoogle ? 'Connecting...' : 'Continue with Google'}</span>
        </button>

        <div className="flex items-center gap-3 text-xs text-[#91a9cb] my-4">
          <span className="h-px flex-1 bg-[#29466d]" />
          <span>OR</span>
          <span className="h-px flex-1 bg-[#29466d]" />
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-3">
          <label className="block text-xs font-semibold text-[#d8e7fa]" htmlFor="fimoEmailContinue">
            Email (Local Preview)
            <input
              id="fimoEmailContinue"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              autoComplete="email"
              required
              className="mt-1.5 w-full rounded-xl border border-[#31527d] bg-[#071a38] px-3.5 py-3 text-sm text-white outline-none focus:border-[#39a5ff]"
            />
          </label>
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#1689ed] to-[#465be2] text-white font-bold text-sm hover:opacity-95 active:scale-[0.99] transition"
          >
            Continue
          </button>
        </form>

        <button
          type="button"
          onClick={() => enterDemoMode()}
          className="w-full min-h-[46px] mt-3 rounded-xl border border-[#31527d] bg-[#092149]/60 text-[#d4e4f8] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#102d5c] transition"
        >
          <Phone className="w-4 h-4 text-[#38a5ff]" />
          <span>Continue as Guest / Phone Preview</span>
        </button>

        <div className="mt-4">
          <PWAInstallButton variant="card" label="Install Fimo App" />
        </div>

        <div className="flex items-center justify-center gap-2 text-xs text-[#91a9cb] pt-4">
          <button
            type="button"
            onClick={() => setLegalModal('terms')}
            className="underline hover:text-white"
          >
            Terms of Use
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={() => setLegalModal('privacy')}
            className="underline hover:text-white"
          >
            Privacy Policy
          </button>
        </div>
      </div>

      {legalModal && (
        <div
          className="fixed inset-0 z-[20000] bg-black/75 flex items-center justify-center p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLegalModal(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-[#2a5789] bg-[#0a234c] p-5 text-white shadow-2xl">
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="w-5 h-5 text-[#38a5ff]" />
              <h3 className="text-lg font-bold">
                {legalModal === 'terms' ? 'Fimo Terms of Use' : 'Fimo Privacy Policy'}
              </h3>
            </div>
            <p className="text-xs text-[#c8dcf5] leading-relaxed mb-4">
              {legalModal === 'terms'
                ? 'Fimo হল একটি সোশ্যাল কমিউনিটি ও লাইভ ভয়েস পার্টি প্ল্যাটফর্ম। অনুগ্রহ করে সম্মানজনক আচরণ বজায় রাখুন, কোনো ধরনের স্প্যাম বা প্রতারণামূলক লেনদেন থেকে বিরত থাকুন।'
                : 'আপনার ব্যক্তিগত ইমেইল, ফোন ও ওয়ালেট তথ্য নিরাপদ Firebase নিয়মে সংরক্ষিত থাকে। পাবলিক প্রোফাইলে শুধুমাত্র আপনার নাম, বায়ো ও দেশ প্রদর্শিত হয়।'}
            </p>
            <button
              type="button"
              onClick={() => setLegalModal(null)}
              className="w-full py-2.5 rounded-xl bg-[#1685f8] font-bold text-sm"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
