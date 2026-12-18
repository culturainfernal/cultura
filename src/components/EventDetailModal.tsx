import React, { useEffect, useRef, useState } from 'react';
import { Calendar, Check, ExternalLink, Link2, MapPin, X } from 'lucide-react';
import { CulturalEvent } from '../data/agenda';
import { formatEventDate } from '../utils/seo';
import { copyShareUrl, getAbsoluteShareUrl, getEventSharePath } from '../utils/shareLinks';
import { BrandPlayTriangleIcon, BrandStarIcon } from './BrandIcons';

interface EventDetailModalProps {
  event: CulturalEvent | null;
  onClose: () => void;
  onOpenVideo: (event: CulturalEvent) => void;
  onOpenStandaloneEvent?: (event: CulturalEvent) => void;
}

export const EventDetailModal: React.FC<EventDetailModalProps> = ({
  event,
  onClose,
  onOpenVideo,
  onOpenStandaloneEvent,
}) => {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);

  const handleCopyEventLink = async () => {
    if (!event) return;
    const ok = await copyShareUrl(getAbsoluteShareUrl(getEventSharePath(event)));
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  useEffect(() => {
    if (!event) return;
    closeRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [event, onClose]);

  if (!event) return null;

  const hasVideo = Boolean(event.video_url && event.video_url.trim().length > 0);
  const hasExternalLink =
    Boolean(event.link_info) &&
    !event.link_info.includes('culturainfernal8.wordpress.com');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-[#111111] border border-[#F5C800] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-16/9 w-full bg-[#181715] border-b border-[#A89028]/35 shrink-0">
          <img
            src={event.imagen_url}
            alt={event.titulo}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30"
          />
          {event.destacado && (
            <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 bg-[#F5C800] text-[#0A0A0A] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider">
              <BrandStarIcon className="w-3.5 h-3.5" />
              <span>Destacado</span>
            </div>
          )}
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha"
            className="absolute top-3 right-3 w-10 h-10 flex items-center justify-center bg-[#0A0A0A]/85 border border-[#A89028]/60 text-white hover:bg-[#F5C800] hover:text-[#0A0A0A] transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-7 overflow-y-auto space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#F5C800]">
            <span>{event.disciplina}</span>
            <span aria-hidden="true" className="text-[#A89028]">
              ·
            </span>
            <span className="text-[#D1D1D1]">{event.genero_escala}</span>
          </div>

          <h3
            id="event-detail-title"
            className="font-display text-3xl sm:text-4xl text-white leading-tight text-balance"
          >
            {event.titulo}
          </h3>

          <div className="space-y-2 text-xs sm:text-sm text-[#D1D1D1] pt-1">
            <p className="flex items-center gap-2.5 tabular-nums">
              <Calendar className="w-4 h-4 text-[#F5C800] shrink-0" aria-hidden="true" />
              <span className="text-white font-medium">{formatEventDate(event.fecha)}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-[#F5C800] shrink-0" aria-hidden="true" />
              <span>{event.lugar}</span>
            </p>
          </div>

          <div className="pt-3 border-t border-[#A89028]/30 space-y-3 text-sm sm:text-base text-[#D1D1D1] leading-relaxed">
            <p className="text-white font-medium">{event.resumen}</p>
            {event.detalles &&
              event.detalles.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
          </div>
        </div>

        <div className="px-5 sm:px-7 py-4 bg-[#0D0D0D] border-t border-[#A89028]/35 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-3">
            {hasExternalLink && (
              <a
                href={event.link_info}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-10 inline-flex items-center gap-2 px-4 py-2 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700] transition-colors"
              >
                <span>Ir a entradas / web oficial</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
            {hasVideo && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenVideo(event);
                }}
                className="min-h-10 inline-flex items-center gap-2 px-4 py-2 border border-[#F5C800] text-[#F5C800] text-xs font-bold uppercase tracking-wider hover:bg-[#F5C800] hover:text-[#0A0A0A] transition-colors"
              >
                <BrandPlayTriangleIcon className="w-3.5 h-3.5" />
                <span>Ver video</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyEventLink}
              className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#A89028]/70 text-[#D1D1D1] hover:border-[#F5C800] hover:text-[#F5C800] text-xs font-semibold uppercase tracking-wider transition-colors"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#F5C800]" aria-hidden="true" />
              ) : (
                <Link2 className="w-3.5 h-3.5 text-[#A89028]" aria-hidden="true" />
              )}
              <span>{copied ? '¡Link copiado!' : 'Copiar link'}</span>
            </button>
            {onOpenStandaloneEvent && (
              <button
                type="button"
                onClick={() => {
                  const target = event;
                  onClose();
                  onOpenStandaloneEvent(target);
                }}
                className="min-h-10 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#D1D1D1] hover:text-[#F5C800]"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Abrir página sola</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-10 px-4 py-2 text-xs font-semibold text-[#D1D1D1] hover:text-white"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
