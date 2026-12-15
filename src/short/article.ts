/**
 * The proof article under the short film. Its text is src/short/proof.md, a copy of the
 * Markdown the author edits, turned into HTML here; $...$ and $$...$$ are typeset by KaTeX.
 *
 * Supported Markdown: # / ## / ### headings, paragraphs, "> " boxes, "1. " numbered lists,
 * "− " (minus) lists, | tables |, and $$ display formulas (also over several lines).
 */
import renderMathInElement from 'katex/contrib/auto-render';
import proofMd from './proof.md?raw';

const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Markdown (the small subset above) to HTML. Text is escaped, math is left for KaTeX. */
export function markdownToHtml(md: string): string {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let part = 0;
  let k = 0;

  const isBlockStart = (l: string): boolean =>
    /^(#{1,3} |> ?|\d+\. |− |\||\$\$)/.test(l) || l.trim() === '';

  /** Blocks inside a "> " box, or at top level. */
  const blocks = (src: string[]): string => {
    const html: string[] = [];
    let i = 0;
    while (i < src.length) {
      const l = src[i];
      if (l.trim() === '') { i++; continue; }
      if (l.startsWith('$$')) {
        // display formula, possibly over several lines
        const buf = [l];
        if (!(l.length > 2 && l.trimEnd().endsWith('$$') && l.trim() !== '$$')) {
          i++;
          while (i < src.length && !src[i].trimEnd().endsWith('$$')) buf.push(src[i++]);
          if (i < src.length) buf.push(src[i]);
        }
        html.push(`<div class="display">${esc(buf.join('\n'))}</div>`);
        i++;
        continue;
      }
      if (/^\d+\. /.test(l)) {
        const items: string[] = [];
        while (i < src.length && /^\d+\. /.test(src[i])) items.push(src[i++].replace(/^\d+\. /, ''));
        html.push(`<ol>${items.map(t => `<li>${esc(t)}</li>`).join('')}</ol>`);
        continue;
      }
      if (l.startsWith('− ')) {
        const items: string[] = [];
        while (i < src.length && src[i].startsWith('− ')) items.push(src[i++].slice(2));
        html.push(`<ul class="dash">${items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`);
        continue;
      }
      if (l.startsWith('|')) {
        const rows: string[][] = [];
        while (i < src.length && src[i].startsWith('|')) {
          const cells = src[i++].trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
          if (!cells.every(c => /^:?-+:?$/.test(c))) rows.push(cells);
        }
        const [head, ...body] = rows;
        html.push(`<table class="proof-table"><thead><tr>${head.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>` +
          `<tbody>${body.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
        continue;
      }
      const buf = [l];
      i++;
      while (i < src.length && !isBlockStart(src[i])) buf.push(src[i++]);
      html.push(`<p>${esc(buf.join(' '))}</p>`);
    }
    return html.join('\n');
  };

  // top level: headings and "> " boxes; everything else goes through blocks()
  let pending: string[] = [];
  const flush = (): void => { if (pending.length) out.push(blocks(pending)); pending = []; };
  while (k < lines.length) {
    const l = lines[k];
    const h = /^(#{1,3}) (.*)$/.exec(l);
    if (h) {
      flush();
      const level = h[1].length;
      if (level === 1) out.push(`<header class="proof-head"><h1>${esc(h[2])}</h1></header>`);
      else if (level === 2) out.push(`<h2 id="part${++part}">${esc(h[2])}</h2>`);
      else out.push(`<h3>${esc(h[2])}</h3>`);
      k++;
      continue;
    }
    if (l.startsWith('>')) {
      flush();
      const box: string[] = [];
      while (k < lines.length && lines[k].startsWith('>')) box.push(lines[k++].replace(/^> ?/, ''));
      out.push(`<div class="statement">${blocks(box)}</div>`);
      continue;
    }
    pending.push(l);
    k++;
  }
  flush();
  return out.join('\n');
}

export function mountProofArticle(el: HTMLElement): void {
  el.innerHTML = markdownToHtml(proofMd);
  renderMathInElement(el, {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '$', right: '$', display: false },
    ],
    throwOnError: false,
  });
  // the article is inserted after load, so a link to one of its sections has to be followed here
  const target = location.hash ? el.querySelector<HTMLElement>(`[id="${CSS.escape(location.hash.slice(1))}"]`) : null;
  if (target) requestAnimationFrame(() => target.scrollIntoView());
}
