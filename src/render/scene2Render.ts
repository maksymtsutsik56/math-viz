/**
 * Scene 2 renderer: the Leibniz formula as a signed count of families.
 * Builds on the scene-1 picture (graph shifted left, matrix on the right) through
 * Scene1Handles, and adds its own layers. Like scene 1, every frame is a pure
 * function of (data, view).
 */
import katex from 'katex';
import type { Scene1Data, Scene2Data } from '../core/lgvExample';
import type { Family } from '../core/families';
import { cycles, transpositionCount } from '../core/permutations';
import type { View } from '../film/view';
import { mixHex } from './color';
import { overlayBox } from './overlay';
import { clamp01 } from './geometry';
import { COLORS, label, rowColor, type PathVisual, type Scene1Handles } from './scene1Render';
import { attr, fade, svg, type Piece } from './svg';

const MINUS = '\u2212';
const signed = (v: bigint): string => (v > 0n ? `+${v}` : v < 0n ? `${MINUS}${-v}` : '0');
const oneLine = (sigma: readonly number[]): string => sigma.map(j => j + 1).join(' ');

/** Table geometry (absolute SVG units; the graph is hidden while it is shown). */
const TABLE = {
  y0: 292, rowH: 60, headY: 222,
  col: { sigma: 150, mini: 300, sign: 440, product: 600, families: 760, contribution: 905 },
  mini: { cell: 14, gap: 3 },
};
const COUNTER_Y = 812;


