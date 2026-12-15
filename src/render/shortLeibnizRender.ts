/**
 * Short film, Leibniz part: built on the scene 1 picture (graph left, matrix right).
 * A few permutations, each shown by its two-row notation, its cells in M and one
 * representative family of paths; then, for the last one, all paths per source and its term.
 */
import katex from 'katex';
import type { Scene1Data } from '../core/lgvExample';
import type { ShortSigma } from '../core/shortLeibniz';
import type { ShortView } from '../short/shortFilm';
import { mixHex } from './color';
import { clamp01 } from './geometry';
import { overlayBox, overlayPanel } from './overlay';
import { COLORS, label, rowColor, type PathVisual, type Scene1Handles } from './scene1Render';
import { attr, fade, svg } from './svg';

const MINUS = '−';

export function createShortLeibnizRenderer(h: Scene1Handles, s1: Scene1Data, ex: readonly ShortSigma[]): (v: ShortView) => void {
  const n = s1.sources.length;
  const E = ex.length;
  const tex = (s: string): string => katex.renderToString(s, { throwOnError: true });
  const col = (i: number): string => rowColor(i);
  const edgeKeys = (p: readonly unknown[]): string[] => p.slice(1).map((v, k) => `${String(p[k])}>${String(v)}`);

  const sigmaPanel = overlayPanel(h.overlay, 'short-notes sigma');
  const termPanel = overlayPanel(h.overlay, 'short-notes term');

  const examples = ex.map(e => {
    const cells = e.sigma.map((j, i) => {
      const c = h.cellCenter(i, j), s = h.cellSize;
      return svg('rect', {
        x: c.x - s / 2 + 4, y: c.y - s / 2 + 4, width: s - 8, height: s - 8, rx: 10,
        fill: col(i), 'fill-opacity': 0.14, stroke: col(i), 'stroke-width': 3,
      }, h.gMatrixBack);
    });
    // lanes only if two paths of the family share an edge
    const use = new Map<string, number>();
    for (const p of e.paths) for (const k of new Set(edgeKeys(p))) use.set(k, (use.get(k) ?? 0) + 1);
    const lane = [...use.values()].some(c => c > 1) ? 8 : 0;
    const paths = e.paths.map((p, i) => h.makePath(p, (i - (n - 1) / 2) * lane, col(i), 6));
    const top = e.sigma.map((_, i) => `\\textcolor{${col(i)}}{${i + 1}}`).join(' & ');
    const bot = e.sigma.map((j, i) => `\\textcolor{${col(i)}}{${j + 1}}`).join(' & ');
    const setNote = overlayBox(sigmaPanel, 'slot', tex(String.raw`\sigma = \begin{pmatrix} ${top} \\ ${bot} \end{pmatrix}`));
    const inverse = e.sigma.map((_, j) => e.sigma.indexOf(j)); // inverse[j] = the source paired with sink j
    return { e, cells, paths, setNote, inverse };
  });

  // the term of the last example: all paths per source with their counts, then the product and the sign
  const last = ex[E - 1];
  const termPaths: PathVisual[][] = last.sigma.map((j, i) => {
    const list = s1.paths[i][j];
    return list.map((p, q) => h.makePath(p, h.lanes(list.length)(q), col(i), 5));
  });
  const badges = last.sigma.map((_, i) => {
    const id = s1.sources[i];
    const ang = h.mainDir(id);
    const m = last.factors[i];
    return label(h.gLabels, [{ t: `${m} path${m === 1 ? '' : 's'}` }], h.polar(id, ang, 98), ang, 24, col(i), { class: 'ui halo', 'font-weight': 600 });
  });
  const mTerms = last.sigma.map((j, i) => `\\textcolor{${col(i)}}{m_{${i + 1},${j + 1}}}`).join('\\,');
  const vTerms = last.factors.map((f, i) => `\\textcolor{${col(i)}}{${f}}`).join(' \\cdot ');
  const setTerm1 = overlayBox(termPanel, 'line',
    `<div>${tex(`${mTerms} = ${vTerms} = ${last.product}`)}</div><div class="sub">different groups of paths for this permutation</div>`);
  const signTex = last.sign > 0 ? '+1' : '-1';
  const setTerm2 = overlayBox(termPanel, 'line',
    tex(String.raw`\operatorname{sign}(\sigma) \cdot ${last.product} = ${signTex} \cdot ${last.product} = ${last.sign > 0 ? '' : MINUS}${last.product}`));

  return (v: ShortView): void => {
    const k = Math.max(0, Math.min(E - 1, Math.floor(v.shCfg)));
    const sinkMix = Array.from({ length: n }, () => ({ c: COLORS.sink as string, a: 0 }));
    examples.forEach((x, q) => {
      let a = 0, local = 0;
      if (q === k && v.shCfg > 0) {
        local = v.shCfg - q;
        const rise = clamp01(local / 0.12), fall = q === E - 1 ? 1 : clamp01((1 - local) / 0.12);
        a = Math.min(rise, fall) * v.shCfgIn;
      }
      x.cells.forEach(r => fade(r, a));
      x.setNote(a);
      const draw = clamp01(local / 0.35);
      x.paths.forEach(pv => h.drawPath(pv, a > 0 ? draw : 0, a * (1 - v.shTermSwap)));
      if (a > 0) x.inverse.forEach((i, j) => { sinkMix[j] = { c: col(i), a }; });
    });
    // sinks take the colour of the source sent to them
    h.sinkMarks.forEach((m, j) => {
      const c = mixHex(COLORS.sink, sinkMix[j].c, sinkMix[j].a);
      attr(m.ring, 'stroke', c);
      attr(m.dot, 'fill', c);
      attr(h.sinkLabels[j], 'fill', c);
      attr(h.matColLabels[j], 'fill', c);
    });

    termPaths.forEach((list, i) => {
      const p = clamp01((v.shTermPaths - i) / 0.7);
      list.forEach(pv => h.drawPath(pv, p, 1));
      fade(badges[i], clamp01((v.shTermPaths - i - 0.35) / 0.3));
    });
    setTerm1(v.shTerm1);
    setTerm2(v.shTerm2);
    fade(h.gGraph, 1 - v.shGraphOut);
  };
}
