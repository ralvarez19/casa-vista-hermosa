import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomPanel } from './components/BottomPanel';
import { HowToGetModal } from './components/HowToGetModal';
import { TopBar } from './components/TopBar';
import {
  CAMERA_PRESETS,
  DEFAULT_LAYERS_STATE,
  GUIDED_TOUR_STOPS,
  PROJECT_CONFIG,
} from './config/projectConfig';
import { SceneController } from './scene/SceneController';
import { computeSolarPosition } from './scene/SolarLightingSystem';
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
} from './types/simulator';

const INITIAL_STATE: SimulatorState = {
  activeTab: 'construccion',
  constructionPct: 100,
  isPlayingBuild: false,
  layers: { ...DEFAULT_LAYERS_STATE },
  floorFilter: 'completa',
  xrayMode: false,
  mepFilter: 'todas',
  solarHour: PROJECT_CONFIG.solar.defaultHour,
  solarDate: 'mar21',
  northAzimuthDeg: PROJECT_CONFIG.solar.defaultNorthAzimuthDeg,
  clipMode: 'none',
  clipOffset: 0,
  tourActive: false,
  tourPaused: false,
  tourStepIndex: 0,
  tourCompleted: false,
  howToGetOpen: false,
  activePreset: 'general',
};

const INITIAL_CLIP_BOUNDS: ClipBounds = {
  longitudinal: { min: -7, max: 7, label: 'Eje X (frente lateral)' },
  transversal: { min: -13, max: 11, label: 'Eje Z (frente a fondo)' },
  horizontal: { min: 0, max: 8.2, label: 'Altura Y (nivel)' },
};

