import {Download, Share, Smartphone, X} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'pill' | 'card' | 'row';
  label?: string;
}

export function PWAInstallButton({
  variant = 'card',
  label = 'Install Fimo App',
}: PWAInstallButtonProps) {
  const {canInstallNative, isIOS, isInstalled, promptInstall} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (canInstallNative) {
      const result = await promptInstall();
      if (result === 'accepted') return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'pill' && (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#1685f8] to-[#4b4ce6] text-white text-xs font-bold shadow-md hover:opacity-95 active:scale-95 transition"
          aria-label={label}
        >
          <Download className="w-3.5 h-3.5" />
          <span>App</span>
        </button>
      )}

      {variant === 'card' && (
        <button
          type="button"
          onClick={handleClick}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-[#2c66a8] bg-[#103265]/90 text-white text-sm font-bold hover:bg-[#154182] active:scale-[0.99] transition"
        >
          <Smartphone className="w-4 h-4 text-[#38a5ff]" />
          <span>{label} (Android / iOS)</span>
        </button>
      )}

      {variant === 'row' && (
        <button
          type="button"
          onClick={handleClick}
          className="settings-row"
        >
          <span className="settings-icon" aria-hidden="true">
            <Download className="w-5 h-5" />
          </span>
          <span className="settings-row-copy">
            <b>{label}</b>
            <small>
              {canInstallNative
                ? 'Tap to install Fimo directly on your phone'
                : 'Add Fimo icon to your Android or iPhone Home Screen'}
            </small>
          </span>
          <span className="settings-chevron">›</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-[20050] bg-black/75 backdrop-blur-sm flex items-center justify-center p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#2a5c96] bg-[#0a234c] text-white p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/fimo-logo.png"
                  alt="Fimo"
                  className="w-9 h-9 rounded-full object-cover"
                />
                <div>
                  <h3 className="text-base font-bold leading-tight">Install Fimo</h3>
                  <p className="text-xs text-[#9db9dc]">Android &amp; iOS Home Screen App</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg bg-[#143568] text-white"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-xs text-[#d6e7fb] leading-relaxed my-3">
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#38a5ff]">1.</span>
                  <span>
                    Safari-এর নিচে থাকা <Share className="w-3.5 h-3.5 inline text-[#38a5ff]" />{' '}
                    <b>Share</b> বাটনে ট্যাপ করুন।
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#38a5ff]">2.</span>
                  <span>
                    নিচে স্ক্রল করে <b>Add to Home Screen</b> সিলেক্ট করুন।
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#38a5ff]">3.</span>
                  <span>
                    উপরের ডানদিকে <b>Add</b> চাপলে Fimo অ্যাপ আইকন হোম স্ক্রিনে যুক্ত হবে।
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-xs text-[#d6e7fb] leading-relaxed my-3">
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#38a5ff]">1.</span>
                  <span>
                    Android Chrome ব্রাউজারে উপরের ডানদিকের <b>⋮ (Menu)</b> বাটনে ট্যাপ করুন।
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#38a5ff]">2.</span>
                  <span>
                    <b>Install app</b> অথবা <b>Add to Home screen</b> সিলেক্ট করুন।
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#38a5ff]">3.</span>
                  <span>
                    <b>Install</b> চাপলেই Fimo সরাসরি Android অ্যাপ হিসেবে ইনস্টল হয়ে যাবে।
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full mt-2 py-2.5 rounded-xl bg-[#1685f8] font-bold text-sm text-white"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
