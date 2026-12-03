/**
 * Scene 2 of the LGV film: det M as a signed count of families (Leibniz formula).
 * Continues from the last frame of scene 1: graph on the left, full matrix on the right.
 */
import type { Scene2Data } from '../core/lgvExample';
import { tweener, type Chapter } from './timeline';
import type { View } from './view';

const GROUP = 'Scene 2 · The Leibniz formula';
export const SCENE2_CHAPTERS: readonly Chapter[] = [
  { label: 'formula', title: 'Formula', group: GROUP },
  { label: 'permutation', title: 'Permutation', group: GROUP },
  { label: 'sign', title: 'Sign', group: GROUP },
  { label: 'one-sigma', title: 'One σ', group: GROUP },
  { label: 'all-sigmas', title: 'All σ', group: GROUP },
  { label: 'total', title: 'Total', group: GROUP },
];

/** One sentence each; $...$ is typeset with KaTeX. Indices continue after scene 1's captions. */
export const SCENE2_CAPTIONS: readonly string[] = [
  String.raw`The sum runs over all $6$ permutations $\sigma$ of $\{1, 2, 3\}$.`,
  String.raw`$\sigma$ picks one cell in every row and column, and tells us from which source to which sink we build a path.`,
  String.raw`$\operatorname{sign}(\sigma) = +1$ if $\sigma$ is even and $-1$ if $\sigma$ is odd.`,
  String.raw`From each source $A_i$ there are $M_{i,\sigma(i)}$ paths to its sink $B_{\sigma(i)}$.`,
  String.raw`A family with this $\sigma$ is an independent choice of one path per source, so the number of such families is the product $M_{1,\sigma(1)} M_{2,\sigma(2)} M_{3,\sigma(3)}$.`,
  String.raw`Each permutation contributes its sign times its number of families, and a product of $0$ means there are no families with that $\sigma$.`,
  String.raw`The six contributions add up to $\det M$, so $\det M$ counts every family with $\operatorname{sign}(\sigma)$, including families whose paths share vertices.`,
];

/** Adds scene 2 starting at `start`; captions start at index `cap0`. Returns the end time. */
export function addScene2(tl: gsap.core.Timeline, view: View, s2: Scene2Data, start: number, cap0: number): number {
  const { tw, caption } = tweener(tl, view);
  const c = (k: number, at: number): void => caption(cap0 + k, at);

  // 1. the formula
  let t = start;
  tl.addLabel('formula', t);
  c(0, t);
  tw('formulaIn', 0, 1, t + 0.2, 0.9);

  // 2. sigma: one cell per row and column, sources paired with sinks
  t += 4.6;
  tl.addLabel('permutation', t);
  c(1, t);
  tw('permIn', 0, 1, t + 0.2, 0.8);
  tw('pairIn', 0, 1, t + 1.4, 1.0);

  // 3. sign
  t += 6.0;
  tl.addLabel('sign', t);
  c(2, t);
  tw('signIn', 0, 1, t + 0.3, 0.7);

  // 4. one sigma in detail
  t += 4.4;
  tl.addLabel('one-sigma', t);
  c(3, t);
  tw('srcPaths', 0, 3, t + 0.4, 3.6, 'none');
  tw('prodIn', 0, 1, t + 4.3, 0.7);
  let u = t + 5.8;
  c(4, u);
  tw('srcPathsAlpha', 1, 0, u + 0.4, 0.5);
  tw('famCntIn', 0, 1, u + 0.6, 0.4);
  const F = s2.flashFamilies.length;
  tw('famFlash', 0, F, u + 1.0, 0.95 * F, 'none');
  u += 1.0 + 0.95 * F + 2.6;

  // 5. all six permutations
  t = u;
  tl.addLabel('all-sigmas', t);
  c(5, t);
  tw('famCntIn', 1, 0, t, 0.4);
  tw('graphFade', 0, 1, t, 0.7);
  tw('tableIn', 0, s2.terms.length, t + 0.6, 0.45 * s2.terms.length, 'none');

  // 6. the total
  t += 0.6 + 0.45 * s2.terms.length + 3.4;
  tl.addLabel('total', t);
  c(6, t);
  tw('totalIn', 0, 1, t + 0.3, 0.8);
  tw('detIn', 0, 1, t + 1.2, 0.7);
  tw('finalIn', 0, 1, t + 2.2, 0.9);
  t += 2.2 + 0.9 + 4.5;
  tl.set({}, {}, t); // hold the final frame
  return t;
}
