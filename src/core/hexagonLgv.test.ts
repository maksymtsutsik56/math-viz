import { describe, expect, it } from 'vitest';
import { countPaths, isAcyclic, pathCountMatrix } from './dag';
import { detBareiss } from './determinant';
import { families, isIdentity } from './families';
import { isNonIntersecting } from './involution';
import {
  binomial, binomialMatrix, buildScene5Data, diagonalGap, hexagonGraph, macMahon, tilingCountByDet, uwOf,
} from './hexagonLgv';
import { strips } from './strips';
import { allHeightTables, coversExactly, hexagonTriangles } from './tiling';

describe('the graph G of the hexagon', () => {
  it('is acyclic, u + w grows by 1 along every edge, and A_k, B_k are where they should be', () => {
    for (let a = 1; a <= 4; a++) for (let b = 1; b <= 4; b++) for (let c = 1; c <= 4; c++) {
      const H = hexagonGraph(a, b, c);
      expect(isAcyclic(H.graph)).toBe(true);
      expect(H.graph.vertices).toHaveLength((b + c) * (a + c));
      for (const e of H.graph.edges) {
        const p = uwOf(e.from), q = uwOf(e.to);
        expect(q.u + q.w).toBe(p.u + p.w + 1);
      }
      H.sources.forEach((id, k) => { expect(uwOf(id)).toEqual({ u: 1 - (k + 1) + 0, w: k }); });
      H.sinks.forEach((id, k) => { expect(uwOf(id)).toEqual({ u: b - k, w: a + k }); });
    }
  });

  it('has path matrix M_km = C(a + b, b + k - m), zero when a step count is negative', () => {
    for (let a = 1; a <= 4; a++) for (let b = 1; b <= 4; b++) for (let c = 1; c <= 4; c++) {
      const H = hexagonGraph(a, b, c);
      expect(pathCountMatrix(H.graph, H.sources, H.sinks)).toEqual(binomialMatrix(a, b, c));
    }
    // a = b = 1, c = 3: B_3 = (-1, 3) lies left of A_1 = (0, 0)
    const H = hexagonGraph(1, 1, 3);
    expect(countPaths(H.graph, H.sources[0], H.sinks[2])).toBe(0n);
    expect(binomial(2, -1)).toBe(0n);
  });
});

describe('the diagonal argument and LGV on G', () => {
  it('a family with sigma != id has d(0) > 0, d(a + b) < 0, |d(s+1) - d(s)| <= 1, and a shared vertex where d = 0', () => {
    for (let a = 1; a <= 3; a++) for (let b = 1; b <= 3; b++) for (let c = 2; c <= 3; c++) {
      const H = hexagonGraph(a, b, c);
      for (const f of families(H.graph, H.sources, H.sinks)) {
        if (isIdentity(f.sigma)) continue;
        const i = f.sigma.findIndex((x, k) => f.sigma.slice(k + 1).some(y => y < x));
        const j = f.sigma.findIndex((y, k) => k > i && y < f.sigma[i]);
        const { d, zero, vertex } = diagonalGap(f, i, j, a, b);
        expect(d[0]).toBe(j - i);
        expect(d[a + b]).toBe(f.sigma[j] - f.sigma[i]);
        for (let s = 1; s < d.length; s++) expect(Math.abs(d[s] - d[s - 1])).toBeLessThanOrEqual(1);
        expect(d[zero]).toBe(0);
        expect(f.paths[i].includes(vertex) && f.paths[j].includes(vertex)).toBe(true);
        expect(isNonIntersecting(f)).toBe(false);
      }
    }
  });

  it('det M = number of non-intersecting families (all sigma = id) = number of tilings', () => {
    for (let a = 1; a <= 3; a++) for (let b = 1; b <= 3; b++) for (let c = 1; c <= 3; c++) {
      const H = hexagonGraph(a, b, c);
      const ni = [...families(H.graph, H.sources, H.sinks)].filter(isNonIntersecting);
      expect(ni.every(f => isIdentity(f.sigma))).toBe(true);
      const det = detBareiss(pathCountMatrix(H.graph, H.sources, H.sinks));
      expect(BigInt(ni.length)).toBe(det);
      expect(BigInt([...allHeightTables(a, b, c)].length)).toBe(det);
    }
  });

  it('the determinant equals MacMahon\'s product for a, b, c <= 6', () => {
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) {
      expect(tilingCountByDet(a, b, c)).toBe(macMahon(a, b, c));
    }
    expect(macMahon(3, 3, 3)).toBe(980n);
    expect(macMahon(4, 4, 4)).toBe(232848n);
  });
});

describe('the example of the diagonal argument', () => {
  it('d(s) matches the paths, and is 0 exactly where the two paths share a vertex on that diagonal', () => {
    const d = buildScene5Data();
    const { family, i, j, points } = d.crossing;
    expect(d.crossing.d).toHaveLength(d.a + d.b + 1);
    d.crossing.d.forEach((dv, s) => {
      const [pi, pj] = points[s];
      // the points really are the paths' points on the diagonal u + w = s
      expect(family.paths[i]).toContain(pi);
      expect(family.paths[j]).toContain(pj);
      expect(uwOf(pi).u + uwOf(pi).w).toBe(s);
      expect(uwOf(pj).u + uwOf(pj).w).toBe(s);
      expect(dv).toBe(uwOf(pi).u - uwOf(pj).u);
      // zero exactly at a shared vertex
      expect(dv === 0).toBe(pi === pj);
    });
    expect(d.crossing.d[d.crossing.zero]).toBe(0);
    expect(d.crossing.d.slice(0, d.crossing.zero).every(x => x > 0)).toBe(true);
    expect(d.crossing.vertex).toBe(points[d.crossing.zero][0]);
    expect(family.paths[j]).toContain(d.crossing.vertex);
  });
});

describe('scene 5 data', () => {
  it('2 x 2 x 2: M = [[6, 4], [4, 6]], det 20, a crossing family, and gallery families that force tilings', () => {
    const d = buildScene5Data();
    expect(d.M).toEqual([[6n, 4n], [4n, 6n]]);
    expect(d.det).toBe(20n);
    expect(d.nonIntersecting).toBe(20);
    expect(d.crossing.family.sigma).toEqual([1, 0]);
    expect(d.crossing.d[0]).toBeGreaterThan(0);
    expect(d.crossing.d[d.a + d.b]).toBeLessThan(0);
    expect(d.focus.paths).toHaveLength(Number(d.M[d.focus.k - 1][d.focus.m - 1]));
    expect(d.focus.right + d.focus.up).toBe(d.a + d.b);
    const all = hexagonTriangles(d.a, d.b, d.c);
    const keys = new Set<string>();
    for (const g of d.gallery) {
      expect(coversExactly(g.tiling, all)).toBe(true);
      const back = strips(g.tiling, d.a, d.b, d.c).map(s => s.points);
      expect(back).toEqual(g.lattice);
      keys.add(g.tiling.map(r => [...r.triangles].sort().join('+')).sort().join(' '));
    }
    expect(keys.size).toBe(d.gallery.length);
    for (const row of d.table) expect(row.det).toBe(row.product);
  });
});
