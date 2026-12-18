import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, CreditCard, ExternalLink, Mail, X } from 'lucide-react';
import { CulturalEvent } from '../data/agenda';
import { SITE_CONFIG } from '../config/site';
import { BrandStarIcon } from './BrandIcons';

interface MercadoPagoModalProps {
  isOpen: boolean;
  event: CulturalEvent | null;
  checkoutUrl: string | null;
  alias: string;
  amount: number;
  mailtoHref: string;
  onClose: () => void;
}

export const MercadoPagoModal: React.FC<MercadoPagoModalProps> = ({
  isOpen,
  event,
  checkoutUrl,
  alias,
  amount,
  mailtoHref,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setCopied(false);
    closeRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !event) return null;

  const handleCopyAlias = async () => {
    try {
      await navigator.clipboard.writeText(alias);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const formattedAmount = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount);

  const mercadoPagoTargetUrl = checkoutUrl || 'https://www.mercadopago.com.ar/';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mp-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#111111] border border-[#F5C800] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#A89028]/40">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F5C800]">
              <BrandStarIcon className="w-3.5 h-3.5" />
              <span>Fecha Destacada · Mercado Pago</span>
            </p>
            <h3
              id="mp-modal-title"
              className="mt-1 font-display text-3xl text-white leading-tight"
            >
              Completá tu aporte con Mercado Pago
            </h3>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de pago"
            className="w-10 h-10 flex items-center justify-center border border-[#A89028]/45 text-[#D1D1D1] hover:bg-[#F5C800] hover:text-[#0A0A0A] shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="p-3.5 bg-[#171610] border border-[#A89028]/50">
            <p className="text-xs text-[#D1D1D1]">
              Tu fecha <strong className="text-white">«{event.titulo}»</strong> ya quedó
              autopublicada arriba con estrella amarilla.
            </p>
          </div>

          {!checkoutUrl && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#D1D1D1]">
                <span>Aporte mínimo sugerido:</span>
                <strong className="text-white tabular-nums text-sm">{formattedAmount}</strong>
              </div>

              <div className="p-3.5 bg-[#0A0A0A] border border-[#A89028]/60 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#A89028]">
                    Alias de Mercado Pago
                  </span>
                  <span className="block font-mono text-sm sm:text-base font-bold text-[#F5C800] truncate">
                    {alias}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyAlias}
                  className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1B1A15] border border-[#F5C800]/70 text-xs font-bold text-[#F5C800] hover:bg-[#F5C800] hover:text-[#0A0A0A] transition-colors shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>¡Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copiar alias</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <a
              href={mercadoPagoTargetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-12 inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700] transition-colors"
            >
              <CreditCard className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {checkoutUrl ? 'Ir al pago en Mercado Pago' : 'Abrir Mercado Pago para transferir'}
              </span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>

            <a
              href={mailtoHref}
              className="w-full min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#A89028]/65 text-xs font-semibold uppercase tracking-wider text-white hover:border-[#F5C800] hover:text-[#F5C800] transition-colors"
            >
              <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Enviar comprobante y gacetilla a {SITE_CONFIG.brandName}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
