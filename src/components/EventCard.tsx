import React, { useState } from 'react';
import { Calendar, Eye, MapPin } from 'lucide-react';
import { CulturalEvent } from '../data/agenda';
import { formatEventDate } from '../utils/seo';
import { BrandPlayTriangleIcon, BrandStarIcon } from './BrandIcons';

interface EventCardProps {
  event: CulturalEvent;
  onOpenVideo: (event: CulturalEvent) => void;
  onOpenDetail: (event: CulturalEvent) => void;
}

export const EventCard: React.FC<EventCardProps> = ({
  event,
  onOpenVideo,
  onOpenDetail,
}) => {
  const [imgError, setImgError] = useState(false);
  const formattedDate = formatEventDate(event.fecha);
  const hasVideo = Boolean(event.video_url && event.video_url.trim().length > 0);

  return (
    <article
      className={`group flex flex-col bg-[#121212] border transition-colors duration-200 ${
        event.destacado
          ? 'border-[#F5C800] shadow-[0_0_0_1px_rgba(245,200,0,0.25)]'
          : 'border-[#A89028]/40 hover:border-[#A89028]'
      }`}
    >
      {/* Portada con proporción fija 4:3 */}
      <div className="relative aspect-4/3 w-full overflow-hidden bg-[#181715] border-b border-[#A89028]/30">
        {!imgError ? (
          <img
            src={event.imagen_url}
            alt={`${event.titulo} — ${event.disciplina} (${event.genero_escala}) en ${event.lugar}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            onClick={() => onOpenDetail(event)}
            className="w-full h-full object-cover cursor-pointer transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div
            onClick={() => onOpenDetail(event)}
            className="w-full h-full flex flex-col items-center justify-center p-6 text-center cursor-pointer bg-gradient-to-br from-[#191712] via-[#101010] to-[#0A0A0A]"
          >
            <BrandStarIcon className="w-8 h-8 text-[#A89028] mb-2" />
            <span className="font-display text-2xl text-white/90 leading-tight">
              {event.titulo}
            </span>
          </div>
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25 pointer-events-none"
        />

        {event.destacado && (
          <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 bg-[#F5C800] text-[#0A0A0A] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider">
            <BrandStarIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Destacado</span>
          </div>
        )}

        {hasVideo && (
          <button
            type="button"
            onClick={() => onOpenVideo(event)}
            aria-label={`Reproducir video promocional de ${event.titulo}`}
            title="Ver video promocional"
            className="absolute bottom-3 right-3 w-11 h-11 flex items-center justify-center bg-[#0A0A0A]/85 border border-[#F5C800] text-[#F5C800] hover:bg-[#F5C800] hover:text-[#0A0A0A] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C800]"
          >
            <BrandPlayTriangleIcon className="w-5 h-5 translate-x-[1px]" />
          </button>
        )}
      </div>

      {/* Contenido editorial */}
      <div className="flex flex-col flex-1 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.12em]">
          <div className="flex items-center gap-2 text-[#F5C800] truncate">
            <span>{event.disciplina}</span>
            <span aria-hidden="true" className="text-[#A89028]">
              ·
            </span>
            <span className="text-[#D1D1D1] truncate">{event.genero_escala}</span>
          </div>
          {event.destacado && (
            <BrandStarIcon className="w-3.5 h-3.5 text-[#F5C800] shrink-0" />
          )}
        </div>

        <h3 className="mt-2.5 font-display text-2xl sm:text-[1.75rem] leading-[1.08] text-white text-balance">
          <button
            type="button"
            onClick={() => onOpenDetail(event)}
            className="text-left hover:text-[#F5C800] transition-colors focus-visible:outline-2 focus-visible:outline-[#F5C800]"
          >
            {event.titulo}
          </button>
        </h3>

        <div className="mt-3 space-y-1.5 text-xs text-[#D1D1D1]">
          <p className="flex items-center gap-2 tabular-nums">
            <Calendar className="w-3.5 h-3.5 text-[#A89028] shrink-0" aria-hidden="true" />
            <span>{formattedDate}</span>
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[#A89028] shrink-0" aria-hidden="true" />
            <span className="truncate">{event.lugar}</span>
          </p>
        </div>

        <p className="mt-3.5 text-sm text-[#D1D1D1] leading-relaxed line-clamp-3 flex-1">
          {event.resumen}
        </p>

        <div className="mt-5 pt-4 border-t border-[#A89028]/25 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onOpenDetail(event)}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C800] ${
              event.destacado
                ? 'bg-[#F5C800] text-[#0A0A0A] hover:bg-[#e0b700]'
                : 'border border-[#A89028]/70 text-white hover:bg-[#F5C800] hover:text-[#0A0A0A] hover:border-[#F5C800]'
            }`}
          >
            <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Ver info / Enlace</span>
          </button>

          {hasVideo && (
            <button
              type="button"
              onClick={() => onOpenVideo(event)}
              className="inline-flex items-center gap-1.5 py-2 px-2 text-xs font-semibold text-[#F5C800] hover:underline whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F5C800]"
            >
              <BrandPlayTriangleIcon className="w-3.5 h-3.5" />
              <span>Ver video</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
