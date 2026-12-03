/** Exact determinants and the Leibniz expansion, in BigInt arithmetic. */
import { permutations, sign, type Permutation } from './permutations';

export type BigMatrix = readonly (readonly bigint[])[];

function assertSquare(a: BigMatrix): number {
  const n = a.length;
  if (!a.every(r => r.length === n)) throw new Error('matrix must be square');
  return n;
}

/**
 * Bareiss fraction-free elimination: every division is exact, so the whole
 * computation stays in the integers. Rows are swapped when a pivot is zero.
 */
export function detBareiss(a: BigMatrix): bigint {
  const n = assertSquare(a);
  if (n === 0) return 1n;
  const m = a.map(r => [...r]);
  let sgn = 1n;
  let prev = 1n;
  for (let k = 0; k < n - 1; k++) {
    if (m[k][k] === 0n) {
      const r = m.findIndex((row, i) => i > k && row[k] !== 0n);
      if (r < 0) return 0n;
      [m[k], m[r]] = [m[r], m[k]];
      sgn = -sgn;
    }
    for (let i = k + 1; i < n; i++) {
      for (let j = k + 1; j < n; j++) m[i][j] = (m[i][j] * m[k][k] - m[i][k] * m[k][j]) / prev;
      m[i][k] = 0n;
    }
    prev = m[k][k];
  }
  return sgn * m[n - 1][n - 1];
}

export interface LeibnizTerm {
  readonly sigma: Permutation;
  readonly sign: 1 | -1;
  /** M[i][sigma(i)] for i = 0..n-1 */
  readonly factors: readonly bigint[];
  readonly product: bigint;
  /** sign * product */
  readonly contribution: bigint;
}

/** One term per permutation (lexicographic order): det M = sum of the contributions. */
export function leibnizTerms(a: BigMatrix): LeibnizTerm[] {
  const n = assertSquare(a);
  return permutations(n).map(sigma => {
    const factors = sigma.map((j, i) => a[i][j]);
    const product = factors.reduce((p, f) => p * f, 1n);
    const s = sign(sigma);
    return { sigma, sign: s, factors, product, contribution: BigInt(s) * product };
  });
}

export const leibnizSum = (a: BigMatrix): bigint => leibnizTerms(a).reduce((s, t) => s + t.contribution, 0n);
