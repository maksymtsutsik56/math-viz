import { describe, expect, it } from 'vitest';
import {
  coversExactly, heightWalk, hexagonCorners, hexagonTriangles, isHeightTable, neighbourTables,
  tilingFromHeights, toXY, turnBetween, type HeightTable,
} from './tiling';

/** Seeded random height table: random entries, then sorted so rows and columns do not increase. */
function randomTable(a: number, b: number, c: number, seed: number): number[][] {
  let s = seed;
  const rnd = (): number => ((s = (s * 48271) % 2147483647) / 2147483647);
  const H = Array.from({ length: a }, () => Array.from({ length: b }, () => Math.floor(rnd() * (c + 1))));
  for (let i = 0; i < a; i++) H[i].sort((x, y) => y - x);
  for (let j = 0; j < b; j++) {
    const colVals = H.map(r => r[j]).sort((x, y) => y - x);
    colVals.forEach((v, i) => { H[i][j] = v; });
  }
  return H;
}

/** Every height table of the a x b x c hexagon (small sizes only). */
function allTables(a: number, b: number, c: number): number[][][] {
  const out: number[][][] = [];
  const cells = a * b;
  const cur = new Array<number>(cells).fill(0);
  const rec = (k: number): void => {
    if (k === cells) {
      const H = Array.from({ length: a }, (_, i) => cur.slice(i * b, i * b + b));
      if (isHeightTable(H, a, b, c)) out.push(H);
      return;
    }
    for (let h = 0; h <= c; h++) { cur[k] = h; rec(k + 1); }
  };
  rec(0);
  return out;
}

describe('the hexagon', () => {
  it('has 120 degree angles, the c sides vertical, and 2(ab + bc + ca) unit triangles', () => {
    for (const [a, b, c] of [[1, 1, 1], [2, 2, 2], [2, 3, 4], [5, 1, 3]]) {
      const P = hexagonCorners(a, b, c).map(toXY);
      expect(Math.abs(P[0].x - P[1].x)).toBeLessThan(1e-9);
      expect(Math.abs(P[1].y - P[0].y)).toBeCloseTo(c);
      expect(hexagonTriangles(a, b, c).size).toBe(2 * (a * b + b * c + c * a));
    }
  });
});

describe('tilings from height tables', () => {
  it('for all a, b, c <= 6, every tiling the core produces uses each triangle exactly once and has ab + bc + ca rhombi', () => {
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) {
      const tri = hexagonTriangles(a, b, c);
      const tables: HeightTable[] = [
        Array.from({ length: a }, () => new Array<number>(b).fill(0)),
        Array.from({ length: a }, () => new Array<number>(b).fill(c)),
        randomTable(a, b, c, 1 + a * 100 + b * 10 + c),
        randomTable(a, b, c, 7 + a * 31 + b * 17 + c * 3),
        ...heightWalk(randomTable(a, b, c, 99 + a + b + c), a, b, c, 8, a * b * c).map(s => s.H),
      ];
      for (const H of tables) {
        const t = tilingFromHeights(H, a, b, c);
        expect(t).toHaveLength(a * b + b * c + c * a);
        expect(coversExactly(t, tri)).toBe(true);
      }
    }
  });

  it('different height tables give different tilings (all tables of small hexagons)', () => {
    for (const [a, b, c] of [[1, 1, 1], [2, 2, 2], [2, 3, 2]]) {
      const tri = hexagonTriangles(a, b, c);
      const seen = new Set<string>();
      for (const H of allTables(a, b, c)) {
        const t = tilingFromHeights(H, a, b, c);
        expect(coversExactly(t, tri)).toBe(true);
        seen.add(t.map(r => r.triangles.join('+')).sort().join(' '));
      }
      expect(seen.size).toBe(allTables(a, b, c).length);
    }
  });

  it('a one-step change of the table turns exactly three rhombi around one centre by 180 degrees', () => {
    const a = 2, b = 2, c = 2;
    for (const H of allTables(a, b, c)) {
      const before = tilingFromHeights(H, a, b, c);
      for (const nb of neighbourTables(H, a, b, c)) {
        const { centre, indices } = turnBetween(H, nb.i, nb.j, nb.up, a, b, c);
        expect(indices).toHaveLength(3);
        // rotating those three rhombi by 180 degrees about the centre gives the new tiling
        const rot = (p: { m: number; n: number }) => ({ m: 2 * centre.m - p.m, n: 2 * centre.n - p.n });
        const turned = indices.map(q => before[q].corners.map(rot).map(p => `${p.m},${p.n}`).sort().join('|'));
        const after = tilingFromHeights(nb.H, a, b, c).map(r => r.corners.map(p => `${p.m},${p.n}`).sort().join('|'));
        const kept = before.filter((_, q) => !indices.includes(q)).map(r => r.corners.map(p => `${p.m},${p.n}`).sort().join('|'));
        expect(new Set([...kept, ...turned])).toEqual(new Set(after));
      }
    }
  });
});

describe('scene 0 data', () => {
  it('every tiling shown covers each triangle exactly once, and all of them are different', async () => {
    const { buildScene0Data } = await import('./tilingExample');
    const d = buildScene0Data();
    expect(d.tilings.length).toBe(7);
    for (const t of d.tilings) expect(coversExactly(t, d.triangles)).toBe(true);
    const distinct = new Set(d.tilings.map(t => t.map(r => r.triangles.join('+')).sort().join(' ')));
    expect(distinct.size).toBe(d.tilings.length);
  });
});
