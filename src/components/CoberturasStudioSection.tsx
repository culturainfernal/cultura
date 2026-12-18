import React, { useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Edit3,
  ExternalLink,
  ImagePlus,
  Link2,
  Send,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { EditorialNote, formatNoteDate } from '../data/notes';
import { getFirebaseIdToken } from '../lib/gmailAuth';
import { compressImageFile } from '../utils/image';
import { copyShareUrl, getAbsoluteShareUrl, getNoteSharePath } from '../utils/shareLinks';

interface CoberturasStudioSectionProps {
  customCoverages: EditorialNote[];
  onCoveragePublished: (coverage: EditorialNote) => void;
  onCoverageDeleted: (id: string) => void;
  onOpenStandaloneNote?: (note: EditorialNote) => void;
}

const COVERAGE_CATEGORIES = [
  'Cobertura · Rock',
  'Cobertura · Indie',
  'Cobertura · Pop',
  'Cobertura · Teatro',
  'Cobertura · Cine',
  'Estreno · Videoclip',
  'Entrevista · Cultura Infernal',
] as const;

const ENFOQUE_OPTIONS = [
  { value: 'cronica', label: 'Crónica de recital o función' },
  { value: 'estreno', label: 'Reseña de estreno / videoclip' },
  { value: 'perfil', label: 'Perfil o entrevista artística' },
  { value: 'festival', label: 'Cobertura de festival o ciclo' },
] as const;

export const CoberturasStudioSection: React.FC<CoberturasStudioSectionProps> = ({
  customCoverages,
  onCoveragePublished,
  onCoverageDeleted,
  onOpenStandaloneNote,
}) => {
  const [photos, setPhotos] = useState<string[]>([]);
  const [artistaSala, setArtistaSala] = useState('');
  const [fechaShow, setFechaShow] = useState(() => new Date().toISOString().slice(0, 10));
  const [categoria, setCategoria] = useState<string>('Cobertura · Rock');
  const [enfoque, setEnfoque] = useState<string>('cronica');
  const [apuntes, setApuntes] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [extraFotoUrls, setExtraFotoUrls] = useState('');

  // Borrador editable generado por la IA (o escrito manualmente)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitulo, setDraftTitulo] = useState('');
  const [draftCategoria, setDraftCategoria] = useState('Cobertura · Rock');
  const [draftCredito, setDraftCredito] = useState('');
  const [draftExtracto, setDraftExtracto] = useState('');
  const [draftCuerpo, setDraftCuerpo] = useState('');

  const [generating, setGenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [lastPublishedNote, setLastPublishedNote] = useState<EditorialNote | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyLink = async (note: EditorialNote) => {
    const ok = await copyShareUrl(getAbsoluteShareUrl(getNoteSharePath(note)));
    if (ok) {
      setCopiedId(note.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === note.id ? null : prev));
      }, 2200);
    }
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (fileList.length === 0) return;

    const imageFiles = fileList.filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      setError('Seleccioná archivos de imagen (JPG, PNG o WebP).');
      return;
    }

    const availableSlots = Math.max(0, 6 - photos.length);
    if (availableSlots === 0) {
      setError('Podés subir hasta 6 fotografías por cobertura.');
      return;
    }

    setError(null);
    setSuccessMsg(null);
    try {
      const compressed = await Promise.all(
        imageFiles.slice(0, availableSlots).map((file) => compressImageFile(file))
      );
      setPhotos((prev) => [...prev, ...compressed.filter(Boolean)]);
    } catch {
      setError('Hubo un problema al procesar alguna de las fotografías.');
    }
  };

  const handleMakeCover = (index: number) => {
    if (index === 0) return;
    setPhotos((prev) => {
      const chosen = prev[index];
      if (!chosen) return prev;
      return [chosen, ...prev.filter((_, i) => i !== index)];
    });
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleClearDraft = () => {
    setEditingId(null);
    setDraftTitulo('');
    setDraftCredito('');
    setDraftExtracto('');
    setDraftCuerpo('');
    setError(null);
    setSuccessMsg(null);
  };

  const handleLoadForEdit = (cob: EditorialNote) => {
    setEditingId(cob.id);
    setDraftTitulo(cob.titulo);
    setDraftCategoria(cob.categoria || 'Cobertura · Rock');
    setDraftCredito(cob.credito || '');
    setDraftExtracto(cob.extracto || '');
    setDraftCuerpo(cob.parrafos.join('\n\n'));
    setFechaShow(cob.fecha ? cob.fecha.slice(0, 10) : new Date().toISOString().slice(0, 10));
    setPhotos(cob.galeria_urls && cob.galeria_urls.length > 0 ? cob.galeria_urls : [cob.imagen_url]);
    setYoutubeUrl(
      cob.youtubeIds && cob.youtubeIds.length > 0
        ? `https://www.youtube.com/watch?v=${cob.youtubeIds[0]}`
        : ''
    );
    setExtraFotoUrls('');
    setError(null);
    setSuccessMsg(null);
  };

  const parseExtraFotoUrls = () =>
    extraFotoUrls
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter((u) => u.startsWith('http://') || u.startsWith('https://') || u.startsWith('/'));

  const handleGenerateAiReview = async () => {
    const parsedExtraUrls = parseExtraFotoUrls();
    if (photos.length === 0 && parsedExtraUrls.length === 0 && !artistaSala.trim() && !apuntes.trim()) {
      setError('Subí al menos una fotografía propia o anotá qué fuiste a cubrir.');
      return;
    }

    setGenerating(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const idToken = await getFirebaseIdToken();
      if (!idToken) {
        setError('Iniciá sesión en Redacción Cultura Infernal para usar la IA.');
        return;
      }

      const res = await fetch('/api/coberturas/draft-ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          artistaSala: artistaSala.trim(),
          fechaShow,
          categoria,
          enfoque,
          apuntes: apuntes.trim(),
          youtubeUrl: youtubeUrl.trim(),
          imagenes: photos,
          extraFotoUrls: parsedExtraUrls,
        }),
      });

      const data = (await res.json()) as {
        draft?: {
          titulo: string;
          categoria: string;
          extracto: string;
          parrafos: string[];
        };
        error?: string;
      };

      if (!res.ok || !data.draft) {
        setError(data.error || 'No se pudo armar la reseña con IA.');
        return;
      }

      setDraftTitulo(data.draft.titulo);
      setDraftCategoria(data.draft.categoria || categoria);
      setDraftExtracto(data.draft.extracto);
      setDraftCuerpo(data.draft.parrafos.join('\n\n'));
    } catch {
      setError('Error de conexión al redactar la reseña con IA.');
    } finally {
      setGenerating(false);
    }
  };

  const handlePublishCoverage = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const parsedExtraUrls = parseExtraFotoUrls();
    if (photos.length === 0 && parsedExtraUrls.length === 0) {
      setError('Subí al menos una fotografía propia o sumá un link de foto para publicar la cobertura.');
      return;
    }

    const parrafos = draftCuerpo
      .split(/\n{2,}|\r?\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (!draftTitulo.trim() || parrafos.length === 0) {
      setError('Generá primero la reseña con IA (o escribí título y texto) antes de publicar.');
      return;
    }

    setPublishing(true);
    try {
      const idToken = await getFirebaseIdToken();
      if (!idToken) {
        setError('Iniciá sesión en Redacción Cultura Infernal para publicar.');
        return;
      }

      const res = await fetch('/api/coberturas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          titulo: draftTitulo.trim(),
          categoria: draftCategoria.trim() || categoria,
          credito: draftCredito.trim(),
          fecha: fechaShow ? `${fechaShow}T21:00:00-03:00` : new Date().toISOString(),
          extracto: draftExtracto.trim() || parrafos[0],
          parrafos,
          galeria_urls: photos,
          extraFotoUrls: parsedExtraUrls,
          youtubeUrl: youtubeUrl.trim(),
        }),
      });

      const data = (await res.json()) as {
        cobertura?: EditorialNote;
        error?: string;
      };

      if (!res.ok || !data.cobertura) {
        setError(data.error || 'No se pudo publicar la cobertura.');
        return;
      }

      onCoveragePublished(data.cobertura);
      setLastPublishedNote(data.cobertura);
      setSuccessMsg(
        editingId
          ? `¡Cobertura «${data.cobertura.titulo}» actualizada con éxito!`
          : `¡Cobertura «${data.cobertura.titulo}» publicada arriba en Notas y Coberturas!`
      );
      setEditingId(null);
      setPhotos([]);
      setExtraFotoUrls('');
      setArtistaSala('');
      setApuntes('');
      setYoutubeUrl('');
      setDraftTitulo('');
      setDraftCredito('');
      setDraftExtracto('');
      setDraftCuerpo('');
    } catch {
      setError('No se pudo guardar la cobertura en el servidor.');
    } finally {
      setPublishing(false);
    }
  };

  const handleDeleteCoverage = async (id: string) => {
    setDeletingId(id);
    try {
      const idToken = await getFirebaseIdToken();
      if (!idToken) return;
      const res = await fetch(`/api/coberturas/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });
      if (res.ok) {
        onCoverageDeleted(id);
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section
      id="coberturas"
      aria-labelledby="coberturas-studio-heading"
      className="py-12 sm:py-16 border-t border-[#A89028]/35"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="bg-[#121212] border border-[#A89028]/60 p-6 sm:p-8">
          <div className="pb-6 border-b border-[#A89028]/30 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5C800]">
                <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Coberturas · Galería Propia + Reseña con IA</span>
              </p>
              <h2
                id="coberturas-studio-heading"
                className="mt-2 font-display text-3xl sm:text-5xl text-white leading-[1.02]"
              >
                Subí tus fotos y la IA arma la reseña
              </h2>
              <p className="mt-2.5 text-sm text-[#D1D1D1] leading-relaxed">
                Cargá las fotografías que sacaste en el recital, estreno o ciclo, sumá un par de
                apuntes opcionales y dejá que la inteligencia artificial redacte la crónica lista
                para revisar, limpiar y publicar arriba en la sección de{' '}
                <a href="#notas" className="text-[#F5C800] font-semibold hover:underline">
                  Notas y Coberturas
                </a>
                .
              </p>
            </div>
          </div>

          <div className="pt-6 grid grid-cols-1 lg:grid-cols-[0.95fr_1.05fr] gap-8 items-start">
            {/* Paso 1: Subir fotografías propias + apuntes */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#F5C800]">
                    1. Fotografías propias ({photos.length}/6)
                  </span>
                  {photos.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setPhotos([])}
                      className="text-[11px] text-[#D1D1D1] hover:text-[#F5C800]"
                    >
                      Limpiar fotos
                    </button>
                  )}
                </div>

                <label
                  htmlFor="cobertura-photos-input"
                  className="flex flex-col items-center justify-center gap-2 p-6 bg-[#0A0A0A] border border-dashed border-[#A89028]/70 hover:border-[#F5C800] cursor-pointer text-center transition-colors"
                >
                  <ImagePlus className="w-6 h-6 text-[#F5C800]" aria-hidden="true" />
                  <span className="text-xs sm:text-sm font-semibold text-white">
                    Elegir fotografías de tu compu o celular
                  </span>
                  <span className="text-[11px] text-[#D1D1D1]/75">
                    Hasta 6 imágenes (JPG, PNG o WebP). La primera queda como portada.
                  </span>
                </label>
                <input
                  id="cobertura-photos-input"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFilesSelected}
                  className="sr-only"
                />

                {photos.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-2.5">
                    {photos.map((src, idx) => (
                      <div
                        key={idx}
                        className={`relative aspect-4/3 bg-[#0A0A0A] border ${
                          idx === 0 ? 'border-[#F5C800]' : 'border-[#A89028]/40'
                        } overflow-hidden group`}
                      >
                        <img
                          src={src}
                          alt={`Foto propia ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        {idx === 0 ? (
                          <span className="absolute top-1 left-1 px-1.5 py-0.5 bg-[#F5C800] text-[#0A0A0A] text-[9px] font-bold uppercase">
                            Portada
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleMakeCover(idx)}
                            title="Usar como portada"
                            className="absolute top-1 left-1 px-1.5 py-0.5 bg-[#0A0A0A]/85 text-[#F5C800] border border-[#A89028]/60 text-[9px] font-bold uppercase hover:bg-[#F5C800] hover:text-[#0A0A0A]"
                          >
                            <Star className="w-2.5 h-2.5 inline mr-0.5" aria-hidden="true" />
                            Portada
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(idx)}
                          aria-label={`Quitar foto ${idx + 1}`}
                          className="absolute top-1 right-1 w-6 h-6 bg-[#0A0A0A]/85 text-white hover:bg-[#F5C800] hover:text-[#0A0A0A] flex items-center justify-center"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="cob-artista"
                    className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                  >
                    Banda, obra o festival y sala
                  </label>
                  <input
                    id="cob-artista"
                    type="text"
                    value={artistaSala}
                    onChange={(e) => setArtistaSala(e.target.value)}
                    placeholder="Ej: Villanos en El Roxy Live"
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white placeholder:text-[#D1D1D1]/45 focus:outline-none focus:border-[#F5C800]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cob-fecha"
                    className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                  >
                    Fecha de la cobertura
                  </label>
                  <input
                    id="cob-fecha"
                    type="date"
                    value={fechaShow}
                    onChange={(e) => setFechaShow(e.target.value)}
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white focus:outline-none focus:border-[#F5C800]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="cob-categoria"
                    className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                  >
                    Sección
                  </label>
                  <select
                    id="cob-categoria"
                    value={categoria}
                    onChange={(e) => {
                      setCategoria(e.target.value);
                      setDraftCategoria(e.target.value);
                    }}
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white focus:outline-none focus:border-[#F5C800]"
                  >
                    {COVERAGE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="cob-enfoque"
                    className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                  >
                    Enfoque periodístico de la nota
                  </label>
                  <select
                    id="cob-enfoque"
                    value={enfoque}
                    onChange={(e) => setEnfoque(e.target.value)}
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white focus:outline-none focus:border-[#F5C800]"
                  >
                    {ENFOQUE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="cob-youtube"
                    className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                  >
                    Link de video / estreno en YouTube (opcional)
                  </label>
                  <input
                    id="cob-youtube"
                    type="url"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://youtube.com/watch?v=..."
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white placeholder:text-[#D1D1D1]/45 focus:outline-none focus:border-[#F5C800]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="cob-extra-fotos"
                    className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                  >
                    Links de fotos extra o prensa (opcional)
                  </label>
                  <input
                    id="cob-extra-fotos"
                    type="text"
                    value={extraFotoUrls}
                    onChange={(e) => setExtraFotoUrls(e.target.value)}
                    placeholder="https://... (separadas por coma)"
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white placeholder:text-[#D1D1D1]/45 focus:outline-none focus:border-[#F5C800]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="cob-apuntes"
                  className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                >
                  Apuntes, historia o detalles del estreno / show
                </label>
                <textarea
                  id="cob-apuntes"
                  rows={3}
                  value={apuntes}
                  onChange={(e) => setApuntes(e.target.value)}
                  placeholder="Ej: Sala colmada, arrancaron puntuales a las 21:30, invitados, qué cuenta el videoclip o la historia detrás..."
                  className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white placeholder:text-[#D1D1D1]/45 focus:outline-none focus:border-[#F5C800]"
                />
              </div>

              <button
                type="button"
                onClick={handleGenerateAiReview}
                disabled={generating}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700] disabled:opacity-60 transition-colors"
              >
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {generating
                    ? 'Redactando nota periodística...'
                    : 'Armar nota periodística con IA'}
                </span>
              </button>
            </div>

            {/* Paso 2: Borrador editable y publicación */}
            <form
              onSubmit={handlePublishCoverage}
              className="p-5 bg-[#0A0A0A] border border-[#A89028]/45 space-y-4"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#A89028]/25">
                <span className="text-xs font-bold uppercase tracking-wider text-[#F5C800]">
                  2. Revisá, editá y publicá la reseña
                </span>
                {(draftTitulo || draftCuerpo) && (
                  <button
                    type="button"
                    onClick={handleClearDraft}
                    className="text-[11px] text-[#D1D1D1] hover:text-[#F5C800]"
                  >
                    Limpiar borrador
                  </button>
                )}
              </div>

              {successMsg && (
                <div
                  role="status"
                  className="p-3 bg-[#171610] border border-[#F5C800] flex items-start gap-2.5 text-xs text-[#D1D1D1]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#F5C800] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-2">
                    <p className="font-semibold text-white">{successMsg}</p>
                    <div className="flex flex-wrap items-center gap-3">
                      {lastPublishedNote && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleCopyLink(lastPublishedNote)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#F5C800] text-[#0A0A0A] font-bold uppercase tracking-wider hover:bg-[#e0b700]"
                          >
                            {copiedId === lastPublishedNote.id ? (
                              <Check className="w-3 h-3" aria-hidden="true" />
                            ) : (
                              <Link2 className="w-3 h-3" aria-hidden="true" />
                            )}
                            <span>
                              {copiedId === lastPublishedNote.id
                                ? '¡Link copiado!'
                                : 'Copiar link de esta nota'}
                            </span>
                          </button>
                          {onOpenStandaloneNote && (
                            <button
                              type="button"
                              onClick={() => onOpenStandaloneNote(lastPublishedNote)}
                              className="inline-flex items-center gap-1 text-[#F5C800] font-bold uppercase tracking-wider hover:underline"
                            >
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              <span>Abrir página de la nota</span>
                            </button>
                          )}
                        </>
                      )}
                      <a
                        href="#notas"
                        className="inline-block text-[#D1D1D1] font-semibold uppercase tracking-wider hover:text-[#F5C800]"
                      >
                        Ver en portada
                      </a>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="draft-titulo"
                  className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                >
                  Título de la cobertura *
                </label>
                <input
                  id="draft-titulo"
                  type="text"
                  value={draftTitulo}
                  onChange={(e) => setDraftTitulo(e.target.value)}
                  placeholder="El titular generado por la IA aparecerá acá..."
                  className="w-full min-h-10 px-3 py-2 bg-[#121212] border border-[#A89028]/50 text-sm text-white placeholder:text-[#D1D1D1]/45 focus:outline-none focus:border-[#F5C800]"
                />
              </div>

              <div>
                <label
                  htmlFor="draft-credito"
                  className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                >
                  Crédito (cobertura y fotografía)
                </label>
                <input
                  id="draft-credito"
                  type="text"
                  value={draftCredito}
                  onChange={(e) => setDraftCredito(e.target.value)}
                  placeholder="Ej: Cobertura y fotografía: Marcelo Giménez"
                  className="w-full min-h-10 px-3 py-2 bg-[#121212] border border-[#A89028]/50 text-sm text-white placeholder:text-[#D1D1D1]/45 focus:outline-none focus:border-[#F5C800]"
                />
              </div>

              <div>
                <label
                  htmlFor="draft-extracto"
                  className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                >
                  Bajada / Extracto
                </label>
                <textarea
                  id="draft-extracto"
                  rows={2}
                  value={draftExtracto}
                  onChange={(e) => setDraftExtracto(e.target.value)}
                  placeholder="Resumen breve para la portada..."
                  className="w-full px-3 py-2 bg-[#121212] border border-[#A89028]/50 text-sm text-white placeholder:text-[#D1D1D1]/45 focus:outline-none focus:border-[#F5C800]"
                />
              </div>

              <div>
                <label
                  htmlFor="draft-cuerpo"
                  className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                >
                  Reseña completa (editable) *
                </label>
                <textarea
                  id="draft-cuerpo"
                  rows={8}
                  value={draftCuerpo}
                  onChange={(e) => setDraftCuerpo(e.target.value)}
                  placeholder="Subí tus fotos a la izquierda y tocá «Armar reseña con IA» para que se redacte automáticamente acá..."
                  className="w-full px-3 py-2 bg-[#121212] border border-[#A89028]/50 text-sm text-white placeholder:text-[#D1D1D1]/45 leading-relaxed focus:outline-none focus:border-[#F5C800]"
                />
              </div>

              {error && (
                <p role="alert" className="flex items-center gap-2 text-xs text-[#F5C800]">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={publishing}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 px-5 py-2.5 border border-[#F5C800] bg-[#171610] text-[#F5C800] hover:bg-[#F5C800] hover:text-[#0A0A0A] disabled:opacity-60 text-xs font-bold uppercase tracking-wider transition-colors"
              >
                <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {publishing
                    ? 'Guardando...'
                    : editingId
                    ? 'Actualizar fotos y reseña publicada'
                    : 'Publicar cobertura en la web'}
                </span>
              </button>
            </form>
          </div>

          {/* Listado rápido para limpiar / eliminar coberturas propias */}
          {customCoverages.length > 0 && (
            <div className="mt-8 pt-6 border-t border-[#A89028]/30">
              <p className="text-xs font-bold uppercase tracking-wider text-[#A89028] mb-3">
                Coberturas propias publicadas ({customCoverages.length}) — podés limpiarlas cuando quieras
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {customCoverages.map((cob) => (
                  <div
                    key={cob.id}
                    className="p-3 bg-[#0A0A0A] border border-[#A89028]/40 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={cob.imagen_url}
                        alt={cob.titulo}
                        className="w-12 h-12 object-cover shrink-0 border border-[#A89028]/30"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">{cob.titulo}</p>
                        <p className="text-[11px] text-[#D1D1D1]/75">
                          {formatNoteDate(cob.fecha)} · {cob.galeria_urls?.length ?? 1} fotos
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyLink(cob)}
                        title="Copiar link individual para compartir con el artista"
                        aria-label={`Copiar link de ${cob.titulo}`}
                        className="p-2 border border-[#A89028]/40 text-[#D1D1D1] hover:border-[#F5C800] hover:text-[#F5C800]"
                      >
                        {copiedId === cob.id ? (
                          <Check className="w-3.5 h-3.5 text-[#F5C800]" aria-hidden="true" />
                        ) : (
                          <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLoadForEdit(cob)}
                        title="Cargar en el editor para cambiar o sumar fotos"
                        aria-label={`Editar o sumar fotos a ${cob.titulo}`}
                        className="p-2 border border-[#A89028]/40 text-[#D1D1D1] hover:border-[#F5C800] hover:text-[#F5C800]"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCoverage(cob.id)}
                        disabled={deletingId === cob.id}
                        aria-label={`Eliminar cobertura ${cob.titulo}`}
                        className="p-2 border border-[#A89028]/40 text-[#D1D1D1] hover:border-[#F5C800] hover:text-[#F5C800]"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
