import React, { useState } from 'react';
import { BookOpen, Camera, Check, CheckCircle2, Flame, ImagePlus, Link2, Music, Play, Search, X } from 'lucide-react';
import { EditorialNote, formatNoteDate } from '../data/notes';
import { uploadCoveragePhotosUpdate } from '../utils/image';
import { copyShareUrl, getAbsoluteShareUrl, getNoteSharePath } from '../utils/shareLinks';
import { FiltroCuando, FiltroDisciplina, FiltroGenero } from '../utils/seo';
import { BrandStarIcon } from './BrandIcons';

interface EditorialHeroProps {
  featuredCoverage?: EditorialNote | null;
  sideStories?: EditorialNote[];
  canEditCoverage?: boolean;
  onOpenFeaturedCoverage?: (note: EditorialNote) => void;
  onFeaturedCoverageUpdated?: (updated: EditorialNote) => void;
}

export const EditorialHero: React.FC<EditorialHeroProps> = ({
  featuredCoverage,
  sideStories = [],
  canEditCoverage = false,
  onOpenFeaturedCoverage,
  onFeaturedCoverageUpdated,
}) => {
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [copiedHeroLink, setCopiedHeroLink] = useState(false);

  const handleCopyHeroLink = async () => {
    if (!featuredCoverage) return;
    const ok = await copyShareUrl(getAbsoluteShareUrl(getNoteSharePath(featuredCoverage)));
    if (ok) {
      setCopiedHeroLink(true);
      window.setTimeout(() => setCopiedHeroLink(false), 2200);
    }
  };

  const handleDirectPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!featuredCoverage || files.length === 0) return;

    setUploadingPhotos(true);
    setUploadMsg(null);
    setUploadError(null);
    try {
      const updated = await uploadCoveragePhotosUpdate(featuredCoverage, files);
      onFeaturedCoverageUpdated?.(updated);
      setUploadMsg(
        `¡Listo! Se guardaron ${updated.galeria_urls?.length ?? 1} fotos reales en la portada y en la reseña.`
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'No se pudieron subir las fotos.');
    } finally {
      setUploadingPhotos(false);
    }
  };

  return (
    <section
      id="top"
      aria-labelledby="hero-title"
      className="pt-20 sm:pt-24 pb-8 sm:pb-10 border-b border-[#A89028]/35 bg-[#080808]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Cintillo superior estilo revista Rolling Stone */}
        <div className="py-2.5 mb-6 border-b border-[#A89028]/30 flex flex-col md:flex-row md:items-center justify-between gap-2.5 text-xs text-[#D1D1D1]">
          <div className="flex items-center gap-2">
            <span className="font-bold uppercase tracking-wider text-[#F5C800]">Buenos Aires, Argentina</span>
            <span aria-hidden="true" className="text-[#A89028]">·</span>
            <span className="text-[#D1D1D1]/70">Edición Digital Cultura Infernal</span>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap text-[11px]">
            <span className="font-bold text-[#EA4335] uppercase tracking-wider flex items-center gap-1">
              <Flame className="w-3 h-3 fill-current" aria-hidden="true" />
              <span>Tendencias:</span>
            </span>
            <span className="text-[#D1D1D1]/80 hover:text-white transition-colors">Luz Martin «Noches de Cassette»</span>
            <span aria-hidden="true" className="text-[#A89028]/40">/</span>
            <span className="text-[#D1D1D1]/80 hover:text-white transition-colors">Nisi en el Premier</span>
            <span aria-hidden="true" className="text-[#A89028]/40">/</span>
            <span className="text-[#D1D1D1]/80 hover:text-white transition-colors">Premios AqM</span>
            <span aria-hidden="true" className="text-[#A89028]/40">/</span>
            <span className="text-[#D1D1D1]/80 hover:text-white transition-colors">Conexión Bandas</span>
          </div>
        </div>

        {/* Grilla principal de portada estilo Rolling Stone: Historia Principal a la izquierda + Lo Más Leído a la derecha */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-8 lg:gap-10 items-start">
          {/* Columna Izquierda: Portada Central */}
          {featuredCoverage ? (
            <article className="bg-[#101010] border border-[#A89028]/45 hover:border-[#F5C800] transition-colors overflow-hidden flex flex-col">
              <div className="relative aspect-16/9 w-full bg-[#181715] overflow-hidden border-b border-[#A89028]/35">
                <img
                  src={featuredCoverage.imagen_url}
                  alt={featuredCoverage.titulo}
                  onClick={() => onOpenFeaturedCoverage?.(featuredCoverage)}
                  className="w-full h-full object-cover object-[center_30%] cursor-pointer transition-transform duration-300 hover:scale-[1.02]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/20 pointer-events-none"
                />
                <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 bg-[#EA4335] text-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider">
                  <BrandStarIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Portada Central · Estreno Exclusivo</span>
                </div>
                {featuredCoverage.galeria_urls && featuredCoverage.galeria_urls.length > 1 && (
                  <div className="absolute top-3 right-3 bg-[#0A0A0A]/90 border border-[#A89028]/60 text-[#F5C800] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider">
                    {featuredCoverage.galeria_urls.length} fotos exclusivas
                  </div>
                )}
              </div>

              <div className="p-5 sm:p-7 flex flex-col flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#F5C800]">
                  <span>{featuredCoverage.categoria}</span>
                  <span aria-hidden="true" className="text-[#A89028]">·</span>
                  <span className="text-[#D1D1D1] tabular-nums font-medium">
                    {formatNoteDate(featuredCoverage.fecha)}
                  </span>
                </div>

                <h1 className="mt-2.5 font-display text-3xl sm:text-4xl lg:text-5xl text-white leading-[1.05] text-balance">
                  <button
                    type="button"
                    onClick={() => onOpenFeaturedCoverage?.(featuredCoverage)}
                    className="text-left hover:text-[#F5C800] transition-colors"
                  >
                    {featuredCoverage.titulo}
                  </button>
                </h1>

                {featuredCoverage.credito && (
                  <p className="mt-2 text-xs font-semibold text-[#A89028]">
                    {featuredCoverage.credito}
                  </p>
                )}

                <p className="mt-3.5 text-sm sm:text-base text-[#D1D1D1] leading-relaxed line-clamp-3">
                  {featuredCoverage.extracto}
                </p>

                {uploadMsg && (
                  <p
                    role="status"
                    className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-[#F5C800]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{uploadMsg}</span>
                  </p>
                )}
                {uploadError && (
                  <p role="alert" className="mt-3 text-xs font-semibold text-[#EA4335]">
                    {uploadError}
                  </p>
                )}

                <div className="mt-6 pt-4 border-t border-[#A89028]/25 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenFeaturedCoverage?.(featuredCoverage)}
                      className="min-h-10 inline-flex items-center gap-2 px-4 py-2 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700] transition-colors"
                    >
                      <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Leer nota completa</span>
                    </button>

                    {featuredCoverage.youtubeIds && featuredCoverage.youtubeIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onOpenFeaturedCoverage?.(featuredCoverage)}
                        className="min-h-10 inline-flex items-center gap-1.5 px-3 py-2 border border-[#EA4335]/70 text-[#EA4335] hover:bg-[#EA4335] hover:text-white text-xs font-bold uppercase tracking-wider transition-colors"
                      >
                        <Play className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                        <span>Ver video</span>
                      </button>
                    )}

                    {featuredCoverage.spotifyUrl && (
                      <a
                        href={featuredCoverage.spotifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-10 inline-flex items-center gap-1.5 px-3 py-2 border border-[#1DB954]/70 text-[#1DB954] hover:bg-[#1DB954] hover:text-black text-xs font-bold uppercase tracking-wider transition-colors"
                      >
                        <Music className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>Spotify</span>
                      </a>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyHeroLink}
                    className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#D1D1D1] hover:text-[#F5C800] transition-colors"
                  >
                    {copiedHeroLink ? (
                      <Check className="w-3.5 h-3.5 text-[#F5C800] shrink-0" aria-hidden="true" />
                    ) : (
                      <Link2 className="w-3.5 h-3.5 text-[#A89028] shrink-0" aria-hidden="true" />
                    )}
                    <span>{copiedHeroLink ? '¡Copiado!' : 'Compartir'}</span>
                  </button>
                </div>
              </div>
            </article>
          ) : (
            <div className="p-8 bg-[#121212] border border-[#A89028]/45">
              <h1 id="hero-title" className="font-display text-4xl text-white">
                Cultura Infernal · Revista Digital
              </h1>
            </div>
          )}

          {/* Columna Derecha: Ranking "Lo Más Leído" estilo Rolling Stone */}
          <aside aria-label="Lo más leído en Cultura Infernal" className="bg-[#121212] border border-[#A89028]/40 p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="pb-3 mb-4 border-b-2 border-[#EA4335] flex items-center justify-between gap-3">
                <h2 className="font-display text-2xl tracking-wider text-white uppercase">
                  Lo Más Leído
                </h2>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#F5C800]">
                  Ranking
                </span>
              </div>

              <div className="divide-y divide-[#A89028]/25">
                {sideStories.map((story, index) => (
                  <article
                    key={story.id}
                    onClick={() => onOpenFeaturedCoverage?.(story)}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-4 cursor-pointer group"
                  >
                    <span className="font-display text-3xl font-bold text-[#F5C800] leading-none shrink-0 w-8 tabular-nums">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="space-y-1 min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#A89028] group-hover:text-[#F5C800] transition-colors truncate">
                        {story.categoria}
                      </p>
                      <h3 className="font-display text-base text-white group-hover:text-[#F5C800] transition-colors leading-snug line-clamp-2">
                        {story.titulo}
                      </h3>
                      <p className="text-[11px] text-[#D1D1D1]/60 tabular-nums">
                        {formatNoteDate(story.fecha)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Espacio editorial de pie de columna */}
            <div className="mt-6 pt-4 border-t border-[#A89028]/30 bg-[#0A0A0A] p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#F5C800]">
                Cultura Infernal · Edición Under
              </p>
              <p className="mt-1 text-xs text-[#D1D1D1]/80 leading-relaxed">
                Periodismo cultural, crónicas de escenario y agenda autogestiva. Sin filtros ni intermediarios.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};

interface AgendaFilterControlsProps {
  disciplina: FiltroDisciplina;
  cuando: FiltroCuando;
  genero: FiltroGenero;
  searchQuery: string;
  onDisciplinaChange: (val: FiltroDisciplina) => void;
  onCuandoChange: (val: FiltroCuando) => void;
  onGeneroChange: (val: FiltroGenero) => void;
  onSearchChange: (val: string) => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
}

const DISCIPLINA_OPTIONS: FiltroDisciplina[] = ['Todo', 'Música', 'Teatro', 'Cine'];
const CUANDO_OPTIONS: FiltroCuando[] = [
  'Todas las fechas',
  'Hoy',
  'Este finde',
  'Esta semana',
  'Este mes',
];
const GENERO_OPTIONS: FiltroGenero[] = [
  'Todos',
  'Indie',
  'Rock',
  'Pop',
  'Trap',
  'Emergentes',
  'Internacionales',
];

export const AgendaFilterControls: React.FC<AgendaFilterControlsProps> = ({
  disciplina,
  cuando,
  genero,
  searchQuery,
  onDisciplinaChange,
  onCuandoChange,
  onGeneroChange,
  onSearchChange,
  onResetFilters,
  hasActiveFilters,
}) => {
  return (
    <div className="mb-6 space-y-4">
      {/* Buscador por palabra clave */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#A89028] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="agenda-search" className="sr-only">
            Buscar por artista, obra, sala, barrio o género
          </label>
          <input
            id="agenda-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar en la agenda por artista, obra, sala, barrio o género..."
            className="w-full min-h-11 pl-10 pr-10 py-2.5 bg-[#121212] border border-[#A89028]/55 text-sm text-white placeholder:text-[#D1D1D1]/55 focus:outline-none focus:border-[#F5C800] focus-visible:ring-1 focus-visible:ring-[#F5C800] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#D1D1D1] hover:text-[#F5C800] focus-visible:outline-2 focus-visible:outline-[#F5C800]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="min-h-11 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#F5C800] border border-[#A89028]/60 hover:bg-[#F5C800] hover:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto focus-visible:outline-2 focus-visible:outline-[#F5C800]"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      {/* 3 barras de filtros combinables */}
      <div className="space-y-3" aria-label="Filtros de agenda de flyers y fechas">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A89028] w-32 shrink-0">
            Disciplina
          </span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por disciplina">
            {DISCIPLINA_OPTIONS.map((item) => {
              const active = disciplina === item;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onDisciplinaChange(item)}
                  className={`min-h-10 px-3.5 py-1.5 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C800] ${
                    active
                      ? 'bg-[#F5C800] text-[#0A0A0A] border-[#F5C800]'
                      : 'bg-[#121212] text-[#D1D1D1] border-[#A89028]/40 hover:border-[#F5C800] hover:text-white'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A89028] w-32 shrink-0">
            Cuándo
          </span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por fecha">
            {CUANDO_OPTIONS.map((item) => {
              const active = cuando === item;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onCuandoChange(item)}
                  className={`min-h-10 px-3.5 py-1.5 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C800] ${
                    active
                      ? 'bg-[#F5C800] text-[#0A0A0A] border-[#F5C800]'
                      : 'bg-[#121212] text-[#D1D1D1] border-[#A89028]/40 hover:border-[#F5C800] hover:text-white'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A89028] w-32 shrink-0">
            Escena / Género
          </span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por escena o género">
            {GENERO_OPTIONS.map((item) => {
              const active = genero === item;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onGeneroChange(item)}
                  className={`min-h-10 px-3.5 py-1.5 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C800] ${
                    active
                      ? 'bg-[#F5C800] text-[#0A0A0A] border-[#F5C800]'
                      : 'bg-[#121212] text-[#D1D1D1] border-[#A89028]/40 hover:border-[#F5C800] hover:text-white'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
