/**
 * Short film: the directed graph on the lattice points of the hexagon picture (the graph G of
 * the full film's scene 5, here unsheared), drawn on the tiling picture's middle layer:
 * above the rhombi, below the paths. Steps +e1 and +e2 are its edges; sources A_k and sinks B_k
 * are marked and numbered. After the shear: the width and height between A_1 and B_2 (two sides
 * of their rectangle only) and the binomial formula for the number of paths.
 */
import katex from 'katex';
import { hexagonGraph, latticeOf, uwOf } from '../core/hexagonLgv';
import type { LatticePoint } from '../core/tiling';
import type { ShortView } from '../short/shortFilm';
import { clamp01, stagger, type Pt } from './geometry';
import { COLORS, label, rowColor } from './scene1Render';
import { overlayBox, overlayPanel } from './overlay';
import type { Scene4Renderer } from './scene4Render';
import { attr, fade, indexed, svg } from './svg';

const VR = 9;

export function createShortGraphRenderer(s4: Scene4Renderer, overlay: HTMLElement, a: number, b: number, c: number): (v: ShortView) => void {
  const G = hexagonGraph(a, b, c);
  const lat = (id: string): LatticePoint => latticeOf(uwOf(id), a, b, c);
  const root = svg('g', {}, s4.midLayer);
  const gEdges = svg('g', {}, root);
  const gVerts = svg('g', {}, root);
  const gEnds = svg('g', {}, root);
  const gLabels = svg('g', { class: 'halo' }, gEnds);

  const edges = G.graph.edges.map(e => ({
    from: lat(e.from), to: lat(e.to),
    line: svg('line', { stroke: COLORS.edge, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, gEdges),
    head: svg('path', { fill: COLORS.edge }, gEdges),
  }));
  const verts = G.graph.vertices.map(v => ({
    p: lat(v.id),
    el: svg('circle', { r: VR, fill: COLORS.vertex, stroke: COLORS.ink, 'stroke-width': 2.2 }, gVerts),
  }));
  const mark = (id: string, color: string) => ({
    p: lat(id),
    ring: svg('circle', { r: VR + 6, fill: 'none', stroke: color, 'stroke-width': 3.5 }, gEnds),
    dot: svg('circle', { r: VR - 3.5, fill: color }, gEnds),
  });
  const srcMarks = G.sources.map((id, k) => mark(id, rowColor(k)));
  const sinkMarks = G.sinks.map(id => mark(id, COLORS.sink));
  const srcLabels = G.sources.map((_, k) => label(gLabels, indexed('A', k + 1), { x: 0, y: 0 }, Math.PI, 30, rowColor(k)));
  const sinkLabels = G.sinks.map((_, k) => label(gLabels, indexed('B', k + 1), { x: 0, y: 0 }, 0, 30, COLORS.sink));

  // width and height of the rectangle with opposite corners A_1 and B_2 (only these two sides)
  const A = uwOf(G.sources[0]), B = uwOf(G.sinks[Math.min(1, c - 1)]);
  const W = B.u - A.u, H = B.w - A.w;
  const cornerLat = latticeOf({ u: B.u, w: A.w }, a, b, c);
  const WH_COLOR = '#0f766e';
  const gWH = svg('g', {}, root);
  const dim = () => ({
    line: svg('line', { stroke: WH_COLOR, 'stroke-width': 4, 'stroke-linecap': 'round' }, gWH),
    ticks: [0, 1].map(() => svg('line', { stroke: WH_COLOR, 'stroke-width': 3, 'stroke-linecap': 'round' }, gWH)),
  });
  const wDim = dim(), hDim = dim();
  const gWHLabels = svg('g', { class: 'halo' }, gWH);
  const wLabel = label(gWHLabels, [{ it: 'w' }, { t: ` = ${W}` }], { x: 0, y: 0 }, Math.PI / 2, 28, WH_COLOR);
  const hLabel = label(gWHLabels, [{ it: 'h' }, { t: ` = ${H}` }], { x: 0, y: 0 }, 0, 28, WH_COLOR);
  const OFF = 34;
  const placeDim = (d: ReturnType<typeof dim>, p: Pt, q: Pt, nx: number, ny: number, grow: number): void => {
    const s = { x: p.x + nx * OFF, y: p.y + ny * OFF };
    const e = { x: s.x + (q.x - p.x) * grow, y: s.y + (q.y - p.y) * grow };
    attr(d.line, 'x1', s.x); attr(d.line, 'y1', s.y); attr(d.line, 'x2', e.x); attr(d.line, 'y2', e.y);
    [s, e].forEach((m, i) => {
      attr(d.ticks[i], 'x1', m.x - nx * 10); attr(d.ticks[i], 'y1', m.y - ny * 10);
      attr(d.ticks[i], 'x2', m.x + nx * 10); attr(d.ticks[i], 'y2', m.y + ny * 10);
    });
  };

  // the formula, on the right
  const tex = (s: string): string => katex.renderToString(s, { throwOnError: true, displayMode: true });
  const panel = overlayPanel(overlay, 'short-notes binom');
  const showGeneral = overlayBox(panel, 'line', tex(String.raw`\#\,\text{paths}\ A_i \to B_j = \binom{\textcolor{${WH_COLOR}}{w} + \textcolor{${WH_COLOR}}{h}}{\textcolor{${WH_COLOR}}{w}}`));
  const showExample = overlayBox(panel, 'line', tex(String.raw`\#\,\text{paths}\ \textcolor{${rowColor(0)}}{A_1} \to \textcolor{${COLORS.sink}}{B_2} = \binom{${W} + ${H}}{${W}} = ${binom(W + H, W)}`));

  return (v: ShortView): void => {
    fade(root, 1 - v.shGOut);
    const P = (p: LatticePoint): Pt => s4.project(p);
    edges.forEach((e, k) => {
      const s = P(e.from), t = P(e.to);
      const dx = t.x - s.x, dy = t.y - s.y, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
      const start = { x: s.x + ux * (VR + 2), y: s.y + uy * (VR + 2) };
      const tip = { x: t.x - ux * (VR + 2), y: t.y - uy * (VR + 2) };
      const base = { x: tip.x - ux * 12, y: tip.y - uy * 12 };
      attr(e.line, 'x1', start.x); attr(e.line, 'y1', start.y); attr(e.line, 'x2', base.x + ux * 2); attr(e.line, 'y2', base.y + uy * 2);
      attr(e.head, 'd', `M${tip.x.toFixed(1)} ${tip.y.toFixed(1)} L${(base.x - uy * 5.5).toFixed(1)} ${(base.y + ux * 5.5).toFixed(1)} L${(base.x + uy * 5.5).toFixed(1)} ${(base.y - ux * 5.5).toFixed(1)} Z`);
      // edges appear after the vertices, a few at a time
      const p = stagger(clamp01((v.shG - 0.3) / 0.7), k, edges.length, 4);
      fade(e.line, p); fade(e.head, p);
    });
    verts.forEach(({ p, el }) => {
      const q = P(p);
      attr(el, 'cx', q.x); attr(el, 'cy', q.y);
      fade(el, clamp01(v.shG / 0.3));
    });
    [...srcMarks, ...sinkMarks].forEach(m => {
      const q = P(m.p);
      attr(m.ring, 'cx', q.x); attr(m.ring, 'cy', q.y);
      attr(m.dot, 'cx', q.x); attr(m.dot, 'cy', q.y);
    });
    srcLabels.forEach((el, k) => { const q = P(srcMarks[k].p); attr(el, 'x', q.x - 26); attr(el, 'y', q.y + 2); });
    // the sink whose height is marked moves its label above, out of the way of the height bar
    const up = clamp01(v.shWH * 4);
    sinkLabels.forEach((el, k) => {
      const q = P(sinkMarks[k].p), m = k === Math.min(1, c - 1) ? up : 0;
      attr(el, 'x', q.x + 26 * (1 - m)); attr(el, 'y', q.y + 2 - 32 * m);
      attr(el, 'text-anchor', m > 0.5 ? 'middle' : 'start');
    });
    fade(gEnds, v.shGEnds);

    const pa = P(lat(G.sources[0])), pc = P(cornerLat), pb = P(lat(G.sinks[Math.min(1, c - 1)]));
    const gw = clamp01(v.shWH * 2), gh = clamp01(v.shWH * 2 - 1);
    placeDim(wDim, pa, pc, 0, 1, gw);
    placeDim(hDim, pc, pb, 1, 0, gh);
    fade(gWH, v.shWH > 0 ? 1 : 0);
    [wDim.line, ...wDim.ticks].forEach(el => fade(el, gw > 0 ? 1 : 0));
    [hDim.line, ...hDim.ticks].forEach(el => fade(el, gh > 0 ? 1 : 0));
    attr(wLabel, 'x', (pa.x + pc.x) / 2); attr(wLabel, 'y', pa.y + OFF + 26); fade(wLabel, clamp01(gw * 3 - 2));
    attr(hLabel, 'x', pc.x + OFF + 18); attr(hLabel, 'y', (pc.y + pb.y) / 2); fade(hLabel, clamp01(gh * 3 - 2));
    showGeneral(v.shBinom);
    showExample(v.shBinomEx);
  };
}

function binom(n: number, k: number): number {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}
