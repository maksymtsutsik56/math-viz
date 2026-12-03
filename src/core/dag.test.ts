import { describe, expect, it } from 'vitest';
import { countPaths, enumeratePaths, isAcyclic, isPathIn, pathCountMatrix, topologicalOrder, type Dag } from './dag';
import { families, isFamilyOf, permutations, sharedVertices } from './families';

const V = (id: string, x = 0, y = 0) => ({ id, x, y });
const E = (from: string, to: string) => ({ from, to });

// s -> a -> t, s -> b -> t, a -> b : three paths from s to t
const diamond: Dag = {
  vertices: [V('s'), V('a'), V('b'), V('t')],
  edges: [E('s', 'a'), E('s', 'b'), E('a', 't'), E('b', 't'), E('a', 'b')],
};

describe('dag', () => {
  it('orders vertices topologically and detects cycles', () => {
    const order = topologicalOrder(diamond)!;
    expect(order.indexOf('s')).toBeLessThan(order.indexOf('a'));
    expect(order.indexOf('a')).toBeLessThan(order.indexOf('b'));
    expect(isAcyclic(diamond)).toBe(true);
    const cyc: Dag = { vertices: [V('x'), V('y')], edges: [E('x', 'y'), E('y', 'x')] };
    expect(isAcyclic(cyc)).toBe(false);
    expect(() => countPaths(cyc, 'x', 'y')).toThrow(/cycle/);
  });

  it('counts paths by dynamic programming and agrees with enumeration', () => {
    expect(countPaths(diamond, 's', 't')).toBe(3n);
    expect(enumeratePaths(diamond, 's', 't')).toEqual([
      ['s', 'a', 't'],
      ['s', 'a', 'b', 't'],
      ['s', 'b', 't'],
    ]);
    expect(countPaths(diamond, 't', 's')).toBe(0n);
    expect(countPaths(diamond, 'a', 'a')).toBe(1n); // the path of length 0
    expect(pathCountMatrix(diamond, ['s', 'a'], ['b', 't'])).toEqual([[2n, 3n], [1n, 2n]]);
  });

  it('recognises paths', () => {
    expect(isPathIn(diamond, ['s', 'a', 'b', 't'])).toBe(true);
    expect(isPathIn(diamond, ['s', 't'])).toBe(false);
    expect(isPathIn(diamond, [])).toBe(false);
  });
});

describe('families', () => {
  it('lists permutations lexicographically', () => {
    expect(permutations(3)).toEqual([[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]);
  });

  it('builds valid families and finds shared vertices', () => {
    const all = [...families(diamond, ['s', 'a'], ['b', 't'])];
    // sigma = id: 2 * 2 = 4 families, sigma = (1 0): 3 * 1 = 3 families
    expect(all).toHaveLength(7);
    for (const f of all) expect(isFamilyOf(diamond, ['s', 'a'], ['b', 't'], f)).toBe(true);
    expect(sharedVertices([['s', 'a', 't'], ['a', 'b']])).toEqual(['a']);
  });
});
