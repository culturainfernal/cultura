import React, { useEffect, useState } from 'react';
import { ExternalLink, Instagram, Youtube } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { BrandPlayTriangleIcon, BrandStarIcon } from './BrandIcons';

interface SidebarPromoColumnProps {
  onSelectFeaturedAction: () => void;
}

export const SidebarPromoColumn: React.FC<SidebarPromoColumnProps> = ({
  onSelectFeaturedAction,
}) => {
  const [featuredVideo, setFeaturedVideo] = useState<{ id: string; title: string }>({
    id: SITE_CONFIG.featuredYoutubeVideoId,
    title: 'Cultura Infernal en YouTube',
  });

  useEffect(() => {
    let mounted = true;
    fetch('/api/youtube')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { videos?: Array<{ id: string; title: string }> } | null) => {
        if (mounted && data?.videos && data.videos.length > 0) {
          setFeaturedVideo(data.videos[0]);
        }
      })
      .catch(() => {
        // Mantiene el video real por defecto del canal
      });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <aside
      aria-label="Canales oficiales y espacios de Cultura Infernal"
      className="space-y-6 lg:sticky lg:top-22"
    >
      {/* Bloque Instagram @culturainfernal */}
      <div className="bg-[#121212] border border-[#A89028]/55 p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A89028]">
            Comunidad en Instagram
          </span>
          <Instagram className="w-4 h-4 text-[#F5C800] shrink-0" aria-hidden="true" />
        </div>

        <h3 className="mt-2 font-display text-3xl text-white leading-none">
          {SITE_CONFIG.instagramHandle}
        </h3>
        <p className="mt-2.5 text-xs text-[#D1D1D1] leading-relaxed">
          Coberturas en vivo, reels de recitales, entrevistas express y el resumen semanal de
          fechas recomendadas en stories.
        </p>

        <a
          href={SITE_CONFIG.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 w-full min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C800]"
        >
          <Instagram className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Seguir a {SITE_CONFIG.instagramHandle}</span>
        </a>
      </div>

      {/* Bloque YouTube real de Cultura Infernal */}
      <div className="bg-[#121212] border border-[#A89028]/55 p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A89028]">
            Canal Oficial en YouTube
          </span>
          <Youtube className="w-4 h-4 text-[#F5C800] shrink-0" aria-hidden="true" />
        </div>

        <h3 className="mt-2 font-display text-3xl text-white leading-none">
          YouTube · Cultura Infernal
        </h3>
        <p className="mt-2 text-xs text-[#D1D1D1] leading-relaxed line-clamp-2">
          {featuredVideo.title}
        </p>

        <div className="mt-3.5 aspect-video w-full bg-black border border-[#A89028]/35 overflow-hidden">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${featuredVideo.id}?rel=0`}
            title={featuredVideo.title}
            loading="lazy"
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>

        <a
          href={SITE_CONFIG.youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3.5 w-full min-h-10 inline-flex items-center justify-center gap-2 px-4 py-2 border border-[#A89028]/65 text-xs font-semibold uppercase tracking-wider text-white hover:border-[#F5C800] hover:text-[#F5C800] transition-colors focus-visible:outline-2 focus-visible:outline-[#F5C800]"
        >
          <BrandPlayTriangleIcon className="w-3.5 h-3.5 text-[#F5C800]" />
          <span>Ir a mi canal de YouTube</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>

      {/* Columna de espacio publicitario / Destacá tu fecha */}
      <div className="bg-[#15130E] border border-[#F5C800]/75 p-5">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5C800]">
          <BrandStarIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Espacio Cultural &amp; Prensa</span>
        </div>

        <h3 className="mt-2 font-display text-3xl text-white leading-none">
          Destacá tu fecha arriba
        </h3>
        <p className="mt-2 text-xs text-[#D1D1D1] leading-relaxed">
          ¿Tenés recital, estreno teatral o ciclo de cine? Sumá tu fecha destacada con estrella en
          la agenda, boletín semanal y {SITE_CONFIG.instagramHandle}.
        </p>

        <a
          href="#destaca-tu-fecha"
          onClick={onSelectFeaturedAction}
          className="mt-4 w-full min-h-10 inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#F5C800] text-[#F5C800] text-xs font-bold uppercase tracking-wider hover:bg-[#F5C800] hover:text-[#0A0A0A] transition-colors focus-visible:outline-2 focus-visible:outline-[#F5C800]"
        >
          <BrandStarIcon className="w-3.5 h-3.5" />
          <span>Destacar mi fecha</span>
        </a>
      </div>
    </aside>
  );
};
