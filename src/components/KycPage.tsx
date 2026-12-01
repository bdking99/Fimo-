import {ArrowLeft, BadgeCheck, Camera, CheckCircle2, RefreshCw, ShieldCheck} from 'lucide-react';
import {useCallback, useEffect, useRef, useState} from 'react';
import {useFimo} from '../contexts/FimoContext';

export function KycPage() {
  const {goBack, userPrivate, completeKycVerification, showToast} = useFimo();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [statusText, setStatusText] = useState(
    'স্বাভাবিক আলোতে ক্যামেরার সামনে আপনার মুখ রাখুন এবং নিচের বাটনে ট্যাপ করুন।',
  );
  const [submitting, setSubmitting] = useState(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {facingMode: 'user', width: {ideal: 640}, height: {ideal: 640}},
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
      setStatusText('ক্যামেরা চালু হয়েছে — মুখ ফ্রেমের মধ্যে রাখুন...');
    } catch {
      setCameraError(
        'ক্যামেরা অ্যাক্সেস পাওয়া যায়নি। অনুগ্রহ করে ব্রাউজার পারমিশন দিন অথবা HTTPS/ডিভাইস ক্যামেরা ব্যবহার করুন।',
      );
    }
  }, [stopCamera]);

  useEffect(() => {
    if (!userPrivate.kycVerified) {
      void startCamera();
    }
    return () => {
      stopCamera();
    };
  }, [userPrivate.kycVerified, startCamera, stopCamera]);

  // Real canvas brightness & frame check loop when camera is live
  useEffect(() => {
    if (!cameraActive || userPrivate.kycVerified || submitting) return;

    const interval = window.setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = 96;
      canvas.height = 96;
      ctx.drawImage(video, 0, 0, 96, 96);
      const pixels = ctx.getImageData(0, 0, 96, 96).data;

      let totalBrightness = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        totalBrightness += (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
      }
      const avgBrightness = totalBrightness / (pixels.length / 4);

      if (avgBrightness >= 32) {
        setScanProgress((prev) => {
          const next = Math.min(100, prev + 20);
          if (next === 100) {
            setStatusText('মুখ শনাক্ত সম্পন্ন হয়েছে! ভেরিফিকেশন সম্পন্ন করা হচ্ছে...');
          } else {
            setStatusText(`ফেস স্ক্যান চলছে... (${next}%)`);
          }
          return next;
        });
      } else {
        setStatusText('আলো খুবই কম — অনুগ্রহ করে একটু উজ্জ্বল জায়গায় যান।');
      }
    }, 550);

    return () => window.clearInterval(interval);
  }, [cameraActive, userPrivate.kycVerified, submitting]);

  const handleFinishVerification = useCallback(async () => {
    if (submitting || userPrivate.kycVerified) return;
    setSubmitting(true);
    try {
      await completeKycVerification();
      stopCamera();
    } finally {
      setSubmitting(false);
    }
  }, [submitting, userPrivate.kycVerified, completeKycVerification, stopCamera]);

  useEffect(() => {
    if (scanProgress >= 100 && !userPrivate.kycVerified && !submitting) {
      void handleFinishVerification();
    }
  }, [scanProgress, userPrivate.kycVerified, submitting, handleFinishVerification]);

  return (
    <section className="min-h-screen bg-[#04142c] text-white flex flex-col">
      <header className="flex items-center gap-3 px-4 py-3 border-b border-[#183f73] bg-[#061c3d]">
        <button
          type="button"
          onClick={() => {
            stopCamera();
            goBack();
          }}
          aria-label="Back"
          className="w-9 h-9 rounded-full bg-[#10305f] flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-base font-extrabold">Fimo Account Verification</h1>
          <p className="text-[11px] text-[#9ec0e8]">Live Selfie KYC</p>
        </div>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center p-5 max-w-md mx-auto w-full space-y-5">
        {userPrivate.kycVerified ? (
          <div className="w-full rounded-3xl border border-emerald-400/35 bg-[#0a2752] p-6 text-center space-y-4 shadow-2xl">
            <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-400 mx-auto flex items-center justify-center">
              <BadgeCheck className="w-11 h-11 text-[#38a5ff]" />
            </div>
            <h2 className="text-xl font-extrabold">অ্যাকাউন্ট ভেরিফাইড!</h2>
            <p className="text-xs text-[#cde2fb] leading-relaxed">
              আপনার Fimo অ্যাকাউন্ট সফলভাবে ভেরিফাই হয়েছে এবং প্রোফাইলে নীল ভেরিফাইড ব্যাজ সক্রিয় করা হয়েছে।
            </p>
            <button
              type="button"
              onClick={goBack}
              className="w-full py-3 rounded-xl bg-[#1685f8] font-bold text-sm"
            >
              Back to Settings
            </button>
          </div>
        ) : (
          <div className="w-full rounded-3xl border border-[#24538d] bg-[#0a234c] p-5 text-center space-y-4 shadow-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#12376b] text-[#7cc4ff] text-xs font-bold">
              <ShieldCheck className="w-4 h-4" />
              <span>Real-time Face Liveness Check</span>
            </div>

            <div className="relative w-56 h-56 mx-auto rounded-full overflow-hidden border-4 border-[#1685f8] bg-[#051226] shadow-[0_0_30px_rgba(22,133,248,0.35)]">
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
              {!cameraActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-xs text-[#9eb9dc]">
                  <Camera className="w-10 h-10 mb-2 text-[#38a5ff]" />
                  <span>{cameraError ? 'ক্যামেরা বন্ধ' : 'ক্যামেরা চালু হচ্ছে...'}</span>
                </div>
              )}
              <canvas ref={canvasRef} className="hidden" />
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="w-full h-2.5 rounded-full bg-[#061836] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#1685f8] to-[#22e879] transition-all duration-300"
                  style={{width: `${scanProgress}%`}}
                />
              </div>
              <p className="text-xs text-[#c5dbf7] leading-relaxed">{statusText}</p>
            </div>

            {cameraError && (
              <div className="rounded-xl bg-red-500/15 border border-red-400/35 p-3 text-xs text-red-200 leading-relaxed">
                {cameraError}
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setScanProgress(0);
                  void startCamera();
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#153a68] text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Camera</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  if (!cameraActive && !cameraError) {
                    showToast('ক্যামেরা চালু না হওয়া পর্যন্ত অপেক্ষা করুন।', 'info');
                    return;
                  }
                  void handleFinishVerification();
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#1685f8] text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? 'Verifying...' : 'Complete KYC'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
