/**
 * The concrete graph used by the LGV film, and the data scene 1 shows.
 * Everything the film displays (path counts, the example path, the example
 * family) is computed here from the graph, never written by hand.
 */
import { enumeratePaths, pathCountMatrix, type Dag, type Edge, type Path, type Vertex, type VertexId } from './dag';
import { detBareiss, leibnizTerms, type LeibnizTerm } from './determinant';
import { families, isIdentity, sharedVertices, type Family } from './families';
import { isNonIntersecting, phi, traceRule, type RuleTrace } from './involution';
import { sign, type Permutation } from './permutations';

const cell = (c: number, r: number): VertexId => `c${c}r${r}`;

/**
 * A 4 x 4 grid with two corners removed (14 vertices). Every edge goes one column
 * to the right, either straight or diagonally, and no two diagonals cross, so the
 * drawing is planar. Two extra vertices sit outside: p feeds two of the sources and
 * q is fed by two of the sinks.
 */
function buildGraph(): Dag {
  const has = (c: number, r: number): boolean =>
    c >= 0 && c <= 3 && r >= 0 && r <= 3 && !(c === 0 && r === 3) && !(c === 3 && r === 0);

  const vertices: Vertex[] = [{ id: 'p', x: -1, y: 1.5 }];
  for (let c = 0; c <= 3; c++) for (let r = 0; r <= 3; r++) if (has(c, r)) vertices.push({ id: cell(c, r), x: c, y: r });
  vertices.push({ id: 'q', x: 4, y: 1.5 });

  const edges: Edge[] = [
    { from: 'p', to: cell(0, 1) },
    { from: 'p', to: cell(0, 2) },
  ];
  // (1,1) is reachable from all three sources and leads to all three sinks, so a family
  // can have all three paths through one vertex (scene 3 needs that for its example).
  const diagonals: [number, number, number, number][] = [
    [0, 0, 1, 1], [0, 2, 1, 1], [0, 2, 1, 3],
    [1, 1, 2, 2], [1, 2, 2, 3],
    [2, 0, 3, 1], [2, 1, 3, 2], [2, 2, 3, 3],
  ];
  for (let c = 0; c < 3; c++) {
    for (let r = 0; r <= 3; r++) {
      if (has(c, r) && has(c + 1, r)) edges.push({ from: cell(c, r), to: cell(c + 1, r) });
      for (const [c0, r0, c1, r1] of diagonals) if (c0 === c && r0 === r) edges.push({ from: cell(c0, r0), to: cell(c1, r1) });
    }
  }
  edges.push({ from: cell(3, 1), to: 'q' }, { from: cell(3, 2), to: 'q' });
  return { vertices, edges };
}

export const LGV_GRAPH: Dag = buildGraph();
/** A_1, A_2, A_3 */
export const LGV_SOURCES: readonly VertexId[] = [cell(0, 0), cell(0, 1), cell(0, 2)];
/** B_1, B_2, B_3 */
export const LGV_SINKS: readonly VertexId[] = [cell(3, 1), cell(3, 2), cell(3, 3)];

export interface CellRef {
  readonly i: number;
  readonly j: number;
}

export interface Scene1Data {
  readonly graph: Dag;
  readonly sources: readonly VertexId[];
  readonly sinks: readonly VertexId[];
  /** M[i][j] = number of directed paths A_i -> B_j. */
  readonly M: readonly (readonly bigint[])[];
  /** paths[i][j] = every directed path A_i -> B_j (brute-force enumeration). */
  readonly paths: readonly (readonly (readonly Path[])[])[];
  /** The single path drawn when "path" is defined. */
  readonly example: { readonly i: number; readonly j: number; readonly path: Path };
  /** The family drawn when "family" is defined, and the vertices its paths share. */
  readonly family: Family;
  readonly shared: readonly VertexId[];
  /** The matrix entry that is counted path by path; the others follow in fillOrder. */
  readonly focus: CellRef;
  readonly fillOrder: readonly CellRef[];
}

/** Lexicographic comparison of score tuples (smaller is better). */
function better(a: readonly number[], b: readonly number[]): boolean {
  for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return a[k] < b[k];
  return false;
}

export function buildScene1Data(
  graph: Dag = LGV_GRAPH,
  sources: readonly VertexId[] = LGV_SOURCES,
  sinks: readonly VertexId[] = LGV_SINKS,
): Scene1Data {
  const M = pathCountMatrix(graph, sources, sinks);
  const paths = sources.map(a => sinks.map(b => enumeratePaths(graph, a, b)));
  const yOf = new Map(graph.vertices.map(v => [v.id, v.y]));

  // Example path: the one that visits the most different heights, so the drawing bends visibly.
  let example: Scene1Data['example'] | null = null;
  let exScore: number[] = [];
  for (let i = 0; i < paths.length; i++) {
    for (let j = 0; j < paths[i].length; j++) {
      for (const path of paths[i][j]) {
        const score = [-new Set(path.map(v => yOf.get(v))).size, -path.length];
        if (!example || better(score, exScore)) { example = { i, j, path }; exScore = score; }
      }
    }
  }
  if (!example) throw new Error('no directed path from any source to any sink');

  // Example family: prefer a non-identity sigma, with paths that share at least one vertex (but few).
  let family: Family | null = null;
  let famScore: number[] = [];
  for (const f of families(graph, sources, sinks)) {
    const shared = sharedVertices(f.paths).length;
    const score = [shared === 0 ? 1 : 0, isIdentity(f.sigma) ? 1 : 0, shared];
    if (!family || better(score, famScore)) { family = f; famScore = score; }
  }
  if (!family) throw new Error('no family of paths exists for these sources and sinks');

  // Entry counted slowly: the largest one that is still easy to count by eye.
  let focus: CellRef = { i: 0, j: 0 };
  M.forEach((row, i) => row.forEach((m, j) => {
    if (m <= 6n && m > M[focus.i][focus.j]) focus = { i, j };
  }));
  const fillOrder: CellRef[] = [];
  M.forEach((row, i) => row.forEach((_, j) => { if (i !== focus.i || j !== focus.j) fillOrder.push({ i, j }); }));

  return { graph, sources, sinks, M, paths, example, family, shared: sharedVertices(family.paths), focus, fillOrder };
}

