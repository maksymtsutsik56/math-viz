/**
 * Short film, involution part: the permutation of the example group before and after
 * the tail swap, under the rule card. After the swap the two entries that changed places
 * are boxed and the sign is flipped. The rule card, the example and its marks come from
 * the scene 3 renderer.
 */
import katex from 'katex';
import type { Scene3Data } from '../core/lgvExample';
import { sign, type Permutation } from '../core/permutations';
import type { ShortView } from '../short/shortFilm';
import { overlayBox, overlayPanel } from './overlay';
import { rowColor, type Scene1Handles } from './scene1Render';

const MINUS = '−';

export function createShortInvolutionRenderer(h: Scene1Handles, s3: Scene3Data): (v: ShortView) => void {
  const { before, after, trace } = s3.exampleA;
  const tex = (s: string): string => katex.renderToString(s, { throwOnError: true });
  const twoRow = (s: Permutation, boxed: readonly number[]): string => {
    const top = s.map((_, k) => `\\textcolor{${rowColor(k)}}{${k + 1}}`).join(' & ');
    const bot = s.map((j, k) => {
      const e = `\\textcolor{${rowColor(k)}}{${j + 1}}`;
      return boxed.includes(k) ? `\\boxed{${e}}` : e;
    }).join(' & ');
    return String.raw`\begin{pmatrix} ${top} \\ ${bot} \end{pmatrix}`;
  };
  const signText = (s: Permutation): string => (sign(s) > 0 ? '+1' : `${MINUS}1`);

  const panel = overlayPanel(h.overlay, 'short-notes involution');
  const setBefore = overlayBox(panel, 'slot',
    tex(String.raw`\sigma = ${twoRow(before.sigma, [])},\quad \operatorname{sign} = ${signText(before.sigma)}`));
  const setAfter = overlayBox(panel, 'slot',
    tex(String.raw`\sigma = ${twoRow(after.sigma, [trace.i, trace.j])},\quad \operatorname{sign} = ${signText(after.sigma)}`));

  return (v: ShortView): void => {
    setBefore(v.shSigA);
    setAfter(v.shSigB);
  };
}
