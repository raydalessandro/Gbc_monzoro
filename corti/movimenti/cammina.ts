// movimenti/cammina.ts — la camminata di Monzoro: svogliata, pesante, di chi va perché vanno anche gli altri. Puro.
//
// I piedi li mette passo.ts (un piede a terra sta nella sua orma e non scivola). Qui c'è il carattere: passi corti, poco rimbalzo, il
// corpo che cade su ogni passo e la testa che ci arriva dopo, le mani che non fanno niente. Ognuno ha la sua maniera.

import { lerp } from "../motore/numeri";
import type { Andatura, Cammino } from "../motore/solido/persona/passo";
import type { PosaPersona } from "../motore/solido/persona/posa";
import { MANO } from "../motore/solido/persona/gesti";
import { scheletro } from "../motore/solido/persona/scheletro";
import { type V3, dopo, gira, giroX, meno, piu, trasposta } from "../motore/solido/vet";
import type { Paesano, Sta } from "../persone/scheda";
import { IN_PIEDI } from "../persone/prime_due";
import type { Strada } from "./strada";

export interface Maniera {
  /** dove tiene le mani: nella tasca della felpa, dietro la schiena, o lungo i fianchi */
  mani: "tasca" | "dietro" | "penzoloni";
  /** quanto è lungo un passo (altezze), quanto è vivo (1 un bambino contento) */
  passo: number;
  brio: number;
  /** quanto cade su ogni passo, quanto dondola di lato */
  pesante: number;
  dondola: number;
  /** la schiena (+ curva, − la pancia avanti) e la testa che pende (radianti) */
  curvo: number;
  testa: number;
}
export const MANIERE: Readonly<Record<string, Maniera>> = {
  // la pancia arriva prima di lui; dondola come una barca
  signore_barba: { mani: "dietro", passo: 0.315, brio: 0.5, pesante: 1.1, dondola: 2.1, curvo: -0.085, testa: 0.06 },
  // trascina i piedi, le spalle chiuse, guarda per terra
  ragazza_felpa: { mani: "tasca", passo: 0.335, brio: 0.45, pesante: 0.8, dondola: 1.3, curvo: 0.1, testa: 0.1 },
  // a piedi va curvo, come sulla panchina, con le braccia che gli pendono davanti
  illpolli: { mani: "penzoloni", passo: 0.32, brio: 0.62, pesante: 1, dondola: 1.6, curvo: 0.2, testa: -0.02 },
};
/** Chi non è fra loro cammina come sta. */
const COME: Readonly<Record<Sta, Maniera>> = {
  mani_dietro: MANIERE.signore_barba, mani_in_tasca: MANIERE.ragazza_felpa, curvo: MANIERE.illpolli,
  dritto: { mani: "penzoloni", passo: 0.33, brio: 0.55, pesante: 1, dondola: 1.4, curvo: 0.08, testa: 0.06 },
};
const maniera = (P: Paesano): Maniera => MANIERE[P.id] ?? COME[P.sta];

/** Il cammino di `P` lungo la strada: ognuno fa i passi lunghi come le sue gambe, ma tutti vanno alla stessa velocità. */
export function cammino(P: Paesano, S: Strada, parte: number, avanti = 0, lato = 0): Cammino {
  const { passo, brio } = maniera(P);
  const L = S.lunga / Math.max(2, Math.round(S.lunga / (passo * P.misure.alto)));
  // il corpo parte mezzo passo dopo il primo piede: si anticipa, così sta esattamente dove dice la strada
  return { punti: [S.punto(0, avanti, lato), S.punto(S.lunga, avanti, lato)], parte: parte - L / 2 / S.velocita, passo: L / P.misure.alto, ritmo: S.velocita / L, brio, inizio: S.yaw, fine: S.yaw };
}

/** Le mani ferme sul corpo: dove sono da fermo, attaccate alla schiena, così vanno dove va lei. */
function maniSulCorpo(P: Paesano, posa: Partial<PosaPersona>, da: Partial<PosaPersona>): PosaPersona["braccia"] {
  const [A, B] = [da, posa].map((q) => scheletro(P, { ...q, braccia: undefined }).schiena(0.4));
  const R = dopo(B.R, trasposta(A.R));
  const porta = (p: V3): V3 => piu(B.o, gira(R, meno(p, A.o)));
  // dietro la schiena le dita si chiudono in giù, una mano nell'altra: di fianco altrimenti sembra che chieda qualcosa
  const giu = da.braccia![0].mano![2] < 0 ? { giro: giroX(-1.6), dita: MANO.pugno } : {};
  return da.braccia!.map((b) => ({ ...b, ...giu, mano: porta(giu.giro ? piu(b.mano!, [-0.45 * b.mano![0], 0, 0.03 * P.misure.alto]) : b.mano!), verso: gira(R, b.verso!) })) as unknown as PosaPersona["braccia"];
}

/** La posa di chi cammina svogliato. `testa`: dove la gira per guardare qualcuno (radianti), sopra a tutto il resto. */
export function svogliata(P: Paesano, testa: (t: number) => { yaw: number; pitch: number } = () => ({ yaw: 0, pitch: 0 })): (t: number, w: Andatura) => Partial<PosaPersona> {
  const M = maniera(P);
  const H = P.misure.alto;
  const ferma = M.mani === "penzoloni" ? null : IN_PIEDI[P.sta]?.(H) ?? null;
  return (t, w) => {
    const { va, posa: p } = w;
    // a che punto del passo siamo, letto dal corpo: 0 sopra il piede sinistro, π sopra il destro
    const f = va > 0.02 ? Math.atan2(-(p.bacino ?? 0) / (0.13 * M.brio), (p.lato ?? 0) / (0.012 * H)) : 0;
    // il corpo cade dopo che il piede ha toccato, e ci resta un attimo; la schiena e la testa arrivano dopo ancora
    const cade = (ritardo: number) => va * M.pesante * Math.max(0, -Math.cos(2 * f - ritardo)) ** 1.6;
    const g = testa(t);
    const piega = (p.piega ?? 0) + M.curvo + 0.03 * cade(1.1);
    const posa: Partial<PosaPersona> = {
      giu: (p.giu ?? 0) + H * ((M.dondola > 1.5 ? 0.006 : 0.001) * va + 0.007 * cade(0.45)),
      lato: (p.lato ?? 0) * M.dondola, pende: (p.pende ?? 0) * M.dondola, bacino: p.bacino,
      avanti: (p.avanti ?? 0) + (M.curvo < 0 ? 0.012 * H : 0),
      piega, inclina: (p.inclina ?? 0) * M.dondola, torce: (p.torce ?? 0) + 0.2 * g.yaw,
      testaYaw: (p.testaYaw ?? 0) + 0.8 * g.yaw, testaPitch: M.testa + g.pitch - 0.62 * piega + 0.055 * cade(1.7), testaRoll: -0.5 * (p.inclina ?? 0) * M.dondola + 0.03 * Math.sin(f) * va - 0.06 * g.yaw,
    };
    if (ferma) posa.braccia = maniSulCorpo(P, posa, ferma);
    else posa.braccia = p.braccia?.map((b) => ({ ...b, avanti: (b.avanti ?? 0) + lerp(0, 0.12, va), gomito: (b.gomito ?? 0.2) * 0.7, polso: -0.5 * (b.trascina ?? 0) * va, pugno: 0.3 })) as unknown as PosaPersona["braccia"];
    return posa;
  };
}
