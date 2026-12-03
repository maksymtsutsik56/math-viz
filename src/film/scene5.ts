/**
 * Scene 5 of the film: the LGV lemma applied to the hexagon. The graph G on the lattice
 * points (right after the shear of scene 4), why only sigma = id can be non-intersecting,
 * det M = number of tilings, the binomial entries, the 2 x 2 x 2 example, and the answer.
 */
import type { Scene5Data } from '../core/hexagonLgv';
import { tweener, type Chapter } from './timeline';
import type { View } from './view';

const GROUP = 'Scene 5 · Counting with LGV';
export const SCENE5_CHAPTERS: readonly Chapter[] = [
  { label: 'graph-g', title: 'The graph', group: GROUP },
  // still image (reduced motion): the captions of the definition, the four hypotheses, the theorem and the conclusion
  { label: 'only-identity', title: 'Only σ = id', group: GROUP, stillCaptions: [4, 6, 7, 8, 9, 10, 11] },
  { label: 'lgv-count', title: 'LGV counts', group: GROUP },
  { label: 'entries', title: 'Entries', group: GROUP },
  { label: 'example', title: 'Example', group: GROUP },
  { label: 'answer', title: 'Answer', group: GROUP },
];

/** One sentence each; $...$ is typeset with KaTeX. Numbers come from the data. */
export function scene5Captions(d: Scene5Data): string[] {
  const M = d.M.map(r => r.map(String));
  const matrix = String.raw`\begin{pmatrix} ${M.map(r => r.join(' & ')).join(String.raw` \\ `)} \end{pmatrix}`;
  const detText = d.c === 2 ? `${M[0][0]} \\cdot ${M[1][1]} - ${M[0][1]} \\cdot ${M[1][0]} = ${d.det}` : String(d.det);
  const { crossing: x } = d;
  return [
    String.raw`Let $G$ be the graph on the integer points of the rectangle $[1 - c,\ b] \times [0,\ a + c - 1]$, with edges one step right or one step up.`,
    String.raw`$G$ has no cycles: $u + w$ increases by $1$ along every edge.`,
    String.raw`Its sources are $A_k = (1 - k,\ k - 1)$ and its sinks are $B_k = (b + 1 - k,\ a + k - 1)$, $k = 1, \dots, c$.`,
    String.raw`If $\sigma \neq \mathrm{id}$, some two paths must share a vertex: take $P_i$ and $P_j$ with $i < j$ and $\sigma(i) > \sigma(j)$; here $i = ${x.i + 1}$, $j = ${x.j + 1}$.`,
    String.raw`Let $d(s) = u(P_i) - u(P_j)$, where each path is taken at its point on the diagonal $u + w = s$.`,
    String.raw`Sweep the diagonal from $s = 0$ to $s = a + b$, one step at a time, and record $d(s)$.`,
    String.raw`$d(s)$ is defined for every $s$: $u + w$ grows by $1$ per step, so each path meets each diagonal exactly once.`,
    String.raw`$d$ is integer-valued.`,
    String.raw`$d$ changes by at most $1$ per step, since each step changes $u$ by $0$ or $1$.`,
    String.raw`$d(0) = j - i > 0$ because the sources are in order, and $d(a + b) = \sigma(j) - \sigma(i) < 0$ because the sinks are swapped.`,
    String.raw`By the discrete intermediate value theorem, $d(s) = 0$ for some $s$.`,
    String.raw`On one diagonal a point is determined by $u$, so both paths are at the same vertex.`,
    String.raw`Finishing the sweep shows the whole sign change of $d$, so only families with $\sigma = \mathrm{id}$ can be non-intersecting.`,
    String.raw`The LGV lemma: $\det M = \sum \operatorname{sign}(\sigma)$ over the non-intersecting families $(\sigma, P)$.`,
    String.raw`All of them have $\sigma = \mathrm{id}$ and sign $+1$, so $\det M$ is the number of non-intersecting families.`,
    String.raw`By the bijection of the previous scene these families correspond to the tilings, so $\det M$ is the number of tilings.`,
    String.raw`$M_{km}$ is the number of up/right paths from $A_k$ to $B_m$.`,
    String.raw`Such a path makes $b + k - m$ steps right and $a + m - k$ steps up, $a + b$ steps in total.`,
    String.raw`Choosing which of the $a + b$ steps go right gives $M_{km} = \binom{a + b}{b + k - m}$.`,
    String.raw`If $b + k - m < 0$ or $a + m - k < 0$ there is no such path, and the entry is $0$.`,
    String.raw`For $a = b = c = ${d.a}$: $M = ${matrix}$ and $\det M = ${detText}$.`,
    String.raw`Each of the $${d.nonIntersecting}$ non-intersecting families corresponds to a tiling; here are ${d.gallery.length} of them.`,
    String.raw`The number of rhombus tilings of the hexagon $a \times b \times c$ is $\det\big[\binom{a + b}{b + k - m}\big]_{k, m = 1}^{c}$.`,
    String.raw`For a few $(a, b, c)$ the determinant equals MacMahon's product $\prod_{i=1}^{a} \prod_{j=1}^{b} \frac{i + j + c - 1}{i + j - 1}$.`,
    String.raw`The product is a known evaluation of this determinant; it is not part of the LGV argument.`,
  ];
}

