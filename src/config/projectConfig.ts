import type {
  CameraPresetConfig,
  ConstructionStageInfo,
  LayerConfig,
  LayerId,
  MepNetworkConfig,
  SolarDateId,
  TourStopConfig,
} from '../types/simulator';

export const PROJECT_CONFIG = {
  property: {
    name: 'Casa 1',
    location: 'El Tejar, Ibarra',
    country: 'Ecuador',
    parish: 'San Francisco',
    cadastralKey: '10010415167002000000000',
    landAreaM2: 288.55,
    /** Frente catastral principal (editable); otra ficha registra 12.00 m */
    frontageM: 12.66,
    alternateFrontageM: 12.0,
    /** Fondo gráfico aproximado sujeto a verificación de linderos */
    depthApproxM: 22.8,
    builtAreaTotalM2: 171.69,
    builtAreaBreakdown: {
      pb: 87.1,
      pa: 78.2,
      cubierta: 6.39,
    },
    bedrooms: 4,
    bathroomsText: '3 baños y medio',
    parkingText: 'Estacionamiento lateral descubierto (1 plaza en plano)',
    levelsM: {
      ground: 0.0,
      pb: 0.2,
      /** Cortes y modelo Blender usan +2.90 m; la planta arquitectónica rotula +2.70 m */
      pa: 2.9,
      paPlanLabel: 2.7,
      cubierta: 5.6,
      stairBoxRoof: 7.93,
    },
    provisionalMeasures: {
      rearSlidingDoorW: 2.13,
      rearSlidingDoorH: 2.21,
      terracePlanterFrontMaxH: 0.2,
    },
  },
  solar: {
    /**
     * Coordenadas convertidas desde el certificado catastral municipal (UTM 17S:
     * 821506.8347 E / 10036232.6701 N -> El Tejar, Ibarra).
     * Etiquetado como referencial hasta corroborar con el pin y el azimut exacto en sitio.
     */
    latitude: 0.327389,
    longitude: -78.111884,
    coordinatesSource: 'Certificado catastral municipal (UTM 17S) · Referencial',
    timezone: 'America/Guayaquil',
    utcOffsetHours: -5,
    defaultNorthAzimuthDeg: 0,
    minHour: 6.0,
    maxHour: 20.5,
    defaultHour: 10.5,
    dates: [
      { id: 'mar21' as SolarDateId, label: '21 marzo', dayOfYear: 80, note: 'Equinoccio de marzo' },
      { id: 'jun21' as SolarDateId, label: '21 junio', dayOfYear: 172, note: 'Solsticio de junio' },
      { id: 'dic21' as SolarDateId, label: '21 diciembre', dayOfYear: 355, note: 'Solsticio de diciembre' },
    ],
  },
  commercial: {
    /** Datos de borrador provenientes de texts.json; activar solo al confirmar vigencia */
    showPrices: false,
    precioObraGris: 'USD 125.000',
    precioTerminada: 'USD 130.000',
    ctaLabel: 'Agenda tu visita',
    /** Mantener vacío y oculto mientras no exista un número confirmado */
    telefono: '',
    disclaimer:
      'Proyección 3D referencial. Acabados, cerramiento y condiciones según contrato. Sin mobiliario.',
  },
  access: {
    videoUrl: '/media/ruta-1-1km.mp4',
    startPointName: 'Polideportivo de Los Ceibos',
    startPinUrl: 'https://maps.app.goo.gl/XiNyicGvzGjrvnXq9',
    sharedRoadName: 'Av. El Retorno → Av. Río Aguarico (tramo común)',
    branchRoadName: 'Vía Santa Rosa del Tejar (dos rutas desde 4 min)',
    destinationSectorName: 'La Pradera 2 · El Tejar, Ibarra',
    sitePinName: 'Ubicación de Casa 1 (Obra)',
    sitePinUrl: 'https://maps.app.goo.gl/bR9zn7N7nwR7AUAA6',
    nearbyLandmarkName: 'El Alpargate de los Tejares (referencia posterior, más adelante)',
    routes: [
      {
        id: 'ruta-1-1' as const,
        label: 'Ruta Principal · 1,1 km',
        badge: '4 min · 1,1 km',
        tag: 'Ruta Principal',
        accentHex: '#38bdf8',
        summary:
          'Ingreso más directo desde el Polideportivo Los Ceibos por Av. El Retorno, tramo recto de Río Aguarico y giro hacia Vía Sta. Rosa del Tejar hasta La Pradera 2.',
        videoUrl: '/media/ruta-1-1km.mp4',
        steps: [
          'Punto A: Polideportivo de Los Ceibos (Av. El Retorno)',
          'Tramo común por Av. Río Aguarico hacia el sureste',
          'Subida por Vía Sta. Rosa del Tejar hasta el ingreso',
          'Punto B: Casa 1 en Venta (La Pradera 2, antes de El Alpargate)',
        ],
      },
      {
        id: 'ruta-1-3' as const,
        label: 'Ruta Alterna · 1,3 km',
        badge: '4 min · 1,3 km',
        tag: 'Vía Sta. Rosa · El Gran Jardín',
        accentHex: '#f59e0b',
        summary:
          'Recorrido por Av. El Retorno y Av. Río Aguarico pasando junto a El Gran Jardín Eventos, con curva amplia hacia Vía Sta. Rosa del Tejar hasta La Pradera 2.',
        videoUrl: '/media/ruta-1-3km.mp4',
        steps: [
          'Punto A: Polideportivo de Los Ceibos (Av. El Retorno)',
          'Av. Río Aguarico pasando junto a El Gran Jardín Eventos',
          'Curva superior por Vía Sta. Rosa del Tejar (zona tranquila)',
          'Destino: Casa 1 en Venta (La Pradera 2 · El Tejar)',
        ],
      },
    ],
  },
  model: {
    /**
     * Ruta opcional a un archivo .glb exportado desde Blender.
     * Si es null o falla la carga, se usa la geometría procedimental nativa.
     */
    glbUrl: (import.meta.env.VITE_MODEL_GLB_URL as string | undefined) || null,
  },
} as const;

