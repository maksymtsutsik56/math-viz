/**
 * The short, visual film. Its text lives inside the window (no caption below);
 * the GSAP timeline animates only the numbers of ShortView, like the full film.
 * ShortView extends the full film's View, so the scene 1 renderer (graph, sources,
 * sinks, matrix) is reused as it is.
 */
import { gsap } from 'gsap';
import type { Scene1Data } from '../core/lgvExample';
import type { ShortSigma } from '../core/shortLeibniz';
import type { Scene0Data } from '../core/tilingExample';
import type { Chapter } from '../film/timeline';
import { initialView, type View } from '../film/view';

export interface ShortOwn {
  /** Hexagon outline drawn (0..1), rhombi of the three orientations appearing (0..3). */
  shHex: number;
  shRh: number;
  /** Tiling inside the hexagon: fade-in, then the index of the tiling shown (rounded down). */
  shTiling: number;
  shShown: number;
  /** The hexagon picture fading out (0..1) when the graph comes. */
  shOut: number;
  /** Leibniz part: example permutation k + fraction, visibility of the examples. */
  shCfg: number;
  shCfgIn: number;
  /** The term of the last example: its representative family fading (0..1), all paths per source (0..3), the two lines. */
  shTermSwap: number;
  shTermPaths: number;
  shTerm1: number;
  shTerm2: number;
  /** Involution part: the permutation of the example group before / after the tail swap. */
  shSigA: number;
  shSigB: number;
  /** Rules on the card so far (k + fraction: rule k + 1 fading in); a rule is added when its turn comes. */
  shRuleShown: number;
  /** The graph fading out (0..1) for the closing formulas. */
  shGraphOut: number;
  /** Strips part: steps drawn of every strip at once (0..a+b). */
  shStrips: number;
  /** The directed graph on the lattice points: vertices then edges (0..1), sources and sinks, all of it fading out;
   *  the new paths lifted to the middles of the vertical edges (0..1). */
  shG: number;
  shGEnds: number;
  shGOut: number;
  shLift: number;
  /** After the shear: the tiling fading out (0..1); width and height between A_1 and B_2 (0..1); the formula; its example. */
  shTileOut: number;
  shWH: number;
  shBinom: number;
  shBinomEx: number;
  /** Opacity of each text in the window (SHORT_TEXTS[k] -> shText[k]). */
  shText: number[];
}
export type ShortView = View & ShortOwn;

export interface WindowText {
  /** top: the main line of the window; bottom: a second line at its foot; center: a large formula in the middle. */
  readonly slot: 'top' | 'bottom' | 'center' | 'lower';
  /** $...$ is typeset with KaTeX. */
  readonly tex: string;
}

