import * as THREE from 'three';
import {
  CAMERA_PRESETS,
  CONSTRUCTION_STAGES,
  PROJECT_CONFIG,
} from '../config/projectConfig';
import type {
  CameraPresetId,
  ClipBounds,
  FloorFilter,
  MepFilterId,
  NodeLevel,
  SimNodeMeta,
  SimulatorState,
  SolarPositionInfo,
} from '../types/simulator';
import { CameraRig } from './CameraRig';
import { ClippingController } from './ClippingController';
import { loadHouseModel, type LoadedHouseModel } from './HouseModelAdapter';
import { createMaterialLibrary, type MaterialLibrary } from './materials';
import { SolarLightingSystem } from './SolarLightingSystem';

export interface SceneCallbacks {
  onLoaded: (info: { source: 'procedural' | 'glb'; clipBounds: ClipBounds }) => void;
  onSolarUpdate: (info: SolarPositionInfo) => void;
  onUserCameraTakeover: () => void;
}

function matchesFloor(level: NodeLevel, filter: FloorFilter): boolean {
  if (filter === 'completa') return true;
  if (level === 'terreno') return true;
  if (filter === 'pb') return level === 'pb';
  if (filter === 'pa') return level === 'pb' || level === 'pa';
  if (filter === 'cubierta') return true;
  return true;
}

