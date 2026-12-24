import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type {
  ConstructionStage,
  LayerId,
  MaterialRole,
  MepNetworkId,
  NodeLevel,
  SimNodeMeta,
} from '../types/simulator';
import type { MaterialLibrary } from './materials';
import { buildMepSystems } from './MepSystemsBuilder';
import { buildProceduralHouse } from './ProceduralHouseBuilder';

export interface LoadedHouseModel {
  source: 'procedural' | 'glb';
  root: THREE.Group;
  taggedMeshes: THREE.Mesh[];
  originalMaterials: Map<THREE.Mesh, THREE.Material | THREE.Material[]>;
  interiorLights: THREE.PointLight[];
  bounds: THREE.Box3;
  dispose: () => void;
}

/**
 * Resuelve metadatos de nivel, capa, etapa constructiva y sistema técnico
 * a partir de userData o convenciones de nombres de nodos exportados desde Blender.
 */
export function resolveNodeMetaFromName(obj: THREE.Object3D): SimNodeMeta {
  const existing = obj.userData?.simMeta as Partial<SimNodeMeta> | undefined;
  const n = obj.name.toLowerCase();

  let level: NodeLevel = existing?.level ?? 'pb';
  if (!existing?.level) {
    if (n.includes('terreno') || n.includes('calle') || n.includes('acera') || n.includes('vecin') || n.includes('cerro') || n.includes('lote') || n.includes('plinto')) {
      level = 'terreno';
    } else if (n.includes('cub') || n.includes('terraza') || n.includes('pretil') || n.includes('caja') || n.includes('jardinera')) {
      level = 'cubierta';
    } else if (n.includes('_pa') || n.includes('alta') || n.includes('master') || n.includes('balcon') || n.includes('dorm1') || n.includes('dorm2')) {
      level = 'pa';
    }
  }

  let layer: LayerId = existing?.layer ?? 'muros';
  if (!existing?.layer) {
    if (n.includes('mep_')) layer = 'instalaciones';
    else if (n.includes('plinto') || n.includes('cimiento') || n.includes('contrapiso') || n.includes('excav')) layer = 'cimentacion';
    else if (n.includes('col') || n.includes('viga') || n.includes('losa') || n.includes('grada')) layer = 'estructura';
    else if (n.includes('vent') || n.includes('vidrio') || n.includes('puerta') || n.includes('remate') || n.includes('baranda') || n.includes('fachada') || n.includes('reja') || n.includes('porton')) layer = 'fachada';
    else if (n.includes('sofa') || n.includes('cama') || n.includes('mesa') || n.includes('silla') || n.includes('cocina') || n.includes('isla') || n.includes('closet') || n.includes('tv')) layer = 'mobiliario';
    else if (n.includes('arbol') || n.includes('arbusto') || n.includes('loseta') || n.includes('grava') || n.includes('jardin')) layer = 'jardineria';
    else if (n.includes('calle') || n.includes('acera') || n.includes('vecin') || n.includes('campo') || n.includes('cerro') || n.includes('lote')) layer = 'entorno';
  }

  let stage: ConstructionStage = existing?.stage ?? 4;
  if (existing?.stage === undefined) {
    if (layer === 'entorno') stage = 0;
    else if (layer === 'cimentacion') stage = 2;
    else if (layer === 'estructura') stage = 3;
    else if (layer === 'muros' || layer === 'instalaciones') stage = 4;
    else if (layer === 'fachada') stage = 5;
    else stage = 6;
  }

  let materialRole: MaterialRole = existing?.materialRole ?? 'wall';
  if (!existing?.materialRole) {
    if (layer === 'instalaciones') materialRole = 'mep';
    else if (layer === 'estructura' || layer === 'cimentacion') materialRole = 'structure';
    else if (n.includes('vidrio')) materialRole = 'glass';
    else if (layer === 'mobiliario') materialRole = 'furniture';
    else if (layer === 'entorno' || layer === 'jardineria') materialRole = 'environment';
    else if (layer === 'fachada') materialRole = 'finish';
  }

  let mepSystem: MepNetworkId | undefined = existing?.mepSystem;
  if (!mepSystem && layer === 'instalaciones') {
    if (n.includes('agua_fria')) mepSystem = 'agua_fria';
    else if (n.includes('agua_caliente')) mepSystem = 'agua_caliente';
    else if (n.includes('desague')) mepSystem = 'desague';
    else if (n.includes('electric')) mepSystem = 'electricidad';
    else if (n.includes('datos')) mepSystem = 'datos';
  }

  return {
    level,
    layer,
    stage,
    stageOrder: existing?.stageOrder ?? 0.5,
    mepSystem,
    mepRole: existing?.mepRole,
    schematic: existing?.schematic,
    materialRole,
    excavationOnly: existing?.excavationOnly,
  };
}

/**
 * Carga un modelo GLB externo si se configuró una URL válida; de lo contrario,
 * utiliza la geometría procedimental fiel de Casa 1 manteniendo la misma interfaz.
 */
export async function loadHouseModel(
  mats: MaterialLibrary,
  glbUrl: string | null
): Promise<LoadedHouseModel> {
  const container = new THREE.Group();
  container.name = 'Casa1_Root';

  const mepResult = buildMepSystems(mats);
  let source: 'procedural' | 'glb' = 'procedural';
  let interiorLights: THREE.PointLight[] = [];
  let extraDispose: () => void = () => {};

  if (glbUrl) {
    try {
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(glbUrl);
      gltf.scene.name = 'Casa1_GLB';
      container.add(gltf.scene);
      source = 'glb';
      extraDispose = () => {
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose();
          }
        });
      };
    } catch (err) {
      console.warn('No se pudo cargar el GLB configurado; usando geometría procedimental:', err);
    }
  }

  if (source === 'procedural') {
    const proc = buildProceduralHouse(mats);
    container.add(proc.root);
    interiorLights = proc.interiorLights;
    extraDispose = proc.dispose;
  }

  // Siempre añadimos el sistema de instalaciones técnicas si el GLB no trae nodos MEP
  let hasGlbMep = false;
  container.traverse((o) => {
    if (o.name.toLowerCase().includes('mep_')) hasGlbMep = true;
  });
  if (!hasGlbMep) {
    container.add(mepResult.group);
  }

  const taggedMeshes: THREE.Mesh[] = [];
  const originalMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  const houseBounds = new THREE.Box3();

  container.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const meta = resolveNodeMetaFromName(obj);
      obj.userData.simMeta = meta;
      obj.userData.baseY = obj.position.y;
      taggedMeshes.push(obj);
      originalMaterials.set(obj, obj.material);

      // Calcular límites de la vivienda (excluyendo entorno lejano/montañas) para cortes precisos
      if (meta.layer !== 'entorno') {
        const meshBox = new THREE.Box3().setFromObject(obj);
        houseBounds.union(meshBox);
      }
    }
  });

  if (houseBounds.isEmpty()) {
    houseBounds.set(new THREE.Vector3(-8, 0, -12), new THREE.Vector3(8, 8.2, 12));
  }

  return {
    source,
    root: container,
    taggedMeshes,
    originalMaterials,
    interiorLights,
    bounds: houseBounds,
    dispose: () => {
      extraDispose();
      mepResult.dispose();
    },
  };
}
