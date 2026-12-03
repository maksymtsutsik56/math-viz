/** HTML overlay elements (KaTeX lives here) whose opacity is driven per frame. */

/** Appends a div and returns a setter for its opacity; DOM writes are skipped when the value is unchanged. */
export function overlayBox(parent: HTMLElement, className: string, html: string): (opacity: number) => void {
  const el = document.createElement('div');
  el.className = className;
  el.innerHTML = html;
  el.style.visibility = 'hidden';
  el.style.opacity = '0';
  parent.appendChild(el);
  let last = -1;
  return (o: number): void => {
    const r = Math.round(o * 100) / 100;
    if (r === last) return;
    last = r;
    el.style.opacity = String(r);
    el.style.visibility = r > 0 ? 'visible' : 'hidden';
  };
}

/** A positioned container div inside the overlay. */
export function overlayPanel(overlay: HTMLElement, className: string): HTMLDivElement {
  const el = document.createElement('div');
  el.className = className;
  overlay.appendChild(el);
  return el;
}
