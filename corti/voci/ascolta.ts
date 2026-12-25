// voci/ascolta.ts — da una registrazione a quello che serve al corto: silenzi tagliati, volume pari, bocca. Puro.
//
// Vale per le voci fatte qui e per quelle registrate da una persona.

import { clamp } from "../motore/numeri";

/** Una cifra della bocca ogni 40 millesimi. */
export const BOCCHE = 25;
const forza = (a: Float32Array, da: number, fino: number): number => { let s = 0; for (let i = da; i < fino; i++) s += a[i] * a[i]; return Math.sqrt(s / Math.max(1, fino - da)); };
/** Il volume di ogni pezzetto lungo `passo` campioni. */
const volumi = (a: Float32Array, passo: number): number[] => Array.from({ length: Math.ceil(a.length / passo) }, (_, i) => forza(a, Math.round(i * passo), Math.min(a.length, Math.round((i + 1) * passo))));
/** Quanto è forte quando parla davvero: il livello che superano solo i pezzetti più forti. */
const pieno = (V: readonly number[]): number => [...V].sort((x, y) => x - y)[Math.floor(0.95 * (V.length - 1))] ?? 0;

/** Via il silenzio prima e dopo: ne restano `bordo` secondi, sfumati per non fare scatti. */
export function rifila(a: Float32Array, campioni: number, bordo = 0.03): Float32Array {
  const passo = campioni / 100;
  const V = volumi(a, passo);
  const soglia = pieno(V) * 0.02;
  const primo = V.findIndex((v) => v > soglia);
  if (primo < 0 || !soglia) return new Float32Array(0);
  const ultimo = V.length - 1 - [...V].reverse().findIndex((v) => v > soglia);
  const y = a.slice(Math.max(0, Math.round((primo - bordo * 100) * passo)), Math.min(a.length, Math.round((ultimo + 1 + bordo * 100) * passo)));
  const orlo = Math.min(Math.round(campioni * 0.008), y.length >> 1);
  for (let i = 0; i < orlo; i++) { y[i] *= i / orlo; y[y.length - 1 - i] *= i / orlo; }
  return y;
}
/** Allo stesso volume delle altre: `quanto` è il livello dei momenti forti. Mai oltre il tetto. */
export function pareggia(a: Float32Array, campioni: number, quanto: number): Float32Array {
  const p = pieno(volumi(a, campioni / BOCCHE));
  if (!p) return a;
  let cima = 0;
  for (const x of a) cima = Math.max(cima, Math.abs(x));
  const k = Math.min(quanto / p, 0.89 / cima);
  return a.map((x) => x * k);
}
/** L'apertura della bocca: una cifra da 0 a 9 ogni 40 millesimi, rispetto ai momenti forti della battuta stessa. */
export function bocca(a: Float32Array, campioni: number): string {
  const V = volumi(a, campioni / BOCCHE);
  const alto = 20 * Math.log10(pieno(V) + 1e-9);
  return V.map((v) => Math.round(clamp((20 * Math.log10(v + 1e-9) - alto + 26) / 26) * 0.92 * 9)).join("");
}
/** Da un numero di campioni al secondo a un altro, e insieme il tono: `su` 2 è un'ottava sopra. */
export function ricampiona(a: Float32Array, da: number, a_: number, su = 1): Float32Array {
  const passo = (da / a_) * su;
  const taglio = Math.min(1, 1 / passo);
  const LATO = 16 / taglio;
  return Float32Array.from({ length: Math.floor(a.length / passo) }, (_, i) => {
    const x = i * passo;
    let [s, tutto] = [0, 0];
    for (let j = Math.max(0, Math.ceil(x - LATO)); j <= Math.min(a.length - 1, Math.floor(x + LATO)); j++) {
      const d = j - x;
      const y = Math.PI * d * taglio;
      const w = (Math.abs(y) < 1e-6 ? 1 : Math.sin(y) / y) * (0.5 + 0.5 * Math.cos((Math.PI * d) / LATO));
      s += a[j] * w;
      tutto += w;
    }
    return s / tutto;
  });
}
