/**
 * Scene 4 renderer: the lattice behind the tiling, strips, strips as paths, the converse
 * (a different family of paths forcing its own tiling, drawn as a second picture on top),
 * and the shear to Z^2.
 * The tiling picture itself is the shared ShearPicture; this module adds the film's
 * overlays and decides, from the view, how every rhombus is drawn.
 */
import katex from 'katex';
import type { Scene4Data } from '../core/stripsExample';
import { column, sidePoints } from '../core/strips';
import { toXY, triangleCorners, type LatticePoint } from '../core/tiling';
import type { View } from '../film/view';
import { clamp01, type Pt } from './geometry';
import { overlayBox, overlayPanel } from './overlay';
import { RHOMBUS_COLORS } from './scene0Render';
import { COLORS, label, rowColor } from './scene1Render';
import { createShearPicture, squaresFade, stripFill, type RhombusStyle } from './shearPicture';
import { attr, fade, svg } from './svg';

const V: LatticePoint = { m: 1, n: -1 };
const plus = (p: LatticePoint, q: LatticePoint): LatticePoint => ({ m: p.m + q.m, n: p.n + q.n });
/**
 * Places of the panel shapes on the lattice, relative to the lower right corner of the hexagon:
 * [columns to the right, half units down] of the shape's first corner. Columns 1..5 to the right
 * of the hexagon: two triangles on top, the horizontal rhombus below them, up- and down-rhombus at the bottom.
 */
const PANEL = { tri: [[1, -5], [3, -5]], horizontal: [2, -2], up: [1, 3], down: [4, 2] } as const;
/** Scale and centre of the scene 4 picture; scene 5 puts its graph on the same points. */
export const PIC = { scale: 140, centre: { x: 640, y: 482 } };

/** Options for the short film. */
export interface Scene4Options {
  /** Panel of two types only: "horizontal" under the horizontal rhombus, one "vertical" label for the up- and down-rhombus. */
  twoTypes?: boolean;
  /**
   * Steps drawn of strip k (0..a+b, fractional), instead of the strips growing one after another
   * from v.grow; no cursor edge is shown then.
   */
  stripGrow?: (v: View, k: number) => number;
  /**
   * Paths of the converse family lifted from the lower endpoints back to the middles of the
   * vertical edges (0..1); their dots fade as they rise. Without it they stay on the endpoints.
   */
  lift?: (v: View) => number;
  /** Opacity of the whole converse picture (its tiling, strips and paths); 1 without it. */
  converseAlpha?: (v: View) => number;
}

/** The renderer, plus what the short film draws on the same picture. */
export type Scene4Renderer = ((v: View) => void) & {
  /** Screen position of a lattice point (as drawn in the last frame). */
  project(p: LatticePoint): Pt;
  /** Layer of the first picture above its rhombi and below its paths. */
  midLayer: SVGGElement;
};