export function App() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SceneController | null>(null);

  const [state, setState] = useState<SimulatorState>(INITIAL_STATE);
  const [loading, setLoading] = useState(true);
  const [modelSource, setModelSource] = useState<'procedural' | 'glb'>('procedural');
  const [clipBounds, setClipBounds] = useState<ClipBounds>(INITIAL_CLIP_BOUNDS);
  const [solarInfo, setSolarInfo] = useState<SolarPositionInfo>(() =>
    computeSolarPosition(PROJECT_CONFIG.solar.defaultHour, 'mar21')
  );

  // Inicializar SceneController una sola vez
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const controller = new SceneController(el, {
      onLoaded: ({ source, clipBounds: bounds }) => {
        setModelSource(source);
        setClipBounds(bounds);
        setLoading(false);
      },
      onSolarUpdate: (info) => {
        setSolarInfo(info);
      },
      onUserCameraTakeover: () => {
        // Si el usuario toma control manual durante el tour, pausamos suavemente el tour
        setState((prev) =>
          prev.tourActive && !prev.tourPaused
            ? { ...prev, tourPaused: true, activePreset: null }
            : prev.activePreset
            ? { ...prev, activePreset: null }
            : prev
        );
      },
    });

    controllerRef.current = controller;
    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  // Sincronizar estado con SceneController
  useEffect(() => {
    controllerRef.current?.applyState(state);
  }, [state]);

  // Reproducción continua del progreso de construcción (Play/Pausa)
  useEffect(() => {
    if (!state.isPlayingBuild) return;
    let lastTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const dtSec = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      setState((prev) => {
        if (!prev.isPlayingBuild) return prev;
        const nextPct = prev.constructionPct + dtSec * 12; // ~8.3s de 0 a 100%
        if (nextPct >= 100) {
          return { ...prev, constructionPct: 100, isPlayingBuild: false };
        }
        return { ...prev, constructionPct: nextPct };
      });
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [state.isPlayingBuild]);

  // Secuenciador del Tour guiado automático
  useEffect(() => {
    if (!state.tourActive || state.tourPaused) return;
    const stop = GUIDED_TOUR_STOPS[state.tourStepIndex];
    if (!stop) return;

    controllerRef.current?.goToPreset(stop.preset, 1300);

    const timer = window.setTimeout(() => {
      setState((prev) => {
        if (!prev.tourActive || prev.tourPaused) return prev;
        const nextIdx = prev.tourStepIndex + 1;
        if (nextIdx >= GUIDED_TOUR_STOPS.length) {
          return {
            ...prev,
            tourActive: false,
            tourPaused: false,
            tourCompleted: true,
          };
        }
        const nextStop = GUIDED_TOUR_STOPS[nextIdx];
        return {
          ...prev,
          tourStepIndex: nextIdx,
          floorFilter: nextStop.floor,
          solarHour: nextStop.solarHour ?? prev.solarHour,
          activePreset: nextStop.preset,
        };
      });
    }, stop.durationMs);

    return () => window.clearTimeout(timer);
  }, [state.tourActive, state.tourPaused, state.tourStepIndex]);

  const handleSelectTab = useCallback((tab: TabId) => {
    setState((prev) => ({
      ...prev,
      activeTab: tab,
      // Al entrar a Instalaciones activamos rayos X automáticamente
      xrayMode: tab === 'instalaciones' ? true : prev.xrayMode,
    }));
  }, []);

  const handleTogglePlayBuild = useCallback(() => {
    setState((prev) => {
      const restarting = !prev.isPlayingBuild && prev.constructionPct >= 99.5;
      return {
        ...prev,
        tourActive: false,
        tourCompleted: false,
        constructionPct: restarting ? 0 : prev.constructionPct,
        isPlayingBuild: !prev.isPlayingBuild,
      };
    });
  }, []);

  const handleChangeConstructionPct = useCallback((pct: number) => {
    setState((prev) => ({
      ...prev,
      constructionPct: Math.max(0, Math.min(100, pct)),
      isPlayingBuild: false,
    }));
  }, []);

  const handleStartTour = useCallback(() => {
    const first = GUIDED_TOUR_STOPS[0];
    setState((prev) => ({
      ...prev,
      constructionPct: 100,
      isPlayingBuild: false,
      xrayMode: false,
      clipMode: 'none',
      layers: { ...DEFAULT_LAYERS_STATE },
      floorFilter: first.floor,
      solarHour: first.solarHour ?? prev.solarHour,
      tourActive: true,
      tourPaused: false,
      tourCompleted: false,
      tourStepIndex: 0,
      activePreset: first.preset,
    }));
  }, []);

  const handleToggleTourPause = useCallback(() => {
    setState((prev) => ({ ...prev, tourPaused: !prev.tourPaused }));
  }, []);

  const handleExitTour = useCallback(() => {
    setState((prev) => ({
      ...prev,
      tourActive: false,
      tourPaused: false,
      tourCompleted: false,
    }));
  }, []);

  const handleToggleLayer = useCallback((layer: LayerId) => {
    setState((prev) => ({
      ...prev,
      layers: {
        ...prev.layers,
        [layer]: !prev.layers[layer],
      },
    }));
  }, []);

  const handleResetLayers = useCallback(() => {
    setState((prev) => ({
      ...prev,
      layers: { ...DEFAULT_LAYERS_STATE },
    }));
  }, []);

  const handleSelectFloor = useCallback((floor: FloorFilter) => {
    const presetMap: Record<FloorFilter, CameraPresetId> = {
      completa: 'general',
      pb: 'nivel_pb',
      pa: 'nivel_pa',
      cubierta: 'nivel_cubierta',
    };
    const preset = presetMap[floor];
    setState((prev) => ({
      ...prev,
      floorFilter: floor,
      activePreset: preset,
      tourActive: false,
    }));
    controllerRef.current?.goToPreset(preset, 1050);
  }, []);

  const handleSelectCameraPreset = useCallback((presetId: CameraPresetId) => {
    const cfg = CAMERA_PRESETS[presetId];
    setState((prev) => ({
      ...prev,
      floorFilter: cfg?.compatibleFloor ?? prev.floorFilter,
      activePreset: presetId,
      tourActive: false,
    }));
    controllerRef.current?.goToPreset(presetId, 1050);
  }, []);

  const handleToggleXray = useCallback((enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      xrayMode: enabled,
    }));
  }, []);

  const handleSelectMepFilter = useCallback((filter: MepFilterId) => {
    setState((prev) => ({
      ...prev,
      xrayMode: true,
      mepFilter: filter,
    }));
  }, []);

  const handleChangeSolarHour = useCallback((hour: number) => {
    setState((prev) => ({ ...prev, solarHour: hour }));
  }, []);

  const handleChangeSolarDate = useCallback((date: SolarDateId) => {
    setState((prev) => ({ ...prev, solarDate: date }));
  }, []);

  const handleChangeNorthAzimuth = useCallback((deg: number) => {
    setState((prev) => ({ ...prev, northAzimuthDeg: deg }));
  }, []);

  const handleSelectClipMode = useCallback((mode: ClipMode) => {
    const defaultOffset = controllerRef.current?.getDefaultClipOffset(mode) ?? 0;
    setState((prev) => ({
      ...prev,
      clipMode: mode,
      clipOffset: mode === 'none' ? 0 : defaultOffset,
    }));
  }, []);

  const handleChangeClipOffset = useCallback((offset: number) => {
    setState((prev) => ({ ...prev, clipOffset: offset }));
  }, []);

  return (
    <main className="app-shell">
      <div
        ref={viewportRef}
        className="viewport-canvas"
        aria-label="Visor 3D interactivo de Casa 1 en El Tejar, Ibarra"
      />

      {loading && (
        <div className="loading-overlay" role="status" aria-live="polite">
          <div className="spinner" />
          <div style={{ fontWeight: 700, fontSize: '1rem' }}>Cargando Casa 1 · El Tejar, Ibarra</div>
          <div className="helper-note">Preparando geometría 3D, materiales PBR y cielo solar…</div>
        </div>
      )}

      <TopBar
        state={state}
        modelSource={modelSource}
        onStartTour={handleStartTour}
        onToggleTourPause={handleToggleTourPause}
        onExitTour={handleExitTour}
        onOpenHowToGet={() => setState((prev) => ({ ...prev, howToGetOpen: true }))}
        onDisableXray={() => handleToggleXray(false)}
      />

      <BottomPanel
        state={state}
        solarInfo={solarInfo}
        clipBounds={clipBounds}
        onSelectTab={handleSelectTab}
        onChangeConstructionPct={handleChangeConstructionPct}
        onTogglePlayBuild={handleTogglePlayBuild}
        onStartTour={handleStartTour}
        onToggleLayer={handleToggleLayer}
        onResetLayers={handleResetLayers}
        onSelectFloor={handleSelectFloor}
        onSelectCameraPreset={handleSelectCameraPreset}
        onToggleXray={handleToggleXray}
        onSelectMepFilter={handleSelectMepFilter}
        onChangeSolarHour={handleChangeSolarHour}
        onChangeSolarDate={handleChangeSolarDate}
        onChangeNorthAzimuth={handleChangeNorthAzimuth}
        onSelectClipMode={handleSelectClipMode}
        onChangeClipOffset={handleChangeClipOffset}
      />

      <HowToGetModal
        open={state.howToGetOpen}
        onClose={() => setState((prev) => ({ ...prev, howToGetOpen: false }))}
      />
    </main>
  );
}
export default App;
