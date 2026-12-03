/**
 * Strips of a rhombus tiling, the way back from strips to the tiling, and the
 * shear that turns the triangular lattice into Z^2. Pure math, no DOM.
 *
 * A vertical edge is identified by its lower endpoint p; it joins p and p + V with
 * V = e1 - e2 = (m, n) + (1, -1). A vertical rhombus has two vertical sides one
 * column apart: an up-rhombus (sides V and e1) leads from p to p + e1, a
 * down-rhombus (sides V and e2) from p to p + e2. A horizontal rhombus has the
 * vertical edge as its inner diagonal.
 */
import { hexagonCorners, hexagonTriangles, triangleCorners, triangleKey, type LatticePoint, type Rhombus, type Tiling } from './tiling';

export type RhombusShape = 'horizontal' | 'up' | 'down';

const V: LatticePoint = { m: 1, n: -1 };
const add = (p: LatticePoint, q: LatticePoint): LatticePoint => ({ m: p.m + q.m, n: p.n + q.n });
const key = (p: LatticePoint): string => `${p.m},${p.n}`;
/** Column of a lattice point (x = column * sqrt3/2). */
export const column = (p: LatticePoint): number => p.m + p.n;

export interface ShapeInfo {
  readonly shape: RhombusShape;
  /** For a vertical rhombus: lower endpoints of its left and right vertical sides. */
  readonly left?: LatticePoint;
  readonly right?: LatticePoint;
  /** For a horizontal rhombus: lower endpoint of its inner vertical diagonal. */
  readonly diagonal?: LatticePoint;
}

/** Shape of a rhombus, read off from its four corners. */
export function shapeOf(r: Rhombus): ShapeInfo {
  const cs = r.corners;
  // vertical sides: pairs of corners that differ by V
  const verticalSides: LatticePoint[] = [];
  for (let k = 0; k < 4; k++) {
    const p = cs[k], q = cs[(k + 1) % 4];
    if (q.m - p.m === 1 && q.n - p.n === -1) verticalSides.push(p);
    else if (p.m - q.m === 1 && p.n - q.n === -1) verticalSides.push(q);
  }
  if (verticalSides.length === 0) {
    for (const [p, q] of [[cs[0], cs[2]], [cs[1], cs[3]]] as const) {
      if (q.m - p.m === 1 && q.n - p.n === -1) return { shape: 'horizontal', diagonal: p };
      if (p.m - q.m === 1 && p.n - q.n === -1) return { shape: 'horizontal', diagonal: q };
    }
    throw new Error('horizontal rhombus without a vertical diagonal');
  }
  if (verticalSides.length !== 2) throw new Error('a vertical rhombus has exactly two vertical sides');
  const [s, t] = verticalSides.sort((u, w) => column(u) - column(w));
  const d = { m: t.m - s.m, n: t.n - s.n };
  const shape: RhombusShape = d.m === 1 && d.n === 0 ? 'up' : d.m === 0 && d.n === 1 ? 'down' : (() => { throw new Error('vertical sides are not one step apart'); })();
  return { shape, left: s, right: t };
}

/** Lower endpoints of the c unit vertical edges on the left side (k = 1 lowest) and on the right side. */
export function sidePoints(a: number, b: number, c: number): { left: LatticePoint[]; right: LatticePoint[] } {
  const P = hexagonCorners(a, b, c);
  // P[0] -> P[1] is the left side (going up), P[4] -> P[3] the right side (going up)
  const up = (p: LatticePoint, k: number): LatticePoint => ({ m: p.m + k, n: p.n - k });
  return {
    left: Array.from({ length: c }, (_, k) => up(P[0], k)),
    right: Array.from({ length: c }, (_, k) => up(P[4], k)),
  };
}

export interface Strip {
  /** Lower endpoints of the vertical edges crossed, from the left side to the right side (a + b + 1 points). */
  readonly points: readonly LatticePoint[];
  /** Indices (into the tiling) of its a + b vertical rhombi, left to right. */
  readonly rhombi: readonly number[];
}

/** The c strips of a tiling, k = 1 (lowest) first. Throws if the tiling is not of the expected form. */
export function strips(t: Tiling, a: number, b: number, c: number): Strip[] {
  const byLeft = new Map<string, number>();
  t.forEach((r, q) => {
    const s = shapeOf(r);
    if (s.shape !== 'horizontal') {
      const k = key(s.left!);
      if (byLeft.has(k)) throw new Error('two vertical rhombi on the right of one vertical edge');
      byLeft.set(k, q);
    }
  });
  const { left, right } = sidePoints(a, b, c);
  const rightKeys = new Set(right.map(key));
  return left.map(start => {
    const points: LatticePoint[] = [start];
    const rhombi: number[] = [];
    let p = start;
    while (byLeft.has(key(p))) {
      const q = byLeft.get(key(p))!;
      rhombi.push(q);
      p = shapeOf(t[q]).right!;
      points.push(p);
      if (rhombi.length > a + b) throw new Error('strip longer than a + b');
    }
    if (!rightKeys.has(key(p))) throw new Error('strip does not end on the right side');
    return { points, rhombi };
  });
}

