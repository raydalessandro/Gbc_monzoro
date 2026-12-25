// movimenti/pedala.ts — illpolli sulla bici elettrica a passo d'uomo, accanto a chi cammina. Puro.
//
// A quella velocità una bici non va dritta: la ruota dietro disegna una biscia larga una mano, il manubrio la rincorre. Le ruote girano dei
// metri che fanno, né più né meno. Le gambe danno un giro di pedali ogni tanto; nel mezzo spinge il motore e lui sta coi piedi pari.

import { clamp, lerp, TAU } from "../motore/numeri";
import { MANO } from "../motore/solido/persona/gesti";
import type { Braccio, PosaPersona } from "../motore/solido/persona/posa";
import { quote } from "../motore/solido/persona/scheletro";
import { type V3, dopo, gira, giroX, giroY, meno, piu, tra } from "../motore/solido/vet";
import { BICI, PASSO_BICI, type StatoBici, manopole, pedali } from "../cose/bici";
import { ILLPOLLI } from "../persone/illpolli";
import type { Dove } from "../scene/palco";
import type { Strada } from "./strada";

/** La biscia: quanto è larga (metri per parte) e quanto è lunga. */
const [BISCIA, ONDA] = [0.045, 3.3];
/** Ogni quanti metri dà un giro di pedali, e in quanti lo dà. */
const [OGNI, GIRO] = [6.4, 4.1];
/** I piedi pari: il sinistro avanti. */
const PARI = Math.PI / 2;
const liscio = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };

export interface Pedalata { bici: StatoBici; dove: Dove; /** 0 col piede a terra … 1 in sella */ su: number; pedivelle: number }
export function pedala(S: Strada, avanti = 0, lato = 0): (t: number) => Pedalata {
  const k = TAU / ONDA;
  return (t) => {
    const s = S.metri(t);
    const va = S.va(t);
    const x = k * (s + avanti);
    // la ruota dietro sulla sua biscia; la bici guarda lungo la tangente, il manubrio dà la curva
    const [d1, d2] = [BISCIA * k * Math.cos(x), -BISCIA * k * k * Math.sin(x)];
    const volta = Math.atan(d1);
    const curva = d2 / (1 + d1 * d1) ** 1.5;
    const yaw = S.yaw + volta;
    const [rx, rz] = S.punto(s, avanti + PASSO_BICI.dietro, lato + BISCIA * Math.sin(x));
    const su = liscio(va * 1.4);
    const n = Math.floor(s / OGNI);
    const pedivelle = PARI + TAU * (n + liscio((s - n * OGNI) / GIRO));
    return {
      dove: { x: rx - Math.sin(yaw) * PASSO_BICI.dietro, z: rz - Math.cos(yaw) * PASSO_BICI.dietro, yaw, pende: lerp(BICI.pende, 0.13 * curva, su) },
      bici: { sterzo: Math.atan((PASSO_BICI.davanti - PASSO_BICI.dietro) * curva), pende: 0, ruote: 0.4 + s / PASSO_BICI.raggio, pedivelle },
      su, pedivelle,
    };
  };
}

/** Dove il piede poggia sul pedale, dalla caviglia: un po' avanti, un piede pigro non ci sta con la punta. */
const POGGIA = 0.03;
/** La posa di chi pedala, nello spazio della bici. `testa`: dove la gira per guardare qualcuno. */
export function inBici(q: Pedalata, testa: { yaw: number; pitch: number } = { yaw: 0, pitch: 0 }): Partial<PosaPersona> {
  const P = ILLPOLLI;
  const H = P.misure.alto;
  const a = q.pedivelle;
  const piedi = pedali(a).map((p, i) => {
    const s = i ? -1 : 1;
    // il tallone va giù quando spinge e resta un po' su quando risale
    const punta = 0.1 - 0.16 * s * Math.sin(a);
    const yaw = s * 0.1;
    const sopra = piu(p, [s * 0.012, 0.01, 0]);
    const su = meno(sopra, gira(dopo(giroY(yaw), giroX(punta)), [0, -0.072 * H, POGGIA * H]));
    if (i) return { a: su, punta, yaw };
    // da fermo il sinistro sta a terra (la bici pende: il terreno, da qui, è un filo più su)
    const terra: V3 = [0.27, 0.072 * H + 0.27 * BICI.pende, 0.05];
    const via = tra(terra, su, q.su);
    return { a: [via[0] + 0.07 * Math.sin(Math.PI * q.su), via[1], via[2]] as V3, punta: punta * q.su, yaw: lerp(0.35, yaw, q.su) };
  });
  const presa = manopole(q.bici.sterzo);
  const pende = q.dove.pende ?? 0;
  return {
    giu: quote(P).anca * H - (BICI.sella + 0.08), lato: 0.012 * Math.cos(a), avanti: BICI.siede, bacino: 0.05 * Math.cos(a), pende: 0.03 * Math.cos(a),
    // la schiena resta dritta mentre la bici si piega
    piega: 0.19, inclina: pende - 0.03 * Math.cos(a), torce: 0.16 * testa.yaw - 0.05 * Math.cos(a),
    testaPitch: -0.09 + testa.pitch, testaYaw: 0.84 * testa.yaw, testaRoll: -0.06 * testa.yaw,
    piedi: piedi as unknown as PosaPersona["piedi"],
    braccia: presa.map((m, i): Braccio => { const s = i ? -1 : 1; return { mano: piu(m, [s * 0.017, 0.026, -0.08]), verso: [s * 0.55, -0.8, -0.3], dita: MANO.pugno }; }) as unknown as PosaPersona["braccia"],
  };
}
