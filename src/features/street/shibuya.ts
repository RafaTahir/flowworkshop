import { crossingPitch } from './landmarkPose.ts';
import { createPhotoMesh, orbit, readMesh } from './photoMesh.ts';

export function readCrossing(bytes: ArrayBuffer) {
  return readMesh(bytes, 98291, 302211);
}

export function crossingView(progress: number, yaw: number, pitch: number) {
  const elevation = 1.21 - .05 * progress + crossingPitch(progress, pitch);
  return orbit(yaw - .45, elevation, 228 * Math.pow(.46, progress), 4);
}

export function createShibuya(canvas: HTMLCanvasElement, small: boolean, signal: AbortSignal) {
  const path = (name: string) => '/earth/scans/shibuya/' + name + '?earthRev=shibuya1';
  return createPhotoMesh(canvas, small, signal, {
    geometry: path('crossing-v1.bin'),
    texture: path(small ? 'mobile-v1.webp' : 'detail-v1.webp'),
    size: small ? 2048 : 4096, read: readCrossing, orbit: crossingView, isolated: false,
  });
}
