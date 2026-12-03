import { describe, expect, it } from 'vitest';
import {
  column, det2, freeVerticalEdges, pathFamilies, shapeOf, shearMatrix, sidePoints, sourcesAndSinks, strips,
  tilingFromPaths, tilingFromStrips, sameTiling, toZ2,
} from './strips';
import { allHeightTables, coversExactly, hexagonTriangles, tilingFromHeights, triangleCorners, triangleKey } from './tiling';

describe('strips of every tiling, a, b, c <= 4', () => {
  it('give the tiling back, are disjoint, have a + b rhombi, and cover every vertical rhombus once', () => {
    let checked = 0;
    for (let a = 1; a <= 4; a++) for (let b = 1; b <= 4; b++) for (let c = 1; c <= 4; c++) {
      for (const H of allHeightTables(a, b, c)) {
        const T = tilingFromHeights(H, a, b, c);
        const S = strips(T, a, b, c);
        expect(S).toHaveLength(c);
        const back = tilingFromStrips(S.map(s => s.points), a, b, c);
        if (!sameTiling(back.tiling, T)) throw new Error(`round trip failed for ${a}x${b}x${c} ${JSON.stringify(H)}`);
        const edges = new Set<string>();
        const onStrip = new Map<number, number>();
        for (const s of S) {
          if (s.rhombi.length !== a + b) throw new Error('strip length');
          for (const p of s.points) {
            const k = `${p.m},${p.n}`;
            if (edges.has(k)) throw new Error('two strips share a vertical edge');
            edges.add(k);
          }
          for (let q = 1; q < s.points.length; q++) if (column(s.points[q]) !== column(s.points[q - 1]) + 1) throw new Error('step is not one column');
          for (const q of s.rhombi) onStrip.set(q, (onStrip.get(q) ?? 0) + 1);
        }
        T.forEach((r, q) => {
          const vertical = shapeOf(r).shape !== 'horizontal';
          if (vertical && onStrip.get(q) !== 1) throw new Error('vertical rhombus not on exactly one strip');
          if (!vertical && onStrip.has(q)) throw new Error('horizontal rhombus on a strip');
        });
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(200000);
  }, 300000);
});

/** All up/right lattice paths from p to q in Z^2, as lists of points. */
function paths(p: { x: number; y: number }, q: { x: number; y: number }): { x: number; y: number }[][] {
  if (p.x > q.x || p.y > q.y) return [];
  if (p.x === q.x && p.y === q.y) return [[p]];
  return [...paths({ x: p.x + 1, y: p.y }, q), ...paths({ x: p.x, y: p.y + 1 }, q)].map(r => [p, ...r]);
}

describe('tilings = vertex-disjoint path families, a, b, c <= 3', () => {
  it('counts agree with brute-force path enumeration', () => {
    for (let a = 1; a <= 3; a++) for (let b = 1; b <= 3; b++) for (let c = 1; c <= 3; c++) {
      const tilings = [...allHeightTables(a, b, c)].length;
      const { A, B } = sourcesAndSinks(a, b, c);
      const lists = A.map((s, k) => paths(s, B[k]));
      let families = 0;
      const rec = (k: number, used: Set<string>): void => {
        if (k === c) { families++; return; }
        for (const p of lists[k]) {
          const ks = p.map(v => `${v.x},${v.y}`);
          if (ks.some(x => used.has(x))) continue;
          ks.forEach(x => used.add(x));
          rec(k + 1, used);
          ks.forEach(x => used.delete(x));
        }
      };
      rec(0, new Set());
      expect(families).toBe(tilings);
    }
  });

  it('strips map to those paths under the shear', () => {
    const a = 2, b = 3, c = 2;
    const { A, B } = sourcesAndSinks(a, b, c);
    expect(A).toEqual([{ x: 0, y: 0 }, { x: -1, y: 1 }]);
    expect(B).toEqual([{ x: b, y: a }, { x: b - 1, y: a + 1 }]);
    for (const H of allHeightTables(a, b, c)) {
      for (const s of strips(tilingFromHeights(H, a, b, c), a, b, c)) {
        const z = s.points.map(p => toZ2(p, a, b, c));
        for (let q = 1; q < z.length; q++) expect(Math.abs(z[q].x - z[q - 1].x) + Math.abs(z[q].y - z[q - 1].y)).toBe(1);
      }
    }
  });
});

describe('the way back from paths, a, b, c <= 3', () => {
  it('every family of vertex-disjoint +e1/+e2 paths forces a tiling whose strips are those paths', () => {
    for (let a = 1; a <= 3; a++) for (let b = 1; b <= 3; b++) for (let c = 1; c <= 3; c++) {
      const all = hexagonTriangles(a, b, c);
      const seen = new Set<string>();
      let families = 0;
      for (const F of pathFamilies(a, b, c)) {
        families++;
        for (const p of F) {
          expect(p).toHaveLength(a + b + 1);
          for (let q = 1; q < p.length; q++) {
            const dm = p[q].m - p[q - 1].m, dn = p[q].n - p[q - 1].n;
            expect((dm === 1 && dn === 0) || (dm === 0 && dn === 1)).toBe(true);
          }
        }
        const { tiling } = tilingFromPaths(F, a, b, c);
        expect(coversExactly(tiling, all)).toBe(true);
        const back = strips(tiling, a, b, c).map(s => s.points);
        expect(back).toEqual(F);
        // every vertical edge off the paths is inside the hexagon: both of its triangles belong to it
        for (const p of freeVerticalEdges(F, a, b, c)) {
          const hi = { m: p.m + 1, n: p.n - 1 };
          expect(all.has(triangleKey([p, hi, { m: p.m, n: p.n - 1 }]))).toBe(true);
          expect(all.has(triangleKey([p, hi, { m: p.m + 1, n: p.n }]))).toBe(true);
        }
        seen.add(tiling.map(r => [...r.triangles].sort().join('+')).sort().join(' '));
      }
      expect(seen.size).toBe(families); // different families give different tilings
      expect(families).toBe([...allHeightTables(a, b, c)].length);
    }
  });
});

describe('scene 4: the forced rhombus shown in the way back', () => {
  it('is an uncovered triangle off the boundary with its partner across its vertical edge, and the sides are strip edges', async () => {
    const { buildScene4Data, touchesBoundary } = await import('./stripsExample');
    const d = buildScene4Data();
    const K = d.converse, f = K.focus;
    const inStrip = new Set(K.tiling.filter((_, q) => K.stripOf[q] >= 0).flatMap(r => [...r.triangles]));
    for (const k of [f.triangle, f.partner]) {
      expect(K.triangles.has(k)).toBe(true);
      expect(inStrip.has(k)).toBe(false);
      expect(touchesBoundary(k, K.triangles)).toBe(false);
      // both contain the vertical edge from f.edge to f.edge + V
      const keys = triangleCorners(k).map(p => `${p.m},${p.n}`);
      expect(keys).toContain(`${f.edge.m},${f.edge.n}`);
      expect(keys).toContain(`${f.edge.m + 1},${f.edge.n - 1}`);
    }
    expect(f.triangle).not.toBe(f.partner);
    const r = K.tiling[f.rhombus];
    expect(K.stripOf[f.rhombus]).toBe(-1);
    expect([...r.triangles].sort()).toEqual([f.triangle, f.partner].sort());
    expect(shapeOf(r).diagonal).toEqual(f.edge);
    // a strip through the edge would cover both: the phantom rhombi have the edge as a vertical side
    const [pl, pr] = f.phantom;
    expect(pl.triangles).toContain(f.triangle);
    expect(pr.triangles).toContain(f.partner);
    expect(shapeOf(pl).right).toEqual(f.edge);
    expect(shapeOf(pr).left).toEqual(f.edge);
    // every unit edge of the left and right sides is a strip side (an endpoint of a path)
    const { left, right } = sidePoints(d.a, d.b, d.c);
    const ends = new Set(K.paths.flatMap(p => [p[0], p[p.length - 1]]).map(p => `${p.m},${p.n}`));
    for (const p of [...left, ...right]) expect(ends.has(`${p.m},${p.n}`)).toBe(true);
    expect(left.map(p => `${p.m},${p.n}`)).toContain(`${shapeOf(K.tiling[f.leftRhombus]).left!.m},${shapeOf(K.tiling[f.leftRhombus]).left!.n}`);
    expect(right.map(p => `${p.m},${p.n}`)).toContain(`${shapeOf(K.tiling[f.rightRhombus]).right!.m},${shapeOf(K.tiling[f.rightRhombus]).right!.n}`);
  });
});

describe('the shear', () => {
  it('has positive determinant for every t in [0, 1] and maps e1, e2 to up and right', () => {
    for (let k = 0; k <= 1000; k++) expect(det2(shearMatrix(k / 1000))).toBeGreaterThan(0);
    const L = shearMatrix(1);
    const e1 = [Math.sqrt(3) / 2, 1 / 2], e2 = [Math.sqrt(3) / 2, -1 / 2];
    const ap = (v: number[]) => [L[0][0] * v[0] + L[0][1] * v[1], L[1][0] * v[0] + L[1][1] * v[1]];
    expect(ap(e1)[0]).toBeCloseTo(0); expect(ap(e1)[1]).toBeCloseTo(1);
    expect(ap(e2)[0]).toBeCloseTo(1); expect(ap(e2)[1]).toBeCloseTo(0);
  });
});
