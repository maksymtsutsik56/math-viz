/**
 * Scene 3 renderer: the tail-swapping involution phi and the LGV lemma.
 * Builds on the scene-1 picture through Scene1Handles; every frame is a pure
 * function of (data, view).
 */
import katex from 'katex';
import type { Path, VertexId } from '../core/dag';
import type { Family } from '../core/families';
import type { Scene1Data, Scene3Data } from '../core/lgvExample';
import { sign } from '../core/permutations';
import { texToHtml } from '../film/captions';
import type { View } from '../film/view';
import { mixHex } from './color';
import { clamp01, lerp, offsetPolyline, pathD, type Pt } from './geometry';
import { overlayBox, overlayPanel } from './overlay';
import { COLORS, label, rowColor, VR, type Scene1Handles } from './scene1Render';
import { attr, fade, svg, type Piece } from './svg';

const LANE = 8;
const MINUS = '−';
const tex = (s: string, display = false): string => katex.renderToString(s, { throwOnError: true, displayMode: display });
const oneLineTex = (sigma: readonly number[]): string => `[\\,${sigma.map(j => j + 1).join('\\;')}\\,]`;
const signTex = (s: number): string => (s > 0 ? '+1' : '-1');

/** Board of family cards for the cancellation step (absolute SVG units). */
const BOARD = { headY: 222, y0: 252, cardW: 88, cardH: 62, stepX: 96, stepY: 74, sumY: 604 };

/** A path drawn as a morph between two polylines with the same number of points. */
interface Morph { el: SVGPathElement; from: Pt[]; to: Pt[]; c0: string; c1: string }

/** Options of the rule card for the short film: its wording, an extra class, and how its lines appear. */
export interface RuleCardText {
  title?: string;
  /** Text of the "does nothing" line; null leaves the line out. */
  none?: string | null;
  cardClass?: string;
  /**
   * Number of rule lines shown so far (k + fraction: line k + 1 fading in). Without it the card
   * shows all its lines at once; with it, lines not reached yet take no space.
   */
  revealed?: (v: View) => number;
}