/** A vertical rhombus from the lower endpoints of its left and right vertical sides. */
export function verticalRhombus(p: LatticePoint, q: LatticePoint): Rhombus {
  const pu = add(p, V), qu = add(q, V);
  const up = q.m - p.m === 1;
  // short diagonal: q -- pu for an up-rhombus, p -- qu for a down-rhombus
  const triangles: [string, string] = up
    ? [triangleKey([p, q, pu]), triangleKey([q, qu, pu])]
    : [triangleKey([p, q, qu]), triangleKey([p, qu, pu])];
  return { kind: up ? 'e2' : 'e1', corners: [p, q, qu, pu], triangles };
}

/**
 * The tiling determined by c strips (each given by its points): the vertical rhombi
 * of the strips, then every remaining triangle glued to its neighbour across its
 * vertical edge (forced). The horizontal rhombi come out in the order they are forced.
 */
/** Per hexagon, computed once: its triangles left to right, and for each one the horizontal rhombus across its vertical edge. */
interface TriangleInfo { readonly all: ReadonlySet<string>; readonly order: readonly string[]; readonly across: ReadonlyMap<string, { partner: string; rhombus: Rhombus }> }
const triangleCache = new Map<string, TriangleInfo>();
function trianglesOf(a: number, b: number, c: number): TriangleInfo {
  const id = `${a}x${b}x${c}`;
  const hit = triangleCache.get(id);
  if (hit) return hit;
  const all = hexagonTriangles(a, b, c);
  const order = [...all]
    .map(k => ({ k, col: triangleCorners(k).reduce((s, p) => s + column(p), 0) }))
    .sort((x, y) => x.col - y.col || (x.k < y.k ? -1 : x.k > y.k ? 1 : 0))
    .map(x => x.k);
  const across = new Map<string, { partner: string; rhombus: Rhombus }>();
  for (const k of all) {
    const tri = triangleCorners(k);
    let lo: LatticePoint | null = null;
    for (const p of tri) for (const q of tri) if (q.m - p.m === 1 && q.n - p.n === -1) lo = p;
    if (!lo) throw new Error('triangle without a vertical edge');
    const hi = add(lo, V);
    const apex = tri.find(p => key(p) !== key(lo!) && key(p) !== key(hi))!;
    // the neighbour across the vertical edge has its apex mirrored: apex' = lo + hi - apex
    const other = { m: lo.m + hi.m - apex.m, n: lo.n + hi.n - apex.n };
    const partner = triangleKey([lo, hi, other]);
    const [l, r] = column(apex) < column(other) ? [apex, other] : [other, apex];
    across.set(k, { partner, rhombus: { kind: 'vertical', corners: [l, lo, r, hi], triangles: [k, partner] } });
  }
  const info = { all, order, across };
  triangleCache.set(id, info);
  return info;
}

export function tilingFromStrips(stripPoints: readonly (readonly LatticePoint[])[], a: number, b: number, c: number): { tiling: Rhombus[]; forced: Rhombus[] } {
  const { all, order, across } = trianglesOf(a, b, c);
  const tiling: Rhombus[] = [];
  const used = new Set<string>();
  for (const pts of stripPoints) {
    for (let s = 1; s < pts.length; s++) {
      const r = verticalRhombus(pts[s - 1], pts[s]);
      for (const k of r.triangles) {
        if (used.has(k) || !all.has(k)) throw new Error('strips overlap or leave the hexagon');
        used.add(k);
      }
      tiling.push(r);
    }
  }
  const forced: Rhombus[] = [];
  for (const k of order) {
    if (used.has(k)) continue;
    const { partner, rhombus } = across.get(k)!;
    if (used.has(partner) || !all.has(partner)) throw new Error('a remaining triangle cannot be glued across its vertical edge');
    used.add(k); used.add(partner);
    tiling.push(rhombus);
    forced.push(rhombus);
  }
  if (used.size !== all.size) throw new Error('triangles left over');
  return { tiling, forced };
}

/** A path: its points from A_k to B_k, every step +e1 = (1, 0) or +e2 = (0, 1). */
export type LatticePath = readonly LatticePoint[];

