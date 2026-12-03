/**
 * Directed graphs and directed paths. Pure math, no DOM.
 *
 * Vertices carry abstract layout coordinates (x, y) so that the drawing can be
 * derived from the same object, but nothing in this module depends on them.
 */

export type VertexId = string;

export interface Vertex {
  readonly id: VertexId;
  readonly x: number;
  readonly y: number;
}

export interface Edge {
  readonly from: VertexId;
  readonly to: VertexId;
}

export interface Dag {
  readonly vertices: readonly Vertex[];
  readonly edges: readonly Edge[];
}

/** A directed path written as its vertex sequence v0 -> v1 -> ... -> vk (k >= 0). */
export type Path = readonly VertexId[];

/** Out-neighbours of every vertex, in the order the edges are listed. */
export function successors(g: Dag): Map<VertexId, VertexId[]> {
  const succ = new Map<VertexId, VertexId[]>(g.vertices.map(v => [v.id, []]));
  for (const e of g.edges) {
    const list = succ.get(e.from);
    if (!list || !succ.has(e.to)) throw new Error(`edge ${e.from} -> ${e.to} uses an unknown vertex`);
    list.push(e.to);
  }
  return succ;
}

/** Kahn's algorithm. Returns null when the graph has a directed cycle. */
export function topologicalOrder(g: Dag): VertexId[] | null {
  const succ = successors(g);
  const indeg = new Map<VertexId, number>(g.vertices.map(v => [v.id, 0]));
  for (const e of g.edges) indeg.set(e.to, indeg.get(e.to)! + 1);
  const order = g.vertices.filter(v => indeg.get(v.id) === 0).map(v => v.id);
  for (let k = 0; k < order.length; k++) {
    for (const w of succ.get(order[k])!) {
      const d = indeg.get(w)! - 1;
      indeg.set(w, d);
      if (d === 0) order.push(w);
    }
  }
  return order.length === g.vertices.length ? order : null;
}

export const isAcyclic = (g: Dag): boolean => topologicalOrder(g) !== null;

function requireOrder(g: Dag): VertexId[] {
  const order = topologicalOrder(g);
  if (!order) throw new Error('the graph has a directed cycle');
  return order;
}

/**
 * Number of directed paths from `from` to every vertex, by dynamic programming
 * over a topological order. The empty path counts, so the entry for `from` is 1.
 */
export function pathCountsFrom(g: Dag, from: VertexId): Map<VertexId, bigint> {
  const succ = successors(g);
  if (!succ.has(from)) throw new Error(`unknown vertex ${from}`);
  const ways = new Map<VertexId, bigint>(g.vertices.map(v => [v.id, 0n]));
  ways.set(from, 1n);
  for (const v of requireOrder(g)) {
    const w = ways.get(v)!;
    if (w === 0n) continue;
    for (const u of succ.get(v)!) ways.set(u, ways.get(u)! + w);
  }
  return ways;
}

export function countPaths(g: Dag, from: VertexId, to: VertexId): bigint {
  const n = pathCountsFrom(g, from).get(to);
  if (n === undefined) throw new Error(`unknown vertex ${to}`);
  return n;
}

/** M[i][j] = number of directed paths from sources[i] to sinks[j]. */
export function pathCountMatrix(g: Dag, sources: readonly VertexId[], sinks: readonly VertexId[]): bigint[][] {
  return sources.map(a => {
    const ways = pathCountsFrom(g, a);
    return sinks.map(b => {
      const n = ways.get(b);
      if (n === undefined) throw new Error(`unknown vertex ${b}`);
      return n;
    });
  });
}

/** Every directed path from `from` to `to`, listed by depth-first search (brute force). */
export function enumeratePaths(g: Dag, from: VertexId, to: VertexId): Path[] {
  requireOrder(g);
  const succ = successors(g);
  if (!succ.has(from) || !succ.has(to)) throw new Error(`unknown vertex ${from} or ${to}`);
  const out: Path[] = [];
  const stack: VertexId[] = [];
  const walk = (v: VertexId): void => {
    stack.push(v);
    if (v === to) out.push([...stack]); // in a DAG a path cannot come back to `to`
    else for (const u of succ.get(v)!) walk(u);
    stack.pop();
  };
  walk(from);
  return out;
}

/** True when p is a non-empty vertex sequence in which every consecutive pair is an edge of g. */
export function isPathIn(g: Dag, p: Path): boolean {
  if (p.length === 0) return false;
  const succ = successors(g);
  if (!p.every(v => succ.has(v))) return false;
  for (let k = 1; k < p.length; k++) if (!succ.get(p[k - 1])!.includes(p[k])) return false;
  return true;
}
