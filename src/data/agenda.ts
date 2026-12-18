export type Disciplina = 'Música' | 'Teatro' | 'Cine';

export interface CulturalEvent {
  id: string;
  titulo: string;
  fecha: string; // Formato ISO 8601 (ej: "2026-12-19T21:00:00-03:00")
  lugar: string;
  disciplina: Disciplina;
  genero_escala: string;
  resumen: string;
  imagen_url: string;
  video_url: string; // URL de YouTube, Vimeo o Instagram (vacío si no posee)
  link_info: string;
  destacado: boolean;
  detalles?: string[]; // Párrafos completos de la nota/gacetilla en Cultura Infernal
}

/**
 * Arreglo estructurado de la agenda de flyers y fechas con contenido real de Cultura Infernal,
 * al que se suman automáticamente las fechas cargadas desde el formulario de gacetillas.
 */
export const AGENDA_EVENTS: CulturalEvent[] = [
  {
    id: 'ci-wp-noches-capitales',
    titulo: 'Noches Capitales 2026: Él Mató a un Policía Motorizado',
    fecha: '2026-12-19T21:00:00-03:00',
    lugar: 'Hipódromo de La Plata · Buenos Aires',
    disciplina: 'Música',
    genero_escala: 'Indie · Rock',
    resumen:
      'Cierra el año en la ciudad que los vio nacer, reafirmando la fuerza de sus éxitos y vigencia sobre el escenario bajo el cielo de La Plata.',
    imagen_url: '/src/assets/images/event_indie_rock_live_1797608564710.jpg',
    video_url: 'https://www.youtube.com/watch?v=LZaCTgez48k',
    link_info: 'https://www.livepass.com.ar/',
    destacado: true,
    detalles: [
      'Él Mató a un Policía Motorizado confirma su último show del año en Noches Capitales 2026 para el sábado 19 de diciembre en el Hipódromo de La Plata.',
      'El predio más histórico de la ciudad se convierte en una sala a cielo abierto para despedir el año junto a una de las bandas fundamentales del rock independiente argentino.',
      'Entradas disponibles a través de www.livepass.com.ar con todos los medios de pago.',
    ],
  },
  {
    id: 'ci-wp-premios-aqm',
    titulo: 'Premios AqM (Aquí Música) — Escena Autogestiva Argentina',
    fecha: '2026-12-20T20:00:00-03:00',
    lugar: 'Certamen Federal · Cultura Infernal Media Partner',
    disciplina: 'Música',
    genero_escala: 'Emergentes',
    resumen:
      'La música independiente argentina consolida su certamen federal con más de 300 postulaciones y más de 30 categorías. Cultura Infernal acompaña como media partner oficial.',
    imagen_url: '/src/assets/images/event_teatro_terraza_1797608564476.jpg',
    video_url: '',
    link_info: 'https://premios-aqm2026-mapa.vercel.app/',
    destacado: true,
    detalles: [
      'Ideado y desarrollado por gestores culturales de la escena autogestiva junto a Revista Aquí Música, los Premios AqM nacieron para otorgar reconocimiento federal a proyectos independientes.',
      'Cultura Infernal se suma oficialmente como media partner para apoyar y visibilizar cada instancia del certamen.',
      'Más de 30 categorías abarcan rock, pop, indie, punk, folclore, tango, jazz y fusiones experimentales, con jurado integrado por periodistas, productores y músicos de trayectoria.',
    ],
  },
  {
    id: 'ci-wp-entropistas',
    titulo: 'ENTROPISTAS — 10 años de autogestión y ritual en vivo',
    fecha: '2026-12-22T20:30:00-03:00',
    lugar: 'Ciudad de Buenos Aires · Circuito Rock CABA',
    disciplina: 'Música',
    genero_escala: 'Rock',
    resumen:
      'La banda porteña celebra una década de autogestión presentando «Metamorfosis» y el videoclip de «Caótica» con guitarras envolventes en vivo.',
    imagen_url: '/src/assets/images/event_pop_trap_session_1797608563679.jpg',
    video_url: 'https://www.youtube.com/watch?v=luYTlkz2HcU',
    link_info: '',
    destacado: false,
    detalles: [
      'Nacida en la Ciudad de Buenos Aires en 2016, Entropistas consolidó su recorrido por escenarios emblemáticos como Makena, Marquee, El Emergente, The Cavern y Club Temple.',
      'Con «Metamorfosis», su segundo disco de estudio, profundizan una identidad rockera de guitarras envolventes encabezada por el corte «Caótica».',
      'La agrupación integrada por José Varaona, Ariel Lastra, Sebastián Velazco, Juan Unsworth, Gustavo Núñez y Pablo Enricci continúa defendiendo su repertorio en el circuito porteño.',
    ],
  },
  {
    id: 'ci-wp-martin-tonello',
    titulo: 'Martín Tonello — Presentación en vivo de «Naranja Sucio»',
    fecha: '2026-12-23T21:00:00-03:00',
    lugar: 'Buenos Aires · Fecha confirmada',
    disciplina: 'Música',
    genero_escala: 'Pop · Indie',
    resumen:
      'El compositor y performer bonaerense lleva al escenario su repertorio de groove, pop, R&B, soul, funk y jazz.',
    imagen_url: '/src/assets/images/event_teatro_espejos_1797608564264.jpg',
    video_url: 'https://www.youtube.com/watch?v=_yg88oT7dTg',
    link_info: '',
    destacado: false,
    detalles: [
      'Fecha en vivo de Martín Tonello bajo el alter ego de Martín Groove, repasando las canciones de «Naranja Sucio» y su puesta escénica independiente.',
      'Una noche que cruza R&B, soul, funk, jazz y pop en el circuito porteño.',
    ],
  },
  {
    id: 'ci-wp-pantaleone',
    titulo: 'Pantaleone — Fechas en vivo y Gira Nacional',
    fecha: '2026-12-26T21:00:00-03:00',
    lugar: 'Buenos Aires y Provincia · Gira Nacional',
    disciplina: 'Música',
    genero_escala: 'Indie · Rock',
    resumen:
      'Damián Pantaleone continúa su calendario de recitales en vivo con fechas junto a Los Pérez García y La Portuaria.',
    imagen_url: '/src/assets/images/event_cine_sci_fi_1797608564591.jpg',
    video_url: 'https://www.youtube.com/watch?v=ArrkAKshDVY',
    link_info: '',
    destacado: false,
    detalles: [
      'El proyecto solista liderado por el músico y realizador audiovisual Damián Pantaleone continúa presentando el «Never In The Put@ Life Tour» en vivo.',
      'Con producción compartida junto a Maximiliano Rozemblum, suma fechas compartiendo escenario con referentes como Los Pérez García y La Portuaria.',
    ],
  },
  {
    id: 'ci-wp-consequence',
    titulo: 'Consequence of Energy — Gira y fechas «We Are One»',
    fecha: '2026-12-28T20:00:00-03:00',
    lugar: 'Circuito Latinoamericano · Fechas internacionales',
    disciplina: 'Música',
    genero_escala: 'Internacionales · Rock',
    resumen:
      'Tras su paso por Lollapalooza Chile, la banda sale de gira con nuevas fechas por Latinoamérica.',
    imagen_url: '/src/assets/images/event_cine_asiatico_1797608564776.jpg',
    video_url: '',
    link_info: '',
    destacado: false,
    detalles: [
      'La banda chilena Consequence of Energy anuncia fechas en vivo en el marco de su gira «We Are One».',
      'Con una propuesta cinematográfica e inmersiva, el grupo proyecta presentaciones por Brasil, Latinoamérica y Europa.',
    ],
  },
];
