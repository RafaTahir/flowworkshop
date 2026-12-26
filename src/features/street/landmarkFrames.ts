import type { Scene } from 'cesium';
import type { Pose } from './passageRenderer';

type Renderer = {
  available: () => boolean;
  resize: () => void;
  draw: (pose: Pose) => void;
};

// earthCamera collects gestures in preUpdate. Cesium still runs postUpdate
// when the globe itself has no new pixels to draw. Use the latest pose in
// that same tick, including both the pan and the zoom of a moving pinch.
export function landmarkFrames(host: HTMLElement, updates: Scene['postUpdate'], renderer: Renderer,
  pose: Pose, signal: AbortSignal, lost: () => void) {
  let dirty = true;
  let resize = true;
  let width = 0, height = 0;
  const page = host.ownerDocument;
  const request = () => { dirty = true; };

  function flush() {
    if (!dirty || signal.aborted || page.hidden) return;
    try {
      // A busy GPU keeps just one pending pose. Retry on the next update
      // even if the pointer was released and no further input arrives.
      if (!renderer.available()) return;
      dirty = false;
      if (resize) {
        width = host.clientWidth;
        height = host.clientHeight;
        renderer.resize();
        resize = false;
      }
      renderer.draw(pose);
    } catch {
      // A failed overlay must not interrupt the underlying globe's loop.
      lost();
    }
  }

  const remove = updates.addEventListener(flush);
  const observer = new ResizeObserver(() => {
    // Its first notification normally repeats the initial synchronous size.
    // Avoid clearing the WebGL buffer and uploading an identical frame.
    if (width === host.clientWidth && height === host.clientHeight) return;
    resize = true;
    request();
  });
  observer.observe(host);
  page.addEventListener('visibilitychange', request, { signal });
  signal.addEventListener('abort', () => { remove(); observer.disconnect(); }, { once: true });
  flush();
  return request;
}
