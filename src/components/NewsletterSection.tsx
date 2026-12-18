import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Mail } from 'lucide-react';

const STORAGE_KEY = 'cultura_infernal_newsletter_email';

export const NewsletterSection: React.FC = () => {
  const [email, setEmail] = useState('');
  const [savedEmail, setSavedEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    try {
      const existing = window.localStorage.getItem(STORAGE_KEY);
      if (existing) setSavedEmail(existing);
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();

    if (!cleaned) {
      setError('Ingresá tu dirección de correo electrónico.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(cleaned)) {
      setError('Ingresá un correo válido (por ejemplo: nombre@dominio.com).');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleaned }),
      });
    } catch {
      // Guardar localmente aunque el entorno sea offline
    }

    setSavedEmail(cleaned);
    setEmail('');
    setSubmitting(false);

    try {
      window.localStorage.setItem(STORAGE_KEY, cleaned);
    } catch {
      // Ignorar errores de almacenamiento local
    }
  };

  return (
    <section
      id="boletin"
      aria-labelledby="boletin-heading"
      className="py-12 sm:py-16 border-t border-[#A89028]/35"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="bg-[#121212] border border-[#A89028]/60 p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-8 items-center">
            <div>
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5C800]">
                <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Boletín Semanal de Cultura Infernal</span>
              </p>
              <h2
                id="boletin-heading"
                className="mt-2 font-display text-3xl sm:text-5xl text-white leading-[1.03] text-balance"
              >
                Toda la curaduría semanal de música, teatro y cine en un solo mail
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#D1D1D1] leading-relaxed max-w-xl">
                Cada jueves enviamos una selección editada a mano con recitales imperdibles,
                estrenos teatrales independientes y funciones especiales de cine. Sin relleno ni
                spam.
              </p>
            </div>

            <div>
              {savedEmail ? (
                <div
                  role="status"
                  className="bg-[#171610] border border-[#F5C800] p-5 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="w-5 h-5 text-[#F5C800] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-bold text-white">¡Suscripción confirmada!</p>
                      <p className="mt-1 text-xs sm:text-sm text-[#D1D1D1] leading-relaxed">
                        Registramos{' '}
                        <span className="text-white font-semibold">{savedEmail}</span> para recibir
                        el próximo resumen semanal de Cultura Infernal.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSavedEmail(null)}
                    className="text-xs font-semibold text-[#F5C800] hover:underline focus-visible:outline-2 focus-visible:outline-[#F5C800]"
                  >
                    Cambiar dirección de correo
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-3">
                  <label
                    htmlFor="newsletter-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#D1D1D1]"
                  >
                    Tu correo electrónico
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      id="newsletter-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="tu@correo.com"
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? 'newsletter-error' : undefined}
                      className="flex-1 min-h-12 px-4 py-2.5 bg-[#0A0A0A] border border-[#A89028]/60 text-sm text-white placeholder:text-[#D1D1D1]/50 focus:outline-none focus:border-[#F5C800] focus-visible:ring-1 focus-visible:ring-[#F5C800]"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="min-h-12 px-6 py-2.5 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C800]"
                    >
                      {submitting ? 'Guardando...' : 'Suscribirme'}
                    </button>
                  </div>

                  {error && (
                    <p
                      id="newsletter-error"
                      role="alert"
                      className="flex items-center gap-2 text-xs text-[#F5C800] font-medium pt-1"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{error}</span>
                    </p>
                  )}

                  <p className="text-[11px] text-[#D1D1D1]/80">
                    Podés darte de baja en cualquier momento con un clic.
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
