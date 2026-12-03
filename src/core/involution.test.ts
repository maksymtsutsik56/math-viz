import { describe, expect, it } from 'vitest';
import { detBareiss } from './determinant';
import { families, isFamilyOf, type Family } from './families';
import { isNonIntersecting, phi, sameFamily, swapTails, traceRule } from './involution';
import { buildScene1Data, buildScene3Data } from './lgvExample';
import { sign } from './permutations';

const s1 = buildScene1Data();
const all = [...families(s1.graph, s1.sources, s1.sinks)];
const s3 = buildScene3Data(s1);

describe('phi over all families of the graph', () => {
  it('produces families again', () => {
    for (const f of all) expect(isFamilyOf(s1.graph, s1.sources, s1.sinks, phi(f))).toBe(true);
  });

  it('is an involution: phi(phi(F)) = F for every family', () => {
    for (const f of all) expect(sameFamily(phi(phi(f)), f)).toBe(true);
  });

  it('flips the sign of every family with a shared vertex', () => {
    for (const f of all) if (!isNonIntersecting(f)) expect(sign(phi(f).sigma)).toBe(-sign(f.sigma));
  });

  it('fixes exactly the non-intersecting families', () => {
    for (const f of all) expect(sameFamily(phi(f), f)).toBe(isNonIntersecting(f));
  });

  it('keeps intersecting families intersecting', () => {
    for (const f of all) if (!isNonIntersecting(f)) expect(isNonIntersecting(phi(f))).toBe(false);
  });

  it('sum of sign over non-intersecting families equals det M (Bareiss)', () => {
    const ni = all.filter(isNonIntersecting).reduce((s, f) => s + BigInt(sign(f.sigma)), 0n);
    expect(ni).toBe(detBareiss(s1.M));
    expect(s3.niSignedSum).toBe(s3.det);
  });
});

describe('the rule on small cases', () => {
  const f: Family = { sigma: [0, 1], paths: [['a', 'x', 'b'], ['c', 'x', 'd']] };
  it('swaps tails after the shared vertex and composes sigma with (i j)', () => {
    expect(traceRule(f)).toMatchObject({ i: 0, v: 'x', j: 1 });
    expect(swapTails(f, 0, 1, 'x')).toEqual({ sigma: [1, 0], paths: [['a', 'x', 'd'], ['c', 'x', 'b']] });
  });
  it('counts a path through another path\'s source as intersecting', () => {
    const g: Family = { sigma: [0, 1], paths: [['a', 'c', 'b'], ['c', 'd']] };
    expect(isNonIntersecting(g)).toBe(false);
    expect(traceRule(g)).toMatchObject({ i: 0, v: 'c', j: 1 });
  });
});

describe('scene 3 data', () => {
  it('example A makes every line of the rule decisive', () => {
    const { before, trace, after, traceAfter } = s3.exampleA;
    expect(trace.sharing.length).toBeGreaterThan(1);    // line 1: another index would also qualify
    expect(trace.sharedOnPi.length).toBeGreaterThan(1); // line 2: "first along P_i" chooses v
    expect(trace.throughV.length).toBeGreaterThan(1);   // line 3: "smallest j" chooses j
    expect(sameFamily(after, phi(before))).toBe(true);
    expect([traceAfter.i, traceAfter.v, traceAfter.j]).toEqual([trace.i, trace.v, trace.j]);
    expect(sameFamily(phi(after), before)).toBe(true);
  });

  it('pairs every even intersecting family with an odd one, and the counts add up', () => {
    expect(s3.even.length).toBe(s3.odd.length);
    for (const f of s3.odd) expect(sign(f.sigma)).toBe(-1);
    const oddAll = all.filter(f => !isNonIntersecting(f) && sign(f.sigma) === -1);
    expect(oddAll.length).toBe(s3.odd.length);
    for (const f of oddAll) expect(s3.odd.some(g => sameFamily(f, g))).toBe(true);
    expect(s3.even.length + s3.odd.length + s3.nonIntersecting.length).toBe(all.length);
    expect(isNonIntersecting(s3.fixed)).toBe(true);
  });
});
