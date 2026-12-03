/** Tiny SVG helpers: element creation, cached attribute writes, math-styled labels. */

export const SVG_NS = 'http://www.w3.org/2000/svg';

type Attrs = Record<string, string | number>;

export function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs = {}, parent?: Element): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  parent?.appendChild(node);
  return node;
}

const written = new WeakMap<Element, Map<string, string>>();
const fmt = (v: number): string => String(Math.round(v * 100) / 100);

/** setAttribute that skips the DOM write when the value has not changed (render runs every frame). */
export function attr(node: Element, name: string, value: string | number): void {
  const s = typeof value === 'number' ? fmt(value) : value;
  let m = written.get(node);
  if (!m) written.set(node, (m = new Map()));
  if (m.get(name) === s) return;
  m.set(name, s);
  node.setAttribute(name, s);
}

/** Show/hide by opacity; also drops fully transparent elements from rendering. */
export function fade(node: Element, opacity: number): void {
  attr(node, 'opacity', opacity);
  attr(node, 'visibility', opacity > 0.001 ? 'visible' : 'hidden');
}

/**
 * Pieces of a label: plain text, math italic (KaTeX_Math), math roman (KaTeX_Main),
 * or a subscript (math roman, smaller, lowered).
 */
export type Piece = ({ t: string } | { it: string } | { rm: string } | { sub: string }) & { fill?: string };

export function richText(parent: Element, pieces: readonly Piece[], attrs: Attrs = {}): SVGTextElement {
  const text = svg('text', attrs, parent);
  let lowered = false;
  for (const p of pieces) {
    const span = svg('tspan', p.fill ? { fill: p.fill } : {}, text);
    if ('sub' in p) {
      span.textContent = p.sub;
      span.setAttribute('class', 'm-rm');
      span.setAttribute('font-size', '0.7em');
      if (!lowered) span.setAttribute('dy', '0.28em');
      lowered = true;
      continue;
    }
    if (lowered) { span.setAttribute('dy', '-0.196em'); lowered = false; } // 0.28em of the 0.7em subscript
    if ('t' in p) span.textContent = p.t;
    else if ('it' in p) { span.textContent = p.it; span.setAttribute('class', 'm-it'); }
    else { span.textContent = p.rm; span.setAttribute('class', 'm-rm'); }
  }
  return text;
}

/** A_1-style label: italic letter with a numeric subscript. */
export const indexed = (letter: string, index: number | string): Piece[] => [{ it: letter }, { sub: String(index) }];
