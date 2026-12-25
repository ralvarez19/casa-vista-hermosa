import * as THREE from 'three';
import type { MepNetworkId } from '../types/simulator';

function createTileTexture(
  baseHex: string,
  altHex: string,
  groutHex: string,
  cols: number,
  rows: number,
  repeatX: number,
  repeatY: number,
  noiseAmt = 10
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = groutHex;
    ctx.fillRect(0, 0, size, size);
    const w = size / cols;
    const h = size / rows;
    const pad = Math.max(1.5, size * 0.008);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? baseHex : altHex;
        ctx.fillRect(c * w + pad, r * h + pad, w - pad * 2, h - pad * 2);
      }
    }
    if (noiseAmt > 0) {
      const img = ctx.getImageData(0, 0, size, size);
      const d = img.data;
      let seed = 42;
      for (let i = 0; i < d.length; i += 4) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const delta = ((seed & 255) / 255 - 0.5) * noiseAmt;
        d[i] = Math.min(255, Math.max(0, d[i] + delta));
        d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + delta));
        d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + delta));
      }
      ctx.putImageData(img, 0, 0);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function createNoiseTexture(hexA: string, hexB: string, repeat = 6): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = hexA;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = hexB;
    let seed = 1337;
    for (let i = 0; i < 900; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const x = (seed % size);
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const y = (seed % size);
      const r = 1 + (seed % 3);
      ctx.globalAlpha = 0.28;
      ctx.fillRect(x, y, r, r);
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

export interface MaterialLibrary {
  whiteStucco: THREE.MeshStandardMaterial;
  warmGreyStucco: THREE.MeshStandardMaterial;
  porcelanatoFachada: THREE.MeshStandardMaterial;
  panelNegroLateral: THREE.MeshStandardMaterial;
  rawConcrete: THREE.MeshStandardMaterial;
  rawBlock: THREE.MeshStandardMaterial;
  excavationSoil: THREE.MeshStandardMaterial;
  aluminumBlack: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  doorBlack: THREE.MeshStandardMaterial;
  woodDoor: THREE.MeshStandardMaterial;
  woodWalnut: THREE.MeshStandardMaterial;
  woodOak: THREE.MeshStandardMaterial;
  porcelanato: THREE.MeshStandardMaterial;
  duela: THREE.MeshStandardMaterial;
  terrazaTile: THREE.MeshStandardMaterial;
  quartz: THREE.MeshStandardMaterial;
  cabinetWhite: THREE.MeshStandardMaterial;
  cabinetTaupe: THREE.MeshStandardMaterial;
  cabinetDark: THREE.MeshStandardMaterial;
  microcement: THREE.MeshStandardMaterial;
  fabricLinen: THREE.MeshStandardMaterial;
  fabricLight: THREE.MeshStandardMaterial;
  fabricTerracotta: THREE.MeshStandardMaterial;
  fabricSage: THREE.MeshStandardMaterial;
  carpet: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  screenDark: THREE.MeshStandardMaterial;
  ceramic: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  foliageLight: THREE.MeshStandardMaterial;
  ornamentalGrass: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  gravel: THREE.MeshStandardMaterial;
  paver: THREE.MeshStandardMaterial;
  sidewalk: THREE.MeshStandardMaterial;
  cobblestone: THREE.MeshStandardMaterial;
  neighborHouse: THREE.MeshStandardMaterial;
  mountainNear: THREE.MeshStandardMaterial;
  mountainFar: THREE.MeshStandardMaterial;
  warmLightFixture: THREE.MeshStandardMaterial;
  ledStrip: THREE.MeshStandardMaterial;
  xrayStructure: THREE.MeshStandardMaterial;
  xrayWall: THREE.MeshStandardMaterial;
  mep: Record<MepNetworkId, THREE.MeshStandardMaterial>;
  mepDimmed: THREE.MeshStandardMaterial;
  all: THREE.Material[];
  dispose: () => void;
}

export function createMaterialLibrary(): MaterialLibrary {
  const textures: THREE.Texture[] = [];
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const porcelanatoTex = trackTex(createTileTexture('#c9c5bd', '#c2beb6', '#9b968d', 4, 4, 3.5, 3.5, 8));
  const porcelanatoFachadaTex = trackTex(createTileTexture('#686b70', '#5b5e63', '#36393e', 2, 2, 1.75, 1.85, 16));
  const panelNegroTex = trackTex(createTileTexture('#2a2d32', '#26292e', '#17191d', 2, 2, 1.4, 1.3, 8));
  const duelaTex = trackTex(createTileTexture('#9c7754', '#8c6948', '#5e4530', 2, 10, 2.5, 2.5, 14));
  const terrazaTex = trackTex(createTileTexture('#bbb4a7', '#b2aba0', '#8d867c', 4, 4, 4, 4, 12));
  const adoquinTex = trackTex(createTileTexture('#777570', '#6a6864', '#474542', 8, 8, 10, 3, 14));
  const grassTex = trackTex(createNoiseTexture('#4f7932', '#3d6325', 8));
  const gravelTex = trackTex(createNoiseTexture('#8d8b86', '#676561', 10));
  const blockTex = trackTex(createTileTexture('#8b8e8f', '#808385', '#5a5c5d', 4, 8, 4, 2, 16));

  const whiteStucco = new THREE.MeshStandardMaterial({
    color: 0xf0ede6,
    roughness: 0.82,
    metalness: 0.0,
  });
  const warmGreyStucco = new THREE.MeshStandardMaterial({
    color: 0xc0b8ae,
    roughness: 0.82,
    metalness: 0.0,
  });
  const porcelanatoFachada = new THREE.MeshStandardMaterial({
    map: porcelanatoFachadaTex,
    roughness: 0.42,
    metalness: 0.04,
  });
  const panelNegroLateral = new THREE.MeshStandardMaterial({
    map: panelNegroTex,
    roughness: 0.64,
    metalness: 0.05,
  });
  const rawConcrete = new THREE.MeshStandardMaterial({
    color: 0x8f8e8a,
    roughness: 0.9,
    metalness: 0.0,
  });
  const rawBlock = new THREE.MeshStandardMaterial({
    map: blockTex,
    roughness: 0.92,
    metalness: 0.0,
  });
  const excavationSoil = new THREE.MeshStandardMaterial({
    color: 0x5c4632,
    roughness: 0.98,
    metalness: 0.0,
  });
  const aluminumBlack = new THREE.MeshStandardMaterial({
    color: 0x1c1e21,
    roughness: 0.38,
    metalness: 0.65,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xcbe2e8,
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.62,
    transparent: true,
    opacity: 0.42,
    ior: 1.48,
    reflectivity: 0.75,
    depthWrite: false,
  });
  const doorBlack = new THREE.MeshStandardMaterial({
    color: 0x1f2124,
    roughness: 0.42,
    metalness: 0.2,
  });
  const woodDoor = new THREE.MeshStandardMaterial({
    color: 0x7c5032,
    roughness: 0.52,
    metalness: 0.0,
  });
  const woodWalnut = new THREE.MeshStandardMaterial({
    color: 0x5b3822,
    roughness: 0.48,
    metalness: 0.0,
  });
  const woodOak = new THREE.MeshStandardMaterial({
    color: 0xa4794f,
    roughness: 0.5,
    metalness: 0.0,
  });
  const porcelanato = new THREE.MeshStandardMaterial({
    map: porcelanatoTex,
    roughness: 0.34,
    metalness: 0.02,
  });
  const duela = new THREE.MeshStandardMaterial({
    map: duelaTex,
    roughness: 0.44,
    metalness: 0.0,
  });
  const terrazaTile = new THREE.MeshStandardMaterial({
    map: terrazaTex,
    roughness: 0.65,
    metalness: 0.0,
  });
  const quartz = new THREE.MeshStandardMaterial({
    color: 0xf4f2ee,
    roughness: 0.18,
    metalness: 0.05,
  });
  const cabinetWhite = new THREE.MeshStandardMaterial({
    color: 0xe9e6e0,
    roughness: 0.48,
  });
  const cabinetTaupe = new THREE.MeshStandardMaterial({
    color: 0x8d8274,
    roughness: 0.52,
  });
  const cabinetDark = new THREE.MeshStandardMaterial({
    color: 0x3b3632,
    roughness: 0.46,
  });
  const microcement = new THREE.MeshStandardMaterial({
    color: 0x999086,
    roughness: 0.7,
  });
  const fabricLinen = new THREE.MeshStandardMaterial({
    color: 0xd1c5b3,
    roughness: 0.92,
  });
  const fabricLight = new THREE.MeshStandardMaterial({
    color: 0xeae5dc,
    roughness: 0.9,
  });
  const fabricTerracotta = new THREE.MeshStandardMaterial({
    color: 0xa95638,
    roughness: 0.9,
  });
  const fabricSage = new THREE.MeshStandardMaterial({
    color: 0x546853,
    roughness: 0.9,
  });
  const carpet = new THREE.MeshStandardMaterial({
    color: 0xc9c0b0,
    roughness: 0.96,
  });
  const steel = new THREE.MeshStandardMaterial({
    color: 0xb8bec4,
    roughness: 0.28,
    metalness: 0.85,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xc89a56,
    roughness: 0.3,
    metalness: 0.88,
  });
  const screenDark = new THREE.MeshStandardMaterial({
    color: 0x121418,
    roughness: 0.16,
    metalness: 0.25,
  });
  const ceramic = new THREE.MeshStandardMaterial({
    color: 0xd9d2c7,
    roughness: 0.5,
  });
  const grass = new THREE.MeshStandardMaterial({
    map: grassTex,
    roughness: 0.94,
  });
  const foliageDark = new THREE.MeshStandardMaterial({
    color: 0x335c24,
    roughness: 0.78,
  });
  const foliageLight = new THREE.MeshStandardMaterial({
    color: 0x568236,
    roughness: 0.74,
  });
  const ornamentalGrass = new THREE.MeshStandardMaterial({
    color: 0x728a41,
    roughness: 0.85,
  });
  const bark = new THREE.MeshStandardMaterial({
    color: 0x57402e,
    roughness: 0.95,
  });
  const gravel = new THREE.MeshStandardMaterial({
    map: gravelTex,
    roughness: 0.94,
  });
  const paver = new THREE.MeshStandardMaterial({
    color: 0xb8b3aa,
    roughness: 0.76,
  });
  const sidewalk = new THREE.MeshStandardMaterial({
    color: 0xa8a49c,
    roughness: 0.88,
  });
  const cobblestone = new THREE.MeshStandardMaterial({
    map: adoquinTex,
    roughness: 0.88,
  });
  const neighborHouse = new THREE.MeshStandardMaterial({
    color: 0xd2cec5,
    roughness: 0.88,
  });
  const mountainNear = new THREE.MeshStandardMaterial({
    color: 0x3f5b47,
    roughness: 0.96,
  });
  const mountainFar = new THREE.MeshStandardMaterial({
    color: 0x627c8f,
    roughness: 0.98,
  });
  const warmLightFixture = new THREE.MeshStandardMaterial({
    color: 0xfff3d6,
    emissive: 0xffb35c,
    emissiveIntensity: 0.25,
    roughness: 0.3,
  });
  const ledStrip = new THREE.MeshStandardMaterial({
    color: 0xffe8be,
    emissive: 0xffa84c,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });

  // Materiales de Rayos X (modo Instalaciones)
  const xrayStructure = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.22,
    roughness: 0.35,
    depthWrite: false,
  });
  const xrayWall = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.16,
    transparent: true,
    opacity: 0.13,
    roughness: 0.4,
    depthWrite: false,
  });

  const makeMepMat = (hex: number) =>
    new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.15,
    });

  const mep: Record<MepNetworkId, THREE.MeshStandardMaterial> = {
    agua_fria: makeMepMat(0x38bdf8),
    agua_caliente: makeMepMat(0xf87171),
    desague: makeMepMat(0x4ade80),
    electricidad: makeMepMat(0xfacc15),
    datos: makeMepMat(0x22d3ee),
  };

  const mepDimmed = new THREE.MeshStandardMaterial({
    color: 0x475569,
    transparent: true,
    opacity: 0.18,
    roughness: 0.6,
    depthWrite: false,
  });

  const all: THREE.Material[] = [
    whiteStucco,
    warmGreyStucco,
    porcelanatoFachada,
    panelNegroLateral,
    rawConcrete,
    rawBlock,
    excavationSoil,
    aluminumBlack,
    glass,
    doorBlack,
    woodDoor,
    woodWalnut,
    woodOak,
    porcelanato,
    duela,
    terrazaTile,
    quartz,
    cabinetWhite,
    cabinetTaupe,
    cabinetDark,
    microcement,
    fabricLinen,
    fabricLight,
    fabricTerracotta,
    fabricSage,
    carpet,
    steel,
    brass,
    screenDark,
    ceramic,
    grass,
    foliageDark,
    foliageLight,
    ornamentalGrass,
    bark,
    gravel,
    paver,
    sidewalk,
    cobblestone,
    neighborHouse,
    mountainNear,
    mountainFar,
    warmLightFixture,
    ledStrip,
    xrayStructure,
    xrayWall,
    ...Object.values(mep),
    mepDimmed,
  ];

  return {
    whiteStucco,
    warmGreyStucco,
    porcelanatoFachada,
    panelNegroLateral,
    rawConcrete,
    rawBlock,
    excavationSoil,
    aluminumBlack,
    glass,
    doorBlack,
    woodDoor,
    woodWalnut,
    woodOak,
    porcelanato,
    duela,
    terrazaTile,
    quartz,
    cabinetWhite,
    cabinetTaupe,
    cabinetDark,
    microcement,
    fabricLinen,
    fabricLight,
    fabricTerracotta,
    fabricSage,
    carpet,
    steel,
    brass,
    screenDark,
    ceramic,
    grass,
    foliageDark,
    foliageLight,
    ornamentalGrass,
    bark,
    gravel,
    paver,
    sidewalk,
    cobblestone,
    neighborHouse,
    mountainNear,
    mountainFar,
    warmLightFixture,
    ledStrip,
    xrayStructure,
    xrayWall,
    mep,
    mepDimmed,
    all,
    dispose: () => {
      all.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