export const CONSTRUCTION_STAGES: ConstructionStageInfo[] = [
  {
    stage: 0,
    label: 'Terreno inicial',
    description: 'Lote en El Tejar, acera, calle adoquinada y entorno residencial.',
    startPct: 0,
    endPct: 5,
  },
  {
    stage: 1,
    label: 'Excavación y preparación',
    description: 'Desbroce, trazado de ejes y excavación para plintos y cadenas.',
    startPct: 5,
    endPct: 16,
  },
  {
    stage: 2,
    label: 'Cimentación y contrapiso',
    description: 'Plintos, cadenas y fundición de contrapiso (+0,20 m) antes de levantar muros.',
    startPct: 16,
    endPct: 32,
  },
  {
    stage: 3,
    label: 'Estructura, gradas y losas',
    description: 'Columnas, vigas, escaleras en U y losas de entrepiso (+2,90 m) y cubierta (+5,60 m).',
    startPct: 32,
    endPct: 52,
  },
  {
    stage: 4,
    label: 'Mampostería y segunda planta',
    description: 'Bloque en planta baja, nichos, planta alta, caja de gradas y pretiles.',
    startPct: 52,
    endPct: 72,
  },
  {
    stage: 5,
    label: 'Fachada, ventanales y acabados',
    description: 'Enlucidos, aluminio negro, corrediza posterior, balcón, pisos y jardinera (≤ 20 cm).',
    startPct: 72,
    endPct: 88,
  },
  {
    stage: 6,
    label: 'Jardinería y mobiliario',
    description: 'Cerramiento frontal, losetas, vegetación exterior y mobiliario ilustrativo.',
    startPct: 88,
    endPct: 100,
  },
];

