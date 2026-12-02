export function buildProfileShareUrl(fimoId: string, uid?: string): string {
  const rawOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://fimo.app';
  const origin = rawOrigin.replace('https://ais-dev-', 'https://ais-pre-');
  const params = new URLSearchParams();
  if (fimoId) params.set('id', fimoId);
  if (uid && !uid.startsWith('demo_')) params.set('uid', uid);
  return `${origin}/?${params.toString()}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for restricted iframe contexts
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
