// scene/discesa.ts — la strada che fa la camera, dal cielo a un luogo. Puro.
//
// Dall'alto si parte sempre uguale; dove si arriva lo dice un dato solo: il nome di un luogo di pianta.ts, o due numeri sulla pianta («331,560»).
// La distanza si dimezza a tempo costante: così la discesa sembra andare sempre alla stessa velocità, da due chilometri a venti metri.

import { clamp, lerp } from "../motore/numeri";
import type { V3 } from "../motore/solido/vet";
import { CENTRO, tettoSu } from "../luoghi/paese";
import { LUOGHI, type Luogo, type P2 } from "../luoghi/pianta";

/** I tempi (secondi): quando comincia a scendere, quando è ferma, quando si spegne l'ultima finestra, quanto dura tutto. */
export const TEMPI = { parte: 2, ferma: 11.6, buio: 13.4, dura: 15 } as const;
/** Da lassù si sta bassi sull'orizzonte: il paese in basso, piccolo, e sopra tutto il cielo per il titolo (`cielo`: di quanti gradi si guarda più su). */
const ALTO = { lontano: 1900, giu: 16, guarda: -30, cielo: 8.2 };
export const APRE = 0.27;

export function luogo(nome: string): Luogo {
  if (!nome) return LUOGHI.panchina;
  if (nome in LUOGHI) return LUOGHI[nome as keyof typeof LUOGHI];
  const n = nome.split(",").map(Number);
  if (n.length === 2 && n.every(Number.isFinite)) return { dove: [n[0], n[1]] };
  throw new Error(`«${nome}» non è un luogo: scegli fra ${Object.keys(LUOGHI).join(", ")}, oppure dai due numeri sulla pianta, per esempio 331,560`);
}
const morbido = (x: number) => { const u = clamp(x); return u * u * u * (u * (u * 6 - 15) + 10); };

/** Parte piano, tiene il passo sopra il paese, e s'appoggia in un tempo più lungo. */
const [AVVIO, POSA] = [0.24, 0.46];
function corsa(x: number): number {
  const somma = (u: number) => u * u * u - (u * u * u * u) / 2;
  const tutto = 1 - AVVIO / 2 - POSA / 2;
  if (x < AVVIO) return (AVVIO * somma(x / AVVIO)) / tutto;
  if (x < 1 - POSA) return (x - AVVIO / 2) / tutto;
  return 1 - (POSA * somma((1 - x) / POSA)) / tutto;
}

/** Dove sta e che cosa guarda la camera, in metri sulla pianta. */
export function camera(L: Luogo, t: number): { occhio: V3; guarda: V3; lontano: number } {
  const x = clamp((t - TEMPI.parte) / (TEMPI.ferma - TEMPI.parte));
  const s = corsa(x);
  const D = L.vicino ?? 40;
  const spinta = 1 - 0.045 * morbido(t / 5) * (1 - s);
  const d = Math.exp(lerp(Math.log(ALTO.lontano), Math.log(D), s)) * spinta;
  const via = clamp((d - D) / (ALTO.lontano - D)) ** 0.9;
  const giu = (lerp(ALTO.giu, L.giu ?? 36, s) * Math.PI) / 180;
  const az = (lerp(ALTO.guarda, L.guarda ?? 0, s) * Math.PI) / 180;
  const c: P2 = [lerp(L.dove[0], CENTRO[0] + 10, via), lerp(L.dove[1], CENTRO[1] - 40, via)];
  // si mira un po' sopra: quel che conta sta nel terzo basso, e dietro si vedono le case
  const y = lerp(2.9, 0, via);
  const occhio: V3 = [c[0] + Math.sin(az) * Math.cos(giu) * d, y + Math.sin(giu) * d, c[1] + Math.cos(az) * Math.cos(giu) * d];
  const su = giu - (ALTO.cielo * Math.PI * via ** 0.8) / 180;
  return { lontano: d, occhio, guarda: [occhio[0] - Math.sin(az) * Math.cos(su) * d, occhio[1] - Math.sin(su) * d, occhio[2] - Math.cos(az) * Math.cos(su) * d] };
}
/** Quanta aria c'è, nel punto peggiore della discesa, fra la camera e i tetti che le passano sotto. */
export function aria(L: Luogo): number {
  let m = Infinity;
  for (let t = 0; t <= TEMPI.dura; t += 1 / 24) { const { occhio: [x, y, z] } = camera(L, t); m = Math.min(m, y - tettoSu(x, z, 2)); }
  return m;
}
