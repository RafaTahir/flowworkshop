import { placeGlobeLabels } from '../lib/globeLabels';

export function globeMarkerLabels(host: HTMLElement, getZoom: () => number) {
  const landing = host.closest('.globe-landing');
  let frame = 0;
  let stopped = false;
  let hovered: string | undefined;
  let preferHover = false;
  let previous = new Map<string, number>();
  const geometry = new WeakMap<HTMLElement, string>();

  function update() {
    frame = 0;
    const bounds = host.getBoundingClientRect();
    const pins = Array.from(host.querySelectorAll<HTMLElement>('.globe-pin[data-city]'));
    const points = pins.flatMap(pin => {
      const rect = pin.getBoundingClientRect();
      const label = pin.querySelector<HTMLElement>('.globe-pin-label');
      if (!rect.width || !label || !pin.dataset.city) return [];
      return [{
        id: pin.dataset.city, x: rect.left + rect.width / 2 - bounds.left,
        y: rect.top + rect.height / 2 - bounds.top, width: label.offsetWidth, height: label.offsetHeight,
      }];
    });
    const obstructions = Array.from(landing?.querySelectorAll('.gl-header a, .gl-intro h1, .gl-intro p, .earth-shortcuts, .earth-card, .earth-suggestion, .gl-tools, .gl-directory summary, .gl-city-list') ?? [])
      .flatMap(element => {
        const { left, right, top, bottom, width } = element.getBoundingClientRect();
        if (!width || bottom <= bounds.top || top >= bounds.bottom || getComputedStyle(element).visibility === 'hidden') return [];
        return [{ left: left - bounds.left, right: right - bounds.left, top: top - bounds.top, bottom: bottom - bounds.top }];
      });
    const focus = host.querySelector<HTMLElement>('.globe-pin:focus')?.dataset.city;
    const active = preferHover && hovered ? hovered : focus ?? hovered;
    const placed = placeGlobeLabels(points, { width: bounds.width, height: bounds.height, zoom: getZoom() }, previous, active, obstructions);
    previous = new Map();
    for (const pin of pins) {
      const id = pin.dataset.city!;
      const placement = placed.get(id);
      pin.toggleAttribute('data-outside', !placement);
      const label = placement?.label;
      pin.toggleAttribute('data-show-label', !!label);
      if (!placement) continue;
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
  const resize = new ResizeObserver(schedule);
  resize.observe(host);
  const mutations = new MutationObserver(records => {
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
  mutations.observe(host, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  host.addEventListener('pointerover', pointer);
  host.addEventListener('pointerout', pointer);
  host.addEventListener('focusin', focusChanged);
  host.addEventListener('focusout', focusChanged);
  landing?.addEventListener('toggle', schedule, true);
  void document.fonts.ready.then(schedule);
  schedule();

  return {
    schedule,
    dispose() {
      stopped = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      mutations.disconnect();
      host.removeEventListener('pointerover', pointer);
      host.removeEventListener('pointerout', pointer);
      host.removeEventListener('focusin', focusChanged);
      host.removeEventListener('focusout', focusChanged);
      landing?.removeEventListener('toggle', schedule, true);
    },
  };
}