export const LAYER_CONFIGS: LayerConfig[] = [
  { id: 'entorno', label: 'Entorno', defaultVisible: true },
  { id: 'jardineria', label: 'Jardinería', defaultVisible: true },
  { id: 'fachada', label: 'Fachada', defaultVisible: true },
  { id: 'mobiliario', label: 'Mobiliario', defaultVisible: true },
  { id: 'muros', label: 'Muros y acabados', defaultVisible: true },
  { id: 'estructura', label: 'Estructura', defaultVisible: true },
  { id: 'cimentacion', label: 'Cimentación', defaultVisible: true },
  { id: 'instalaciones', label: 'Instalaciones', defaultVisible: false },
];

export const DEFAULT_LAYERS_STATE: Record<LayerId, boolean> = LAYER_CONFIGS.reduce(
  (acc, item) => {
    acc[item.id] = item.defaultVisible;
    return acc;
  },
  {} as Record<LayerId, boolean>
);

export const MEP_NETWORKS: MepNetworkConfig[] = [
  {
    id: 'agua_fria',
    label: 'Agua fría',
    colorHex: '#38bdf8',
    schematic: false,
    sourceNote: 'Basado en la lámina de instalaciones hidráulicas (medidor frontal y CAP).',
    servedPoints: [
      'Medidor frontal y llave de paso',
      'Baño social PB',
      'Fregadero de cocina',
      'Baño dormitorio PB y área de lavado',
      'Baño máster y baño compartido PA',
    ],
  },
  {
    id: 'agua_caliente',
    label: 'Agua caliente',
    colorHex: '#f87171',
    schematic: true,
    sourceNote: 'Esquemático: recorrido inferido desde el área de lavado (no detallado en lámina).',
    servedPoints: [
      'Calefón / equipo térmico (área de lavado)',
      'Fregadero de cocina',
      'Ducha y lavamanos dormitorio PB',
      'Ducha y lavamanos baño máster y compartido PA',
    ],
  },
  {
    id: 'desague',
    label: 'Desagüe',
    colorHex: '#4ade80',
    schematic: false,
    sourceNote: 'Basado en la lámina hidráulica (ramales PVC, sumideros, BALL y cajas de revisión CR).',
    servedPoints: [
      'Cajas de revisión (CR) en retiro lateral y frontal',
      'Bajantes de aguas lluvias (BALL) desde terraza',
      'Sanitarios y duchas PB y PA',
      'Fregadero, lavandería y sumideros de patio',
    ],
  },
  {
    id: 'electricidad',
    label: 'Electricidad',
    colorHex: '#facc15',
    schematic: false,
    sourceNote: 'Basado en la lámina eléctrica (medidor frontal, tablero de control y circuitos PB/PA).',
    servedPoints: [
      'Medidor en lindero frontal y tablero de control',
      'Iluminación de sala, comedor, nichos y fachada',
      'Circuitos de cocina (isla, horno, refrigeradora)',
      'Iluminación y tomacorrientes en dormitorios PA y terraza',
    ],
  },
  {
    id: 'datos',
    label: 'Datos / Internet',
    colorHex: '#22d3ee',
    schematic: true,
    sourceNote: 'Esquemático: acometida y distribución interior sugerida (no especificada en lámina).',
    servedPoints: [
      'Acometida frontal y router principal en sala / mueble TV',
      'Punto de red en hall de distribución PA',
      'Puntos de red en dormitorio máster y dormitorios secundarios',
    ],
  },
];

