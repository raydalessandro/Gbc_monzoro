// copione/regista.ts — il corto intero come un nastro: a ogni secondo il suo disegno. Gira nel browser (o in un lavoratore, vedi officina/).

import { Pittore } from "../motore/solido/pittore";
import { apertura } from "../scene/apertura";
import { type Montata, allestisci } from "../scene/palco";
import type { Corto } from "./componi";

/** I pezzi si allestiscono quando servono, e un pittore solo basta per tutte le scene. */
export function regista(C: Corto): Montata {
  const pronti: Montata[] = [];
  let pittore: Pittore | null = null;
  let chiave = "";
  const uno = (larga: number, alta: number, misura: number): Pittore => { const k = `${larga}x${alta}x${misura}`; if (k !== chiave || !pittore) { chiave = k; pittore = new Pittore(larga, alta, misura); } return pittore; };
  const quale = (t: number) => { let i = 0; while (i + 1 < C.pezzi.length && C.pezzi[i + 1].da <= t + 1e-6) i++; return i; };
  const pezzo = (i: number): Montata => (pronti[i] ??= C.pezzi[i].apertura ? apertura(C.pezzi[i].apertura!.arriva, C.pezzi[i].apertura!.titolo) : allestisci(C.pezzi[i].scena!, uno));
  return {
    dipinge: (t, larga, alta, misura) => { const i = quale(t); return pezzo(i).dipinge(t - C.pezzi[i].da, larga, alta, misura); },
    quale: (t) => { const i = quale(t); return C.pezzi[i].da + pezzo(i).quale(t - C.pezzi[i].da); },
  };
}
