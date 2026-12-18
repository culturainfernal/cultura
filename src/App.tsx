import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowLeft, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { SITE_CONFIG } from './config/site';
import { AGENDA_EVENTS, CulturalEvent } from './data/agenda';
import {
  buildDynamicHeading,
  FiltroCuando,
  FiltroDisciplina,
  FiltroGenero,
  matchesDateFilter,
  sortCulturalEvents,
  syncEventsJsonLdToHead,
} from './utils/seo';
import { Header } from './components/Header';
import { AgendaFilterControls, EditorialHero } from './components/HeroFilters';
import { EventCard } from './components/EventCard';
import { SidebarPromoColumn } from './components/SidebarPromoColumn';
import { NotesSection } from './components/NotesSection';
import {
  EditorialNote,
  FALLBACK_NOTES,
  fetchWordPressNotes,
  INITIAL_CUSTOM_COVERAGES,
} from './data/notes';
import { NewsletterSection } from './components/NewsletterSection';
import { PromoteSection } from './components/PromoteSection';
import { BandNetworkSection } from './components/BandNetworkSection';
import { CoberturasStudioSection } from './components/CoberturasStudioSection';
import { GmailAutomationSection } from './components/GmailAutomationSection';
import { StandaloneEventPage, StandaloneNotePage } from './components/StandaloneNotePage';
import { VideoModal } from './components/VideoModal';
import { EventDetailModal } from './components/EventDetailModal';
import { Footer } from './components/Footer';
import {
  getFirebaseIdToken,
  signInAdminGoogle,
  signOutGmail,
  subscribeGmailAuth,
} from './lib/gmailAuth';
import {
  getEventSharePath,
  getEventSlug,
  getNoteSharePath,
  getNoteSlug,
  parseRouteFromLocation,
  slugifyTitle,
} from './utils/shareLinks';

const USER_EVENTS_STORAGE_KEY = 'cultura_infernal_user_events_v1';

