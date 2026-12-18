import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Inbox,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { CulturalEvent } from '../data/agenda';
import {
  clearGmailAccessToken,
  getFirebaseIdToken,
  getGmailAccessToken,
  signInWithGoogleGmail,
  signOutGmail,
  subscribeGmailAuth,
} from '../lib/gmailAuth';

interface GmailAutomationSectionProps {
  onEventsPublished: (events: CulturalEvent[]) => void;
}

interface ReviewedEmailItem {
  messageId: string;
  subject: string;
  from: string;
  date: string;
  status: 'already_published' | 'auto_published' | 'approved_pending' | 'rejected';
  motivo: string;
  candidate: Omit<CulturalEvent, 'id'> & {
    gmailMessageId?: string;
    source?: 'manual' | 'gmail_ai';
  };
  publishedEvent?: CulturalEvent;
}

interface SyncResponse {
  emailAddress: string;
  scannedCount: number;
  publishedEvents: CulturalEvent[];
  items: ReviewedEmailItem[];
  error?: string;
}

export const GmailAutomationSection: React.FC<GmailAutomationSectionProps> = ({
  onEventsPublished,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [hasToken, setHasToken] = useState<boolean>(Boolean(getGmailAccessToken()));
  const [autoPublish, setAutoPublish] = useState(true);
  const [maxEmails, setMaxEmails] = useState(6);

  const [connecting, setConnecting] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncResult, setSyncResult] = useState<SyncResponse | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeGmailAuth((currentUser) => {
      setUser(currentUser);
      setHasToken(Boolean(getGmailAccessToken()));
      if (!currentUser) {
        setSyncResult(null);
      }
    });
    return unsubscribe;
  }, []);

  const handleConnectGoogle = async () => {
    setConnecting(true);
    setError(null);
    try {
      const { user: signedUser } = await signInWithGoogleGmail();
      setUser(signedUser);
      setHasToken(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo completar el inicio de sesión con Google.'
      );
    } finally {
      setConnecting(false);
    }
  };

  const handleSignOut = async () => {
    setError(null);
    await signOutGmail();
    setHasToken(false);
    setSyncResult(null);
  };

  const handleScanInbox = async () => {
    setError(null);
    let token = getGmailAccessToken();

    if (!token) {
      setConnecting(true);
      try {
        const res = await signInWithGoogleGmail();
        token = res.accessToken;
        setUser(res.user);
        setHasToken(true);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Necesitamos tu permiso de Gmail para leer las gacetillas.'
        );
        setConnecting(false);
        return;
      }
      setConnecting(false);
    }

    setScanning(true);
    try {
      const idToken = await getFirebaseIdToken();
      if (!idToken) {
        setError('Iniciá sesión en Redacción Cultura Infernal para usar la sincronización.');
        return;
      }

      const response = await fetch('/api/gmail/sync-gacetillas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'X-Admin-Token': idToken,
        },
        body: JSON.stringify({
          maxEmails,
          autoPublish,
        }),
      });

      const data = (await response.json()) as SyncResponse;

      if (response.status === 401) {
        clearGmailAccessToken();
        setHasToken(false);
        setError(
          data.error ||
            'Tu permiso de Gmail venció. Hacé clic en «Reconectar Gmail» para continuar.'
        );
        return;
      }

      if (!response.ok) {
        setError(data.error || 'No se pudo analizar la bandeja de entrada.');
        return;
      }

      setSyncResult(data);
      if (Array.isArray(data.publishedEvents) && data.publishedEvents.length > 0) {
        onEventsPublished(data.publishedEvents);
      }
    } catch {
      setError('Error de conexión al analizar tu correo. Intentá nuevamente.');
    } finally {
      setScanning(false);
    }
  };

  const handlePublishCandidate = async (item: ReviewedEmailItem) => {
    setPublishingId(item.messageId);
    setError(null);
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...item.candidate,
          contactEmail: user?.email || 'prensa@culturainfernal.com',
          gmailMessageId: item.messageId,
          source: 'gmail_ai',
        }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setError(data.error || 'No se pudo publicar la gacetilla.');
        return;
      }

      const data = (await res.json()) as { event?: CulturalEvent };
      if (data.event) {
        onEventsPublished([data.event]);
        setSyncResult((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            publishedEvents: [data.event!, ...prev.publishedEvents],
            items: prev.items.map((row) =>
              row.messageId === item.messageId
                ? {
                    ...row,
                    status: 'auto_published',
                    motivo: 'Publicada manualmente en la agenda.',
                    publishedEvent: data.event,
                  }
                : row
            ),
          };
        });
      }
    } catch {
      setError('No se pudo publicar esta ficha en este momento.');
    } finally {
      setPublishingId(null);
    }
  };

  return (
    <section
      id="automatizar-mail"
      aria-labelledby="gmail-ai-heading"
      className="py-12 sm:py-16 border-t border-[#A89028]/35 bg-[#0D0D0D]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="bg-[#121212] border border-[#A89028]/60 p-6 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 pb-6 border-b border-[#A89028]/30">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5C800]">
                <Inbox className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Redacción Automatizada · Gmail + Inteligencia Artificial</span>
              </p>
              <h2
                id="gmail-ai-heading"
                className="mt-2 font-display text-3xl sm:text-5xl text-white leading-[1.02]"
              >
                Conectá tu mail para que la IA autopublique por vos
              </h2>
              <p className="mt-3 text-sm text-[#D1D1D1] leading-relaxed">
                Enlazá tu casilla de Gmail para revisar las gacetillas entrantes sin copiar ni pegar:
                la inteligencia artificial filtra spam, correos personales, reggaetón y metal,
                redacta la ficha editorial y publica las fechas aprobadas directo en la agenda de
                flyers y fechas.
              </p>
            </div>

            {user && (
              <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
                <div className="px-3 py-2 bg-[#0A0A0A] border border-[#A89028]/50 text-xs text-[#D1D1D1] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#F5C800] shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-white truncate max-w-[230px]">
                    {user.email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 text-xs text-[#D1D1D1] hover:text-[#F5C800] transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Desconectar cuenta</span>
                </button>
              </div>
            )}
          </div>

          {!user ? (
            <div className="pt-6 grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-6 items-center">
              <ol className="space-y-3 text-sm text-[#D1D1D1]">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 shrink-0 bg-[#F5C800] text-[#0A0A0A] font-bold text-xs flex items-center justify-center">
                    1
                  </span>
                  <span>
                    <strong className="text-white">Lectura segura con tu permiso:</strong> sólo
                    accedemos en modo lectura cuando presionás el botón de sincronización.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 shrink-0 bg-[#F5C800] text-[#0A0A0A] font-bold text-xs flex items-center justify-center">
                    2
                  </span>
                  <span>
                    <strong className="text-white">Curaduría automática con IA:</strong> detecta
                    artista, fecha, sala, disciplina y enlace, descartando lo que no encaja con
                    Cultura Infernal.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 shrink-0 bg-[#F5C800] text-[#0A0A0A] font-bold text-xs flex items-center justify-center">
                    3
                  </span>
                  <span>
                    <strong className="text-white">Sin duplicados:</strong> cada gacetilla queda
                    registrada para que puedas volver a revisar la bandeja en cualquier momento.
                  </span>
                </li>
              </ol>

              <div className="p-5 bg-[#0A0A0A] border border-[#A89028]/50 flex flex-col items-start gap-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#F5C800]">
                  Paso 1 · Enlazar casilla editorial
                </p>
                <p className="text-xs text-[#D1D1D1] leading-relaxed">
                  Iniciá sesión con tu cuenta de Google para habilitar el lector inteligente de
                  gacetillas.
                </p>
                <button
                  type="button"
                  onClick={handleConnectGoogle}
                  disabled={connecting}
                  className="min-h-11 px-4 py-2.5 bg-white text-[#1F1F1F] hover:bg-[#F3F3F3] disabled:opacity-60 border border-[#DADCE0] inline-flex items-center gap-3 text-sm font-medium transition-colors"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>{connecting ? 'Conectando...' : 'Sign in with Google'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="pt-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0A0A0A] border border-[#A89028]/45 p-4">
                <div className="flex flex-wrap items-center gap-5">
                  <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm text-white cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={autoPublish}
                      onChange={(e) => setAutoPublish(e.target.checked)}
                      className="w-4 h-4 accent-[#F5C800]"
                    />
                    <span>Autopublicar gacetillas aprobadas automáticamente</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs text-[#D1D1D1]">
                    <span>Revisar últimos:</span>
                    <select
                      value={maxEmails}
                      onChange={(e) => setMaxEmails(Number(e.target.value))}
                      className="px-2.5 py-1.5 bg-[#121212] border border-[#A89028]/60 text-xs text-white focus:outline-none focus:border-[#F5C800]"
                    >
                      <option value={5}>5 correos</option>
                      <option value={6}>6 correos</option>
                      <option value={10}>10 correos</option>
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {!hasToken && (
                    <button
                      type="button"
                      onClick={handleConnectGoogle}
                      disabled={connecting || scanning}
                      className="min-h-11 px-4 py-2 border border-[#F5C800] text-[#F5C800] hover:bg-[#F5C800] hover:text-[#0A0A0A] text-xs font-bold uppercase tracking-wider transition-colors"
                    >
                      {connecting ? 'Reconectando...' : 'Reconectar permiso Gmail'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleScanInbox}
                    disabled={scanning || connecting}
                    className="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700] disabled:opacity-60 transition-colors"
                  >
                    {scanning ? (
                      <RefreshCw className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    ) : (
                      <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {scanning
                        ? 'Leyendo Gmail y curando con IA...'
                        : 'Revisar Gmail y autopublicar con IA'}
                    </span>
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-4 bg-[#171610] border border-[#F5C800] flex items-start gap-3 text-xs sm:text-sm text-[#F5C800]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {scanning && (
                <div className="space-y-3" aria-label="Analizando correos con inteligencia artificial">
                  {[1, 2, 3].map((row) => (
                    <div
                      key={row}
                      className="h-24 bg-[#0A0A0A] border border-[#A89028]/30 animate-pulse p-4"
                    />
                  ))}
                </div>
              )}

              {!scanning && syncResult && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#D1D1D1]">
                    <span>
                      Casilla analizada:{' '}
                      <strong className="text-white">{syncResult.emailAddress}</strong>
                    </span>
                    <span className="font-semibold text-[#F5C800] uppercase tracking-wider">
                      {syncResult.scannedCount} correos revisados ·{' '}
                      {syncResult.publishedEvents.length}{' '}
                      {syncResult.publishedEvents.length === 1
                        ? 'nueva fecha autopublicada'
                        : 'nuevas fechas autopublicadas'}
                    </span>
                  </div>

                  {syncResult.items.length === 0 ? (
                    <div className="p-6 bg-[#0A0A0A] border border-[#A89028]/40 text-sm text-[#D1D1D1]">
                      No encontramos correos recientes para analizar en tu bandeja de entrada.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {syncResult.items.map((item) => {
                        const isPublished =
                          item.status === 'auto_published' || item.status === 'already_published';
                        const isPending = item.status === 'approved_pending';

                        return (
                          <article
                            key={item.messageId}
                            className={`p-4 bg-[#0A0A0A] border ${
                              isPublished
                                ? 'border-[#F5C800]/80'
                                : isPending
                                ? 'border-[#A89028]'
                                : 'border-[#A89028]/30'
                            }`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                  {item.status === 'auto_published' && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#F5C800] text-[#0A0A0A] text-[10px] font-bold uppercase tracking-wider">
                                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                      Autopublicada en agenda
                                    </span>
                                  )}
                                  {item.status === 'already_published' && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#F5C800]/70 text-[#F5C800] text-[10px] font-bold uppercase tracking-wider">
                                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                      Ya publicada
                                    </span>
                                  )}
                                  {item.status === 'approved_pending' && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#A89028] text-[#0A0A0A] text-[10px] font-bold uppercase tracking-wider">
                                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                                      Aprobada (lista para publicar)
                                    </span>
                                  )}
                                  {item.status === 'rejected' && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#D1D1D1]/30 text-[#D1D1D1]/80 text-[10px] font-semibold uppercase tracking-wider">
                                      <XCircle className="w-3 h-3" aria-hidden="true" />
                                      Descartada
                                    </span>
                                  )}

                                  <span className="text-[11px] text-[#D1D1D1]/70 truncate max-w-xs">
                                    {item.from}
                                  </span>
                                </div>

                                <h3 className="text-sm sm:text-base font-bold text-white">
                                  {item.status === 'rejected' ? item.subject : item.candidate.titulo}
                                </h3>

                                <p className="mt-1 text-xs text-[#D1D1D1]/90">{item.motivo}</p>

                                {item.status !== 'rejected' && (
                                  <div className="mt-2.5 text-xs text-[#D1D1D1] space-y-1 border-l-2 border-[#A89028]/60 pl-3">
                                    <p>
                                      <strong className="text-[#F5C800]">
                                        {item.candidate.disciplina} · {item.candidate.genero_escala}
                                      </strong>{' '}
                                      — {item.candidate.lugar}
                                    </p>
                                    <p className="text-[#D1D1D1]/90">{item.candidate.resumen}</p>
                                  </div>
                                )}
                              </div>

                              {item.status === 'approved_pending' && (
                                <button
                                  type="button"
                                  onClick={() => handlePublishCandidate(item)}
                                  disabled={publishingId === item.messageId}
                                  className="min-h-10 px-4 py-2 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700] disabled:opacity-60 shrink-0"
                                >
                                  {publishingId === item.messageId
                                    ? 'Publicando...'
                                    : 'Publicar ahora'}
                                </button>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
