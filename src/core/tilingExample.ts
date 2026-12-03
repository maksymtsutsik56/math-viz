/**
 * Data for scene 0 (the tiling problem): the 2 x 2 x 2 hexagon, the tiling that is
 * built on screen, and further tilings shown one after another to make clear there are many.
 */
import {
  allHeightTables, coversExactly, hexagonCorners, hexagonTriangles, tilingFromHeights,
  type HeightTable, type LatticePoint, type Rhombus, type Tiling,
} from './tiling';

export interface Scene0Data {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly corners: readonly LatticePoint[];
  /** Keys of the unit triangles inside the hexagon. */
  readonly triangles: ReadonlySet<string>;
  /** tilings[0] is built on screen; the others replace it one after another. All are different. */
  readonly tilings: readonly Tiling[];
}

const pairKey = (r: Rhombus): string => [...r.triangles].sort().join('+');

/** Number of rhombi of t that are not in s. */
function difference(s: Tiling, t: Tiling): number {
  const have = new Set(s.map(pairKey));
  return t.filter(r => !have.has(pairKey(r))).length;
}

/**
 * The first tiling is the one with the full staircase height table; each further tiling
 * is the not yet shown tiling that differs most from the previous one (first one wins a tie),
 * so consecutive pictures look clearly different.
 */
export function buildScene0Data(a = 2, b = 2, c = 2, count = 7): Scene0Data {
  const H0: HeightTable = Array.from({ length: a }, (_, i) => Array.from({ length: b }, (_, j) => Math.max(0, Math.min(c, c - i - j))));
  const first = tilingFromHeights(H0, a, b, c);
  const firstKey = first.map(pairKey).sort().join(' ');
  const pool = [...allHeightTables(a, b, c)].map(H => tilingFromHeights(H, a, b, c))
    .filter(t => t.map(pairKey).sort().join(' ') !== firstKey);
  const tilings: Tiling[] = [first];
  while (tilings.length < count && pool.length > 0) {
    const prev = tilings[tilings.length - 1];
    let best = 0;
    pool.forEach((t, k) => { if (difference(prev, t) > difference(prev, pool[best])) best = k; });
    tilings.push(pool.splice(best, 1)[0]);
  }
  const triangles = hexagonTriangles(a, b, c);
  tilings.forEach((t, k) => { if (!coversExactly(t, triangles)) throw new Error(`tiling ${k} does not cover the hexagon exactly`); });
  return { a, b, c, corners: hexagonCorners(a, b, c), triangles, tilings };
}