/** All paths from p to q with steps +e1, +e2. */
export function latticePaths(p: LatticePoint, q: LatticePoint): LatticePoint[][] {
  if (p.m > q.m || p.n > q.n) return [];
  if (p.m === q.m && p.n === q.n) return [[p]];
  return [...latticePaths({ m: p.m + 1, n: p.n }, q), ...latticePaths({ m: p.m, n: p.n + 1 }, q)].map(r => [p, ...r]);
}

/**
 * Sources A_k (lower endpoints of the left side's vertical edges, k = 1 lowest) and sinks
 * B_k = A_k + a e1 + b e2 (the same on the right side).
 */
export const pathEnds = (a: number, b: number, c: number): { A: LatticePoint[]; B: LatticePoint[] } => {
  const { left, right } = sidePoints(a, b, c);
  return { A: left, B: right };
};

/** Every family of c paths A_k -> B_k with steps +e1, +e2 that share no vertex. */
export function* pathFamilies(a: number, b: number, c: number): Generator<LatticePath[]> {
  const { A, B } = pathEnds(a, b, c);
  const lists = A.map((s, k) => latticePaths(s, B[k]));
  const chosen: LatticePath[] = [];
  const used = new Set<string>();
  function* rec(k: number): Generator<LatticePath[]> {
    if (k === c) { yield [...chosen]; return; }
    for (const p of lists[k]) {
      const ks = p.map(key);
      if (ks.some(x => used.has(x))) continue;
      ks.forEach(x => used.add(x));
      chosen.push(p);
      yield* rec(k + 1);
      chosen.pop();
      ks.forEach(x => used.delete(x));
    }
  }
  yield* rec(0);
}

/**
 * The way back from paths: a path's points are the lower endpoints of the vertical edges
 * of a strip, so the tiling is the one its strips force (vertical rhombi, then the forced
 * horizontal rhombi). Throws if the strips overlap or a triangle cannot be glued.
 */
export function tilingFromPaths(paths: readonly LatticePath[], a: number, b: number, c: number): { tiling: Rhombus[]; forced: Rhombus[] } {
  return tilingFromStrips(paths, a, b, c);
}

/** Lower endpoints of the vertical edges of the hexagon's triangles that are not on any of the paths. */
export function freeVerticalEdges(paths: readonly LatticePath[], a: number, b: number, c: number): LatticePoint[] {
  const onPath = new Set(paths.flatMap(p => p.map(key)));
  const out = new Map<string, LatticePoint>();
  for (const k of trianglesOf(a, b, c).all) {
    const tri = triangleCorners(k);
    for (const p of tri) for (const q of tri) {
      if (q.m - p.m === 1 && q.n - p.n === -1 && !onPath.has(key(p))) out.set(key(p), p);
    }
  }
  return [...out.values()].sort((u, w) => column(u) - column(w) || u.m - w.m);
}

/** Same tiling: the same pairs of triangles. */
export function sameTiling(s: Tiling, t: Tiling): boolean {
  const pairs = (x: Tiling): string[] => x.map(r => [...r.triangles].sort().join('+')).sort();
  const p = pairs(s), q = pairs(t);
  return p.length === q.length && p.every((v, k) => v === q[k]);
}

/** Lattice point -> Z^2 with L(e1) = (0, 1), L(e2) = (1, 0), and the lowest left point (A_1) at the origin. */
export function toZ2(p: LatticePoint, a: number, b: number, c: number): { x: number; y: number } {
  const o = hexagonCorners(a, b, c)[0];
  return { x: p.n - o.n, y: p.m - o.m };
}

/** Sources and sinks in Z^2: A_k = (1 - k, k - 1), B_k = (b + 1 - k, a + k - 1), k = 1..c. */
export function sourcesAndSinks(a: number, b: number, c: number): { A: { x: number; y: number }[]; B: { x: number; y: number }[] } {
  const { left, right } = sidePoints(a, b, c);
  return { A: left.map(p => toZ2(p, a, b, c)), B: right.map(p => toZ2(p, a, b, c)) };
}

/**
 * The shear M(t) = (1 - t) I + t L in Cartesian coordinates with y pointing up, where
 * e1 = (sqrt3/2, 1/2), e2 = (sqrt3/2, -1/2) and L(e1) = (0, 1), L(e2) = (1, 0).
 * Returned as [[m11, m12], [m21, m22]].
 */
export function shearMatrix(t: number): [[number, number], [number, number]] {
  const s = 1 / Math.sqrt(3);
  // L = [[1/sqrt3, -1], [1/sqrt3, 1]]
  return [[1 - t + t * s, -t], [t * s, 1 - t + t]];
}

export const det2 = (m: [[number, number], [number, number]]): number => m[0][0] * m[1][1] - m[0][1] * m[1][0];
