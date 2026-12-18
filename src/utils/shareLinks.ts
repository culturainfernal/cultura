export function slugifyTitle(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

export function getNoteSlug(note: { id: string; titulo: string }): string {
  const slug = slugifyTitle(note.titulo);
  return slug || encodeURIComponent(note.id);
}

export function getNoteSharePath(note: { id: string; titulo: string }): string {
  return `/nota/${getNoteSlug(note)}`;
}

export function getEventSlug(event: { id: string; titulo: string }): string {
  const slug = slugifyTitle(event.titulo);
  return slug || encodeURIComponent(event.id);
}

export function getEventSharePath(event: { id: string; titulo: string }): string {
  return `/fecha/${getEventSlug(event)}`;
}

export function getAbsoluteShareUrl(path: string): string {
  if (typeof window === 'undefined') return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${window.location.origin}${normalized}`;
}

export function buildWhatsAppShareUrl(title: string, shareUrl: string): string {
  const text = `${title} — Cultura Infernal\n${shareUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function copyShareUrl(url: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // Fallback abajo
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = url;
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

export function parseRouteFromLocation(pathname: string, search: string):
  | { type: 'home' }
  | { type: 'redaccion' }
  | { type: 'nota'; slug: string }
  | { type: 'fecha'; slug: string } {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';

  if (cleanPath === '/redaccion') {
    return { type: 'redaccion' };
  }

  if (cleanPath.startsWith('/nota/')) {
    const slug = decodeURIComponent(cleanPath.slice('/nota/'.length));
    if (slug) return { type: 'nota', slug };
  }

  if (cleanPath.startsWith('/fecha/')) {
    const slug = decodeURIComponent(cleanPath.slice('/fecha/'.length));
    if (slug) return { type: 'fecha', slug };
  }

  const params = new URLSearchParams(search);
  const notaParam = params.get('nota');
  if (notaParam) return { type: 'nota', slug: notaParam };

  const fechaParam = params.get('fecha');
  if (fechaParam) return { type: 'fecha', slug: fechaParam };

  return { type: 'home' };
}
