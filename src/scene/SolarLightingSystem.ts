import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { PROJECT_CONFIG } from '../config/projectConfig';
import type { SolarDateId, SolarPositionInfo } from '../types/simulator';
import type { MaterialLibrary } from './materials';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Calcula elevación y azimut solar (desde el Norte en sentido horario)
 * para las coordenadas configuradas de El Tejar, Ibarra (America/Guayaquil, UTC-5).
 */
export function computeSolarPosition(
  localHour: number,
  dateId: SolarDateId,
  latitude = PROJECT_CONFIG.solar.latitude,
  longitude = PROJECT_CONFIG.solar.longitude,
  utcOffset = PROJECT_CONFIG.solar.utcOffsetHours
): SolarPositionInfo {
  const dateCfg =
    PROJECT_CONFIG.solar.dates.find((d) => d.id === dateId) ?? PROJECT_CONFIG.solar.dates[0];
  const n = dateCfg.dayOfYear;
  const B = ((2 * Math.PI) / 365) * (n - 81);
  const eotMin = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const lstm = 15 * utcOffset;
  const tcMin = 4 * (longitude - lstm) + eotMin;
  const lst = localHour + tcMin / 60;
  const hraDeg = 15 * (lst - 12);

  const declRad = 23.45 * Math.sin(B) * DEG2RAD;
  const latRad = latitude * DEG2RAD;
  const hraRad = hraDeg * DEG2RAD;

  const sinElev =
    Math.sin(latRad) * Math.sin(declRad) +
    Math.cos(latRad) * Math.cos(declRad) * Math.cos(hraRad);
  const elevRad = Math.asin(Math.max(-1, Math.min(1, sinElev)));
  const elevDeg = elevRad * RAD2DEG;

  const cosAz =
    (Math.sin(declRad) - Math.sin(latRad) * Math.sin(elevRad)) /
    Math.max(1e-5, Math.cos(latRad) * Math.cos(elevRad));
  let azDeg = Math.acos(Math.max(-1, Math.min(1, cosAz))) * RAD2DEG;
  if (hraDeg > 0) {
    azDeg = 360 - azDeg;
  }

  // Transición suave de luces interiores cálidas al atardecer / amanecer / noche
  let interiorWarmth = 0;
  if (elevDeg < 22) {
    interiorWarmth = Math.min(1, Math.max(0, (22 - elevDeg) / 26));
  }

  return {
    elevationDeg: elevDeg,
    azimuthDeg: azDeg,
    isDaylight: elevDeg > -2,
    interiorWarmth,
  };
}

export class SolarLightingSystem {
  readonly sky: Sky;
  readonly sunLight: THREE.DirectionalLight;
  readonly hemiLight: THREE.HemisphereLight;
  readonly fillLight: THREE.DirectionalLight;
  private interiorLights: THREE.PointLight[] = [];
  private mats: MaterialLibrary;
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene, mats: MaterialLibrary) {
    this.scene = scene;
    this.mats = mats;

    // Cielo procedimental Sky de Three.js
    this.sky = new Sky();
    this.sky.scale.setScalar(450);
    const u = this.sky.material.uniforms;
    u['turbidity'].value = 3.2;
    u['rayleigh'].value = 1.8;
    u['mieCoefficient'].value = 0.0045;
    u['mieDirectionalG'].value = 0.82;
    scene.add(this.sky);

    // Sol principal (única luz con proyección de sombras para mantener rendimiento óptimo)
    this.sunLight = new THREE.DirectionalLight(0xfff5e4, 2.6);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 95;
    const d = 22;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    // Iluminación ambiental hemisférica y relleno suave sin sombras
    this.hemiLight = new THREE.HemisphereLight(0xbcd8f8, 0x4b5344, 0.72);
    scene.add(this.hemiLight);

    this.fillLight = new THREE.DirectionalLight(0xcbe0ff, 0.35);
    this.fillLight.position.set(-16, 14, -12);
    this.fillLight.castShadow = false;
    scene.add(this.fillLight);
  }

  setInteriorLights(lights: THREE.PointLight[]) {
    this.interiorLights = lights;
  }

  update(localHour: number, dateId: SolarDateId, northAzimuthDeg: number): SolarPositionInfo {
    const info = computeSolarPosition(localHour, dateId);

    // En la lámina, la fachada principal corresponde a la Elevación Norte.
    // En Three.js el frente mira hacia +Z, por lo que Norte = +Z cuando northAzimuthDeg = 0.
    const azRad = (info.azimuthDeg + northAzimuthDeg) * DEG2RAD;
    const elevClampedDeg = Math.max(-6, info.elevationDeg);
    const elevRad = elevClampedDeg * DEG2RAD;

    const dist = 42;
    const horiz = Math.cos(elevRad);
    // Azimut horario desde Norte (+Z): Este (-X), Sur (-Z), Oeste (+X)
    const sx = -Math.sin(azRad) * horiz * dist;
    const sy = Math.sin(elevRad) * dist;
    const sz = Math.cos(azRad) * horiz * dist;

    this.sunLight.position.set(sx, Math.max(1.2, sy), sz);
    this.sunLight.target.position.set(0, 2.2, 0);

    const sunDir = new THREE.Vector3(sx, sy, sz).normalize();
    const u = this.sky.material.uniforms;
    u['sunPosition'].value.copy(sunDir);

    const dayFactor = Math.max(0, Math.min(1, (info.elevationDeg + 4) / 28));
    const goldenFactor = Math.max(0, 1 - Math.abs(info.elevationDeg - 7) / 15);

    // Ajuste del cielo y tono de luz solar según elevación
    u['turbidity'].value = 2.6 + goldenFactor * 6.5;
    u['rayleigh'].value = 1.4 + goldenFactor * 2.2;

    const sunColor = new THREE.Color().setHSL(
      0.095 - goldenFactor * 0.035,
      0.22 + goldenFactor * 0.62,
      0.95 - (1 - dayFactor) * 0.25
    );
    this.sunLight.color.copy(sunColor);
    this.sunLight.intensity = info.elevationDeg > -1 ? 0.35 + dayFactor * 2.55 : 0.0;

    // Luz ambiental y fondo nocturno suave
    this.hemiLight.intensity = 0.24 + dayFactor * 0.58;
    this.hemiLight.color.setHex(dayFactor > 0.3 ? 0xc4ddf8 : 0x2c3e68);
    this.hemiLight.groundColor.setHex(dayFactor > 0.3 ? 0x4c5443 : 0x1a1e26);
    this.fillLight.intensity = 0.16 + dayFactor * 0.28;

    this.sky.visible = info.elevationDeg > -8;
    this.scene.background = new THREE.Color(info.elevationDeg > -4 ? 0x162236 : 0x0b1220);

    // Encendido gradual cálido de luces interiores y apliques al atardecer
    const w = info.interiorWarmth;
    this.interiorLights.forEach((pt) => {
      pt.intensity = w * 14.5;
    });
    this.mats.warmLightFixture.emissiveIntensity = 0.2 + w * 2.6;
    this.mats.ledStrip.emissiveIntensity = 0.4 + w * 2.0;

    return info;
  }
}
