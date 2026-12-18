import React, { useState } from 'react';
import { Users, Plus, Music, MapPin, Instagram, Globe, Sparkles, CheckCircle2, MessageCircle } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';

export interface BandMemberPost {
  id: string;
  nombre: string;
  genero: 'Rock' | 'Pop' | 'Metal' | 'Indie' | 'Trap' | 'Emergentes';
  ubicacion: string;
  tipoBusqueda: 'Busca fecha compartida' | 'Busca músicos' | 'Busca colaboración' | 'Presentación de proyecto';
  descripcion: string;
  instagramUrl?: string;
  contacto: string;
  createdAt: string;
}

const INITIAL_BANDS: BandMemberPost[] = [
  {
    id: 'band-1',
    nombre: 'Fiebre Amarilla (Rock & Metal)',
    genero: 'Metal',
    ubicacion: 'Palermo, CABA',
    tipoBusqueda: 'Busca fecha compartida',
    descripcion: 'Banda de rock pesado y metal alternativo con disco nuevo. Buscamos bandas afines para armar fecha triple en zona Palermo / Almagro el mes que viene.',
    instagramUrl: 'https://instagram.com/culturainfernal',
    contacto: 'fiebre@rockunder.com',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'band-2',
    nombre: 'Sintaxis Pop',
    genero: 'Pop',
    ubicacion: 'San Telmo, CABA',
    tipoBusqueda: 'Busca colaboración',
    descripcion: 'Proyecto de synth-pop e indie bailable. Buscamos tecladista o sintetizador para incorporar en fechas en vivo y coproducir un remix.',
    instagramUrl: 'https://instagram.com/culturainfernal',
    contacto: 'hola@sintaxispop.com',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'band-3',
    nombre: 'Vórtice Rock',
    genero: 'Rock',
    ubicacion: 'Zona Oeste, Bs.As.',
    tipoBusqueda: 'Busca fecha compartida',
    descripcion: 'Rock independiente de guitarras filosas. Tenemos fechas cerradas y queremos sumar bandas emergentes que quieran rotar escenario.',
    instagramUrl: 'https://instagram.com/culturainfernal',
    contacto: 'vorticerock@gmail.com',
    createdAt: new Date().toISOString(),
  },
];

const BAND_STORAGE_KEY = 'cultura_infernal_band_network_v1';
const GENERO_FILTERS = ['Todos', 'Rock', 'Pop', 'Metal', 'Indie', 'Trap', 'Emergentes'] as const;

