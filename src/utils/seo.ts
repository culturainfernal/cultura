import { CulturalEvent, Disciplina } from '../data/agenda';
import { SITE_CONFIG } from '../config/site';

export type FiltroDisciplina = 'Todo' | Disciplina;
export type FiltroCuando = 'Todas las fechas' | 'Hoy' | 'Este finde' | 'Esta semana' | 'Este mes';
export type FiltroGenero =
  | 'Todos'
  | 'Indie'
  | 'Rock'
  | 'Pop'
  | 'Trap'
  | 'Emergentes'
  | 'Internacionales';

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

export function matchesDateFilter(isoDate: string, filter: FiltroCuando): boolean {
  if (filter === 'Todas las fechas') return true;

  const eventDate = new Date(isoDate);
  if (Number.isNaN(eventDate.getTime())) return false;

  const now = new Date();
  const todayStart = startOfDay(now);
  const eventDayStart = startOfDay(eventDate);

  if (filter === 'Hoy') {
    return eventDayStart.getTime() === todayStart.getTime();
  }

  if (filter === 'Este finde') {
    const currentDay = now.getDay(); // 0 = dom, 5 = vie, 6 = sáb
    let fridayOffset = 5 - currentDay;
    if (currentDay === 6) fridayOffset = -1;
    if (currentDay === 0) fridayOffset = -2;

    const fridayStart = new Date(todayStart);
    fridayStart.setDate(todayStart.getDate() + fridayOffset);

    const sundayEnd = new Date(fridayStart);
    sundayEnd.setDate(fridayStart.getDate() + 2);
    sundayEnd.setHours(23, 59, 59, 999);

    return eventDate >= fridayStart && eventDate <= sundayEnd;
  }

  if (filter === 'Esta semana') {
    const weekEnd = new Date(todayStart);
    weekEnd.setDate(todayStart.getDate() + 7);
    weekEnd.setHours(23, 59, 59, 999);
    return eventDate >= todayStart && eventDate <= weekEnd;
  }

  if (filter === 'Este mes') {
    return (
      eventDate.getFullYear() === now.getFullYear() &&
      eventDate.getMonth() === now.getMonth() &&
      eventDate >= todayStart
    );
  }

  return true;
}

export function formatEventDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;

  const formattedDay = new Intl.DateTimeFormat('es-AR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);

  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const cleanDay = formattedDay.replace('.', '');
  const capitalized = cleanDay.charAt(0).toUpperCase() + cleanDay.slice(1);

  return `${capitalized} · ${hours}:${minutes} hs`;
}

export function sortCulturalEvents(events: CulturalEvent[]): CulturalEvent[] {
  return [...events].sort((a, b) => {
    if (a.destacado !== b.destacado) {
      return a.destacado ? -1 : 1;
    }
    return new Date(a.fecha).getTime() - new Date(b.fecha).getTime();
  });
}

export function buildDynamicHeading(
  disciplina: FiltroDisciplina,
  cuando: FiltroCuando,
  genero: FiltroGenero,
  searchQuery: string
): string {
  const disciplinaMap: Record<FiltroDisciplina, string> = {
    Todo: 'Agenda de flyers y fechas',
    Música: 'Recitales y música en vivo',
    Teatro: 'Obras y ciclos de teatro',
    Cine: 'Funciones y ciclos de cine',
  };

  const parts: string[] = [disciplinaMap[disciplina]];

  if (genero !== 'Todos') {
    parts[0] = `${parts[0]} de ${genero}`;
  }

  if (cuando !== 'Todas las fechas') {
    parts.push(cuando);
  }

  const trimmed = searchQuery.trim();
  if (trimmed) {
    parts.push(`«${trimmed}»`);
  }

  return parts.join(' · ');
}

export interface VideoEmbedInfo {
  platform: 'YouTube' | 'Vimeo' | 'Instagram' | 'Externo';
  embedUrl: string | null;
  originalUrl: string;
}

export function getVideoEmbedInfo(rawUrl: string): VideoEmbedInfo {
  const url = rawUrl.trim();
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = parsed.searchParams.get('v');
      if (v) {
        return {
          platform: 'YouTube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${v}?autoplay=1&rel=0`,
          originalUrl: url,
        };
      }
      const shortsMatch = parsed.pathname.match(/\/shorts\/([^/?]+)/);
      if (shortsMatch?.[1]) {
        return {
          platform: 'YouTube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${shortsMatch[1]}?autoplay=1&rel=0`,
          originalUrl: url,
        };
      }
    }

    if (host === 'youtu.be') {
      const id = parsed.pathname.replace('/', '');
      if (id) {
        return {
          platform: 'YouTube',
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
          originalUrl: url,
        };
      }
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const vimeoMatch = parsed.pathname.match(/\/(\d+)/);
      if (vimeoMatch?.[1]) {
        return {
          platform: 'Vimeo',
          embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`,
          originalUrl: url,
        };
      }
    }

    if (host === 'instagram.com') {
      return {
        platform: 'Instagram',
        embedUrl: null,
        originalUrl: url,
      };
    }
  } catch {
    // Fallback al enlace externo directo si la URL no es estándar
  }

  return {
    platform: 'Externo',
    embedUrl: null,
    originalUrl: url,
  };
}

/**
 * Genera datos estructurados Schema.org/Event (JSON-LD) para todas las fichas visibles.
 */
export function generateEventsJsonLd(events: CulturalEvent[]) {
  const origin = typeof window !== 'undefined' ? window.location.origin : SITE_CONFIG.editorialSiteUrl;

  return {
    '@context': 'https://schema.org',
    '@graph': events.map((event) => {
      const [venueName, ...addressParts] = event.lugar.split('·').map((s) => s.trim());
      const resolvedImage = event.imagen_url.startsWith('http')
        ? event.imagen_url
        : `${origin}${event.imagen_url}`;

      return {
        '@type': 'Event',
        '@id': `${origin}/#event-${event.id}`,
        name: event.titulo,
        startDate: event.fecha,
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        description: event.resumen,
        image: [resolvedImage],
        url: event.link_info,
        location: {
          '@type': 'Place',
          name: venueName || event.lugar,
          address: {
            '@type': 'PostalAddress',
            addressLocality: addressParts.join(', ') || 'Buenos Aires',
            addressCountry: 'AR',
          },
        },
        organizer: {
          '@type': 'Organization',
          name: SITE_CONFIG.brandName,
          url: SITE_CONFIG.editorialSiteUrl,
        },
        about: `${event.disciplina} - ${event.genero_escala}`,
      };
    }),
  };
}

export function syncEventsJsonLdToHead(events: CulturalEvent[]): void {
  if (typeof document === 'undefined') return;

  const scriptId = 'cultura-infernal-events-jsonld';
  let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;

  if (!scriptEl) {
    scriptEl = document.createElement('script');
    scriptEl.id = scriptId;
    scriptEl.type = 'application/ld+json';
    document.head.appendChild(scriptEl);
  }

  scriptEl.textContent = JSON.stringify(generateEventsJsonLd(events));
}