export function createScene3Renderer(h: Scene1Handles, s1: Scene1Data, s3: Scene3Data, text: RuleCardText = {}): (v: View) => void {
  const { before, after, trace, traceAfter } = s3.exampleA;
  const { i, j, v: vId } = trace;
  const n = before.paths.length;
  const col = (k: number): string => rowColor(k);

  // ================= overlay: rule card, notes, properties, lemma =================
  const card = overlayPanel(h.overlay, text.cardClass ? `rule-card ${text.cardClass}` : 'rule-card');
  const ruleLines = [
    String.raw`$i$ = the smallest index such that $P_i$ shares a vertex with another path.`,
    String.raw`$v$ = the first vertex along $P_i$ that lies on another path.`,
    String.raw`$j$ = the smallest index $j \ne i$ such that $P_j$ passes through $v$.`,
    String.raw`Swap the parts of $P_i$ and $P_j$ after $v$.`,
  ];
  card.innerHTML =
    `<div class="rule-title">${texToHtml(text.title ?? String.raw`The rule $\varphi$, for a family with a shared vertex`)}</div>` +
    `<ol>${ruleLines.map((t, k) => `<li data-line="${k + 1}">${texToHtml(t)}</li>`).join('')}</ol>` +
    (text.none === null ? '' :
      `<div class="rule-none" data-line="5">${texToHtml(text.none ?? String.raw`For a non-intersecting family, $\varphi$ does nothing.`)}</div>`);
  const lineEls = [...card.querySelectorAll<HTMLElement>('[data-line]')];
  const ruleEls = [...card.querySelectorAll<HTMLElement>('li[data-line]')];
  const revealedOpacity = ruleEls.map(() => -1);
  let cardOpacity = -1, activeLine = -1;

  const notes = overlayPanel(h.overlay, 'rule-notes');
  const sigBefore = before.sigma, sigAfter = after.sigma;
  const swapTex = `(${i + 1}\\;${j + 1})`;
  const setNote1 = overlayBox(notes, 'note',
    tex(String.raw`F\colon\ \sigma = ${oneLineTex(sigBefore)},\ \operatorname{sign} = ${signTex(sign(sigBefore))}`));
  const setNote2 = overlayBox(notes, 'note',
    tex(String.raw`\varphi(F)\colon\ \sigma \circ ${swapTex} = ${oneLineTex(sigAfter)},\ \operatorname{sign} = ${signTex(sign(sigAfter))}`));
  const setNote3 = overlayBox(notes, 'note',
    tex(String.raw`\varphi(\varphi(F))\colon\ ${oneLineTex(sigAfter)} \circ ${swapTex} = ${oneLineTex(sigBefore)} = \sigma`));
  const fixNotes = overlayPanel(h.overlay, 'rule-notes');
  const setNoteFix = overlayBox(fixNotes, 'note',
    tex(String.raw`\sigma = ${oneLineTex(s3.fixed.sigma)}`) + ' <span class="aside">no shared vertex</span><br>' +
    tex(String.raw`\varphi(F) = F`));

  const props = overlayPanel(h.overlay, 'rule-notes props');
  const propLines = [
    String.raw`$\varphi$ keeps intersecting families intersecting: both paths still pass through $v$.`,
    String.raw`$\operatorname{sign}(\varphi(F)) = -\operatorname{sign}(F)$: $\sigma$ changes by a transposition.`,
    String.raw`$\varphi(\varphi(F)) = F$.`,
    String.raw`Hence $\varphi$ is a bijection between the even and the odd families with a shared vertex.`,
  ];
  const setProps = propLines.map((t, k) => overlayBox(props, k === 3 ? 'prop conclusion' : 'prop', texToHtml(t)));

  const band = overlayPanel(h.overlay, 'formula-band');
  const setLemma = overlayBox(band, 'formula',
    tex(String.raw`\det M \;=\; \sum_{\substack{\text{non-intersecting}\\ (P_1, P_2, P_3)}} \operatorname{sign}(\sigma)`, true));

  // ================= graph: example A as morphing pieces =================
  const edgeKeys = (p: Path): string[] => p.slice(1).map((x, q) => `${p[q]}>${x}`);
  const sharesEdge = (f: Family): boolean => {
    const seen = new Map<string, number>();
    for (const p of f.paths) for (const e of new Set(edgeKeys(p))) seen.set(e, (seen.get(e) ?? 0) + 1);
    return [...seen.values()].some(c => c > 1);
  };
  const laneW = sharesEdge(before) || sharesEdge(after) ? LANE : 0;
  const lane = (k: number): number => (k - (n - 1) / 2) * laneW;
  const off = (f: Family, k: number): Pt[] => offsetPolyline(f.paths[k].map(h.at), lane(k));
  const a = before.paths[i].indexOf(vId), b = before.paths[j].indexOf(vId);
  const mk = (from: Pt[], to: Pt[], c0: string, c1: string): Morph => ({
    el: svg('path', { stroke: c0, 'stroke-width': 6 }, h.gPaths), from, to, c0, c1,
  });
  const offB = before.paths.map((_, k) => off(before, k));
  const offA = after.paths.map((_, k) => off(after, k));
  const morphs: Morph[] = [];
  for (let k = 0; k < n; k++) if (k !== i && k !== j) morphs.push(mk(offB[k], offB[k], col(k), col(k)));
  morphs.push(mk(offB[i].slice(0, a + 1), offA[i].slice(0, a + 1), col(i), col(i))); // head of P_i
  morphs.push(mk(offB[j].slice(0, b + 1), offA[j].slice(0, b + 1), col(j), col(j))); // head of P_j
  morphs.push(mk(offB[i].slice(a), offA[j].slice(b), col(i), col(j)));               // tail of P_i -> P_j
  morphs.push(mk(offB[j].slice(b), offA[i].slice(a), col(j), col(i)));               // tail of P_j -> P_i

  // marks: i and j next to their sources, rings on shared vertices, v
  const tagAt = (k: number, letter: string): SVGTextElement => {
    const id = s1.sources[k];
    const ang = h.mainDir(id);
    return label(h.gLabels, [{ it: letter }, { rm: ` = ${k + 1}` }], h.polar(id, ang, 100), ang, 30, col(k), { class: 'halo' });
  };
  const iTag = tagAt(i, 'i'), jTag = tagAt(j, 'j');
  const ring = (id: VertexId, r: number, w: number, dash: string): SVGCircleElement =>
    svg('circle', { cx: h.at(id).x, cy: h.at(id).y, r, fill: 'none', stroke: COLORS.ink, 'stroke-width': w, 'stroke-dasharray': dash }, h.gLabels);
  const sharedRings = trace.sharedOnPi.map(id => ring(id, VR + 9, 2.2, '4 4'));
  const sharedRings2 = traceAfter.sharedOnPi.map(id => ring(id, VR + 9, 2.2, '4 4'));
  const vRing = ring(vId, VR + 13, 3.5, 'none');
  const vAng = h.mainDir(vId);
  const vLabel = label(h.gLabels, [{ it: 'v' }], h.polar(vId, vAng, 48), vAng, 32, COLORS.ink, { class: 'halo' });

  // the fixed point
  const fixPaths = s3.fixed.paths.map((p, k) => h.makePath(p, 0, col(k), 6));

  // ================= cancellation board =================
  const gBoard = svg('g', {}, h.root);
  const xs = s1.graph.vertices.map(x => x.x), ys = s1.graph.vertices.map(x => x.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const sx = (BOARD.cardW - 14) / (maxX - minX), sy = (BOARD.cardH - 16) / (maxY - minY);
  const gpos = new Map(s1.graph.vertices.map(x => [x.id, x]));
  function thumb(f: Family, x0: number, y0: number) {
    const g = svg('g', {}, gBoard);
    const frame = svg('rect', { x: x0, y: y0, width: BOARD.cardW, height: BOARD.cardH, rx: 8, fill: '#fff', stroke: '#dcdfe4', 'stroke-width': 1.5 }, g);
    const P = (id: VertexId): Pt => ({ x: x0 + 7 + (gpos.get(id)!.x - minX) * sx, y: y0 + 8 + (gpos.get(id)!.y - minY) * sy });
    for (const e of s1.graph.edges) {
      const p = P(e.from), q = P(e.to);
      svg('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: '#dde1e6', 'stroke-width': 1 }, g);
    }
    f.paths.forEach((p, k) => {
      svg('path', { d: pathD(offsetPolyline(p.map(P), (k - (n - 1) / 2) * 1.8)), fill: 'none', stroke: col(k), 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
    });
    return { g, frame, x0, y0 };
  }
  const groupX = { even: 40, odd: 450, ni: 860 };
  const place = (k: number, cols: number, x0: number) => ({ x: x0 + (k % cols) * BOARD.stepX, y: BOARD.y0 + Math.floor(k / cols) * BOARD.stepY });
  const evenCards = s3.even.map((f, k) => { const p = place(k, 4, groupX.even); return thumb(f, p.x, p.y); });
  const oddCards = s3.odd.map((f, k) => { const p = place(k, 4, groupX.odd); return thumb(f, p.x, p.y); });
  const niCards = s3.nonIntersecting.map((f, k) => { const p = place(k, 2, groupX.ni); return thumb(f, p.x, p.y); });
  const E = s3.even.length, O = s3.odd.length, N = s3.nonIntersecting.length;
  const head = svg('g', {}, gBoard);
  const headText = (x: number, pieces: Piece[]) => label(head, pieces, { x, y: BOARD.headY }, 0, 20, COLORS.muted, { class: 'ui' });
  headText(groupX.even, [{ t: `sign +1, with a shared vertex: ${E}` }]);
  headText(groupX.odd, [{ t: `sign ${MINUS}1, with a shared vertex: ${O}` }]);
  headText(groupX.ni, [{ t: `non-intersecting: ${N}` }]);
  // connectors between phi-partners (odd[k] = phi(even[k]) sits at the same place in its group)
  const connectors = evenCards.map((c, k) => {
    const o = oddCards[k];
    const x1 = c.x0 + BOARD.cardW, y1 = c.y0 + BOARD.cardH / 2, x2 = o.x0, y2 = o.y0 + BOARD.cardH / 2;
    const el = svg('path', {
      d: `M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 70} ${x2} ${y2}`, fill: 'none', stroke: COLORS.ink, 'stroke-width': 2.5,
      pathLength: 1, 'stroke-dasharray': '1 1',
    }, gBoard);
    return el;
  });
  const niPlus = s3.nonIntersecting.filter(f => sign(f.sigma) > 0).length, niMinus = N - niPlus;
  const sumPieces: Piece[] = [
    { rm: `${E} · (+1) + ${O} · (${MINUS}1) + ${niPlus} · (+1)` },
    ...(niMinus ? [{ rm: ` + ${niMinus} · (${MINUS}1)` }] : []),
    { rm: ` = ${s3.niSignedSum}` },
  ];
  const gSum = svg('g', {}, gBoard);
  label(gSum, [{ t: 'sum of all signs:  ' }], { x: 520, y: BOARD.sumY }, Math.PI, 24, COLORS.muted, { class: 'ui' });
  label(gSum, sumPieces, { x: 528, y: BOARD.sumY }, 0, 32, COLORS.ink);

  // ================= per frame =================
  return (v: View): void => {
    // rule card and highlighted line
    const co = Math.round(v.ruleIn * 100) / 100;
    if (co !== cardOpacity) {
      cardOpacity = co;
      card.style.opacity = String(co);
      card.style.visibility = co > 0 ? 'visible' : 'hidden';
    }
    if (text.revealed) {
      const r = text.revealed(v);
      ruleEls.forEach((el, k) => {
        const o = Math.round(clamp01(r - k) * 100) / 100;
        if (o === revealedOpacity[k]) return;
        revealedOpacity[k] = o;
        el.style.opacity = String(o);
        el.style.display = o > 0 ? '' : 'none';
      });
    }
    const line = v.ruleLine > 0.5 ? Math.round(v.ruleLine) : 0;
    if (line !== activeLine) {
      activeLine = line;
      lineEls.forEach(el => el.toggleAttribute('data-active', Number(el.dataset.line) === line));
    }
    setNote1(v.note1);
    setNote2(v.note2);
    setNote3(v.note3);
    setNoteFix(v.noteFix);
    setProps.forEach((set, k) => set(clamp01(v.propIn - k)));
    setLemma(v.lemmaIn);

    // example A, morphing from F (swap = 0) to phi(F) (swap = 1)
    const s = v.swap;
    for (const m of morphs) {
      fade(m.el, v.exAIn);
      attr(m.el, 'd', pathD(m.from.map((p, q) => ({ x: lerp(p.x, m.to[q].x, s), y: lerp(p.y, m.to[q].y, s) }))));
      attr(m.el, 'stroke', mixHex(m.c0, m.c1, s));
    }
    fade(iTag, v.markI);
    fade(jTag, v.markJ);
    sharedRings.forEach(r => fade(r, v.markShared));
    sharedRings2.forEach(r => fade(r, v.markShared2));
    fade(vRing, v.markV);
    fade(vLabel, v.markV);

    fixPaths.forEach(pv => h.drawPath(pv, clamp01(v.fixIn * 1.4), v.fixIn));

    // cancellation board
    fade(gBoard, v.boardIn);
    evenCards.forEach((c, k) => {
      const local = v.pairsGone - k;
      const o = oddCards[k];
      const gone = local <= 0.45 ? 1 : clamp01((1 - local) / 0.55);
      const hi = local > 0 && local < 1 ? 1 : 0;
      for (const x of [c, o]) {
        fade(x.g, gone);
        attr(x.frame, 'stroke', hi ? COLORS.ink : '#dcdfe4');
        attr(x.frame, 'stroke-width', hi ? 2.5 : 1.5);
      }
      const con = connectors[k];
      attr(con, 'stroke-dashoffset', 1 - clamp01(local / 0.35));
      fade(con, local <= 0 ? 0 : local < 0.5 ? 1 : clamp01((1 - local) / 0.5));
    });
    niCards.forEach(c => attr(c.frame, 'stroke', v.sumIn > 0 ? mixHex('#dcdfe4', COLORS.ink, v.sumIn) : '#dcdfe4'));
    fade(gSum, v.sumIn);
  };
}
