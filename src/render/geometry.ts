/** Small 2D helpers for polylines (pure, no DOM). */

export interface Pt {
  readonly x: number;
  readonly y: number;
}

export const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * Progress of item k out of n when a single parameter t in [0, 1] sweeps over all of them,
 * each item taking a window of w "slots" (w > 1 makes neighbouring items overlap).
 */
export function stagger(t: number, k: number, n: number, w = 1): number {
  return clamp01((t * (n - 1 + w) - k) / w);
}

/** Parallel copy of a polyline at signed distance d, with mitred joints. */
export function offsetPolyline(pts: readonly Pt[], d: number): Pt[] {
  if (d === 0 || pts.length < 2) return pts.map(p => ({ x: p.x, y: p.y }));
  const normals: Pt[] = [];
  for (let k = 1; k < pts.length; k++) {
    const dx = pts[k].x - pts[k - 1].x, dy = pts[k].y - pts[k - 1].y;
    const len = Math.hypot(dx, dy) || 1;
    normals.push({ x: -dy / len, y: dx / len });
  }
  return pts.map((p, k) => {
    const a = normals[Math.max(0, k - 1)], b = normals[Math.min(normals.length - 1, k)];
    let mx = a.x + b.x, my = a.y + b.y;
    const ml = Math.hypot(mx, my) || 1;
    mx /= ml; my /= ml;
    const s = d / Math.max(0.4, mx * b.x + my * b.y);
    return { x: p.x + mx * s, y: p.y + my * s };
  });
}

/** Cumulative arc length at each vertex of the polyline (first entry 0). */
export function cumulativeLengths(pts: readonly Pt[]): number[] {
  const out = [0];
  for (let k = 1; k < pts.length; k++) out.push(out[k - 1] + Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y));
  return out;
}

/** Point at arc length s along the polyline. */
export function pointAt(pts: readonly Pt[], cum: readonly number[], s: number): Pt {
  if (s <= 0) return pts[0];
  for (let k = 1; k < pts.length; k++) {
    if (s <= cum[k]) {
      const t = (s - cum[k - 1]) / (cum[k] - cum[k - 1] || 1);
      return { x: lerp(pts[k - 1].x, pts[k].x, t), y: lerp(pts[k - 1].y, pts[k].y, t) };
    }
  }
  return pts[pts.length - 1];
}

export const pathD = (pts: readonly Pt[]): string =>
  pts.map((p, k) => `${k ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

export interface Gap {
  /** direction of the middle of the gap (radians, SVG y-down) */
  readonly mid: number;
  /** angular width of the gap */
  readonly size: number;
}

/** The free angular gaps between the edges at a vertex, widest first. */
export function freeGaps(center: Pt, neighbours: readonly Pt[]): Gap[] {
  if (neighbours.length === 0) return [{ mid: -Math.PI / 2, size: 2 * Math.PI }];
  const angles = neighbours.map(p => Math.atan2(p.y - center.y, p.x - center.x)).sort((a, b) => a - b);
  const gaps = angles.map((a, k) => {
    const next = k + 1 < angles.length ? angles[k + 1] : angles[0] + 2 * Math.PI;
    return { size: next - a, mid: (a + next) / 2 };
  });
  return gaps.sort((a, b) => b.size - a.size);
}