/** Texts shown in the window, in order of first appearance. */
export const SHORT_TEXTS: readonly WindowText[] = [
  { slot: 'top', tex: 'A hexagon and a rhombus of 3 different orientations' },
  { slot: 'top', tex: 'How many tilings of the hexagon exist?' },
  { slot: 'top', tex: 'An acyclic directed graph' },
  { slot: 'top', tex: 'There are sources and there are sinks' },
  { slot: 'top', tex: String.raw`$m_{1,2} = \#\,\text{different paths } A_1 \to B_2$` },
  { slot: 'top', tex: String.raw`$\det M = \sum_{\sigma} \operatorname{sign}(\sigma)\; m_{1,\sigma(1)}\, m_{2,\sigma(2)}\, m_{3,\sigma(3)}$` },
  { slot: 'bottom', tex: String.raw`$\sigma$ runs over the different permutations of the labels $1, 2, 3$` },
  { slot: 'bottom', tex: String.raw`Which source sends its path to which sink: each such configuration is a permutation $\sigma$` },
  { slot: 'bottom', tex: String.raw`Each term of the sum = number of different groups of paths for this $\sigma$ (product rule) × $\operatorname{sign}(\sigma)$` },
  { slot: 'top', tex: 'In fact, there is a bijection between intersecting groups of paths of different signs' },
  { slot: 'bottom', tex: 'Exactly two entries of the permutation have swapped, so the sign has changed' },
  { slot: 'bottom', tex: 'Running the same rules again gives back the group we started with' },
  { slot: 'bottom', tex: String.raw`For groups without an intersection, $\varphi$ does nothing` },
  { slot: 'top', tex: 'So the intersecting groups cancel each other out in the sum' },
  { slot: 'center', tex: String.raw`$\displaystyle \det M = \sum_{\text{all groups}} \operatorname{sign}(\sigma) = \underbrace{\sum_{\text{intersecting}} \operatorname{sign}(\sigma)}_{=\,0} + \sum_{\text{non-intersecting}} \operatorname{sign}(\sigma)$` },
  { slot: 'top', tex: String.raw`So $\det M$ counts the non-intersecting groups of paths, with signs` },
  { slot: 'center', tex: String.raw`$\displaystyle \det M = \sum_{\text{non-intersecting groups}} \operatorname{sign}(\sigma)$` },
  { slot: 'top', tex: 'Start at each unit edge of the left vertical side and draw a line through the vertical edges of consecutive vertical rhombi' },
  { slot: 'top', tex: 'The lines do not intersect and reach the vertical edges on the right' },
  { slot: 'top', tex: 'Represent each line by the lower endpoints of its vertical edges' },
  { slot: 'top', tex: String.raw`Now they are paths through vertices of the lattice, moving along $+e_1$ and $+e_2$` },
  { slot: 'top', tex: 'We can set a directed graph here' },
  { slot: 'top', tex: 'Every rhombus tiling of the hexagon gives a non-intersecting group of paths on this graph' },
  { slot: 'top', tex: 'And conversely, the paths set the tiling' },
  { slot: 'top', tex: 'So there is a bijection between tilings and non-intersecting groups of paths on this graph' },
  { slot: 'top', tex: String.raw`So we can count them with $\det M$, where $m_{i,j}$ is the number of paths $A_i \to B_j$` },
  { slot: 'top', tex: 'Let’s shear the lattice for convenience' },
  { slot: 'top', tex: String.raw`The number of paths from $A_i$ to $B_j$ is given by a famous formula` },
  { slot: 'top', tex: String.raw`In the $a \times b \times c$ hexagon the matrix looks like this` },
  { slot: 'center', tex: String.raw`$\displaystyle \textcolor{#0f766e}{m_{i,j} = \binom{a+b}{b+i-j}}$` },
  { slot: 'lower', tex: String.raw`$\displaystyle T(a,b,c) = \det\left[\binom{a+b}{b+i-j}\right]_{i,j=1}^{c}$` },
];

/**
 * The rule card in the short film: "group of paths" instead of "family", rules added one by one
 * (shRuleShown), and no "does nothing" line (that is said only in the window text).
 */
export const SHORT_RULE_CARD = {
  title: String.raw`The rule $\varphi$, for a group of paths with an intersection`,
  none: null,
  cardClass: 'short-card',
  revealed: (v: View): number => (v as ShortView).shRuleShown,
};

/** Permutations shown as examples (0-based: sigma[i] is the sink of source i); the last one gets its term worked out. */
export const SHORT_SIGMAS: readonly (readonly number[])[] = [[0, 1, 2], [1, 2, 0], [1, 0, 2]];

export const initialShortView = (): ShortView => ({
  ...initialView(),
  shHex: 0, shRh: 0, shTiling: 0, shShown: 0, shOut: 0,
  shCfg: 0, shCfgIn: 0, shTermSwap: 0, shTermPaths: 0, shTerm1: 0, shTerm2: 0,
  shSigA: 0, shSigB: 0, shRuleShown: 0, shGraphOut: 0, shStrips: 0, shG: 0, shGEnds: 0, shGOut: 0, shLift: 0, shTileOut: 0, shWH: 0, shBinom: 0, shBinomEx: 0,
  shText: SHORT_TEXTS.map(() => 0),
});

