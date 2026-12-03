/**
 * Rhombus tilings of the hexagon with sides a, b, c, a, b, c on the triangular lattice.
 * Pure math, no DOM.
 *
 * Lattice points are m*e1 + n*e2 with |e1| = |e2| = 1 at 60 degrees; e1 - e2 is the
 * vertical direction. Unit triangles have their three corners on lattice points.
 *
 * A tiling is computed from a height table H (a x b, entries 0..c, non-increasing
 * along rows and columns): the table gives one rhombus per cell and per "wall" cell,
 * ab + bc + ca rhombi in all. Two tables that differ by 1 in one entry give tilings
 * that differ by turning a small hexagon of three rhombi by 180 degrees.
 */

export interface LatticePoint {
  readonly m: number;
  readonly n: number;
}

/** Direction of the edge shared by the two triangles of a rhombus. */
export type RhombusKind = 'vertical' | 'e1' | 'e2';
export const RHOMBUS_KINDS: readonly RhombusKind[] = ['vertical', 'e1', 'e2'];

export interface Rhombus {
  readonly kind: RhombusKind;
  /** Corners in order around the rhombus. */
  readonly corners: readonly [LatticePoint, LatticePoint, LatticePoint, LatticePoint];
  /** Keys of the two unit triangles it is made of. */
  readonly triangles: readonly [string, string];
}

export type Tiling = readonly Rhombus[];
export type HeightTable = readonly (readonly number[])[];

/**
 * A unit triangle is either {P, P + e1, P + e2} (type 0) or {P + e1, P + e2, P + e1 + e2} (type 1),
 * where P = (min m, min n) of its corners. Its key encodes P and the type as a number (as a string).
 */
const OFF = 2048;
export function triangleKey(ps: readonly LatticePoint[]): string {
  let mm = Infinity, nn = Infinity;
  for (const p of ps) { if (p.m < mm) mm = p.m; if (p.n < nn) nn = p.n; }
  const type = ps.some(p => p.m === mm && p.n === nn) ? 0 : 1;
  return String(((mm + OFF) * 4096 + (nn + OFF)) * 2 + type);
}
/** The three corners of the triangle with this key. */
export function triangleCorners(k: string): LatticePoint[] {
  const v = Number(k), type = v % 2, r = (v - type) / 2;
  const m = Math.floor(r / 4096) - OFF, n = (r % 4096) - OFF;
  return type === 0
    ? [{ m, n }, { m: m + 1, n }, { m, n: n + 1 }]
    : [{ m: m + 1, n }, { m, n: n + 1 }, { m: m + 1, n: n + 1 }];
}

/**
 * Lattice point of the (x, y, z) grid point: x moves along -e1, y along e2, z along e1 - e2 (up).
 * With this choice the lower left side of the hexagon has length b and the lower right side length a.
 */
const lift = (x: number, y: number, z: number): LatticePoint => ({ m: z - x, n: y - z });

/** Corners of the hexagon a x b x c, in order around it. */
export function hexagonCorners(a: number, b: number, c: number): LatticePoint[] {
  return [lift(a, 0, 0), lift(a, 0, c), lift(0, 0, c), lift(0, b, c), lift(0, b, 0), lift(a, b, 0)];
}

/** Cartesian position with e1 = (sqrt3/2, -1/2), e2 = (sqrt3/2, 1/2) (y pointing down). */
export const toXY = (p: LatticePoint): { x: number; y: number } => ({
  x: ((p.m + p.n) * Math.sqrt(3)) / 2,
  y: (p.n - p.m) / 2,
});

/** All unit triangles inside the hexagon: lattice triangles whose centre lies inside it. */
export function hexagonTriangles(a: number, b: number, c: number): Set<string> {
  const corners = hexagonCorners(a, b, c);
  const poly = corners.map(toXY);
  const inside = (q: { x: number; y: number }): boolean => {
    let sgn = 0;
    for (let k = 0; k < poly.length; k++) {
      const p1 = poly[k], p2 = poly[(k + 1) % poly.length];
      const cr = (p2.x - p1.x) * (q.y - p1.y) - (p2.y - p1.y) * (q.x - p1.x);
      if (Math.abs(cr) < 1e-9) return false;
      if (sgn === 0) sgn = Math.sign(cr);
      else if (Math.sign(cr) !== sgn) return false;
    }
    return true;
  };
  const ms = corners.map(p => p.m), ns = corners.map(p => p.n);
  const out = new Set<string>();
  for (let m = Math.min(...ms) - 1; m <= Math.max(...ms); m++) {
    for (let n = Math.min(...ns) - 1; n <= Math.max(...ns); n++) {
      const P = { m, n }, A = { m: m + 1, n }, B = { m, n: n + 1 }, C = { m: m + 1, n: n + 1 };
      for (const tri of [[P, A, B], [A, B, C]]) {
        const cs = tri.map(toXY);
        if (inside({ x: (cs[0].x + cs[1].x + cs[2].x) / 3, y: (cs[0].y + cs[1].y + cs[2].y) / 3 })) out.add(triangleKey(tri));
      }
    }
  }
  return out;
}

export function isHeightTable(H: HeightTable, a: number, b: number, c: number): boolean {
  if (H.length !== a || H.some(r => r.length !== b)) return false;
  for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) {
    const h = H[i][j];
    if (!Number.isInteger(h) || h < 0 || h > c) return false;
    if (i > 0 && H[i - 1][j] < h) return false;
    if (j > 0 && H[i][j - 1] < h) return false;
  }
  return true;
}

