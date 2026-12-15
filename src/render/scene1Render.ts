/**
 * Scene 1 renderer: (data, view) -> SVG.
 * All elements are created once from the data; each call to the returned function
 * only sets attributes from the view parameters, so it is cheap to run every frame.
 */
import katex from 'katex';
import type { Path, VertexId } from '../core/dag';
import type { Scene1Data } from '../core/lgvExample';
import type { View } from '../film/view';
import { clamp01, cumulativeLengths, freeGaps, lerp, offsetPolyline, pathD, pointAt, stagger, type Pt } from './geometry';
import { attr, fade, indexed, richText, svg, type Piece } from './svg';

export const VIEWBOX = { w: 1600, h: 900 } as const;

/**
 * Colour convention for the whole film: row i of M, the source A_i and every path
 * starting at A_i share COLORS.row[i]. Sinks are red until a permutation pairs them.
 */
export const COLORS = {
  ink: '#1f2328',
  muted: '#6b7280',
  edge: '#a3a9b2',
  vertex: '#ffffff',
  sink: '#be123c',
  row: ['#2563eb', '#d97706', '#9333ea'],
  cellHi: '#e3ebfb',
} as const;
export const rowColor = (i: number): string => COLORS.row[i % COLORS.row.length];

const SX = 200;            // px between columns of the layout
const SY = 168;            // px between rows
const CY = 470;            // vertical centre of the graph
const SHIFT_X = -282;      // graph offset when the matrix is shown
export const VR = 14;      // vertex radius
const LANE = 8;             // spacing between parallel paths drawn at the same time
const MAT = { x0: 1205, y0: 300, cell: 96 };
const COUNTER = { y: 122, w: 340, h: 118 };

export interface PathVisual {
  el: SVGPathElement;
  head: SVGCircleElement;
  pts: Pt[];
  cum: number[];
  len: number;
}

const easeOutBack = (p: number): number => 1 + 2.4 * Math.pow(p - 1, 3) + 1.4 * Math.pow(p - 1, 2);
const bump = (f: number): number => (f > 0 && f < 1 ? Math.sin(Math.PI * Math.min(1, f * 1.25)) : 0);

function anchorFor(angle: number): { anchor: string } {
  const c = Math.cos(angle);
  return { anchor: c > 0.35 ? 'start' : c < -0.35 ? 'end' : 'middle' };
}

/** A label placed next to point p, on the side given by `angle`. */
export function label(parent: Element, pieces: Piece[], p: Pt, angle: number, size: number, fill: string, extra: Record<string, string | number> = {}): SVGTextElement {
  return richText(parent, pieces, {
    x: p.x, y: p.y, 'font-size': size, fill, 'text-anchor': anchorFor(angle).anchor, 'dominant-baseline': 'central', ...extra,
  });
}

/** What later scenes reuse from scene 1: layers, layout and path drawing. */
export interface Scene1Handles {
  root: SVGSVGElement;
  overlay: HTMLElement;
  /** graph layers (they move with the graph); paths go under the vertices, labels above */
  gGraph: SVGGElement;
  gPaths: SVGGElement;
  gLabels: SVGGElement;
  /** matrix layers; gMatrixBack lies under the numbers */
  gMatrix: SVGGElement;
  gMatrixBack: SVGGElement;
  at(id: VertexId): Pt;
  mainDir(id: VertexId): number;
  polar(id: VertexId, angle: number, dist: number): Pt;
  makePath(path: Path, lane: number, color: string, width: number): PathVisual;
  drawPath(pv: PathVisual, p: number, alpha: number, width?: number): void;
  lanes(m: number): (k: number) => number;
  sinkMarks: { ring: SVGCircleElement; dot: SVGCircleElement }[];
  sinkLabels: SVGTextElement[];
  matColLabels: SVGTextElement[];
  cellCenter(i: number, j: number): Pt;
  cellSize: number;
  /** horizontal offset of the graph once the matrix is on screen */
  shiftedDx: number;
}

