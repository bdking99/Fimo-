function readFileAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('ভিডিও ফাইল পড়া যায়নি।'));
    reader.readAsDataURL(blob);
  });
}

export function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return null;
    const header = dataUrl.slice(0, commaIdx);
    const body = dataUrl.slice(commaIdx + 1);
    const mimeMatch = /^data:([^;]+);base64$/i.exec(header);
    const mime = mimeMatch ? mimeMatch[1] : 'video/mp4';
    const binary = atob(body);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], {type: mime});
  } catch {
    return null;
  }
}

function pickSupportedRecorderMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  const candidates = [
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9,opus',
    'video/webm',
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

function loadVideoMetadata(url: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'auto';
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error('ভিডিও লোড হতে বেশি সময় লাগছে।'));
    }, 10000);

    const cleanup = () => {
      window.clearTimeout(timeout);
      video.onloadeddata = null;
      video.onerror = null;
    };

    video.onloadeddata = () => {
      cleanup();
      resolve(video);
    };
    video.onerror = () => {
      cleanup();
      reject(new Error('এই ভিডিও ফরম্যাট ব্রাউজারে সাপোর্ট করছে না। অনুগ্রহ করে MP4/WebM ভিডিও দিন।'));
    };
    video.src = url;
    video.load();
  });
}

async function transcodeVideoPass(
  file: File,
  options: {maxDim: number; maxSeconds: number; targetMaxBytes: number},
): Promise<string> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('আপনার ব্রাউজারে ভিডিও কমপ্রেশন সাপোর্ট নেই। অনুগ্রহ করে ৫০০ KB-এর কম MP4 ভিডিও দিন।');
  }

  const objectUrl = URL.createObjectURL(file);
  let audioCtx: AudioContext | null = null;
  let rafId = 0;
  let stopTimer = 0;

  try {
    const video = await loadVideoMetadata(objectUrl);
    const rawW = video.videoWidth || 360;
    const rawH = video.videoHeight || 640;
    const scale = Math.min(1, options.maxDim / Math.max(rawW, rawH, 1));
    // Ensure even dimensions for hardware video encoders
    const targetW = Math.max(160, Math.round((rawW * scale) / 2) * 2);
    const targetH = Math.max(160, Math.round((rawH * scale) / 2) * 2);

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('ভিডিও প্রসেস করা যায়নি।');
    }

    // Draw initial frame before starting recorder
    ctx.drawImage(video, 0, 0, targetW, targetH);

    const duration =
      Number.isFinite(video.duration) && video.duration > 0
        ? Math.min(video.duration, options.maxSeconds)
        : options.maxSeconds;

    const totalBits = options.targetMaxBytes * 8;
    const videoBitsPerSecond = Math.max(
      95_000,
      Math.min(420_000, Math.floor(totalBits / Math.max(duration, 2)) - 40_000),
    );

    const canvasStream = canvas.captureStream(22);
    const combinedTracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

    // Route audio silently into recorder stream when supported
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (AudioCtx) {
        audioCtx = new AudioCtx();
        const source = audioCtx.createMediaElementSource(video);
        const dest = audioCtx.createMediaStreamDestination();
        source.connect(dest);
        dest.stream.getAudioTracks().forEach((t) => combinedTracks.push(t));
        video.muted = false;
        video.volume = 1;
      } else {
        video.muted = true;
      }
    } catch {
      video.muted = true;
    }

    const combinedStream = new MediaStream(combinedTracks);
    const mimeType = pickSupportedRecorderMime();
    const recorder = mimeType
      ? new MediaRecorder(combinedStream, {
          mimeType,
          videoBitsPerSecond,
          audioBitsPerSecond: 48_000,
        })
      : new MediaRecorder(combinedStream, {videoBitsPerSecond});

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    const finished = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        const outType = recorder.mimeType || mimeType || 'video/webm';
        resolve(new Blob(chunks, {type: outType}));
      };
      recorder.onerror = () => reject(new Error('ভিডিও এনকোড করতে সমস্যা হয়েছে।'));
    });

    const stopRecording = () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (stopTimer) window.clearTimeout(stopTimer);
      try {
        video.pause();
      } catch {
        // Ignore pause error
      }
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
      combinedTracks.forEach((t) => t.stop());
    };

    const drawLoop = () => {
      if (video.ended || video.currentTime >= duration || recorder.state === 'inactive') {
        stopRecording();
        return;
      }
      ctx.drawImage(video, 0, 0, targetW, targetH);
      rafId = requestAnimationFrame(drawLoop);
    };

    video.currentTime = 0;
    recorder.start(250);
    stopTimer = window.setTimeout(stopRecording, Math.ceil(duration * 1000) + 600);

    try {
      await video.play();
    } catch {
      // Retry muted if browser blocks unmuted programmatic play
      video.muted = true;
      await video.play();
    }
    rafId = requestAnimationFrame(drawLoop);

    const outBlob = await finished;
    return await readFileAsDataUrl(outBlob);
  } finally {
    if (rafId) cancelAnimationFrame(rafId);
    if (stopTimer) window.clearTimeout(stopTimer);
    if (audioCtx) {
      void audioCtx.close().catch(() => undefined);
    }
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Prepares any user-selected video File so it fits inside Firestore's string limits
 * and plays smoothly across desktop & mobile browsers.
 */
export async function prepareVideoDataUrl(
  file: File,
  maxDataUrlChars = 760_000,
): Promise<string> {
  if (file.size > 40 * 1024 * 1024) {
    throw new Error('অনুগ্রহ করে ৪০ MB-এর কম সাইজের ভিডিও সিলেক্ট করুন।');
  }

  // Fast path: already compact & playable MP4/WebM
  if (file.size <= 540_000) {
    const checkUrl = URL.createObjectURL(file);
    try {
      await loadVideoMetadata(checkUrl);
      const rawUrl = await readFileAsDataUrl(file);
      if (rawUrl.length <= maxDataUrlChars) {
        return rawUrl;
      }
    } catch {
      // Fall through to transcoding if container/codec wasn't directly playable
    } finally {
      URL.revokeObjectURL(checkUrl);
    }
  }

  // Pass 1: 420px, up to 15s, target <= 500 KB
  const firstPass = await transcodeVideoPass(file, {
    maxDim: 420,
    maxSeconds: 15,
    targetMaxBytes: 500_000,
  });
  if (firstPass.length <= maxDataUrlChars) {
    return firstPass;
  }

  // Pass 2: 300px, up to 10s, target <= 420 KB
  const secondPass = await transcodeVideoPass(file, {
    maxDim: 300,
    maxSeconds: 10,
    targetMaxBytes: 420_000,
  });
  if (secondPass.length <= maxDataUrlChars) {
    return secondPass;
  }

  throw new Error('ভিডিওটি অনেক বড়—অনুগ্রহ করে ১০–১৫ সেকেন্ডের ছোট ভিডিও আপলোড করুন।');
}
