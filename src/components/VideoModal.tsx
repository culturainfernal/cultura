import React, { useEffect, useRef } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { CulturalEvent } from '../data/agenda';
import { getVideoEmbedInfo } from '../utils/seo';
import { BrandPlayTriangleIcon } from './BrandIcons';

interface VideoModalProps {
  event: CulturalEvent | null;
  onClose: () => void;
}

export const VideoModal: React.FC<VideoModalProps> = ({ event, onClose }) => {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!event) return;
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [event, onClose]);

  if (!event || !event.video_url) return null;

  const videoInfo = getVideoEmbedInfo(event.video_url);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-[#111111] border border-[#F5C800] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#A89028]/40">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5C800]">
              Adelanto audiovisual · {videoInfo.platform}
            </p>
            <h3
              id="video-modal-title"
              className="mt-1 font-display text-2xl sm:text-3xl text-white truncate"
            >
              {event.titulo}
            </h3>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar reproductor de video"
            className="w-10 h-10 flex items-center justify-center text-[#D1D1D1] border border-[#A89028]/45 hover:bg-[#F5C800] hover:text-[#0A0A0A] hover:border-[#F5C800] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#F5C800]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="bg-black">
          {videoInfo.embedUrl ? (
            <div className="aspect-video w-full">
              <iframe
                src={videoInfo.embedUrl}
                title={`Video promocional de ${event.titulo}`}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="aspect-video w-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-b from-[#161512] to-[#0A0A0A]">
              <div className="w-14 h-14 flex items-center justify-center border border-[#F5C800] text-[#F5C800] mb-4">
                <BrandPlayTriangleIcon className="w-7 h-7 translate-x-[1px]" />
              </div>
              <p className="text-sm sm:text-base text-white font-medium max-w-md">
                Este adelanto se reproduce directamente en {videoInfo.platform}.
              </p>
              <p className="mt-1 text-xs text-[#D1D1D1]">
                Abrí el enlace oficial para ver el reel o clip promocional completo.
              </p>
              <a
                href={videoInfo.originalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C800]"
              >
                <span>Ver en {videoInfo.platform}</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-[#0D0D0D] border-t border-[#A89028]/30 text-xs">
          <span className="text-[#D1D1D1] truncate">{event.lugar}</span>
          <a
            href={videoInfo.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-[#F5C800] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Abrir enlace en {videoInfo.platform}</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
};
