import type { EarthPerformanceProfile } from '../lib/earthPerformance';
import { placeGlobeLabels } from '../lib/globeLabels';

export type ProjectedPin = { id: string; link: HTMLElement; x: number; y: number };
export function globeMarkerLabels(host: HTMLElement, getZoom: () => number, projected?: ProjectedPin[], profile?: EarthPerformanceProfile) {
  const landing = host.closest('.globe-landing');
  let frame = 0;
  let stopped = false;
  let hovered: string | undefined;
  let preferHover = false;
  let previous = new Map<string, number>();
  const geometry = new WeakMap<HTMLElement, string>();
  const links = projected?.map(pin => pin.link);
  const sizes = new Map<string, { width: number; height: number }>();
  let measurements: ReturnType<typeof measure> | undefined;

  function measure() {
    const bounds = host.getBoundingClientRect();
    const obstructions = Array.from(landing?.querySelectorAll('.gl-header a, .gl-intro h1, .gl-intro p, .earth-shortcuts, .earth-card, .earth-suggestion, .gl-tools, .gl-quick-voice button, .gl-directory summary, .gl-city-list') ?? [])
      .flatMap(element => {
        const { left, right, top, bottom, width } = element.getBoundingClientRect();
        if (!width || bottom <= bounds.top || top >= bounds.bottom || getComputedStyle(element).visibility === 'hidden') return [];
        return [{ left: left - bounds.left, right: right - bounds.left, top: top - bounds.top, bottom: bottom - bounds.top }];
      });
    for (const { id, link } of projected ?? []) {
      const label = link.querySelector<HTMLElement>('.globe-pin-label')!;
      sizes.set(id, { width: label.offsetWidth, height: label.offsetHeight });
    }
    return { bounds, obstructions };
  }

  function update() {
    frame = 0;
    const { bounds, obstructions } = projected ? measurements ??= measure() : measure();
    const pins = links ?? Array.from(host.querySelectorAll<HTMLElement>('.globe-pin[data-city]'));
    const points = projected ? projected.filter(p => Number.isFinite(p.x)).map(({ id, x, y }) =>
      ({ id, x, y, ...sizes.get(id)! })) : pins.flatMap(pin => {
      const rect = pin.getBoundingClientRect();
      const label = pin.querySelector<HTMLElement>('.globe-pin-label');
      if (!rect.width || !label || !pin.dataset.city) return [];
      return [{
        id: pin.dataset.city, x: rect.left + rect.width / 2 - bounds.left,
        y: rect.top + rect.height / 2 - bounds.top, width: label.offsetWidth, height: label.offsetHeight,
      }];
    });
    const focus = host.querySelector<HTMLElement>('.globe-pin:focus')?.dataset.city;
    const active = preferHover && hovered ? hovered : focus ?? hovered;
    const placed = placeGlobeLabels(points, { width: bounds.width, height: bounds.height, zoom: getZoom() }, previous, active, obstructions, profile?.settings.labels);
    previous = new Map();
    for (const [i, pin] of pins.entries()) {
      const id = pin.dataset.city!;
      const placement = placed.get(id);
      pin.toggleAttribute('data-outside', !placement);
      const label = placement?.label;
      pin.toggleAttribute('data-show-label', !!label);
      if (!placement) continue;
      if (projected) {
        const { x, y } = projected[i];
        const transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) translate(-50%,-50%)';
        if (pin.style.transform !== transform) pin.style.transform = transform;
      }
      setPixels(pin, '--pin-hit', placement.hitSize);
      if (label) {
        previous.set(id, label.slot);
        setPixels(pin, '--pin-label-x', label.left);
        setPixels(pin, '--pin-label-y', label.top);
      }
    }
  }

  function setPixels(pin: HTMLElement, property: string, value: number) {
    const pixels = `${value.toFixed(2)}px`;
    if (pin.style.getPropertyValue(property) !== pixels) pin.style.setProperty(property, pixels);
  }
  function schedule() {
    if (!stopped && !frame) frame = requestAnimationFrame(update);
  }
  function focusChanged() {
    preferHover = false;
    schedule();
  }
  function pointer(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    const target = event.type === 'pointerout' ? event.relatedTarget : event.target;
    const pin = target instanceof Element ? target.closest<HTMLElement>('.globe-pin') : null;
    const city = host.contains(pin) ? pin?.dataset.city : undefined;
    if (city !== hovered) { hovered = city; preferHover = true; schedule(); }
  }
  function invalidate() {
    measurements = undefined;
    schedule();
  }
  const resize = new ResizeObserver(invalidate);
  resize.observe(host);
  const mutations = new MutationObserver(records => {
    if (projected) {
      if (records.some(({ target }) => !host.contains(target))) invalidate();
      return;
    }
    let changed = false;
    for (const { type, target } of records) {
      if (type === 'childList') { changed = true; continue; }
      if (!(target instanceof HTMLElement) || !target.classList.contains('globe-pin')) continue;
      const { display, transform, left, top } = target.style;
      const pose = `${display}:${transform}:${left}:${top}`;
      if (geometry.get(target) === pose) continue;
      geometry.set(target, pose);
      changed = true;
    }
    // WebGL's CSS2D renderer and Canvas write their final pin positions here.
    // Read them together before the browser paints to avoid a stale camera frame.
    if (changed) { cancelAnimationFrame(frame); update(); }
  });
  if (projected && landing) {
    mutations.observe(landing, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-earth', 'data-closeup', 'open'] });
    for (const selector of ['.gl-header', '.gl-intro', '.gl-dock']) {
      const part = landing.querySelector(selector);
      if (part) resize.observe(part);
    }
  } else {
    mutations.observe(host, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  }
  host.addEventListener('pointerover', pointer);
  host.addEventListener('pointerout', pointer);
  host.addEventListener('focusin', focusChanged);
  host.addEventListener('focusout', focusChanged);
  landing?.addEventListener('toggle', invalidate, true);
  void document.fonts.ready.then(invalidate);
  schedule();

  return {
    schedule,
    project() { cancelAnimationFrame(frame); update(); },
    dispose() {
      stopped = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutations.disconnect();
      host.removeEventListener('pointerover', pointer);
      host.removeEventListener('pointerout', pointer);
      host.removeEventListener('focusin', focusChanged);
      host.removeEventListener('focusout', focusChanged);
      landing?.removeEventListener('toggle', invalidate, true);
    },
  };
}
