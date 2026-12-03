/**
 * Families of paths: one path from each source A_i to the sink B_sigma(i),
 * for a permutation sigma. Paths in a family may share vertices.
 * Indices are 0-based here; the film shows them 1-based.
 */
import { enumeratePaths, isPathIn, type Dag, type Path, type VertexId } from './dag';
import { isPermutation, permutations, type Permutation } from './permutations';

export { isIdentity, isPermutation, permutations, type Permutation } from './permutations';

/** sigma[i] = j means P_i runs from A_i to B_j. */
export interface Family {
  readonly sigma: Permutation;
  readonly paths: readonly Path[];
}

function* cartesian<T>(lists: readonly (readonly T[])[]): Generator<T[]> {
  if (lists.length === 0) { yield []; return; }
  const [head, ...rest] = lists;
  for (const x of head) for (const tail of cartesian(rest)) yield [x, ...tail];
}

/** Every family of paths for the given sources and sinks. */
export function* families(g: Dag, sources: readonly VertexId[], sinks: readonly VertexId[]): Generator<Family> {
  if (sources.length !== sinks.length) throw new Error('need as many sinks as sources');
  const lists = sources.map(a => sinks.map(b => enumeratePaths(g, a, b)));
  for (const sigma of permutations(sources.length)) {
    for (const paths of cartesian(sigma.map((j, i) => lists[i][j]))) yield { sigma, paths };
  }
}

export function isFamilyOf(g: Dag, sources: readonly VertexId[], sinks: readonly VertexId[], f: Family): boolean {
  const n = sources.length;
  return (
    sinks.length === n &&
    f.paths.length === n &&
    isPermutation(f.sigma, n) &&
    f.paths.every((p, i) => isPathIn(g, p) && p[0] === sources[i] && p[p.length - 1] === sinks[f.sigma[i]])
  );
}

/** Vertices that lie on at least two of the given paths, in order of first appearance. */
export function sharedVertices(paths: readonly Path[]): VertexId[] {
  const count = new Map<VertexId, number>();
  for (const p of paths) for (const v of new Set(p)) count.set(v, (count.get(v) ?? 0) + 1);
  return [...count].filter(([, c]) => c >= 2).map(([v]) => v);
}
