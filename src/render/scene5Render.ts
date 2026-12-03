/**
 * Scene 5 renderer: the graph G of the hexagon (in the style of the scene 1 graph, on the
 * lattice points where scene 4's shear left them), the diagonal sweep with the plot of d(s),
 * the matrix M with its binomial entries, family / tiling pairs, and the answer with a table.
 */
import katex from 'katex';
import type { Path, VertexId } from '../core/dag';
import { uwOf, type Scene5Data } from '../core/hexagonLgv';
import { toZ2 } from '../core/strips';
import { hexagonCorners, toXY, type LatticePoint } from '../core/tiling';
import type { View } from '../film/view';
import { clamp01, cumulativeLengths, pathD, stagger, type Pt } from './geometry';
import { overlayBox, overlayPanel } from './overlay';
import { RHOMBUS_COLORS } from './scene0Render';
import { COLORS, label, rowColor, VR } from './scene1Render';
import { PIC } from './scene4Render';
import { attr, fade, indexed, svg, type Piece } from './svg';

const PLOT = { x0: 1135, x1: 1535, mid: 470, unit: 74 };
const MAT = { x0: 1160, y0: 255, cell: 110 };
const SWEEP_COLOR = '#0f766e';
const tex = (s: string, display = false): string => katex.renderToString(s, { throwOnError: true, displayMode: display });
const minus = (x: number | bigint): string => String(x).replace('-', '−');
/** Subscripts that are letters (P_i, P_j) are set in math italic, like the rest of the film's notation. */
const italicSubs = (el: SVGTextElement): SVGTextElement => {
  el.querySelectorAll('tspan').forEach(t => { if (t.getAttribute('font-size') === '0.7em' && /^[a-z]$/.test(t.textContent ?? '')) t.setAttribute('class', 'm-it'); });
  return el;
};

