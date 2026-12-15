/**
 * Data for the Leibniz part of the short film: a few permutations sigma, each with its
 * sign, the factors m_{i,sigma(i)}, their product, and one representative family of paths
 * (one path A_i -> B_sigma(i) per source, chosen with as few shared vertices as possible).
 */
import type { Path } from './dag';
import type { Scene1Data } from './lgvExample';
import { sign, type Permutation } from './permutations';

export interface ShortSigma {
  readonly sigma: Permutation;
  readonly sign: 1 | -1;
  /** factors[i] = m_{i, sigma(i)} */
  readonly factors: readonly number[];
  /** Number of families with this sigma: the product of the factors. */
  readonly product: number;
  /** One representative family: paths[i] goes from A_i to B_sigma(i). */
  readonly paths: readonly Path[];
}

/** Vertices that lie on two or more of the paths. */
function sharedCount(paths: readonly Path[]): number {
  const seen = new Map<string, number>();
  for (const p of paths) for (const v of new Set(p)) seen.set(String(v), (seen.get(String(v)) ?? 0) + 1);
  return [...seen.values()].filter(c => c > 1).length;
}

export function shortSigma(s1: Scene1Data, sigma: Permutation): ShortSigma {
  const lists = sigma.map((j, i) => s1.paths[i][j]);
  const factors = lists.map(l => l.length);
  const product = factors.reduce((a, b) => a * b, 1);
  if (product === 0) throw new Error(`no family with sigma = [${sigma.join(' ')}]`);
  // every choice of one path per source, in order; keep the first with the fewest shared vertices
  let best: Path[] = [], bestShared = Infinity;
  const pick = (i: number, chosen: Path[]): void => {
    if (i === lists.length) {
      const s = sharedCount(chosen);
      if (s < bestShared) { bestShared = s; best = [...chosen]; }
      return;
    }
    for (const p of lists[i]) { chosen.push(p); pick(i + 1, chosen); chosen.pop(); }
  };
  pick(0, []);
  return { sigma, sign: sign(sigma), factors, product, paths: best };
}