/** Adds scene 5 starting at `start`; captions start at index `cap0`. Returns the end time. */
export function addScene5(tl: gsap.core.Timeline, view: View, d: Scene5Data, start: number, cap0: number): number {
  const { tw, caption } = tweener(tl, view);
  const c = (k: number, at: number): void => caption(cap0 + k, at);
  const S = d.a + d.b;

  // 1. the graph G on the lattice points left by the shear
  let t = start;
  tl.addLabel('graph-g', t);
  c(0, t);
  tw('s4In', 1, 0, t, 0.9);
  tw('concl2In', 1, 0, t, 0.5);
  tw('s5In', 0, 1, t, 0.3);
  tw('s5Vert', 0, 1, t + 0.4, 1.4, 'none');
  tw('s5Edge', 0, 1, t + 1.6, 1.8, 'none');
  c(1, t + 6.0);
  tw('s5Diag', 0, 1, t + 6.1, 0.8);
  tw('s5DiagLab', 0, 1, t + 6.1, 0.8);
  c(2, t + 11.0);
  tw('s5Diag', 1, 0, t + 11.0, 0.4);
  tw('s5Ends', 0, 1, t + 11.2, 1.0);
  t += 16.0;

  // 2. only sigma = id can be non-intersecting: sweep the diagonals, d(s) changes sign, so it hits 0
  const z = d.crossing.zero;
  const step = (k: number, at: number): void => tw('s5Sweep', k - 1, k, at, 0.7);
  tl.addLabel('only-identity', t);
  c(3, t);                                   // claim; the family with P_i, P_j
  tw('s5DiagLab', 1, 0, t, 0.3);
  tw('s5Cross', 0, 1, t + 0.3, 2.0, 'none');
  c(4, t + 7.0);                             // definition of d(s)
  tw('s5Plot', 0, 1, t + 7.1, 0.6);
  c(5, t + 13.0);                            // the sweep starts at s = 0
  tw('s5Diag', 0, 1, t + 13.1, 0.6);
  tw('s5SweepIn', 0, 1, t + 13.4, 0.5);
  const h = [t + 19.0, t + 24.5, t + 29.5, t + 34.5]; // the four hypotheses, while sweeping up to just before the zero
  h.forEach((at, k) => c(6 + k, at));
  for (let k = 1; k < z; k++) step(k, h[0] + 0.6 + ((k - 1) * (h[3] - h[0])) / Math.max(1, z - 1));
  tw('s5EndHint', 0, 1, h[3] + 0.2, 0.6);
  c(10, t + 41.0);                           // discrete intermediate value theorem
  tw('s5IVT', 0, 1, t + 41.2, 0.6);
  c(11, t + 47.0);                           // pause at the first zero: the shared vertex
  step(z, t + 47.3);
  tw('s5Zero', 0, 1, t + 48.1, 0.6);
  let u = t + 56.0;
  c(12, u);                                  // finish the sweep
  for (let k = z + 1; k <= S; k++) step(k, u + 0.4 + 1.3 * (k - z - 1));
  t = u + 0.4 + 1.3 * Math.max(0, S - z - 1) + 5.0;

  // 3. LGV gives the count
  tl.addLabel('lgv-count', t);
  c(13, t);
  tw('s5CrossOut', 0, 1, t, 0.6);
  tw('s5Diag', 1, 0, t, 0.6);
  tw('s5Lemma', 0, 1, t + 0.4, 0.8);
  c(14, t + 6.5);
  tw('s5Lemma', 1, 0, t + 6.5, 0.4);
  tw('s5Lemma2', 0, 1, t + 6.7, 0.6);
  tw('s5NI', 0, 1, t + 6.7, 1.4, 'none');
  c(15, t + 13.0);
  tw('s5Lemma2', 1, 0, t + 13.0, 0.4);
  tw('s5Lemma3', 0, 1, t + 13.2, 0.6);
  t += 19.0;

  // 4. the entries
  tl.addLabel('entries', t);
  c(16, t);
  tw('s5Lemma3', 1, 0, t, 0.5);
  tw('s5NI', 1, 0, t, 0.5);
  tw('s5Mat', 0, 1, t + 0.3, 0.8);
  tw('s5Halo', 0, 1, t + 1.0, 0.6);
  c(17, t + 5.5);
  tw('s5Steps', 0, 2, t + 5.7, 2.4, 'none');
  c(18, t + 11.5);
  const N = d.focus.paths.length;
  tw('s5Count', 0, N, t + 11.7, 0.9 * N, 'none');
  u = t + 11.7 + 0.9 * N + 0.6;
  tw('s5Halo', 1, 0, u, 0.4);
  const rest = d.c * d.c - 1;
  tw('s5Fill', 0, rest, u + 0.2, 0.8 * rest, 'none');
  u += 0.2 + 0.8 * rest + 2.5;
  c(19, u);
  tw('s5ZeroNote', 0, 1, u + 0.2, 0.6);
  t = u + 8.5;

  // 5. the example 2 x 2 x 2
  tl.addLabel('example', t);
  c(20, t);
  tw('s5ZeroNote', 1, 0, t, 0.4);
  tw('s5Det', 0, 1, t + 0.4, 0.8);
  c(21, t + 6.5);
  tw('s5GraphOut', 0, 1, t + 6.5, 0.8);
  const G = d.gallery.length;
  tw('s5Gallery', 0, G, t + 7.5, 0.9 * G, 'none');
  t += 7.5 + 0.9 * G + 4.0;

  // 6. the answer
  tl.addLabel('answer', t);
  c(22, t);
  tw('s5GalOut', 0, 1, t, 0.6);
  tw('s5Answer', 0, 1, t + 0.5, 0.9);
  c(23, t + 6.0);
  const R = d.table.length;
  tw('s5Table', 0, R, t + 6.2, 0.5 * R, 'none');
  u = t + 6.2 + 0.5 * R + 5.0;
  c(24, u);
  t = u + 9.0;
  tl.set({}, {}, t);
  return t;
}
