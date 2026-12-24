import * as THREE from 'three';
import type { ClipBounds, ClipMode } from '../types/simulator';

/**
 * Controla planos de recorte nativos de WebGL (renderer.localClippingEnabled)
 * sincronizados con todos los materiales de la escena, incluyendo modo Rayos X.
 */
export class ClippingController {
  private renderer: THREE.WebGLRenderer;
  private trackedMaterials = new Set<THREE.Material>();
  private plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 10);
  private helper: THREE.Mesh;
  private mode: ClipMode = 'none';
  private offset = 0;
  private bounds: THREE.Box3;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, bounds: THREE.Box3) {
    this.renderer = renderer;
    this.bounds = bounds.clone();

    // Plano visual sutil translúcido que marca dónde corta la sección
    const geo = new THREE.PlaneGeometry(24, 24);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.helper = new THREE.Mesh(geo, mat);
    this.helper.name = 'Clipping_Helper_Plane';
    this.helper.visible = false;
    scene.add(this.helper);
  }

  registerMaterials(materials: THREE.Material[]) {
    materials.forEach((m) => this.trackedMaterials.add(m));
    this.apply();
  }

  setBounds(bounds: THREE.Box3) {
    this.bounds.copy(bounds);
  }

  getClipBounds(): ClipBounds {
    const pad = 0.35;
    return {
      longitudinal: {
        min: Number((this.bounds.min.x - pad).toFixed(2)),
        max: Number((this.bounds.max.x + pad).toFixed(2)),
        label: 'Eje X (frente lateral)',
      },
      transversal: {
        min: Number((this.bounds.min.z - pad).toFixed(2)),
        max: Number((this.bounds.max.z + pad).toFixed(2)),
        label: 'Eje Z (frente a fondo)',
      },
      horizontal: {
        min: Number(Math.max(0, this.bounds.min.y).toFixed(2)),
        max: Number((this.bounds.max.y + pad).toFixed(2)),
        label: 'Altura Y (nivel)',
      },
    };
  }

  getDefaultOffset(mode: ClipMode): number {
    const b = this.getClipBounds();
    if (mode === 'longitudinal') return Number(((b.longitudinal.min + b.longitudinal.max) / 2).toFixed(2));
    if (mode === 'transversal') return Number(((b.transversal.min + b.transversal.max) / 2).toFixed(2));
    if (mode === 'horizontal') return 3.4;
    return 0;
  }

  update(mode: ClipMode, offset: number) {
    this.mode = mode;
    this.offset = offset;
    this.apply();
  }

  private apply() {
    if (this.mode === 'none') {
      this.renderer.localClippingEnabled = false;
      this.helper.visible = false;
      this.trackedMaterials.forEach((m) => {
        if (m.clippingPlanes && m.clippingPlanes.length > 0) {
          m.clippingPlanes = [];
          m.needsUpdate = true;
        }
      });
      return;
    }

    const center = new THREE.Vector3();
    this.bounds.getCenter(center);

    if (this.mode === 'longitudinal') {
      // Corta a lo largo del frente (eje X)
      this.plane.set(new THREE.Vector3(-1, 0, 0), this.offset);
      this.helper.rotation.set(0, Math.PI / 2, 0);
      this.helper.position.set(this.offset, center.y, center.z);
    } else if (this.mode === 'transversal') {
      // Corta entre frente y fondo (eje Z)
      this.plane.set(new THREE.Vector3(0, 0, -1), this.offset);
      this.helper.rotation.set(0, 0, 0);
      this.helper.position.set(center.x, center.y, this.offset);
    } else if (this.mode === 'horizontal') {
      // Corte horizontal en planta (eje Y)
      this.plane.set(new THREE.Vector3(0, -1, 0), this.offset);
      this.helper.rotation.set(Math.PI / 2, 0, 0);
      this.helper.position.set(center.x, this.offset, center.z);
    }

    this.renderer.localClippingEnabled = true;
    this.helper.visible = true;

    this.trackedMaterials.forEach((m) => {
      if (m.clippingPlanes !== null && m.clippingPlanes.length === 1 && m.clippingPlanes[0] === this.plane) {
        return;
      }
      m.clippingPlanes = [this.plane];
      m.clipShadows = true;
      m.needsUpdate = true;
    });
  }

  dispose() {
    this.helper.geometry.dispose();
    (this.helper.material as THREE.Material).dispose();
  }
}
