import { SITE_CONFIG } from '../config/site';

export interface EditorialNote {
  id: string;
  titulo: string;
  fecha: string;
  categoria: string;
  credito?: string;
  extracto: string;
  parrafos: string[];
  youtubeIds: string[];
  imagen_url: string;
  galeria_urls?: string[];
  isCustomCoverage?: boolean;
  url: string;
  spotifyUrl?: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#8220;|&ldquo;/g, '«')
    .replace(/&#8221;|&rdquo;/g, '»')
    .replace(/&#8216;|&#8217;|&rsquo;/g, "'")
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&amp;/g, '&')
    .replace(/&hellip;/g, '…')
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, '')
    .trim();
}

function extractParagraphs(html: string): string[] {
  const matches = html.match(/<p[^>]*>[\s\S]*?<\/p>/gi) || [];
  return matches.map((p) => decodeHtmlEntities(p)).filter((t) => t.length > 0);
}

function extractYoutubeIds(html: string): string[] {
  const regex = /(?:youtube\.com\/embed\/|youtu\.be\/|youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{6,})/g;
  const ids = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    if (match[1]) ids.add(match[1]);
  }
  return Array.from(ids);
}

export const FALLBACK_NOTES: EditorialNote[] = [
  {
    id: 'wp-672',
    titulo:
      'La escena autogestiva argentina tiene sus propios galardones: se viene la primera edición de los Premios AqM',
    fecha: '2026-10-22T13:37:03-03:00',
    categoria: 'Escena Autogestiva',
    extracto:
      'La música independiente de nuestro país consolida un hito con el nacimiento de los Premios AqM (Aquí Música), impulsado por gestores culturales de la escena.',
    parrafos: [
      'La música independiente de nuestro país consolida un hito histórico con el nacimiento de los Premios AqM (Aquí Música). Ideado y desarrollado por gestores culturales de la escena autogestiva, este certamen federal nació con el propósito explícito de otorgar el reconocimiento que los proyectos independientes merecen. Desde Cultura Infernal nos sumamos con orgullo como media partner oficiales para apoyar, visibilizar y acompañar cada instancia de este proyecto colectivo.',
      'La convocatoria inicial superó ampliamente todas las expectativas de sus organizadores, principalmente de la Revista Aquí Música y su directora, Mariana Binder, al registrar más de 300 postulaciones de artistas, bandas y solistas provenientes de diversos puntos de la Argentina.',
      'El rasgo distintivo de los Premios AqM radica en su construcción horizontal: son los propios músicos nominados quienes traccionan y potencian la entrega junto a la organización. A esta red comunitaria se sumaron alianzas estratégicas como FM Nova 90.7, el Área de Cultura de la UNICEN, Gestión Indie Prensa, Sonidos Criminales, Cultura ZIP, Songdew LATAM y el respaldo de este medio.',
      'Para garantizar la transparencia y la mirada federal, la responsabilidad de evaluar las propuestas recae sobre un jurado compuesto por periodistas, productores y músicos de trayectoria como Conrado Silvela, Jorge Durietz, Yulie Ruth, Marcelo Roascio y Mauricio Cervone, abarcando más de 30 categorías de rock, pop, indie, punk, folclore, tango, jazz y electrónica.',
    ],
    youtubeIds: [],
    imagen_url: '/src/assets/images/event_indie_rock_live_1797608564710.jpg',
    url: 'https://culturainfernal8.wordpress.com/2026/10/22/la-escena-autogestiva-argentina-tiene-sus-propios-galardones-se-viene-la-primera-edicion-de-los-premios-aqm/',
  },
  {
    id: 'wp-652',
    titulo:
      'El gran presente de ENTROPISTAS: 10 años de autogestión, guitarras envolventes y un nuevo ritual en vivo',
    fecha: '2026-10-22T11:58:04-03:00',
    categoria: 'Rock · Buenos Aires',
    extracto:
      'El grupo de rock de la Ciudad de Buenos Aires redobla la apuesta de su segundo disco con una fecha clave en el Club Temple del Paseo La Plaza.',
    parrafos: [
      'ENTROPISTAS, la agrupación nacida en la Ciudad de Buenos Aires en 2016, vive un presente de pura consolidación. Tras un recorrido sostenido por escenarios emblemáticos del circuito local como Makena, Marquee, El Emergente, Mitos Argentinos, The Cavern y El Carnal, el sexteto celebra sus 10 años de trayectoria con una agenda intensa en la Capital Federal.',
      'Su evolución quedó marcada por el EP debut de 2019, el álbum NÉCTAR (2022) y el quiebre estético que llegó con METAMORFOSIS, su segundo disco de estudio, apoyado en guitarras envolventes y composiciones líricas que navegan entre la reflexión, el amor y la traición.',
      'De ese trabajo se desprende «Caótica», cuyo videoclip dirigido por Marcelo Carossio y producido por Adrián Parodi cuenta con las actuaciones protagónicas de Marilyn Gutierrez y Federico Stazzoni, completando la saga audiovisual junto a «Víctimas y Victimarios», «Tu Mundo Está al Revés» y «La Solución».',
      'Integrada por José Varaona, Ariel Lastra, Sebastián Velazco, Juan Unsworwth, Gustavo Nuñez y Pablo Enricci, la banda sigue defendiendo en vivo el pulso potente de su nuevo repertorio tras agotar entradas en Puerto Madero y Palermo.',
    ],
    youtubeIds: ['luYTlkz2HcU'],
    imagen_url: '/src/assets/images/event_pop_trap_session_1797608563679.jpg',
    url: 'https://culturainfernal8.wordpress.com/2026/10/22/el-gran-presente-de-entropistas-10-anos-de-autogestion-guitarras-envolventes-y-un-nuevo-ritual-en-vivo/',
  },
  {
    id: 'wp-663',
    titulo:
      'Pantaleone cosecha una nominación federal a los Premios AqM y confirma fechas junto a Los Pérez García y La Portuaria',
    fecha: '2026-10-22T13:24:31-03:00',
    categoria: 'Música · Noticias',
    extracto:
      'El proyecto solista liderado por el músico y realizador audiovisual Damián Pantaleone fue nominado en los Premios AqM por «Entre Tanto (Aquellos días encerrados)».',
    parrafos: [
      'El proyecto solista liderado por el músico y realizador audiovisual Damián Pantaleone ha sido nominado a la primera edición de los Premios AqM (Aquí Música) en la categoría de Mejor Canción Folk Fusión por su composición «Entre Tanto (Aquellos días encerrados)».',
      'La obra cuenta con letra y música del propio Pantaleone y producción artística compartida junto a Maximiliano Rozemblum. El track forma parte de Bichos Raros (Vol. 1 y Vol. 2), un disco doble que el artista fue presentando conceptualmente en formato EP.',
      'En paralelo a la gala de premiación en el Centro Cultural Universitario de Tandil, el músico sostiene una intensa gira nacional con fechas compartidas junto a referentes del rock argentino como Los Pérez García y La Portuaria.',
    ],
    youtubeIds: [],
    imagen_url: '/src/assets/images/event_teatro_terraza_1797608564476.jpg',
    url: 'https://culturainfernal8.wordpress.com/2026/10/22/pantaleone-cosecha-una-nominacion-federal-a-los-premios-aqm-y-confirma-fechas-de-peso-junto-a-los-perez-garcia-y-la-portuaria/',
  },
  {
    id: 'wp-693',
    titulo: 'Bodie y Francisco González presentan «Las Pisadas»',
    fecha: '2026-10-26T15:34:24-03:00',
    categoria: 'Rock · Colaboración',
    extracto:
      'Francisco González y Bodie, músicos de Chile y Argentina, estrenan una canción melancólica nacida de una colaboración transandina espontánea.',
    parrafos: [
      'El músico chileno Francisco González, ex Lucybell, y el argentino Bodie, músico de Richard Coleman, se unen en una colaboración que parte de la espontaneidad y desemboca en una canción melancólica, intensa y de fuerte espíritu colectivo.',
      '«Las Pisadas» llegó a todas las plataformas digitales a través del sello PopArt como resultado de una sesión compartida entre dos músicos y amigos que decidieron juntarse con instrumentos y un grabador simplemente por el placer de hacer música.',
      'Con una atmósfera nocturna y un estribillo de marcada fuerza, la pieza reúne las miradas de dos artistas de escenas vecinas que se conocieron por medio de Zeta Bosio y que continúan estrechando lazos entre Chile y Argentina.',
    ],
    youtubeIds: [],
    imagen_url: '/src/assets/images/event_cine_sci_fi_1797608564591.jpg',
    url: 'https://culturainfernal8.wordpress.com/2026/10/26/bodie-y-francisco-gonzalez-presentan-las-pisadas/',
  },
  {
    id: 'wp-682',
    titulo:
      'Cómo un viaje en colectivo inspiró «Insolvent Love», la balada íntima de Paul Bonahora',
    fecha: '2026-10-22T15:15:02-03:00',
    categoria: 'Entrevista · Rock',
    extracto:
      'Una canción que baja las revoluciones y abre un espacio más íntimo dentro del nuevo EP, nacida a partir de un riff de guitarra durante un viaje en colectivo.',
    parrafos: [
      '«Insolvent Love» es la «casi balada» del disco: una canción que baja la intensidad y abre un espacio más íntimo dentro del EP. El tema nació a partir de un riff de guitarra que surgió espontáneamente durante un viaje en colectivo y permaneció guardado en el celular de Paul Bonahora.',
      'El concepto inicial fue el de un «amor insolvente», inspirado en una materia de la carrera de Administración de Empresas que al artista le costaba aprobar. Durante la pandemia, el trabajo a distancia junto al productor Daniel Leonetti y la voz de referencia de Melisa Chao transformaron esa idea en una historia íntima centrada en el acompañamiento de una madre frente a un desamor.',
      'Producida por PAF Music y grabada en Pilart Music con Fer Scarcella en batería y Pablo Motyczak en bajo, la canción rinde homenaje al apoyo silencioso de quienes acompañan una vocación artística desde temprana edad.',
    ],
    youtubeIds: ['YAKMt0iclg4'],
    imagen_url: '/src/assets/images/event_teatro_espejos_1797608564264.jpg',
    url: 'https://culturainfernal8.wordpress.com/2026/10/22/como-un-viaje-en-colectivo-inspiro-insolvent-love-la-balada-intima-de-paul-bonahora/',
  },
  {
    id: 'wp-636',
    titulo: 'Villanos en El Roxy Live: una verdadera celebración del «Rocanrol Kabeza»',
    fecha: '2026-10-19T13:11:01-03:00',
    categoria: 'Cobertura · En Vivo',
    extracto:
      'Crónica del show de más de dos horas en Palermo donde la banda repasó sus clásicos frente a un Roxy colmado.',
    parrafos: [
      'El Roxy Live ardió en Palermo. Villanos copó el escenario durante más de dos horas reloj con sudor, clásicos y sorpresas, desplegando un repertorio que abarcó desde sus himnos históricos hasta composiciones recientes.',
      'El recital sumó cruces de invitados con Camilo García y Analía Boccomino de Seda Carmín, mientras sonaban canciones infaltables como «Línea», «No tires arroz», «Yo te doy», «Amalita», «Llame ya» y «Sale caro».',
      'Familias enteras y seguidores de siempre colmaron la sala demostrando que, desde sus comienzos en Villa Celina en 1995, la banda liderada por Niko Villano mantiene intacto su romance con el público.',
    ],
    youtubeIds: [],
    imagen_url: '/src/assets/images/event_cine_asiatico_1797608564776.jpg',
    url: 'https://culturainfernal8.wordpress.com/2026/10/19/villanos-en-el-roxy-live-fue-una-verdadera-celebracion-del-rocanrol-kabeza/',
  },
];

