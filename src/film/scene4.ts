/**
 * Scene 4 of the film: the lattice behind the tiling, strips, the bijection with lattice
 * paths (tiling -> paths, then paths -> tiling), and a short shear to Z^2.
 * Continues from the last frame of scene 3 (the LGV lemma).
 * The lattice and the basis e1, e2 are introduced here for the first time.
 */
import type { Scene4Data } from '../core/stripsExample';
import { tweener, type Chapter } from './timeline';
import type { View } from './view';

const GROUP = 'Scene 4 · Strips and paths';
export const SCENE4_CHAPTERS: readonly Chapter[] = [
  { label: 'hidden-lattice', title: 'Hidden lattice', group: GROUP },
  { label: 'facts', title: 'Facts', group: GROUP },
  { label: 'local-rule', title: 'Local rule', group: GROUP },
  { label: 'strips', title: 'Strips', group: GROUP },
  { label: 'strip-properties', title: 'Strip properties', group: GROUP },
  { label: 'strips-are-paths', title: 'Paths', group: GROUP },
  // still images (reduced motion): the final frames of beats 1, 4 and 6 of the way back
  { label: 'way-back', title: 'Paths to tiling', group: GROUP, stills: ['way-back-beat1', 'way-back-beat4', 'way-back-beat6'] },
  { label: 'bijection', title: 'Bijection', group: GROUP },
  { label: 'shear', title: 'Shear', group: GROUP },
  { label: 'conclusion', title: 'Conclusion', group: GROUP },
];

/** One sentence each; $...$ is typeset with KaTeX. */
export const SCENE4_CAPTIONS: readonly string[] = [
  String.raw`The vertices of all the triangles form a lattice, the triangular lattice $\mathbb{Z}e_1 + \mathbb{Z}e_2$.`,
  String.raw`Here $e_1$ and $e_2$ are the unit vectors along the two non-vertical side directions of the hexagon, both pointing to the right, $60^\circ$ apart.`,
  String.raw`Every unit triangle has exactly one vertical edge, because its three edges point in the three lattice directions.`,
  String.raw`Two triangles glued along their vertical edge form a horizontal rhombus, and that edge is its inner diagonal.`,
  String.raw`Every other rhombus is vertical, an up-rhombus or a down-rhombus, with two opposite vertical sides one column apart.`,
  String.raw`At a vertical edge $e$ inside the hexagon there is either a horizontal rhombus across it, or exactly one vertical rhombus on its left and exactly one on its right.`,
  String.raw`On the left side of the hexagon, each vertical edge has exactly one vertical rhombus on its right, since the triangle beyond it lies outside.`,
  String.raw`From each vertical edge on the left side a strip grows: it enters a vertical rhombus through one vertical side and leaves through the other.`,
  String.raw`A strip never gets stuck: by the local rule there is always exactly one next rhombus.`,
  String.raw`Every step moves exactly one column to the right, so a strip never turns back and reaches the right side after exactly $a + b$ rhombi.`,
  String.raw`A strip is determined by any one of its vertical edges, in both directions, so two different strips share no vertical edge and no rhombus.`,
  String.raw`Every vertical rhombus lies on exactly one strip: follow it to the left side.`,
  String.raw`All the remaining rhombi are horizontal.`,
  String.raw`Represent each vertical edge by its lower endpoint: an up-rhombus becomes a step $+e_1$ and a down-rhombus a step $+e_2$.`,
  String.raw`Strips that share no vertical edge become paths that share no vertex.`,
  String.raw`So a tiling gives a family of paths from $A_k = A_1 + (k - 1)(e_1 - e_2)$ on the left side to $B_k = A_k + a\,e_1 + b\,e_2$ on the right side, $k = 1, \dots, c$.`,
  String.raw`Every step goes along the lattice, by $+e_1$ or $+e_2$, so each path makes exactly $a$ steps $+e_1$ and $b$ steps $+e_2$.`,
  String.raw`Conversely, take any family of paths $A_k \to B_k$ with steps $+e_1$ and $+e_2$ that share no vertex.`,
  String.raw`Two paths cannot change order without meeting: in each column a step changes the height gap between them by $-1$, $0$ or $+1$, and a gap of $0$ is a shared vertex.`,
  String.raw`Over each step of a path stands one vertical rhombus.`,
  String.raw`The strips keep the order of the paths, so they do not overlap, and they stay inside the hexagon.`,
  String.raw`This triangle is not in a vertical rhombus — those are all already here.`,
  String.raw`So it forms a rhombus with the triangle across its vertical edge.`,
  String.raw`If the triangle across this edge were in a strip, that strip would pass through this edge and cover our triangle too — so it is uncovered as well.`,
  String.raw`It exists: every edge on the left and right sides belongs to a strip, so this edge is not on the boundary.`,
  String.raw`No other choice: the horizontal rhombus is forced.`,
  String.raw`The paths determine the whole tiling.`,
  String.raw`The strips of this tiling are exactly the given paths, and the paths of a tiling force that tiling back, so the two maps are inverse to each other.`,
  String.raw`Let's shear the picture a bit for convenience: $M(t) = (1 - t)\,I + t\,L$ with $L(e_1) = (0, 1)$ and $L(e_2) = (1, 0)$ turns the triangular lattice into $\mathbb{Z}^2$.`,
  String.raw`Steps $+e_1$ become steps up, steps $+e_2$ become steps right, and the horizontal rhombi become unit squares.`,
  String.raw`The sources become $A_k = (1 - k,\ k - 1)$ and the sinks $B_k = (b + 1 - k,\ a + k - 1)$, for $k = 1, \dots, c$.`,
  String.raw`The number of tilings equals the number of families of vertex-disjoint up/right lattice paths $A_k \to B_k$, $k = 1, \dots, c$.`,
];

