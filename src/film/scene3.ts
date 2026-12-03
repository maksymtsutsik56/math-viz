/**
 * Scene 3 of the LGV film: the tail-swapping involution phi and the LGV lemma.
 * Continues from the last frame of scene 2 (table on the left, matrix on the right).
 */
import type { Scene2Data, Scene3Data } from '../core/lgvExample';
import { tweener, type Chapter } from './timeline';
import type { View } from './view';

const GROUP = 'Scene 3 · The involution';
export const SCENE3_CHAPTERS: readonly Chapter[] = [
  { label: 'goal', title: 'Goal', group: GROUP },
  { label: 'rule', title: 'Rule', group: GROUP },
  { label: 'example-a', title: 'Example', group: GROUP },
  { label: 'involution', title: 'φ twice', group: GROUP },
  { label: 'fixed-point', title: 'Fixed point', group: GROUP },
  { label: 'properties', title: 'Properties', group: GROUP },
  { label: 'cancellation', title: 'Cancellation', group: GROUP },
  { label: 'lemma', title: 'LGV lemma', group: GROUP },
];

/** One sentence each; numbers and indices come from the core. */
export function scene3Captions(s3: Scene3Data): string[] {
  const { trace } = s3.exampleA;
  const i = trace.i + 1, j = trace.j + 1;
  const others = trace.throughV.map(k => `$P_${k + 1}$`).join(' and ');
  const E = s3.even.length, O = s3.odd.length, N = s3.nonIntersecting.length;
  const allId = s3.niNonIdentity === 0;
  return [
    String.raw`We pair up the families that have a shared vertex, using a fixed rule, so that the signs in each pair cancel.`,
    String.raw`The rule $\varphi$ acts on a family with a shared vertex; a non-intersecting family is left alone.`,
    String.raw`Line 1: ${trace.sharing.length === 3 ? 'all three paths share' : 'several paths share'} a vertex with another path, so we take the smallest index, $i = ${i}$.`,
    String.raw`Line 2: $P_${i}$ meets other paths at ${trace.sharedOnPi.length} vertices, and the first one along $P_${i}$ is $v$.`,
    String.raw`Line 3: ${others} both pass through $v$, so we take the smallest index, $j = ${j}$.`,
    String.raw`Line 4: swapping the tails after $v$ turns $\sigma$ into $\sigma \circ (${i}\;${j})$, so the sign flips.`,
    String.raw`Now we apply the rule to the new family.`,
    String.raw`Same $i$: paths with a smaller index are unchanged, and $P_i$ and $P_j$ together cover the same vertices as before.`,
    String.raw`Same $v$: the new $P_i$ agrees with the old one up to $v$, and the vertices before $v$ lie on no other path.`,
    String.raw`Same $j$: exactly the same paths pass through $v$.`,
    String.raw`Swapping the same tails again gives back the original family: $\varphi(\varphi(F)) = F$.`,
    String.raw`In a non-intersecting family no two paths share a vertex, so the rule finds nothing and $\varphi(F) = F$.`,
    String.raw`So $\varphi$ keeps families intersecting, flips their sign and undoes itself.`,
    String.raw`On our graph there are ${E} even and ${O} odd families with a shared vertex, and ${N} non-intersecting families.`,
    String.raw`Each pair $F,\ \varphi(F)$ contributes $+1 - 1 = 0$, so only the non-intersecting families remain.`,
    allId
      ? String.raw`This is the LGV lemma: both sides equal $${s3.det}$, and here every non-intersecting family has $\sigma = \mathrm{id}$.`
      : String.raw`This is the LGV lemma: both sides equal $${s3.det}$, and a non-intersecting family with $\sigma \ne \mathrm{id}$ counts with its own sign.`,
  ];
}

