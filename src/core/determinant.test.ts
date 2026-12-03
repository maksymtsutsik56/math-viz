import { describe, expect, it } from 'vitest';
import { detBareiss, leibnizSum, leibnizTerms } from './determinant';
import { families } from './families';
import { buildScene1Data, buildScene2Data } from './lgvExample';
import { cycles, inversions, permutations, sign, transpositionCount } from './permutations';

const big = (rows: number[][]): bigint[][] => rows.map(r => r.map(BigInt));

describe('permutations', () => {
  it('computes cycles and sign; parity agrees with the inversion count', () => {
    expect(cycles([1, 0, 2])).toEqual([[0, 1], [2]]);
    expect(cycles([1, 2, 0])).toEqual([[0, 1, 2]]);
    expect(sign([0, 1, 2])).toBe(1);
    expect(sign([1, 0, 2])).toBe(-1);
    expect(sign([1, 2, 0])).toBe(1);
    expect(transpositionCount([2, 1, 0])).toBe(1);
    for (const n of [1, 2, 3, 4, 5]) {
      for (const s of permutations(n)) expect(sign(s)).toBe(inversions(s) % 2 === 0 ? 1 : -1);
    }
  });
});

describe('determinants', () => {
  it('Bareiss handles known matrices, including a zero pivot', () => {
    expect(detBareiss([])).toBe(1n);
    expect(detBareiss(big([[7]]))).toBe(7n);
    expect(detBareiss(big([[1, 2], [3, 4]]))).toBe(-2n);
    expect(detBareiss(big([[0, 1], [1, 0]]))).toBe(-1n);
    expect(detBareiss(big([[0, 2, 1], [1, 0, 0], [0, 0, 3]]))).toBe(-6n);
    expect(detBareiss(big([[1, 2, 3], [2, 4, 6], [1, 0, 1]]))).toBe(0n);
  });

  it('Leibniz expansion equals Bareiss on random integer matrices', () => {
    let seed = 7;
    const rnd = (): number => ((seed = (seed * 48271) % 2147483647) % 11) - 5;
    for (let trial = 0; trial < 200; trial++) {
      const n = 1 + (trial % 5);
      const a = Array.from({ length: n }, () => Array.from({ length: n }, () => BigInt(rnd())));
      expect(leibnizSum(a)).toBe(detBareiss(a));
    }
  });
});

describe('scene 2: det M as a signed count of families', () => {
  const s1 = buildScene1Data();
  const s2 = buildScene2Data(s1);

  it('sum over sigma of sign(sigma) * product equals det M (Bareiss)', () => {
    expect(s2.terms).toHaveLength(6);
    expect(s2.terms.reduce((s, t) => s + t.contribution, 0n)).toBe(detBareiss(s1.M));
    expect(s2.det).toBe(5n);
  });

  it('the same value is the sum of sign(sigma) over all families, by brute force', () => {
    let total = 0n;
    for (const f of families(s1.graph, s1.sources, s1.sinks)) total += BigInt(sign(f.sigma));
    expect(total).toBe(s2.det);
    expect(s2.signedFamilyCount).toBe(s2.det);
  });

  it('each product counts the families with that sigma', () => {
    const all = [...families(s1.graph, s1.sources, s1.sinks)];
    for (const t of leibnizTerms(s1.M)) {
      const n = all.filter(f => f.sigma.every((j, i) => j === t.sigma[i])).length;
      expect(BigInt(n)).toBe(t.product);
    }
  });

  it('picks a focus sigma with non-zero entries, not all 1, and flashes valid families', () => {
    const { focus } = s2;
    expect(focus.factors.every(f => f !== 0n)).toBe(true);
    expect(focus.factors.every(f => f === 1n)).toBe(false);
    expect(BigInt(s2.focusFamilies.length)).toBe(focus.product);
    expect(s2.flashFamilies.length).toBeGreaterThan(0);
    for (const f of s2.flashFamilies) expect(s2.focusFamilies).toContain(f);
  });
});
