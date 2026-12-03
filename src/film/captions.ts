import katex from 'katex';
import type { View } from './view';

const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Text with $...$ segments typeset by KaTeX. */
export function texToHtml(src: string): string {
  return src
    .split('$')
    .map((seg, k) => (k % 2 ? katex.renderToString(seg, { throwOnError: true }) : escapeHtml(seg)))
    .join('');
}

/**
 * Shows caption number round(view.caption), or, on the still image of a step that lists
 * several captions, those captions one per line. Re-renders only when the text changes.
 */
export function createCaptionRenderer(el: HTMLElement, captions: readonly string[]): (v: View, still?: readonly number[] | null) => void {
  const html = captions.map(texToHtml);
  let current = '';
  return (v, still) => {
    const k = Math.max(0, Math.min(html.length - 1, Math.round(v.caption)));
    const key = still && still.length ? `still:${still.join(',')}` : String(k);
    if (key === current) return;
    current = key;
    el.innerHTML = still && still.length ? still.map(i => `<span class="cap-line">${html[i]}</span>`).join('') : html[k];
    el.classList.remove('enter');
    void el.offsetWidth; // restart the CSS fade
    el.classList.add('enter');
  };
}