/** Adds scene 4 starting at `start`; captions start at index `cap0`. Returns the end time. */
export function addScene4(tl: gsap.core.Timeline, view: View, d: Scene4Data, start: number, cap0: number): number {
  const { tw, caption } = tweener(tl, view);
  const c = (k: number, at: number): void => caption(cap0 + 2 + k, at); // k counts from the facts; 0 and 1 are the lattice
  const cLat = (k: number, at: number): void => caption(cap0 + k, at);
  let u: number;
  const steps = d.a + d.b;
  const C = d.strips.length;

  // 0. the lattice behind the tiling (clear scene 3 first)
  let t = start;
  tl.addLabel('hidden-lattice', t);
  cLat(0, t);
  for (const p of ['boardIn', 'sumIn', 'matIn', 'detIn', 'lemmaIn'] as const) tw(p, 1, 0, t, 0.6);
  tw('s4In', 0, 1, t + 0.4, 0.8);
  tw('s4Lat', 0, 1, t + 1.6, 0.8);
  tw('s4Pts', 0, 1, t + 1.8, 1.0);
  cLat(1, t + 5.4);
  tw('s4Basis', 0, 1, t + 5.5, 0.7);
  t += 11.5;

  // 1. two facts: one vertical edge per triangle, the three kinds of rhombi
  tl.addLabel('facts', t);
  c(0, t);
  tw('s4Pts', 1, 0, t, 0.5);
  tw('s4Basis', 1, 0, t, 0.5);
  tw('factTri', 0, 1, t + 0.6, 0.6);
  c(1, t + 4.6);
  tw('kindsIn', 0, 1, t + 4.7, 0.6);
  c(2, t + 8.4);
  tw('kindsIn', 1, 3, t + 8.5, 1.2, 'none');
  t += 13.0;

  // 2. the local rule
  tl.addLabel('local-rule', t);
  c(3, t);
  tw('kindsOut', 0, 1, t, 0.5);
  tw('dimAll', 0, 1, t + 0.3, 0.6);
  tw('ruleEdge', 0, 1, t + 0.6, 0.6);
  c(4, t + 5.4);
  t += 10.0;

  // 3. growing the strips
  tl.addLabel('strips', t);
  c(5, t);
  tw('ruleEdge', 1, 0, t, 0.4);
  tw('grow', 0, 0.5, t + 0.6, 1.0, 'none');
  c(6, t + 3.0);
  tw('grow', 0.5, steps, t + 3.0, (steps - 0.5) * 1.0, 'none');
  u = t + 3.0 + (steps - 0.5) * 1.0 + 0.6;
  c(7, u);
  tw('colGuides', 0, 1, u, 0.5);
  if (C > 1) tw('grow', steps, C * steps, u + 0.6, (C - 1) * steps * 0.9, 'none');
  u += 0.6 + (C - 1) * steps * 0.9 + 2.4;

  // 4. why strips behave well
  t = u;
  tl.addLabel('strip-properties', t);
  c(8, t);
  tw('colGuides', 1, 0, t, 0.4);
  tw('stripEdges', 0, 1, t + 0.3, 0.6);
  c(9, t + 5.0);
  tw('stripEdges', 1, 0, t + 5.0, 0.4);
  tw('vertCheck', 0, 1, t + 5.2, 0.6);
  c(10, t + 9.4);
  tw('vertCheck', 1, 0, t + 9.4, 0.4);
  tw('horizCheck', 0, 1, t + 9.6, 0.6);
  t += 13.4;

  // 5. tiling -> paths: strips become paths through the lower endpoints
  tl.addLabel('strips-are-paths', t);
  c(11, t);
  tw('horizCheck', 1, 0, t, 0.4);
  tw('dimAll', 1, 0, t, 0.6);
  tw('rhFade', 0, 1, t + 0.2, 0.8);
  tw('toDots', 0, 1, t + 0.8, 1.4);
  c(12, t + 5.0);
  c(13, t + 8.6);
  tw('abLabels', 0, 1, t + 8.8, 0.6);
  c(14, t + 14.6);
  tw('ruleArrows', 0, 1, t + 14.7, 0.6);
  t += 20.0;

  // 6. paths -> tiling: clear everything, draw another family, grow its strips, force the rest
  // the way back, beat by beat; a still image (reduced motion) ends beats 1, 4 and 6
  const stillAt = (name: string, at: number): void => { tl.addLabel(name, at - 0.001); };
  tl.addLabel('way-back', t);
  c(15, t);
  tw('clearAll', 0, 1, t + 0.2, 0.9);
  tw('draw2', 0, steps, t + 1.4, steps * 0.6, 'none');
  u = t + 1.4 + steps * 0.6 + 2.2;
  c(16, u);
  tw('ruleArrows', 1, 0, u, 0.4);
  tw('colGuides', 0, 1, u + 0.2, 0.5);
  u += 7.4;
  // beat 1: strips grow over the paths
  c(17, u);
  tw('colGuides', 1, 0, u, 0.4);
  tw('grow2', 0, steps, u + 0.4, steps * 0.7, 'none');
  u += 0.4 + steps * 0.7 + 2.4;
  stillAt('way-back-beat1', u);
  c(18, u);                                  // the strips keep the order of the paths and stay inside
  tw('boundIn', 0, 1, u + 0.2, 0.6);
  u += 9.0;
  // beat 2: one uncovered triangle and its vertical edge
  c(19, u);
  tw('boundIn', 1, 0, u, 0.4);
  tw('wbTri', 0, 1, u + 0.3, 0.6);
  u += 5.5;
  // beat 3: its partner across the vertical edge
  c(20, u);
  tw('wbPartner', 0, 1, u + 0.3, 0.6);
  u += 5.0;
  // beat 4a: the partner is uncovered — a strip through the edge would cover our triangle too
  c(21, u);
  tw('wbPhantom', 0, 1, u + 0.3, 0.7);
  tw('wbCross', 0, 1, u + 3.0, 0.5);
  u += 8.0;
  // beat 4b: the partner exists — the sides consist of strip edges, so the edge is inside
  c(22, u);
  tw('wbPhantom', 1, 0, u, 0.4);
  tw('wbSides', 0, 1, u + 0.3, 0.6);
  u += 8.0;
  stillAt('way-back-beat4', u);
  // beat 5: the two triangles merge into the forced horizontal rhombus
  c(23, u);
  tw('wbSides', 1, 0, u, 0.4);
  tw('wbMerge', 0, 1, u + 0.4, 1.0);
  u += 5.0;
  // beat 6: all remaining pairs merge at once
  c(24, u);
  tw('refill2', 0, 1, u + 0.4, 1.2);
  t = u + 0.4 + 1.2 + 3.5;
  stillAt('way-back-beat6', t);

  // 7. the two maps are inverse: a bijection
  tl.addLabel('bijection', t);
  c(25, t);
  tw('conclIn', 0, 1, t + 0.3, 0.8);
  t += 9.0;

  // 8. a short shear to Z^2, for convenience
  tl.addLabel('shear', t);
  c(26, t);
  tw('conclIn', 1, 0, t, 0.5);
  tw('shearT', 0, 1, t + 0.6, 3.6, 'power1.inOut');
  c(27, t + 5.0);
  c(28, t + 9.0);
  t += 13.6;

  // 9. conclusion
  tl.addLabel('conclusion', t);
  c(29, t);
  tw('concl2In', 0, 1, t + 0.3, 0.8);
  t += 0.3 + 0.8 + 6.0;
  tl.set({}, {}, t);
  return t;
}
