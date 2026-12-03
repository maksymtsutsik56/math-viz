/**
 * Scene 0 of the film: the rhombus tiling problem (statement only).
 * The plane cut into triangles, hexagon a x b x c, rhombi, a tiling, many tilings, the question.
 * No lattice and no basis are named here; the lattice is introduced in the strips scene.
 */
import type { Scene0Data } from '../core/tilingExample';
import { tweener, type Chapter } from './timeline';
import type { View } from './view';

const GROUP = 'Scene 0 · The problem';
export const SCENE0_CHAPTERS: readonly Chapter[] = [
  { label: 'triangles', title: 'Triangles', group: GROUP },
  { label: 'hexagon', title: 'Hexagon', group: GROUP },
  { label: 'rhombus', title: 'Rhombus', group: GROUP },
  { label: 'tiling', title: 'Tiling', group: GROUP },
  { label: 'many-tilings', title: 'Many tilings', group: GROUP },
  { label: 'question', title: 'Question', group: GROUP },
];

/** One sentence each; $...$ is typeset with KaTeX. */
export function scene0Captions(d: Scene0Data): string[] {
  return [
    String.raw`Cut the plane into equal equilateral triangles.`,
    String.raw`A hexagon with $120^\circ$ angles and sides $a, b, c, a, b, c$ along the edges of the triangles; here $a = b = c = ${d.a}$.`,
    String.raw`Two triangles that share an edge form a rhombus.`,
    String.raw`There are three orientations, one for each direction of the shared edge, and each gets its own colour.`,
    String.raw`A tiling covers the hexagon with rhombi, with no gaps and no overlaps: it splits all its triangles into adjacent pairs.`,
    String.raw`The same hexagon has many different tilings.`,
    String.raw`How many rhombus tilings does the hexagon $a \times b \times c$ have?`,
  ];
}

/** Adds scene 0 at time 0 and returns the time it ends; scene 0 fades out as the next scene starts. */
export function addScene0(tl: gsap.core.Timeline, view: View, d: Scene0Data): number {
  const { tw, caption } = tweener(tl, view);

  // 1. the plane cut into triangles: vertices, then the lines through them
  let t = 0;
  tl.addLabel('triangles', t);
  tw('latPts', 0, 1, t + 0.3, 1.8, 'power1.inOut');
  tw('latLines', 0, 3, t + 2.2, 3.0, 'none');

  // 2. hexagon
  t += 7.0;
  tl.addLabel('hexagon', t);
  caption(1, t);
  tw('latDim', 0, 1, t, 0.6);
  tw('hexIn', 0, 1, t + 0.3, 1.8, 'power1.inOut');
  tw('triIn', 0, 1, t + 1.8, 0.8);
  tw('sideIn', 0, 1, t + 2.2, 0.6);

  // 3. rhombus
  t += 6.4;
  tl.addLabel('rhombus', t);
  caption(2, t);
  tw('rhPair', 0, 1, t + 0.2, 0.6);
  tw('rhMerge', 0, 1, t + 1.4, 0.9);
  caption(3, t + 3.8);
  tw('rhPair', 1, 3, t + 3.9, 1.0, 'none');
  tw('rhMerge', 1, 3, t + 5.0, 1.4, 'none');

  // 4. one tiling, built pair by pair
  t += 9.4;
  tl.addLabel('tiling', t);
  caption(4, t);
  const R = d.tilings[0].length;
  tw('build', 0, R, t + 0.5, 0.42 * R, 'none');

  // 5. many tilings: the picture is replaced instantly by another tiling, a few times
  t += 0.5 + 0.42 * R + 3.0;
  tl.addLabel('many-tilings', t);
  caption(5, t);
  for (let k = 1; k < d.tilings.length; k++) tw('shown', k - 1, k, t + 0.4 + 1.1 * k, 0.001, 'none');
  t += 0.4 + 1.1 * d.tilings.length + 1.8;

  // 6. the question
  tl.addLabel('question', t);
  caption(6, t);
  tw('qIn', 0, 1, t + 0.3, 0.8);
  t += 0.3 + 0.8 + 5.0;

  tw('s0Out', 0, 1, t, 0.8); // fades while the next scene begins
  return t;
}