const GROUP = 'Short film';
export const SHORT_CHAPTERS: readonly Chapter[] = [
  { label: 'shapes', title: 'Hexagon and rhombi', group: GROUP },
  { label: 'tilings', title: 'Tilings', group: GROUP },
  { label: 'graph', title: 'Graph', group: GROUP },
  { label: 'ends', title: 'Sources and sinks', group: GROUP },
  { label: 'matrix', title: 'Matrix', group: GROUP },
  { label: 'leibniz', title: 'Determinant', group: GROUP },
  { label: 'configs', title: 'Permutations', group: GROUP },
  { label: 'term', title: 'One term', group: GROUP },
  { label: 'bijection', title: 'Bijection', group: GROUP },
  { label: 'rules', title: 'The rules', group: GROUP },
  { label: 'sign-flip', title: 'Sign flips', group: GROUP },
  { label: 'back', title: 'Back again', group: GROUP },
  { label: 'no-intersection', title: 'No intersection', group: GROUP },
  { label: 'cancel', title: 'Cancelling', group: GROUP },
  { label: 'lgv', title: 'What det M counts', group: GROUP },
  { label: 'lattice', title: 'Lattice', group: GROUP },
  { label: 'rhombus-types', title: 'Two types', group: GROUP },
  { label: 'strips', title: 'Lines', group: GROUP },
  { label: 'strips-reach', title: 'To the right side', group: GROUP },
  { label: 'endpoints', title: 'Lower endpoints', group: GROUP },
  { label: 'lattice-paths', title: 'Lattice paths', group: GROUP },
  { label: 'dag', title: 'The graph', group: GROUP },
  { label: 'dag-ends', title: 'Sources and sinks', group: GROUP },
  { label: 'tiling-gives-paths', title: 'Tiling → paths', group: GROUP },
  { label: 'paths-give-tiling', title: 'Paths → tiling', group: GROUP },
  { label: 'tiling-bijection', title: 'Bijection', group: GROUP },
  { label: 'count-det', title: 'Count with det M', group: GROUP },
  { label: 'shear', title: 'Shear', group: GROUP },
  { label: 'binomial', title: 'Counting paths', group: GROUP },
  { label: 'general', title: 'The a × b × c hexagon', group: GROUP },
];

/** The matrix entry counted path by path in the short film: m_{1,2}. */
export const SHORT_FOCUS = { i: 0, j: 1 } as const;

/** Scene 1 data with the short film's focus entry; the other entries are filled in reading order. */
export function withShortFocus(s1: Scene1Data): Scene1Data {
  const fillOrder = s1.M.flatMap((row, i) => row.map((_, j) => ({ i, j })))
    .filter(c => c.i !== SHORT_FOCUS.i || c.j !== SHORT_FOCUS.j);
  return { ...s1, focus: { ...SHORT_FOCUS }, fillOrder };
}