/** Adds scene 3 starting at `start`; captions start at index `cap0`. Returns the end time. */
export function addScene3(tl: gsap.core.Timeline, view: View, s2: Scene2Data, s3: Scene3Data, start: number, cap0: number): number {
  const { tw, caption } = tweener(tl, view);
  const c = (k: number, at: number): void => caption(cap0 + k, at);
  const set = (prop: keyof View, from: number, to: number, at: number): void => tw(prop, from, to, at, 0.001, 'none');
  const line = (from: number, to: number, at: number): void => set('ruleLine', from, to, at);

  // 1. goal: clear scene 2, bring the graph back
  let t = start;
  tl.addLabel('goal', t);
  c(0, t);
  tw('tableIn', s2.terms.length, 0, t, 0.5);
  tw('totalIn', 1, 0, t, 0.4);
  tw('detIn', 1, 0, t, 0.4);
  tw('matIn', 1, 0, t, 0.5);
  for (const p of ['permIn', 'signIn', 'prodIn', 'pairIn', 'formulaIn'] as const) set(p, 1, 0, t);
  set('famFlash', s2.flashFamilies.length, 0, t);
  tw('graphFade', 1, 0, t + 0.5, 0.8);

  // 2. the rule card
  t += 4.6;
  tl.addLabel('rule', t);
  c(1, t);
  tw('ruleIn', 0, 1, t + 0.2, 0.7);

  // 3. example A, line by line
  t += 5.4;
  tl.addLabel('example-a', t);
  c(2, t);
  tw('exAIn', 0, 1, t, 0.7);
  tw('note1', 0, 1, t + 0.5, 0.5);
  line(0, 1, t + 1.0);
  tw('markI', 0, 1, t + 1.1, 0.5);
  t += 4.4;
  c(3, t);
  line(1, 2, t);
  tw('markShared', 0, 1, t + 0.2, 0.5);
  tw('markV', 0, 1, t + 1.6, 0.5);
  t += 4.6;
  c(4, t);
  line(2, 3, t);
  tw('markJ', 0, 1, t + 0.4, 0.5);
  t += 4.2;
  c(5, t);
  line(3, 4, t);
  tw('markShared', 1, 0, t, 0.3);
  tw('swap', 0, 1, t + 0.5, 1.8);
  tw('note2', 0, 1, t + 2.4, 0.5);
  t += 6.0;

  // 4. phi again returns F
  tl.addLabel('involution', t);
  c(6, t);
  line(4, 0, t);
  tw('markI', 1, 0, t, 0.3);
  tw('markV', 1, 0, t, 0.3);
  tw('markJ', 1, 0, t, 0.3);
  t += 2.4;
  c(7, t);
  line(0, 1, t);
  tw('markI', 0, 1, t + 0.2, 0.5);
  t += 5.2;
  c(8, t);
  line(1, 2, t);
  tw('markShared2', 0, 1, t + 0.2, 0.5);
  tw('markV', 0, 1, t + 0.8, 0.5);
  t += 5.2;
  c(9, t);
  line(2, 3, t);
  tw('markJ', 0, 1, t + 0.3, 0.5);
  t += 4.0;
  c(10, t);
  line(3, 4, t);
  tw('markShared2', 1, 0, t, 0.3);
  tw('swap', 1, 0, t + 0.5, 1.8);
  tw('note3', 0, 1, t + 2.4, 0.5);
  t += 6.0;

  // 5. a non-intersecting family is a fixed point
  tl.addLabel('fixed-point', t);
  c(11, t);
  line(4, 0, t);
  for (const p of ['markI', 'markV', 'markJ', 'note1', 'note2', 'note3'] as const) tw(p, 1, 0, t, 0.4);
  tw('exAIn', 1, 0, t, 0.5);
  tw('fixIn', 0, 1, t + 0.5, 1.0);
  line(0, 5, t + 1.7);
  tw('noteFix', 0, 1, t + 2.0, 0.5);
  t += 6.0;

  // 6. the three properties
  tl.addLabel('properties', t);
  c(12, t);
  line(5, 0, t);
  tw('noteFix', 1, 0, t, 0.4);
  tw('fixIn', 1, 0, t, 0.5);
  tw('propIn', 0, 4, t + 0.5, 3.2, 'none');
  t += 7.6;

  // 7. cancellation on the actual graph
  tl.addLabel('cancellation', t);
  c(13, t);
  tw('graphFade', 0, 1, t, 0.6);
  tw('boardIn', 0, 1, t + 0.5, 0.8);
  t += 4.6;
  c(14, t);
  const P = s3.even.length, slow = Math.min(3, P);
  tw('pairsGone', 0, slow, t + 0.3, 1.3 * slow, 'none');
  tw('pairsGone', slow, P, t + 0.3 + 1.3 * slow, 2.2, 'none');
  tw('sumIn', 0, 1, t + 0.3 + 1.3 * slow + 2.4, 0.6);
  t += 0.3 + 1.3 * slow + 2.4 + 3.4;

  // 8. the LGV lemma
  tl.addLabel('lemma', t);
  c(15, t);
  tw('ruleIn', 1, 0, t, 0.5);
  tw('propIn', 4, 0, t, 0.5);
  tw('matIn', 0, 1, t + 0.4, 0.8);
  tw('detIn', 0, 1, t + 1.0, 0.6);
  tw('finalIn', 1, 0, t + 0.2, 0.6);
  tw('lemmaIn', 0, 1, t + 0.7, 0.9);
  t += 0.7 + 0.9 + 5.0;
  tl.set({}, {}, t);
  return t;
}
