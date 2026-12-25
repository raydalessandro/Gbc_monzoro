// grammatica.ts — la grammatica visiva di Monzoro: le regole che fanno riconoscere un corto dal primo fotogramma. Puro.
//
//   1. Teste grandi su corpi veri. Vestiti, mani e luoghi sono credibili; la testa è un po' più grande del giusto.
//   2. Palpebre a mezz'asta, sempre. Nessuno si stupisce di niente.
//   3. Un segno strano a testa, in faccia, che si legge da lontano.
//   4. Si sta fermi. Si muove solo chi parla, un gesto per frase: ci arriva morbido e ci resta.
//   5. La testa parte prima, la mano la segue. Mentre qualcuno si muove i disegni sono 24 al secondo, da fermi 12.
//   6. La camera è di fronte e non si muove. Si cambia inquadratura solo con uno stacco.
//   7. Una luce sola, di sera. Fuori dalla luce il mondo finisce.
//   8. Prima della frase grossa, silenzio.

import { clamp, dado, lerp } from "./motore/numeri";

export const FOTOGRAMMI = 24;
/** Quanto dura il passaggio da una posa all'altra, e quanto dopo la testa parte la mano (secondi). */
export const PASSA = 0.6;
export const SEGUE = 0.09;
/** Il secondo del disegno che si vede in quel momento: `mosse` sono gli inizi di tutti i gesti della scena. */
export function scatto(t: number, mosse: readonly number[]): number {
  const n = Math.floor(t * FOTOGRAMMI + 1e-6);
  const vivo = mosse.some((m) => t >= m - 0.05 && t <= m + PASSA + SEGUE + 0.05);
  return (vivo ? n : n - (n % 2)) / FOTOGRAMMI;
}

export interface Battuta { chi: string; t: number; dura: number; testo: string; /** detta piano: le parole sullo schermo sono più piccole */ piano?: boolean; /** l'apertura della bocca nella voce registrata: una cifra da 0 a 9 ogni 40 millesimi */ bocca?: string }

export const CIFRE = 25;
/** Quanto è aperta la bocca nella voce registrata, a `x` secondi dal principio della battuta. */
export function daVoce(cifre: string, x: number): number {
  const n = Math.floor(x * CIFRE - 0.5);
  const v = (i: number) => Number(cifre[i] ?? 0) / 9;
  return lerp(v(n), v(n + 1), x * CIFRE - 0.5 - n);
}

/** La bocca di chi parla: poche forme, sette al secondo, una scivola nell'altra; chiusa nelle pause. */
export function bocca(B: readonly Battuta[], chi: string, t: number): number {
  const b = B.find((x) => x.chi === chi && t >= x.t && t < x.t + x.dura);
  if (!b) return 0;
  if (b.bocca) return 0.85 * daVoce(b.bocca, t - b.t);
  const q = (t - b.t) * 7;
  const forma = (n: number) => {
    if (n <= 0 || n >= b.dura * 7 - 0.5) return 0;
    const r = dado(n * 131 + Math.round(b.t * 10));
    r();
    return [0.06, 0.25, 0.42, 0.6, 0.3, 0.8][Math.floor(r() * 6)];
  };
  return lerp(forma(Math.floor(q)), forma(Math.floor(q) + 1), morbido(q - Math.floor(q)));
}
const morbido = (x: number) => x * x * (3 - 2 * x);
/** Da una posa all'altra, 0 … 1: un filo di rincorsa, arriva appena oltre e si siede. */
export const passaggio = (x: number): number => morbido(clamp(x * 1.12)) - 0.05 * Math.sin(clamp(x / 0.3) * Math.PI) + 0.045 * Math.sin(clamp((x - 0.62) / 0.38) * Math.PI);

/**
 * Le pose tenute, in ordine di tempo. Ogni passaggio prende un filo di rincorsa, arriva appena oltre e si siede.
 * Le voci in `dopo` (le mani, le spalle) partono in ritardo rispetto alla testa.
 */
export function pose<T extends Record<string, number>>(P: readonly (readonly [number, T])[], t: number, dopo: readonly (keyof T)[] = []): T {
  let i = 0;
  while (i + 1 < P.length && P[i + 1][0] <= t) i++;
  const [da, ora] = P[i];
  if (!i) return ora;
  const prima = P[i - 1][1];
  return Object.fromEntries(Object.keys(ora).map((k) => {
    const x = clamp((t - da - (dopo.includes(k) ? SEGUE : 0)) / PASSA);
    return [k, lerp(prima[k], ora[k], passaggio(x))];
  })) as T;
}