export const BandNetworkSection: React.FC = () => {
  const [posts, setPosts] = useState<BandMemberPost[]>(() => {
    try {
      const saved = window.localStorage.getItem(BAND_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Usar iniciales por defecto
    }
    return INITIAL_BANDS;
  });

  const [selectedGenero, setSelectedGenero] = useState<string>('Todos');
  const [showModal, setShowModal] = useState(false);

  // Form state
  const [nombre, setNombre] = useState('');
  const [genero, setGenero] = useState<'Rock' | 'Pop' | 'Metal' | 'Indie' | 'Trap' | 'Emergentes'>('Rock');
  const [ubicacion, setUbicacion] = useState('');
  const [tipoBusqueda, setTipoBusqueda] = useState<BandMemberPost['tipoBusqueda']>('Busca fecha compartida');
  const [descripcion, setDescripcion] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [contacto, setContacto] = useState('');
  const [successNotice, setSuccessNotice] = useState(false);

  const handlePublishBand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !ubicacion.trim() || !descripcion.trim() || !contacto.trim()) {
      alert('Completá los campos obligatorios para publicar tu proyecto.');
      return;
    }

    const newPost: BandMemberPost = {
      id: `band-${Date.now()}`,
      nombre: nombre.trim(),
      genero,
      ubicacion: ubicacion.trim(),
      tipoBusqueda,
      descripcion: descripcion.trim(),
      instagramUrl: instagramUrl.trim() || undefined,
      contacto: contacto.trim(),
      createdAt: new Date().toISOString(),
    };

    const next = [newPost, ...posts];
    setPosts(next);
    try {
      window.localStorage.setItem(BAND_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignorar si excede cuota
    }

    setNombre('');
    setUbicacion('');
    setDescripcion('');
    setInstagramUrl('');
    setContacto('');
    setShowModal(false);
    setSuccessNotice(true);
    window.setTimeout(() => setSuccessNotice(false), 4000);
  };

  const filteredPosts = posts.filter(
    (p) => selectedGenero === 'Todos' || p.genero === selectedGenero
  );

  return (
    <section
      id="red-bandas"
      aria-labelledby="band-network-heading"
      className="py-12 sm:py-16 border-t border-[#A89028]/35 bg-[#090909]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5C800]">
              <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Espacio Libre y Gratuito · Comunidad Under</span>
            </p>
            <h2
              id="band-network-heading"
              className="mt-2 font-display text-3xl sm:text-4xl text-white leading-tight"
            >
              Conexión de Bandas y Músicos
            </h2>
            <p className="mt-2 text-sm text-[#D1D1D1] max-w-2xl leading-relaxed">
              Un punto de encuentro gratuito para proyectos de <strong className="text-white">Rock, Pop, Metal, Indie y Trap</strong>. Armá fechas compartidas, buscá músicos o conectá con colegas de la escena.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="min-h-11 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700] transition-colors shrink-0 shadow-sm"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Sumar mi banda o aviso (Gratis)</span>
          </button>
        </div>

        {successNotice && (
          <div
            role="status"
            className="mb-6 p-4 bg-[#171610] border border-[#F5C800] flex items-center gap-3 text-xs sm:text-sm text-[#D1D1D1]"
          >
            <CheckCircle2 className="w-5 h-5 text-[#F5C800] shrink-0" aria-hidden="true" />
            <p>
              <strong className="text-white">¡Aviso publicado con éxito en la comunidad!</strong> Ya podés verlo listado abajo.
            </p>
          </div>
        )}

        {/* Filtros de género */}
        <div className="flex flex-wrap gap-1.5 mb-8" role="group" aria-label="Filtrar comunidad por género">
          {GENERO_FILTERS.map((cat) => {
            const active = selectedGenero === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedGenero(cat)}
                className={`min-h-9 px-3.5 py-1.5 text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 border ${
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

        {/* Lista de proyectos */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPosts.map((item) => (
            <div
              key={item.id}
              className="bg-[#121212] border border-[#A89028]/40 hover:border-[#F5C800] p-5 flex flex-col justify-between transition-colors shadow-sm"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 bg-[#1B1912] text-[#F5C800] border border-[#A89028]/40 text-[10px] font-bold uppercase tracking-wider">
                    {item.genero}
                  </span>
                  <span className="text-[11px] text-[#A89028] font-medium truncate">
                    {item.tipoBusqueda}
                  </span>
                </div>

                <h3 className="font-display text-2xl text-white leading-tight">
                  {item.nombre}
                </h3>

                <p className="flex items-center gap-1.5 text-xs text-[#D1D1D1]/80">
                  <MapPin className="w-3.5 h-3.5 text-[#F5C800] shrink-0" aria-hidden="true" />
                  <span>{item.ubicacion}</span>
                </p>

                <p className="text-xs sm:text-sm text-[#D1D1D1] leading-relaxed line-clamp-4">
                  {item.descripcion}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-[#A89028]/25 flex items-center justify-between gap-2">
                {item.instagramUrl ? (
                  <a
                    href={item.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5C800] hover:underline truncate"
                  >
                    <Instagram className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">Instagram</span>
                  </a>
                ) : (
                  <span className="text-xs text-[#D1D1D1]/60">Contacto directo</span>
                )}

                <a
                  href={`mailto:${item.contacto}?subject=${encodeURIComponent(`Contacto desde Cultura Infernal - ${item.nombre}`)}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0A0A0A] border border-[#A89028]/60 text-xs font-bold uppercase tracking-wider text-white hover:border-[#F5C800] hover:text-[#F5C800] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0 text-[#F5C800]" aria-hidden="true" />
                  <span>Contactar</span>
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Modal para sumar banda / aviso */}
        {showModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-band-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          >
            <div
              className="w-full max-w-lg bg-[#121212] border border-[#F5C800] p-6 sm:p-8 space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5C800]">
                    Espacio 100% Gratuito
                  </p>
                  <h3 id="modal-band-title" className="font-display text-3xl text-white mt-1">
                    Sumá tu proyecto a la red
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="text-[#D1D1D1] hover:text-[#F5C800] text-sm font-bold uppercase"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handlePublishBand} className="space-y-4">
                <div>
                  <label htmlFor="band-nombre" className="block text-xs font-semibold text-[#D1D1D1] mb-1">
                    Nombre de la banda, solista o proyecto *
                  </label>
                  <input
                    id="band-nombre"
                    type="text"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej: Los Frenéticos"
                    required
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white focus:outline-none focus:border-[#F5C800]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="band-genero" className="block text-xs font-semibold text-[#D1D1D1] mb-1">
                      Género musical *
                    </label>
                    <select
                      id="band-genero"
                      value={genero}
                      onChange={(e) => setGenero(e.target.value as any)}
                      className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white focus:outline-none focus:border-[#F5C800]"
                    >
                      <option value="Rock">Rock</option>
                      <option value="Pop">Pop</option>
                      <option value="Metal">Metal</option>
                      <option value="Indie">Indie</option>
                      <option value="Trap">Trap</option>
                      <option value="Emergentes">Emergentes</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="band-tipo" className="block text-xs font-semibold text-[#D1D1D1] mb-1">
                      ¿Qué estás buscando? *
                    </label>
                    <select
                      id="band-tipo"
                      value={tipoBusqueda}
                      onChange={(e) => setTipoBusqueda(e.target.value as any)}
                      className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white focus:outline-none focus:border-[#F5C800]"
                    >
                      <option value="Busca fecha compartida">Busca fecha compartida</option>
                      <option value="Busca músicos">Busca músicos</option>
                      <option value="Busca colaboración">Busca colaboración</option>
                      <option value="Presentación de proyecto">Presentación de proyecto</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="band-ubicacion" className="block text-xs font-semibold text-[#D1D1D1] mb-1">
                    Zona / Barrio y Ciudad *
                  </label>
                  <input
                    id="band-ubicacion"
                    type="text"
                    value={ubicacion}
                    onChange={(e) => setUbicacion(e.target.value)}
                    placeholder="Ej: Almagro, CABA"
                    required
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white focus:outline-none focus:border-[#F5C800]"
                  />
                </div>

                <div>
                  <label htmlFor="band-desc" className="block text-xs font-semibold text-[#D1D1D1] mb-1">
                    Descripción o detalle del aviso *
                  </label>
                  <textarea
                    id="band-desc"
                    rows={3}
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    placeholder="Contá qué hacen, qué buscan o qué fechas tienen..."
                    required
                    className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white focus:outline-none focus:border-[#F5C800]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="band-ig" className="block text-xs font-semibold text-[#D1D1D1] mb-1">
                      Instagram (opcional)
                    </label>
                    <input
                      id="band-ig"
                      type="url"
                      value={instagramUrl}
                      onChange={(e) => setInstagramUrl(e.target.value)}
                      placeholder="https://instagram.com/tu_banda"
                      className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white focus:outline-none focus:border-[#F5C800]"
                    />
                  </div>
                  <div>
                    <label htmlFor="band-contacto" className="block text-xs font-semibold text-[#D1D1D1] mb-1">
                      Email de contacto *
                    </label>
                    <input
                      id="band-contacto"
                      type="email"
                      value={contacto}
                      onChange={(e) => setContacto(e.target.value)}
                      placeholder="contacto@banda.com"
                      required
                      className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white focus:outline-none focus:border-[#F5C800]"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="min-h-10 px-4 py-2 border border-[#A89028]/50 text-xs font-semibold uppercase tracking-wider text-[#D1D1D1] hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="min-h-10 px-5 py-2 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700]"
                  >
                    Publicar gratis
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
