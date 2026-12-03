/**
 * The tail-swapping involution phi on families of paths (the heart of the LGV proof).
 *
 * For a family with at least one shared vertex:
 *   1. i = the smallest index such that P_i shares a vertex with another path;
 *   2. v = the first vertex along P_i that lies on another path;
 *   3. j = the smallest index j != i such that P_j passes through v;
 *   4. swap the parts of P_i and P_j after v.
 * A non-intersecting family is left unchanged. Indices are 0-based.
 */
import type { Path, VertexId } from './dag';
import type { Family } from './families';

/** Indices of the paths that pass through v. */
export const pathsThrough = (f: Family, v: VertexId): number[] =>
  f.paths.flatMap((p, k) => (p.includes(v) ? [k] : []));

const isShared = (f: Family, v: VertexId): boolean => pathsThrough(f, v).length > 1;

/** True when no two paths of the family share a vertex (sources and sinks included). */
export const isNonIntersecting = (f: Family): boolean => f.paths.every(p => !p.some(v => isShared(f, v)));

/** Everything the rule looks at, line by line. */
export interface RuleTrace {
  /** line 1: indices of all paths that share a vertex with another path, and the smallest of them */
  readonly sharing: readonly number[];
  readonly i: number;
  /** line 2: vertices of P_i lying on another path, in order along P_i; v is the first */
  readonly sharedOnPi: readonly VertexId[];
  readonly v: VertexId;
  /** line 3: indices other than i of paths through v (ascending); j is the first */
  readonly throughV: readonly number[];
  readonly j: number;
}

/** The rule applied to a family, or null when the family is non-intersecting. */
export function traceRule(f: Family): RuleTrace | null {
  const sharing = f.paths.flatMap((p, k) => (p.some(v => isShared(f, v)) ? [k] : []));
  if (sharing.length === 0) return null;
  const i = sharing[0];
  const sharedOnPi = f.paths[i].filter(v => isShared(f, v));
  const v = sharedOnPi[0];
  const throughV = pathsThrough(f, v).filter(k => k !== i);
  return { sharing, i, sharedOnPi, v, throughV, j: throughV[0] };
}

/** Swap the parts of P_i and P_j after their common vertex v; sigma becomes sigma o (i j). */
export function swapTails(f: Family, i: number, j: number, v: VertexId): Family {
  const a = f.paths[i].indexOf(v), b = f.paths[j].indexOf(v);
  if (a < 0 || b < 0) throw new Error(`v = ${v} is not on both paths`);
  const paths: Path[] = [...f.paths];
  paths[i] = [...f.paths[i].slice(0, a + 1), ...f.paths[j].slice(b + 1)];
  paths[j] = [...f.paths[j].slice(0, b + 1), ...f.paths[i].slice(a + 1)];
  const sigma = [...f.sigma];
  [sigma[i], sigma[j]] = [sigma[j], sigma[i]];
  return { sigma, paths };
}

export function phi(f: Family): Family {
  const t = traceRule(f);
  return t ? swapTails(f, t.i, t.j, t.v) : f;
}

export const sameFamily = (f: Family, g: Family): boolean =>
  f.paths.length === g.paths.length && f.paths.every((p, k) => p.length === g.paths[k].length && p.every((v, q) => v === g.paths[k][q]));
