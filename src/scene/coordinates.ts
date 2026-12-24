import * as THREE from 'three';

/**
 * Transformación explícita mano derecha entre el sistema de coordenadas de Blender
 * (casa1.py: X = medianera 0 -> garaje 12.66, Y = calle -4.14 -> fondo 18.66, Z = altura)
 * y el sistema de Three.js (Y arriba, frente/calle hacia +Z, fondo hacia -Z).
 *
 * Equivale exactamente a una rotación de -90° en el eje X (el estándar glTF/GLB de Blender),
 * centrada en el lote para mejorar la precisión de sombras y OrbitControls.
 */
export const LOT_CENTER_X = 6.33;
export const LOT_CENTER_Y = 6.2;

export function blenderToThree(x: number, y: number, z: number): THREE.Vector3 {
  return new THREE.Vector3(x - LOT_CENTER_X, z, -(y - LOT_CENTER_Y));
}

export function threeToBlender(v: THREE.Vector3): [number, number, number] {
  return [v.x + LOT_CENTER_X, LOT_CENTER_Y - v.z, v.y];
}

export function blenderBoxTransform(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number
): { size: [number, number, number]; position: THREE.Vector3 } {
  const minX = Math.min(x0, x1);
  const maxX = Math.max(x0, x1);
  const minY = Math.min(y0, y1);
  const maxY = Math.max(y0, y1);
  const minZ = Math.min(z0, z1);
  const maxZ = Math.max(z0, z1);

  const sx = Math.max(0.004, maxX - minX);
  const sy = Math.max(0.004, maxZ - minZ);
  const sz = Math.max(0.004, maxY - minY);

  const pos = blenderToThree((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2);
  return { size: [sx, sy, sz], position: pos };
}
