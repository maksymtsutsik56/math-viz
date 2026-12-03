/**
 * Scene 0 renderer: the plane cut into triangles, the hexagon a x b x c, rhombi and tilings.
 * Elements are created once from the data; each frame only sets attributes from the view.
 */
import katex from 'katex';
import { HEXAGON_SIDE_NAMES, RHOMBUS_KINDS, tilingFromHeights, toXY, triangleCorners, type LatticePoint, type Rhombus, type RhombusKind } from '../core/tiling';
import type { Scene0Data } from '../core/tilingExample';
import type { View } from '../film/view';
import { clamp01 } from './geometry';
import { overlayBox, overlayPanel } from './overlay';
import { COLORS, label, VIEWBOX } from './scene1Render';
import { attr, fade, svg } from './svg';

/** Flat colours of the three rhombus orientations, used for rhombi in the rest of the film. */
export const RHOMBUS_COLORS: Record<RhombusKind, string> = {
  vertical: '#f2d57e',
  e1: '#8fc9b5',
  e2: '#e9a39c',
};

const L = 140;                       // lattice unit in SVG units
const HEX_CENTRE = { x: 600, y: 485 };
/** Wanted centres of the panel rhombi; each is moved to the nearest place on the grid. */
const PANEL: Record<RhombusKind, { x: number; y: number }> = {
  vertical: { x: 1250, y: 300 },
  e1: { x: 1160, y: 610 },
  e2: { x: 1350, y: 610 },
};
const SQ3 = Math.sqrt(3);
const smooth = (t: number): number => t * t * (3 - 2 * t);

/** Part of the infinite line p + s*d inside the rectangle [x0, x1] x [y0, y1] (Liang-Barsky). */
function clipLine(p: { x: number; y: number }, d: { x: number; y: number }, x0: number, y0: number, x1: number, y1: number) {
  let lo = -Infinity, hi = Infinity;
  for (const [pv, dv, a, b] of [[p.x, d.x, x0, x1], [p.y, d.y, y0, y1]] as const) {
    if (Math.abs(dv) < 1e-12) { if (pv < a || pv > b) return null; continue; }
    const s1 = (a - pv) / dv, s2 = (b - pv) / dv;
    lo = Math.max(lo, Math.min(s1, s2));
    hi = Math.min(hi, Math.max(s1, s2));
  }
  return lo < hi ? { a: { x: p.x + lo * d.x, y: p.y + lo * d.y }, b: { x: p.x + hi * d.x, y: p.y + hi * d.y } } : null;
}

