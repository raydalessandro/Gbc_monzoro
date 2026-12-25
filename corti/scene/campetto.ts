// scene/campetto.ts — la prova del campetto: due che parlano davanti alla porta, e gli altri punti del posto.
//
//   npx tsx scene/gira.ts campetto --dura 16.5                       la scena davanti alla porta
//   npx tsx scene/gira.ts campetto --variante panchine --prova 1     un altro punto: veduta, panchine, scivolo, montagnola
//   npx tsx scene/gira.ts campetto --variante giorno --prova 1       col sole, dal punto della foto
//
// Le battute sono un segnaposto: il testo vero lo scrive chi fa il corto.

import { MANO } from "../motore/solido/persona/gesti";
import type { PosaPersona } from "../motore/solido/persona/posa";
import type { Ripresa } from "../motore/solido/quadro";
import { type Battuta, pose } from "../grammatica";
import { type NomePunto, PUNTI, campetto } from "../luoghi/campetto";
import { ILLPOLLI, STA_ILLPOLLI, TRE } from "../persone/illpolli";
import { RAGAZZA, SIGNORE, STA } from "../persone/prime_due";
import type { Paesano } from "../persone/scheda";
import { type Attore, monta, seduto } from "./palco";

type Bracci = PosaPersona["braccia"];
/** Seduto in un posto basso o alto quanto serve: i gomiti sulle ginocchia o le mani in tasca. */
const siede = (P: Paesano, alta: number, curvo: number, gira = 0) => (): Partial<PosaPersona> => {
  const s = seduto(P, alta);
  const avanti = 0.42 + (0.45 - alta) * 0.7;
  return {
    giu: s.giu, lato: 0, avanti: 0, piega: curvo, inclina: 0, torce: 0, bacino: 0, pende: 0, testaPitch: 0.06 - curvo * 0.7, testaYaw: gira, testaRoll: 0.04,
    piedi: [{ a: [0.15, 0.13, avanti], yaw: 0.25 }, { a: [-0.15, 0.13, avanti + 0.03], yaw: -0.25 }],
    braccia: [1, -1].map((k) => ({ mano: [k * 0.17, alta + 0.22, 0.31 + curvo * 0.15], verso: [0.75 * k, -0.7, -0.3], dita: MANO.morbida })) as unknown as Bracci,
  };
};
const variante = (window as unknown as { VARIANTE?: string }).VARIANTE || "porta";
const giorno = variante.startsWith("giorno");
const nome = (giorno ? variante.slice(7) || "veduta" : variante.split(":")[0]) as NomePunto;
const punto = PUNTI[nome];
const riprese = punto.riprese as Record<string, Ripresa>;
const luogo = campetto(nome, { giorno });

