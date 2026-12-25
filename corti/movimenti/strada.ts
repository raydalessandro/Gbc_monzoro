// movimenti/strada.ts — andare da un posto a un altro a velocità costante: dove si è a ogni istante. Puro.
//
// È la riga su cui si appoggiano tutti: chi cammina, chi pedala, il gallo e la camera. Se la velocità è la stessa, il gruppo resta insieme.

import { clamp } from "../motore/numeri";
import type { Ripresa } from "../motore/solido/quadro";
import type { V3 } from "../motore/solido/vet";
import type { Ombre } from "../luoghi/luogo";

export type P2 = readonly [x: number, z: number];
/** Metri al secondo: quello di chi non ha voglia di arrivare. Un adulto normale fa 1,4. */
export const SVOGLIATI = 0.87;
/** In quanto tempo si prende velocità, e la si perde (secondi). È quello di passo.ts. */
export const AVVIO = 0.75;

export interface Tragitto {
  da: P2;
  a: P2;
  /** quando parte (secondi): negativo se la scena comincia che sono già in cammino */
  parte?: number;
  velocita?: number;
}
export interface Strada {
  /** quanto è lunga (metri), quando arriva (secondi), da che parte va (radianti) */
  lunga: number;
  arriva: number;
  yaw: number;
  velocita: number;
  /** quanti metri ha fatto, e a che velocità va adesso (0 fermo … 1 in cammino) */
  metri: (t: number) => number;
  va: (t: number) => number;
  /** il punto a `s` metri dalla partenza, spostato di `avanti` e di `lato` (+ alla sinistra di chi cammina) */
  punto: (s: number, avanti?: number, lato?: number) => P2;
}
export function strada({ da, a, parte = 0, velocita: v = SVOGLIATI }: Tragitto): Strada {
  const [dx, dz] = [a[0] - da[0], a[1] - da[1]];
  const lunga = Math.hypot(dx, dz);
  if (lunga < 0.5) throw new Error("Il tragitto è più corto di un passo: servono due posti diversi.");
  const dura = lunga / v + AVVIO;
  const [ux, uz] = [dx / lunga, dz / lunga];
  return {
    lunga, yaw: Math.atan2(dx, dz), velocita: v, arriva: parte + dura,
    metri: (t) => {
      const u = clamp(t - parte, 0, dura);
      if (u < AVVIO) return (v * u * u) / (2 * AVVIO);
      if (u > dura - AVVIO) return lunga - (v * (dura - u) ** 2) / (2 * AVVIO);
      return v * (u - AVVIO / 2);
    },
    va: (t) => clamp(Math.min(t - parte, parte + dura - t) / AVVIO),
    punto: (s, avanti = 0, lato = 0) => [da[0] + ux * (s + avanti) + uz * lato, da[1] + uz * (s + avanti) - ux * lato],
  };
}

/** La camera che accompagna: la stessa ripresa, che va avanti coi metri della strada. Non segue i passi, quindi non dondola. */
export const accompagna = (S: Strada, r: Ripresa): ((t: number) => Ripresa) => (t) => ({ ...r, da: sposta(S, r.da, t), a: sposta(S, r.a, t) });
/** E le ombre con lei. */
export const ombreCon = (S: Strada, o: Ombre): ((t: number) => Ombre) => (t) => ({ ...o, attorno: sposta(S, o.attorno, t) });
/** Un punto detto nello spazio del gruppo (x la loro sinistra, z avanti, lo zero dove il gruppo è adesso), nel mondo. */
export const sposta = (S: Strada, [x, y, z]: V3, t: number): V3 => { const [a, b] = S.punto(S.metri(t), z, x); return [a, y, b]; };
