import { describe, expect, it } from 'vitest';
import { countPaths, enumeratePaths, isAcyclic, isPathIn, type Path } from './dag';
import { families, isFamilyOf, isIdentity, permutations } from './families';
import { buildScene1Data, LGV_GRAPH, LGV_SINKS, LGV_SOURCES } from './lgvExample';

const data = buildScene1Data();
const g = LGV_GRAPH;
const pos = new Map(g.vertices.map(v => [v.id, v]));

/** Independent brute force: extend vertex sequences one edge at a time, scanning the raw edge list. */
function bruteForcePaths(from: string, to: string): Path[] {
  const out: Path[] = [];
  const grow = (seq: string[]): void => {
    const last = seq[seq.length - 1];
    if (last === to) { out.push(seq); return; }
    for (const v of g.vertices) if (g.edges.some(e => e.from === last && e.to === v.id)) grow([...seq, v.id]);
  };
  grow([from]);
  return out;
}

describe('the LGV example graph', () => {
  it('is a small DAG whose edges all point to the right', () => {
    expect(isAcyclic(g)).toBe(true);
    expect(g.vertices.length).toBeGreaterThanOrEqual(10);
    expect(g.vertices.length).toBeLessThanOrEqual(16);
    for (const e of g.edges) expect(pos.get(e.to)!.x).toBeGreaterThan(pos.get(e.from)!.x);
  });

  it('has three distinct sources and sinks that are chosen, not forced by the graph', () => {
    expect(new Set([...LGV_SOURCES, ...LGV_SINKS]).size).toBe(6);
    // some source has an incoming edge, some sink has an outgoing edge
    expect(g.edges.some(e => LGV_SOURCES.includes(e.to))).toBe(true);
    expect(g.edges.some(e => LGV_SINKS.includes(e.from))).toBe(true);
  });
});

describe('the matrix M', () => {
  it('matches brute-force path enumeration in every entry', () => {
    LGV_SOURCES.forEach((a, i) => LGV_SINKS.forEach((b, j) => {
      const brute = bruteForcePaths(a, b);
      expect(data.M[i][j]).toBe(BigInt(brute.length));
      expect(data.M[i][j]).toBe(countPaths(g, a, b));
      expect(data.paths[i][j]).toHaveLength(brute.length);
      expect(new Set(data.paths[i][j].map(p => p.join())).size).toBe(brute.length);
      expect(new Set(data.paths[i][j].map(p => p.join()))).toEqual(new Set(brute.map(p => p.join())));
      for (const p of data.paths[i][j]) {
        expect(isPathIn(g, p)).toBe(true);
        expect(p[0]).toBe(a);
        expect(p[p.length - 1]).toBe(b);
      }
    }));
  });

  it('is readable but not trivial', () => {
    const flat = data.M.flat().map(Number);
    expect(Math.max(...flat)).toBeLessThanOrEqual(6);
    expect(Math.min(...flat)).toBeGreaterThanOrEqual(0);
    expect(new Set(flat).size).toBeGreaterThan(1);
    expect(data.M).toEqual([[2n, 2n, 1n], [1n, 2n, 1n], [1n, 3n, 4n]]);
  });

  it('has as many families as the sum over sigma of products of entries', () => {
    const all = [...families(g, LGV_SOURCES, LGV_SINKS)];
    const expected = permutations(3).reduce((s, sigma) => s + sigma.reduce((p, j, i) => p * data.M[i][j], 1n), 0n);
    expect(BigInt(all.length)).toBe(expected);
  });
});

describe('scene 1 choices', () => {
  it('example path is a directed path from a source to a sink', () => {
    const { i, j, path } = data.example;
    expect(isPathIn(g, path)).toBe(true);
    expect(path[0]).toBe(LGV_SOURCES[i]);
    expect(path[path.length - 1]).toBe(LGV_SINKS[j]);
    expect(enumeratePaths(g, path[0], path[path.length - 1]).map(p => p.join())).toContain(path.join());
  });

  it('example family is valid, uses a non-identity sigma and shares a vertex', () => {
    expect(isFamilyOf(g, LGV_SOURCES, LGV_SINKS, data.family)).toBe(true);
    expect(new Set(data.family.sigma).size).toBe(3); // every sink receives exactly one path
    expect(isIdentity(data.family.sigma)).toBe(false);
    expect(data.shared.length).toBeGreaterThan(0);
  });

  it('counts one entry slowly and fills the other eight', () => {
    expect(data.fillOrder).toHaveLength(8);
    expect(data.M[data.focus.i][data.focus.j]).toBe(4n);
  });
});
