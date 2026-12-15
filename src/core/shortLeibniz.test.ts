import { describe, expect, it } from 'vitest';
import { buildScene1Data } from './lgvExample';
import { permutations } from './permutations';
import { shortSigma } from './shortLeibniz';

describe('shortSigma', () => {
  const s1 = buildScene1Data();

  it('gives sign times product summing to det M = 5 over all permutations', () => {
    const total = permutations(3).map(s => shortSigma(s1, s)).reduce((acc, t) => acc + t.sign * t.product, 0);
    expect(total).toBe(5);
  });

  it('takes the factors from M and the representative paths from the right source to the right sink', () => {
    const t = shortSigma(s1, [1, 0, 2]);
    expect(t.sign).toBe(-1);
    expect(t.factors).toEqual([2, 1, 4]);
    expect(t.product).toBe(8);
    t.paths.forEach((p, i) => {
      expect(p[0]).toBe(s1.sources[i]);
      expect(p[p.length - 1]).toBe(s1.sinks[t.sigma[i]]);
    });
  });

  it('picks a non-intersecting family for the identity', () => {
    const t = shortSigma(s1, [0, 1, 2]);
    const all = t.paths.flatMap(p => p.map(String));
    expect(new Set(all).size).toBe(all.length);
  });
});