export interface Scene2Data {
  /** One Leibniz term per permutation, lexicographic order. */
  readonly terms: readonly LeibnizTerm[];
  /** det M by Bareiss elimination (independent of the Leibniz expansion). */
  readonly det: bigint;
  /** The permutation explained in detail, and its index in `terms`. */
  readonly focus: LeibnizTerm;
  readonly focusIndex: number;
  /** All families with the focus permutation (brute-force enumeration), and the ones flashed on screen. */
  readonly focusFamilies: readonly Family[];
  readonly flashFamilies: readonly Family[];
  /** Sum of sign(sigma) over every family (brute force); equals det M. */
  readonly signedFamilyCount: bigint;
}

const MAX_FLASHES = 6;

export function buildScene2Data(s1: Scene1Data): Scene2Data {
  const terms = leibnizTerms(s1.M);
  const det = detBareiss(s1.M);

  // Focus permutation: all three entries non-zero and not all 1; prefer a non-identity one, then more families.
  let focusIndex = -1;
  let best: number[] = [];
  terms.forEach((t, k) => {
    if (t.factors.some(f => f === 0n) || t.factors.every(f => f === 1n)) return;
    const score = [isIdentity(t.sigma) ? 1 : 0, -Number(t.product)];
    if (focusIndex < 0 || better(score, best)) { focusIndex = k; best = score; }
  });
  if (focusIndex < 0) throw new Error('no permutation with non-zero entries that are not all 1');
  const focus = terms[focusIndex];

  const all = [...families(s1.graph, s1.sources, s1.sinks)];
  const same = (a: Permutation, b: Permutation): boolean => a.every((j, i) => j === b[i]);
  const focusFamilies = all.filter(f => same(f.sigma, focus.sigma));
  const step = Math.max(1, focusFamilies.length / MAX_FLASHES);
  const flashFamilies = Array.from({ length: Math.min(MAX_FLASHES, focusFamilies.length) }, (_, k) => focusFamilies[Math.floor(k * step)]);
  const signedFamilyCount = all.reduce((s, f) => s + BigInt(sign(f.sigma)), 0n);

  return { terms, det, focus, focusIndex, focusFamilies, flashFamilies, signedFamilyCount };
}

export interface Scene3Data {
  /** Example A: before, the rule's trace, after, and the trace of the rule on the new family. */
  readonly exampleA: {
    readonly before: Family;
    readonly trace: RuleTrace;
    readonly after: Family;
    readonly traceAfter: RuleTrace;
  };
  /** A non-intersecting family: a fixed point of phi. */
  readonly fixed: Family;
  /** Families with a shared vertex, by sign; odd[k] = phi(even[k]). */
  readonly even: readonly Family[];
  readonly odd: readonly Family[];
  readonly nonIntersecting: readonly Family[];
  /** Sum of sign(sigma) over the non-intersecting families, and det M by Bareiss. */
  readonly niSignedSum: bigint;
  readonly det: bigint;
  /** How many non-intersecting families have sigma != id. */
  readonly niNonIdentity: number;
}

export function buildScene3Data(s1: Scene1Data): Scene3Data {
  const all = [...families(s1.graph, s1.sources, s1.sinks)];

  // Example A: P_i meets other paths at two or more vertices (so "first along P_i" matters)
  // and v lies on at least two other paths (so "smallest j" matters). Prefer i = 0, then few shared vertices.
  let exampleA: Scene3Data['exampleA'] | null = null;
  let exScore: number[] = [];
  for (const f of all) {
    const trace = traceRule(f);
    if (!trace || trace.sharedOnPi.length < 2 || trace.throughV.length < 2) continue;
    const totalShared = sharedVertices(f.paths).length;
    const score = [trace.i, totalShared, isIdentity(f.sigma) ? 1 : 0];
    if (!exampleA || better(score, exScore)) {
      const after = phi(f);
      exampleA = { before: f, trace, after, traceAfter: traceRule(after)! };
      exScore = score;
    }
  }
  if (!exampleA) throw new Error('no family where every line of the rule matters; adjust the graph');

  const nonIntersecting = all.filter(isNonIntersecting);
  if (nonIntersecting.length === 0) throw new Error('no non-intersecting family; adjust the graph');
  const fixed = nonIntersecting[0];

  const even = all.filter(f => !isNonIntersecting(f) && sign(f.sigma) === 1);
  const odd = even.map(phi);

  return {
    exampleA, fixed, even, odd, nonIntersecting,
    niSignedSum: nonIntersecting.reduce((s, f) => s + BigInt(sign(f.sigma)), 0n),
    det: detBareiss(s1.M),
    niNonIdentity: nonIntersecting.filter(f => !isIdentity(f.sigma)).length,
  };
}
