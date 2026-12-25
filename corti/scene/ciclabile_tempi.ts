// scene/ciclabile_tempi.ts — quando si sentono i passi, le unghie del gallo e i pedali nella prova della ciclabile. Uso: npx tsx scene/ciclabile_tempi.ts > tempi.json
//
// I rumori si leggono dai movimenti: se un passo cambia, cambia anche il suo suono.

import { cammino } from "../movimenti/cammina";
import { AVVIO } from "../movimenti/strada";
import { pedala } from "../movimenti/pedala";
import { zampetta } from "../movimenti/zampetta";
import { RAGAZZA, SIGNORE } from "../persone/prime_due";
import { CORSETTE, FINE, G } from "./ciclabile";

const S = G.strada;
/** quando ogni tallone tocca (passo.ts: sei decimi di passo prima che il corpo ci sia sopra) */
const passi = [RAGAZZA, SIGNORE].map((P) => {
  const c = cammino(P, S, -2);
  return Array.from({ length: 200 }, (_, k) => c.parte + AVVIO / 2 + (k - 0.6 + 0.5) / c.ritmo!).filter((t) => t > 0 && t < FINE);
});
const Z = zampetta(S, CORSETTE, { dura: FINE });
const unghie: number[] = [];
for (let t = 1 / 240; t < FINE; t += 1 / 240) for (const i of [0, 1]) if (Z.posa(t - 1 / 240).passi![i].alta > 0 && Z.posa(t).passi![i].alta === 0) unghie.push(t);
const va = pedala(S);
// dove la catena tira e dove la ruota libera ticchetta, dieci volte al secondo
const tira = Array.from({ length: Math.ceil(FINE * 10) }, (_, i) => (va(i / 10 + 0.05).pedivelle - va(i / 10 - 0.05).pedivelle) * 10);
console.log(JSON.stringify({ dura: FINE, lei: passi[0], lui: passi[1], unghie, tira }));