interface WpApiPost {
  ID?: number;
  title?: string;
  date?: string;
  excerpt?: string;
  content?: string;
  featured_image?: string;
  URL?: string;
  categories?: Record<string, { name?: string }>;
}

export async function fetchWordPressNotes(): Promise<{
  notes: EditorialNote[];
  syncedFromWp: boolean;
}> {
  // Primero intentamos vía backend (/api/notes) que cachea y evita problemas de CORS
  try {
    const apiRes = await fetch('/api/notes');
    if (apiRes.ok) {
      const apiData = (await apiRes.json()) as {
        posts?: EditorialNote[];
        synced?: boolean;
      };
      if (apiData.synced && Array.isArray(apiData.posts) && apiData.posts.length > 0) {
        const enriched = apiData.posts.map((post, idx) => ({
          ...post,
          imagen_url:
            post.imagen_url || FALLBACK_NOTES[idx % FALLBACK_NOTES.length].imagen_url,
        }));
        return { notes: enriched, syncedFromWp: true };
      }
    }
  } catch {
    // Continuar al fallback directo si estamos en modo estático
  }

  // Fallback directo al endpoint público de WordPress
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(SITE_CONFIG.wordpressApiUrl, { signal: controller.signal });
    window.clearTimeout(timeout);

    if (!res.ok) {
      return { notes: FALLBACK_NOTES, syncedFromWp: false };
    }

    const data = (await res.json()) as { posts?: WpApiPost[] };
    const posts = Array.isArray(data.posts) ? data.posts : [];
    if (posts.length === 0) {
      return { notes: FALLBACK_NOTES, syncedFromWp: false };
    }

    const mapped: EditorialNote[] = posts.map((post, index) => {
      const catNames = post.categories ? Object.keys(post.categories) : [];
      const fallbackImg = FALLBACK_NOTES[index % FALLBACK_NOTES.length].imagen_url;
      const rawHtml = post.content || '';
      const parrafos = extractParagraphs(rawHtml);
      const youtubeIds = extractYoutubeIds(rawHtml);

      return {
        id: `wp-${post.ID ?? index}`,
        titulo: decodeHtmlEntities(post.title || 'Nota de Cultura Infernal'),
        fecha: post.date || new Date().toISOString(),
        categoria: catNames[0] || 'Cultura',
        extracto: decodeHtmlEntities(post.excerpt || parrafos[0] || ''),
        parrafos:
          parrafos.length > 0
            ? parrafos
            : [decodeHtmlEntities(post.excerpt || '')],
        youtubeIds,
        imagen_url: post.featured_image || fallbackImg,
        url: post.URL || SITE_CONFIG.editorialSiteUrl,
      };
    });

    return { notes: mapped, syncedFromWp: true };
  } catch {
    return { notes: FALLBACK_NOTES, syncedFromWp: false };
  }
}

