export interface GlobeView { lng: number; lat: number; zoom: number }
export function dragGlobeView(view: GlobeView, dx: number, dy: number): GlobeView {
  const scale = .3 / view.zoom;
  return { ...view, lng: view.lng - dx * scale, lat: Math.max(-80, Math.min(80, view.lat + dy * scale)) };
}
export function pinchGlobeView(view: GlobeView, distance: number, previousDistance: number): GlobeView {
  return { ...view, zoom: Math.max(.75, Math.min(3.7, view.zoom * distance / Math.max(previousDistance, 1))) };
}
/** Freeze a flight at the visible pose, never its as-yet-unreached destination. */
export function interruptGlobeFlight(view: GlobeView): GlobeView { return { ...view }; }
export function wheelPixelDelta(delta: number, mode: number, height: number): number {
  return delta * (mode === 1 ? 16 : mode === 2 ? height : 1);
}
export interface GlobeFramePose { generation: number; view: GlobeView; width: number; height: number; layer: 'day' | 'night' }
/** Terrain and city pins must share a pose, including during worker latency. */
export function globeDisplayView(current: GlobeView, frame: GlobeFramePose | null, width: number, height: number, layer: 'day' | 'night'): GlobeView {
  return frame && frame.width === width && frame.height === height && frame.layer === layer ? frame.view : current;
}

export function isCurrentGlobeFrame(frame: GlobeFramePose, generation: number): boolean { return frame.generation === generation; }