export function createScene1Renderer(
  root: SVGSVGElement, overlay: HTMLElement, data: Scene1Data,
  /** counter: false hides the "paths from A_i to B_j" box and the number flying from it (the short film). */
  opts: { counter?: boolean } = {},
): { render: (v: View) => void; handles: Scene1Handles } {
  const showCounter = opts.counter ?? true;
  const { graph, sources, sinks, M } = data;
  root.setAttribute('viewBox', `0 0 ${VIEWBOX.w} ${VIEWBOX.h}`);
  root.replaceChildren();
  overlay.replaceChildren();

  // ---------- layout from the graph's own coordinates
  const xs = graph.vertices.map(v => v.x), ys = graph.vertices.map(v => v.y);
  const midX = (Math.min(...xs) + Math.max(...xs)) / 2, midY = (Math.min(...ys) + Math.max(...ys)) / 2;
  const pos = new Map<VertexId, Pt>(graph.vertices.map(v => [v.id, { x: VIEWBOX.w / 2 + (v.x - midX) * SX, y: CY + (v.y - midY) * SY }]));
  const at = (id: VertexId): Pt => pos.get(id)!;
  const nbrs = new Map<VertexId, Pt[]>(graph.vertices.map(v => [v.id, []]));
  for (const e of graph.edges) { nbrs.get(e.from)!.push(at(e.to)); nbrs.get(e.to)!.push(at(e.from)); }
  const gaps = new Map(graph.vertices.map(v => [v.id, freeGaps(at(v.id), nbrs.get(v.id)!)]));
  const isTerminal = (id: VertexId): boolean => sources.includes(id) || sinks.includes(id);

  /** Direction of the A/B label: the middle of the widest free gap. */
  const mainDir = (id: VertexId): number => gaps.get(id)![0].mid;
  /** Direction for a second label (v_t) next to a vertex that may already carry an A/B label. */
  function secondDir(id: VertexId): number {
    const [first, second] = gaps.get(id)!;
    if (!isTerminal(id)) return first.mid;
    if (second && second.size >= 1.7) return second.mid; // another wide gap (about 100 degrees or more)
    const c1 = first.mid + first.size / 4, c2 = first.mid - first.size / 4; // otherwise share the widest one
    return Math.sin(c1) <= Math.sin(c2) ? c1 : c2; // prefer the one higher up
  }
  const polar = (id: VertexId, angle: number, dist: number): Pt => ({ x: at(id).x + Math.cos(angle) * dist, y: at(id).y + Math.sin(angle) * dist });

  // ---------- layers
  const gGraph = svg('g', {}, root);
  const gEdges = svg('g', {}, gGraph);
  const gHalos = svg('g', {}, gGraph);
  const gPaths = svg('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, gGraph);
  const gVerts = svg('g', {}, gGraph);
  const gLabels = svg('g', { class: 'halo' }, gGraph);
  const gCounter = svg('g', {}, gGraph);
  const gMatrix = svg('g', {}, root);

  // ---------- edges (drawn left to right)
  function makeEdge(parent: Element, from: VertexId, to: VertexId, color: string, width: number) {
    const a = at(from), b = at(to);
    const d = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
    const start = { x: a.x + ux * (VR + 3), y: a.y + uy * (VR + 3) };
    const tip = { x: b.x - ux * (VR + 3), y: b.y - uy * (VR + 3) };
    const AL = 14, AW = 6.5;
    const base = { x: tip.x - ux * AL, y: tip.y - uy * AL };
    const end = { x: base.x + ux * 3, y: base.y + uy * 3 };
    const len = Math.hypot(end.x - start.x, end.y - start.y);
    const line = svg('line', {
      x1: start.x, y1: start.y, x2: end.x, y2: end.y, stroke: color, 'stroke-width': width,
      'stroke-linecap': 'round', 'stroke-dasharray': `${len + 1} ${len + 1}`,
    }, parent);
    const head = svg('path', {
      d: `M${tip.x} ${tip.y} L${base.x - uy * AW} ${base.y + ux * AW} L${base.x + uy * AW} ${base.y - ux * AW} Z`, fill: color,
    }, parent);
    return { line, head, len };
  }
  const order = (a: VertexId, b: VertexId): number => at(a).x - at(b).x || at(a).y - at(b).y;
  const edges = [...graph.edges].sort((e, f) => order(e.from, f.from) || order(e.to, f.to))
    .map(e => makeEdge(gEdges, e.from, e.to, COLORS.edge, 2.6));

  // ---------- activity halos (which A_i and B_j are being counted)
  const halo = (id: VertexId, color: string) => svg('circle', { cx: at(id).x, cy: at(id).y, r: VR + 17, fill: color, 'fill-opacity': 0.16 }, gHalos);
  const srcHalos = sources.map((id, i) => halo(id, rowColor(i)));
  const sinkHalos = sinks.map(id => halo(id, COLORS.sink));

  // ---------- paths
  function makePath(path: Path, lane: number, color: string, width: number): PathVisual {
    const pts = offsetPolyline(path.map(at), lane);
    const cum = cumulativeLengths(pts);
    const len = cum[cum.length - 1];
    const el = svg('path', { d: pathD(pts), stroke: color, 'stroke-width': width, 'stroke-dasharray': `${len + 1} ${len + 1}` }, gPaths);
    const head = svg('circle', { r: width * 0.95, fill: color, stroke: '#fff', 'stroke-width': 2.5 }, gPaths);
    return { el, head, pts, cum, len };
  }
  function drawPath(pv: PathVisual, p: number, alpha: number, width?: number): void {
    attr(pv.el, 'stroke-dashoffset', (pv.len + 1) * (1 - p));
    fade(pv.el, p > 0 ? alpha : 0);
    if (width !== undefined) attr(pv.el, 'stroke-width', width);
    // the bead at the tip; its position is always set so the DOM depends only on p
    const q = pointAt(pv.pts, pv.cum, clamp01(p) * pv.len);
    attr(pv.head, 'cx', q.x); attr(pv.head, 'cy', q.y);
    fade(pv.head, p > 0 && p < 1 ? alpha : 0);
  }
  const lanes = (m: number) => (k: number) => (k - (m - 1) / 2) * LANE;
  const edgeKeys = (p: Path): string[] => p.slice(1).map((v, k) => `${p[k]}>${v}`);

  // all A_i -> B_j paths. The focus entry shows them one at a time, right on the edges;
  // the other entries flash all their paths at once, side by side in lanes.
  const cellPaths = data.paths.map((row, i) => row.map((list, j) => {
    const isFocus = i === data.focus.i && j === data.focus.j;
    return list.map((p, k) => makePath(p, isFocus ? 0 : lanes(list.length)(k), rowColor(i), 5));
  }));
  // the family: lanes only if two of its paths share an edge (sharing a vertex needs none)
  const famEdgeUse = new Map<string, number>();
  for (const p of data.family.paths) for (const e of new Set(edgeKeys(p))) famEdgeUse.set(e, (famEdgeUse.get(e) ?? 0) + 1);
  const famLane = [...famEdgeUse.values()].some(c => c > 1) ? LANE : 0;
  const famPaths = data.family.paths.map((p, i) => makePath(p, (i - (data.family.paths.length - 1) / 2) * famLane, rowColor(i), 6));
  // the example path (on top), in the colour of the source it starts from
  const exColor = rowColor(data.example.i);
  const ex = makePath(data.example.path, 0, exColor, 7);

  // ---------- vertices
  const vertexOrder = [...graph.vertices].sort((a, b) => order(a.id, b.id));
  const vertexEls = vertexOrder.map(v => {
    const g = svg('g', {}, gVerts);
    svg('circle', { r: VR, fill: COLORS.vertex, stroke: COLORS.ink, 'stroke-width': 2.6 }, g);
    return { g, p: at(v.id) };
  });
  function terminalMark(id: VertexId, color: string) {
    const g = svg('g', {}, gVerts);
    const ring = svg('circle', { r: VR + 6, fill: 'none', stroke: color, 'stroke-width': 4 }, g);
    const dot = svg('circle', { r: VR - 5, fill: color }, g);
    return { g, ring, dot, p: at(id) };
  }
  const srcMarks = sources.map((id, i) => terminalMark(id, rowColor(i)));
  const sinkMarks = sinks.map(id => terminalMark(id, COLORS.sink));
  const srcLabels = sources.map((id, i) => label(gLabels, indexed('A', i + 1), polar(id, mainDir(id), 40), mainDir(id), 34, rowColor(i)));
  const sinkLabels = sinks.map((id, j) => label(gLabels, indexed('B', j + 1), polar(id, mainDir(id), 40), mainDir(id), 34, COLORS.sink));

  // v_0 ... v_k next to the example path
  const exCum = ex.cum;
  const vLabels = data.example.path.map((id, t) => {
    const ang = secondDir(id);
    return label(gLabels, indexed('v', t), polar(id, ang, 44), ang, 27, exColor);
  });

  // ---------- counter (counts the paths of the focus entry)
  const { focus } = data;
  const focusM = Number(M[focus.i][focus.j]);
  const cx = VIEWBOX.w / 2;
  svg('rect', {
    x: cx - COUNTER.w / 2, y: COUNTER.y - COUNTER.h / 2, width: COUNTER.w, height: COUNTER.h, rx: 14,
    fill: '#fff', stroke: '#d5d9df', 'stroke-width': 1.5,
  }, gCounter);
  label(gCounter, [{ t: 'paths from ' }, ...indexed('A', focus.i + 1), { t: ' to ' }, ...indexed('B', focus.j + 1)],
    { x: cx, y: COUNTER.y - 30 }, -Math.PI / 2, 23, COLORS.muted, { class: 'ui' });
  const counterNum = svg('text', { x: cx, y: COUNTER.y + 20, 'font-size': 50, fill: COLORS.ink, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'm-rm' }, gCounter);

  // ---------- matrix
  const matCx = MAT.x0 + 1.5 * MAT.cell;
  label(gMatrix, [{ it: 'M' }], { x: matCx, y: MAT.y0 - 100 }, -Math.PI / 2, 50, COLORS.ink);
  const matColLabels = sinks.map((_, j) => label(gMatrix, indexed('B', j + 1), { x: MAT.x0 + (j + 0.5) * MAT.cell, y: MAT.y0 - 34 }, -Math.PI / 2, 28, COLORS.sink));
  sources.forEach((_, i) => label(gMatrix, indexed('A', i + 1), { x: MAT.x0 - 34, y: MAT.y0 + (i + 0.5) * MAT.cell }, Math.PI, 28, rowColor(i)));
  const gMatrixBack = svg('g', {}, gMatrix);
  const x1 = MAT.x0 + sinks.length * MAT.cell, y1 = MAT.y0 + sources.length * MAT.cell;
  const bracket = { fill: 'none', stroke: COLORS.ink, 'stroke-width': 3, 'stroke-linejoin': 'round' };
  svg('path', { d: `M${MAT.x0 + 8} ${MAT.y0 - 6} H${MAT.x0 - 4} V${y1 + 6} H${MAT.x0 + 8}`, ...bracket }, gMatrix);
  svg('path', { d: `M${x1 - 8} ${MAT.y0 - 6} H${x1 + 4} V${y1 + 6} H${x1 - 8}`, ...bracket }, gMatrix);
  const cellCenter = (i: number, j: number): Pt => ({ x: MAT.x0 + (j + 0.5) * MAT.cell, y: MAT.y0 + (i + 0.5) * MAT.cell });
  const cells = M.map((row, i) => row.map((m, j) => {
    const c = cellCenter(i, j);
    const hi = svg('rect', { x: c.x - MAT.cell / 2 + 5, y: c.y - MAT.cell / 2 + 5, width: MAT.cell - 10, height: MAT.cell - 10, rx: 10, fill: COLORS.cellHi }, gMatrix);
    const num = svg('text', { x: c.x, y: c.y, 'font-size': 44, fill: COLORS.ink, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'm-rm' }, gMatrix);
    num.textContent = m.toString();
    return { hi, num, c };
  }));
  const flyer = svg('text', { 'font-size': 50, fill: COLORS.ink, 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'm-rm' }, root);
  flyer.textContent = String(focusM);

  // ---------- sigma panel (HTML overlay, KaTeX)
  const sigma = data.family.sigma;
  const panel = document.createElement('div');
  panel.className = 'sigma-panel';
  const tex = (s: string): string => katex.renderToString(s, { throwOnError: true });
  const topRow = sigma.map((_, i) => i + 1).join(' & '), botRow = sigma.map(j => j + 1).join(' & ');
  panel.innerHTML =
    `<div class="sigma">${tex(String.raw`\sigma = \begin{pmatrix} ${topRow} \\ ${botRow} \end{pmatrix}`)}</div>` +
    sigma.map((j, i) =>
      `<div class="leg">${tex(String.raw`\textcolor{${rowColor(i)}}{P_${i + 1}}\colon A_${i + 1} \to B_{\sigma(${i + 1})} = B_${j + 1}`)}</div>`).join('');
  overlay.appendChild(panel);
  let panelOpacity = -1;

  const handles: Scene1Handles = {
    root, overlay, gGraph, gPaths, gLabels, gMatrix, gMatrixBack, at, mainDir, polar, makePath, drawPath, lanes,
    sinkMarks, sinkLabels, matColLabels, cellCenter, cellSize: MAT.cell, shiftedDx: SHIFT_X,
  };

  // ---------- per-frame update
  const render = (v: View): void => {
    const dx = SHIFT_X * v.graphShift;
    attr(gGraph, 'transform', `translate(${dx.toFixed(2)} 0)`);

    // graph
    vertexEls.forEach((el, k) => {
      const p = stagger(v.vertIn, k, vertexEls.length, 3);
      fade(el.g, p);
      attr(el.g, 'transform', `translate(${el.p.x} ${el.p.y}) scale(${(0.3 + 0.7 * easeOutBack(p)).toFixed(3)})`);
    });
    edges.forEach((e, k) => {
      const p = stagger(v.edgeIn, k, edges.length, 4);
      attr(e.line, 'stroke-dashoffset', (e.len + 1) * (1 - p));
      fade(e.line, p > 0 ? 1 : 0);
      fade(e.head, clamp01((p - 0.75) / 0.25));
    });

    // sources and sinks
    const marks = (list: typeof srcMarks, labels: SVGTextElement[], t: number) => list.forEach((m, k) => {
      const p = stagger(t, k, list.length, 1.6);
      fade(m.g, p);
      attr(m.g, 'transform', `translate(${m.p.x} ${m.p.y}) scale(${(0.4 + 0.6 * easeOutBack(p)).toFixed(3)})`);
      fade(labels[k], clamp01(p * 1.5 - 0.3));
    });
    marks(srcMarks, srcLabels, v.srcIn);
    marks(sinkMarks, sinkLabels, v.sinkIn);

    // example path with v_0 ... v_k
    drawPath(ex, v.exDraw, v.exAlpha);
    vLabels.forEach((el, t) => fade(el, v.exDraw > 0 ? clamp01((v.exDraw * ex.len - exCum[t]) / 40 + 1) * v.exAlpha : 0));

    // family
    [v.fam1, v.fam2, v.fam3].forEach((p, i) => { if (famPaths[i]) drawPath(famPaths[i], p, v.famAlpha); });
    const so = Math.round(v.sigmaIn * 100) / 100;
    if (so !== panelOpacity) {
      panelOpacity = so;
      panel.style.opacity = String(so);
      panel.style.transform = `translateY(${((1 - so) * 12).toFixed(1)}px)`;
      panel.style.visibility = so > 0 ? 'visible' : 'hidden';
    }

    // counting the focus entry
    const srcAct = sources.map(() => 0), sinkAct = sinks.map(() => 0);
    srcAct[focus.i] = Math.max(srcAct[focus.i], v.cntIn);
    sinkAct[focus.j] = Math.max(sinkAct[focus.j], v.cntIn);
    fade(gCounter, showCounter ? v.cntIn : 0);
    const counted = Math.max(0, Math.min(focusM, Math.floor(v.cntPath + 0.25)));
    counterNum.textContent = String(counted);
    const sinceLast = v.cntPath + 0.25 - Math.floor(v.cntPath + 0.25);
    const pulse = counted > 0 && v.cntPath < focusM + 0.25 ? 1 + 0.35 * (1 - clamp01(sinceLast / 0.2)) : 1;
    attr(counterNum, 'transform', `translate(${cx} ${COUNTER.y + 20}) scale(${pulse.toFixed(3)}) translate(${-cx} ${-(COUNTER.y + 20)})`);
    fade(counterNum, v.cntFly > 0 ? 0 : 1);

    cellPaths[focus.i][focus.j].forEach((pv, k) => {
      const local = v.cntPath - k;
      const ghost = clamp01((local - 0.85) / 0.15);
      drawPath(pv, clamp01(local / 0.75), (1 - 0.65 * ghost) * v.cntIn, 5 - 1.5 * ghost);
    });

    // filling the other entries
    data.fillOrder.forEach(({ i, j }, q) => {
      const f = clamp01(v.fill - q);
      const alpha = f <= 0 || f >= 1 ? 0 : f < 0.7 ? 1 : 1 - (f - 0.7) / 0.3;
      cellPaths[i][j].forEach(pv => drawPath(pv, clamp01(f / 0.45), alpha));
      const b = bump(f);
      srcAct[i] = Math.max(srcAct[i], b);
      sinkAct[j] = Math.max(sinkAct[j], b);
      const cellEl = cells[i][j];
      fade(cellEl.hi, b);
      const shown = clamp01((f - 0.45) / 0.08);
      const pop = 1 + 0.45 * (1 - clamp01((f - 0.45) / 0.3));
      fade(cellEl.num, shown);
      attr(cellEl.num, 'transform', `translate(${cellEl.c.x} ${cellEl.c.y}) scale(${pop.toFixed(3)}) translate(${-cellEl.c.x} ${-cellEl.c.y})`);
    });
    srcHalos.forEach((h, i) => fade(h, srcAct[i]));
    sinkHalos.forEach((h, j) => fade(h, sinkAct[j]));

    // the focus entry flies from the counter into its cell
    const fc = cells[focus.i][focus.j];
    fade(fc.hi, v.cntIn);
    fade(fc.num, v.cntFly >= 1 ? 1 : 0);
    fade(flyer, showCounter && v.cntFly > 0 && v.cntFly < 1 ? 1 : 0);
    const arc = Math.sin(Math.PI * v.cntFly) * -60;
    attr(flyer, 'x', lerp(cx + dx, fc.c.x, v.cntFly));
    attr(flyer, 'y', lerp(COUNTER.y + 20, fc.c.y, v.cntFly) + arc);
    attr(flyer, 'font-size', lerp(50, 44, v.cntFly));

    fade(gMatrix, v.matIn);
  };
  return { render, handles };
}
