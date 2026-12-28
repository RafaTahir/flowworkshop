// Simplify each display ring within half a viewBox unit. Never infer locations from this path.
export function simplify(points) {
  const [x, y] = points[0];
  const dx = points.at(-1)[0] - x, dy = points.at(-1)[1] - y;
  const len2 = dx * dx + dy * dy;
  let max = .5, index = -1;
  for (let i = 1; i < points.length - 1; i++) {
    const u = points[i][0] - x, v = points[i][1] - y;
    const f = len2 ? Math.max(0, Math.min(1, (u * dx + v * dy) / len2)) : 0;
    const distance = Math.hypot(u - dx * f, v - dy * f);
    if (distance > max) { index = i; max = distance; }
  }
  return index === -1 ? [points[0], points.at(-1)] :
    simplify(points.slice(0, index + 1)).slice(0, -1).concat(simplify(points.slice(index)));
}

export const rounded = (n, places) => Number(n.toFixed(places));
