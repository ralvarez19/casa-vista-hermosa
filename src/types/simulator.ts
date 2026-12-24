export type TabId =
  | 'construccion'
  | 'capas'
  | 'plantas'
  | 'instalaciones'
  | 'asoleamiento'
  | 'cortes';

export type LayerId =
  | 'entorno'
  | 'jardineria'
  | 'fachada'
  | 'mobiliario'
  | 'muros'
  | 'estructura'
  | 'cimentacion'
  | 'instalaciones';

export type NodeLevel = 'terreno' | 'pb' | 'pa' | 'cubierta';

export type FloorFilter = 'completa' | 'cubierta' | 'pa' | 'pb';

export type CameraPresetId =
  | 'general'
  | 'sala'
  | 'cocina'
  | 'master'
  | 'patio'
  | 'nivel_pb'
  | 'nivel_pa'
  | 'nivel_cubierta'
  | 'terraza'
  | 'atardecer';

export type MepNetworkId =
  | 'agua_fria'
  | 'agua_caliente'
  | 'desague'
  | 'electricidad'
  | 'datos';

export type MepFilterId = 'todas' | MepNetworkId;

export type SolarDateId = 'mar21' | 'jun21' | 'dic21';

export type ClipMode = 'none' | 'longitudinal' | 'transversal' | 'horizontal';

export type ConstructionStage = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type MaterialRole =
  | 'structure'
  | 'wall'
  | 'glass'
  | 'finish'
  | 'furniture'
  | 'mep'
  | 'environment';

export interface SimNodeMeta {
  level: NodeLevel;
  layer: LayerId;
  stage: ConstructionStage;
  /** Normalizado 0..1 dentro de la etapa para escalonar aparición */
  stageOrder?: number;
  mepSystem?: MepNetworkId;
  mepRole?: 'pipe' | 'fixture';
  schematic?: boolean;
  materialRole: MaterialRole;
  /** Visible solo durante excavación (etapa 1) */
  excavationOnly?: boolean;
}

export interface CameraPresetConfig {
  id: CameraPresetId;
  label: string;
  /** Posición en coordenadas Blender (x, y, z) en metros */
  positionBlender: [number, number, number];
  /** Punto objetivo en coordenadas Blender (x, y, z) en metros */
  targetBlender: [number, number, number];
  /** Nivel compatible que se activará automáticamente si es necesario */
  compatibleFloor?: FloorFilter;
  fov?: number;
}

export interface ConstructionStageInfo {
  stage: ConstructionStage;
  label: string;
  description: string;
  startPct: number;
  endPct: number;
}

export interface LayerConfig {
  id: LayerId;
  label: string;
  defaultVisible: boolean;
}

export interface MepNetworkConfig {
  id: MepNetworkId;
  label: string;
  colorHex: string;
  schematic: boolean;
  sourceNote: string;
  servedPoints: string[];
}

export interface TourStopConfig {
  id: string;
  title: string;
  subtitle: string;
  preset: CameraPresetId;
  floor: FloorFilter;
  solarHour?: number;
  durationMs: number;
}

export interface SolarPositionInfo {
  elevationDeg: number;
  azimuthDeg: number;
  isDaylight: boolean;
  interiorWarmth: number; // 0 (día) -> 1 (atardecer/noche)
}

export interface ClipBounds {
  longitudinal: { min: number; max: number; label: string };
  transversal: { min: number; max: number; label: string };
  horizontal: { min: number; max: number; label: string };
}

export interface SimulatorState {
  activeTab: TabId;
  constructionPct: number;
  isPlayingBuild: boolean;
  layers: Record<LayerId, boolean>;
  floorFilter: FloorFilter;
  xrayMode: boolean;
  mepFilter: MepFilterId;
  solarHour: number; // 6.0 a 20.5
  solarDate: SolarDateId;
  northAzimuthDeg: number;
  clipMode: ClipMode;
  clipOffset: number; // metros
  tourActive: boolean;
  tourPaused: boolean;
  tourStepIndex: number;
  tourCompleted: boolean;
  howToGetOpen: boolean;
  activePreset: CameraPresetId | null;
}
