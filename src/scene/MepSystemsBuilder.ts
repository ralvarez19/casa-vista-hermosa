import * as THREE from 'three';
import type { MepNetworkId, NodeLevel, SimNodeMeta } from '../types/simulator';
import { blenderToThree } from './coordinates';
import type { MaterialLibrary } from './materials';

export interface MepBuildResult {
  group: THREE.Group;
  dispose: () => void;
}

/**
 * Construye las 5 redes de instalaciones técnicas de Casa 1:
 * - Agua fría (azul) y Desagüe (verde): basados en la lámina hidráulica (cuadro de acabados.pdf).
 * - Electricidad (amarillo): basado en la lámina eléctrica (cuadro de acabados.pdf).
 * - Agua caliente (rojo) y Datos / Internet (cian): marcados como ESQUEMÁTICO.
 */
export function buildMepSystems(mats: MaterialLibrary): MepBuildResult {
  const group = new THREE.Group();
  group.name = 'Casa1_Instalaciones_MEP';

  const geometries: THREE.BufferGeometry[] = [];
  const sphereGeo = new THREE.SphereGeometry(1, 14, 10);
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  geometries.push(sphereGeo, boxGeo);

  const addRun = (
    system: MepNetworkId,
    pointsBlender: [number, number, number][],
    radius: number,
    level: NodeLevel,
    schematic: boolean
  ) => {
    const pts = pointsBlender.map(([x, y, z]) => blenderToThree(x, y, z));
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      if (len < 0.005) continue;

      const geo = new THREE.CylinderGeometry(radius, radius, len, 10);
      geometries.push(geo);
      const mesh = new THREE.Mesh(geo, mats.mep[system]);
      mesh.name = `MEP_${system}_Pipe`;
      mesh.position.copy(a).addScaledVector(dir, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      const meta: SimNodeMeta = {
        level,
        layer: 'instalaciones',
        stage: 4,
        mepSystem: system,
        mepRole: 'pipe',
        schematic,
        materialRole: 'mep',
      };
      mesh.userData.simMeta = meta;
      group.add(mesh);
    }
  };

  const addFixture = (
    system: MepNetworkId,
    name: string,
    posBlender: [number, number, number],
    level: NodeLevel,
    schematic: boolean,
    shape: 'sphere' | 'box' = 'sphere',
    size = 0.14
  ) => {
    const mesh = new THREE.Mesh(shape === 'sphere' ? sphereGeo : boxGeo, mats.mep[system]);
    mesh.name = `MEP_${system}_${name}`;
    mesh.position.copy(blenderToThree(...posBlender));
    if (shape === 'box') mesh.scale.set(size * 1.4, size * 1.8, size * 1.1);
    else mesh.scale.setScalar(size);
    const meta: SimNodeMeta = {
      level,
      layer: 'instalaciones',
      stage: 4,
      mepSystem: system,
      mepRole: 'fixture',
      schematic,
      materialRole: 'mep',
    };
    mesh.userData.simMeta = meta;
    group.add(mesh);
  };

  // ============================================================================
  // 1. AGUA FRÍA (azul) — Documentado en lámina hidráulica
  // ============================================================================
  // Acometida desde medidor frontal -> columna agua potable (CAP) junto a baño social/cocina
  addRun(
    'agua_fria',
    [
      [0.5, -4.1, 0.35],
      [0.5, -4.1, 0.12],
      [0.5, 0.3, 0.12],
      [0.35, 1.3, 0.12],
      [0.35, 6.95, 0.12],
      [0.35, 13.6, 0.12],
      [1.7, 14.3, 0.12],
    ],
    0.042,
    'pb',
    false
  );
  // Derivaciones PB (baño social, cocina, baño dormitorio PB, lavandería)
  addRun('agua_fria', [[0.35, 1.3, 0.12], [0.35, 1.3, 0.85], [1.1, 1.3, 0.85]], 0.032, 'pb', false);
  addRun('agua_fria', [[0.35, 6.95, 0.12], [0.35, 6.95, 0.95]], 0.032, 'pb', false);
  addRun('agua_fria', [[0.35, 13.6, 0.12], [0.35, 13.6, 1.0], [1.4, 13.6, 1.0]], 0.032, 'pb', false);
  addRun('agua_fria', [[1.7, 14.3, 0.12], [1.7, 14.3, 1.05]], 0.032, 'pb', false);

  // Columna vertical CAP hacia PA (baño máster + baño compartido)
  addRun(
    'agua_fria',
    [
      [0.35, 1.85, 0.12],
      [0.35, 1.85, 3.05],
      [2.4, 1.85, 3.05],
      [2.4, 1.0, 3.05],
    ],
    0.038,
    'pa',
    false
  );
  addRun(
    'agua_fria',
    [
      [2.4, 1.85, 3.05],
      [2.4, 3.9, 3.05],
      [4.55, 3.9, 3.05],
      [4.55, 3.5, 3.85],
    ],
    0.034,
    'pa',
    false
  );
  // Puntos servidos de agua fría
  addFixture('agua_fria', 'Medidor_Agua', [0.5, -4.1, 0.55], 'terreno', false, 'box', 0.16);
  addFixture('agua_fria', 'Bano_Social', [1.1, 1.3, 0.88], 'pb', false);
  addFixture('agua_fria', 'Fregadero_Cocina', [0.35, 6.95, 1.05], 'pb', false);
  addFixture('agua_fria', 'Bano_DormPB', [1.4, 13.6, 1.02], 'pb', false);
  addFixture('agua_fria', 'Lavanderia', [1.7, 14.3, 1.08], 'pb', false);
  addFixture('agua_fria', 'Bano_Master', [2.4, 1.0, 3.65], 'pa', false);
  addFixture('agua_fria', 'Bano_Compartido', [4.55, 3.5, 3.88], 'pa', false);

  // ============================================================================
  // 2. AGUA CALIENTE (rojo) — ESQUEMÁTICO
  // ============================================================================
  addRun(
    'agua_caliente',
    [
      [2.4, 14.35, 1.45],
      [2.4, 14.35, 0.25],
      [0.52, 13.7, 0.25],
      [0.52, 7.1, 0.25],
      [0.52, 7.1, 0.98],
    ],
    0.03,
    'pb',
    true
  );
  addRun(
    'agua_caliente',
    [
      [0.52, 7.1, 0.25],
      [0.52, 2.0, 0.25],
      [0.52, 2.0, 3.22],
      [2.55, 2.0, 3.22],
      [2.55, 1.15, 3.85],
    ],
    0.03,
    'pa',
    true
  );
  addRun(
    'agua_caliente',
    [
      [2.55, 2.0, 3.22],
      [4.4, 3.7, 3.22],
      [4.4, 3.7, 3.85],
    ],
    0.028,
    'pa',
    true
  );
  addFixture('agua_caliente', 'Calefon', [2.4, 14.35, 1.55], 'pb', true, 'box', 0.18);
  addFixture('agua_caliente', 'Cocina_AC', [0.52, 7.1, 1.05], 'pb', true);
  addFixture('agua_caliente', 'Ducha_PB', [1.3, 13.7, 1.45], 'pb', true);
  addFixture('agua_caliente', 'Ducha_Master', [2.55, 1.15, 3.9], 'pa', true);
  addFixture('agua_caliente', 'Ducha_Compartida', [4.4, 3.7, 3.9], 'pa', true);

  // ============================================================================
  // 3. DESAGÜE Y AGUAS LLUVIAS (verde) — Documentado en lámina hidráulica
  // ============================================================================
  // Colector principal lateral con Cajas de Revisión (CR)
  addRun(
    'desague',
    [
      [1.8, 14.2, -0.05],
      [4.3, 14.2, -0.05],
      [7.85, 8.2, -0.08],
      [7.85, 0.4, -0.1],
      [7.85, -4.4, -0.14],
    ],
    0.065,
    'terreno',
    false
  );
  // Ramales internos PB
  addRun('desague', [[0.8, 1.2, 0.08], [7.85, 0.4, -0.1]], 0.052, 'pb', false);
  addRun('desague', [[0.45, 7.0, 0.08], [7.85, 8.2, -0.08]], 0.052, 'pb', false);
  addRun('desague', [[1.5, 13.6, 0.08], [4.3, 14.2, -0.05]], 0.052, 'pb', false);
  // Bajantes desde baños PA y BALL desde terraza (+5.60)
  addRun('desague', [[2.2, 1.2, 2.85], [0.25, 1.2, 2.85], [0.25, 1.2, 0.08]], 0.055, 'pa', false);
  addRun('desague', [[4.5, 3.4, 2.85], [7.85, 3.4, 2.85], [7.85, 3.4, -0.09]], 0.055, 'pa', false);
  addRun('desague', [[6.9, 8.2, 5.65], [7.4, 8.2, 5.65], [7.4, 8.2, -0.08]], 0.052, 'cubierta', false);
  addRun('desague', [[0.4, 8.2, 5.65], [0.4, 8.2, 2.85]], 0.052, 'cubierta', false);

  addFixture('desague', 'CR_Fondo', [4.3, 14.2, 0.04], 'terreno', false, 'box', 0.24);
  addFixture('desague', 'CR_Patio', [7.85, 8.2, 0.04], 'terreno', false, 'box', 0.24);
  addFixture('desague', 'CR_Frente', [7.85, -3.5, 0.04], 'terreno', false, 'box', 0.24);
  addFixture('desague', 'Sumidero_Terraza', [6.9, 8.2, 5.66], 'cubierta', false);

  // ============================================================================
  // 4. ELECTRICIDAD (amarillo) — Documentado en lámina eléctrica
  // ============================================================================
  // Acometida desde medidor frontal -> Tablero de Control (junto a cocina/escalera)
  addRun(
    'electricidad',
    [
      [0.46, -4.14, 1.45],
      [0.46, -4.14, 0.15],
      [1.8, -0.2, 0.15],
      [1.8, 4.35, 0.15],
      [1.8, 4.35, 1.55],
    ],
    0.036,
    'pb',
    false
  );
  // Circuitos PB (cielo raso sala, comedor, cocina, dormitorio PB)
  addRun(
    'electricidad',
    [
      [1.8, 4.35, 1.55],
      [1.8, 4.35, 2.55],
      [5.4, 4.35, 2.55],
      [5.4, 1.8, 2.55],
    ],
    0.026,
    'pb',
    false
  );
  addRun('electricidad', [[5.4, 4.35, 2.55], [5.4, 5.6, 2.55]], 0.026, 'pb', false);
  addRun('electricidad', [[1.8, 4.35, 2.55], [2.1, 6.4, 2.55], [1.8, 10.6, 2.55]], 0.026, 'pb', false);
  // Montante hacia PA y cubierta
  addRun(
    'electricidad',
    [
      [1.8, 4.35, 2.55],
      [1.8, 4.35, 5.25],
      [5.4, 0.8, 5.25],
    ],
    0.028,
    'pa',
    false
  );
  addRun('electricidad', [[1.8, 4.35, 5.25], [1.8, 6.6, 5.25], [5.4, 6.6, 5.25]], 0.026, 'pa', false);
  addRun('electricidad', [[1.8, 4.35, 5.25], [2.6, 3.8, 7.5], [4.9, 1.8, 5.85]], 0.024, 'cubierta', false);

  addFixture('electricidad', 'Medidor_Electrico', [0.46, -4.14, 1.48], 'terreno', false, 'box', 0.18);
  addFixture('electricidad', 'Tablero_Control', [1.8, 4.35, 1.58], 'pb', false, 'box', 0.2);
  addFixture('electricidad', 'Luminaria_Sala', [5.4, 1.8, 2.55], 'pb', false);
  addFixture('electricidad', 'Luminaria_Comedor', [5.4, 5.6, 2.55], 'pb', false);
  addFixture('electricidad', 'Luminaria_Cocina', [2.1, 6.4, 2.55], 'pb', false);
  addFixture('electricidad', 'Luminaria_DormPB', [1.8, 10.6, 2.55], 'pb', false);
  addFixture('electricidad', 'Luminaria_Master', [5.4, 0.8, 5.25], 'pa', false);
  addFixture('electricidad', 'Luminaria_Dorm1', [5.4, 6.6, 5.25], 'pa', false);
  addFixture('electricidad', 'Luminaria_Dorm2', [1.8, 6.6, 5.25], 'pa', false);
  addFixture('electricidad', 'Punto_Luz_Terraza', [4.9, 1.8, 5.85], 'cubierta', false);

  // ============================================================================
  // 5. DATOS / INTERNET (cian) — ESQUEMÁTICO
  // ============================================================================
  addRun(
    'datos',
    [
      [0.75, -4.14, 0.25],
      [6.85, -0.3, 0.25],
      [6.85, 1.7, 0.25],
      [6.85, 1.7, 0.78],
    ],
    0.024,
    'pb',
    true
  );
  addRun(
    'datos',
    [
      [6.85, 1.7, 0.78],
      [6.85, 3.6, 2.6],
      [3.9, 3.6, 3.3],
      [5.6, 0.9, 3.3],
    ],
    0.022,
    'pa',
    true
  );
  addRun('datos', [[3.9, 3.6, 3.3], [5.6, 6.4, 3.3]], 0.022, 'pa', true);
  addRun('datos', [[3.9, 3.6, 3.3], [1.8, 6.4, 3.3]], 0.022, 'pa', true);

  addFixture('datos', 'Router_Sala_TV', [6.85, 1.7, 0.82], 'pb', true, 'box', 0.14);
  addFixture('datos', 'AP_Hall_PA', [3.9, 3.6, 3.35], 'pa', true, 'box', 0.13);
  addFixture('datos', 'Punto_Datos_Master', [5.6, 0.9, 3.35], 'pa', true);
  addFixture('datos', 'Punto_Datos_Dorm1', [5.6, 6.4, 3.35], 'pa', true);
  addFixture('datos', 'Punto_Datos_Dorm2', [1.8, 6.4, 3.35], 'pa', true);

  return {
    group,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
    },
  };
}