export function createScene0Renderer(root: SVGSVGElement, overlay: HTMLElement, d: Scene0Data): (v: View) => void {
  // ---------- layout: the hexagon centred at HEX_CENTRE
  const cornersXY = d.corners.map(toXY);
  const cx = cornersXY.reduce((s, p) => s + p.x, 0) / 6, cy = cornersXY.reduce((s, p) => s + p.y, 0) / 6;
  const S = (p: LatticePoint) => { const q = toXY(p); return { x: HEX_CENTRE.x + (q.x - cx) * L, y: HEX_CENTRE.y + (q.y - cy) * L }; };
  const pts = (ps: readonly LatticePoint[]): string => ps.map(S).map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const centroid = (ps: readonly LatticePoint[]) => {
    const q = ps.map(S);
    return { x: q.reduce((s, p) => s + p.x, 0) / q.length, y: q.reduce((s, p) => s + p.y, 0) / q.length };
  };

  const g0 = svg('g', {}, root);
  const gLattice = svg('g', {}, g0);
  const gTri = svg('g', {}, g0);
  const gLines = svg('g', { stroke: '#c5cad2', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, gLattice);
  const gPoints = svg('g', { fill: '#8f96a1' }, gLattice);
  const gRh = svg('g', { stroke: '#2b2f36', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, g0);
  const gHex = svg('g', {}, g0);
  const gPanel = svg('g', {}, g0);

  // ---------- lattice: points and the lines in the three directions
  const origin = S({ m: 0, n: 0 });
  const e1 = { x: (SQ3 / 2) * L, y: -L / 2 }, e2 = { x: (SQ3 / 2) * L, y: L / 2 };
  const P = (m: number, n: number) => ({ x: origin.x + m * e1.x + n * e2.x, y: origin.y + m * e1.y + n * e2.y });
  const margin = 20;
  const inStage = (p: { x: number; y: number }, pad: number) => p.x > -pad && p.x < VIEWBOX.w + pad && p.y > -pad && p.y < VIEWBOX.h + pad;
  const points: { el: SVGCircleElement; x: number }[] = [];
  for (let m = -20; m <= 20; m++) for (let n = -20; n <= 20; n++) {
    const p = P(m, n);
    if (inStage(p, 10)) points.push({ el: svg('circle', { cx: p.x, cy: p.y, r: 3.4 }, gPoints), x: p.x });
  }
  points.sort((a, b) => a.x - b.x);
  const lines: { el: SVGLineElement; len: number; dir: number }[][] = [[], [], []];
  const dirs = [{ x: 0, y: 1 }, { x: e1.x / L, y: e1.y / L }, { x: e2.x / L, y: e2.y / L }]; // e1 - e2 (vertical), e1, e2
  for (let k = -40; k <= 40; k++) {
    const through = [P(k, 0), P(0, k), P(k, 0)]; // vertical lines through P(k, 0); e1-lines through P(0, k); e2-lines through P(k, 0)
    through.forEach((p, dIdx) => {
      const seg = clipLine(p, dirs[dIdx], -margin, -margin, VIEWBOX.w + margin, VIEWBOX.h + margin);
      if (!seg) return;
      const len = Math.hypot(seg.b.x - seg.a.x, seg.b.y - seg.a.y);
      const el = svg('line', { x1: seg.a.x, y1: seg.a.y, x2: seg.b.x, y2: seg.b.y, 'stroke-dasharray': `${len + 1} ${len + 1}` }, gLines);
      lines[dIdx].push({ el, len, dir: dIdx });
    });
  }

  // ---------- hexagon: triangles, outline, side names
  for (const k of d.triangles) svg('polygon', { points: pts(triangleCorners(k)), fill: '#e2e9f4', stroke: '#a9b3c2', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, gTri);
  const outlinePts = [...d.corners, d.corners[0]].map(S);
  const perim = outlinePts.slice(1).reduce((s, p, k) => s + Math.hypot(p.x - outlinePts[k].x, p.y - outlinePts[k].y), 0);
  const outline = svg('polyline', {
    points: outlinePts.map(p => `${p.x},${p.y}`).join(' '), fill: 'none', stroke: COLORS.ink, 'stroke-width': 4,
    'stroke-linejoin': 'round', 'stroke-dasharray': `${perim + 1} ${perim + 1}`,
  }, gHex);
  const gSides = svg('g', {}, gHex);
  const hc = HEX_CENTRE;
  d.corners.forEach((c0, k) => {
    const p = S(c0), q = S(d.corners[(k + 1) % 6]);
    const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
    const ang = Math.atan2(mid.y - hc.y, mid.x - hc.x);
    label(gSides, [{ it: HEXAGON_SIDE_NAMES[k] }], { x: mid.x + Math.cos(ang) * 34, y: mid.y + Math.sin(ang) * 34 }, ang, 36, COLORS.ink, { class: 'halo' });
  });
  const bottom = Math.max(...outlinePts.map(p => p.y));
  label(gSides, [{ it: 'a' }, { rm: ' = ' }, { it: 'b' }, { rm: ' = ' }, { it: 'c' }, { rm: ` = ${d.a}` }],
    { x: hc.x, y: bottom + 58 }, Math.PI / 2, 30, COLORS.muted);

  // ---------- rhombus panel: one pair of triangles per orientation, merging into a rhombus.
  // Each rhombus sits on the triangles of the plane: its corners are vertices of the grid
  // (a unit rhombus moved by a whole number of steps to the vertex nearest to its place).
  const unitTiling = tilingFromHeights([[0]], 1, 1, 1);
  const panel = RHOMBUS_KINDS.map(kind => {
    const rh = unitTiling.find(x => x.kind === kind)!;
    const target = PANEL[kind];
    let best: readonly LatticePoint[] = rh.corners, bd = Infinity;
    for (let dm = -30; dm <= 30; dm++) for (let dn = -30; dn <= 30; dn++) {
      const moved = rh.corners.map(p => ({ m: p.m + dm, n: p.n + dn }));
      const c = centroid(moved), dd = Math.hypot(c.x - target.x, c.y - target.y);
      if (dd < bd) { bd = dd; best = moved; }
    }
    const Q = (k: number) => S(best[k]);
    const g = svg('g', {}, gPanel);
    const tri = (ks: number[]) => svg('polygon', {
      points: ks.map(Q).map(p => `${p.x},${p.y}`).join(' '), fill: '#e2e9f4', stroke: '#8f96a1', 'stroke-width': 1.6, 'stroke-linejoin': 'round',
    }, g);
    tri([0, 1, 2]); tri([0, 3, 2]);
    const fill = svg('polygon', {
      points: [0, 1, 2, 3].map(Q).map(p => `${p.x},${p.y}`).join(' '), fill: RHOMBUS_COLORS[kind], stroke: '#2b2f36', 'stroke-width': 2.2, 'stroke-linejoin': 'round',
    }, g);
    const a = Q(0), b = Q(2);
    const shared = svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: '#2b2f36', 'stroke-width': 3, 'stroke-dasharray': '6 5' }, g);
    return { g, fill, shared };
  });

  // ---------- rhombi of the current tiling (a pool of elements reused for every tiling)
  const R = d.tilings[0].length;
  const pool = Array.from({ length: R }, () => svg('polygon', {}, gRh));
  const order0 = d.tilings[0].map((rh, q) => ({ q, c: centroid(rh.corners) }))
    .sort((u, w) => u.c.x - w.c.x || u.c.y - w.c.y).map(o => o.q);
  const rank0 = new Array<number>(R);
  order0.forEach((q, k) => { rank0[q] = k; });

  // ---------- the question (top band)
  const band = overlayPanel(overlay, 'formula-band');
  const setQuestion = overlayBox(band, 'formula question',
    katex.renderToString(String.raw`\text{How many rhombus tilings does the hexagon } a \times b \times c \text{ have?}`, { throwOnError: true, displayMode: true }));

  const drawRhombus = (el: SVGPolygonElement, rh: Rhombus, opacity: number, transform: string): void => {
    attr(el, 'points', pts(rh.corners));
    attr(el, 'fill', RHOMBUS_COLORS[rh.kind]);
    attr(el, 'transform', transform);
    fade(el, opacity);
  };

  // ---------- per frame
  return (v: View): void => {
    const keep = 1 - v.s0Out;
    fade(g0, keep);
    setQuestion(v.qIn * keep);

    const W = 12; // points fade in from left to right, about W at a time
    points.forEach((p, k) => fade(p.el, clamp01((v.latPts * (points.length + W) - k) / W)));
    lines.forEach((group, dIdx) => {
      const p = smooth(clamp01(v.latLines - dIdx));
      for (const ln of group) {
        attr(ln.el, 'stroke-dashoffset', (ln.len + 1) * (1 - p));
        fade(ln.el, p > 0 ? 1 : 0);
      }
    });
    fade(gLattice, 1 - 0.55 * v.latDim);

    fade(gTri, v.triIn);
    attr(outline, 'stroke-dashoffset', (perim + 1) * (1 - v.hexIn));
    fade(outline, v.hexIn > 0 ? 1 : 0);
    fade(gSides, v.sideIn);

    panel.forEach((pn, k) => {
      fade(pn.g, clamp01(v.rhPair - k));
      const m = smooth(clamp01(v.rhMerge - k));
      fade(pn.fill, m);
      fade(pn.shared, 1 - m);
    });

    // current tiling: the first one built rhombus by rhombus, the others replace it instantly
    const idx = Math.max(0, Math.min(d.tilings.length - 1, Math.floor(v.shown + 1e-9)));
    d.tilings[idx].forEach((rh, q) => {
      const built = idx === 0 ? clamp01(v.build - rank0[q]) : 1;
      const c = centroid(rh.corners);
      const pop = 0.82 + 0.18 * smooth(built);
      const tr = built < 1 ? `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) scale(${pop.toFixed(3)}) translate(${(-c.x).toFixed(1)} ${(-c.y).toFixed(1)})` : '';
      drawRhombus(pool[q], rh, smooth(built), tr);
    });
  };
}