export function createScene5Renderer(root: SVGSVGElement, overlay: HTMLElement, d: Scene5Data): (v: View) => void {
  const { a, b, c, rect } = d;
  const S = a + b;

  // ---------- layout: the lattice points of scene 4's picture after the shear (t = 1)
  const zc = hexagonCorners(a, b, c).map(p => toZ2(p, a, b, c));
  const cu = (Math.min(...zc.map(p => p.x)) + Math.max(...zc.map(p => p.x))) / 2;
  const cw = (Math.min(...zc.map(p => p.y)) + Math.max(...zc.map(p => p.y))) / 2;
  const P = (u: number, w: number): Pt => ({ x: PIC.centre.x + PIC.scale * (u - cu), y: PIC.centre.y - PIC.scale * (w - cw) });
  const at = (id: VertexId): Pt => { const q = uwOf(id); return P(q.u, q.w); };
  const polar = (p: Pt, ang: number, r: number): Pt => ({ x: p.x + Math.cos(ang) * r, y: p.y + Math.sin(ang) * r });

  const g = svg('g', {}, root);
  const gGraph = svg('g', {}, g);
  const gDiag = svg('g', {}, gGraph);
  const gSweep = svg('g', {}, gGraph);
  const gEdges = svg('g', {}, gGraph);
  const gHalos = svg('g', {}, gGraph);
  const gPaths = svg('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gGraph);
  const gVerts = svg('g', {}, gGraph);
  const gMarks = svg('g', { fill: 'none' }, gGraph);
  const gLabels = svg('g', { class: 'halo' }, gGraph);
  const gPlot = svg('g', {}, g);
  const gMat = svg('g', {}, g);
  const gGallery = svg('g', {}, g);

  // ---------- edges and vertices, revealed along the diagonals u + w = s (as in scene 1)
  const level = (id: VertexId): number => { const q = uwOf(id); return q.u + q.w; };
  const edges = [...d.graph.edges].sort((e, f) => level(e.from) - level(f.from) || uwOf(e.from).u - uwOf(f.from).u).map(e => {
    const p = at(e.from), q = at(e.to);
    const L = Math.hypot(q.x - p.x, q.y - p.y), ux = (q.x - p.x) / L, uy = (q.y - p.y) / L;
    const s0 = { x: p.x + ux * (VR + 3), y: p.y + uy * (VR + 3) }, tip = { x: q.x - ux * (VR + 3), y: q.y - uy * (VR + 3) };
    const base = { x: tip.x - ux * 14, y: tip.y - uy * 14 }, end = { x: base.x + ux * 3, y: base.y + uy * 3 };
    const len = Math.hypot(end.x - s0.x, end.y - s0.y);
    const line = svg('line', { x1: s0.x, y1: s0.y, x2: end.x, y2: end.y, stroke: COLORS.edge, 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-dasharray': `${len + 1} ${len + 1}` }, gEdges);
    const head = svg('path', { d: `M${tip.x} ${tip.y} L${base.x - uy * 6.5} ${base.y + ux * 6.5} L${base.x + uy * 6.5} ${base.y - ux * 6.5} Z`, fill: COLORS.edge }, gEdges);
    return { line, head, len };
  });
  const verts = [...d.graph.vertices].sort((x, y) => level(x.id) - level(y.id) || uwOf(x.id).u - uwOf(y.id).u)
    .map(vx => svg('circle', { cx: at(vx.id).x, cy: at(vx.id).y, r: VR, fill: COLORS.vertex, stroke: COLORS.ink, 'stroke-width': 2.6 }, gVerts));

  // sources and sinks, marked as in scene 1
  const gEnds = svg('g', {}, gGraph);
  const mark = (id: VertexId, color: string): void => {
    const p = at(id);
    svg('circle', { cx: p.x, cy: p.y, r: VR + 6, fill: 'none', stroke: color, 'stroke-width': 4 }, gEnds);
    svg('circle', { cx: p.x, cy: p.y, r: VR - 5, fill: color }, gEnds);
  };
  d.sources.forEach((id, k) => mark(id, rowColor(k)));
  d.sinks.forEach(id => mark(id, COLORS.sink));
  const gEndLabels = svg('g', { class: 'halo' }, gGraph);
  d.sources.forEach((id, k) => label(gEndLabels, indexed('A', k + 1), polar(at(id), (3 * Math.PI) / 4, 42), (3 * Math.PI) / 4, 34, rowColor(k)));
  d.sinks.forEach((id, k) => label(gEndLabels, indexed('B', k + 1), polar(at(id), -Math.PI / 4, 42), -Math.PI / 4, 34, COLORS.sink));

  // ---------- diagonals u + w = s, labelled at their lower right end
  const diagEnds = (s: number, ext: number): [Pt, Pt] => {
    const uLo = Math.max(rect.u0, s - rect.w1), uHi = Math.min(rect.u1, s - rect.w0);
    return [P(uLo - ext, s - uLo + ext), P(uHi + ext, s - uHi - ext)];
  };
  const gDiagLab = svg('g', {}, gDiag); // static labels, only in the graph step
  for (let s = rect.u0 + rect.w0; s <= rect.u1 + rect.w1; s++) {
    const [p, q] = diagEnds(s, 0.3);
    const [, ql] = diagEnds(s, 0.55);
    svg('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: COLORS.muted, 'stroke-width': 1.8, 'stroke-dasharray': '6 7' }, gDiag);
    label(gDiagLab, [{ it: 'u' }, { rm: ' + ' }, { it: 'w' }, { rm: ` = ${minus(s)}` }], { x: ql.x + 4, y: ql.y + 8 }, 0, 21, COLORS.muted, { class: 'halo' });
  }

  // ---------- paths
  const makePath = (p: Path, color: string, width: number) => {
    const pts = p.map(at);
    const cum = cumulativeLengths(pts), len = cum[cum.length - 1];
    const el = svg('path', { d: pathD(pts), stroke: color, 'stroke-width': width, 'stroke-dasharray': `${len + 1} ${len + 1}` }, gPaths);
    return (progress: number, alpha: number): void => { attr(el, 'stroke-dashoffset', (len + 1) * (1 - progress)); fade(el, progress > 0 ? alpha : 0); };
  };
  const X = d.crossing;
  // P_i and P_j: highlighted by a wide soft underlay, and labelled on the graph
  const crossGlow = X.family.paths.map((p, k) => makePath(p, rowColor(k), 22));
  const crossPaths = X.family.paths.map((p, k) => makePath(p, rowColor(k), 6));
  const gPathLabels = svg('g', { class: 'halo' }, gLabels);
  const avoid: Pt[] = [...X.family.paths.flat().map(at), ...d.sources.map(at), ...d.sinks.map(at)];
  [X.i, X.j].forEach((k, r) => {
    const p = X.family.paths[k];
    let best = at(p[0]), score = -Infinity;
    for (let e = 1; e < p.length; e++) {
      const a0 = at(p[e - 1]), a1 = at(p[e]);
      const L = Math.hypot(a1.x - a0.x, a1.y - a0.y), nx = -(a1.y - a0.y) / L, ny = (a1.x - a0.x) / L;
      for (const side of [1, -1]) {
        const q = { x: (a0.x + a1.x) / 2 + nx * side * 34, y: (a0.y + a1.y) / 2 + ny * side * 34 };
        const sc = Math.min(...avoid.map(w => Math.hypot(w.x - q.x, w.y - q.y)));
        if (sc > score) { score = sc; best = q; }
      }
    }
    italicSubs(label(gPathLabels, [{ it: 'P' }, { sub: r === 0 ? 'i' : 'j' }], best, -Math.PI / 2, 32, rowColor(k)));
  });
  const niPaths = d.gallery[0].paths.map((p, k) => makePath(p, rowColor(k), 6));
  const fk = d.focus.k - 1, fm = d.focus.m - 1;
  const focusPaths = d.focus.paths.map(p => makePath(p, rowColor(fk), 6));
  const stepPath = makePath(d.focus.paths[0], rowColor(fk), 6);
  const gStepNums = svg('g', { class: 'halo' }, gLabels);
  const stepNums = d.focus.paths[0].slice(1).map((id, s) => {
    const p = at(d.focus.paths[0][s]), q = at(id);
    const dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy);
    return label(gStepNums, [{ rm: String(s + 1) }], { x: (p.x + q.x) / 2 + (dy / L) * 22, y: (p.y + q.y) / 2 - (dx / L) * 22 }, -Math.PI / 2, 22, rowColor(fk));
  });

  // halos on A_k and B_m of the entry being counted
  const haloA = svg('circle', { cx: at(d.sources[fk]).x, cy: at(d.sources[fk]).y, r: VR + 18, fill: rowColor(fk), 'fill-opacity': 0.16 }, gHalos);
  const haloB = svg('circle', { cx: at(d.sinks[fm]).x, cy: at(d.sinks[fm]).y, r: VR + 18, fill: COLORS.sink, 'fill-opacity': 0.16 }, gHalos);

  // ---------- the sweep: the active diagonal u + w = s, the points of P_i and P_j on it, the arrow d(s)
  const sweep = svg('line', { stroke: SWEEP_COLOR, 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-opacity': 0.5 }, gSweep);
  const sweepLabels = X.d.map((_, s) => {
    const [ul] = diagEnds(s, 0.62);
    return label(gLabels, [{ it: 's' }, { rm: ` = ${s}` }], ul, -Math.PI / 2, 28, SWEEP_COLOR, { class: 'halo' });
  });
  const sweepRings = [X.i, X.j].map(k => svg('circle', { r: VR + 8, stroke: rowColor(k), 'stroke-width': 4.5 }, gMarks));
  const dLabel = (s: number): Piece[] => [{ it: 'd' }, { rm: `(${s}) = ${minus(X.d[s])}` }];
  // the arrow goes from the point of P_j horizontally to the column of P_i's point: its signed length is d(s)
  const arrows = X.points.map(([pi, pj], s) => {
    const ga = svg('g', {}, gMarks);
    const a0 = at(pj), ai = at(pi);
    if (X.d[s] === 0) {
      label(ga, dLabel(s), { x: ai.x + 26, y: ai.y - 30 }, 0, 26, SWEEP_COLOR, { class: 'halo' });
      return ga;
    }
    const dir = Math.sign(ai.x - a0.x), y = a0.y;
    const xs = a0.x + dir * (VR + 5), tip = ai.x - dir * 3, base = tip - dir * 16;
    svg('line', { x1: xs, y1: y, x2: base + dir * 2, y2: y, stroke: SWEEP_COLOR, 'stroke-width': 4.5, 'stroke-linecap': 'round' }, ga);
    svg('path', { d: `M${tip} ${y} L${base} ${y - 8} L${base} ${y + 8} Z`, fill: SWEEP_COLOR }, ga);
    svg('line', { x1: ai.x, y1: y, x2: ai.x, y2: ai.y + Math.sign(y - ai.y) * (VR + 9), stroke: SWEEP_COLOR, 'stroke-width': 2.2, 'stroke-dasharray': '5 6' }, ga);
    label(ga, dLabel(s), { x: (xs + tip) / 2, y: y - 26 }, -Math.PI / 2, 26, SWEEP_COLOR, { class: 'halo' });
    return ga;
  });
  const zeroRing = svg('circle', { cx: at(X.vertex).x, cy: at(X.vertex).y, r: VR + 15, stroke: COLORS.ink, 'stroke-width': 5 }, gMarks);
  // d(0) > 0 and d(a + b) < 0 come from the sources and the sinks
  const gEndHint = svg('g', {}, gHalos);
  [d.sources[X.i], d.sources[X.j], d.sinks[X.family.sigma[X.i]], d.sinks[X.family.sigma[X.j]]].forEach((id, n) =>
    svg('circle', { cx: at(id).x, cy: at(id).y, r: VR + 18, fill: n < 2 ? rowColor(n === 0 ? X.i : X.j) : COLORS.sink, 'fill-opacity': 0.18 }, gEndHint));

  // ---------- plot of d(s)
  const dMin = Math.min(0, ...X.d), dMax = Math.max(0, ...X.d);
  const px = (s: number): number => PLOT.x0 + 50 + (s * (PLOT.x1 - PLOT.x0 - 90)) / S;
  const py = (dv: number): number => PLOT.mid - dv * PLOT.unit;
  const Pi: Piece[] = [{ it: 'P', fill: rowColor(X.i) }, { sub: 'i', fill: rowColor(X.i) }];
  const Pj: Piece[] = [{ it: 'P', fill: rowColor(X.j) }, { sub: 'j', fill: rowColor(X.j) }];
  const title: Piece[] = [{ it: 'd' }, { rm: '(' }, { it: 's' }, { rm: ') = ' }, { it: 'u' }, { rm: '(' }, ...Pi, { rm: ') − ' }, { it: 'u' }, { rm: '(' }, ...Pj, { rm: ')' }];
  italicSubs(label(gPlot, title, { x: (PLOT.x0 + PLOT.x1) / 2, y: py(dMax) - 112 }, -Math.PI / 2, 30, COLORS.ink));
  const legend = (P: Piece[], k: number, snk: number): Piece[] =>
    [...P, ...[{ rm: ': ' }, ...indexed('A', k + 1), { rm: ' → ' }, ...indexed('B', snk + 1)].map(q => ({ ...q, fill: rowColor(k) }))];
  italicSubs(label(gPlot, legend(Pi, X.i, X.family.sigma[X.i]), { x: (PLOT.x0 + PLOT.x1) / 2 - 95, y: py(dMax) - 66 }, -Math.PI / 2, 24, COLORS.ink));
  italicSubs(label(gPlot, legend(Pj, X.j, X.family.sigma[X.j]), { x: (PLOT.x0 + PLOT.x1) / 2 + 95, y: py(dMax) - 66 }, -Math.PI / 2, 24, COLORS.ink));
  svg('line', { x1: PLOT.x0 + 20, y1: py(0), x2: PLOT.x1, y2: py(0), stroke: COLORS.ink, 'stroke-width': 2 }, gPlot);
  svg('line', { x1: PLOT.x0 + 20, y1: py(dMax) - 26, x2: PLOT.x0 + 20, y2: py(dMin) + 26, stroke: COLORS.ink, 'stroke-width': 2 }, gPlot);
  for (let dv = dMin; dv <= dMax; dv++) {
    svg('line', { x1: PLOT.x0 + 14, y1: py(dv), x2: PLOT.x0 + 26, y2: py(dv), stroke: COLORS.ink, 'stroke-width': 2 }, gPlot);
    label(gPlot, [{ rm: minus(dv) }], { x: PLOT.x0 + 4, y: py(dv) }, Math.PI, 22, COLORS.muted);
  }
  for (let s = 0; s <= S; s++) label(gPlot, [{ it: 's' }, { rm: ` = ${s}` }], { x: px(s), y: py(dMin) + 54 }, -Math.PI / 2, 21, COLORS.muted);
  // the zero line, marked for the intermediate value theorem
  const ivt = svg('g', {}, gPlot);
  svg('line', { x1: PLOT.x0 + 20, y1: py(0), x2: PLOT.x1, y2: py(0), stroke: SWEEP_COLOR, 'stroke-width': 7, 'stroke-opacity': 0.45, 'stroke-linecap': 'round' }, ivt);
  label(ivt, [{ it: 'd' }, { rm: ' = 0' }], { x: PLOT.x1 - 4, y: py(0) - 22 }, Math.PI, 22, SWEEP_COLOR);
  // hollow markers: d(0) and d(a + b) are known in advance from the sources and the sinks
  const endMarks = [0, S].map(s => svg('circle', { cx: px(s), cy: py(X.d[s]), r: 15, fill: 'none', stroke: SWEEP_COLOR, 'stroke-width': 3, 'stroke-dasharray': '5 4' }, gPlot));
  const segs = X.d.slice(1).map((_, s) => svg('line', { x1: px(s), y1: py(X.d[s]), x2: px(s), y2: py(X.d[s]), stroke: COLORS.ink, 'stroke-width': 3 }, gPlot));
  const dots = X.d.map((dv, s) => svg('circle', { cx: px(s), cy: py(dv), r: 7.5, fill: COLORS.ink }, gPlot));
  const plotZero = svg('circle', { cx: px(X.zero), cy: py(0), r: 17, fill: 'none', stroke: COLORS.ink, 'stroke-width': 4 }, gPlot);
  const readouts = X.points.map(([pi, pj], s) => {
    const ui = uwOf(pi).u, uj = uwOf(pj).u;
    return label(gPlot, [{ it: 'd' }, { rm: `(${s}) = ${minus(ui)} − ${uj < 0 ? `(${minus(uj)})` : minus(uj)} = ${minus(X.d[s])}` }],
      { x: (PLOT.x0 + PLOT.x1) / 2, y: py(dMin) + 112 }, -Math.PI / 2, 28, SWEEP_COLOR);
  });

  // ---------- matrix M
  const cellC = (k: number, m: number): Pt => ({ x: MAT.x0 + (m + 0.5) * MAT.cell, y: MAT.y0 + (k + 0.5) * MAT.cell });
  const x1 = MAT.x0 + c * MAT.cell, y1 = MAT.y0 + c * MAT.cell;
  label(gMat, [{ it: 'M' }], { x: (MAT.x0 + x1) / 2, y: MAT.y0 - 92 }, -Math.PI / 2, 46, COLORS.ink);
  d.sinks.forEach((_, m) => label(gMat, indexed('B', m + 1), { x: cellC(0, m).x, y: MAT.y0 - 34 }, -Math.PI / 2, 28, COLORS.sink));
  d.sources.forEach((_, k) => label(gMat, indexed('A', k + 1), { x: MAT.x0 - 34, y: cellC(k, 0).y }, Math.PI, 28, rowColor(k)));
  const focusBack = svg('rect', { x: MAT.x0 + fm * MAT.cell + 4, y: MAT.y0 + fk * MAT.cell + 4, width: MAT.cell - 8, height: MAT.cell - 8, rx: 10, fill: COLORS.cellHi }, gMat);
  const bracket = { fill: 'none', stroke: COLORS.ink, 'stroke-width': 3, 'stroke-linejoin': 'round' };
  svg('path', { d: `M${MAT.x0 + 8} ${MAT.y0 - 6} H${MAT.x0 - 4} V${y1 + 6} H${MAT.x0 + 8}`, ...bracket }, gMat);
  svg('path', { d: `M${x1 - 8} ${MAT.y0 - 6} H${x1 + 4} V${y1 + 6} H${x1 - 8}`, ...bracket }, gMat);
  const cellText = (k: number, m: number) => svg('text', { x: cellC(k, m).x, y: cellC(k, m).y, 'font-size': 46, fill: COLORS.ink, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'm-rm' }, gMat);
  const focusText = cellText(fk, fm);
  let focusShown = '';
  const others: { el: SVGTextElement; rank: number }[] = [];
  d.M.forEach((row, k) => row.forEach((x, m) => {
    if (k === fk && m === fm) return;
    const el = cellText(k, m);
    el.textContent = String(x);
    others.push({ el, rank: others.length });
  }));

  // notes under the matrix
  const notes = overlayPanel(overlay, 's5-notes');
  const { right, up } = d.focus;
  const N = d.focus.paths.length;
  const setStep1 = overlayBox(notes, 'note', tex(String.raw`b + k - m = ${b} + ${d.focus.k} - ${d.focus.m} = ${right}\ \text{steps right}`));
  const setStep2 = overlayBox(notes, 'note', tex(String.raw`a + m - k = ${a} + ${d.focus.m} - ${d.focus.k} = ${up}\ \text{steps up}`));
  const setChoose = overlayBox(notes, 'note', tex(String.raw`\binom{${S}}{${right}} = ${N}\ \text{ways to choose the steps right}`));
  const setGeneral = overlayBox(notes, 'note', tex(String.raw`M_{km} = \binom{a + b}{b + k - m}`));
  const Z = d.zeroExample;
  const setZero = overlayBox(notes, 'note small',
    tex(String.raw`a = b = ${Z.a},\ c = ${Z.c}\colon\ B_{${Z.m}} = (${Z.B.u}, ${Z.B.w}) \text{ lies left of } A_{${Z.k}} = (${Z.A.u}, ${Z.A.w}),`) +
    '<br>' + tex(String.raw`\text{so } b + k - m = ${Z.right} < 0 \text{ and } M_{${Z.k}${Z.m}} = ${Z.paths}`));
  const detTex = c === 2 ? `${d.M[0][0]} \\cdot ${d.M[1][1]} - ${d.M[0][1]} \\cdot ${d.M[1][0]} = ${d.det}` : String(d.det);
  const setDet = overlayBox(notes, 'note det', tex(String.raw`\det M = ${detTex}`));

  // ---------- top band: the lemma and what it gives, then the answer
  const band = overlayPanel(overlay, 'formula-band');
  const setL1 = overlayBox(band, 'formula', tex(String.raw`\det M = \sum_{(\sigma, P)\ \text{non-intersecting}} \operatorname{sign}(\sigma)`, true));
  const setL2 = overlayBox(band, 'formula', tex(String.raw`\det M = \#\{\text{non-intersecting families}\}`, true));
  const setL3 = overlayBox(band, 'formula', tex(String.raw`\det M = \#\{\text{non-intersecting families}\} = \#\{\text{tilings}\}`, true));
  const setAnswer = overlayBox(band, 'formula', tex(String.raw`\#\{\text{rhombus tilings of the hexagon } a \times b \times c\} = \det\Big[\binom{a + b}{b + k - m}\Big]_{k, m = 1}^{c}`, true));

  // ---------- gallery: non-intersecting families next to the tilings they force
  const CARD = { xs: [230, 610, 990, 1370], ys: [300, 660], unitG: 36, unitT: 44 };
  const cards = d.gallery.map((item, n) => {
    const cx = CARD.xs[n % 4], cy = CARD.ys[Math.floor(n / 4) % 2];
    const gc = svg('g', {}, gGallery);
    // the family on a small copy of G
    const fx = cx - 112, us = rect.u1 - rect.u0, ws = rect.w1 - rect.w0;
    const G = (id: VertexId): Pt => { const q = uwOf(id); return { x: fx + (q.u - rect.u0 - us / 2) * CARD.unitG, y: cy - (q.w - rect.w0 - ws / 2) * CARD.unitG }; };
    for (const e of d.graph.edges) { const p = G(e.from), q = G(e.to); svg('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: '#d3d7dd', 'stroke-width': 1.5 }, gc); }
    item.paths.forEach((p, k) => svg('polyline', { points: p.map(G).map(q => `${q.x},${q.y}`).join(' '), fill: 'none', stroke: rowColor(k), 'stroke-width': 4.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, gc));
    for (const vx of d.graph.vertices) { const p = G(vx.id); svg('circle', { cx: p.x, cy: p.y, r: 3.2, fill: COLORS.ink }, gc); }
    label(gc, [{ rm: '↔' }], { x: cx - 18, y: cy }, -Math.PI / 2, 34, COLORS.muted);
    // the tiling, with the same paths through the lower endpoints of the vertical edges
    const corners = hexagonCorners(a, b, c).map(toXY);
    const mx = (Math.min(...corners.map(q => q.x)) + Math.max(...corners.map(q => q.x))) / 2;
    const my = (Math.min(...corners.map(q => q.y)) + Math.max(...corners.map(q => q.y))) / 2;
    const T = (p: LatticePoint): Pt => { const q = toXY(p); return { x: cx + 80 + (q.x - mx) * CARD.unitT, y: cy + (q.y - my) * CARD.unitT }; };
    for (const r of item.tiling) svg('polygon', { points: r.corners.map(T).map(q => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' '), fill: RHOMBUS_COLORS[r.kind], stroke: '#2b2f36', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, gc);
    svg('polygon', { points: hexagonCorners(a, b, c).map(T).map(q => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' '), fill: 'none', stroke: COLORS.ink, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }, gc);
    item.lattice.forEach((p, k) => svg('polyline', { points: p.map(T).map(q => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' '), fill: 'none', stroke: rowColor(k), 'stroke-width': 3.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, gc));
    return gc;
  });

  // ---------- the answer: table of the determinant next to MacMahon's product
  const table = overlayPanel(overlay, 's5-table');
  const setHead = overlayBox(table, 'row head',
    `<span>${tex('(a, b, c)')}</span><span>${tex(String.raw`\det\big[\binom{a + b}{b + k - m}\big]`)}</span><span>${tex(String.raw`\prod_{i, j} \frac{i + j + c - 1}{i + j - 1}`)}</span>`);
  const rows = d.table.map(r => overlayBox(table, 'row', `<span>${tex(`(${r.a}, ${r.b}, ${r.c})`)}</span><span>${tex(String(r.det))}</span><span>${tex(String(r.product))}</span>`));

  // ---------- per frame
  return (v: View): void => {
    fade(g, v.s5In);
    const graphOn = 1 - v.s5GraphOut;
    fade(gGraph, graphOn);
    const nE = edges.length, nV = verts.length;
    edges.forEach((e, k) => {
      const p = stagger(v.s5Edge, k, nE, 6);
      attr(e.line, 'stroke-dashoffset', (e.len + 1) * (1 - p));
      fade(e.line, p > 0 ? 1 : 0);
      fade(e.head, clamp01(p * 3 - 2));
    });
    verts.forEach((el, k) => fade(el, stagger(v.s5Vert, k, nV, 4)));
    fade(gDiag, v.s5Diag);
    fade(gDiagLab, v.s5DiagLab);
    fade(gEnds, v.s5Ends);
    fade(gEndLabels, v.s5Ends);

    // the diagonal argument: the active diagonal moves one step at a time
    const crossOn = 1 - v.s5CrossOut;
    crossGlow.forEach(draw => draw(v.s5Cross, 0.2 * crossOn));
    crossPaths.forEach(draw => draw(v.s5Cross, crossOn));
    fade(gPathLabels, clamp01(v.s5Cross * 3 - 2) * crossOn);
    const sNow = v.s5Sweep, rnd = Math.max(0, Math.min(S, Math.round(sNow)));
    const settled = clamp01(1 - 2.5 * Math.abs(sNow - rnd)); // 1 while resting on a diagonal, 0 halfway to the next
    const sweepOn = v.s5SweepIn * crossOn;
    const [p0, p1] = diagEnds(sNow, 0.42);
    attr(sweep, 'x1', p0.x); attr(sweep, 'y1', p0.y); attr(sweep, 'x2', p1.x); attr(sweep, 'y2', p1.y);
    fade(sweep, sweepOn);
    sweepLabels.forEach((el, s) => fade(el, s === rnd ? sweepOn * settled : 0));
    X.points[rnd].forEach((id, r) => { attr(sweepRings[r], 'cx', at(id).x); attr(sweepRings[r], 'cy', at(id).y); fade(sweepRings[r], sweepOn * settled); });
    arrows.forEach((ga, s) => fade(ga, s === rnd ? sweepOn * settled : 0));
    fade(zeroRing, v.s5Zero * crossOn);
    fade(gEndHint, v.s5EndHint * crossOn);
    fade(gPlot, v.s5Plot * crossOn);
    fade(ivt, v.s5IVT);
    endMarks.forEach(el => fade(el, v.s5EndHint));
    dots.forEach((el, s) => fade(el, v.s5SweepIn * clamp01((sNow - s) * 5 + 1)));
    segs.forEach((el, s) => {
      const f = clamp01(sNow - s);
      attr(el, 'x2', px(s) + (px(s + 1) - px(s)) * f); attr(el, 'y2', py(X.d[s]) + (py(X.d[s + 1]) - py(X.d[s])) * f);
      fade(el, f > 0 ? v.s5SweepIn : 0);
    });
    readouts.forEach((el, s) => fade(el, s === rnd ? v.s5SweepIn * settled : 0));
    fade(plotZero, v.s5Zero);

    // LGV counts
    niPaths.forEach(draw => draw(v.s5NI, 1));
    setL1(v.s5Lemma); setL2(v.s5Lemma2); setL3(v.s5Lemma3);

    // the entries
    fade(haloA, v.s5Halo); fade(haloB, v.s5Halo);
    const counting = v.s5Count > 0;
    stepPath(clamp01(v.s5Steps), counting ? 0 : v.s5Halo);
    stepNums.forEach((el, s) => fade(el, counting ? 0 : v.s5Halo * clamp01((v.s5Steps - (s * 2) / stepNums.length) * 2)));
    focusPaths.forEach((draw, k) => {
      const local = v.s5Count - k;
      const on = local > 0 && (local <= 1 || (k === N - 1 && v.s5Count >= N));
      draw(on ? clamp01(local * 2.5) : 0, v.s5Halo);
    });
    fade(gMat, v.s5Mat * graphOn);
    fade(focusBack, v.s5Halo);
    const shown = counting ? String(Math.min(N, Math.floor(v.s5Count) + 1)) : '';
    if (shown !== focusShown) { focusText.textContent = shown; focusShown = shown; }
    others.forEach(o => fade(o.el, clamp01(v.s5Fill - o.rank)));
    const notesOn = graphOn;
    setStep1(clamp01(v.s5Steps) * notesOn);
    setStep2(clamp01(v.s5Steps - 1) * notesOn);
    setChoose(clamp01(v.s5Count * 2) * notesOn);
    setGeneral(clamp01(v.s5Fill) * notesOn);
    setZero(v.s5ZeroNote * notesOn);
    setDet(v.s5Det * notesOn);

    // example: family / tiling pairs
    cards.forEach((gc, n) => fade(gc, clamp01(v.s5Gallery - n) * (1 - v.s5GalOut)));

    // the answer
    setAnswer(v.s5Answer);
    setHead(clamp01(v.s5Table));
    rows.forEach((set, k) => set(clamp01(v.s5Table - k)));
  };
}