if (nome === "porta") {
  const BATTUTE: readonly Battuta[] = [
    { chi: "illpolli", t: 1.6, dura: 1.9, testo: "Io in porta sto benissimo." },
    { chi: "ragazza_felpa", t: 4.6, dura: 1.2, testo: "Non arriva nessuno." },
    { chi: "illpolli", t: 7.6, dura: 0.6, testo: "Appunto." },
    { chi: "ragazza_felpa", t: 11.6, dura: 1.9, testo: "E se arriva qualcuno?" },
    { chi: "illpolli", t: 14.4, dura: 0.9, testo: "Mi sposto." },
  ];
  const lui = (t: number): Partial<PosaPersona> => {
    const base = STA_ILLPOLLI(t, 0 as never) as Partial<PosaPersona>;
    const H = ILLPOLLI.misure.alto;
    const p = pose([
      [0, { su: 0, yaw: 0, pitch: 0, roll: 0 }],
      [1.4, { su: 1, yaw: -0.05, pitch: -0.08, roll: 0.06 }],
      [4.7, { su: 0.15, yaw: 0.4, pitch: 0, roll: 0 }],
      [7.4, { su: 0.15, yaw: 0, pitch: 0.06, roll: -0.05 }],
      [11.8, { su: 0.1, yaw: 0.42, pitch: 0, roll: 0.05 }],
      [14.2, { su: 0.75, yaw: 0, pitch: -0.04, roll: -0.04 }],
    ], t, ["su"]);
    const braccio = (k: number) => ({ mano: [k * 0.125 * H, (0.47 + 0.23 * p.su) * H, (0.06 + 0.12 * p.su) * H], verso: [0.7 * k, -0.6, -0.3], dita: { dita: TRE.dita.map((d, i) => MANO.morbida.dita[i] + (d - MANO.morbida.dita[i]) * p.su), pollice: 0.15 + (TRE.pollice - 0.15) * p.su, apre: 0.45 + (TRE.apre - 0.45) * p.su } });
    return { ...base, testaYaw: p.yaw, testaPitch: -0.08 + p.pitch, testaRoll: p.roll, braccia: [braccio(1), braccio(-1)] as unknown as Bracci };
  };
  const lei = (t: number): Partial<PosaPersona> => {
    const p = pose([[0, { yaw: 0.05, pitch: 0.05, roll: 0.05 }], [4.4, { yaw: -0.45, pitch: 0.02, roll: 0.07 }], [8.6, { yaw: 0.1, pitch: 0.12, roll: 0.02 }], [11.4, { yaw: -0.45, pitch: 0, roll: 0.08 }]], t);
    return { ...(STA[RAGAZZA.id]!(t, 0 as never) as Partial<PosaPersona>), testaYaw: p.yaw, testaPitch: p.pitch, testaRoll: p.roll };
  };
  const { mezzo, palo } = PUNTI.porta.posti;
  const attori: Attore[] = [
    { P: ILLPOLLI, ...mezzo, z: 0.25, seme: 14, posa: lui, viso: (t) => ({ sorriso: t < 4.6 ? 0.3 : 0.05, ciglio: t > 1.4 && t < 4.4 ? [0.4, 0.1] : [0, 0], gx: (t > 4.8 && t < 7.3) || (t > 11.9 && t < 14.1) ? 0.5 : 0, gy: 0 }) },
    { P: RAGAZZA, ...palo, x: palo.x, z: -0.95, yaw: palo.yaw + 0.1, seme: 22, posa: lei, viso: (t) => ({ sorriso: t > 15 ? 0.35 : 0, gx: (t > 4.5 && t < 8.5) || t > 11.5 ? -0.6 : 0, gy: 0.05 }) },
  ];
  monta({ luogo, attori, battute: variante === "porta" ? BATTUTE : [], mosse: [1.4, 4.4, 4.7, 7.4, 8.6, 11.4, 11.8, 14.2], inquadra: [[0, riprese.largo], [7.0, riprese.due], [9.6, riprese.largo]] });
} else {
  const posti = Object.values(punto.posti) as { x: number; z: number; yaw: number; seduta?: number }[];
  const chi = [SIGNORE, RAGAZZA, ILLPOLLI];
  // sulle panchine: due da una parte e uno dall'altra
  const scelti = nome === "panchine" ? [posti[0], posti[1], posti[3]] : posti;
  const attori: Attore[] = scelti.slice(0, 3).map((q, i) => ({ P: chi[nome === "scivolo" ? 2 - i : i], x: q.x, z: q.z, yaw: q.yaw, seme: 5 + i * 9, posa: siede(chi[nome === "scivolo" ? 2 - i : i], q.seduta ?? 0.45, [0.05, 0.12, 0.45][nome === "scivolo" ? 2 - i : i], i ? -0.2 : 0.15), viso: () => ({ sorriso: 0.1 }) }));
  const largo = Object.values(riprese);
  monta({ luogo, attori, battute: [], mosse: [], inquadra: largo.map((r, i) => [i * 2, r] as const) });
}
