/**
 * Data for scene 4 (strips, paths and the shear): the tiling shown, its strips, the
 * order in which the horizontal rhombi are forced, the edge used for the local rule, and
 * for the converse direction a different family of paths with the tiling it forces.
 */
import {
  freeVerticalEdges, pathFamilies, shapeOf, sourcesAndSinks, sameTiling, strips, tilingFromPaths, tilingFromStrips, verticalRhombus,
  type LatticePath, type ShapeInfo, type Strip,
} from './strips';
import {
  allHeightTables, hexagonCorners, hexagonTriangles, tilingFromHeights, triangleCorners, triangleKey,
  type LatticePoint, type Rhombus, type Tiling,
} from './tiling';

/** A tiling of the hexagon with its strips. */
export interface TilingStrips {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly corners: readonly LatticePoint[];
  readonly triangles: ReadonlySet<string>;
  readonly tiling: readonly Rhombus[];
  readonly shapes: readonly ShapeInfo[];
  /** Strip k (k = 0 is the lowest, shown as k = 1). */
  readonly strips: readonly Strip[];
  /** stripOf[q] = index of the strip through rhombus q, or -1 for a horizontal rhombus. */
  readonly stripOf: readonly number[];
  /** Indices of the horizontal rhombi in the order the strips force them. */
  readonly forcedOrder: readonly number[];
}

export interface Scene4Data extends TilingStrips {
  /** An inside vertical edge with one vertical rhombus on each side (the local rule). */
  readonly ruleEdge: { readonly lower: LatticePoint; readonly left: number; readonly right: number };
  /** Sources and sinks in Z^2 (after the shear). */
  readonly A: readonly { x: number; y: number }[];
  readonly B: readonly { x: number; y: number }[];
  /** The converse: a different family of paths, the tiling it forces, and the vertical edges off its paths. */
  readonly converse: TilingStrips & { readonly paths: readonly LatticePath[]; readonly freeEdges: readonly LatticePoint[]; readonly focus: ForcedFocus };
}

/** The forced rhombus shown step by step in the way back, and the strip rhombi at the two sides. */
export interface ForcedFocus {
  /** An uncovered triangle, its partner across its vertical edge, and that edge (lower endpoint). */
  readonly triangle: string;
  readonly partner: string;
  readonly edge: LatticePoint;
  /** Index (in the tiling) of the horizontal rhombus they form. */
  readonly rhombus: number;
  /** Strip rhombi touching the left side and the right side of the hexagon. */
  readonly leftRhombus: number;
  readonly rightRhombus: number;
  /**
   * A strip through the edge that is not there: the vertical rhombus left of the edge that would
   * cover the triangle, and the one right of it that would cover the partner.
   */
  readonly phantom: readonly [Rhombus, Rhombus];
}

/** A triangle has an edge on the hexagon's boundary when the triangle across that edge is outside. */
export function touchesBoundary(tri: string, triangles: ReadonlySet<string>): boolean {
  const [p, q, r] = triangleCorners(tri);
  const across = (x: LatticePoint, y: LatticePoint, z: LatticePoint): string => triangleKey([x, y, { m: x.m + y.m - z.m, n: x.n + y.n - z.n }]);
  return [across(p, q, r), across(q, r, p), across(r, p, q)].some(k => !triangles.has(k));
}

/**
 * The first horizontal rhombus (in the order the way back forces them) neither of whose
 * triangles touches the boundary (any one, if there is none), its left triangle, and the
 * strip rhombi at the two sides.
 */
export function forcedFocus(t: TilingStrips): ForcedFocus {
  const inner = t.forcedOrder.find(q => t.tiling[q].triangles.every(k => !touchesBoundary(k, t.triangles))) ?? t.forcedOrder[0];
  const r = t.tiling[inner];
  const p = shapeOf(r).diagonal!;
  const hi = { m: p.m + 1, n: p.n - 1 };
  // the triangle left of the vertical edge (apex p - e2) and its partner on the right (apex p + e1)
  const triangle = triangleKey([{ m: p.m, n: p.n - 1 }, p, hi]);
  const partner = triangleKey([p, hi, { m: p.m + 1, n: p.n }]);
  if ([...r.triangles].sort().join() !== [triangle, partner].sort().join()) throw new Error('focus triangles do not form the rhombus');
  const phantom: [Rhombus, Rhombus] = [verticalRhombus({ m: p.m, n: p.n - 1 }, p), verticalRhombus(p, { m: p.m + 1, n: p.n })];
  const S = t.strips;
  return {
    triangle, partner, edge: p, rhombus: inner,
    leftRhombus: S[0].rhombi[0], rightRhombus: S[S.length - 1].rhombi[S[S.length - 1].rhombi.length - 1],
    phantom,
  };
}