export function createScene4Renderer(root: SVGSVGElement, overlay: HTMLElement, d: Scene4Data, opts: Scene4Options = {}): Scene4Renderer {
  const { a, b } = d;
  const steps = a + b;
  const g = svg('g', {}, root);
  const pic = createShearPicture(g, d, { scale: PIC.scale, centre: PIC.centre, patch: 1.6 });
  const K = d.converse;
  const pic2 = createShearPicture(g, K, { scale: PIC.scale, centre: PIC.centre, patch: 1.6 });
  const gOver = svg('g', { 'stroke-linecap': 'round' }, g);
  const gPanel = svg('g', {}, g);

  // ---------- overlays on the picture
  const seg = (color: string, width: number): SVGLineElement => svg('line', { stroke: color, 'stroke-width': width }, gOver);
  const setSeg = (el: SVGLineElement, p: LatticePoint): void => {
    const lo = pic.project(p), hi = pic.project(plus(p, V));
    attr(el, 'x1', lo.x); attr(el, 'y1', lo.y); attr(el, 'x2', hi.x); attr(el, 'y2', hi.y);
  };
  const ruleSeg = seg(COLORS.ink, 7);
  const ruleLabel = label(gOver, [{ it: 'e' }], { x: 0, y: 0 }, -Math.PI / 2, 30, COLORS.ink, { class: 'halo' });
  const cursor = seg(COLORS.ink, 7);
  const edgeSegs = d.strips.map((s, k) => s.points.map(() => seg(rowColor(k), 9)));
  // converse, the way back: one uncovered triangle, its vertical edge, its partner across it,
  // the strip edges and two strip rhombi at the left and right sides (all chosen by the core)
  const F = K.focus;
  const gWb = svg('g', { 'stroke-linejoin': 'round' }, gOver);
  const triPoly = svg('polygon', { fill: '#fcd34d', 'fill-opacity': 0.85, stroke: COLORS.ink, 'stroke-width': 3 }, gWb);
  const partnerPoly = svg('polygon', { fill: '#fde68a', 'fill-opacity': 0.75, stroke: COLORS.ink, 'stroke-width': 3, 'stroke-dasharray': '8 6' }, gWb);
  const focusEdge = svg('line', { stroke: COLORS.ink, 'stroke-width': 7, 'stroke-linecap': 'round' }, gWb);
  const { left: leftSide, right: rightSide } = sidePoints(a, b, d.c);
  const sideSegs = [...leftSide, ...rightSide].map((p, i) => ({ p, el: svg('line', { stroke: rowColor(i % leftSide.length), 'stroke-width': 10, 'stroke-linecap': 'round' }, gWb) }));
  const sideRhombi = [F.leftRhombus, F.rightRhombus].map(q => ({ q, el: svg('polygon', { fill: 'none', stroke: rowColor(K.stripOf[q]), 'stroke-width': 6 }, gWb) }));
  // a phantom strip through the edge (it would cover both triangles), then crossed out
  const PHANTOM = '#be123c';
  const gPhantom = svg('g', {}, gWb);
  const phantomPolys = F.phantom.map(() => svg('polygon', { fill: PHANTOM, 'fill-opacity': 0.12, stroke: PHANTOM, 'stroke-width': 3.5, 'stroke-dasharray': '9 7' }, gPhantom));
  const gCross = svg('g', { stroke: PHANTOM, 'stroke-width': 7, 'stroke-linecap': 'round' }, gPhantom);
  const crossLines = [svg('line', {}, gCross), svg('line', {}, gCross)];
  const ptsOf = (ps: readonly LatticePoint[]): string => ps.map(p => { const q = pic.project(p); return `${q.x.toFixed(1)},${q.y.toFixed(1)}`; }).join(' ');
  const bounds = [[0, 5, 4], [1, 2, 3]].map(ix => ({ ix, el: svg('polyline', { fill: 'none', stroke: COLORS.ink, 'stroke-width': 9, 'stroke-linejoin': 'round' }, gOver) }));

  // column guides: one dashed line per column from the left side to the right side, step numbers between them
  const c0 = column(d.corners[0]);
  const guides = Array.from({ length: steps + 1 }, () => svg('line', { stroke: COLORS.muted, 'stroke-width': 1.6, 'stroke-dasharray': '5 6' }, gOver));
  const stepNums = Array.from({ length: steps }, (_, s) => label(gOver, [{ rm: String(s + 1) }], { x: 0, y: 0 }, -Math.PI / 2, 24, COLORS.muted));

  // ---------- the hidden lattice: basis vectors e1, e2 at a lattice point to the lower left of the hexagon
  const gBasis = svg('g', {}, gOver);
  const baseP: LatticePoint = { m: d.corners[0].m - 1, n: d.corners[0].n };
  const basisArrows = [{ m: 1, n: 0 }, { m: 0, n: 1 }].map((dir, i) => ({
    dir,
    line: svg('line', { stroke: COLORS.ink, 'stroke-width': 3.4 }, gBasis),
    head: svg('path', { fill: COLORS.ink }, gBasis),
    lab: label(gBasis, [{ it: 'e' }, { sub: String(i + 1) }], { x: 0, y: 0 }, -Math.PI / 2, 30, COLORS.ink, { class: 'halo' }),
  }));
  const arc = svg('path', { fill: 'none', stroke: COLORS.ink, 'stroke-width': 1.8 }, gBasis);
  const arcLab = label(gBasis, [{ rm: '60°' }], { x: 0, y: 0 }, -Math.PI / 2, 21, COLORS.ink, { class: 'halo' });
  const baseDot = svg('circle', { r: 5.5, fill: COLORS.ink }, gBasis);
  const drawBasis = (): void => {
    const o = pic.project(baseP);
    attr(baseDot, 'cx', o.x); attr(baseDot, 'cy', o.y);
    const angles = basisArrows.map(({ dir, line, head, lab }, i) => {
      const tip = pic.project(plus(baseP, dir));
      const dx = tip.x - o.x, dy = tip.y - o.y, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
      const b = { x: tip.x - ux * 17, y: tip.y - uy * 17 };
      attr(line, 'x1', o.x); attr(line, 'y1', o.y); attr(line, 'x2', b.x); attr(line, 'y2', b.y);
      attr(head, 'd', `M${tip.x.toFixed(1)} ${tip.y.toFixed(1)} L${(b.x - uy * 7.5).toFixed(1)} ${(b.y + ux * 7.5).toFixed(1)} L${(b.x + uy * 7.5).toFixed(1)} ${(b.y - ux * 7.5).toFixed(1)} Z`);
      // label beside the middle of the arrow, on the side away from the other arrow
      const side = i === 0 ? 1 : -1;
      const px = -uy * side, py = ux * side;
      attr(lab, 'x', (o.x + tip.x) / 2 - px * 28); attr(lab, 'y', (o.y + tip.y) / 2 - py * 28);
      return Math.atan2(dy, dx);
    });
    const r = 44, [a1, a2] = angles;
    attr(arc, 'd', `M${(o.x + r * Math.cos(a1)).toFixed(1)} ${(o.y + r * Math.sin(a1)).toFixed(1)} A${r} ${r} 0 0 1 ${(o.x + r * Math.cos(a2)).toFixed(1)} ${(o.y + r * Math.sin(a2)).toFixed(1)}`);
    const am = (a1 + a2) / 2;
    attr(arcLab, 'x', o.x + 66 * Math.cos(am)); attr(arcLab, 'y', o.y + 66 * Math.sin(am));
  };

  // ---------- panel: a triangle's vertical edge, the three kinds of rhombi.
  // The panel is gone before the shear, so it uses the unsheared position of the lattice (t = 0).
  const hxy = d.corners.map(toXY);
  const bx = (Math.min(...hxy.map(p => p.x)) + Math.max(...hxy.map(p => p.x))) / 2;
  const by = (Math.min(...hxy.map(p => p.y)) + Math.max(...hxy.map(p => p.y))) / 2;
  const onLattice = (p: LatticePoint): Pt => { const q = toXY(p); return { x: PIC.centre.x + PIC.scale * (q.x - bx), y: PIC.centre.y + PIC.scale * (q.y - by) }; };
  const corner = d.corners.reduce((r, p) => { const a = toXY(p), b = toXY(r); return a.x > b.x + 1e-9 || (Math.abs(a.x - b.x) < 1e-9 && a.y > b.y) ? p : r; });
  // k columns to the right and h half units down: m + n = k, n - m = h
  const local = (ps: LatticePoint[], [k, h]: readonly [number, number]): Pt[] =>
    ps.map(p => onLattice({ m: corner.m + p.m + (k - h) / 2, n: corner.n + p.n + (k + h) / 2 }));
  const poly = (ps: Pt[], fill: string, parent: Element) => svg('polygon', {
    points: ps.map(p => `${p.x},${p.y}`).join(' '), fill, stroke: '#2b2f36', 'stroke-width': 2, 'stroke-linejoin': 'round',
  }, parent);
  const thick = (p: Pt, q: Pt, parent: Element, dash = '') => svg('line', {
    x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: COLORS.ink, 'stroke-width': 6, 'stroke-linecap': 'round', ...(dash ? { 'stroke-dasharray': dash } : {}),
  }, parent);
  const P0: LatticePoint = { m: 0, n: 0 }, E1: LatticePoint = { m: 1, n: 0 }, E2: LatticePoint = { m: 0, n: 1 }, E12: LatticePoint = { m: 1, n: 1 };
  const gFact = svg('g', {}, gPanel);
  for (const [tri, place] of [[[P0, E1, E2], PANEL.tri[0]], [[E1, E2, E12], PANEL.tri[1]]] as const) {
    const q = local([...tri], place);
    poly(q, '#e2e9f4', gFact);
    const vi = tri.findIndex(p => p.m === 0 && p.n === 1), ui = tri.findIndex(p => p.m === 1 && p.n === 0); // e2 (lower) and e1 (upper)
    thick(q[vi], q[ui], gFact);
  }
  const kinds = [
    { name: 'horizontal', at: PANEL.horizontal, corners: [P0, E1, E12, E2], kind: 'vertical' as const, marks: (q: Pt[], gg: Element) => thick(q[3], q[1], gg, '10 9') },
    { name: 'up-rhombus', at: PANEL.up, corners: [P0, E1, plus(E1, V), V], kind: 'e2' as const, marks: (q: Pt[], gg: Element) => { thick(q[0], q[3], gg); thick(q[1], q[2], gg); } },
    { name: 'down-rhombus', at: PANEL.down, corners: [P0, E2, plus(E2, V), V], kind: 'e1' as const, marks: (q: Pt[], gg: Element) => { thick(q[0], q[3], gg); thick(q[1], q[2], gg); } },
  ].map(k => {
    const gg = svg('g', {}, gPanel);
    const q = local(k.corners, k.at);
    poly(q, RHOMBUS_COLORS[k.kind], gg);
    k.marks(q, gg);
    const mx = q.reduce((s, p) => s + p.x, 0) / 4;
    if (!opts.twoTypes) label(gg, [{ t: k.name }], { x: mx, y: Math.max(...q.map(p => p.y)) + 34 }, -Math.PI / 2, 20, COLORS.muted, { class: 'ui' });
    return { gg, q };
  });
  if (opts.twoTypes) {
    // two types: "horizontal" under the horizontal rhombus, one "vertical" under the up- and down-rhombus together
    const [hz, up, down] = kinds;
    const under = (qs: Pt[]): number => Math.max(...qs.map(p => p.y)) + 34;
    const midX = (qs: Pt[]): number => qs.reduce((s, p) => s + p.x, 0) / qs.length;
    label(hz.gg, [{ t: 'horizontal' }], { x: midX(hz.q), y: under(hz.q) }, -Math.PI / 2, 22, COLORS.muted, { class: 'ui' });
    const both = [...up.q, ...down.q];
    label(up.gg, [{ t: 'vertical' }], { x: midX(both), y: under(both) }, -Math.PI / 2, 22, COLORS.muted, { class: 'ui' });
  }

  // ---------- the step rule: from any point, a step goes along +e1 or +e2 (on the lattice, right of the hexagon)
  const gRule = svg('g', {}, gPanel);
  {
    const [o, t1, t2] = local([P0, E1, E2], [2, -2]);
    for (const [tip, i] of [[t1, 1], [t2, 2]] as const) {
      const dx = tip.x - o.x, dy = tip.y - o.y, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
      const bse = { x: tip.x - ux * 17, y: tip.y - uy * 17 };
      svg('line', { x1: o.x, y1: o.y, x2: bse.x, y2: bse.y, stroke: COLORS.ink, 'stroke-width': 3.4 }, gRule);
      svg('path', { d: `M${tip.x} ${tip.y} L${bse.x - uy * 7.5} ${bse.y + ux * 7.5} L${bse.x + uy * 7.5} ${bse.y - ux * 7.5} Z`, fill: COLORS.ink }, gRule);
      label(gRule, [{ rm: '+' }, { it: 'e' }, { sub: String(i) }], { x: tip.x + 14, y: tip.y + (i === 1 ? -8 : 8) }, 0, 30, COLORS.ink, { class: 'halo' });
    }
    svg('circle', { cx: o.x, cy: o.y, r: 6, fill: COLORS.ink }, gRule);
  }

  // ---------- statement bands: the bijection in the lattice, then in Z^2 after the shear
  const band = overlayPanel(overlay, 'formula-band small');
  const setConcl = overlayBox(band, 'formula', katex.renderToString(
    String.raw`\#\{\text{tilings}\} \;=\; \#\{\text{families of paths } A_k \to B_k \text{ with steps } {+e_1},\ {+e_2} \text{ that share no vertex}\}`,
    { throwOnError: true, displayMode: true }));
  const setConcl2 = overlayBox(band, 'formula', katex.renderToString(
    String.raw`\#\{\text{tilings}\} \;=\; \#\{\text{families of vertex-disjoint up/right paths } A_k \to B_k,\ k = 1, \dots, c\}`,
    { throwOnError: true, displayMode: true }));

  const ruleIdx = new Set([d.ruleEdge.left, d.ruleEdge.right]);
  /** Steps drawn of strip k: one strip after another from v.grow, or as the options say. */
  const drawnOf = (v: View, k: number): number =>
    Math.max(0, Math.min(steps, opts.stripGrow ? opts.stripGrow(v, k) : v.grow - k * steps));

  const render = (v: View): void => {
    fade(g, v.s4In);
    setConcl(v.conclIn);
    setConcl2(v.concl2In);

    // how each rhombus is drawn
    const rhombi: RhombusStyle[] = d.tiling.map((_, q) => {
      const k = d.stripOf[q];
      const horizontal = k < 0;
      let tint = 0, lit = 0, outline = 0;
      const outlineColor = horizontal ? COLORS.ink : rowColor(k);
      if (!horizontal) {
        const s = d.strips[k].rhombi.indexOf(q);
        // with all strips growing at once (short film), a rhombus takes its colour by the time the line is halfway through
        const grown = clamp01((drawnOf(v, k) - s) * (opts.stripGrow ? 2 : 1));
        tint = grown;
        lit = grown;
        outline = v.vertCheck;
      } else {
        lit = v.horizCheck;
        outline = v.horizCheck;
      }
      if (ruleIdx.has(q)) lit = Math.max(lit, v.ruleEdge);
      let alpha = 1 - 0.72 * v.dimAll * (1 - lit);
      if (horizontal) alpha *= squaresFade(v.shearT);
      alpha *= (1 - 0.55 * v.rhFade) * (1 - v.clearAll);
      return { alpha, tint, tintColor: horizontal ? COLORS.ink : stripFill(k), outline, outlineColor };
    });
    pic.draw({
      t: v.shearT,
      latticeAlpha: v.s4Lat * (0.5 + 0.5 * v.shearT),
      pointsAlpha: v.s4Pts,
      hexAlpha: 1,
      triAlpha: v.clearAll * (1 - clamp01(v.shearT * 5)), // the empty hexagon; hidden under the new tiling before the squares fade
      rhombi,
      stripLines: d.strips.map((_, k) => ({ drawn: drawnOf(v, k), toDots: v.toDots, alpha: 1 - v.clearAll })),
      dotsAlpha: v.toDots * (1 - v.clearAll),
      labelsAlpha: v.abLabels * (1 - v.clearAll),
    });

    // the converse picture: the new paths, their strips, the forced horizontal rhombi
    const lift = opts.lift ? clamp01(opts.lift(v)) : 0;
    const rhombi2: RhombusStyle[] = K.tiling.map((_, q) => {
      const k = K.stripOf[q];
      if (k >= 0) {
        const grown = clamp01(v.grow2 - K.strips[k].rhombi.indexOf(q));
        return { alpha: grown, tint: 1, tintColor: stripFill(k), outline: 0, outlineColor: rowColor(k) };
      }
      // the focus pair merges on its own (beat 5); all other pairs at once (beat 6)
      return { alpha: (q === F.rhombus ? v.wbMerge : v.refill2) * squaresFade(v.shearT), tint: 0, tintColor: COLORS.ink, outline: 0, outlineColor: COLORS.ink };
    });
    fade(pic2.group, opts.converseAlpha ? opts.converseAlpha(v) : 1);
    pic2.draw({
      t: v.shearT,
      latticeAlpha: 0,
      pointsAlpha: 0,
      hexAlpha: v.clearAll,
      triAlpha: 0,
      rhombi: rhombi2,
      stripLines: K.strips.map(() => ({ drawn: v.draw2, toDots: 1 - lift, alpha: 1 })),
      dotsAlpha: v.draw2 > 0 ? 1 - lift : 0,
      labelsAlpha: v.abLabels * v.clearAll,
    });
    // the way back, beat by beat
    const unmerged = 1 - v.wbMerge;
    attr(triPoly, 'points', ptsOf(triangleCorners(F.triangle)));
    fade(triPoly, v.wbTri * unmerged);
    attr(partnerPoly, 'points', ptsOf(triangleCorners(F.partner)));
    fade(partnerPoly, v.wbPartner * unmerged);
    setSeg(focusEdge, F.edge);
    fade(focusEdge, v.wbTri * unmerged);
    F.phantom.forEach((r, i) => attr(phantomPolys[i], 'points', ptsOf(r.corners)));
    const lo = pic.project(F.edge), hi = pic.project(plus(F.edge, V));
    const mid = { x: (lo.x + hi.x) / 2, y: (lo.y + hi.y) / 2 }, R = Math.abs(hi.y - lo.y) * 0.62;
    [[-1, -1, 1, 1], [-1, 1, 1, -1]].forEach(([sx0, sy0, sx1, sy1], i) => {
      attr(crossLines[i], 'x1', mid.x + sx0 * R); attr(crossLines[i], 'y1', mid.y + sy0 * R);
      attr(crossLines[i], 'x2', mid.x + sx1 * R); attr(crossLines[i], 'y2', mid.y + sy1 * R);
    });
    fade(gPhantom, v.wbPhantom * unmerged);
    fade(gCross, v.wbCross);
    sideSegs.forEach(({ p, el }) => { setSeg(el, p); fade(el, v.wbSides); });
    sideRhombi.forEach(({ q, el }) => { attr(el, 'points', ptsOf(K.tiling[q].corners)); fade(el, v.wbSides); });
    bounds.forEach(({ ix, el }) => {
      attr(el, 'points', ix.map(i => { const q = pic.project(d.corners[i]); return `${q.x.toFixed(1)},${q.y.toFixed(1)}`; }).join(' '));
      fade(el, v.boundIn);
    });
    fade(gRule, v.ruleArrows);

    // the hidden lattice
    drawBasis();
    fade(gBasis, v.s4Basis);

    // local rule
    setSeg(ruleSeg, d.ruleEdge.lower);
    fade(ruleSeg, v.ruleEdge);
    const top = pic.project(plus(d.ruleEdge.lower, V));
    attr(ruleLabel, 'x', top.x); attr(ruleLabel, 'y', top.y - 26);
    fade(ruleLabel, v.ruleEdge);

    // the edge being crossed while a strip grows
    const k = Math.min(d.strips.length - 1, Math.floor(v.grow / steps));
    const localGrow = v.grow - k * steps;
    const growing = localGrow > 0 && localGrow < steps;
    setSeg(cursor, d.strips[k].points[Math.min(steps, Math.floor(localGrow))]);
    fade(cursor, growing && !opts.stripGrow ? 1 : 0);

    // vertical edges of the strips
    d.strips.forEach((s, kk) => s.points.forEach((p, i) => { setSeg(edgeSegs[kk][i], p); fade(edgeSegs[kk][i], v.stripEdges); }));

    // column guides
    const ys = d.corners.map(p => pic.project(p).y);
    const yTop = Math.min(...ys) - 8, yBot = Math.max(...ys) + 8;
    const xAt = (col: number): number => pic.project({ m: col, n: 0 }).x;
    guides.forEach((el, s) => {
      const x = xAt(c0 + s);
      attr(el, 'x1', x); attr(el, 'x2', x); attr(el, 'y1', yTop); attr(el, 'y2', yBot);
      fade(el, v.colGuides);
    });
    stepNums.forEach((el, s) => {
      attr(el, 'x', (xAt(c0 + s) + xAt(c0 + s + 1)) / 2); attr(el, 'y', yTop - 18);
      fade(el, v.colGuides);
    });

    // panel
    const panelOn = 1 - v.kindsOut;
    fade(gFact, v.factTri * panelOn);
    kinds.forEach(({ gg }, i) => fade(gg, clamp01(v.kindsIn - i) * panelOn));
  };
  return Object.assign(render, { project: (p: LatticePoint): Pt => pic.project(p), midLayer: pic.midLayer });
}
