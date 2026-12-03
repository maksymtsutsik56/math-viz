/**
 * Scene 5: the LGV lemma applied to the hexagon a x b x c. The graph G on the integer
 * points of the rectangle [1 - c, b] x [0, a + c - 1] with steps right and up, its path
 * matrix M_km = C(a + b, b + k - m), the diagonal argument that only sigma = id can be
 * non-intersecting, and MacMahon's product for comparison. Pure math, no DOM.
 */
import { isAcyclic, pathCountMatrix, enumeratePaths, type Dag, type Edge, type Path, type Vertex, type VertexId } from './dag';
import { detBareiss } from './determinant';
import { families, isIdentity, type Family } from './families';
import { isNonIntersecting } from './involution';
import { tilingFromPaths } from './strips';
import { hexagonCorners, type LatticePoint, type Rhombus } from './tiling';

export interface UW { readonly u: number; readonly w: number }

export const vid = (u: number, w: number): VertexId => `${u},${w}`;
export const uwOf = (id: VertexId): UW => { const [u, w] = id.split(',').map(Number); return { u, w }; };

export interface HexagonGraph {
  readonly graph: Dag;
  /** A_k = (1 - k, k - 1), k = 1..c (index k - 1). */
  readonly sources: readonly VertexId[];
  /** B_k = (b + 1 - k, a + k - 1). */
  readonly sinks: readonly VertexId[];
  readonly rect: { readonly u0: number; readonly u1: number; readonly w0: number; readonly w1: number };
}

/** G: integer points of [1 - c, b] x [0, a + c - 1], edges one step right or one step up. */
export function hexagonGraph(a: number, b: number, c: number): HexagonGraph {
  const rect = { u0: 1 - c, u1: b, w0: 0, w1: a + c - 1 };
  const vertices: Vertex[] = [];
  const edges: Edge[] = [];
  for (let u = rect.u0; u <= rect.u1; u++) for (let w = rect.w0; w <= rect.w1; w++) {
    vertices.push({ id: vid(u, w), x: u, y: w });
    if (u < rect.u1) edges.push({ from: vid(u, w), to: vid(u + 1, w) });
    if (w < rect.w1) edges.push({ from: vid(u, w), to: vid(u, w + 1) });
  }
  const ks = Array.from({ length: c }, (_, i) => i + 1);
  return {
    graph: { vertices, edges },
    sources: ks.map(k => vid(1 - k, k - 1)),
    sinks: ks.map(k => vid(b + 1 - k, a + k - 1)),
    rect,
  };
}

export function binomial(n: number, k: number): bigint {
  if (k < 0 || k > n) return 0n;
  let r = 1n;
  for (let i = 1; i <= k; i++) r = (r * BigInt(n - k + i)) / BigInt(i);
  return r;
}

/** M_km = C(a + b, b + k - m), k, m = 1..c (0 when b + k - m < 0 or a + m - k < 0). */
export const binomialMatrix = (a: number, b: number, c: number): bigint[][] =>
  Array.from({ length: c }, (_, k) => Array.from({ length: c }, (_, m) => binomial(a + b, b + k - m)));

/** Steps right and up of a path A_k -> B_m (k, m are 1-based). */
export const stepCounts = (a: number, b: number, k: number, m: number): { right: number; up: number } =>
  ({ right: b + k - m, up: a + m - k });

/** MacMahon's product prod_{i<=a} prod_{j<=b} (i + j + c - 1) / (i + j - 1), computed exactly. */
export function macMahon(a: number, b: number, c: number): bigint {
  let num = 1n, den = 1n;
  for (let i = 1; i <= a; i++) for (let j = 1; j <= b; j++) { num *= BigInt(i + j + c - 1); den *= BigInt(i + j - 1); }
  if (num % den !== 0n) throw new Error('MacMahon product is not an integer');
  return num / den;
}

/** The number of tilings by LGV: det [C(a + b, b + k - m)]. */
export const tilingCountByDet = (a: number, b: number, c: number): bigint => detBareiss(binomialMatrix(a, b, c));

/** u of path p on the diagonal u + w = s (each path from u + w = 0 meets every diagonal once). */
export function pointOnDiagonal(p: Path, s: number): VertexId {
  const v = p.find(id => { const q = uwOf(id); return q.u + q.w === s; });
  if (!v) throw new Error(`path does not meet the diagonal u + w = ${s}`);
  return v;
}

/**
 * d(s) = u(P_i) - u(P_j) on the diagonals s = 0..a + b, the points of P_i and P_j on each
 * diagonal, and the first s with d(s) = 0 (the shared vertex there).
 */
export function diagonalGap(f: Family, i: number, j: number, a: number, b: number): { d: number[]; points: [VertexId, VertexId][]; zero: number; vertex: VertexId } {
  const d: number[] = [];
  const points: [VertexId, VertexId][] = [];
  for (let s = 0; s <= a + b; s++) {
    const pi = pointOnDiagonal(f.paths[i], s), pj = pointOnDiagonal(f.paths[j], s);
    points.push([pi, pj]);
    d.push(uwOf(pi).u - uwOf(pj).u);
  }
  const zero = d.findIndex(x => x === 0);
  if (zero < 0) throw new Error('d never hits 0');
  return { d, points, zero, vertex: points[zero][0] };
}