export function buildShortFilm(view: ShortView, d: Scene0Data, s1: Scene1Data, ex: readonly ShortSigma[]): gsap.core.Timeline {
  const steps = d.a + d.b; // steps of a strip, from the left side to the right side
  const tl = gsap.timeline({ paused: true });
  const tw = (prop: keyof ShortView, from: number, to: number, at: number, dur: number, ease = 'power2.inOut'): void => {
    tl.fromTo(view, { [prop]: from }, { [prop]: to, duration: dur, ease, immediateRender: false }, at);
  };
  const text = (k: number, from: number, to: number, at: number, dur = 0.6): void => {
    tl.fromTo(view.shText, { [k]: from }, { [k]: to, duration: dur, ease: 'power2.inOut', immediateRender: false }, at);
  };

  // 1. a hexagon and the three rhombi
  let t = 0;
  tl.addLabel('shapes', t);
  text(0, 0, 1, t + 0.3, 0.7);
  tw('shHex', 0, 1, t + 0.5, 1.8, 'power1.inOut');
  tw('shRh', 0, 3, t + 2.4, 1.8, 'none');
  t += 7.5;

  // 2. the tilings change one after another; the question
  tl.addLabel('tilings', t);
  text(0, 1, 0, t, 0.5);
  text(1, 0, 1, t + 0.5, 0.7);
  tw('shTiling', 0, 1, t + 0.3, 0.7);
  const swap = 1.0;
  for (let k = 1; k < d.tilings.length; k++) tw('shShown', k - 1, k, t + 1.2 + swap * k, 0.001, 'none');
  t += 1.2 + swap * d.tilings.length + 3.0;

  // 3. an acyclic directed graph
  tl.addLabel('graph', t);
  text(1, 1, 0, t, 0.5);
  tw('shOut', 0, 1, t, 0.8);
  text(2, 0, 1, t + 0.6, 0.7);
  tw('vertIn', 0, 1, t + 0.9, 1.5, 'power1.inOut');
  tw('edgeIn', 0, 1, t + 1.8, 2.6, 'power1.inOut');
  t += 7.0;

  // 4. sources and sinks
  tl.addLabel('ends', t);
  text(2, 1, 0, t, 0.5);
  text(3, 0, 1, t + 0.5, 0.7);
  tw('srcIn', 0, 1, t + 0.7, 1.3, 'power1.out');
  tw('sinkIn', 0, 1, t + 2.4, 1.3, 'power1.out');
  t += 6.0;

  // 5. the matrix: m_{1,2} counted path by path, then the other entries
  tl.addLabel('matrix', t);
  text(3, 1, 0, t, 0.5);
  tw('graphShift', 0, 1, t + 0.3, 1.2);
  tw('matIn', 0, 1, t + 1.1, 0.8);
  text(4, 0, 1, t + 1.6, 0.7);
  let u = t + 2.6;
  tw('cntIn', 0, 1, u, 0.4);
  const m = Number(s1.M[s1.focus.i][s1.focus.j]);
  tw('cntPath', 0, m, u + 0.5, 1.6 * m, 'none');
  u += 0.5 + 1.6 * m + 0.4;
  tw('cntFly', 0, 1, u, 0.001, 'none'); // the number appears in its cell (no counter box in the short film)
  u += 1.4;
  tw('cntIn', 1, 0, u, 0.4);
  const rest = s1.fillOrder.length;
  tw('fill', 0, rest, u + 0.4, 0.75 * rest, 'none');
  u += 0.4 + 0.75 * rest + 3.0;

  // 6. the determinant as a sum over permutations
  t = u;
  tl.addLabel('leibniz', t);
  text(4, 1, 0, t, 0.5);
  text(5, 0, 1, t + 0.5, 0.8);
  text(6, 0, 1, t + 2.0, 0.7);
  t += 7.5;

  // 7. permutations = which source goes to which sink; a few examples with one family each
  tl.addLabel('configs', t);
  text(6, 1, 0, t, 0.5);
  text(7, 0, 1, t + 0.5, 0.7);
  tw('shCfgIn', 0, 1, t + 1.0, 0.01, 'none');
  const per = 4.5;
  tw('shCfg', 0, ex.length, t + 1.5, per * ex.length, 'none');
  t += 1.5 + per * ex.length + 0.5;

  // 8. one term: by the product rule, sign times the number of families for this sigma
  tl.addLabel('term', t);
  text(7, 1, 0, t, 0.5);
  text(8, 0, 1, t + 0.5, 0.7);
  tw('shTermSwap', 0, 1, t + 0.5, 0.6);
  tw('shTermPaths', 0, 3, t + 1.2, 3.6, 'none');
  tw('shTerm1', 0, 1, t + 5.2, 0.7);
  tw('shTerm2', 0, 1, t + 7.2, 0.7);
  t += 7.2 + 0.7 + 5.0;

  // 9. clear the matrix and the formulas; the claim: a sign-reversing bijection on intersecting groups
  const set = (prop: keyof ShortView, from: number, to: number, at: number): void => tw(prop, from, to, at, 0.001, 'none');
  const line = (from: number, to: number, at: number): void => set('ruleLine', from, to, at);
  tl.addLabel('bijection', t);
  text(5, 1, 0, t, 0.5);
  text(8, 1, 0, t, 0.5);
  tw('matIn', 1, 0, t, 0.6);
  tw('shTerm1', 1, 0, t, 0.5);
  tw('shTerm2', 1, 0, t, 0.5);
  tw('shTermPaths', 3, 0, t, 0.6);
  tw('shCfgIn', 1, 0, t, 0.6);
  text(9, 0, 1, t + 0.8, 0.8);
  t += 6.0;

  // 10. the rules of phi, each shown on a sample group with an intersection
  tl.addLabel('rules', t);
  tw('ruleIn', 0, 1, t + 0.2, 0.7);
  tw('exAIn', 0, 1, t + 0.6, 0.7);
  tw('shSigA', 0, 1, t + 1.0, 0.6);
  tw('shRuleShown', 0, 1, t + 2.0, 0.4); // each rule is added to the card only when its turn comes
  line(0, 1, t + 2.2);
  tw('markI', 0, 1, t + 2.3, 0.5);
  u = t + 5.6;
  tw('shRuleShown', 1, 2, u - 0.2, 0.4);
  line(1, 2, u);
  tw('markShared', 0, 1, u + 0.2, 0.5);
  tw('markV', 0, 1, u + 1.6, 0.5);
  u += 4.6;
  tw('shRuleShown', 2, 3, u - 0.2, 0.4);
  line(2, 3, u);
  tw('markJ', 0, 1, u + 0.4, 0.5);
  u += 4.2;
  tw('shRuleShown', 3, 4, u - 0.2, 0.4);
  line(3, 4, u);
  tw('markShared', 1, 0, u, 0.3);
  tw('swap', 0, 1, u + 0.5, 1.8);
  t = u + 4.0;

  // 11. two entries of sigma have swapped, so the sign has changed
  tl.addLabel('sign-flip', t);
  text(10, 0, 1, t, 0.7);
  tw('shSigA', 1, 0, t + 0.3, 0.5);
  tw('shSigB', 0, 1, t + 0.6, 0.6);
  t += 6.0;

  // 12. the same rules again give back the group we started with
  tl.addLabel('back', t);
  text(10, 1, 0, t, 0.5);
  text(11, 0, 1, t + 0.5, 0.7);
  line(4, 0, t);
  for (const p of ['markI', 'markV', 'markJ'] as const) tw(p, 1, 0, t, 0.3);
  u = t + 1.6;
  line(0, 1, u);
  tw('markI', 0, 1, u + 0.2, 0.5);
  u += 2.6;
  line(1, 2, u);
  tw('markShared2', 0, 1, u + 0.2, 0.5);
  tw('markV', 0, 1, u + 0.8, 0.5);
  u += 2.8;
  line(2, 3, u);
  tw('markJ', 0, 1, u + 0.3, 0.5);
  u += 2.4;
  line(3, 4, u);
  tw('markShared2', 1, 0, u, 0.3);
  tw('swap', 1, 0, u + 0.5, 1.8);
  tw('shSigB', 1, 0, u + 2.4, 0.5);
  tw('shSigA', 0, 1, u + 2.7, 0.6);
  t = u + 6.0;

  // 13. groups without an intersection: phi does nothing (no example)
  tl.addLabel('no-intersection', t);
  text(11, 1, 0, t, 0.5);
  text(12, 0, 1, t + 0.5, 0.7);
  line(4, 0, t);
  for (const p of ['markI', 'markV', 'markJ', 'shSigA'] as const) tw(p, 1, 0, t, 0.4);
  tw('exAIn', 1, 0, t, 0.6);
  t += 6.0;

  // 14. the intersecting groups cancel each other out in the sum (no cancelling animation)
  tl.addLabel('cancel', t);
  text(9, 1, 0, t, 0.5);
  text(12, 1, 0, t, 0.5);
  tw('ruleIn', 1, 0, t, 0.6);
  tw('shGraphOut', 0, 1, t, 0.8);
  text(13, 0, 1, t + 0.6, 0.7);
  text(14, 0, 1, t + 1.4, 0.9);
  t += 8.0;

  // 15. so det M counts the non-intersecting groups, with signs
  tl.addLabel('lgv', t);
  text(13, 1, 0, t, 0.5);
  text(14, 1, 0, t, 0.6);
  text(15, 0, 1, t + 0.5, 0.7);
  text(16, 0, 1, t + 0.8, 0.9);
  t += 7.0;

  // 16. the tiled hexagon in the lattice, the basis vectors and their angle (no text)
  tl.addLabel('lattice', t);
  text(15, 1, 0, t, 0.5);
  text(16, 1, 0, t, 0.5);
  tw('s4In', 0, 1, t + 0.5, 0.8);
  tw('s4Lat', 0, 1, t + 1.2, 0.8);
  tw('s4Pts', 0, 1, t + 1.4, 1.0);
  tw('s4Basis', 0, 1, t + 3.0, 0.7);
  t += 7.5;

  // 17. two types of rhombi: horizontal and vertical (no text)
  tl.addLabel('rhombus-types', t);
  tw('s4Pts', 1, 0, t, 0.5);
  tw('s4Basis', 1, 0, t, 0.5);
  tw('kindsIn', 0, 3, t + 0.6, 1.8, 'none');
  t += 6.5;

  // 18. lines from the unit edges of the left side through the vertical edges of vertical rhombi,
  //     all at once, stopping just short of the right side
  const short = steps - 0.4;
  tl.addLabel('strips', t);
  tw('kindsOut', 0, 1, t, 0.5);
  text(17, 0, 1, t + 0.4, 0.7);
  tw('shStrips', 0, short, t + 1.6, 1.0 * short, 'none');
  t += 1.6 + short + 2.5;

  // 19. they do not intersect and reach the right side: first the text, then they touch it
  tl.addLabel('strips-reach', t);
  text(17, 1, 0, t, 0.5);
  text(18, 0, 1, t + 0.5, 0.7);
  tw('shStrips', short, steps, t + 2.4, 0.8, 'power1.out');
  t += 2.4 + 0.8 + 4.0;

  // 20. each line represented by the lower endpoints of its vertical edges
  tl.addLabel('endpoints', t);
  text(18, 1, 0, t, 0.5);
  text(19, 0, 1, t + 0.5, 0.7);
  tw('toDots', 0, 1, t + 1.4, 1.4);
  t += 6.5;

  // 21. paths through lattice vertices with steps +e1 and +e2
  tl.addLabel('lattice-paths', t);
  text(19, 1, 0, t, 0.5);
  text(20, 0, 1, t + 0.5, 0.7);
  tw('rhFade', 0, 1, t + 0.3, 0.8);
  tw('ruleArrows', 0, 1, t + 1.4, 0.6);
  t += 7.0;

  // 22. a directed graph on these lattice points
  tl.addLabel('dag', t);
  text(20, 1, 0, t, 0.5);
  text(21, 0, 1, t + 0.5, 0.7);
  tw('ruleArrows', 1, 0, t, 0.5);
  tw('shG', 0, 1, t + 0.8, 2.6, 'none');
  t += 5.0;

  // 23. its sources and sinks, numbered (no new text)
  tl.addLabel('dag-ends', t);
  tw('shGEnds', 0, 1, t + 0.2, 0.8);
  t += 4.5;

  // 24. said, not shown: a tiling gives a non-intersecting group of paths on the graph
  tl.addLabel('tiling-gives-paths', t);
  text(21, 1, 0, t, 0.5);
  text(22, 0, 1, t + 0.5, 0.7);
  t += 8.0;

  // 25. any such group of paths, lifted a bit, gives the strips and then the tiling
  tl.addLabel('paths-give-tiling', t);
  text(22, 1, 0, t, 0.5);
  text(23, 0, 1, t + 0.5, 0.7);
  tw('clearAll', 0, 1, t + 0.4, 0.9);
  tw('draw2', 0, steps, t + 1.6, steps * 0.6, 'none');
  u = t + 1.6 + steps * 0.6 + 1.2;
  tw('shLift', 0, 1, u, 1.2);
  tw('shGOut', 0, 1, u + 0.4, 1.0);
  tw('grow2', 0, steps, u + 1.6, steps * 0.7, 'none');
  u += 1.6 + steps * 0.7 + 0.6;
  tw('wbMerge', 0, 1, u, 1.2);
  tw('refill2', 0, 1, u, 1.2);
  t = u + 1.2 + 4.0;

  // 26. a bijection between tilings and non-intersecting groups of paths
  tl.addLabel('tiling-bijection', t);
  text(23, 1, 0, t, 0.5);
  text(24, 0, 1, t + 0.5, 0.7);
  t += 6.5;

  // 27. so they are counted by det M
  tl.addLabel('count-det', t);
  text(24, 1, 0, t, 0.5);
  text(25, 0, 1, t + 0.5, 0.7);
  t += 6.5;

  // 28. shear the lattice to Z^2; the tiling gives way to the graph
  tl.addLabel('shear', t);
  text(25, 1, 0, t, 0.5);
  text(26, 0, 1, t + 0.5, 0.7);
  tw('shearT', 0, 1, t + 1.2, 3.2, 'power1.inOut');
  tw('shTileOut', 0, 1, t + 4.8, 0.8);
  tw('shGOut', 1, 0, t + 5.0, 0.8);
  t += 8.0;

  // 29. the number of paths A_i -> B_j: a binomial coefficient of the width and height (only two sides of the rectangle)
  tl.addLabel('binomial', t);
  text(26, 1, 0, t, 0.5);
  text(27, 0, 1, t + 0.5, 0.7);
  tw('shWH', 0, 1, t + 1.4, 1.4);
  tw('shBinom', 0, 1, t + 3.2, 0.8);
  tw('shBinomEx', 0, 1, t + 5.6, 0.8);
  t += 5.6 + 0.8 + 5.0;

  // 30. the general hexagon: the matrix and its general member
  tl.addLabel('general', t);
  text(27, 1, 0, t, 0.5);
  tw('shBinom', 1, 0, t, 0.5);
  tw('shBinomEx', 1, 0, t, 0.5);
  tw('s4In', 1, 0, t + 0.2, 0.8);
  text(28, 0, 1, t + 1.0, 0.7);
  text(29, 0, 1, t + 1.8, 0.9);
  text(30, 0, 1, t + 4.2, 0.8);
  t += 4.2 + 0.8 + 6.0;
  tl.set({}, {}, t);
  return tl;
}
