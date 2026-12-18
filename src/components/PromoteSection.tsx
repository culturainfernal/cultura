import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  FileText,
  ImagePlus,
  Lock,
  Mail,
  Send,
  Sparkles,
} from 'lucide-react';
import { CulturalEvent, Disciplina } from '../data/agenda';
import { SITE_CONFIG } from '../config/site';
import { BrandStarIcon } from './BrandIcons';
import { MercadoPagoModal } from './MercadoPagoModal';

interface PromoteSectionProps {
  onPublishEvent: (newEvent: CulturalEvent) => void;
  defaultFeatured?: boolean;
}

const DEFAULT_IMAGES_BY_DISCIPLINA: Record<Disciplina, string> = {
  Música: '/src/assets/images/event_indie_rock_live_1797608564710.jpg',
  Teatro: '/src/assets/images/event_teatro_espejos_1797608564264.jpg',
  Cine: '/src/assets/images/event_cine_asiatico_1797608564776.jpg',
};

interface PublishedReceipt {
  event: CulturalEvent;
  checkoutUrl: string | null;
  alias: string;
  amount: number;
  contactEmail: string;
}

export const PromoteSection: React.FC<PromoteSectionProps> = ({ onPublishEvent }) => {
  const [titulo, setTitulo] = useState('');
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('21:00');
  const [lugar, setLugar] = useState('');
  const [disciplina, setDisciplina] = useState<Disciplina>('Música');
  const [generoEscala, setGeneroEscala] = useState('Indie');
  const [resumen, setResumen] = useState('');
  const [linkInfo, setLinkInfo] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [imagenUrl, setImagenUrl] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [rawPressText, setRawPressText] = useState('');
  const [showParser, setShowParser] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PublishedReceipt | null>(null);
  const [mpModalOpen, setMpModalOpen] = useState(false);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('El archivo seleccionado debe ser una imagen (JPG, PNG o WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagenUrl(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleParsePressRelease = () => {
    const text = rawPressText.trim();
    if (!text) return;

    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length > 0 && !titulo) {
      setTitulo(lines[0].slice(0, 90));
    }

    const urlMatch = text.match(/https?:\/\/[^\s)]+/i);
    if (urlMatch && !linkInfo) {
      if (
        urlMatch[0].includes('youtube') ||
        urlMatch[0].includes('youtu.be') ||
        urlMatch[0].includes('vimeo')
      ) {
        setVideoUrl(urlMatch[0]);
      } else {
        setLinkInfo(urlMatch[0]);
      }
    }

    const emailMatch = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    if (emailMatch && !contactEmail) {
      setContactEmail(emailMatch[0]);
    }

    const lower = text.toLowerCase();
    if (lower.includes('teatro') || lower.includes('obra') || lower.includes('dramaturgia')) {
      setDisciplina('Teatro');
    } else if (
      lower.includes('cine') ||
      lower.includes('película') ||
      lower.includes('proyección')
    ) {
      setDisciplina('Cine');
    } else {
      setDisciplina('Música');
    }

    if (lines.length > 1 && !resumen) {
      setResumen(lines.slice(1).join(' ').slice(0, 220));
    } else if (!resumen) {
      setResumen(text.slice(0, 220));
    }

    setShowParser(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!titulo.trim() || !fecha || !lugar.trim() || !resumen.trim()) {
      setError('Completá título, fecha, lugar/ciudad y resumen de la gacetilla.');
      return;
    }

    if (!contactEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contactEmail.trim())) {
      setError('Ingresá un correo de contacto válido para validar tu envío.');
      return;
    }

    const cleanTime = hora || '21:00';
    const isoDate = `${fecha}T${cleanTime}:00-03:00`;

    const payload = {
      titulo: titulo.trim(),
      fecha: isoDate,
      lugar: lugar.trim(),
      disciplina,
      genero_escala: generoEscala.trim() || 'Emergentes',
      resumen: resumen.trim(),
      imagen_url: imagenUrl.trim() || DEFAULT_IMAGES_BY_DISCIPLINA[disciplina],
      video_url: videoUrl.trim(),
      link_info: linkInfo.trim(),
      destacado: true,
      contactEmail: contactEmail.trim(),
    };

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        event?: CulturalEvent;
        payment?: {
          checkoutUrl?: string | null;
          alias?: string;
          amount?: number;
        } | null;
      };

      if (!res.ok || !data.event) {
        throw new Error(
          data.error || 'No se pudo registrar la fecha destacada. Intentá nuevamente.'
        );
      }

      const createdEvent = data.event;
      const checkoutUrl = data.payment?.checkoutUrl ?? null;
      const alias = data.payment?.alias || 'culturainfernaltv';
      const amount = data.payment?.amount || 12000;

      onPublishEvent(createdEvent);
      const nextReceipt: PublishedReceipt = {
        event: createdEvent,
        checkoutUrl,
        alias,
        amount,
        contactEmail: contactEmail.trim(),
      };
      setReceipt(nextReceipt);
      setMpModalOpen(true);

      setTitulo('');
      setFecha('');
      setLugar('');
      setResumen('');
      setLinkInfo('');
      setVideoUrl('');
      setImagenUrl('');
      setRawPressText('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos registrar tu fecha destacada en este momento.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const buildMailtoBackup = (item: PublishedReceipt) => {
    const subject = encodeURIComponent(`[DESTACADO - MERCADO PAGO] ${item.event.titulo}`);
    const body = encodeURIComponent(
      `Hola Cultura Infernal,\n\n` +
        `Cargué esta fecha destacada en la agenda:\n` +
        `- Título: ${item.event.titulo}\n` +
        `- Fecha: ${item.event.fecha}\n` +
        `- Lugar: ${item.event.lugar}\n` +
        `- Disciplina / Género: ${item.event.disciplina} (${item.event.genero_escala})\n` +
        `- Modalidad: Fecha Destacada (Mercado Pago)\n` +
        `- Contacto: ${item.contactEmail}\n\n` +
        `Resumen:\n${item.event.resumen}`
    );
    return `mailto:${SITE_CONFIG.contactEmail}?subject=${subject}&body=${body}`;
  };

  return (
    <section
      id="destaca-tu-fecha"
      aria-labelledby="destaca-heading"
      className="py-12 sm:py-16 border-t border-[#A89028]/35"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.05fr] gap-8 lg:gap-12 items-start">
          {/* Columna explicativa */}
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5C800]">
              <BrandStarIcon className="w-3.5 h-3.5" />
              <span>Espacio destacado para bandas, teatros y prensas</span>
            </p>
            <h2
              id="destaca-heading"
              className="mt-2 font-display text-4xl sm:text-5xl text-white leading-[1.02] text-balance"
            >
              Destacá tu fecha en Cultura Infernal
            </h2>
            <p className="mt-3.5 text-sm sm:text-base text-[#D1D1D1] leading-relaxed">
              Las notas y gacetillas generales pasan siempre por la{' '}
              <strong className="text-white">curaduría interna de Cultura Infernal</strong>. Si
              querés asegurar visibilidad inmediata para tu show, estreno o ciclo, podés{' '}
              <strong className="text-[#F5C800]">destacar tu fecha con Mercado Pago</strong> e
              incluirla en:
            </p>

            <ul className="mt-5 space-y-3 text-sm text-[#D1D1D1]">
              <li className="flex items-start gap-3">
                <BrandStarIcon className="w-4 h-4 text-[#F5C800] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Ubicación fija arriba en la agenda</strong> con
                  borde dorado, estrella amarilla y etiqueta «Destacado».
                </span>
              </li>
              <li className="flex items-start gap-3">
                <BrandStarIcon className="w-4 h-4 text-[#F5C800] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Mención destacada en el boletín semanal</strong>{' '}
                  enviado a lectores culturales.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <BrandStarIcon className="w-4 h-4 text-[#F5C800] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Inclusión en el resumen semanal</strong> en{' '}
                  {SITE_CONFIG.instagramHandle} (Instagram).
                </span>
              </li>
            </ul>

            <div className="mt-6 p-4 bg-[#121212] border border-[#A89028]/50 flex items-start gap-3">
              <Lock className="w-4 h-4 text-[#F5C800] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs text-[#D1D1D1] leading-relaxed">
                <p className="font-bold uppercase tracking-wider text-[#F5C800]">
                  Pago directo con Mercado Pago
                </p>
                <p className="mt-1">
                  {SITE_CONFIG.featuredContributionLabel}. Al enviar tu ficha destacada, se abre el
                  botón directo a Mercado Pago sin exponer datos personales en la portada.
                </p>
              </div>
            </div>

            <div className="mt-4 p-3.5 bg-[#121212] border border-[#A89028]/35 text-xs text-[#D1D1D1] leading-relaxed">
              <span className="font-semibold text-white">¿Prensa o gacetilla sin cargo?</span>{' '}
              Enviala por mail a{' '}
              <a
                href={`mailto:${SITE_CONFIG.contactEmail}?subject=${encodeURIComponent('[GACETILLA] Envío para curaduría Cultura Infernal')}`}
                className="text-[#F5C800] font-semibold hover:underline"
              >
                {SITE_CONFIG.contactEmail}
              </a>{' '}
              para evaluación de nuestra redacción (música indie, rock, pop, trap y escena
              emergente; teatro independiente; cine curado — no reggaetón ni metal).
            </div>
          </div>

          {/* Formulario exclusivo de Fecha Destacada con Mercado Pago */}
          <div className="bg-[#121212] border border-[#A89028]/60 p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#A89028]/30">
              <div>
                <h3 className="font-display text-3xl text-white leading-none">
                  Cargá tu fecha destacada
                </h3>
                <p className="mt-1 text-xs text-[#D1D1D1]">
                  Espacio promocional pago con estrella amarilla en la agenda.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowParser((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#A89028]/60 text-[#F5C800] hover:bg-[#F5C800] hover:text-[#0A0A0A] transition-colors whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showParser ? 'Cerrar importador' : 'Pegar gacetilla recibida'}</span>
              </button>
            </div>

            {showParser && (
              <div className="mt-4 p-4 bg-[#0A0A0A] border border-[#A89028]/50 space-y-2.5">
                <label
                  htmlFor="raw-press-release"
                  className="block text-xs font-semibold text-[#F5C800]"
                >
                  Pegá el texto de la gacetilla para autocompletar los campos y publicarla al instante
                </label>
                <textarea
                  id="raw-press-release"
                  rows={4}
                  value={rawPressText}
                  onChange={(e) => setRawPressText(e.target.value)}
                  placeholder="Pegá acá el título, reseña, link y correo de la gacetilla..."
                  className="w-full p-3 bg-[#121212] border border-[#A89028]/45 text-xs text-white placeholder:text-[#D1D1D1]/45 focus:outline-none focus:border-[#F5C800]"
                />
                <button
                  type="button"
                  onClick={handleParsePressRelease}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700]"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Autocompletar ficha</span>
                </button>
              </div>
            )}

            {receipt && (
              <div
                role="status"
                className="mt-4 p-4 bg-[#171610] border border-[#F5C800] space-y-3"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="w-5 h-5 text-[#F5C800] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="text-xs sm:text-sm text-[#D1D1D1] space-y-1.5">
                    <p className="font-bold text-white">
                      ¡Fecha destacada registrada: «{receipt.event.titulo}»!
                    </p>
                    <p>
                      Tu ficha ya quedó ubicada arriba con estrella amarilla. Hacé clic abajo para
                      completar el aporte en <strong className="text-white">Mercado Pago</strong>.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setMpModalOpen(true)}
                    className="min-h-10 inline-flex items-center gap-2 px-4 py-2 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700]"
                  >
                    <CreditCard className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Pagar con Mercado Pago</span>
                  </button>

                  <a
                    href={buildMailtoBackup(receipt)}
                    className="min-h-10 inline-flex items-center gap-2 px-4 py-2 border border-[#A89028]/70 text-xs font-semibold uppercase tracking-wider text-white hover:border-[#F5C800] hover:text-[#F5C800]"
                  >
                    <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Enviar comprobante al mail</span>
                  </a>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              <div className="p-3 bg-[#171610] border border-[#F5C800]/75 flex items-center justify-between gap-3">
                <div>
                  <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F5C800]">
                    <BrandStarIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>Fecha Destacada · Mercado Pago</span>
                  </span>
                  <span className="mt-0.5 block text-[11px] text-[#D1D1D1]">
                    Fija arriba en Agenda + Boletín semanal + {SITE_CONFIG.instagramHandle}
                  </span>
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 bg-[#F5C800] text-[#0A0A0A] shrink-0">
                  Destacado
                </span>
              </div>

              <div>
                <label
                  htmlFor="evt-titulo"
                  className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                >
                  Título del evento, banda u obra *
                </label>
                <input
                  id="evt-titulo"
                  type="text"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ej: Noche de Sintetizadores en La Tangente"
                  className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white placeholder:text-[#D1D1D1]/45 focus:outline-none focus:border-[#F5C800]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="evt-fecha"
                    className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                  >
                    Fecha *
                  </label>
                  <input
                    id="evt-fecha"
                    type="date"
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white focus:outline-none focus:border-[#F5C800]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="evt-hora"
                    className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                  >
                    Hora
                  </label>
                  <input
                    id="evt-hora"
                    type="time"
                    value={hora}
                    onChange={(e) => setHora(e.target.value)}
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white focus:outline-none focus:border-[#F5C800]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="evt-disciplina"
                    className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                  >
                    Disciplina *
                  </label>
                  <select
                    id="evt-disciplina"
                    value={disciplina}
                    onChange={(e) => setDisciplina(e.target.value as Disciplina)}
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white focus:outline-none focus:border-[#F5C800]"
                  >
                    <option value="Música">Música</option>
                    <option value="Teatro">Teatro</option>
                    <option value="Cine">Cine</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="evt-lugar"
                    className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                  >
                    Sala, barrio y ciudad *
                  </label>
                  <input
                    id="evt-lugar"
                    type="text"
                    value={lugar}
                    onChange={(e) => setLugar(e.target.value)}
                    placeholder="Ej: La Tangente · Palermo, CABA"
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white placeholder:text-[#D1D1D1]/45 focus:outline-none focus:border-[#F5C800]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="evt-genero"
                    className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                  >
                    Escena / Género
                  </label>
                  <input
                    id="evt-genero"
                    type="text"
                    value={generoEscala}
                    onChange={(e) => setGeneroEscala(e.target.value)}
                    placeholder="Indie, Rock, Pop, Trap, Emergentes..."
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white placeholder:text-[#D1D1D1]/45 focus:outline-none focus:border-[#F5C800]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="evt-resumen"
                  className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                >
                  Gacetilla / Resumen editorial (2–3 líneas) *
                </label>
                <textarea
                  id="evt-resumen"
                  rows={2}
                  value={resumen}
                  onChange={(e) => setResumen(e.target.value)}
                  placeholder="Contanos qué propone la fecha, quiénes tocan o actúan y por qué no perdérsela..."
                  className="w-full px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white placeholder:text-[#D1D1D1]/45 focus:outline-none focus:border-[#F5C800]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="evt-link"
                    className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                  >
                    Link de entradas o info
                  </label>
                  <input
                    id="evt-link"
                    type="url"
                    value={linkInfo}
                    onChange={(e) => setLinkInfo(e.target.value)}
                    placeholder="https://passline.com/..."
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white placeholder:text-[#D1D1D1]/45 focus:outline-none focus:border-[#F5C800]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="evt-video"
                    className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                  >
                    Video promo (YouTube / Vimeo / IG)
                  </label>
                  <input
                    id="evt-video"
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://youtube.com/watch?v=..."
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white placeholder:text-[#D1D1D1]/45 focus:outline-none focus:border-[#F5C800]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label
                    htmlFor="evt-email"
                    className="block text-xs font-semibold text-[#D1D1D1] mb-1"
                  >
                    Correo de prensa / contacto *
                  </label>
                  <input
                    id="evt-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="prensa@banda.com"
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-sm text-white placeholder:text-[#D1D1D1]/45 focus:outline-none focus:border-[#F5C800]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="evt-photo-file"
                    className="w-full min-h-10 px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/60 hover:border-[#F5C800] text-xs font-semibold text-[#F5C800] flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <ImagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {imagenUrl ? 'Foto cargada (cambiar)' : 'Subir foto o flyer'}
                    </span>
                  </label>
                  <input
                    id="evt-photo-file"
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="flex items-center gap-2 text-xs text-[#F5C800] font-medium"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-12 inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700] disabled:opacity-60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C800]"
              >
                <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {submitting
                    ? 'Registrando fecha destacada...'
                    : 'Destacar fecha y pagar con Mercado Pago'}
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>

      {receipt && (
        <MercadoPagoModal
          isOpen={mpModalOpen}
          event={receipt.event}
          checkoutUrl={receipt.checkoutUrl}
          alias={receipt.alias}
          amount={receipt.amount}
          mailtoHref={buildMailtoBackup(receipt)}
          onClose={() => setMpModalOpen(false)}
        />
      )}
    </section>
  );
};