export default function App() {
  const [userEvents, setUserEvents] = useState<CulturalEvent[]>(() => {
    try {
      const saved = window.localStorage.getItem(USER_EVENTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignorar si no hay almacenamiento disponible
    }
    return [];
  });

  const [disciplina, setDisciplina] = useState<FiltroDisciplina>('Todo');
  const [cuando, setCuando] = useState<FiltroCuando>('Todas las fechas');
  const [genero, setGenero] = useState<FiltroGenero>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeVideoEvent, setActiveVideoEvent] = useState<CulturalEvent | null>(null);
  const [activeDetailEvent, setActiveDetailEvent] = useState<CulturalEvent | null>(null);
  const [customCoverages, setCustomCoverages] = useState<EditorialNote[]>(INITIAL_CUSTOM_COVERAGES);
  const [coveragesLoaded, setCoveragesLoaded] = useState(false);
  const [wpNotes, setWpNotes] = useState<EditorialNote[]>(FALLBACK_NOTES);
  const [wpNotesLoading, setWpNotesLoading] = useState(true);
  const [activeHeroNote, setActiveHeroNote] = useState<EditorialNote | null>(null);
  const [route, setRoute] = useState(() =>
    parseRouteFromLocation(window.location.pathname, window.location.search)
  );
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);
  const [adminChecking, setAdminChecking] = useState(false);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseRouteFromLocation(window.location.pathname, window.location.search));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeGmailAuth(async (user) => {
      if (!active) return;
      setAdminUser(user);
      setAdminAuthError(null);
      if (!user) {
        setIsAdminVerified(false);
        return;
      }

      setAdminChecking(true);
      try {
        const token = await getFirebaseIdToken();
        if (!token) {
          if (active) setIsAdminVerified(false);
          return;
        }
        const res = await fetch('/api/admin/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json()) as { authorized?: boolean; error?: string };
        if (!active) return;
        if (res.ok && data.authorized) {
          setIsAdminVerified(true);
        } else {
          setIsAdminVerified(false);
          setAdminAuthError(
            data.error ||
              'Esta cuenta no pertenece a la redacción autorizada de Cultura Infernal.'
          );
        }
      } catch {
        if (active) setIsAdminVerified(false);
      } finally {
        if (active) setAdminChecking(false);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const handleOpenRedaccion = () => {
    navigateToPath('/redaccion');
  };

  const handleAdminGoogleLogin = async () => {
    setAdminChecking(true);
    setAdminAuthError(null);
    try {
      await signInAdminGoogle();
    } catch (err) {
      setAdminAuthError(
        err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.'
      );
      setAdminChecking(false);
    }
  };

  const handleAdminLogout = async () => {
    await signOutGmail();
    setIsAdminVerified(false);
    setAdminAuthError(null);
  };

  const navigateToPath = (path: string) => {
    if (window.location.pathname + window.location.search !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(parseRouteFromLocation(window.location.pathname, window.location.search));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    let mounted = true;
    fetch('/api/events')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { events?: CulturalEvent[] } | null) => {
        if (mounted && data && Array.isArray(data.events) && data.events.length > 0) {
          setUserEvents((prev) => {
            const byId = new Map<string, CulturalEvent>();
            for (const evt of [...data.events!, ...prev]) {
              if (!byId.has(evt.id)) byId.set(evt.id, evt);
            }
            return Array.from(byId.values());
          });
        }
      })
      .catch(() => {
        // Mantiene estado local si la API no está disponible
      });

    fetch('/api/coberturas')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { coberturas?: EditorialNote[] } | null) => {
        if (mounted && data && Array.isArray(data.coberturas)) {
          setCustomCoverages(data.coberturas);
        }
      })
      .catch(() => {
        // Silencioso si la API no está disponible
      })
      .finally(() => {
        if (mounted) setCoveragesLoaded(true);
      });

    fetchWordPressNotes()
      .then(({ notes: fetched }) => {
        if (mounted && fetched.length > 0) {
          setWpNotes(fetched);
        }
      })
      .finally(() => {
        if (mounted) setWpNotesLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const allEvents = useMemo(() => {
    const byId = new Map<string, CulturalEvent>();
    for (const evt of [...userEvents, ...AGENDA_EVENTS]) {
      if (!byId.has(evt.id)) byId.set(evt.id, evt);
    }
    return Array.from(byId.values());
  }, [userEvents]);

  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matched = allEvents.filter((event) => {
      if (disciplina !== 'Todo' && event.disciplina !== disciplina) {
        return false;
      }

      if (!matchesDateFilter(event.fecha, cuando)) {
        return false;
      }

      if (
        genero !== 'Todos' &&
        !event.genero_escala.toLowerCase().includes(genero.toLowerCase())
      ) {
        return false;
      }

      if (query) {
        const haystack = [
          event.titulo,
          event.lugar,
          event.disciplina,
          event.genero_escala,
          event.resumen,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    return sortCulturalEvents(matched);
  }, [allEvents, disciplina, cuando, genero, searchQuery]);

  const dynamicHeading = useMemo(
    () => buildDynamicHeading(disciplina, cuando, genero, searchQuery),
    [disciplina, cuando, genero, searchQuery]
  );

  const hasActiveFilters =
    disciplina !== 'Todo' ||
    cuando !== 'Todas las fechas' ||
    genero !== 'Todos' ||
    searchQuery.trim().length > 0;

  useEffect(() => {
    syncEventsJsonLdToHead(filteredEvents);
  }, [filteredEvents]);

  const handleResetFilters = () => {
    setDisciplina('Todo');
    setCuando('Todas las fechas');
    setGenero('Todos');
    setSearchQuery('');
  };

  const handlePublishEvent = (newEvent: CulturalEvent) => {
    setUserEvents((prev) => {
      const next = [newEvent, ...prev.filter((item) => item.id !== newEvent.id)];
      try {
        window.localStorage.setItem(USER_EVENTS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignorar si excede cuota
      }
      return next;
    });

    setDisciplina('Todo');
    setCuando('Todas las fechas');
    setGenero('Todos');
    setSearchQuery('');
  };

  const handleBatchPublishEvents = (incomingEvents: CulturalEvent[]) => {
    if (incomingEvents.length === 0) return;

    setUserEvents((prev) => {
      const byId = new Map<string, CulturalEvent>();
      for (const evt of [...incomingEvents, ...prev]) {
        if (!byId.has(evt.id)) byId.set(evt.id, evt);
      }
      const next = Array.from(byId.values());
      try {
        window.localStorage.setItem(USER_EVENTS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignorar si excede cuota
      }
      return next;
    });

    setDisciplina('Todo');
    setCuando('Todas las fechas');
    setGenero('Todos');
    setSearchQuery('');
  };

  const allNotes = useMemo(() => {
    const byId = new Map<string, EditorialNote>();
    for (const item of [...customCoverages, ...wpNotes]) {
      if (!byId.has(item.id)) byId.set(item.id, item);
    }
    return Array.from(byId.values());
  }, [customCoverages, wpNotes]);

  const matchedStandaloneNote = useMemo(() => {
    if (route.type !== 'nota') return null;
    const normalizedTarget = slugifyTitle(route.slug);
    return (
      allNotes.find(
        (n) =>
          getNoteSlug(n) === route.slug ||
          n.id === route.slug ||
          (normalizedTarget && slugifyTitle(n.titulo) === normalizedTarget)
      ) ?? null
    );
  }, [route, allNotes]);

  const matchedStandaloneEvent = useMemo(() => {
    if (route.type !== 'fecha') return null;
    const normalizedTarget = slugifyTitle(route.slug);
    return (
      allEvents.find(
        (e) =>
          getEventSlug(e) === route.slug ||
          e.id === route.slug ||
          (normalizedTarget && slugifyTitle(e.titulo) === normalizedTarget)
      ) ?? null
    );
  }, [route, allEvents]);

  useEffect(() => {
    if (route.type === 'redaccion') {
      document.title = 'Panel Interno de Redacción | Cultura Infernal';
    } else if (route.type === 'nota' && matchedStandaloneNote) {
      document.title = `${matchedStandaloneNote.titulo} | Cultura Infernal`;
    } else if (route.type === 'fecha' && matchedStandaloneEvent) {
      document.title = `${matchedStandaloneEvent.titulo} | Agenda Cultura Infernal`;
    } else {
      document.title = 'Agenda de Música, Teatro y Cine | Cultura Infernal';
    }
  }, [route, matchedStandaloneNote, matchedStandaloneEvent]);

  const handleCoverageUpdated = (updated: EditorialNote) => {
    setCustomCoverages((prev) => [
      updated,
      ...prev.filter((item) => item.id !== updated.id),
    ]);
    setActiveHeroNote((prev) => (prev && prev.id === updated.id ? updated : prev));
  };

  if (route.type === 'redaccion') {
    return (
      <div className="min-h-screen ci-leather-canvas text-white flex flex-col">
        <header className="sticky top-0 z-40 bg-[#0A0A0A]/95 backdrop-blur-md border-b border-[#A89028]/55">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <button
                type="button"
                onClick={() => navigateToPath('/')}
                className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#A89028]/60 text-xs font-semibold uppercase tracking-wider text-[#F5C800] hover:bg-[#F5C800] hover:text-[#0A0A0A] transition-colors shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Volver a la portada</span>
              </button>
              <span className="font-display text-xl sm:text-2xl tracking-wider text-white truncate">
                {SITE_CONFIG.brandName} · Redacción Interna
              </span>
            </div>

            {adminUser && (
              <button
                type="button"
                onClick={handleAdminLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#A89028]/55 text-xs font-semibold text-[#D1D1D1] hover:border-[#F5C800] hover:text-[#F5C800] shrink-0"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Cerrar sesión</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 py-8 sm:py-10">
          {!isAdminVerified ? (
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
              <div className="bg-[#121212] border border-[#A89028]/60 p-6 sm:p-8 flex flex-col gap-6">
                <div className="space-y-2.5">
                  <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5C800]">
                    <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Acceso Privado · Uso Exclusivo Interno</span>
                  </p>
                  <h1 className="font-display text-3xl sm:text-4xl text-white leading-tight">
                    Redacción, Galería Propia y Reseña con IA
                  </h1>
                  <p className="text-sm text-[#D1D1D1] leading-relaxed">
                    Este panel no es visible para el público. Iniciá sesión con la cuenta oficial
                    de Cultura Infernal para subir coberturas y fotografías propias, generar reseñas
                    periodísticas con IA y sincronizar gacetillas por mail.
                  </p>
                  {adminAuthError && (
                    <p role="alert" className="text-xs font-semibold text-[#F5C800]">
                      {adminAuthError}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {!adminUser ? (
                    <button
                      type="button"
                      onClick={handleAdminGoogleLogin}
                      disabled={adminChecking}
                      className="min-h-11 px-5 py-2.5 bg-white text-[#1F1F1F] hover:bg-[#F3F3F3] disabled:opacity-60 border border-[#DADCE0] inline-flex items-center gap-3 text-sm font-medium transition-colors"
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
                      <span>
                        {adminChecking ? 'Verificando cuenta...' : 'Ingresar como Cultura Infernal'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleAdminLogout}
                      className="min-h-10 px-4 py-2 border border-[#F5C800] text-[#F5C800] hover:bg-[#F5C800] hover:text-[#0A0A0A] text-xs font-bold uppercase tracking-wider"
                    >
                      Cambiar cuenta ({adminUser.email})
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 text-xs text-[#F5C800] font-semibold">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Sesión interna verificada ({adminUser?.email})</span>
                </div>
                <span className="text-[11px] uppercase tracking-wider text-[#D1D1D1]/75">
                  Las notas y fotos publicadas aquí aparecen en la portada pública
                </span>
              </div>

              <CoberturasStudioSection
                customCoverages={customCoverages}
                onCoveragePublished={(cob) =>
                  setCustomCoverages((prev) => [
                    cob,
                    ...prev.filter((item) => item.id !== cob.id),
                  ])
                }
                onCoverageDeleted={(id) =>
                  setCustomCoverages((prev) => prev.filter((item) => item.id !== id))
                }
                onOpenStandaloneNote={(note) => navigateToPath(getNoteSharePath(note))}
              />

              <GmailAutomationSection onEventsPublished={handleBatchPublishEvents} />
            </div>
          )}
        </main>
      </div>
    );
  }

  if (route.type === 'nota') {
    return (
      <StandaloneNotePage
        note={matchedStandaloneNote}
        loading={!matchedStandaloneNote && (!coveragesLoaded || wpNotesLoading)}
        onBackHome={() => navigateToPath('/')}
      />
    );
  }

  if (route.type === 'fecha') {
    return (
      <StandaloneEventPage
        event={matchedStandaloneEvent}
        onBackHome={() => navigateToPath('/')}
      />
    );
  }

  return (
    <div className="min-h-screen ci-leather-canvas text-white flex flex-col">
      <Header isAdmin={isAdminVerified} onOpenRedaccion={handleOpenRedaccion} />

      <main className="flex-1">
        <EditorialHero
          featuredCoverage={customCoverages[0] ?? null}
          sideStories={allNotes.filter((n) => n.id !== customCoverages[0]?.id).slice(0, 5)}
          canEditCoverage={false}
          onOpenFeaturedCoverage={setActiveHeroNote}
          onFeaturedCoverageUpdated={handleCoverageUpdated}
        />

        {/* Columna principal: primero las Notas y Coberturas reales de Cultura Infernal, abajo la Agenda de flyers y fechas; a la derecha la columna @culturainfernal + YouTube */}
        <div className="py-10 sm:py-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-8 lg:gap-10 items-start">
              <div>
                <NotesSection
                  customCoverages={customCoverages}
                  wpNotesOverride={wpNotes}
                  canEditCoverage={false}
                  externalSelectedNote={activeHeroNote}
                  onClearExternalNote={() => setActiveHeroNote(null)}
                  onCustomCoverageUpdated={handleCoverageUpdated}
                  onOpenStandaloneNote={(note) => navigateToPath(getNoteSharePath(note))}
                  excludeNoteId={customCoverages[0]?.id}
                />

                <section
                  id="agenda"
                  aria-labelledby="dynamic-agenda-heading"
                  className="pt-10 border-t border-[#A89028]/35"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-3 pb-5 mb-6 border-b border-[#A89028]/35">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A89028]">
                        Agenda · Flyers y Fechas · Cultura Infernal
                      </p>
                      <h2
                        id="dynamic-agenda-heading"
                        className="mt-1 font-display text-3xl sm:text-4xl text-white leading-tight text-balance"
                      >
                        {dynamicHeading}
                      </h2>
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#A89028] tabular-nums whitespace-nowrap">
                      {filteredEvents.length}{' '}
                      {filteredEvents.length === 1 ? 'fecha visible' : 'fechas visibles'}
                    </span>
                  </div>

                  <AgendaFilterControls
                    disciplina={disciplina}
                    cuando={cuando}
                    genero={genero}
                    searchQuery={searchQuery}
                    onDisciplinaChange={setDisciplina}
                    onCuandoChange={setCuando}
                    onGeneroChange={setGenero}
                    onSearchChange={setSearchQuery}
                    onResetFilters={handleResetFilters}
                    hasActiveFilters={hasActiveFilters}
                  />

                  {filteredEvents.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {filteredEvents.map((event) => (
                        <EventCard
                          key={event.id}
                          event={event}
                          onOpenVideo={setActiveVideoEvent}
                          onOpenDetail={setActiveDetailEvent}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="bg-[#121212] border border-[#A89028]/45 p-8 sm:p-10 text-center">
                      <p className="font-display text-3xl text-white">
                        No encontramos fechas con esa combinación
                      </p>
                      <p className="mt-2 text-sm text-[#D1D1D1] max-w-md mx-auto">
                        Probá ampliando el rango de fechas o limpiando el filtro de género para ver
                        toda la programación curada.
                      </p>
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="mt-5 min-h-11 px-5 py-2.5 bg-[#F5C800] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider hover:bg-[#e0b700] transition-colors"
                      >
                        Ver toda la agenda
                      </button>
                    </div>
                  )}
                </section>
              </div>

              <SidebarPromoColumn
                onSelectFeaturedAction={() => {
                  const target = document.getElementById('destaca-tu-fecha');
                  target?.scrollIntoView({ behavior: 'smooth' });
                }}
              />
            </div>
          </div>
        </div>

        <NewsletterSection />

        <BandNetworkSection />

        <PromoteSection onPublishEvent={handlePublishEvent} />
      </main>

      <Footer isAdmin={isAdminVerified} onOpenRedaccion={handleOpenRedaccion} />

      <EventDetailModal
        event={activeDetailEvent}
        onClose={() => setActiveDetailEvent(null)}
        onOpenVideo={setActiveVideoEvent}
        onOpenStandaloneEvent={(evt) => navigateToPath(getEventSharePath(evt))}
      />

      <VideoModal
        event={activeVideoEvent}
        onClose={() => setActiveVideoEvent(null)}
      />
    </div>
  );
}
