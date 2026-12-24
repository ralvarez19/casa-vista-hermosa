import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { CameraPresetConfig } from '../types/simulator';
import { blenderToThree } from './coordinates';

interface CameraTransition {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  startTime: number;
  durationMs: number;
}

export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  private transition: CameraTransition | null = null;
  private onUserTakeover?: () => void;

  constructor(domElement: HTMLElement, aspect: number, onUserTakeover?: () => void) {
    this.camera = new THREE.PerspectiveCamera(46, aspect, 0.12, 650);
    this.controls = new OrbitControls(this.camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.rotateSpeed = 0.72;
    this.controls.panSpeed = 0.75;
    this.controls.zoomSpeed = 0.9;
    this.controls.minDistance = 1.8;
    this.controls.maxDistance = 54;
    this.controls.maxPolarAngle = Math.PI * 0.492;
    this.onUserTakeover = onUserTakeover;

    // Interrumpir cualquier animación de cámara en cuanto el usuario toma control manual
    this.controls.addEventListener('start', () => {
      if (this.transition) {
        this.transition = null;
      }
      this.onUserTakeover?.();
    });
  }

  setImmediate(preset: CameraPresetConfig) {
    this.transition = null;
    this.camera.position.copy(blenderToThree(...preset.positionBlender));
    this.controls.target.copy(blenderToThree(...preset.targetBlender));
    this.controls.update();
  }

  transitionTo(preset: CameraPresetConfig, durationMs = 1100) {
    this.transition = {
      startPos: this.camera.position.clone(),
      endPos: blenderToThree(...preset.positionBlender),
      startTarget: this.controls.target.clone(),
      endTarget: blenderToThree(...preset.targetBlender),
      startTime: performance.now(),
      durationMs,
    };
  }

  resize(width: number, height: number) {
    this.camera.aspect = Math.max(0.1, width / Math.max(1, height));
    this.camera.updateProjectionMatrix();
  }

  update(now: number) {
    if (this.transition) {
      const elapsed = now - this.transition.startTime;
      const t = Math.min(1, elapsed / this.transition.durationMs);
      // Ease in-out cúbico suave
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      this.camera.position.lerpVectors(this.transition.startPos, this.transition.endPos, ease);
      this.controls.target.lerpVectors(this.transition.startTarget, this.transition.endTarget, ease);
      if (t >= 1) {
        this.transition = null;
      }
    }

    this.controls.update();

    // Altura mínima de cámara en exteriores para evitar atravesar el terreno
    const distFromCenter = Math.hypot(this.camera.position.x, this.camera.position.z);
    const minY = distFromCenter > 9.5 ? 0.85 : 0.48;
    if (this.camera.position.y < minY) {
      this.camera.position.y = minY;
    }
  }

  dispose() {
    this.controls.dispose();
  }
}
