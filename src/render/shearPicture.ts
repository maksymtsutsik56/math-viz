/**
 * The tiling picture under the shear M(t) = (1 - t) I + t L: lattice patch, rhombi,
 * strips (as lines through their vertical edges, or paths through lower endpoints),
 * dots, hexagon outline and the labels A_k, B_k. Used by scene 4 of the film and by
 * the interactive shear block below it. Every point is mapped in JS each frame
 * (no SVG transform), so strokes and dots keep their shape under the shear.
 */
import type { TilingStrips } from '../core/stripsExample';
import { shearMatrix } from '../core/strips';
import { triangleCorners, type LatticePoint } from '../core/tiling';
import { mixHex } from './color';
import { clamp01, lerp, type Pt } from './geometry';
import { RHOMBUS_COLORS } from './scene0Render';
import { COLORS, label, rowColor } from './scene1Render';
import { attr, fade, indexed, svg } from './svg';

export interface RhombusStyle {
  alpha: number;
  /** 0..1 mix of the rhombus colour towards tintColor */
  tint: number;
  tintColor: string;
  /** extra outline: 0..1 */
  outline: number;
  outlineColor: string;
}

export interface PictureState {
  t: number;
  latticeAlpha: number;
  /** Lattice points of the patch, drawn above the rhombi. */
  pointsAlpha: number;
  hexAlpha: number;
  triAlpha: number;
  rhombi: RhombusStyle[];
  /** per strip: number of steps drawn (0..a+b, fractional), midpoint -> lower endpoint (0..1), opacity */
  stripLines: { drawn: number; toDots: number; alpha: number }[];
  dotsAlpha: number;
  labelsAlpha: number;
}

export interface ShearPicture {
  draw(s: PictureState): void;
  /** Screen position of a lattice point in the last drawn frame. */
  project(p: LatticePoint): Pt;
  group: SVGGElement;
  /** Empty layer above the rhombi and the hexagon outline, below the lattice points, lines and dots. */
  midLayer: SVGGElement;
}

const V = { m: 1, n: -1 };
const plus = (p: LatticePoint, q: LatticePoint): LatticePoint => ({ m: p.m + q.m, n: p.n + q.n });
const smooth = (t: number): number => t * t * (3 - 2 * t);

