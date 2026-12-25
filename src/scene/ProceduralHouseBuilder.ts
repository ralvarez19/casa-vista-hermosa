import * as THREE from 'three';
import { PROJECT_CONFIG } from '../config/projectConfig';
import type { NodeLevel, SimNodeMeta } from '../types/simulator';
import { blenderBoxTransform, blenderToThree } from './coordinates';
import type { MaterialLibrary } from './materials';

interface Hole2D {
  a0: number;
  a1: number;
  z0: number;
  z1: number;
}

export interface ProceduralHouseResult {
  root: THREE.Group;
  interiorLights: THREE.PointLight[];
  dispose: () => void;
}

export function buildProceduralHouse(mats: MaterialLibrary): ProceduralHouseResult {
  const root = new THREE.Group();
  root.name = 'Casa1_Procedural';

  // Geometrías unitarias compartidas para optimizar memoria y rendimiento
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 18);
  const unitSphere = new THREE.SphereGeometry(1, 14, 10);
  const unitCone = new THREE.ConeGeometry(1, 1, 10);
  const sharedGeometries: THREE.BufferGeometry[] = [unitBox, unitCyl, unitSphere, unitCone];
  const interiorLights: THREE.PointLight[] = [];

  const lotW = PROJECT_CONFIG.property.frontageM; // 12.66 m
  const lotYMin = -4.14;
  const lotYMax = lotYMin + PROJECT_CONFIG.property.depthApproxM; // ~18.66 m

  const tag = (
    obj: THREE.Object3D,
    meta: SimNodeMeta,
    castShadow = true,
    receiveShadow = true
  ) => {
    obj.userData.simMeta = meta;
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = castShadow;
      obj.receiveShadow = receiveShadow;
    }
    root.add(obj);
    return obj;
  };

  const addBox = (
    name: string,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    mat: THREE.Material,
    meta: SimNodeMeta,
    castShadow = true,
    receiveShadow = true
  ) => {
    const { size, position } = blenderBoxTransform(x0, x1, y0, y1, z0, z1);
    const mesh = new THREE.Mesh(unitBox, mat);
    mesh.name = name;
    mesh.scale.set(size[0], size[1], size[2]);
    mesh.position.copy(position);
    return tag(mesh, meta, castShadow, receiveShadow);
  };

  const addCyl = (
    name: string,
    bx: number,
    by: number,
    bz: number,
    r: number,
    h: number,
    mat: THREE.Material,
    meta: SimNodeMeta,
    castShadow = true
  ) => {
    const mesh = new THREE.Mesh(unitCyl, mat);
    mesh.name = name;
    mesh.scale.set(r, h, r);
    mesh.position.copy(blenderToThree(bx, by, bz + h / 2));
    return tag(mesh, meta, castShadow, true);
  };

  /** Construye un muro segmentado respetando exactamente sus vanos */
  const addWall = (
    name: string,
    axis: 'x' | 'y',
    pos: number,
    a0: number,
    a1: number,
    z0: number,
    z1: number,
    holes: Hole2D[],
    mat: THREE.Material,
    meta: SimNodeMeta,
    th = 0.15
  ) => {
    const caSet = new Set<number>([a0, a1]);
    const czSet = new Set<number>([z0, z1]);
    holes.forEach((h) => {
      caSet.add(h.a0);
      caSet.add(h.a1);
      czSet.add(h.z0);
      czSet.add(h.z1);
    });
    const ca = Array.from(caSet).sort((u, v) => u - v);
    const cz = Array.from(czSet).sort((u, v) => u - v);

    for (let i = 0; i < ca.length - 1; i++) {
      for (let j = 0; j < cz.length - 1; j++) {
        const p = ca[i];
        const q = ca[i + 1];
        const r = cz[j];
        const s = cz[j + 1];
        const mp = (p + q) / 2;
        const mr = (r + s) / 2;
        if (mp < a0 || mp > a1 || mr < z0 || mr > z1) continue;
        const inHole = holes.some((h) => h.a0 < mp && mp < h.a1 && h.z0 < mr && mr < h.z1);
        if (inHole) continue;

        const order = Math.min(1, Math.max(0, (mr - z0) / Math.max(0.1, z1 - z0)));
        const segMeta: SimNodeMeta = { ...meta, stageOrder: order };
        if (axis === 'x') {
          addBox(name, p, q, pos - th / 2, pos + th / 2, r, s, mat, segMeta);
        } else {
          addBox(name, pos - th / 2, pos + th / 2, p, q, r, s, mat, segMeta);
        }
      }
    }
  };

  /** Ventana con marco de aluminio negro, montantes y vidrio optimizado */
  const addWindow = (
    axis: 'x' | 'y',
    pos: number,
    a: number,
    b: number,
    z0: number,
    z1: number,
    level: NodeLevel,
    div = 1,
    tr = 0,
    depth = 0.08
  ) => {
    const fw = 0.05;
    const fMeta: SimNodeMeta = {
      level,
      layer: 'fachada',
      stage: 5,
      stageOrder: 0.35,
      materialRole: 'finish',
    };
    const gMeta: SimNodeMeta = {
      level,
      layer: 'fachada',
      stage: 5,
      stageOrder: 0.5,
      materialRole: 'glass',
    };
    const place = (
      n: string,
      p0: number,
      p1: number,
      r0: number,
      r1: number,
      d: number,
      mat: THREE.Material,
      m: SimNodeMeta,
      cast = true
    ) => {
      if (axis === 'x') addBox(n, p0, p1, pos - d / 2, pos + d / 2, r0, r1, mat, m, cast, true);
      else addBox(n, pos - d / 2, pos + d / 2, p0, p1, r0, r1, mat, m, cast, true);
    };

    place('Marco_Ventana', a, a + fw, z0, z1, depth, mats.aluminumBlack, fMeta);
    place('Marco_Ventana', b - fw, b, z0, z1, depth, mats.aluminumBlack, fMeta);
    place('Marco_Ventana', a + fw, b - fw, z0, z0 + fw, depth, mats.aluminumBlack, fMeta);
    place('Marco_Ventana', a + fw, b - fw, z1 - fw, z1, depth, mats.aluminumBlack, fMeta);
    for (let i = 1; i < div; i++) {
      const c = a + ((b - a) * i) / div;
      place('Montante', c - fw / 2, c + fw / 2, z0 + fw, z1 - fw, depth, mats.aluminumBlack, fMeta);
    }
    if (tr > 0) {
      const tz = z0 + (z1 - z0) * tr;
      place(
        'Travesano',
        a + fw,
        b - fw,
        tz - fw / 2,
        tz + fw / 2,
        depth,
        mats.aluminumBlack,
        fMeta
      );
    }
    place('Vidrio_Ventana', a + fw, b - fw, z0 + fw, z1 - fw, 0.012, mats.glass, gMeta, false);
  };

  // ============================================================================
  // ETAPA 0: ENTORNO, TERRENO INICIAL, CALLE ADOQUINADA Y MONTAÑAS DE IBARRA
  // ============================================================================
  const envMeta: SimNodeMeta = {
    level: 'terreno',
    layer: 'entorno',
    stage: 0,
    materialRole: 'environment',
  };

  // Terreno general
  addBox('Campo_Base', -90, 105, -60, 110, -0.35, -0.18, mats.grass, envMeta, false, true);
  // Lote Casa 1 (288.55 m², frente 12.66 m, fondo 22.80 m)
  addBox('Terreno_Lote', 0, lotW, lotYMin, lotYMax, -0.18, 0.0, mats.grass, envMeta, false, true);
  // Calle adoquinada, bordillos y acera
  addBox('Calle_Adoquinada', -42, 54, -11.4, -5.85, -0.22, -0.1, mats.cobblestone, envMeta, false, true);
  addBox('Bordillo_Norte', -42, 54, -5.85, -5.68, -0.2, 0.02, mats.sidewalk, envMeta, false, true);
  addBox('Acera_Frente', -42, 54, -5.68, lotYMin, -0.2, 0.01, mats.sidewalk, envMeta, false, true);
  addBox('Bordillo_Sur', -42, 54, -11.6, -11.4, -0.2, 0.02, mats.sidewalk, envMeta, false, true);

  // Viviendas vecinas simplificadas para contexto residencial
  const neighbors: [number, number, number, number, number][] = [
    [-16, 4, 8.5, 9, 5.6],
    [-28, 12, 9, 8.5, 5.4],
    [22, 6, 9.5, 9, 5.8],
    [34, 18, 9, 8, 5.2],
    [-10, 32, 10, 8.5, 5.9],
  ];
  neighbors.forEach(([x, y, w, d, h], idx) => {
    addBox(`Vecina_${idx + 1}`, x, x + w, y, y + d, -0.18, h, mats.neighborHouse, envMeta, false, true);
  });

  // Silueta de cerros / Imbabura en horizonte lejano
  const hills: [number, number, number, number, THREE.Material][] = [
    [-45, 72, 34, 16, mats.mountainNear],
    [12, 85, 42, 22, mats.mountainNear],
    [58, 76, 36, 15, mats.mountainNear],
    [-18, 118, 65, 34, mats.mountainFar],
    [42, 124, 58, 28, mats.mountainFar],
  ];
  hills.forEach(([x, y, rad, h, m], idx) => {
    const cone = new THREE.Mesh(unitCone, m);
    cone.name = `Cerro_${idx + 1}`;
    cone.scale.set(rad, h, rad * 0.72);
    cone.position.copy(blenderToThree(x, y, h * 0.45 - 0.5));
    tag(cone, envMeta, false, false);
  });

  // ============================================================================
  // ETAPA 1: EXCAVACIÓN Y PREPARACIÓN (visible en progreso 5–16 %)
  // ============================================================================
  const excMeta: SimNodeMeta = {
    level: 'terreno',
    layer: 'cimentacion',
    stage: 1,
    materialRole: 'environment',
    excavationOnly: true,
  };
  addBox('Excavacion_Principal', -0.2, 7.4, -0.2, 7.75, 0.005, 0.04, mats.excavationSoil, excMeta, false, true);
  addBox('Excavacion_Ala', -0.2, 3.85, 7.75, 14.8, 0.005, 0.04, mats.excavationSoil, excMeta, false, true);

  // ============================================================================
  // ETAPA 2: CIMENTACIÓN Y CONTRAPISO (+0,20 m visible antes de levantar muros)
  // ============================================================================
  const cimPlintoMeta: SimNodeMeta = {
    level: 'terreno',
    layer: 'cimentacion',
    stage: 2,
    stageOrder: 0.15,
    materialRole: 'structure',
  };
  const cimContrapisoMeta: SimNodeMeta = {
    level: 'pb',
    layer: 'cimentacion',
    stage: 2,
    stageOrder: 0.65,
    materialRole: 'structure',
  };

  // Plintos bajo ejes estructurales
  const mainCols: [number, number][] = [];
  for (const x of [0.08, 3.58, 7.12]) {
    for (const y of [0.08, 4.4, 7.48]) {
      mainCols.push([x, y]);
      addBox('Plinto', x - 0.45, x + 0.45, y - 0.45, y + 0.45, -0.45, 0.02, mats.rawConcrete, cimPlintoMeta);
    }
  }
  const wingCols: [number, number][] = [];
  for (const x of [0.08, 3.6]) {
    for (const y of [11.05, 14.52]) {
      wingCols.push([x, y]);
      addBox('Plinto_Ala', x - 0.42, x + 0.42, y - 0.42, y + 0.42, -0.45, 0.02, mats.rawConcrete, cimPlintoMeta);
    }
  }

  // Sobrecimiento y contrapiso PB + ala trasera
  addBox('Cimiento_Principal', -0.08, 7.28, -0.08, 7.62, -0.14, 0.16, mats.rawConcrete, cimPlintoMeta);
  addBox('Cimiento_Ala', -0.08, 3.74, 7.62, 14.68, -0.14, 0.16, mats.rawConcrete, cimPlintoMeta);
  addBox('Contrapiso_PB', 0, 7.2, 0, 7.55, 0.16, 0.2, mats.rawConcrete, cimContrapisoMeta);
  addBox('Contrapiso_Ala', 0, 3.65, 7.55, 14.6, 0.16, 0.2, mats.rawConcrete, cimContrapisoMeta);

  // ============================================================================
  // ETAPA 3: ESTRUCTURA (Columnas, vigas, gradas y losas +2.90 y +5.60)
  // ============================================================================
  const estPbMeta: SimNodeMeta = {
    level: 'pb',
    layer: 'estructura',
    stage: 3,
    stageOrder: 0.12,
    materialRole: 'structure',
  };
  const estLosa1Meta: SimNodeMeta = {
    level: 'pa',
    layer: 'estructura',
    stage: 3,
    stageOrder: 0.5,
    materialRole: 'structure',
  };
  const estPaMeta: SimNodeMeta = {
    level: 'pa',
    layer: 'estructura',
    stage: 3,
    stageOrder: 0.72,
    materialRole: 'structure',
  };
  const estLosa2Meta: SimNodeMeta = {
    level: 'cubierta',
    layer: 'estructura',
    stage: 3,
    stageOrder: 0.92,
    materialRole: 'structure',
  };

  mainCols.forEach(([x, y]) => {
    addBox('Columna_PB', x - 0.15, x + 0.15, y - 0.15, y + 0.15, 0.2, 2.7, mats.rawConcrete, estPbMeta);
    addBox('Columna_PA', x - 0.15, x + 0.15, y - 0.15, y + 0.15, 2.9, 5.4, mats.rawConcrete, estPaMeta);
  });
  wingCols.forEach(([x, y]) => {
    addBox('Columna_Ala', x - 0.15, x + 0.15, y - 0.15, y + 0.15, 0.2, 2.7, mats.rawConcrete, estPbMeta);
  });

  // Vigas principales PB
  for (const y of [0.08, 4.4, 7.48]) {
    addBox('Viga_PB_X', 0, 7.2, y - 0.13, y + 0.13, 2.48, 2.7, mats.rawConcrete, {
      ...estPbMeta,
      stageOrder: 0.25,
    });
  }
  for (const x of [0.08, 3.58, 7.12]) {
    addBox('Viga_PB_Y', x - 0.13, x + 0.13, 0, 7.55, 2.48, 2.7, mats.rawConcrete, {
      ...estPbMeta,
      stageOrder: 0.25,
    });
  }

  // Escaleras en U (PB -> PA y PA -> Terraza)
  const stepRise = 2.7 / 16;
  for (let flight = 0; flight < 2; flight++) {
    const zb = 0.2 + 2.7 * flight;
    const stairLevel: NodeLevel = flight === 0 ? 'pb' : 'pa';
    const stairMeta: SimNodeMeta = {
      level: stairLevel,
      layer: 'estructura',
      stage: 3,
      stageOrder: flight === 0 ? 0.35 : 0.78,
      materialRole: 'structure',
    };
    for (let i = 0; i < 8; i++) {
      const x1 = 2.72 - 0.24 * i;
      addBox(
        'Grada',
        x1 - 0.25,
        x1,
        2.21,
        3.16,
        flight === 0 ? zb : zb + stepRise * i - 0.12,
        zb + stepRise * (i + 1),
        mats.rawConcrete,
        stairMeta
      );
    }
    for (let i = 0; i < 7; i++) {
      const x0 = 0.8 + 0.24 * i;
      const z = zb + stepRise * (9 + i);
      addBox(
        'Grada',
        x0,
        x0 + 0.25,
        flight === 1 ? 3.16 : 3.46,
        4.35,
        z - 0.26,
        z + stepRise,
        mats.rawConcrete,
        stairMeta
      );
    }
    addBox(
      'Descanso_Grada',
      0.07,
      0.8,
      2.21,
      4.35,
      zb + stepRise * 8 - 0.15,
      zb + stepRise * 9,
      mats.rawConcrete,
      stairMeta
    );
  }

  // Losas de entrepiso (+2.70..2.90) y cubierta (+5.40..5.60) con hueco de escalera
  const slabBands: [number, number, number, number][] = [
    [-0.08, 7.28, -1.5, 2.15],
    [2.75, 7.28, 2.15, 4.41],
    [-0.08, 7.28, 4.41, 8.68],
  ];
  slabBands.forEach(([x0, x1, y0, y1]) => {
    addBox('Losa_Entrepiso', x0, x1, y0, y1, 2.7, 2.9, mats.whiteStucco, estLosa1Meta);
    addBox('Losa_Cubierta', x0, x1, y0, y1, 5.4, 5.6, mats.whiteStucco, estLosa2Meta);
  });
  // Losa ala posterior (terraza inaccesible +2.90)
  addBox('Losa_Ala_Posterior', -0.08, 3.73, 8.68, 14.68, 2.7, 2.9, mats.whiteStucco, estLosa1Meta);

  // ============================================================================
  // ETAPA 4: MAMPOSTERÍA Y SEGUNDA PLANTA (PB, PA, Nichos, Pretiles y Jardinera <= 20 cm)
  // ============================================================================
  const muroPbMeta: SimNodeMeta = {
    level: 'pb',
    layer: 'muros',
    stage: 4,
    materialRole: 'wall',
  };
  const muroPaMeta: SimNodeMeta = {
    level: 'pa',
    layer: 'muros',
    stage: 4,
    materialRole: 'wall',
  };
  const muroCubMeta: SimNodeMeta = {
    level: 'cubierta',
    layer: 'muros',
    stage: 4,
    materialRole: 'wall',
  };

  // Planta baja (exterior gris cálido según referencias de acabados, interior blanco/microcemento)
  addWall('Medianera_PB', 'y', 0, 0, 14.6, 0.2, 2.7, [], mats.warmGreyStucco, muroPbMeta);
  addWall(
    'Fachada_PB',
    'x',
    0,
    0,
    7.2,
    0.2,
    2.7,
    [
      { a0: 0.28, a1: 0.56, z0: 0.35, z1: 2.45 },
      { a0: 2.1, a1: 3.1, z0: 0.2, z1: 2.45 },
      { a0: 3.95, a1: 6.8, z0: 0.35, z1: 2.55 },
    ],
    mats.warmGreyStucco,
    muroPbMeta
  );
  addWall(
    'Lateral_PB',
    'y',
    7.2,
    0,
    7.55,
    0.2,
    2.7,
    [
      { a0: 4.4, a1: 4.95, z0: 0.35, z1: 2.45 },
      { a0: 6.3, a1: 6.8, z0: 0.35, z1: 2.45 },
    ],
    mats.warmGreyStucco,
    muroPbMeta
  );
  addWall(
    'Mampara_PB',
    'x',
    7.55,
    3.65,
    7.2,
    0.2,
    2.7,
    [{ a0: 4.4, a1: 6.2, z0: 0.2, z1: 2.5 }],
    mats.warmGreyStucco,
    muroPbMeta
  );
  addWall(
    'Lateral_Ala_PB',
    'y',
    3.65,
    7.55,
    14.6,
    0.2,
    2.7,
    [
      { a0: 7.75, a1: 8.25, z0: 0.35, z1: 2.45 },
      { a0: 9.55, a1: 10.05, z0: 0.35, z1: 2.45 },
      { a0: 12.05, a1: 12.6, z0: 0.35, z1: 2.45 },
    ],
    mats.warmGreyStucco,
    muroPbMeta
  );
  addWall(
    'Fondo_Ala_PB',
    'x',
    14.6,
    0,
    3.65,
    0.2,
    2.7,
    [{ a0: 1.2, a1: 2.05, z0: 1.95, z1: 2.4 }],
    mats.warmGreyStucco,
    muroPbMeta
  );
  // Divisiones interiores PB
  addWall(
    'Cocina_DormPB',
    'x',
    8.63,
    0,
    3.65,
    0.2,
    2.7,
    [{ a0: 2.7, a1: 3.5, z0: 0.2, z1: 2.35 }],
    mats.whiteStucco,
    muroPbMeta,
    0.12
  );
  addWall(
    'Bano_DormPB',
    'x',
    12.98,
    0,
    3.65,
    0.2,
    2.7,
    [{ a0: 0.15, a1: 0.9, z0: 0.2, z1: 2.35 }],
    mats.whiteStucco,
    muroPbMeta,
    0.12
  );
  addWall('Bano_Social_X', 'x', 2.15, 0, 1.45, 0.2, 2.7, [], mats.whiteStucco, muroPbMeta, 0.12);
  addWall(
    'Bano_Social_Y',
    'y',
    1.45,
    0,
    2.21,
    0.2,
    2.7,
    [{ a0: 1.2, a1: 1.95, z0: 0.2, z1: 2.3 }],
    mats.whiteStucco,
    muroPbMeta,
    0.12
  );
  addWall('Muro_Cocina_Escalera', 'x', 4.41, 0, 3.7, 0.2, 2.7, [], mats.whiteStucco, muroPbMeta, 0.12);

  // Muro de tres nichos junto a la escalera
  addWall(
    'Muro_Nichos',
    'x',
    3.28,
    2.5,
    3.7,
    0.2,
    2.7,
    [0.62, 1.27, 1.92].map((z) => ({ a0: 2.92, a1: 3.5, z0: z, z1: z + 0.36 })),
    mats.whiteStucco,
    muroPbMeta,
    0.24
  );
  addWall('Nichos_Costado', 'y', 3.64, 3.4, 4.47, 0.2, 2.7, [], mats.microcement, muroPbMeta, 0.12);
  addBox('Fondo_Nichos', 2.5, 3.62, 3.4, 3.46, 0.2, 2.7, mats.microcement, muroPbMeta);

  // Antepecho escalonado acompañando el segundo tramo de escalera
  for (let i = 0; i < 7; i++) {
    addBox(
      'Muro_Escalonado',
      0.8 + 0.243 * i,
      0.8 + 0.243 * (i + 1),
      3.16,
      3.4,
      0.2,
      0.2 + stepRise * (10 + i) + 0.04,
      mats.whiteStucco,
      muroPbMeta
    );
  }

  // Planta alta (enlucido blanco)
  addWall('Medianera_PA', 'y', 0, -1.42, 8.6, 2.9, 5.4, [], mats.whiteStucco, muroPaMeta);
  addWall('Volumen_Frontal_PA', 'x', -1.42, 3.5, 7.2, 2.9, 5.4, [], mats.porcelanatoFachada, muroPaMeta, 0.17);
  addBox('Volumen_Frontal_Porcelanato_Frente', 3.495, 7.295, -1.515, -1.495, 2.7, 5.4, mats.porcelanatoFachada, muroPaMeta);
  addBox('Volumen_Frontal_Porcelanato_RetornoDer', 7.285, 7.31, -1.515, -1.22, 2.7, 5.4, mats.porcelanatoFachada, muroPaMeta);
  addBox('Volumen_Frontal_Porcelanato_RetornoIzq', 3.485, 3.505, -1.515, -1.335, 2.7, 5.4, mats.porcelanatoFachada, muroPaMeta);
  addWall(
    'Balcon_Fondo_PA',
    'x',
    0,
    0,
    3.5,
    2.9,
    5.4,
    [{ a0: 0.28, a1: 0.56, z0: 3.0, z1: 5.1 }],
    mats.whiteStucco,
    muroPaMeta
  );
  addWall(
    'Balcon_Master_PA',
    'y',
    3.5,
    -1.42,
    2.2,
    2.9,
    5.4,
    [
      { a0: -1.05, a1: -0.2, z0: 2.9, z1: 5.1 },
      { a0: 1.3, a1: 2.05, z0: 2.9, z1: 5.05 },
    ],
    mats.whiteStucco,
    muroPaMeta
  );
  addWall(
    'Lateral_PA',
    'y',
    7.2,
    -1.42,
    8.6,
    2.9,
    5.4,
    [
      { a0: -1.22, a1: -0.35, z0: 3.0, z1: 5.1 },
      { a0: 3.45, a1: 4.1, z0: 4.75, z1: 5.1 },
    ],
    mats.whiteStucco,
    muroPaMeta
  );
  // Volumen saliente lateral (panel negro mate según acabados)
  addWall(
    'Volumen_Lateral_PA',
    'y',
    7.31,
    1.4,
    7.0,
    2.78,
    6.5,
    [{ a0: 3.45, a1: 4.1, z0: 4.75, z1: 5.1 }],
    mats.panelNegroLateral,
    muroPaMeta,
    0.08
  );
  // Fondo PA con vano para la corrediza de vidrio posterior (2.13 x 2.21 m provisional)
  const slideX0 = 0.72;
  const slideX1 = slideX0 + PROJECT_CONFIG.property.provisionalMeasures.rearSlidingDoorW; // 2.85 m
  const slideZ0 = 2.9;
  const slideZ1 = slideZ0 + PROJECT_CONFIG.property.provisionalMeasures.rearSlidingDoorH; // 5.11 m
  addWall(
    'Fondo_PA',
    'x',
    8.6,
    0,
    7.2,
    2.9,
    5.4,
    [
      { a0: slideX0, a1: slideX1, z0: slideZ0, z1: slideZ1 },
      { a0: 3.68, a1: 4.53, z0: 2.95, z1: 5.1 },
    ],
    mats.whiteStucco,
    muroPaMeta
  );
  // Divisiones interiores PA
  addWall(
    'Master_Hall_PA',
    'x',
    2.55,
    3.5,
    7.2,
    2.9,
    5.4,
    [{ a0: 3.65, a1: 4.45, z0: 2.9, z1: 5.05 }],
    mats.whiteStucco,
    muroPaMeta,
    0.12
  );
  addWall('Bano_Master_PA', 'x', 2.15, 0, 3.5, 2.9, 5.4, [], mats.whiteStucco, muroPaMeta, 0.12);
  addWall(
    'Dormitorios_Hall_PA',
    'x',
    4.46,
    0,
    7.2,
    2.9,
    5.4,
    [
      { a0: 2.6, a1: 3.35, z0: 2.9, z1: 5.05 },
      { a0: 3.65, a1: 4.4, z0: 2.9, z1: 5.05 },
    ],
    mats.whiteStucco,
    muroPaMeta,
    0.12
  );
  addWall('Entre_Dormitorios_PA', 'y', 3.56, 4.5, 8.6, 2.9, 5.4, [], mats.whiteStucco, muroPaMeta, 0.12);
  addWall(
    'Bano_Compartido_PA',
    'y',
    4.7,
    2.6,
    4.4,
    2.9,
    5.4,
    [{ a0: 3.0, a1: 3.75, z0: 2.9, z1: 5.05 }],
    mats.whiteStucco,
    muroPaMeta,
    0.12
  );

  // Pretiles sobre cubierta inaccesible posterior (+2.90)
  addWall('Pretil_Ala_Fondo', 'x', 14.6, 0, 3.65, 2.9, 3.8, [], mats.whiteStucco, muroPaMeta);
  addWall('Pretil_Ala_Lateral', 'y', 3.65, 8.68, 14.6, 2.9, 3.8, [], mats.whiteStucco, muroPaMeta);
  addWall('Medianera_Sobre_Ala', 'y', 0, 8.6, 14.6, 2.9, 4.9, [], mats.whiteStucco, muroPaMeta);

  // Cubierta / Terraza (+5.60): pretiles normales (0.90 m -> 6.50 m)
  addWall('Pretil_Balcon', 'x', -1.42, 0, 3.5, 5.6, 6.5, [], mats.whiteStucco, muroCubMeta);
  addWall('Pretil_Retorno_Jardinera', 'y', 3.5, -1.42, 0, 5.6, 6.5, [], mats.whiteStucco, muroCubMeta);
  addWall('Pretil_Fondo_Jardinera', 'x', 0, 3.5, 7.2, 5.6, 6.5, [], mats.whiteStucco, muroCubMeta);
  // Muro lateral completado en terraza hasta el borde frontal (altura normal de pretil)
  addWall('Pretil_Lateral_Completo', 'y', 7.2, -1.42, 8.6, 5.6, 6.5, [], mats.whiteStucco, muroCubMeta);
  // Frente de jardinera frontal / antepecho: MÁXIMO 0.20 m (z: 5.60 -> 5.80 m) en porcelanato frontal
  const planterFrontTop = 5.6 + PROJECT_CONFIG.property.provisionalMeasures.terracePlanterFrontMaxH;
  addWall('Jardinera_Frente_20cm', 'x', -1.42, 3.5, 7.2, 5.6, planterFrontTop, [], mats.porcelanatoFachada, muroCubMeta, 0.17);
  addBox('Antepecho_Porcelanato_Frente', 3.495, 7.295, -1.515, -1.495, 5.4, planterFrontTop, mats.porcelanatoFachada, muroCubMeta);
  addBox('Antepecho_Porcelanato_RetornoDer', 7.285, 7.31, -1.515, -1.22, 5.4, planterFrontTop, mats.porcelanatoFachada, muroCubMeta);
  addBox('Antepecho_Porcelanato_RetornoIzq', 3.485, 3.505, -1.515, -1.335, 5.4, planterFrontTop, mats.porcelanatoFachada, muroCubMeta);
  addWall('Pretil_Fondo_Terraza', 'x', 8.6, 0, 7.2, 5.6, 6.5, [], mats.whiteStucco, muroCubMeta);
  addWall('Medianera_Terraza', 'y', 0, -1.42, 8.6, 5.6, 7.45, [], mats.whiteStucco, muroCubMeta);
  addBox('Aleta_Fachada', -0.12, 0.1, -1.62, -1.32, 2.7, 7.55, mats.whiteStucco, muroCubMeta);

  // Caja de gradas en cubierta
  addWall('Caja_Gradas_Frente', 'x', 2.2, 0, 2.75, 5.6, 7.75, [], mats.whiteStucco, muroCubMeta);
  addWall(
    'Caja_Gradas_Fondo',
    'x',
    4.35,
    0,
    2.75,
    5.6,
    7.75,
    [{ a0: 0.6, a1: 1.7, z0: 6.9, z1: 7.3 }],
    mats.whiteStucco,
    muroCubMeta
  );
  addWall(
    'Caja_Gradas_Puerta',
    'y',
    2.75,
    2.2,
    4.35,
    5.6,
    7.75,
    [{ a0: 3.35, a1: 4.2, z0: 5.6, z1: 7.65 }],
    mats.whiteStucco,
    muroCubMeta
  );
  addBox('Techo_Caja_Gradas', -0.08, 2.9, 2.05, 4.5, 7.75, 7.93, mats.whiteStucco, muroCubMeta);

  // ============================================================================
  // ETAPA 5: FACHADA, VENTANALES, CORREDIZA POSTERIOR, PISOS Y ACABADOS
  // ============================================================================
  const fachPbMeta: SimNodeMeta = { level: 'pb', layer: 'fachada', stage: 5, materialRole: 'finish' };
  const fachPaMeta: SimNodeMeta = { level: 'pa', layer: 'fachada', stage: 5, materialRole: 'finish' };
  const fachCubMeta: SimNodeMeta = { level: 'cubierta', layer: 'fachada', stage: 5, materialRole: 'finish' };

  // Ventanas PB
  addWindow('x', 0, 0.28, 0.56, 0.35, 2.45, 'pb', 1, 0.27);
  addWindow('x', 0, 3.95, 6.8, 0.35, 2.55, 'pb', 3, 0.27);
  addWindow('y', 7.2, 4.4, 4.95, 0.35, 2.45, 'pb', 1, 0.27);
  addWindow('y', 7.2, 6.3, 6.8, 0.35, 2.45, 'pb', 1, 0.27);
  for (const [a, b] of [
    [7.75, 8.25],
    [9.55, 10.05],
    [12.05, 12.6],
  ]) {
    addWindow('y', 3.65, a, b, 0.35, 2.45, 'pb', 1, 0.27);
  }
  addWindow('x', 14.6, 1.2, 2.05, 1.95, 2.4, 'pb', 1, 0);

  // Ventanas PA y caja de gradas
  addWindow('x', 0, 0.28, 0.56, 3.0, 5.1, 'pa', 1, 0.27);
  addWindow('y', 3.5, -1.05, -0.2, 2.9, 5.1, 'pa', 1, 0);
  addWindow('y', 7.2, -1.22, -0.35, 3.0, 5.1, 'pa', 1, 0.27);
  addWindow('y', 7.26, 3.45, 4.1, 4.75, 5.1, 'pa', 1, 0, 0.14);
  addWindow('x', 8.6, 3.68, 4.53, 2.95, 5.1, 'pa', 1, 0.27);
  addWindow('x', 4.35, 0.6, 1.7, 6.9, 7.3, 'cubierta', 2, 0);

  // Corrediza de vidrio posterior PA (2.13 x 2.21 m con hoja fija + hoja móvil)
  addWindow('x', 8.6, slideX0, slideX1, slideZ0, slideZ1, 'pa', 2, 0, 0.1);
  // Manija metálica de la corrediza
  addCyl('Manija_Corrediza', slideX0 + 1.12, 8.66, 3.85, 0.012, 0.32, mats.steel, fachPaMeta, false);

  // Puerta principal (negra/madera contemporánea con vidrio lateral) y mampara posterior PB
  addWindow('x', 0, 2.86, 3.1, 0.2, 2.45, 'pb', 1, 0);
  addWindow('x', 7.55, 4.4, 4.82, 0.2, 2.5, 'pb', 1, 0);
  addWindow('x', 7.55, 5.78, 6.2, 0.2, 2.5, 'pb', 1, 0);

  // Hoja puerta ingreso frontal y puerta salida patio
  for (const [yPos, x0, x1, z1, side] of [
    [0, 2.1, 2.86, 2.45, -1],
    [7.55, 4.82, 5.78, 2.5, 1],
  ] as const) {
    addBox('Marco_Puerta', x0, x0 + 0.045, yPos - 0.05, yPos + 0.05, 0.2, z1, mats.aluminumBlack, fachPbMeta);
    addBox('Marco_Puerta', x1 - 0.045, x1, yPos - 0.05, yPos + 0.05, 0.2, z1, mats.aluminumBlack, fachPbMeta);
    addBox('Marco_Puerta', x0, x1, yPos - 0.05, yPos + 0.05, z1 - 0.045, z1, mats.aluminumBlack, fachPbMeta);
    addBox('Hoja_Puerta', x0 + 0.045, x1 - 0.045, yPos - 0.03, yPos + 0.03, 0.2, z1 - 0.045, mats.doorBlack, fachPbMeta);
    addCyl('Tirador_Puerta', side < 0 ? x1 - 0.12 : x0 + 0.12, yPos + side * 0.07, 0.9, 0.014, 0.95, mats.steel, fachPbMeta, false);
  }
  // Puerta de madera de acceso a terraza
  addBox('Puerta_Terraza', 2.72, 2.78, 3.35, 4.2, 5.6, 7.65, mats.woodDoor, fachCubMeta);

  // Baranda de vidrio del balcón frontal PA
  addBox(
    'Vidrio_Baranda_Balcon',
    0.1,
    3.42,
    -1.45,
    -1.43,
    2.96,
    3.86,
    mats.glass,
    { ...fachPaMeta, materialRole: 'glass' },
    false
  );
  addBox('Pasamanos_Balcon', 0.08, 3.44, -1.47, -1.41, 3.86, 3.91, mats.aluminumBlack, fachPaMeta);
  addBox('Perfil_Base_Balcon', 0.08, 3.44, -1.48, -1.4, 2.9, 2.97, mats.aluminumBlack, fachPaMeta);

  // Remates metálicos negros sobre todos los pretiles
  const addRemate = (axis: 'x' | 'y', p: number, a: number, b: number, z: number, level: NodeLevel, th = 0.21) => {
    const m: SimNodeMeta = { level, layer: 'fachada', stage: 5, stageOrder: 0.75, materialRole: 'finish' };
    if (axis === 'x') addBox('Remate_Pretil', a, b, p - th / 2, p + th / 2, z, z + 0.045, mats.aluminumBlack, m);
    else addBox('Remate_Pretil', p - th / 2, p + th / 2, a, b, z, z + 0.045, mats.aluminumBlack, m);
  };
  addRemate('x', -1.42, 0.05, 3.58, 6.5, 'cubierta');
  addRemate('y', 3.5, -1.48, 0.08, 6.5, 'cubierta');
  addRemate('x', 0, 3.42, 7.28, 6.5, 'cubierta');
  addRemate('y', 7.2, -1.48, 8.68, 6.5, 'cubierta');
  addRemate('x', -1.42, 3.52, 7.28, planterFrontTop, 'cubierta', 0.22);
  addRemate('x', 8.6, 0, 7.28, 6.5, 'cubierta');
  addRemate('y', 0, -1.35, 8.68, 7.45, 'cubierta');
  addRemate('y', 0, 8.68, 14.68, 4.9, 'pa');
  addRemate('x', 14.6, 0.05, 3.74, 3.8, 'pa');
  addRemate('y', 3.65, 8.68, 14.68, 3.8, 'pa');
  addBox('Remate_Caja', -0.1, 2.92, 2.03, 4.52, 7.93, 7.975, mats.aluminumBlack, fachCubMeta);

  // Apliques de fachada y focos LED en nichos
  const apliques: [number, number, number, number, number, NodeLevel][] = [
    [1.35, -0.09, 1.75, 0, -1, 'pb'],
    [7.29, 2.3, 1.75, 1, 0, 'pb'],
    [7.29, 5.62, 1.75, 1, 0, 'pb'],
    [6.7, 7.64, 1.75, 0, 1, 'pb'],
    [3.98, 7.64, 1.75, 0, 1, 'pb'],
    [3.74, 11.35, 1.75, 1, 0, 'pb'],
    [3.74, 13.6, 1.75, 1, 0, 'pb'],
    [3.2, 8.69, 4.3, 0, 1, 'pa'],
  ];
  apliques.forEach(([x, y, z, dx, dy, lvl]) => {
    const m: SimNodeMeta = { level: lvl, layer: 'fachada', stage: 5, stageOrder: 0.85, materialRole: 'finish' };
    addBox('Aplique_Cuerpo', x - 0.04, x + 0.04, y - 0.04, y + 0.04, z, z + 0.2, mats.aluminumBlack, m, false);
    addBox('Aplique_Luz', x - 0.03 + dx * 0.02, x + 0.03 + dx * 0.02, y - 0.03 + dy * 0.02, y + 0.03 + dy * 0.02, z - 0.01, z + 0.21, mats.warmLightFixture, m, false);
  });

  // LED en los 3 nichos + cerámica decorativa
  for (const z of [0.62, 1.27, 1.92]) {
    addBox('LED_Nicho', 2.95, 3.47, 3.34, 3.37, z + 0.33, z + 0.35, mats.ledStrip, {
      level: 'pb',
      layer: 'muros',
      stage: 5,
      materialRole: 'finish',
    }, false);
  }

  // Pisos acabados (Porcelanato PB, Duela PA, Cerámica Terraza/Balcón)
  const finishPb: SimNodeMeta = { level: 'pb', layer: 'muros', stage: 5, stageOrder: 0.25, materialRole: 'finish' };
  const finishPa: SimNodeMeta = { level: 'pa', layer: 'muros', stage: 5, stageOrder: 0.35, materialRole: 'finish' };
  const finishCub: SimNodeMeta = { level: 'cubierta', layer: 'muros', stage: 5, stageOrder: 0.45, materialRole: 'finish' };

  addBox('Piso_Porcelanato_PB', 0.08, 7.12, 0.08, 7.47, 0.2, 0.22, mats.porcelanato, finishPb, false, true);
  addBox('Piso_Porcelanato_Ala', 0.08, 3.57, 7.47, 14.52, 0.2, 0.22, mats.porcelanato, finishPb, false, true);
  addBox('Piso_Duela_Master', 3.58, 7.12, -1.33, 2.49, 2.9, 2.92, mats.duela, finishPa, false, true);
  addBox('Piso_Balcon', 0.08, 3.42, -1.38, -0.08, 2.9, 2.92, mats.terrazaTile, finishPa, false, true);
  addBox('Piso_Duela_Hall', 2.75, 7.12, 2.6, 4.4, 2.9, 2.92, mats.duela, finishPa, false, true);
  addBox('Piso_Duela_Dorms', 0.08, 7.12, 4.52, 8.52, 2.9, 2.92, mats.duela, finishPa, false, true);

  // Pisos de terraza y cama de tierra/grava en jardinera frontal (frente <= 20 cm)
  addBox('Piso_Terraza_Balcon', 0.08, 3.42, -1.34, 0.08, 5.6, 5.62, mats.terrazaTile, finishCub, false, true);
  addBox('Piso_Terraza_Frente', 0.08, 7.12, 0.08, 2.12, 5.6, 5.62, mats.terrazaTile, finishCub, false, true);
  addBox('Piso_Terraza_Lateral', 2.83, 7.12, 2.12, 4.43, 5.6, 5.62, mats.terrazaTile, finishCub, false, true);
  addBox('Piso_Terraza_Fondo', 0.08, 7.12, 4.43, 8.52, 5.6, 5.62, mats.terrazaTile, finishCub, false, true);
  addBox('Sustrato_Jardinera_Terraza', 3.58, 7.12, -1.34, -0.08, 5.6, 5.75, mats.excavationSoil, {
    level: 'cubierta',
    layer: 'jardineria',
    stage: 5,
    stageOrder: 0.7,
    materialRole: 'environment',
  }, false, true);

  // Pasamanos negro en escalera
  addBox('Baranda_Escalera', 0.9, 2.65, 3.1, 3.14, 1.55, 1.6, mats.aluminumBlack, finishPb, false);

  // ============================================================================
  // ETAPA 6: JARDINERÍA, CERRAMIENTO Y MOBILIARIO ILUSTRATIVO
  // ============================================================================
  const jardMeta: SimNodeMeta = { level: 'terreno', layer: 'jardineria', stage: 6, materialRole: 'environment' };
  const mobPb: SimNodeMeta = { level: 'pb', layer: 'mobiliario', stage: 6, materialRole: 'furniture' };
  const mobPa: SimNodeMeta = { level: 'pa', layer: 'mobiliario', stage: 6, materialRole: 'furniture' };
  const mobCub: SimNodeMeta = { level: 'cubierta', layer: 'mobiliario', stage: 6, materialRole: 'furniture' };

  // Cerramiento perimetral (linderos 2.50 m) y rejas frontales con portón vehicular
  const cerrMeta: SimNodeMeta = { level: 'terreno', layer: 'fachada', stage: 6, stageOrder: 0.2, materialRole: 'finish' };
  addBox('Lindero_Derecho', lotW - 0.15, lotW, lotYMin, lotYMax, 0, 2.5, mats.microcement, cerrMeta);
  addBox('Lindero_Izq_Fondo', -0.15, 0, 14.7, lotYMax, 0, 2.5, mats.microcement, cerrMeta);
  addBox('Lindero_Izq_Frente', -0.15, 0, lotYMin, -1.66, 0, 2.5, mats.microcement, cerrMeta);
  addBox('Lindero_Fondo', -0.15, lotW, lotYMax - 0.15, lotYMax, 0, 2.5, mats.microcement, cerrMeta);

  // Muretes, pilares, reja peatonal y portón garaje (y = -4.14)
  const yf = lotYMin;
  for (const [a, b] of [
    [0.0, 0.95],
    [1.7, 1.9],
    [2.85, 3.05],
    [6.2, 6.4],
    [9.3, 9.5],
    [lotW - 0.34, lotW],
  ]) {
    addBox('Pilar_Cerramiento', a, b, yf - 0.11, yf + 0.11, 0, 2.2, mats.microcement, cerrMeta);
    addBox('Remate_Pilar', a - 0.02, b + 0.02, yf - 0.13, yf + 0.13, 2.2, 2.25, mats.aluminumBlack, cerrMeta);
  }
  for (const [a, b] of [
    [0.95, 1.7],
    [3.05, 6.2],
    [6.4, 9.3],
  ]) {
    addBox('Murete_Frente', a, b, yf - 0.08, yf + 0.08, 0, 0.52, mats.microcement, cerrMeta);
    addBox('Riel_Sup_Reja', a, b, yf - 0.025, yf + 0.025, 2.06, 2.1, mats.aluminumBlack, cerrMeta);
    addBox('Riel_Inf_Reja', a, b, yf - 0.025, yf + 0.025, 0.58, 0.62, mats.aluminumBlack, cerrMeta);
    const bars = Math.max(3, Math.round((b - a) / 0.18));
    for (let i = 0; i < bars; i++) {
      const bx = a + ((i + 0.5) * (b - a)) / bars;
      addBox('Barrote_Reja', bx - 0.012, bx + 0.012, yf - 0.018, yf + 0.018, 0.6, 2.08, mats.aluminumBlack, cerrMeta, false);
    }
  }
  // Puerta peatonal y portón vehicular de lamas
  addBox('Puerta_Peatonal_Marco', 1.92, 2.83, yf - 0.02, yf + 0.02, 0.06, 2.08, mats.aluminumBlack, cerrMeta, false);
  for (let i = 0; i < 10; i++) {
    const lz = 0.14 + i * 0.19;
    addBox('Lama_Porton', 9.54, lotW - 0.38, yf - 0.02, yf + 0.02, lz, lz + 0.12, mats.aluminumBlack, cerrMeta, false);
  }

  // Gradas de acceso frontal y posterior + losetas sobre grava + estacionamiento lateral descubierto
  addBox('Grada_Ingreso_1', 1.55, 5.75, -1.62, -0.08, 0.0, 0.09, mats.paver, jardMeta, false, true);
  addBox('Grada_Ingreso_2', 1.75, 5.55, -1.28, -0.08, 0.0, 0.17, mats.paver, jardMeta, false, true);
  addBox('Grada_Patio_1', 4.0, 6.7, 7.62, 9.1, 0.0, 0.09, mats.paver, jardMeta, false, true);
  addBox('Grada_Patio_2', 4.2, 6.5, 7.62, 8.75, 0.0, 0.17, mats.paver, jardMeta, false, true);

  const addPaverPath = (x0: number, x1: number, y0: number, y1: number, count: number, axis: 'x' | 'y') => {
    addBox('Cama_Grava', x0 - 0.12, x1 + 0.12, y0 - 0.12, y1 + 0.12, 0.0, 0.028, mats.gravel, jardMeta, false, true);
    const gap = 0.12;
    for (let i = 0; i < count; i++) {
      if (axis === 'y') {
        const ya = y0 + ((y1 - y0) * i) / count + gap / 2;
        const yb = y0 + ((y1 - y0) * (i + 1)) / count - gap / 2;
        addBox('Loseta', x0, x1, ya, yb, 0.0, 0.055, mats.paver, jardMeta, false, true);
      } else {
        const xa = x0 + ((x1 - x0) * i) / count + gap / 2;
        const xb = x0 + ((x1 - x0) * (i + 1)) / count - gap / 2;
        addBox('Loseta', xa, xb, y0, y1, 0.0, 0.055, mats.paver, jardMeta, false, true);
      }
    }
  };
  addPaverPath(1.9, 2.9, -4.0, -1.72, 3, 'y');
  addPaverPath(8.15, 9.0, -1.6, 9.2, 10, 'y');
  addPaverPath(4.75, 5.6, 9.3, 14.8, 6, 'y');
  // Plaza de estacionamiento lateral descubierto (1 plaza)
  addPaverPath(9.5, 12.2, -3.95, 2.8, 5, 'y');

  // Vegetación (árboles, arbustos y pastos ornamentales + plantas en jardinera terraza)
  const addBush = (x: number, y: number, z: number, r: number, mat: THREE.Material, level: NodeLevel) => {
    const m: SimNodeMeta = { level, layer: 'jardineria', stage: 6, stageOrder: 0.45, materialRole: 'environment' };
    const sp = new THREE.Mesh(unitSphere, mat);
    sp.name = 'Arbusto';
    sp.scale.set(r, r * 0.82, r);
    sp.position.copy(blenderToThree(x, y, z + r * 0.65));
    tag(sp, m, true, true);
  };

  const addTree = (x: number, y: number, h: number, r: number) => {
    const m: SimNodeMeta = { level: 'terreno', layer: 'jardineria', stage: 6, stageOrder: 0.6, materialRole: 'environment' };
    addCyl('Tronco_Arbol', x, y, 0, 0.09, h * 0.55, mats.bark, m);
    const canopy = new THREE.Mesh(unitSphere, mats.foliageDark);
    canopy.name = 'Copa_Arbol';
    canopy.scale.set(r, r * 0.95, r);
    canopy.position.copy(blenderToThree(x, y, h * 0.72));
    tag(canopy, m, true, true);
    const canopy2 = new THREE.Mesh(unitSphere, mats.foliageLight);
    canopy2.name = 'Copa_Arbol_Sec';
    canopy2.scale.set(r * 0.7, r * 0.68, r * 0.7);
    canopy2.position.copy(blenderToThree(x + r * 0.45, y - r * 0.25, h * 0.6));
    tag(canopy2, m, true, true);
  };

  // Jardines laterales y frontales
  for (const y of [-0.25, 0.6, 1.5, 2.8, 3.8, 5.2, 6.5, 7.4]) {
    addBush(7.66, y, 0.02, 0.32, y % 2 > 0.5 ? mats.ornamentalGrass : mats.foliageLight, 'terreno');
  }
  for (const y of [9.8, 10.9, 12.1, 13.4, 14.3]) {
    addBush(4.15, y, 0.02, 0.3, mats.ornamentalGrass, 'terreno');
  }
  for (const [x, y] of [
    [0.5, -0.6],
    [1.1, -0.9],
    [6.3, -0.45],
  ]) {
    addBush(x, y, 0.02, 0.28, mats.ornamentalGrass, 'terreno');
  }
  addTree(9.6, 14.6, 3.2, 1.05);
  addTree(10.9, 17.2, 3.4, 1.05);

  // Pérgola metálica negra superior de terraza (+5,60 m, apoyada a ras sobre el pretil)
  addBox('Pergola_Techo_VigaFrente', 0.0, 3.6, -1.48, -1.34, 7.42, 7.6, mats.aluminumBlack, fachCubMeta);
  addBox('Pergola_Techo_VigaFondo', 0.0, 3.6, 8.48, 8.62, 7.42, 7.6, mats.aluminumBlack, fachCubMeta);
  addBox('Pergola_Techo_VigaDer', 3.48, 3.62, -1.48, 8.62, 7.42, 7.6, mats.aluminumBlack, fachCubMeta);
  addBox('Pergola_Techo_VigaIzq', 0.0, 0.14, -1.48, 8.62, 7.42, 7.6, mats.aluminumBlack, fachCubMeta);
  addBox('Pergola_Techo_PilarFrontIzq', 0.06, 0.18, -1.48, -1.36, 6.5, 7.46, mats.aluminumBlack, fachCubMeta);
  addBox('Pergola_Techo_PilarFrontDer', 3.46, 3.58, -1.48, -1.36, 6.5, 7.46, mats.aluminumBlack, fachCubMeta);
  addBox('Pergola_Techo_PilarFondo', 3.46, 3.58, 8.46, 8.58, 6.5, 7.46, mats.aluminumBlack, fachCubMeta);
  for (let y = -1.24; y <= 8.38; y += 0.24) {
    const inCajaY = y >= 2.02 && y <= 4.54;
    const xStart = inCajaY ? 2.92 : 0.12;
    addBox('Pergola_Techo_Lama', xStart, 3.5, y - 0.024, y + 0.024, 7.46, 7.58, mats.aluminumBlack, fachCubMeta);
  }

  // Área de Picnic / BBQ posterior detrás del ala (x: 0.05..4.75, y: 14.65..18.35)
  addBox('Picnic_Cama_Grava', 0.02, 4.84, 14.62, 18.38, 0.0, 0.028, mats.gravel, jardMeta, false, true);
  for (let px = 0; px < 4; px++) {
    for (let py = 0; py < 4; py++) {
      const lx0 = 0.08 + px * 1.15;
      const ly0 = 14.68 + py * 0.9;
      addBox('Picnic_Loseta', lx0, lx0 + 1.07, ly0, ly0 + 0.84, 0.005, 0.052, mats.paver, jardMeta, false, true);
    }
  }
  addBox('Pergola_Picnic_VigaExt', 4.38, 4.52, 14.64, 18.38, 2.7, 2.86, mats.aluminumBlack, fachPbMeta);
  addBox('Pergola_Picnic_VigaFront', 0.02, 4.52, 14.64, 14.78, 2.7, 2.86, mats.aluminumBlack, fachPbMeta);
  addBox('Pergola_Picnic_VigaFondo', 0.02, 4.52, 18.24, 18.38, 2.7, 2.86, mats.aluminumBlack, fachPbMeta);
  for (const pyCol of [14.68, 16.5, 18.28]) {
    addBox('Pergola_Picnic_Col', 4.39, 4.51, pyCol - 0.06, pyCol + 0.06, 0.04, 2.74, mats.aluminumBlack, fachPbMeta);
  }
  for (let y = 14.88; y <= 18.14; y += 0.22) {
    addBox('Pergola_Picnic_Lama', 0.12, 4.4, y - 0.022, y + 0.022, 2.74, 2.85, mats.aluminumBlack, fachPbMeta);
  }
  addBox('Picnic_BBQ_Base', 0.35, 3.05, 17.68, 18.32, 0.05, 0.88, mats.microcement, mobPb);
  addBox('Picnic_BBQ_Meson', 0.32, 3.08, 17.64, 18.34, 0.88, 0.93, mats.quartz, mobPb);
  addBox('Picnic_BBQ_Parrilla', 1.55, 2.45, 17.74, 18.24, 0.93, 1.06, mats.steel, mobPb);
  addBox('Picnic_BBQ_Parrilla_Tapa', 1.58, 2.42, 18.08, 18.24, 1.06, 1.28, mats.steel, mobPb);
  addBox('Picnic_BBQ_Fregadero', 0.62, 1.18, 17.78, 18.18, 0.925, 0.94, mats.steel, mobPb);
  addBox('Picnic_Mesa_Tablero', 1.45, 3.05, 15.65, 16.55, 0.72, 0.77, mats.woodWalnut, mobPb);
  addBox('Picnic_Mesa_Pata_1', 1.55, 1.61, 15.78, 16.42, 0.05, 0.72, mats.aluminumBlack, mobPb);
  addBox('Picnic_Mesa_Pata_2', 2.89, 2.95, 15.78, 16.42, 0.05, 0.72, mats.aluminumBlack, mobPb);
  for (const [sx, sy] of [
    [1.85, 15.32],
    [2.65, 15.32],
    [1.85, 16.88],
    [2.65, 16.88],
  ]) {
    addBox('Picnic_Silla_Base', sx - 0.2, sx + 0.2, sy - 0.18, sy + 0.18, 0.05, 0.47, mats.aluminumBlack, mobPb);
  }
  addBush(5.02, 15.1, 0.03, 0.36, mats.foliageDark, 'terreno');

  // Plantas decorativas en la jardinera de la terraza (frente <= 20 cm)
  for (let i = 0; i < 8; i++) {
    const px = 3.9 + i * 0.42;
    const py = -0.72 + (i % 2 === 0 ? -0.12 : 0.12);
    addBush(px, py, 5.72, 0.28, i % 2 === 0 ? mats.ornamentalGrass : mats.foliageLight, 'cubierta');
  }

  // --- MOBILIARIO PB: SALA, COMEDOR, COCINA CON ISLA, DORMITORIO PB ---
  // Sala
  addBox('Alfombra_Sala', 3.95, 6.5, 0.5, 2.95, 0.22, 0.24, mats.carpet, mobPb, false, true);
  addBox('Sofa_Base', 3.88, 4.72, 0.65, 2.75, 0.32, 0.58, mats.fabricLinen, mobPb);
  addBox('Sofa_Respaldo', 3.82, 4.08, 0.65, 2.75, 0.55, 0.98, mats.fabricLinen, mobPb);
  addBox('Cojin_Sala_1', 4.12, 4.35, 0.85, 1.35, 0.58, 0.88, mats.fabricTerracotta, mobPb);
  addBox('Cojin_Sala_2', 4.12, 4.35, 2.05, 2.52, 0.58, 0.88, mats.fabricSage, mobPb);
  addCyl('Mesa_Centro', 5.38, 1.65, 0.24, 0.44, 0.36, mats.woodOak, mobPb);
  addBox('Panel_TV', 7.06, 7.12, 0.35, 3.4, 0.22, 2.55, mats.microcement, mobPb);
  addBox('TV_Sala', 7.0, 7.06, 0.9, 2.55, 1.12, 2.02, mats.screenDark, mobPb);
  addBox('Mueble_TV', 6.68, 7.06, 0.45, 3.0, 0.45, 0.78, mats.cabinetDark, mobPb);

  // Comedor
  addBox('Mesa_Comedor', 4.55, 6.25, 5.15, 6.05, 0.9, 0.96, mats.woodWalnut, mobPb);
  addBox('Pata_Comedor_1', 4.88, 4.98, 5.35, 5.85, 0.22, 0.9, mats.aluminumBlack, mobPb);
  addBox('Pata_Comedor_2', 5.82, 5.92, 5.35, 5.85, 0.22, 0.9, mats.aluminumBlack, mobPb);
  for (const [cx, cy] of [
    [4.95, 4.86],
    [5.85, 4.86],
    [4.95, 6.34],
    [5.85, 6.34],
    [4.26, 5.6],
    [6.54, 5.6],
  ]) {
    addBox('Silla_Comedor', cx - 0.22, cx + 0.22, cy - 0.22, cy + 0.22, 0.22, 0.68, mats.fabricLinen, mobPb);
    addBox('Respaldo_Silla', cx - 0.2, cx + 0.2, cy - 0.04, cy + 0.04, 0.68, 1.02, mats.woodOak, mobPb);
  }

  // Cocina con isla y desayunador
  addBox('Refrigeradora', 0.1, 0.74, 4.52, 5.24, 0.24, 2.12, mats.steel, mobPb);
  addBox('Mueble_Bajo_Cocina', 0.1, 0.66, 5.26, 7.72, 0.22, 1.06, mats.cabinetTaupe, mobPb);
  addBox('Meson_Cocina', 0.1, 0.7, 5.26, 7.74, 1.06, 1.11, mats.quartz, mobPb);
  addBox('Mueble_Alto_Cocina', 0.1, 0.44, 5.26, 7.72, 1.78, 2.66, mats.cabinetWhite, mobPb);
  addBox('Torre_Hornos', 0.1, 0.68, 7.74, 8.52, 0.22, 2.66, mats.cabinetDark, mobPb);
  addBox('Horno_Empotrado', 0.67, 0.7, 7.86, 8.4, 0.98, 1.52, mats.screenDark, mobPb);
  addBox('Isla_Base', 1.68, 2.38, 5.38, 7.36, 0.22, 1.06, mats.cabinetDark, mobPb);
  addBox('Isla_Meson_Cuarzo', 1.58, 2.74, 5.28, 7.46, 1.06, 1.12, mats.quartz, mobPb);
  for (const by of [5.75, 6.35, 6.95]) {
    addCyl('Banco_Isla', 2.98, by, 0.22, 0.2, 0.74, mats.fabricLinen, mobPb);
  }

  // Dormitorio PB
  addBox('Cama_PB_Base', 0.18, 2.18, 9.8, 11.4, 0.22, 0.56, mats.woodOak, mobPb);
  addBox('Cama_PB_Colchon', 0.22, 2.15, 9.84, 11.36, 0.56, 0.82, mats.fabricLight, mobPb);
  addBox('Cama_PB_Manta', 1.4, 2.18, 9.8, 11.4, 0.78, 0.86, mats.fabricSage, mobPb);

  // --- MOBILIARIO PA: DORMITORIO MÁSTER Y DORMITORIOS SECUNDARIOS ---
  addBox('Cabecero_Master', 7.0, 7.1, -0.18, 1.62, 3.0, 4.05, mats.fabricLinen, mobPa);
  addBox('Cama_Master_Base', 5.0, 7.0, -0.1, 1.55, 2.92, 3.24, mats.woodOak, mobPa);
  addBox('Cama_Master_Colchon', 5.04, 6.98, -0.06, 1.51, 3.24, 3.52, mats.fabricLight, mobPa);
  addBox('Cama_Master_Manta', 5.02, 5.75, -0.1, 1.55, 3.48, 3.58, mats.fabricTerracotta, mobPa);
  addBox('Velador_Master_1', 6.72, 7.08, -0.52, -0.16, 3.12, 3.45, mats.woodWalnut, mobPa);
  addBox('Velador_Master_2', 6.72, 7.08, 1.6, 1.96, 3.12, 3.45, mats.woodWalnut, mobPa);
  addBox('Closet_Master', 4.6, 7.08, 1.96, 2.48, 2.92, 5.36, mats.cabinetWhite, mobPa);
  addBox('Alfombra_Master', 4.35, 6.4, -0.75, 1.75, 2.92, 2.94, mats.carpet, mobPa, false, true);

  // Dormitorios secundarios PA
  addBox('Cama_Dorm1', 5.15, 7.05, 5.95, 7.35, 2.92, 3.48, mats.fabricLight, mobPa);
  addBox('Manta_Dorm1', 5.15, 5.8, 5.95, 7.35, 3.45, 3.54, mats.fabricSage, mobPa);
  addBox('Cama_Dorm2', 0.16, 2.06, 5.95, 7.35, 2.92, 3.48, mats.fabricLight, mobPa);
  addBox('Manta_Dorm2', 1.4, 2.06, 5.95, 7.35, 3.45, 3.54, mats.fabricTerracotta, mobPa);

  // --- MOBILIARIO CUBIERTA / TERRAZA ---
  addBox('Alfombra_Terraza', 3.9, 6.5, 0.55, 2.9, 5.62, 5.64, mats.carpet, mobCub, false, true);
  addBox('Sofa_Terraza_1', 4.0, 6.4, 0.35, 1.05, 5.72, 6.08, mats.woodWalnut, mobCub);
  addBox('Cojin_Terraza_1', 4.04, 6.36, 0.4, 1.02, 6.08, 6.26, mats.fabricLight, mobCub);
  addBox('Sofa_Terraza_2', 5.72, 6.42, 1.08, 2.55, 5.72, 6.08, mats.woodWalnut, mobCub);
  addBox('Cojin_Terraza_2', 5.76, 6.38, 1.1, 2.52, 6.08, 6.26, mats.fabricLight, mobCub);
  addCyl('Mesa_Terraza', 4.85, 1.78, 5.62, 0.44, 0.36, mats.woodWalnut, mobCub);

  // Luces interiores cálidas (intensidad modulada dinámicamente al atardecer)
  const lightCoords: [number, number, number][] = [
    [5.4, 1.9, 2.45],   // Sala
    [5.4, 5.6, 2.45],   // Comedor
    [2.1, 6.4, 2.45],   // Cocina
    [5.4, 0.7, 5.15],   // Master
    [4.9, 1.6, 7.2],    // Terraza
    [2.25, 16.1, 2.55], // Picnic BBQ
  ];
  lightCoords.forEach(([lx, ly, lz], i) => {
    const pt = new THREE.PointLight(0xffb463, 0, 9.5, 1.7);
    pt.name = `Luz_Interior_${i + 1}`;
    pt.position.copy(blenderToThree(lx, ly, lz));
    pt.castShadow = false; // Solo el sol proyecta sombras para mantener alto rendimiento
    root.add(pt);
    interiorLights.push(pt);
  });

  return {
    root,
    interiorLights,
    dispose: () => {
      sharedGeometries.forEach((g) => g.dispose());
    },
  };
}