export function formatNoteDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export const INITIAL_CUSTOM_COVERAGES: EditorialNote[] = [
  {
    id: 'ci-cob-luz-martin-noches-de-cassette',
    titulo: '«Noches de Cassette»: Lo nuevo de Luz Martin llega con mucho rock y un videoclip surrealista',
    fecha: '2026-12-16T21:00:00-03:00',
    categoria: 'Estreno · Rock-Pop',
    credito: 'Prensa: Gestión Indie · Cobertura Cultura Infernal',
    extracto:
      'Con «Noches de Cassette», Luz Martin inaugura una nueva etapa artística: una canción que condensa su costado más rock-pop, nocturno y ochentoso.',
    parrafos: [
      'Con «Noches de Cassette», Luz Martin inaugura una nueva etapa artística: una canción que condensa su costado más rock-pop, nocturno y ochentoso. El frío de la madrugada y una melodía retro que queda dando vueltas, la obra combina base rítmica firme, sintetizadores al frente y guitarras de peso, en un cruce directo entre el rock-pop actual y la estética analógica tan propia de la artista.',
      'Detrás de este nuevo sonido hubo un equipo clave: Juan Salvador Baumgartner en la producción, mezcla y mastering, con producción adicional de Palo Sarena y producción ejecutiva de Toto Fresno (@pinchomgmt). El single marca además el arranque de una serie de estrenos proyectados para los próximos meses en el camino hacia su primer álbum solista.',
      'El videoclip, dirigido por Andrés Tamagnini, es una propuesta visual ambiciosa con un despliegue de primer nivel realizado en tiempo récord. Nos traslada a esa energía de pista y madrugada, luces cálidas de club, un Walkman y la participación especial de colegas músicos, amigos y familia oficiando de actores.',
      'La historia parte de una premisa tan simple como reconocible: te quedás en una fiesta que ya terminó por miedo a perderte algo, pero «nada bueno pasa después de las tres de la mañana». Así lo pensaron Luz y su director, proponiendo una estética teatral con guiños al cine y la cultura pop de los 70 y 80, construyendo un universo surrealista con personajes de cabezas de cassette.',
      '«La frutilla del postre es que ¡mi video tiene coreo! Damo Cuervo -periodista, actor y mi íntimo amigo- se convirtió en coreógrafo en un momento clave del video, porque es ahí donde me termino convirtiendo en cassette. No podía fallar... ¡y lo logramos!», cuenta Luz sobre el proceso de este lanzamiento que ya se puede disfrutar en todas las plataformas.',
    ],
    youtubeIds: ['Rg3fkYoHYn4'],
    spotifyUrl: 'https://open.spotify.com/track/27U2Vav5jyG37CJX17zC3e',
    imagen_url: '/assets/aistudio/NOCHES_DE_CASSETTE__TAPA_FINAL_751b6326.jpeg',
    galeria_urls: [
      '/assets/aistudio/NOCHES_DE_CASSETTE__TAPA_FINAL_751b6326.jpeg',
      '/assets/aistudio/luz_martin_videoclip_still.jpg',
      '/assets/aistudio/luz_martin_en_vivo_gacetilla.jpg',
    ],
    url: '#notas',
    isCustomCoverage: true,
  },
  {
    id: 'ci-cob-nisi-teatro-premier',
    titulo: 'Nisi presentó Hibiscus Girls en el Teatro Premier',
    fecha: '2026-12-04T21:00:00-03:00',
    categoria: 'Cobertura · Pop',
    credito: 'Cobertura y fotografía: Marcelo Giménez',
    extracto:
      'El 4 de diciembre, Nisi llegó al escenario del Teatro Premier para presentar Hibiscus Girls, en un espectáculo que combino música, baile y una puesta en escena cuidadosamente elaborada.',
    parrafos: [
      'El último 4 de diciembre, Nisi llegó al escenario del Teatro Premier para presentar Hibiscus Girls, en un espectáculo que combinó música, baile y una puesta en escena cuidadosamente elaborada. Acompañada por su banda y un cuerpo de bailarinas que aportó movimiento y dinamismo a cada momento, construyó un show sólido, preciso y lleno de energía.',
      'El comienzo tuvo un clima íntimo y especial. Sola en el escenario, con su ukelele, Nisi recuperó aquella imagen de sus primeros pasos en la música, cuando se daba a conocer como «la chica del ukelele». Un momento que funcionó como un guiño a sus comienzos y permitió establecer una cercanía especial con el público antes de dar paso a una propuesta escénica de mayor despliegue.',
      'A partir de allí, el espectáculo fue transitando distintos climas, alternando momentos de gran intensidad, baile y energía con otros más sensibles y despojados. Esa combinación le dio al show un ritmo propio, evitando que la propuesta quedara atrapada en una sola fórmula y permitiendo que cada canción encontrara su espacio.',
      'Más allá del despliegue escénico, el gran valor de Nisi está también en sus condiciones artísticas. Su voz, con personalidad y matices, le permite moverse con naturalidad entre los momentos de mayor energía y aquellos más íntimos, aportando a cada interpretación una identidad propia. A esto se suma su talento como compositora, una faceta fundamental para entender su propuesta musical y la identidad de un repertorio en el que conviven sensibilidad, frescura y una búsqueda artística personal.',
      'El repertorio recorrió buena parte del universo de Hibiscus Girls, con interpretaciones de temas como «Titi», «Kume», «Marge de Error», «Ojos Marrones», «Temporada de Huracanes», «Pikito» y «Riviera», entre otros. También hubo lugar para versiones muy bien logradas, como «Besos en Guerra», de Morat, que se integraron naturalmente al recorrido musical de la noche.',
      'Uno de los grandes aciertos fue la construcción integral del espectáculo. Desde la puesta en escena y el trabajo de las bailarinas hasta la precisión de la banda y la selección del repertorio, cada elemento pareció encontrar su lugar. El orden del setlist, la alternancia de intensidades y la ubicación de cada canción dentro del recorrido demostraron un trabajo de planificación que se tradujo en un show fluido y muy bien resuelto.',
      'Nisi ofreció una presentación que fue mucho más allá de la interpretación de suas canciones: construyó un espectáculo con identidad propia, donde la música, el movimiento y la conexión con el público se combinaron para darle forma a una noche llena de matices. Una propuesta cuidada hasta en los detalles, que dejó en claro el crecimiento artístico y escénico de la cantante.',
    ],
    youtubeIds: [],
    imagen_url: '/assets/aistudio/IMG_0373j_9b597194.jpg',
    galeria_urls: [
      '/assets/aistudio/IMG_0373j_9b597194.jpg',
      '/assets/aistudio/IMG_0281j_b788982b.jpg',
      '/assets/aistudio/IMG_0361j_79ff5732.jpg',
      '/assets/aistudio/IMG_0352j_8606431b.jpg',
      '/assets/aistudio/IMG_0363j_6dd7bf60.jpg',
      '/assets/aistudio/IMG_0287j_46ed0b69.jpg',
    ],
    url: '#notas',
    isCustomCoverage: true,
  },
];