export function createShearPicture(parent: Element, d: TilingStrips, opts: { scale: number; centre: Pt; patch: number }): ShearPicture {
  const S = opts.scale;
  const o = d.corners[0];
  // Cartesian (y up) position relative to the lowest left corner A_1
  const cart = (p: LatticePoint): Pt => ({ x: ((p.m - o.m + p.n - o.n) * Math.sqrt(3)) / 2, y: (p.m - o.m - (p.n - o.n)) / 2 });

  const group = svg('g', {}, parent);
  const gLat = svg('g', { stroke: '#c5cad2', 'stroke-width': 1.3, 'stroke-linecap': 'round' }, group);
  const gTri = svg('g', {}, group);
  const gRh = svg('g', { 'stroke-linejoin': 'round' }, group);
  const gHex = svg('g', {}, group);
  const midLayer = svg('g', {}, group);
  const gPts = svg('g', { fill: '#5b6270' }, group);
  const gLines = svg('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, group);
  const gDots = svg('g', {}, group);
  const gLabels = svg('g', { class: 'halo' }, group);

  // lattice patch around the hexagon: unit edges in the three directions
  const cs = d.corners.map(cart);
  const hc = { x: cs.reduce((s, p) => s + p.x, 0) / 6, y: cs.reduce((s, p) => s + p.y, 0) / 6 };
  const R = Math.max(...cs.map(p => Math.hypot(p.x - hc.x, p.y - hc.y))) + opts.patch;
  const inPatch = (p: LatticePoint): boolean => { const q = cart(p); return Math.hypot(q.x - hc.x, q.y - hc.y) <= R + 1e-9; };
  const latEdges: { p: LatticePoint; q: LatticePoint; vertical: boolean; el: SVGLineElement }[] = [];
  const latPts: { p: LatticePoint; el: SVGCircleElement }[] = [];
  for (let m = o.m - 12; m <= o.m + 12; m++) for (let n = o.n - 12; n <= o.n + 12; n++) {
    const p = { m, n };
    if (!inPatch(p)) continue;
    latPts.push({ p, el: svg('circle', { r: 4.6 }, gPts) });
    for (const [dir, vertical] of [[{ m: 1, n: 0 }, false], [{ m: 0, n: 1 }, false], [V, true]] as const) {
      const q = plus(p, dir);
      if (inPatch(q)) latEdges.push({ p, q, vertical, el: svg('line', {}, gLat) });
    }
  }

  const tris = [...d.triangles].map(k => ({ k, el: svg('polygon', { fill: '#e2e9f4', stroke: '#a9b3c2', 'stroke-width': 1.3 }, gTri) }));
  const rh = d.tiling.map(r => ({ r, el: svg('polygon', {}, gRh) }));
  const hexEl = svg('polygon', { fill: 'none', stroke: COLORS.ink, 'stroke-width': 3.5, 'stroke-linejoin': 'round' }, gHex);
  const lines = d.strips.map((_, k) => svg('polyline', { stroke: rowColor(k), 'stroke-width': 6 }, gLines));
  const dots = d.strips.map(s => s.points.map(() => svg('circle', { r: 7.5, stroke: '#fff', 'stroke-width': 2.5 }, gDots)));
  const labA = d.strips.map((_, k) => label(gLabels, indexed('A', k + 1), { x: 0, y: 0 }, Math.PI, 30, rowColor(k)));
  const labB = d.strips.map((_, k) => label(gLabels, indexed('B', k + 1), { x: 0, y: 0 }, 0, 30, rowColor(k)));

  let M = shearMatrix(0);
  let qc = { x: 0, y: 0 };
  const apply = (p: LatticePoint): Pt => { const c = cart(p); return { x: M[0][0] * c.x + M[0][1] * c.y, y: M[1][0] * c.x + M[1][1] * c.y }; };
  const project = (p: LatticePoint): Pt => { const q = apply(p); return { x: opts.centre.x + S * (q.x - qc.x), y: opts.centre.y - S * (q.y - qc.y) }; };
  const ptsAttr = (ps: Pt[]): string => ps.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const draw = (s: PictureState): void => {
    M = shearMatrix(s.t);
    const hq = d.corners.map(apply);
    const xs = hq.map(p => p.x), ys = hq.map(p => p.y);
    qc = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };

    fade(gLat, s.latticeAlpha);
    for (const e of latEdges) {
      const a = project(e.p), b = project(e.q);
      attr(e.el, 'x1', a.x); attr(e.el, 'y1', a.y); attr(e.el, 'x2', b.x); attr(e.el, 'y2', b.y);
      fade(e.el, e.vertical ? 1 - s.t : 1); // in Z^2 the third direction is a diagonal, not a grid line
    }
    fade(gPts, s.pointsAlpha);
    for (const lp of latPts) { const q = project(lp.p); attr(lp.el, 'cx', q.x); attr(lp.el, 'cy', q.y); }
    fade(gTri, s.triAlpha);
    for (const t of tris) attr(t.el, 'points', ptsAttr(triangleCorners(t.k).map(project)));
    rh.forEach(({ r, el }, q) => {
      const st = s.rhombi[q];
      attr(el, 'points', ptsAttr(r.corners.map(project)));
      attr(el, 'fill', mixHex(RHOMBUS_COLORS[r.kind], st.tintColor, st.tint));
      attr(el, 'stroke', st.outline > 0 ? mixHex('#2b2f36', st.outlineColor, st.outline) : '#2b2f36');
      attr(el, 'stroke-width', 2.2 + 3 * st.outline);
      fade(el, st.alpha);
    });
    attr(hexEl, 'points', ptsAttr(hq.map((_, k) => project(d.corners[k]))));
    fade(hexEl, s.hexAlpha);

    d.strips.forEach((strip, k) => {
      const ln = s.stripLines[k];
      const at = (i: number): Pt => {
        const lo = project(strip.points[i]), hi = project(plus(strip.points[i], V));
        return { x: lerp((lo.x + hi.x) / 2, lo.x, ln.toDots), y: lerp((lo.y + hi.y) / 2, lo.y, ln.toDots) };
      };
      const full = Math.floor(ln.drawn), frac = ln.drawn - full;
      const pts: Pt[] = [];
      for (let i = 0; i <= Math.min(full, strip.points.length - 1); i++) pts.push(at(i));
      if (frac > 0 && full + 1 < strip.points.length) {
        const p = at(full), q = at(full + 1);
        pts.push({ x: lerp(p.x, q.x, frac), y: lerp(p.y, q.y, frac) });
      }
      attr(lines[k], 'points', ptsAttr(pts));
      fade(lines[k], ln.drawn > 0 ? ln.alpha : 0);
      strip.points.forEach((p, i) => {
        const q = project(p);
        attr(dots[k][i], 'cx', q.x); attr(dots[k][i], 'cy', q.y);
        attr(dots[k][i], 'fill', rowColor(k));
        fade(dots[k][i], s.dotsAlpha * (i <= ln.drawn + 1e-9 ? 1 : 0));
      });
      const a = project(strip.points[0]), b = project(strip.points[strip.points.length - 1]);
      attr(labA[k], 'x', a.x - 16); attr(labA[k], 'y', a.y + 4);
      attr(labB[k], 'x', b.x + 16); attr(labB[k], 'y', b.y + 4);
      fade(labA[k], s.labelsAlpha);
      fade(labB[k], s.labelsAlpha);
    });
  };

  return { draw, project, group, midLayer };
}

/** Uniform light fill for the rhombi of strip k (the same for up- and down-rhombi). */
export const stripFill = (k: number): string => mixHex(rowColor(k), '#ffffff', 0.45);

/** Rhombus opacity at the end of the shear: horizontal rhombi (now unit squares) fade out. */
export const squaresFade = (t: number): number => 1 - smooth(clamp01((t - 0.8) / 0.2));