export const CAMERA_PRESETS: Record<string, CameraPresetConfig> = {
  general: {
    id: 'general',
    label: 'Vista general',
    positionBlender: [18.5, -14.8, 7.2],
    targetBlender: [5.4, 3.8, 2.7],
    compatibleFloor: 'completa',
  },
  sala: {
    id: 'sala',
    label: 'Entrar a la sala',
    positionBlender: [4.35, 4.15, 1.62],
    targetBlender: [5.65, 1.35, 1.15],
    compatibleFloor: 'pb',
  },
  cocina: {
    id: 'cocina',
    label: 'Cocina y comedor',
    positionBlender: [5.35, 3.7, 1.72],
    targetBlender: [2.1, 6.45, 1.15],
    compatibleFloor: 'pb',
  },
  master: {
    id: 'master',
    label: 'Dormitorio máster',
    positionBlender: [3.95, -0.9, 4.42],
    targetBlender: [6.4, 0.85, 3.85],
    compatibleFloor: 'pa',
  },
  patio: {
    id: 'patio',
    label: 'Patio / Picnic',
    positionBlender: [11.6, 17.8, 3.6],
    targetBlender: [2.8, 15.2, 1.4],
    compatibleFloor: 'completa',
  },
  terraza: {
    id: 'terraza',
    label: 'Terraza',
    positionBlender: [1.15, -0.35, 7.25],
    targetBlender: [5.05, 2.35, 6.1],
    compatibleFloor: 'cubierta',
  },
  atardecer: {
    id: 'atardecer',
    label: 'Fachada atardecer',
    positionBlender: [16.8, -14.2, 4.3],
    targetBlender: [4.9, 1.8, 2.5],
    compatibleFloor: 'completa',
  },
  nivel_pb: {
    id: 'nivel_pb',
    label: 'Planta Baja',
    positionBlender: [12.5, -6.5, 15.8],
    targetBlender: [4.6, 6.2, 0.8],
    compatibleFloor: 'pb',
  },
  nivel_pa: {
    id: 'nivel_pa',
    label: 'Planta Alta',
    positionBlender: [12.2, -7.2, 15.2],
    targetBlender: [4.2, 3.8, 3.6],
    compatibleFloor: 'pa',
  },
  nivel_cubierta: {
    id: 'nivel_cubierta',
    label: 'Cubierta',
    positionBlender: [13.2, -8.0, 15.8],
    targetBlender: [4.2, 4.0, 6.0],
    compatibleFloor: 'cubierta',
  },
};

export const GUIDED_TOUR_STOPS: TourStopConfig[] = [
  {
    id: 'fachada',
    title: 'Fachada principal y accesos',
    subtitle: 'Volúmenes contemporáneos, balcón frontal y estacionamiento lateral descubierto.',
    preset: 'general',
    floor: 'completa',
    solarHour: 10.5,
    durationMs: 5200,
  },
  {
    id: 'sala',
    title: 'Sala iluminada y muro de nichos',
    subtitle: 'Espacio social abierto con gran ventanal frontal y luz indirecta.',
    preset: 'sala',
    floor: 'pb',
    solarHour: 11.0,
    durationMs: 5000,
  },
  {
    id: 'cocina',
    title: 'Cocina con isla y comedor',
    subtitle: 'Integración directa hacia el patio posterior mediante mampara de vidrio.',
    preset: 'cocina',
    floor: 'pb',
    solarHour: 11.5,
    durationMs: 5000,
  },
  {
    id: 'planta_alta',
    title: 'Planta alta y dormitorio máster',
    subtitle: 'Suite frontal con balcón, dos dormitorios secundarios y corrediza posterior.',
    preset: 'master',
    floor: 'pa',
    solarHour: 14.5,
    durationMs: 5200,
  },
  {
    id: 'terraza',
    title: 'Terraza accesible y jardinera',
    subtitle: 'Espacio abierto en cubierta (+5,60 m) con jardinera frontal (≤ 20 cm) y vista a Ibarra.',
    preset: 'terraza',
    floor: 'cubierta',
    solarHour: 16.5,
    durationMs: 5200,
  },
  {
    id: 'atardecer',
    title: 'Vista exterior al atardecer',
    subtitle: 'Iluminación cálida de fachada, apliques y cierre de preventa.',
    preset: 'atardecer',
    floor: 'completa',
    solarHour: 18.25,
    durationMs: 6000,
  },
];
