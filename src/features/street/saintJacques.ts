import { createPhotoMesh, orbit, readMesh } from './photoMesh.ts';

export function readTower(bytes: ArrayBuffer, small: boolean) {
  return small ? readMesh(bytes, 109883, 245997) : readMesh(bytes, 230541, 574194);
}

// The photographs were taken from the ground. Orbit at a shallow angle
// and move up the facade as we approach. Do not offer a simulated roof view.
export function towerView(progress: number, yaw: number, pitch: number, aspect: number, viewportHeight: number) {
  const reserved = aspect < .9 ? 405 : 226;
  const visible = Math.max(.28, 1 - reserved / Math.max(1, viewportHeight));
  const start = Math.max(124, 93 / visible);
  const range = start * Math.pow(52 / start, Math.pow(progress, 1.6));
  const height = 31 + 4 * progress - pitch * (3 + progress * 20);
  return orbit(yaw - 2.38, .035 - .2 * progress, range, height);
}

export function createTower(canvas: HTMLCanvasElement, small: boolean, signal: AbortSignal) {
  const path = (name: string) => '/earth/scans/saint-jacques/' + name + '?earthRev=tower1';
  return createPhotoMesh(canvas, small, signal, {
    geometry: path(small ? 'mobile-v1.bin' : 'detail-v1.bin'), texture: path('tower-v1.webp'),
    size: 1024, read: bytes => readTower(bytes, small), orbit: towerView, isolated: true,
  });
}
