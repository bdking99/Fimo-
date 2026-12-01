import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export function OfflineIndicator({label}: {label?: string}) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-[10060] w-full bg-amber-500 text-slate-950 px-3 py-1.5 text-xs font-bold flex items-center justify-center gap-2 shadow"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{label || 'You are offline — showing cached content'}</span>
    </div>
  );
}
