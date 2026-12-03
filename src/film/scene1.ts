/**
 * Scene 1 of the LGV film: graph, sources, sinks, path, family, matrix.
 * The timeline tweens only the numeric view parameters (see view.ts).
 */
import type { Scene1Data } from '../core/lgvExample';
import { tweener, type Chapter } from './timeline';
import type { View } from './view';

const GROUP = 'Scene 1 · The setting';
export const SCENE1_CHAPTERS: readonly Chapter[] = [
  { label: 'graph', title: 'Graph', group: GROUP },
  { label: 'sources', title: 'Sources', group: GROUP },
  { label: 'sinks', title: 'Sinks', group: GROUP },
  { label: 'path', title: 'Path', group: GROUP },
  { label: 'family', title: 'Family', group: GROUP },
  { label: 'matrix', title: 'Matrix', group: GROUP },
];

/** One sentence each; $...$ is typeset with KaTeX. */
export const SCENE1_CAPTIONS: readonly string[] = [
  String.raw`A directed graph with no directed cycles.`,
  String.raw`We choose three vertices as sources $A_1, A_2, A_3$.`,
  String.raw`We choose three vertices as sinks $B_1, B_2, B_3$.`,
  String.raw`A directed path is a sequence of vertices $v_0 \to v_1 \to \cdots \to v_k$ in which every step $v_{t-1} \to v_t$ is an edge.`,
  String.raw`A family takes one path $P_i\colon A_i \to B_{\sigma(i)}$ from each source, where $\sigma$ is a permutation of $\{1, 2, 3\}$, so every sink receives exactly one path.`,
  String.raw`The paths of a family are allowed to share vertices.`,
  String.raw`$M_{ij}$ is the number of directed paths from $A_i$ to $B_j$.`,
  String.raw`The other entries of $M$ are counted the same way.`,
];

/** Adds scene 1 starting at `start`; its captions start at index `cap0`. Returns the time it ends. */
export function addScene1(tl: gsap.core.Timeline, view: View, data: Scene1Data, start: number, cap0: number): number {
  const { tw, caption: cap } = tweener(tl, view);
  const caption = (k: number, at: number): void => cap(cap0 + k, at);

  // 1. graph
  let t = start;
  if (cap0 > 0) caption(0, t);
  tl.addLabel('graph', t);
  tw('vertIn', 0, 1, t + 0.3, 1.5, 'power1.inOut');
  tw('edgeIn', 0, 1, t + 1.2, 2.6, 'power1.inOut');

  // 2. sources
  t = start + 5.6;
  tl.addLabel('sources', t);
  caption(1, t);
  tw('srcIn', 0, 1, t + 0.2, 1.3, 'power1.out');

  // 3. sinks
  t += 3.8;
  tl.addLabel('sinks', t);
  caption(2, t);
  tw('sinkIn', 0, 1, t + 0.2, 1.3, 'power1.out');

  // 4. path
  t += 3.8;
  tl.addLabel('path', t);
  caption(3, t);
  tw('exDraw', 0, 1, t + 0.5, 2.8, 'power1.inOut');

  // 5. family
  t += 6.6;
  tl.addLabel('family', t);
  caption(4, t);
  tw('exAlpha', 1, 0, t, 0.5);
  tw('fam1', 0, 1, t + 0.5, 1.5);
  tw('fam2', 0, 1, t + 1.1, 1.5);
  tw('fam3', 0, 1, t + 1.7, 1.5);
  tw('sigmaIn', 0, 1, t + 3.2, 0.6);
  caption(5, t + 6.4);

  // 6. matrix
  t += 9.4;
  tl.addLabel('matrix', t);
  caption(6, t + 0.6);
  tw('famAlpha', 1, 0, t, 0.5);
  tw('sigmaIn', 1, 0, t, 0.5);
  tw('graphShift', 0, 1, t + 0.4, 1.2);
  tw('matIn', 0, 1, t + 1.2, 0.8);
  let u = t + 2.3;
  tw('cntIn', 0, 1, u, 0.4);
  const m = Number(data.M[data.focus.i][data.focus.j]);
  tw('cntPath', 0, m, u + 0.5, 1.25 * m, 'none');
  u += 0.5 + 1.25 * m + 0.5;
  tw('cntFly', 0, 1, u, 1.0);
  u += 1.2;
  tw('cntIn', 1, 0, u, 0.4);
  caption(7, u + 0.2);
  const rest = data.fillOrder.length;
  tw('fill', 0, rest, u + 0.4, 0.75 * rest, 'none');
  u += 0.4 + 0.75 * rest + 3.0;
  tl.set({}, {}, u); // hold the final frame

  return u;
}
