/** Linear mix of two #rrggbb colours (t = 0 gives a, t = 1 gives b). */
export function mixHex(a: string, b: string, t: number): string {
  const p = (h: string, k: number): number => parseInt(h.slice(1 + 2 * k, 3 + 2 * k), 16);
  const c = [0, 1, 2].map(k => Math.round(p(a, k) + (p(b, k) - p(a, k)) * Math.min(1, Math.max(0, t))));
  return `#${c.map(v => v.toString(16).padStart(2, '0')).join('')}`;
}