export function createScene2Renderer(h: Scene1Handles, s1: Scene1Data, s2: Scene2Data): (v: View) => void {
  const n = s1.sources.length;
  const sigma = s2.focus.sigma;
  const inverse = sigma.map((_, j) => sigma.indexOf(j)); // inverse[j] = the row paired with column j
  const tex = (s: string, display = false): string => katex.renderToString(s, { throwOnError: true, displayMode: display });
  const col = (i: number): string => rowColor(i);

  // ---------- top band: the Leibniz formula, later replaced by the final statement
  const band = document.createElement('div');
  band.className = 'formula-band';
  h.overlay.appendChild(band);
  const factorsTex = Array.from({ length: n }, (_, i) => `M_{${i + 1},\\sigma(${i + 1})}`).join(' \\cdot ');
  const setFormula = overlayBox(band, 'formula',
    tex(String.raw`\det M = \sum_{\sigma} \operatorname{sign}(\sigma) \cdot ${factorsTex}`, true));
  const setFinal = overlayBox(band, 'formula',
    tex(String.raw`\det M \;=\; \sum_{\text{families } (P_1, P_2, P_3)} \operatorname{sign}(\sigma)`, true));

  // ---------- notes under the matrix: sigma, its sign, the product; later det M
  const notes = document.createElement('div');
  notes.className = 'matrix-notes';
  h.overlay.appendChild(notes);
  const cyc = cycles(sigma).map(c => `(${c.map(i => i + 1).join('\\;')})`).join('');
  const k = transpositionCount(sigma);
  const parity = k % 2 === 0 ? 'even' : 'odd';
  const setSigmaLine = overlayBox(notes, 'note',
    tex(String.raw`\sigma = [\,${oneLine(sigma).replace(/ /g, '\\;')}\,] = ${cyc}`));
  const setSignLine = overlayBox(notes, 'note',
    tex(String.raw`\operatorname{sign}(\sigma) = ${s2.focus.sign > 0 ? '+1' : '-1'}`) +
    ` <span class="aside">${parity}: ${k} transposition${k === 1 ? '' : 's'}</span>`);
  const mTerms = sigma.map((j, i) => `\\textcolor{${col(i)}}{M_{${i + 1},${j + 1}}}`).join(' \\cdot ');
  const vTerms = s2.focus.factors.map((f, i) => `\\textcolor{${col(i)}}{${f}}`).join(' \\cdot ');
  const setProdLine = overlayBox(notes, 'note', tex(`${mTerms} = ${vTerms} = ${s2.focus.product}`));
  const detBox = document.createElement('div');
  detBox.className = 'matrix-notes';
  h.overlay.appendChild(detBox);
  const setDetLine = overlayBox(detBox, 'note det', tex(String.raw`\det M = ${s2.det}`));

  // ---------- matrix: cells (i, sigma(i)) in the colour of row i
  const cellMarks = sigma.map((j, i) => {
    const c = h.cellCenter(i, j), s = h.cellSize;
    return svg('rect', {
      x: c.x - s / 2 + 4, y: c.y - s / 2 + 4, width: s - 8, height: s - 8, rx: 10,
      fill: col(i), 'fill-opacity': 0.14, stroke: col(i), 'stroke-width': 3,
    }, h.gMatrixBack);
  });

  // ---------- graph: paths A_i -> B_sigma(i) with a count next to each source
  const srcPathEls = sigma.map((j, i) => {
    const list = s1.paths[i][j];
    return list.map((p, q) => h.makePath(p, h.lanes(list.length)(q), col(i), 5));
  });
  const badges = sigma.map((_, i) => {
    const id = s1.sources[i];
    const ang = h.mainDir(id);
    const m = s2.focus.factors[i];
    return label(h.gLabels, [{ t: `${m} path${m === 1n ? '' : 's'}` }], h.polar(id, ang, 98), ang, 24, col(i),
      { class: 'ui halo', 'font-weight': 600 });
  });

  // families with sigma, flashed one by one (lanes only where two paths share an edge)
  const famVisuals = s2.flashFamilies.map((f: Family) => {
    const use = new Map<string, number>();
    for (const p of f.paths) for (let q = 1; q < p.length; q++) { const key = `${p[q - 1]}>${p[q]}`; use.set(key, (use.get(key) ?? 0) + 1); }
    const lane = [...use.values()].some(c => c > 1) ? 8 : 0;
    return f.paths.map((p, i) => h.makePath(p, (i - (n - 1) / 2) * lane, col(i), 6));
  });
  const F = famVisuals.length;
  const total = Number(s2.focus.product);
  const counter = svg('g', {}, h.gGraph);
  const gx = 800; // centre of the graph in its own (unshifted) coordinates
  label(counter, [{ t: 'families with this ' }, { it: 'σ' }, { t: ':' }], { x: gx - 18, y: COUNTER_Y }, Math.PI, 26, COLORS.muted, { class: 'ui' });
  const counterNum = svg('text', { x: gx + 2, y: COUNTER_Y, 'font-size': 46, fill: COLORS.ink, 'dominant-baseline': 'central', class: 'm-rm' }, counter);

  // ---------- table of all permutations
  const gTable = svg('g', {}, h.root);
  const head = svg('g', {}, gTable);
  const C = TABLE.col;
  const headPieces: [number, Piece[]][] = [
    [C.sigma, [{ it: 'σ' }]],
    [C.mini, [{ t: 'cells' }]],
    [C.sign, [{ rm: 'sign(' }, { it: 'σ' }, { rm: ')' }]],
    [C.product, [{ t: 'product' }]],
    [C.families, [{ t: 'families' }]],
    [C.contribution, [{ t: 'contribution' }]],
  ];
  for (const [x, pieces] of headPieces) {
    const isText = pieces.length === 1 && 't' in pieces[0];
    label(head, pieces, { x, y: TABLE.headY }, -Math.PI / 2, isText ? 22 : 28, COLORS.muted, isText ? { class: 'ui' } : {});
  }
  svg('line', { x1: C.sigma - 70, x2: C.contribution + 75, y1: TABLE.headY + 26, y2: TABLE.headY + 26, stroke: '#d5d9df', 'stroke-width': 2 }, head);

  const rows = s2.terms.map((t, r) => {
    const y = TABLE.y0 + r * TABLE.rowH;
    const g = svg('g', {}, gTable);
    if (r === s2.focusIndex) {
      svg('rect', { x: C.sigma - 70, y: y - TABLE.rowH / 2 + 4, width: C.contribution - C.sigma + 145, height: TABLE.rowH - 8, rx: 10, fill: '#eef3fd' }, g);
    }
    const txt = (x: number, pieces: Piece[], size = 30) => label(g, pieces, { x, y }, -Math.PI / 2, size, COLORS.ink);
    txt(C.sigma, [{ rm: `[${oneLine(t.sigma)}]` }]);
    // mini matrix with the cells (i, sigma(i)) filled
    const { cell, gap } = TABLE.mini, w = n * cell + (n - 1) * gap;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const on = t.sigma[i] === j;
      svg('rect', {
        x: C.mini - w / 2 + j * (cell + gap), y: y - w / 2 + i * (cell + gap), width: cell, height: cell, rx: 2.5,
        fill: on ? col(i) : '#e3e6ea',
      }, g);
    }
    txt(C.sign, [{ rm: t.sign > 0 ? '+1' : `${MINUS}1` }]);
    const prod: Piece[] = [];
    t.factors.forEach((f, i) => { if (i) prod.push({ rm: ' · ' }); prod.push({ rm: String(f), fill: col(i) }); });
    txt(C.product, prod);
    txt(C.families, [{ rm: String(t.product) }]);
    txt(C.contribution, [{ rm: signed(t.contribution) }], 32);
    return { g, zero: t.product === 0n, y };
  });

  const gTotal = svg('g', {}, gTable);
  const yLine = TABLE.y0 + (s2.terms.length - 0.5) * TABLE.rowH + 6;
  svg('line', { x1: C.families - 60, x2: C.contribution + 60, y1: yLine, y2: yLine, stroke: COLORS.ink, 'stroke-width': 2.5 }, gTotal);
  const yTot = yLine + 40;
  label(gTotal, [{ t: 'sum' }], { x: C.families, y: yTot }, -Math.PI / 2, 24, COLORS.muted, { class: 'ui' });
  const sum = s2.terms.reduce((s, t) => s + t.contribution, 0n);
  label(gTotal, [{ rm: String(sum) }], { x: C.contribution, y: yTot }, -Math.PI / 2, 40, COLORS.ink, { 'font-weight': 700 });
  label(gTotal, [{ rm: '= det ' }, { it: 'M' }], { x: C.contribution + 42, y: yTot }, 0, 32, COLORS.ink);

  // ---------- per frame
  return (v: View): void => {
    const keep = 1 - v.graphFade;
    setFormula(v.formulaIn * (1 - v.finalIn));
    setFinal(v.finalIn);
    setSigmaLine(v.permIn * keep);
    setSignLine(v.signIn * keep);
    setProdLine(v.prodIn * keep);
    setDetLine(v.detIn);

    // pairing: cells (i, sigma(i)) and sinks take the colour of their row
    cellMarks.forEach(r => fade(r, v.permIn * keep));
    h.sinkMarks.forEach((m, j) => {
      const c = mixHex(COLORS.sink, col(inverse[j]), v.pairIn * keep); // back to red once all permutations are on screen
      attr(m.ring, 'stroke', c);
      attr(m.dot, 'fill', c);
      attr(h.sinkLabels[j], 'fill', c);
      attr(h.matColLabels[j], 'fill', c);
    });

    // paths per source and their counts
    srcPathEls.forEach((list, i) => {
      const p = clamp01((v.srcPaths - i) / 0.7);
      list.forEach(pv => h.drawPath(pv, p, v.srcPathsAlpha));
      fade(badges[i], clamp01((v.srcPaths - i - 0.35) / 0.3) * v.srcPathsAlpha);
    });

    // families flashed one after another; the last one stays
    famVisuals.forEach((paths: PathVisual[], q) => {
      const local = v.famFlash - q;
      const last = q === F - 1;
      const alpha = local <= 0 ? 0 : last ? 1 : local < 0.8 ? 1 : clamp01((1 - local) / 0.2);
      paths.forEach(pv => h.drawPath(pv, clamp01(local / 0.35), alpha));
    });
    const shown = F === 0 ? 0 : Math.floor((Math.min(F, Math.max(0, v.famFlash + 0.65)) / F) * total + 1e-9);
    counterNum.textContent = String(Math.min(total, shown));
    fade(counter, v.famCntIn);

    fade(h.gGraph, keep);

    // table
    fade(head, clamp01(v.tableIn * 2));
    rows.forEach((row, r) => {
      const p = clamp01(v.tableIn - r);
      fade(row.g, p * (row.zero ? 0.38 : 1));
      attr(row.g, 'transform', `translate(${((1 - p) * -24).toFixed(1)} 0)`);
    });
    fade(gTotal, v.totalIn);
  };
}