/** Every strip uses both kinds of vertical rhombus, so the steps along e1 and e2 are both visible. */
const mixed = (t: Tiling, S: Strip[]): boolean =>
  S.every(s => { const k = s.rhombi.map(q => shapeOf(t[q]).shape); return k.includes('up') && k.includes('down'); });
const mixedPath = (p: LatticePath): boolean => {
  const steps = p.slice(1).map((q, i) => q.m - p[i].m);
  return steps.includes(0) && steps.includes(1);
};
const key = (p: LatticePoint): string => `${p.m},${p.n}`;

function withStrips(tiling: Tiling, a: number, b: number, c: number): TilingStrips {
  const S = strips(tiling, a, b, c);
  const stripOf = tiling.map(() => -1);
  S.forEach((s, k) => s.rhombi.forEach(q => { stripOf[q] = k; }));
  // the way back must give the same tiling; match its forced rhombi to indices of ours
  const back = tilingFromStrips(S.map(s => s.points), a, b, c);
  if (!sameTiling(back.tiling, tiling)) throw new Error('strips do not give the tiling back');
  const pairKey = (r: Rhombus): string => [...r.triangles].sort().join('+');
  const index = new Map(tiling.map((r, q) => [pairKey(r), q]));
  const forcedOrder = back.forced.map(r => index.get(pairKey(r))!);
  return {
    a, b, c, corners: hexagonCorners(a, b, c), triangles: hexagonTriangles(a, b, c),
    tiling, shapes: tiling.map(shapeOf), strips: S, stripOf, forcedOrder,
  };
}

export function buildScene4Data(preferred?: Tiling, a = 2, b = 2, c = 2): Scene4Data {
  let tiling: Rhombus[] | null = null;
  if (preferred && mixed(preferred, strips(preferred, a, b, c))) tiling = [...preferred];
  if (!tiling) {
    for (const H of allHeightTables(a, b, c)) {
      const t = tilingFromHeights(H, a, b, c);
      if (mixed(t, strips(t, a, b, c))) { tiling = t; break; }
    }
  }
  if (!tiling) throw new Error('no tiling whose strips use both kinds of vertical rhombus');
  const main = withStrips(tiling, a, b, c);

  // local rule: the middle inside edge of the lowest strip
  const s0 = main.strips[0];
  const mid = Math.max(1, Math.floor(s0.points.length / 2));
  const ruleEdge = { lower: s0.points[mid], left: s0.rhombi[mid - 1], right: s0.rhombi[mid] };

  // converse: the family (each path with both kinds of step, if possible) sharing the fewest points with ours
  const ours = new Set(main.strips.flatMap(s => s.points.map(key)));
  let best: LatticePath[] | null = null, bestScore = -Infinity;
  for (const F of pathFamilies(a, b, c)) {
    const shared = F.flatMap(p => p.map(key)).filter(k => ours.has(k)).length;
    const score = (F.every(mixedPath) ? 1000 : 0) - shared;
    if (score > bestScore) { bestScore = score; best = F; }
  }
  if (!best) throw new Error('no family of paths');
  const forced = tilingFromPaths(best, a, b, c).tiling;
  const conv = withStrips(forced, a, b, c);
  const converse = { ...conv, paths: best, freeEdges: freeVerticalEdges(best, a, b, c), focus: forcedFocus(conv) };
  if (converse.strips.some((s, k) => s.points.map(key).join(' ') !== best![k].map(key).join(' '))) {
    throw new Error('the strips of the forced tiling are not the given paths');
  }

  const { A, B } = sourcesAndSinks(a, b, c);
  return { ...main, ruleEdge, A, B, converse };
}
