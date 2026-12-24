import { useState } from 'react';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  Compass,
  Hammer,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Sun,
  Wrench,
} from 'lucide-react';
import {
  CONSTRUCTION_STAGES,
  LAYER_CONFIGS,
  MEP_NETWORKS,
  PROJECT_CONFIG,
} from '../config/projectConfig';
import type {
  CameraPresetId,
  ClipBounds,
  ClipMode,
  FloorFilter,
  LayerId,
  MepFilterId,
  SimulatorState,
  SolarDateId,
  SolarPositionInfo,
  TabId,
} from '../types/simulator';

interface BottomPanelProps {
  state: SimulatorState;
  solarInfo: SolarPositionInfo;
  clipBounds: ClipBounds;
  onSelectTab: (tab: TabId) => void;
  onChangeConstructionPct: (pct: number) => void;
  onTogglePlayBuild: () => void;
  onStartTour: () => void;
  onToggleLayer: (layer: LayerId) => void;
  onResetLayers: () => void;
  onSelectFloor: (floor: FloorFilter) => void;
  onSelectCameraPreset: (preset: CameraPresetId) => void;
  onToggleXray: (enabled: boolean) => void;
  onSelectMepFilter: (filter: MepFilterId) => void;
  onChangeSolarHour: (hour: number) => void;
  onChangeSolarDate: (date: SolarDateId) => void;
  onChangeNorthAzimuth: (deg: number) => void;
  onSelectClipMode: (mode: ClipMode) => void;
  onChangeClipOffset: (offset: number) => void;
}

const TABS: { id: TabId; label: string; icon: typeof Hammer }[] = [
  { id: 'construccion', label: 'Construcción', icon: Hammer },
  { id: 'capas', label: 'Capas', icon: Layers },
  { id: 'plantas', label: 'Plantas', icon: Building2 },
  { id: 'instalaciones', label: 'Instalaciones', icon: Wrench },
  { id: 'asoleamiento', label: 'Asoleamiento', icon: Sun },
  { id: 'cortes', label: 'Cortes', icon: Scissors },
];

const QUICK_CAMERAS: { id: CameraPresetId; label: string }[] = [
  { id: 'sala', label: 'Entrar a la sala' },
  { id: 'cocina', label: 'Cocina y comedor' },
  { id: 'master', label: 'Dormitorio máster' },
  { id: 'patio', label: 'Patio / Exterior' },
  { id: 'general', label: 'Vista general' },
];

const FLOOR_OPTIONS: { id: FloorFilter; label: string }[] = [
  { id: 'completa', label: 'Casa completa' },
  { id: 'cubierta', label: 'Cubierta' },
  { id: 'pa', label: 'Planta Alta' },
  { id: 'pb', label: 'Planta Baja' },
];

function formatHour(hourFloat: number): string {
  const h = Math.floor(hourFloat);
  const m = Math.round((hourFloat - h) * 60);
  const hh = String(m === 60 ? h + 1 : h).padStart(2, '0');
  const mm = String(m === 60 ? 0 : m).padStart(2, '0');
  return `${hh}:${mm}`;
}

function getCurrentStage(pct: number) {
  for (let i = CONSTRUCTION_STAGES.length - 1; i >= 0; i--) {
    if (pct >= CONSTRUCTION_STAGES[i].startPct) return CONSTRUCTION_STAGES[i];
  }
  return CONSTRUCTION_STAGES[0];
}

