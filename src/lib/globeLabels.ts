type Rect = { left: number; top: number; right: number; bottom: number };

export type GlobeLabelPoint = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

type Direction = readonly [number, number];
const directions: readonly Direction[] = [[1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1]];
const edge = 3;

export type GlobeLabelPosition = { slot: number; left: number; top: number };
type Placement = { hitSize: number; label?: GlobeLabelPosition };

function overlaps(first: Rect, second: Rect, spacing: number) {
  return first.left < second.right + spacing && first.right + spacing > second.left
    && first.top < second.bottom + spacing && first.bottom + spacing > second.top;
}

function labelRect(point: GlobeLabelPoint, slot: number): Rect {
  const [x, y] = directions[slot % directions.length];
  const gap = slot < directions.length ? 7 : 21;
  const left = point.x + (x > 0 ? gap : x < 0 ? -gap - point.width : -point.width / 2);
  const top = point.y + (y > 0 ? gap : y < 0 ? -gap - point.height : -point.height / 2);
  return { left, top, right: left + point.width, bottom: top + point.height };
}

export function placeGlobeLabels(
  points: readonly GlobeLabelPoint[],
  view: { width: number; height: number; zoom: number },
  previous: ReadonlyMap<string, number>,
  active?: string,
  obstructions: readonly Rect[] = [],
  labelLimit = Infinity,
): Map<string, Placement> {
  const { width, height, zoom } = view;
  const visible = points.filter(point => point.x > 0 && point.x < width && point.y > 0 && point.y < height);
  const centerDistance = (point: GlobeLabelPoint) => (point.x - width / 2) ** 2 + (point.y - height / 2) ** 2;
  visible.sort((a, b) => Number(b.id === active) - Number(a.id === active)
    || Number(previous.has(b.id)) - Number(previous.has(a.id))
    || centerDistance(a) - centerDistance(b));

  const dots = visible.map(point => {
    // When dots are close, keep their physical hit areas separate.
    const hitSize = visible.reduce((size, other) => point === other ? size : Math.min(size,
      Math.max(3, Math.max(Math.abs(point.x - other.x), Math.abs(point.y - other.y)) - 1)),
    Math.min(44, point.x * 2, point.y * 2, (width - point.x) * 2, (height - point.y) * 2));
    const radius = hitSize / 2;
    return { id: point.id, hitSize, left: point.x - radius, top: point.y - radius, right: point.x + radius, bottom: point.y + radius };
  });
  const accepted: Rect[] = [];
  const placements = new Map<string, Placement>();
  const clearance = Math.max(3, 15 - 7 * zoom);

  for (const [index, point] of visible.entries()) {
    const placement: Placement = { hitSize: dots[index].hitSize };
    placements.set(point.id, placement);
    if (accepted.length >= labelLimit && point.id !== active) continue;
    const oldSlot = previous.get(point.id);
    const slots = directions.map((_, slot) => slot);
    if (point.id === active || zoom >= 1.45) slots.push(...directions.map((_, slot) => slot + directions.length));
    if (oldSlot !== undefined && (oldSlot < directions.length || point.id === active || zoom >= 1.34)) slots.unshift(oldSlot);
    for (const slot of slots) {
      const rect = labelRect(point, slot);
      if (rect.left < edge || rect.top < edge || rect.right > width - edge || rect.bottom > height - edge) continue;
      // A placed label keeps its position through small changes in camera pose.
      const spacing = slot === oldSlot || point.id === active ? 2 : clearance + 3;
      if (accepted.some(other => overlaps(rect, other, spacing))
        || obstructions.some(other => overlaps(rect, other, 4))
        || dots.some(dot => dot.id !== point.id && overlaps(rect, dot, 3))) continue;
      accepted.push(rect);
      placement.label = { slot, left: rect.left - point.x, top: rect.top - point.y };
      break;
    }
  }
  return placements;
}
