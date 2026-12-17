export type Quality = 'efficient' | 'balanced' | 'high';
export type Hardware = {
  threads: number; memory?: number; small: boolean; userAgent: string; touchPoints: number;
};
const MiB = 1024 * 1024;

// The memory target covers Flow-controlled caches, not the driver's frame
// buffers or the engine's minimum working set of currently visible tiles.
const plans = [
  { tier: 'efficient', scale: .78, error: 3, movingError: 4, meshError: 26,
    budget: 144, rasters: 26, models: 32, photos: 8, districts: 12,
    cells: 6, points: 120000, blockReach: 1180, jobs: 3, labels: 10, flight: 1940, frame: 33.34 },
  { tier: 'balanced', scale: .88, error: 2.3, movingError: 3, meshError: 18,
    budget: 246, rasters: 36, models: 70, photos: 16, districts: 20,
    cells: 11, points: 225000, blockReach: 2350, jobs: 4, labels: 14, flight: 2010, frame: 22.23 },
  { tier: 'high', scale: 1, error: 1.65, movingError: 2.3, meshError: 12,
    budget: 400, rasters: 48, models: 120, photos: 20, districts: 34,
    cells: 19, points: 375000, blockReach: Infinity, jobs: 6, labels: 24, flight: 2070, frame: 18 },
] as const;

export class EarthPerformanceProfile {
  readonly fixedBuffer: boolean;
  readonly ceiling: number;
  private level: number;
  private slow = 0;
  private fast = 0;
  private pressure = false;

  constructor({ threads, memory, small, userAgent, touchPoints }: Hardware) {
    const appleTouch = /iPhone|iPad|iPod/.test(userAgent) || (touchPoints > 1 && /Macintosh/.test(userAgent));
    this.fixedBuffer = appleTouch || (/AppleWebKit/.test(userAgent) && !/Chrome\//.test(userAgent));
    this.level = this.ceiling = appleTouch || small || threads <= 4 || (memory ?? 8) <= 4 ? 0 :
      threads <= 8 ? 1 : 2;
  }

  get settings() { return plans[this.level]; }
  get efficient() { return this.level === 0; }
  get fastPan() { return this.fixedBuffer && this.pressure; }
  get scale() { return this.fixedBuffer ? plans[this.ceiling].scale : this.pressure ? .70 : this.settings.scale; }
  get meshError() { return this.settings.meshError * (this.pressure ? 1.25 : 1); }
  get jobs() { return this.pressure ? 2 : this.settings.jobs; }
  get cells() { return this.pressure ? 3 : this.settings.cells; }
  get rasterBytes() { return this.settings.rasters * MiB; }
  get tileCount() {
    const { budget, models, photos, districts, rasters } = this.settings;
    // Includes headroom for mipmaps, terrain buffers and cache overflow.
    return Math.floor((budget - models - photos - districts - rasters) / 1.5);
  }
  meshBudget(share: number) {
    const bytes = Math.floor(share * this.settings.models * MiB);
    const cacheBytes = Math.floor(bytes * .8);
    return { cacheBytes, maximumCacheOverflowBytes: bytes - cacheBytes };
  }
  groundError(moving: boolean) {
    return (moving ? this.settings.movingError : this.settings.error) + (this.pressure ? .8 : 0);
  }

  // Measure consecutive rendered movement frames. A long idle gap, a single
  // slow download or a background tab should never permanently lower quality.
  sample(ms: number): boolean {
    if (ms <= 0 || ms > 500) return false;
    const target = this.settings.frame;
    this.slow = ms > target + 1.5 ? this.slow + 1 : Math.max(0, this.slow - 1);
    this.fast = ms < 19 ? this.fast + 1 : Math.max(0, this.fast - 8);
    if (this.slow >= 6 && !this.pressure) {
      if (this.level > 0) this.level--;
      else this.pressure = true;
    } else if (this.fast >= 240 && (this.pressure || this.level < this.ceiling)) {
      if (this.pressure) this.pressure = false;
      else this.level++;
    } else return false;
    this.slow = this.fast = 0;
    return true;
  }
}