/** Lattice point of the triangular lattice for a point (u, w) of Z^2 (inverse of toZ2). */
export function latticeOf(q: UW, a: number, b: number, c: number): LatticePoint {
  const o = hexagonCorners(a, b, c)[0];
  return { m: q.w + o.m, n: q.u + o.n };
}

export interface GalleryItem {
  readonly paths: readonly Path[];
  /** The same paths on the triangular lattice, and the tiling they force (scene 4). */
  readonly lattice: readonly (readonly LatticePoint[])[];
  readonly tiling: readonly Rhombus[];
}

export interface Scene5Data extends HexagonGraph {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly M: readonly (readonly bigint[])[];
  readonly det: bigint;
  /** The diagonal argument on one family with sigma != id. */
  readonly crossing: {
    readonly family: Family; readonly i: number; readonly j: number;
    /** d(s) for s = 0..a + b, the points of P_i and P_j on the diagonal u + w = s, the first zero and the shared vertex there. */
    readonly d: readonly number[]; readonly points: readonly (readonly [VertexId, VertexId])[]; readonly zero: number; readonly vertex: VertexId;
  };
  /** The entry that is counted on screen: its paths, and the steps right / up. */
  readonly focus: { readonly k: number; readonly m: number; readonly right: number; readonly up: number; readonly paths: readonly Path[] };
  /** Number of non-intersecting families (all have sigma = id). */
  readonly nonIntersecting: number;
  readonly gallery: readonly GalleryItem[];
  /** An entry that is 0 because a step count is negative (a = b = 1, c = 3, k = 1, m = 3). */
  readonly zeroExample: { readonly a: number; readonly b: number; readonly c: number; readonly k: number; readonly m: number; readonly A: UW; readonly B: UW; readonly right: number; readonly up: number; readonly paths: bigint };
  /** The determinant next to MacMahon's product for a few hexagons. */
  readonly table: readonly { readonly a: number; readonly b: number; readonly c: number; readonly det: bigint; readonly product: bigint }[];
}

const TABLE: readonly [number, number, number][] = [[1, 1, 1], [2, 2, 2], [2, 3, 4], [3, 3, 3], [4, 4, 4], [5, 5, 5], [6, 4, 3]];

export function buildScene5Data(a = 2, b = 2, c = 2, galleryCount = 8): Scene5Data {
  const H = hexagonGraph(a, b, c);
  if (!isAcyclic(H.graph)) throw new Error('G has a cycle');
  const M = pathCountMatrix(H.graph, H.sources, H.sinks);
  const B = binomialMatrix(a, b, c);
  if (M.some((row, k) => row.some((x, m) => x !== B[k][m]))) throw new Error('path counts differ from the binomials');
  const det = detBareiss(M);

  const all = [...families(H.graph, H.sources, H.sinks)];
  const ni = all.filter(isNonIntersecting);
  if (!ni.every(f => isIdentity(f.sigma))) throw new Error('a non-intersecting family with sigma != id');
  if (BigInt(ni.length) !== det) throw new Error('det M differs from the number of non-intersecting families');

  // the diagonal argument: a family with sigma != id whose two paths meet at a single vertex, as late as possible in the middle
  const i = 0, j = 1;
  const cand = all.filter(f => f.sigma[i] > f.sigma[j])
    .map(f => {
      const shared = f.paths[i].filter(v => f.paths[j].includes(v)).length;
      return { f, shared, gap: diagonalGap(f, i, j, a, b) };
    })
    .filter(x => x.shared === 1)
    .sort((x, y) => Math.abs(x.gap.zero - (a + b) / 2) - Math.abs(y.gap.zero - (a + b) / 2));
  if (cand.length === 0) throw new Error('no family with sigma != id meeting once');
  const crossing = { family: cand[0].f, i, j, ...cand[0].gap };

  const fk = 1, fm = 1;
  const focus = { k: fk, m: fm, ...stepCounts(a, b, fk, fm), paths: enumeratePaths(H.graph, H.sources[fk - 1], H.sinks[fm - 1]) };

  const step = ni.length / galleryCount;
  const gallery = Array.from({ length: Math.min(galleryCount, ni.length) }, (_, g) => {
    const f = ni[Math.floor(g * step)];
    const lattice = f.paths.map(p => p.map(id => latticeOf(uwOf(id), a, b, c)));
    return { paths: f.paths, lattice, tiling: tilingFromPaths(lattice, a, b, c).tiling };
  });

  const table = TABLE.map(([x, y, z]) => ({ a: x, b: y, c: z, det: tilingCountByDet(x, y, z), product: macMahon(x, y, z) }));
  const Z = { a: 1, b: 1, c: 3, k: 1, m: 3 };
  const ZH = hexagonGraph(Z.a, Z.b, Z.c);
  const zeroExample = {
    ...Z, A: uwOf(ZH.sources[Z.k - 1]), B: uwOf(ZH.sinks[Z.m - 1]), ...stepCounts(Z.a, Z.b, Z.k, Z.m),
    paths: pathCountMatrix(ZH.graph, ZH.sources, ZH.sinks)[Z.k - 1][Z.m - 1],
  };
  if (zeroExample.paths !== 0n || zeroExample.right >= 0) throw new Error('the zero example is not zero');
  return { ...H, a, b, c, M, det, crossing, focus, nonIntersecting: ni.length, gallery, zeroExample, table };
}
