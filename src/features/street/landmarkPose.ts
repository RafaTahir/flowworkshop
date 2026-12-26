import { clamp } from '../../lib/earthView.ts';
import type { Pose } from './passageRenderer';
import { hasOrbit, passage, shibuya, tower, type Site } from './splatSites.ts';

export type LandmarkAction = 'left' | 'right' | 'up' | 'down' | 'reset';
export const landmarkStart = .24;

export function centreLandmark(site: Site, pose: Pose) {
  pose.yaw = site.id === 'lower-manhattan' ? -.36 : 0;
  pose.pitch = site === passage ? -.06 : 0;
}

// The crossing's safe elevation narrows as the camera moves closer.
// Bound the stored pitch too, so one reverse tap always moves away from a limit.
export function crossingPitch(progress: number, pitch: number) {
  return clamp(pitch, Math.max(-.18, -.19 + .17 * progress), Math.min(.29, .27 + .05 * progress));
}

export function setLandmarkDepth(site: Site, pose: Pose, depth: number) {
  pose.progress = Math.min(1, depth / (site === passage ? 1.95 : 2.4));
  pose.zoom = site === passage ? 1 + Math.max(0, depth - 1.95) : 1.025 + .43 * pose.progress;
  if (site === shibuya) pose.pitch = crossingPitch(pose.progress, pose.pitch);
}

// Dragging, arrow keys and the on-screen controls share the same limits.
export function aimLandmark(site: Site, pose: Pose, dx: number, dy: number) {
  const { yaw, pitch } = pose;
  pose.yaw = hasOrbit(site) ? yaw + dx :
    clamp(yaw + dx, site === passage ? -.44 : -1, site === passage ? .44 : 1);
  pose.pitch = site === shibuya ? crossingPitch(pose.progress, pitch + dy) :
    clamp(pitch + dy, site === passage ? -.41 : -1, site === passage ? .33 : 1);
  return pose.yaw !== yaw || pose.pitch !== pitch;
}

export function stepLandmark(site: Site, pose: Pose, direction: Exclude<LandmarkAction, 'reset'>) {
  const x = direction === 'left' ? -1 : direction === 'right' ? 1 : 0;
  const y = direction === 'up' ? -1 : direction === 'down' ? 1 : 0;
  // Fixed angular or image-relative steps give a phone and a laptop the
  // same travel per press. Only the aerial orbit raises elevation for Up.
  if (site === shibuya) return aimLandmark(site, pose, x * Math.PI / 8, -y * .06);
  if (site === tower) return aimLandmark(site, pose, x * Math.PI / 8, y * .25);
  const step = site === passage ? .1 : .32;
  return aimLandmark(site, pose, x * step, y * step);
}
