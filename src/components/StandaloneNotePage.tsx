import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ExternalLink,
  Instagram,
  Link2,
  MapPin,
  MessageCircle,
  Music,
  Play,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { CulturalEvent } from '../data/agenda';
import { EditorialNote, formatNoteDate } from '../data/notes';
import { formatEventDate, getVideoEmbedInfo } from '../utils/seo';
import {
  buildWhatsAppShareUrl,
  copyShareUrl,
  getAbsoluteShareUrl,
  getEventSharePath,
  getNoteSharePath,
} from '../utils/shareLinks';
import { BrandStarIcon } from './BrandIcons';
import { Footer } from './Footer';

interface StandaloneNotePageProps {
  note: EditorialNote | null;
  loading?: boolean;
  onBackHome: () => void;
}

export const StandaloneNotePage: React.FC<StandaloneNotePageProps> = ({
  note,
  loading = false,
  onBackHome,
}) => {
  const [copied, setCopied] = useState(false);

  const shareUrl = note ? getAbsoluteShareUrl(getNoteSharePath(note)) : '';

  const handleCopy = async () => {
    if (!shareUrl) return;
    const ok = await copyShareUrl(shareUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="min-h-screen ci-leather-canvas text-white flex flex-col">
      <header className="sticky top-0 z-40 bg-[#0A0A0A]/95 backdrop-blur-md border-b border-[#A89028]/55">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#A89028]/60 text-xs font-semibold uppercase tracking-wider text-[#D1D1D1] hover:border-[#F5C800] hover:text-[#F5C800] transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Cultura Infernal</span>
            </button>
          </div>

          <a
            href={SITE_CONFIG.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Seguinos en Instagram @culturainfernal"
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[#F5C800] border border-[#A89028]/70 hover:bg-[#F5C800] hover:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0"
          >
            <Instagram className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{SITE_CONFIG.instagramHandle}</span>
          </a>
        </div>
      </header>

      <main className="flex-1 py-8 sm:py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          {loading ? (
            <div className="bg-[#121212] border border-[#A89028]/45 p-8 space-y-4 animate-pulse">
              <div className="h-4 w-40 bg-[#1F1E1A]" />
              <div className="h-12 w-3/4 bg-[#1F1E1A]" />
              <div className="aspect-16/9 w-full bg-[#181715]" />
              <div className="h-4 w-full bg-[#1F1E1A]" />
              <div className="h-4 w-5/6 bg-[#1F1E1A]" />
            </div>
          ) : !note ? (
            <div className="bg-[#121212] border border-[#F5C800]/70 p-8 sm:p-10 text-center space-y-4">
              <h1 className="font-display text-4xl text-white">
                No encontramos esta nota
              </h1>
              <p className="text-sm text-[#D1D1D1] max-w-md mx-auto">
                Es posible que el enlace haya cambiado o que la publicación se haya limpiado. Podés
                ver todas las notas y coberturas en la portada de Cultura Infernal.
              </p>
              <button
                type="button"
                onClick={onBackHome}
                className="min-h-11 px-5 py-2.5 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700]"
              >
                Ir a Cultura Infernal
              </button>
            </div>
          ) : (
            <article className="bg-[#121212] border border-[#A89028]/55 overflow-hidden">
              <div className="p-6 sm:p-9 space-y-5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em]">
                  {note.isCustomCoverage && (
                    <span className="inline-flex items-center gap-1 bg-[#F5C800] text-[#0A0A0A] px-2 py-0.5 text-[10px] font-bold">
                      <BrandStarIcon className="w-3 h-3 shrink-0" />
                      <span>Destacado</span>
                    </span>
                  )}
                  <span className="text-[#F5C800]">{note.categoria}</span>
                  <span aria-hidden="true" className="text-[#A89028]">
                    ·
                  </span>
                  <span className="text-[#D1D1D1] tabular-nums">{formatNoteDate(note.fecha)}</span>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl text-white leading-[1.02] text-balance">
                  {note.titulo}
                </h1>

                {note.credito && (
                  <p className="text-sm font-medium text-[#A89028]">{note.credito}</p>
                )}

                {/* Barra de compartir enlace individual */}
                <div className="pt-2 pb-3 border-y border-[#A89028]/25 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D1D1D1]/80">
                    Link directo de esta nota
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="min-h-9 inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[#F5C800]/75 bg-[#0A0A0A] text-[#F5C800] hover:bg-[#F5C800] hover:text-[#0A0A0A] text-xs font-bold uppercase tracking-wider transition-colors"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{copied ? '¡Link copiado!' : 'Copiar link'}</span>
                    </button>

                    <a
                      href={buildWhatsAppShareUrl(note.titulo, shareUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-9 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#F5C800] text-[#0A0A0A] hover:bg-[#e0b700] text-xs font-bold uppercase tracking-wider transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>

                {note.imagen_url && (
                  <div className="aspect-16/9 w-full overflow-hidden bg-[#181715] border border-[#A89028]/35">
                    <img
                      src={note.imagen_url}
                      alt={note.titulo}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-[center_30%]"
                    />
                  </div>
                )}

                <div className="max-w-prose space-y-4 text-base sm:text-[17px] text-[#D1D1D1] leading-relaxed pt-1">
                  {note.parrafos.map((paragraph, idx) => (
                    <p
                      key={idx}
                      className={
                        idx === 0
                          ? 'text-white font-medium text-lg sm:text-xl leading-relaxed'
                          : ''
                      }
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>

                {note.galeria_urls && note.galeria_urls.length > 1 && (
                  <div className="pt-5 border-t border-[#A89028]/30 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#F5C800]">
                      Galería fotográfica ({note.galeria_urls.length} fotos)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {note.galeria_urls.slice(1).map((photoUrl, idx) => (
                        <div
                          key={idx}
                          className="aspect-4/3 overflow-hidden bg-[#181715] border border-[#A89028]/35"
                        >
                          <img
                            src={photoUrl}
                            alt={`${note.titulo} — foto ${idx + 2}`}
                            className="w-full h-full object-cover object-[50%_18%]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {note.youtubeIds && note.youtubeIds.length > 0 && (
                  <div className="pt-5 border-t border-[#A89028]/30 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#F5C800]">
                        Video / Estreno audiovisual
                      </p>
                      <a
                        href={`https://www.youtube.com/watch?v=${note.youtubeIds[0]}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-[#F5C800] hover:underline inline-flex items-center gap-1"
                      >
                        <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                        <span>Ver en YouTube</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                    {note.youtubeIds.slice(0, 2).map((ytId) => (
                      <div
                        key={ytId}
                        className="aspect-video w-full bg-black border border-[#A89028]/40 overflow-hidden"
                      >
                        <iframe
                          src={`https://www.youtube-nocookie.com/embed/${ytId}?rel=0`}
                          title={`Video de ${note.titulo}`}
                          className="w-full h-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    ))}
                  </div>
                )}

                {note.spotifyUrl && (
                  <div className="pt-5 border-t border-[#A89028]/30 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#1DB954] flex items-center gap-1.5">
                        <Music className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Single en Spotify · Noches de Cassette</span>
                      </p>
                      <a
                        href={note.spotifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-[#1DB954] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Escuchar en Spotify</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>
                    <iframe
                      src={note.spotifyUrl.replace('open.spotify.com/', 'open.spotify.com/embed/')}
                      width="100%"
                      height="152"
                      frameBorder="0"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                      className="w-full rounded-xl border border-[#A89028]/35 bg-[#121212]"
                      title={`Spotify: ${note.titulo}`}
                    />
                  </div>
                )}

                <div className="mt-6 pt-5 border-t border-[#A89028]/30 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs text-[#A89028]">
                    Publicado en {SITE_CONFIG.brandName}
                  </span>
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="min-h-10 inline-flex items-center gap-2 px-4 py-2 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700]"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ver más notas y agenda</span>
                  </button>
                </div>
              </div>
            </article>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

interface StandaloneEventPageProps {
  event: CulturalEvent | null;
  onBackHome: () => void;
}

export const StandaloneEventPage: React.FC<StandaloneEventPageProps> = ({
  event,
  onBackHome,
}) => {
  const [copied, setCopied] = useState(false);

  const shareUrl = event ? getAbsoluteShareUrl(getEventSharePath(event)) : '';
  const videoInfo = event?.video_url ? getVideoEmbedInfo(event.video_url) : null;
  const hasExternalLink =
    Boolean(event?.link_info) && !event?.link_info.includes('culturainfernal8.wordpress.com');

  const handleCopy = async () => {
    if (!shareUrl) return;
    const ok = await copyShareUrl(shareUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="min-h-screen ci-leather-canvas text-white flex flex-col">
      <header className="sticky top-0 z-40 bg-[#0A0A0A]/95 backdrop-blur-md border-b border-[#A89028]/55">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#A89028]/60 text-xs font-semibold uppercase tracking-wider text-[#D1D1D1] hover:border-[#F5C800] hover:text-[#F5C800] transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Agenda Cultura Infernal</span>
          </button>

          <a
            href={SITE_CONFIG.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[#F5C800] border border-[#A89028]/70 hover:bg-[#F5C800] hover:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0"
          >
            <Instagram className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{SITE_CONFIG.instagramHandle}</span>
          </a>
        </div>
      </header>

      <main className="flex-1 py-8 sm:py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          {!event ? (
            <div className="bg-[#121212] border border-[#F5C800]/70 p-8 sm:p-10 text-center space-y-4">
              <h1 className="font-display text-4xl text-white">No encontramos esta fecha</h1>
              <p className="text-sm text-[#D1D1D1] max-w-md mx-auto">
                Podés consultar todas las fechas y flyers vigentes en la Agenda de Cultura
                Infernal.
              </p>
              <button
                type="button"
                onClick={onBackHome}
                className="min-h-11 px-5 py-2.5 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700]"
              >
                Ver agenda completa
              </button>
            </div>
          ) : (
            <article className="bg-[#121212] border border-[#A89028]/55 overflow-hidden">
              <div className="p-6 sm:p-9 space-y-5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em]">
                  {event.destacado && (
                    <span className="inline-flex items-center gap-1 bg-[#F5C800] text-[#0A0A0A] px-2 py-0.5 text-[10px] font-bold">
                      <BrandStarIcon className="w-3 h-3 shrink-0" />
                      <span>Destacado</span>
                    </span>
                  )}
                  <span className="text-[#F5C800]">{event.disciplina}</span>
                  <span aria-hidden="true" className="text-[#A89028]">
                    ·
                  </span>
                  <span className="text-[#D1D1D1]">{event.genero_escala}</span>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl text-white leading-[1.04] text-balance">
                  {event.titulo}
                </h1>

                <div className="space-y-2 text-sm text-[#D1D1D1]">
                  <p className="flex items-center gap-2.5 tabular-nums">
                    <Calendar className="w-4 h-4 text-[#F5C800] shrink-0" aria-hidden="true" />
                    <span className="text-white font-medium">{formatEventDate(event.fecha)}</span>
                  </p>
                  <p className="flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-[#F5C800] shrink-0" aria-hidden="true" />
                    <span>{event.lugar}</span>
                  </p>
                </div>

                <div className="pt-2 pb-3 border-y border-[#A89028]/25 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D1D1D1]/80">
                    Link directo de esta fecha
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="min-h-9 inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[#F5C800]/75 bg-[#0A0A0A] text-[#F5C800] hover:bg-[#F5C800] hover:text-[#0A0A0A] text-xs font-bold uppercase tracking-wider transition-colors"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{copied ? '¡Link copiado!' : 'Copiar link'}</span>
                    </button>

                    <a
                      href={buildWhatsAppShareUrl(event.titulo, shareUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-9 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#F5C800] text-[#0A0A0A] hover:bg-[#e0b700] text-xs font-bold uppercase tracking-wider transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>

                <div className="aspect-16/9 w-full overflow-hidden bg-[#181715] border border-[#A89028]/35">
                  <img
                    src={event.imagen_url}
                    alt={event.titulo}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="max-w-prose space-y-4 text-base text-[#D1D1D1] leading-relaxed">
                  <p className="text-white font-medium text-lg">{event.resumen}</p>
                  {event.detalles && event.detalles.map((p, idx) => <p key={idx}>{p}</p>)}
                </div>

                {videoInfo?.embedUrl && (
                  <div className="aspect-video w-full bg-black border border-[#A89028]/40 overflow-hidden">
                    <iframe
                      src={videoInfo.embedUrl.replace('autoplay=1', 'autoplay=0')}
                      title={`Video de ${event.titulo}`}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                )}

                <div className="pt-4 border-t border-[#A89028]/30 flex flex-wrap items-center justify-between gap-3">
                  {hasExternalLink ? (
                    <a
                      href={event.link_info}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-10 inline-flex items-center gap-2 px-4 py-2 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700]"
                    >
                      <span>Entradas / Más info</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-xs text-[#A89028]">Agenda Cultura Infernal</span>
                  )}

                  <button
                    type="button"
                    onClick={onBackHome}
                    className="min-h-10 inline-flex items-center gap-2 px-4 py-2 border border-[#F5C800] text-[#F5C800] text-xs font-bold uppercase tracking-wider hover:bg-[#F5C800] hover:text-[#0A0A0A]"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ver toda la agenda</span>
                  </button>
                </div>
              </div>
            </article>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};
