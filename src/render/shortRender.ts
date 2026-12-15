/**
 * Renderer of the short film: the hexagon (no grid inside), the three rhombi beside it,
 * the tilings changing inside the hexagon, and the texts in the window ($...$ typeset by KaTeX).
 */
import { RHOMBUS_KINDS, tilingFromHeights, toXY, type LatticePoint, type Rhombus } from '../core/tiling';
import type { Scene0Data } from '../core/tilingExample';
import type { ShortView, WindowText } from '../short/shortFilm';
import { texToHtml } from '../film/captions';
import { clamp01 } from './geometry';
import { overlayBox } from './overlay';
import { RHOMBUS_COLORS } from './scene0Render';
import { COLORS, VIEWBOX } from './scene1Render';
import { attr, fade, svg } from './svg';

const L = 130;                       // side of a rhombus in SVG units
const HEX_CENTRE = { x: 510, y: 535 };
/** Centres of the three rhombi beside the hexagon, in a row level with its centre. */
const PANEL = [{ x: 960, y: HEX_CENTRE.y }, { x: 1198, y: HEX_CENTRE.y }, { x: 1380, y: HEX_CENTRE.y }];
const smooth = (t: number): number => t * t * (3 - 2 * t);

export function createShortRenderer(root: SVGSVGElement, overlay: HTMLElement, d: Scene0Data, texts: readonly WindowText[]): (v: ShortView) => void {
  root.setAttribute('viewBox', `0 0 ${VIEWBOX.w} ${VIEWBOX.h}`);

  const cornersXY = d.corners.map(toXY);
  const cx = cornersXY.reduce((s, p) => s + p.x, 0) / 6, cy = cornersXY.reduce((s, p) => s + p.y, 0) / 6;
  const S = (p: LatticePoint) => { const q = toXY(p); return { x: HEX_CENTRE.x + (q.x - cx) * L, y: HEX_CENTRE.y + (q.y - cy) * L }; };
  const pts = (ps: readonly LatticePoint[]): string => ps.map(S).map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const centroid = (ps: readonly LatticePoint[]) => {
    const q = ps.map(S);
    return { x: q.reduce((s, p) => s + p.x, 0) / q.length, y: q.reduce((s, p) => s + p.y, 0) / q.length };
  };

  const g = svg('g', {}, root);
  const hexFill = svg('polygon', { points: pts(d.corners), fill: '#e2e9f4' }, g);
  const gTiles = svg('g', { stroke: '#2b2f36', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, g);
  const outlinePts = [...d.corners, d.corners[0]].map(S);
  const perim = outlinePts.slice(1).reduce((s, p, k) => s + Math.hypot(p.x - outlinePts[k].x, p.y - outlinePts[k].y), 0);
  const outline = svg('polyline', {
    points: outlinePts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '), fill: 'none', stroke: COLORS.ink, 'stroke-width': 4,
    'stroke-linejoin': 'round', 'stroke-dasharray': `${perim + 1} ${perim + 1}`,
  }, g);

  // the three rhombi, same size as in the tilings, centred exactly at their places (no grid is shown)
  const unit = tilingFromHeights([[0]], 1, 1, 1);
  const panel = RHOMBUS_KINDS.map((kind, k) => {
    const rh = unit.find(x => x.kind === kind)!;
    const c0 = centroid(rh.corners), c = PANEL[k];
    const p = rh.corners.map(S).map(q => `${(q.x - c0.x + c.x).toFixed(1)},${(q.y - c0.y + c.y).toFixed(1)}`).join(' ');
    const el = svg('polygon', { points: p, fill: RHOMBUS_COLORS[kind], stroke: '#2b2f36', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, g);
    return { el, c };
  });

  // rhombi of the tiling shown (a pool of elements reused for every tiling)
  const pool = Array.from({ length: d.tilings[0].length }, () => svg('polygon', {}, gTiles));
  const draw = (el: SVGPolygonElement, rh: Rhombus): void => {
    attr(el, 'points', pts(rh.corners));
    attr(el, 'fill', RHOMBUS_COLORS[rh.kind]);
  };

  const bands = { top: document.createElement('div'), bottom: document.createElement('div'), center: document.createElement('div'), lower: document.createElement('div') };
  bands.top.className = 'window-text';
  bands.bottom.className = 'window-text bottom';
  bands.center.className = 'window-text center';
  bands.lower.className = 'window-text lower';
  overlay.append(bands.top, bands.bottom, bands.center, bands.lower);
  const setText = texts.map(s => overlayBox(bands[s.slot], 'line', `<span>${texToHtml(s.tex)}</span>`));

  return (v: ShortView): void => {
    attr(outline, 'stroke-dashoffset', (perim + 1) * (1 - v.shHex));
    fade(outline, v.shHex > 0 ? 1 : 0);
    fade(hexFill, smooth(clamp01((v.shHex - 0.6) / 0.4)));

    panel.forEach((p, k) => {
      const s = smooth(clamp01(v.shRh - k));
      attr(p.el, 'transform', s < 1 ? `translate(${p.c.x.toFixed(1)} ${p.c.y.toFixed(1)}) scale(${(0.7 + 0.3 * s).toFixed(3)}) translate(${(-p.c.x).toFixed(1)} ${(-p.c.y).toFixed(1)})` : '');
      fade(p.el, s);
    });

    const idx = Math.max(0, Math.min(d.tilings.length - 1, Math.floor(v.shShown + 1e-9)));
    d.tilings[idx].forEach((rh, q) => draw(pool[q], rh));
    fade(gTiles, v.shTiling);

    fade(g, 1 - v.shOut);
    setText.forEach((set, k) => set(v.shText[k]));
  };
}