/** A unit square of the (x, y, z) grid seen as a rhombus: its corners and its two triangles. */
function face(p0: [number, number, number], d1: [number, number, number], d2: [number, number, number]): Rhombus {
  const at = (s: number, t: number): LatticePoint =>
    lift(p0[0] + s * d1[0] + t * d2[0], p0[1] + s * d1[1] + t * d2[1], p0[2] + s * d1[2] + t * d2[2]);
  const q00 = at(0, 0), q10 = at(1, 0), q11 = at(1, 1), q01 = at(0, 1);
  // the short diagonal q00 -- q11 is the shared edge; its direction gives the kind
  const dm = q11.m - q00.m, dn = q11.n - q00.n;
  const kind: RhombusKind = dm === -dn ? 'vertical' : dn === 0 ? 'e1' : 'e2';
  return { kind, corners: [q00, q10, q11, q01], triangles: [triangleKey([q00, q10, q11]), triangleKey([q00, q01, q11])] };
}

/** The tiling described by a height table. */
export function tilingFromHeights(H: HeightTable, a: number, b: number, c: number): Rhombus[] {
  if (!isHeightTable(H, a, b, c)) throw new Error('not a valid height table');
  const out: Rhombus[] = [];
  for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) out.push(face([i, j, H[i][j]], [1, 0, 0], [0, 1, 0]));
  for (let j = 0; j < b; j++) for (let k = 0; k < c; k++) {
    let x = 0;
    for (let i = 0; i < a; i++) if (H[i][j] > k) x++;
    out.push(face([x, j, k], [0, 1, 0], [0, 0, 1]));
  }
  for (let i = 0; i < a; i++) for (let k = 0; k < c; k++) {
    let y = 0;
    for (let j = 0; j < b; j++) if (H[i][j] > k) y++;
    out.push(face([i, y, k], [1, 0, 0], [0, 0, 1]));
  }
  return out;
}

/** True when the rhombi use every triangle of the set exactly once and nothing else. */
export function coversExactly(t: Tiling, triangles: ReadonlySet<string>): boolean {
  const used = new Set<string>();
  for (const r of t) for (const k of r.triangles) {
    if (used.has(k) || !triangles.has(k)) return false;
    used.add(k);
  }
  return used.size === triangles.size;
}

/** Tables reachable by changing one entry by +-1 (each is one 180-degree turn of a small hexagon). */
export function neighbourTables(H: HeightTable, a: number, b: number, c: number): { H: number[][]; i: number; j: number; up: boolean }[] {
  const out: { H: number[][]; i: number; j: number; up: boolean }[] = [];
  for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) for (const d of [1, -1]) {
    const G = H.map(r => [...r]);
    G[i][j] += d;
    if (isHeightTable(G, a, b, c)) out.push({ H: G, i, j, up: d > 0 });
  }
  return out;
}

/**
 * The small hexagon turned when going from table H to the table where entry (i, j)
 * changes: its centre, and the indices (in tilingFromHeights(H)) of its three rhombi.
 */
export function turnBetween(H: HeightTable, i: number, j: number, up: boolean, a: number, b: number, c: number) {
  const k = up ? H[i][j] : H[i][j] - 1; // the unit cell that appears or disappears
  const centre = lift(i, j, k);
  const around = (r: Rhombus): boolean =>
    r.corners.every(p => Math.abs(p.m - centre.m) <= 1 && Math.abs(p.n - centre.n) <= 1 && Math.abs(p.m - centre.m + p.n - centre.n) <= 1);
  const tiling = tilingFromHeights(H, a, b, c);
  const indices = tiling.flatMap((r, q) => (around(r) ? [q] : []));
  return { centre, indices };
}

/** Deterministic pseudo-random walk of `steps` single-entry changes that never returns to a table it has visited. */
export function heightWalk(H0: HeightTable, a: number, b: number, c: number, steps: number, seed = 1): { H: number[][]; i: number; j: number; up: boolean }[] {
  let s = seed >>> 0;
  const rnd = (): number => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const out: { H: number[][]; i: number; j: number; up: boolean }[] = [];
  let H = H0.map(r => [...r]);
  const seen = new Set([JSON.stringify(H)]);
  for (let t = 0; t < steps; t++) {
    const options = neighbourTables(H, a, b, c).filter(o => !seen.has(JSON.stringify(o.H)));
    if (options.length === 0) break;
    const pick = options[Math.floor(rnd() * options.length)];
    out.push(pick);
    H = pick.H;
    seen.add(JSON.stringify(H));
  }
  return out;
}

/** Which length each side of hexagonCorners(a, b, c) has: side k joins corner k and corner k + 1. */
export const HEXAGON_SIDE_NAMES = ['c', 'a', 'b', 'c', 'a', 'b'] as const;

/** Every height table of the a x b x c hexagon (each one is a tiling), filled row by row. */
export function* allHeightTables(a: number, b: number, c: number): Generator<number[][]> {
  const H = Array.from({ length: a }, () => new Array<number>(b).fill(0));
  function* fill(cell: number): Generator<number[][]> {
    if (cell === a * b) { yield H.map(r => [...r]); return; }
    const i = Math.floor(cell / b), j = cell % b;
    const cap = Math.min(i > 0 ? H[i - 1][j] : c, j > 0 ? H[i][j - 1] : c);
    for (let h = 0; h <= cap; h++) { H[i][j] = h; yield* fill(cell + 1); }
  }
  yield* fill(0);
}
