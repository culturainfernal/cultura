import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Camera, Check, ExternalLink, ImagePlus, Link2, MessageCircle, Music, Newspaper, Play, X } from 'lucide-react';
import {
  EditorialNote,
  FALLBACK_NOTES,
  fetchWordPressNotes,
  formatNoteDate,
} from '../data/notes';
import { uploadCoveragePhotosUpdate } from '../utils/image';
import {
  buildWhatsAppShareUrl,
  copyShareUrl,
  getAbsoluteShareUrl,
  getNoteSharePath,
} from '../utils/shareLinks';
import { BrandStarIcon } from './BrandIcons';

const NOTE_FILTERS = ['Todas', 'Rock', 'Pop', 'Internacional', 'Entrevistas', 'Cobertura'] as const;

interface NotesSectionProps {
  customCoverages?: EditorialNote[];
  wpNotesOverride?: EditorialNote[];
  canEditCoverage?: boolean;
  externalSelectedNote?: EditorialNote | null;
  onClearExternalNote?: () => void;
  onCustomCoverageUpdated?: (updated: EditorialNote) => void;
  onOpenStandaloneNote?: (note: EditorialNote) => void;
  excludeNoteId?: string;
}

export const NotesSection: React.FC<NotesSectionProps> = ({
  customCoverages = [],
  wpNotesOverride,
  canEditCoverage = false,
  externalSelectedNote = null,
  onClearExternalNote,
  onCustomCoverageUpdated,
  onOpenStandaloneNote,
  excludeNoteId,
}) => {
  const [wpNotesState, setWpNotesState] = useState<EditorialNote[]>(FALLBACK_NOTES);
  const wpNotes = wpNotesOverride ?? wpNotesState;
  const [internalSelectedNote, setInternalSelectedNote] = useState<EditorialNote | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('Todas');
  const [visibleCount, setVisibleCount] = useState<number>(6);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [uploadingInModal, setUploadingInModal] = useState(false);
  const [modalUploadError, setModalUploadError] = useState<string | null>(null);
  const [copiedNoteId, setCopiedNoteId] = useState<string | null>(null);

  const handleCopyNoteLink = async (note: EditorialNote) => {
    const ok = await copyShareUrl(getAbsoluteShareUrl(getNoteSharePath(note)));
    if (ok) {
      setCopiedNoteId(note.id);
      window.setTimeout(() => {
        setCopiedNoteId((prev) => (prev === note.id ? null : prev));
      }, 2200);
    }
  };

  const selectedNote = externalSelectedNote ?? internalSelectedNote;
  const setSelectedNote = (note: EditorialNote | null) => {
    setInternalSelectedNote(note);
    setModalUploadError(null);
    if (!note) onClearExternalNote?.();
  };

  const handleModalPhotosUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!selectedNote || files.length === 0) return;

    setUploadingInModal(true);
    setModalUploadError(null);
    try {
      const updated = await uploadCoveragePhotosUpdate(selectedNote, files);
      setFailedImages((prev) => ({ ...prev, [updated.id]: false }));
      onCustomCoverageUpdated?.(updated);
      setInternalSelectedNote(updated);
    } catch (err) {
      setModalUploadError(
        err instanceof Error ? err.message : 'No se pudieron subir las fotos.'
      );
    } finally {
      setUploadingInModal(false);
    }
  };

  useEffect(() => {
    if (wpNotesOverride) return;
    let mounted = true;
    fetchWordPressNotes().then(({ notes: fetched }) => {
      if (mounted && fetched.length > 0) {
        setWpNotesState(fetched);
      }
    });
    return () => {
      mounted = false;
    };
  }, [wpNotesOverride]);

  const notes = useMemo(() => {
    const byId = new Map<string, EditorialNote>();
    for (const item of [...customCoverages, ...wpNotes]) {
      if (!byId.has(item.id)) byId.set(item.id, item);
    }
    return Array.from(byId.values());
  }, [customCoverages, wpNotes]);

  useEffect(() => {
    if (!selectedNote) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedNote(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedNote]);

  const filteredNotes = useMemo(() => {
    const pool = excludeNoteId ? notes.filter((n) => n.id !== excludeNoteId) : notes;
    if (activeCategory === 'Todas') return pool;
    const q = activeCategory.toLowerCase();
    return pool.filter(
      (n) =>
        n.categoria.toLowerCase().includes(q) ||
        n.titulo.toLowerCase().includes(q) ||
        n.extracto.toLowerCase().includes(q)
    );
  }, [notes, activeCategory, excludeNoteId]);

  const visibleNotes = filteredNotes.slice(0, visibleCount);
  const hasMore = visibleCount < filteredNotes.length;

  return (
    <section
      id="notas"
      aria-labelledby="notas-heading"
      className="pb-10"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A89028]">
            Redacción Cultura Infernal · Archivo en vivo
          </p>
          <h2
            id="notas-heading"
            className="mt-1 font-display text-3xl sm:text-4xl text-white leading-none"
          >
            Notas, Entrevistas y Coberturas
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canEditCoverage && (
            <a
              href="#coberturas"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#121212] border border-[#A89028]/60 hover:border-[#F5C800] text-[11px] font-bold uppercase tracking-wider text-[#F5C800] transition-colors whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Subir cobertura + fotos</span>
            </a>
          )}
          <span className="text-xs font-semibold uppercase tracking-wider text-[#A89028] tabular-nums whitespace-nowrap">
            {filteredNotes.length} {filteredNotes.length === 1 ? 'nota publicada' : 'notas publicadas'}
          </span>
        </div>
      </div>

      {/* Filtros rápidos de notas */}
      <div className="flex flex-wrap gap-1.5 mb-6" role="group" aria-label="Filtrar notas por sección">
        {NOTE_FILTERS.map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setActiveCategory(cat);
                setVisibleCount(6);
              }}
              className={`min-h-9 px-3 py-1 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 border ${
                active
                  ? 'bg-[#F5C800] text-[#0A0A0A] border-[#F5C800]'
                  : 'bg-[#121212] text-[#D1D1D1] border-[#A89028]/40 hover:border-[#F5C800] hover:text-white'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {visibleNotes.map((note) => {
          const isFallback = failedImages[note.id];
          const isFeaturedCoverage = Boolean(note.isCustomCoverage);
          return (
            <article
              key={note.id}
              className={`flex flex-col bg-[#121212] border transition-colors ${
                isFeaturedCoverage
                  ? 'border-[#F5C800] shadow-[0_0_0_1px_rgba(245,200,0,0.2)]'
                  : 'border-[#A89028]/35 hover:border-[#A89028]'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedNote(note)}
                className="aspect-16/9 w-full overflow-hidden bg-[#181715] border-b border-[#A89028]/25 relative block text-left"
              >
                {!isFallback ? (
                  <img
                    src={note.imagen_url}
                    alt={note.titulo}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [note.id]: true,
                      }))
                    }
                    className="w-full h-full object-cover object-[center_30%] transition-transform duration-300 hover:scale-[1.02]"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center bg-gradient-to-br from-[#191712] to-[#0A0A0A]">
                    <Newspaper className="w-7 h-7 text-[#A89028] mb-2" aria-hidden="true" />
                    <span className="font-display text-xl text-white/90 line-clamp-2">
                      {note.titulo}
                    </span>
                  </div>
                )}
                {isFeaturedCoverage && (
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 bg-[#F5C800] text-[#0A0A0A] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                    <BrandStarIcon className="w-3 h-3 shrink-0" />
                    <span>Destacado</span>
                  </span>
                )}
              </button>

              <div className="p-5 flex flex-col flex-1">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#A89028]">
                  <span className="text-[#F5C800] truncate">{note.categoria}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#D1D1D1] tabular-nums whitespace-nowrap">
                    {formatNoteDate(note.fecha)}
                  </span>
                </div>

                <h3 className="mt-2 font-display text-2xl leading-tight text-white text-balance">
                  <button
                    type="button"
                    onClick={() => setSelectedNote(note)}
                    className="text-left hover:text-[#F5C800] transition-colors focus-visible:outline-2 focus-visible:outline-[#F5C800]"
                  >
                    {note.titulo}
                  </button>
                </h3>

                <p className="mt-2.5 text-xs sm:text-sm text-[#D1D1D1] leading-relaxed line-clamp-3 flex-1">
                  {note.extracto}
                </p>

                {note.credito && (
                  <p className="mt-2.5 text-[11px] font-medium text-[#A89028]">
                    {note.credito}
                  </p>
                )}

                <div className="mt-4 pt-3.5 border-t border-[#A89028]/20 flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedNote(note)}
                    className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F5C800] hover:underline focus-visible:outline-2 focus-visible:outline-[#F5C800]"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Leer nota completa</span>
                  </button>

                  <div className="flex items-center gap-3">
                    {note.galeria_urls && note.galeria_urls.length > 1 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D1D1D1]">
                        <Camera className="w-3 h-3 text-[#F5C800]" aria-hidden="true" />
                        <span>{note.galeria_urls.length} fotos</span>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopyNoteLink(note)}
                      title="Copiar link individual de esta nota para compartir"
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#A89028]/50 bg-[#0A0A0A] text-[11px] font-semibold text-[#D1D1D1] hover:border-[#F5C800] hover:text-[#F5C800] transition-colors"
                    >
                      {copiedNoteId === note.id ? (
                        <Check className="w-3 h-3 text-[#F5C800]" aria-hidden="true" />
                      ) : (
                        <Link2 className="w-3 h-3 text-[#A89028]" aria-hidden="true" />
                      )}
                      <span>{copiedNoteId === note.id ? '¡Copiado!' : 'Link'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {hasMore && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + 6)}
            className="min-h-11 px-6 py-2.5 border border-[#F5C800] text-[#F5C800] text-xs font-bold uppercase tracking-wider hover:bg-[#F5C800] hover:text-[#0A0A0A] transition-colors"
          >
            Cargar más notas ({filteredNotes.length - visibleCount} restantes)
          </button>
        </div>
      )}

      {/* Lector moderno completo dentro de la app */}
      {selectedNote && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="note-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          onClick={() => setSelectedNote(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-[#111111] border border-[#F5C800] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 px-5 sm:px-7 py-4 border-b border-[#A89028]/40 shrink-0">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F5C800]">
                  {selectedNote.categoria} · {formatNoteDate(selectedNote.fecha)}
                </p>
                <h3
                  id="note-modal-title"
                  className="mt-1 font-display text-2xl sm:text-4xl text-white leading-tight text-balance"
                >
                  {selectedNote.titulo}
                </h3>
                {selectedNote.credito && (
                  <p className="mt-1 text-xs font-medium text-[#D1D1D1]">
                    {selectedNote.credito}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedNote(null)}
                aria-label="Cerrar nota"
                className="w-10 h-10 flex items-center justify-center border border-[#A89028]/45 text-[#D1D1D1] hover:bg-[#F5C800] hover:text-[#0A0A0A] shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 sm:p-7 space-y-5">
              {!failedImages[selectedNote.id] && (
                <div className="aspect-16/9 w-full overflow-hidden bg-[#181715] border border-[#A89028]/30">
                  <img
                    src={selectedNote.imagen_url}
                    alt={selectedNote.titulo}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-[center_30%]"
                  />
                </div>
              )}

              <div className="max-w-prose space-y-4 text-sm sm:text-base text-[#D1D1D1] leading-relaxed">
                {selectedNote.parrafos.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className={
                      idx === 0
                        ? 'text-white font-medium text-base sm:text-lg leading-relaxed'
                        : ''
                    }
                  >
                    {paragraph}
                  </p>
                ))}
              </div>

              {canEditCoverage && selectedNote.isCustomCoverage && (
                <div className="p-3.5 bg-[#0A0A0A] border border-[#A89028]/50 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#D1D1D1]">
                    <span className="font-semibold text-white">Fotos de esta cobertura:</span> podés
                    cargar hasta 6 fotos propias para actualizar la portada y la galería.
                    {modalUploadError && (
                      <p role="alert" className="mt-1 text-[#F5C800]">
                        {modalUploadError}
                      </p>
                    )}
                  </div>
                  <label
                    htmlFor="modal-coverage-photos-upload"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F5C800] text-[#0A0A0A] text-[11px] font-bold uppercase tracking-wider cursor-pointer hover:bg-[#e0b700]"
                  >
                    <ImagePlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {uploadingInModal ? 'Guardando...' : 'Subir fotos a esta reseña'}
                    </span>
                  </label>
                  <input
                    id="modal-coverage-photos-upload"
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploadingInModal}
                    onChange={handleModalPhotosUpload}
                    className="sr-only"
                  />
                </div>
              )}

              {selectedNote.galeria_urls && selectedNote.galeria_urls.length > 1 && (
                <div className="pt-3 border-t border-[#A89028]/30 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#F5C800]">
                    Galería fotográfica de la cobertura ({selectedNote.galeria_urls.length} fotos)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedNote.galeria_urls.slice(1).map((photoUrl, idx) => (
                      <div
                        key={idx}
                        className="aspect-4/3 overflow-hidden bg-[#181715] border border-[#A89028]/35"
                      >
                        <img
                          src={photoUrl}
                          alt={`${selectedNote.titulo} — foto ${idx + 2}`}
                          className="w-full h-full object-cover object-[50%_18%]"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedNote.youtubeIds && selectedNote.youtubeIds.length > 0 && (
                <div className="pt-2 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#F5C800]">
                      Video / Estreno audiovisual
                    </p>
                    <a
                      href={`https://www.youtube.com/watch?v=${selectedNote.youtubeIds[0]}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#F5C800] hover:underline inline-flex items-center gap-1"
                    >
                      <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                      <span>Ver en YouTube</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                  {selectedNote.youtubeIds.slice(0, 2).map((ytId) => (
                    <div
                      key={ytId}
                      className="aspect-video w-full bg-black border border-[#A89028]/40 overflow-hidden"
                    >
                      <iframe
                        src={`https://www.youtube-nocookie.com/embed/${ytId}?rel=0`}
                        title={`Video relacionado con ${selectedNote.titulo}`}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ))}
                </div>
              )}

              {selectedNote.spotifyUrl && (
                <div className="pt-3 border-t border-[#A89028]/30 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#1DB954] flex items-center gap-1.5">
                      <Music className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Single en Spotify · Noches de Cassette</span>
                    </p>
                    <a
                      href={selectedNote.spotifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#1DB954] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Escuchar en Spotify</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                  <iframe
                    src={selectedNote.spotifyUrl.replace('open.spotify.com/', 'open.spotify.com/embed/')}
                    width="100%"
                    height="152"
                    frameBorder="0"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    className="w-full rounded-xl border border-[#A89028]/35 bg-[#121212]"
                    title={`Spotify: ${selectedNote.titulo}`}
                  />
                </div>
              )}
            </div>

            <div className="px-5 sm:px-7 py-3.5 bg-[#0D0D0D] border-t border-[#A89028]/30 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyNoteLink(selectedNote)}
                  className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#F5C800]/75 bg-[#0A0A0A] text-[#F5C800] hover:bg-[#F5C800] hover:text-[#0A0A0A] text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  {copiedNoteId === selectedNote.id ? (
                    <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {copiedNoteId === selectedNote.id ? '¡Link copiado!' : 'Copiar link para compartir'}
                  </span>
                </button>

                <a
                  href={buildWhatsAppShareUrl(
                    selectedNote.titulo,
                    getAbsoluteShareUrl(getNoteSharePath(selectedNote))
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#A89028]/60 text-xs font-semibold uppercase tracking-wider text-[#D1D1D1] hover:border-[#F5C800] hover:text-[#F5C800] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>

                {onOpenStandaloneNote && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedNote;
                      setSelectedNote(null);
                      onOpenStandaloneNote(target);
                    }}
                    className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#A89028]/60 text-xs font-semibold uppercase tracking-wider text-[#D1D1D1] hover:border-[#F5C800] hover:text-[#F5C800] transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Abrir página sola</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedNote(null)}
                className="min-h-10 px-4 py-2 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700]"
              >
                Volver a la web
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
