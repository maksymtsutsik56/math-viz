/**
 * Dev-only consistency check (open lgv.html?scrubcheck): for many times t, reach t
 * from different earlier and later positions and compare the rendered DOM.
 * The result is written to document.title and the console.
 */
// gsap.core.Timeline below is the global type namespace declared by GSAP's typings.

/** A short excerpt around the first difference of two strings. */
function firstDiff(a: string, b: string): string {
  let k = 0;
  while (k < a.length && a[k] === b[k]) k++;
  return `…${a.slice(Math.max(0, k - 120), k + 60)}… vs …${b.slice(Math.max(0, k - 120), k + 60)}…`;
}

export function runScrubCheck(tl: gsap.core.Timeline, render: () => void, snapshot: () => string, samples = 60): string {
  tl.pause();
  const D = tl.duration();
  let seed = 12345;
  const rnd = (): number => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const at = (t: number): string => { tl.seek(t); render(); return snapshot(); };

  const labels = Object.values(tl.labels);
  const times = [...labels, ...labels.map(t => t - 0.001), D, ...Array.from({ length: samples }, () => rnd() * D)];
  const failures: string[] = [];
  let detail = '';
  for (const t of times) {
    const ref = at(0) && at(t);                 // forward from the start
    const fromEnd = at(D) && at(t);             // backward from the end
    const r = rnd() * D;
    const fromRandom = at(r) && at(t);          // from anywhere
    if (fromEnd !== ref || fromRandom !== ref) {
      failures.push(t.toFixed(3));
      if (!detail) detail = ` | t=${t.toFixed(3)} from ${fromEnd !== ref ? 'end' : r.toFixed(3)}: ${firstDiff(ref, fromEnd !== ref ? fromEnd : fromRandom)}`;
    }
  }
  const result = failures.length === 0
    ? `scrubcheck OK (${times.length} times)`
    : `scrubcheck FAILED at t = ${failures.join(', ')}${detail}`;
  document.title = result;
  (failures.length ? console.error : console.log)(result);
  return result;
}