export class SceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private mats: MaterialLibrary;
  private lighting: SolarLightingSystem;
  private cameraRig: CameraRig;
  private clipping: ClippingController;
  private model: LoadedHouseModel | null = null;
  private callbacks: SceneCallbacks;
  private rafId = 0;
  private disposed = false;
  private lastState: SimulatorState | null = null;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth || 1, container.clientHeight || 1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xdce6f2, 0.0032);

    this.mats = createMaterialLibrary();
    this.lighting = new SolarLightingSystem(this.scene, this.mats);
    this.cameraRig = new CameraRig(
      this.renderer.domElement,
      (container.clientWidth || 1) / Math.max(1, container.clientHeight || 1),
      () => this.callbacks.onUserCameraTakeover()
    );
    this.cameraRig.setImmediate(CAMERA_PRESETS.general);

    this.clipping = new ClippingController(
      this.renderer,
      this.scene,
      new THREE.Box3(new THREE.Vector3(-8, 0, -12), new THREE.Vector3(8, 8.2, 12))
    );
    this.clipping.registerMaterials(this.mats.all);

    window.addEventListener('resize', this.handleResize);
    this.initModel();
    this.loop(performance.now());
  }

  private async initModel() {
    const loaded = await loadHouseModel(this.mats, PROJECT_CONFIG.model.glbUrl);
    if (this.disposed) {
      loaded.dispose();
      return;
    }

    this.model = loaded;
    this.scene.add(loaded.root);
    this.lighting.setInteriorLights(loaded.interiorLights);
    this.clipping.setBounds(loaded.bounds);

    // Registrar también materiales externos si vinieran de un GLB
    const extraMats: THREE.Material[] = [];
    loaded.originalMaterials.forEach((mat) => {
      if (Array.isArray(mat)) extraMats.push(...mat);
      else extraMats.push(mat);
    });
    this.clipping.registerMaterials(extraMats);

    this.callbacks.onLoaded({
      source: loaded.source,
      clipBounds: this.clipping.getClipBounds(),
    });

    if (this.lastState) {
      this.applyState(this.lastState);
    }
  }

  private handleResize = () => {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w <= 0 || h <= 0) return;
    this.renderer.setSize(w, h);
    this.cameraRig.resize(w, h);
  };

  goToPreset(presetId: CameraPresetId, durationMs = 1050) {
    const preset = CAMERA_PRESETS[presetId];
    if (preset) {
      this.cameraRig.transitionTo(preset, durationMs);
    }
  }

  getDefaultClipOffset(mode: SimulatorState['clipMode']): number {
    return this.clipping.getDefaultOffset(mode);
  }

  applyState(state: SimulatorState) {
    this.lastState = state;

    // 1. Asoleamiento e iluminación
    const solarInfo = this.lighting.update(state.solarHour, state.solarDate, state.northAzimuthDeg);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(solarInfo.isDaylight ? 0xd9e4f0 : 0x0d1524);
    }
    this.callbacks.onSolarUpdate(solarInfo);

    // 2. Planos de corte nativos
    this.clipping.update(state.clipMode, state.clipOffset);

    if (!this.model) return;

    // 3. Composición determinista: Progreso × Capas × Plantas × Rayos X / Instalaciones
    const pct = state.constructionPct;
    const xray = state.xrayMode;
    const mepFilter: MepFilterId = state.mepFilter;

    for (const mesh of this.model.taggedMeshes) {
      const meta = mesh.userData.simMeta as SimNodeMeta;
      const baseY = (mesh.userData.baseY as number) ?? mesh.position.y;
      const origMat = this.model.originalMaterials.get(mesh);

      // ¿Está habilitada su capa? (En modo Rayos X las instalaciones siempre se muestran)
      const layerOn =
        meta.layer === 'instalaciones' ? xray || state.layers.instalaciones : state.layers[meta.layer];

      // ¿Corresponde al filtro de planta?
      let floorOn = matchesFloor(meta.level, state.floorFilter);
      // Al aislar PB o PA ocultamos la losa superior inmediata para poder inspeccionar desde arriba
      if (state.floorFilter === 'pb' && meta.level === 'pa') floorOn = false;
      if (state.floorFilter === 'pb' && meta.level === 'cubierta') floorOn = false;
      if (state.floorFilter === 'pa' && meta.level === 'cubierta') floorOn = false;
      // Al aislar PB ocultamos cielo raso / losa superior que taparía el interior
      if (state.floorFilter === 'pb' && mesh.name.includes('Losa_Entrepiso')) floorOn = false;
      if (state.floorFilter === 'pa' && mesh.name.includes('Losa_Cubierta')) floorOn = false;

      // ¿Alcanzado por el progreso de construcción (0..100%)?
      const stageCfg = CONSTRUCTION_STAGES[meta.stage];
      let stageVisible = true;
      let yLift = 0;

      if (meta.stage === 0) {
        stageVisible = true;
      } else if (meta.excavationOnly) {
        // Excavación visible durante preparación y se cubre cuando fragua cimentación/contrapiso
        stageVisible = pct >= stageCfg.startPct && pct < 22;
      } else {
        const order = meta.stageOrder ?? 0.5;
        const threshold =
          stageCfg.startPct + (stageCfg.endPct - stageCfg.startPct) * (order * 0.72);
        stageVisible = pct >= threshold;
        if (stageVisible && pct < stageCfg.endPct) {
          const localT = Math.min(
            1,
            Math.max(0, (pct - threshold) / Math.max(2, (stageCfg.endPct - threshold) * 0.45))
          );
          yLift = (1 - localT) * 0.65;
        }
      }

      // En modo Rayos X mostramos instalaciones incluso si el usuario estaba en obra media
      if (xray && meta.layer === 'instalaciones') {
        stageVisible = pct >= 16;
      }

      // Visibilidad final compuesta
      let visible = layerOn && floorOn && stageVisible;

      // Filtrado fino en modo Rayos X
      if (xray && visible) {
        if (meta.layer === 'instalaciones') {
          if (mepFilter !== 'todas' && meta.mepSystem !== mepFilter) {
            visible = false;
          } else if (meta.mepSystem) {
            mesh.material = this.mats.mep[meta.mepSystem];
          }
        } else if (meta.materialRole === 'structure') {
          mesh.material = this.mats.xrayStructure;
        } else if (meta.materialRole === 'wall' || meta.materialRole === 'finish') {
          mesh.material = this.mats.xrayWall;
        } else if (meta.materialRole === 'furniture') {
          // Ocultamos mobiliario en Rayos X para lectura limpia de tuberías y puntos servidos
          visible = false;
        } else if (origMat) {
          mesh.material = origMat;
        }
      } else if (origMat) {
        // Restauración fiel de los materiales originales al salir de Rayos X
        if (mesh.material !== origMat) {
          mesh.material = origMat;
        }
      }

      mesh.visible = visible;
      mesh.position.y = baseY + yLift;
    }
  }

  private loop = (now: number) => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);
    this.cameraRig.update(now);
    this.renderer.render(this.scene, this.cameraRig.camera);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.cameraRig.dispose();
    this.clipping.dispose();
    this.model?.dispose();
    this.mats.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
