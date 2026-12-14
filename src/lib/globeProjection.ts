/** Inverse orthographic camera projection. Equirectangular textures use east-positive longitude. */
export function sphereCoordinate(nx: number, ny: number, latitude: number, longitude: number): [number, number] | null {
  const depth = 1 - nx * nx - ny * ny;
  if (depth < 0) return null;
  const z = Math.sqrt(depth), rad = Math.PI / 180;
  const lat = latitude * rad, lng = longitude * rad;
  const up = ny * Math.cos(lat) + z * Math.sin(lat);
  const forward = z * Math.cos(lat) - ny * Math.sin(lat);
  const x = forward * Math.cos(lng) - nx * Math.sin(lng);
  const east = forward * Math.sin(lng) + nx * Math.cos(lng);
  return [Math.atan2(east, x) / rad, Math.asin(Math.max(-1, Math.min(1, up))) / rad];
}
export const EARTH_TEXTURES = {
  day: '/globe/nasa-blue-marble-july-2004-5400.jpg',
  night: '/globe/nasa-black-marble-2016-3600.jpg',
} as const;
export type EarthLayer = keyof typeof EARTH_TEXTURES;
export const canvasTextureSize = { width: 2048, height: 1024 } as const;
