import {AlertCircle} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {dataUrlToBlob} from '../utils/videoMedia';

interface PlayableVideoProps {
  src: string;
  className?: string;
  controls?: boolean;
  playsInline?: boolean;
  loop?: boolean;
  muted?: boolean;
  autoPlay?: boolean;
}

export const PlayableVideo: React.FC<PlayableVideoProps> = ({
  src,
  className = '',
  controls = true,
  playsInline = true,
  loop = false,
  muted = false,
  autoPlay = false,
}) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>('');
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
    if (!src) {
      setResolvedSrc('');
      return;
    }
    if (!src.startsWith('data:')) {
      setResolvedSrc(src);
      return;
    }
    const blob = dataUrlToBlob(src);
    if (!blob) {
      setResolvedSrc(src);
      return;
    }
    const objUrl = URL.createObjectURL(blob);
    setResolvedSrc(objUrl);
    return () => {
      URL.revokeObjectURL(objUrl);
    };
  }, [src]);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1.5 bg-black/80 text-slate-300 p-6 text-center text-xs ${className}`}
      >
        <AlertCircle className="w-6 h-6 text-amber-400" />
        <span>এই ভিডিওটি প্লে করা যাচ্ছে না। অনুগ্রহ করে MP4 বা WebM ভিডিও আপলোড করুন।</span>
      </div>
    );
  }

  if (!resolvedSrc) {
    return <div className={`bg-black/80 animate-pulse ${className}`} />;
  }

  return (
    <video
      key={resolvedSrc}
      src={resolvedSrc}
      controls={controls}
      playsInline={playsInline}
      preload="metadata"
      loop={loop}
      muted={muted}
      autoPlay={autoPlay}
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