export function BottomPanel({
  state,
  solarInfo,
  clipBounds,
  onSelectTab,
  onChangeConstructionPct,
  onTogglePlayBuild,
  onStartTour,
  onToggleLayer,
  onResetLayers,
  onSelectFloor,
  onSelectCameraPreset,
  onToggleXray,
  onSelectMepFilter,
  onChangeSolarHour,
  onChangeSolarDate,
  onChangeNorthAzimuth,
  onSelectClipMode,
  onChangeClipOffset,
}: BottomPanelProps) {
  const [mobileCollapsed, setMobileCollapsed] = useState(false);
  const currentStage = getCurrentStage(state.constructionPct);
  const activeTabLabel = TABS.find((t) => t.id === state.activeTab)?.label ?? '';

  const selectedMep =
    state.mepFilter === 'todas'
      ? null
      : MEP_NETWORKS.find((n) => n.id === state.mepFilter) ?? null;

  const activeClipRange =
    state.clipMode === 'longitudinal'
      ? clipBounds.longitudinal
      : state.clipMode === 'transversal'
      ? clipBounds.transversal
      : state.clipMode === 'horizontal'
      ? clipBounds.horizontal
      : null;

  return (
    <section className="bottom-dock" aria-label="Controles del simulador 3D">
      <div className="dock-header-mobile">
        <span>
          Panel activo: <strong>{activeTabLabel}</strong>
        </span>
        <button
          type="button"
          className="btn btn--subtle"
          style={{ minHeight: 28, padding: '2px 8px' }}
          onClick={() => setMobileCollapsed((v) => !v)}
          aria-expanded={!mobileCollapsed}
        >
          {mobileCollapsed ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          {mobileCollapsed ? 'Mostrar' : 'Ocultar'}
        </button>
      </div>

      <div className={`tab-content ${mobileCollapsed ? 'tab-content--collapsed' : ''}`}>
        {/* 1. CONSTRUCCIÓN */}
        {state.activeTab === 'construccion' && (
          <div className="panel-stack">
            <div className="panel-row">
              <div className="slider-wrap">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={onTogglePlayBuild}
                  aria-label={state.isPlayingBuild ? 'Pausar obra' : 'Reproducir obra'}
                >
                  {state.isPlayingBuild ? <Pause size={15} /> : <Play size={15} />}
                  {state.isPlayingBuild ? 'Pausar obra' : 'Reproducir obra'}
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(state.constructionPct)}
                  onChange={(e) => onChangeConstructionPct(Number(e.target.value))}
                  aria-label="Progreso de construcción en porcentaje"
                />
                <span className="metric-readout">{Math.round(state.constructionPct)} %</span>
              </div>
              <button type="button" className="btn" onClick={onStartTour}>
                <Compass size={15} />
                Ver recorrido
              </button>
            </div>
            <div className="panel-row">
              <span className="helper-note">
                <span className="badge badge--amber" style={{ marginRight: 8 }}>
                  Simulación
                </span>
                <strong>{currentStage.label}:</strong> {currentStage.description}
              </span>
            </div>
          </div>
        )}

        {/* 2. CAPAS */}
        {state.activeTab === 'capas' && (
          <div className="panel-stack">
            <div className="panel-row">
              <div className="chip-grid" role="group" aria-label="Capas visibles del modelo">
                {LAYER_CONFIGS.map((layer) => {
                  const active = state.layers[layer.id];
                  return (
                    <button
                      key={layer.id}
                      type="button"
                      className={`layer-toggle ${active ? 'layer-toggle--on' : ''}`}
                      onClick={() => onToggleLayer(layer.id)}
                      aria-pressed={active}
                    >
                      <span
                        className="dot"
                        style={{ background: active ? '#38bdf8' : '#475569' }}
                      />
                      {layer.label}
                    </button>
                  );
                })}
              </div>
              <button type="button" className="btn btn--subtle" onClick={onResetLayers}>
                <RotateCcw size={14} />
                Restaurar
              </button>
            </div>
            <span className="helper-note">
              Las 8 capas se combinan con el avance constructivo y el filtro de planta activo.
            </span>
          </div>
        )}

        {/* 3. PLANTAS */}
        {state.activeTab === 'plantas' && (
          <div className="panel-stack">
            <div className="panel-row">
              <div className="chip-grid" role="group" aria-label="Selector de nivel">
                {FLOOR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`btn ${state.floorFilter === opt.id ? 'btn--primary' : ''}`}
                    onClick={() => onSelectFloor(opt.id)}
                    aria-pressed={state.floorFilter === opt.id}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <span className="helper-note">
                Niveles: PB +0,20 m · PA +2,90 m (lámina +2,70 m) · Cubierta +5,60 m
              </span>
            </div>
            <div className="chip-grid" role="group" aria-label="Cámaras rápidas por ambiente">
              {QUICK_CAMERAS.map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  className={`btn btn--subtle ${state.activePreset === cam.id ? 'btn--active' : ''}`}
                  onClick={() => onSelectCameraPreset(cam.id)}
                >
                  {cam.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 4. INSTALACIONES */}
        {state.activeTab === 'instalaciones' && (
          <div className="panel-stack">
            <div className="panel-row">
              <div className="chip-grid" role="group" aria-label="Filtros de redes técnicas">
                <button
                  type="button"
                  className={`btn ${state.mepFilter === 'todas' ? 'btn--active' : ''}`}
                  onClick={() => onSelectMepFilter('todas')}
                  aria-pressed={state.mepFilter === 'todas'}
                >
                  Todas
                </button>
                {MEP_NETWORKS.map((net) => (
                  <button
                    key={net.id}
                    type="button"
                    className={`btn ${state.mepFilter === net.id ? 'btn--active' : ''}`}
                    onClick={() => onSelectMepFilter(net.id)}
                    aria-pressed={state.mepFilter === net.id}
                  >
                    <span className="dot" style={{ background: net.colorHex }} />
                    {net.label}
                    {net.schematic && (
                      <span style={{ fontSize: '0.65rem', opacity: 0.78 }}>(Esq.)</span>
                    )}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={`btn ${state.xrayMode ? 'btn--primary' : 'btn--subtle'}`}
                onClick={() => onToggleXray(!state.xrayMode)}
                aria-pressed={state.xrayMode}
              >
                {state.xrayMode ? 'Salir de rayos X' : 'Activar rayos X'}
              </button>
            </div>
            <div className="mep-detail-box">
              {selectedMep ? (
                <>
                  <div>
                    <strong style={{ color: selectedMep.colorHex }}>{selectedMep.label}</strong>
                    {selectedMep.schematic && (
                      <span className="badge badge--amber" style={{ marginLeft: 8 }}>
                        Esquemático
                      </span>
                    )}
                    <div className="helper-note" style={{ marginTop: 2 }}>
                      {selectedMep.sourceNote}
                    </div>
                  </div>
                  <div className="mep-points">
                    {selectedMep.servedPoints.map((pt) => (
                      <span key={pt} className="mep-point-chip">
                        {pt}
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                <span className="helper-note">
                  Modo rayos X: muros y estructura semitransparentes en azul. Agua fría, desagüe y
                  electricidad siguen los esquemas de la lámina; agua caliente y datos se muestran
                  como <strong>Esquemático</strong>.
                </span>
              )}
            </div>
          </div>
        )}

        {/* 5. ASOLEAMIENTO */}
        {state.activeTab === 'asoleamiento' && (
          <div className="panel-stack">
            <div className="panel-row">
              <div className="slider-wrap">
                <span className="helper-note" style={{ whiteSpace: 'nowrap' }}>
                  Hora Ibarra:
                </span>
                <input
                  type="range"
                  min={PROJECT_CONFIG.solar.minHour}
                  max={PROJECT_CONFIG.solar.maxHour}
                  step={0.05}
                  value={state.solarHour}
                  onChange={(e) => onChangeSolarHour(Number(e.target.value))}
                  aria-label="Hora local de Ibarra para asoleamiento"
                />
                <span className="metric-readout">{formatHour(state.solarHour)}</span>
              </div>

              <div className="chip-grid" role="group" aria-label="Fechas solares">
                {PROJECT_CONFIG.solar.dates.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    className={`btn ${state.solarDate === d.id ? 'btn--primary' : ''}`}
                    onClick={() => onChangeSolarDate(d.id)}
                    aria-pressed={state.solarDate === d.id}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="panel-row">
              <span className="helper-note">
                Elevación: <strong>{solarInfo.elevationDeg.toFixed(1)}°</strong> · Azimut:{' '}
                <strong>{solarInfo.azimuthDeg.toFixed(0)}°</strong> · {PROJECT_CONFIG.solar.timezone}{' '}
                ({PROJECT_CONFIG.solar.coordinatesSource})
              </span>
              <div className="slider-wrap" style={{ maxWidth: 250, minWidth: 180 }}>
                <span className="helper-note" style={{ whiteSpace: 'nowrap' }}>
                  Norte:
                </span>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={state.northAzimuthDeg}
                  onChange={(e) => onChangeNorthAzimuth(Number(e.target.value))}
                  aria-label="Ajuste de azimut norte del modelo"
                />
                <span className="metric-readout" style={{ minWidth: 42 }}>
                  {state.northAzimuthDeg}°
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 6. CORTES */}
        {state.activeTab === 'cortes' && (
          <div className="panel-stack">
            <div className="panel-row">
              <div className="chip-grid" role="group" aria-label="Modo de corte">
                {(
                  [
                    ['none', 'Sin corte'],
                    ['longitudinal', 'Longitudinal'],
                    ['transversal', 'Transversal'],
                    ['horizontal', 'Horizontal'],
                  ] as [ClipMode, string][]
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    className={`btn ${state.clipMode === mode ? 'btn--primary' : ''}`}
                    onClick={() => onSelectClipMode(mode)}
                    aria-pressed={state.clipMode === mode}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {activeClipRange && (
                <div className="slider-wrap">
                  <span className="helper-note" style={{ whiteSpace: 'nowrap' }}>
                    {activeClipRange.label}:
                  </span>
                  <input
                    type="range"
                    min={activeClipRange.min}
                    max={activeClipRange.max}
                    step={0.05}
                    value={state.clipOffset}
                    onChange={(e) => onChangeClipOffset(Number(e.target.value))}
                    aria-label="Posición del plano de corte en metros"
                  />
                  <span className="metric-readout">{state.clipOffset.toFixed(2)} m</span>
                </div>
              )}
            </div>
            <span className="helper-note">
              Planos de recorte nativos WebGL compatibles con el modo rayos X y los filtros de
              planta. Al volver a «Sin corte» se eliminan los planos de los materiales.
            </span>
          </div>
        )}
      </div>

      {/* Barra fija inferior con exactamente seis pestañas */}
      <nav className="tabs-bar" role="tablist" aria-label="Seis pestañas de control">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = state.activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`tab-btn ${active ? 'tab-btn--active' : ''}`}
              onClick={() => {
                onSelectTab(tab.id);
                setMobileCollapsed(false);
              }}
            >
              <Icon size={17} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </section>
  );
}
