/**
 * Permutations of {0, ..., n-1} (0-based; the film shows them 1-based).
 * sigma[i] = j means "i is sent to j".
 */

export type Permutation = readonly number[];

/** All permutations of {0, ..., n-1} in lexicographic order. */
export function permutations(n: number): number[][] {
  const out: number[][] = [];
  const used = new Array<boolean>(n).fill(false);
  const cur: number[] = [];
  const rec = (): void => {
    if (cur.length === n) { out.push([...cur]); return; }
    for (let j = 0; j < n; j++) {
      if (used[j]) continue;
      used[j] = true; cur.push(j);
      rec();
      cur.pop(); used[j] = false;
    }
  };
  rec();
  return out;
}

export function isPermutation(s: Permutation, n: number): boolean {
  return s.length === n && new Set(s).size === n && s.every(j => Number.isInteger(j) && j >= 0 && j < n);
}

export const isIdentity = (s: Permutation): boolean => s.every((j, i) => j === i);

/** Disjoint cycles, each starting at its smallest element, fixed points included. */
export function cycles(s: Permutation): number[][] {
  const seen = new Array<boolean>(s.length).fill(false);
  const out: number[][] = [];
  for (let start = 0; start < s.length; start++) {
    if (seen[start]) continue;
    const cyc: number[] = [];
    for (let i = start; !seen[i]; i = s[i]) { seen[i] = true; cyc.push(i); }
    out.push(cyc);
  }
  return out;
}

/** Number of transpositions needed to write s: n minus the number of cycles. */
export const transpositionCount = (s: Permutation): number => s.length - cycles(s).length;

/** sign(s) = +1 for an even permutation, -1 for an odd one. */
export const sign = (s: Permutation): 1 | -1 => (transpositionCount(s) % 2 === 0 ? 1 : -1);

/** Number of pairs i < k with s[i] > s[k] (an independent way to get the parity). */
export function inversions(s: Permutation): number {
  let c = 0;
  for (let i = 0; i < s.length; i++) for (let k = i + 1; k < s.length; k++) if (s[i] > s[k]) c++;
  return c;
}
