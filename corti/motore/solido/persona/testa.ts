// motore/solido/persona/testa.ts — la testa: cranio, orecchie, capelli. Puro.
//
// Si misura in mezze larghezze del viso (`U`), con lo zero in mezzo agli occhi: y in su, z in avanti, x verso la sua sinistra.

import { clamp, dado, lerp, TAU } from "../../numeri";
import { type Colore, type Maglia, colore, mescola } from "../maglia";
import { type V3, dopo, giroY, giroZ, lungoLinea, per, piu, unita } from "../vet";
import type { Persona, Tratti } from "./posa";

type T = readonly (readonly [number, number])[];
const MEZZO: T = [[-1.2, 0], [-1.185, 0.13], [-1.14, 0.27], [-1.05, 0.43], [-0.9, 0.61], [-0.7, 0.78], [-0.4, 0.93], [0, 1], [0.4, 1.02], [0.9, 0.93], [1.3, 0.62], [1.55, 0]];
const DAVANTI: T = [[-1.2, 0.4], [-1.185, 0.52], [-1.14, 0.63], [-1.05, 0.75], [-0.75, 0.9], [-0.4, 0.95], [0, 0.93], [0.4, 1], [0.9, 0.9], [1.3, 0.58], [1.55, 0]];
const DIETRO: T = [[-1.2, 0], [-1, 0.12], [-0.75, 0.45], [-0.4, 0.9], [0, 1.1], [0.4, 1.15], [0.9, 1], [1.3, 0.62], [1.55, 0]];

/** Un viso di mezzo: chi non dice i suoi tratti ha questi. */
export const TRATTI: Tratti = {
  largo: 1, lungo: 0.97, zigomi: 0, mascella: 0.03, mento: 0,
  naso: { y: -0.35, punta: 0.17, ponte: 0.045, largo: 0.15 },
  occhi: { w: 0.222, h: 0.222, su: 0.035, y: 0, iride: 0.172 },
  ciglia: { y: 0.43, arco: 0.07, grosso: 0.075, lungo: 1, pende: 0.055, mosse: 1 },
  bocca: { y: -0.75, largo: 0.25, storto: 0, socchiusa: 0 },
  orecchie: { grandi: 1, fuori: 0.62, y: -0.08 },
  chioma: { gonfia: 1, alta: 1, riga: -0.12, forza: 0.16, vicino: 0.2, lontano: 0.26, vario: 0.3, scappa: 1, punte: 11, alte: 1 },
};
const colle = (y: number, c: number, l: number) => Math.exp(-(((y - c) / l) ** 2));

/** Il punto del viso a un certo giro `a` (0 davanti) e altezza `y`. */
function cranio(a: number, y: number, { lungo, zigomi, mascella, mento, naso }: Tratti): V3 {
  const yy = y < 0 ? y * lungo : y;
  const w = lungoLinea(MEZZO, y) * (1 + zigomi * colle(y, -0.35, 0.3) + mascella * colle(y, -0.8, 0.24) + mento * colle(y, -1.12, 0.17));
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const e = 0.87;
  const x = Math.sign(s) * Math.abs(s) ** e * w;
  let z = Math.sign(c) * Math.abs(c) ** e * lungoLinea(c > 0 ? DAVANTI : DIETRO, y);
  if (c > 0) {
    const n = Math.exp(-((x / naso.largo) ** 2));
    // il naso: un ponte leggero che finisce in una punta piccola e all'insù; l'orbita rientra appena; le labbra sporgono un filo
    z += n * (naso.punta * colle(yy, naso.y, 0.125) + naso.ponte * colle(yy, naso.y * 0.45, -naso.y * 0.6));
    z -= 0.05 * Math.exp(-(((Math.abs(x) - 0.5) / 0.26) ** 2)) * colle(yy, 0.02, 0.22);
    z += 0.035 * Math.exp(-((x / 0.3) ** 2)) * colle(y, -0.78, 0.12);
    z += (0.05 + 0.5 * Math.max(0, zigomi + mascella)) * Math.exp(-(((Math.abs(x) - 0.6) / 0.25) ** 2)) * colle(y, -0.45, 0.25);
    // il mento: una pallina appena accennata, sennò di profilo il viso finisce piatto
    z += 0.07 * Math.exp(-((x / 0.24) ** 2)) * colle(y, -1.02, 0.11);
  }
  return [x, yy, z];
}

/** Fin dove scendono i capelli, girando attorno alla testa: `a` 0 davanti, π dietro. */
function orlo(a: number): number {
  const b = Math.abs(((a + Math.PI) % TAU) - Math.PI);
  return lungoLinea([[0, 0.8], [0.5, 0.77], [0.85, 0.54], [1.08, 0.2], [1.26, 0.1], [1.42, 0.42], [1.74, 0.42], [1.98, -0.02], [2.3, -0.62], [Math.PI, -0.92]], b);
}
const CENTRO: V3 = [0, 0.42, -0.14];
/** Il guscio dei capelli: il punto al giro `a`, a `f` gradi (radianti) sopra l'equatore, `fuori` dalla superficie. */
function guscio(a: number, f: number, fuori: number, gonfia = 1, alta = 1): V3 {
  const giu = Math.min(0, Math.sin(f));
  const r = 1 + fuori + 0.1 * giu;
  return [CENTRO[0] + Math.sin(a) * Math.cos(f) * 1.33 * gonfia * r, CENTRO[1] + Math.sin(f) * 1.5 * (f > 0 ? alta : 1) * (1 + fuori), CENTRO[2] + Math.cos(a) * Math.cos(f) * 1.33 * gonfia * r];
}
const alza = (y: number) => Math.asin(clamp((y - CENTRO[1]) / 1.5, -0.98, 1));
/** Il vortice, un po' indietro sulla cima. */
const VORTICE = 0.34;
/** Porta il polo del guscio sul vortice. */
function dalVortice0(a: number, f: number, fuori: number, gonfia: number, alta: number): V3 {
  const p = guscio(a, f, fuori, gonfia, alta);
  const k = clamp((Math.sin(f) - 0.2) / 0.8) ** 1.5;
  return [p[0], p[1] - 0.05 * k, p[2] - VORTICE * k];
}

export interface VentoTesta {
  /** dove tira, nello spazio della testa, e quanto */
  spinta: readonly [number, number];
  /** il tempo della stoffa: ogni ciocca ci trema a modo suo */
  onda: number;
}

/** Aggiunge la testa. `slot`: in quale quarto della tela dei visi sta la faccia (0…3). `da`: il primo numero di pezzo libero. */
export function testa(m: Maglia, P: Persona, U: number, slot: number, da: number, vento: VentoTesta = { spinta: [0, 0], onda: 0 }): void {
  m.segna(`viso${slot}`);
  // la testa intera è più stretta o più larga: orecchie e capelli la seguono
  m.dove([0, 0, 0], [[(P.tratti ?? TRATTI).largo, 0, 0], [0, 1, 0], [0, 0, 1]], () => pezzi(m, P, U, slot, da, vento));
}
function pezzi(m: Maglia, P: Persona, U: number, slot: number, da: number, vento: VentoTesta): void {
  const pelle = colore(P.tinte.pelle);
  const capelli = colore(P.tinte.capelli);
  const T = P.tratti ?? TRATTI;
  const { chioma: K, orecchie: O } = T;
  const U1 = U;
  const dalVortice = (a: number, f: number, fuori: number): V3 => dalVortice0(a, f, fuori, K.gonfia, K.alta);
  // il viso: i punti si infittiscono davanti, dove c'è il naso
  const giro = (u: number) => u * TAU - 0.62 * Math.sin(u * TAU);
  const alto = (v: number) => 0.175 - 1.375 * Math.cos(Math.PI * v) * (1 - 0.18 * Math.sin(Math.PI * v) ** 2);
  const gote = colore(P.tinte.gote);
  m.foglio(56, 44, (u, v) => per(cranio(giro(u), alto(v), T), U), {
    con: "viso",
    id: 240 + slot,
    col: (u, v) => {
      const y = alto(v);
      const a = giro(u);
      return mescola(pelle, gote, 0.2 * clamp(-Math.cos(a)) + 0.1 * clamp(-y - 0.8));
    },
  }, { tondo: true, riposo: (u, v) => cranio(giro(u), alto(v), T) });

  // le orecchie, a sventola
  for (const s of [1, -1]) {
    const profilo: readonly (readonly [number, number])[] = [[0, -0.1], [0.55, -0.13], [0.9, -0.08], [1, 0.02], [0.93, 0.085], [0.8, 0.08], [0.62, 0], [0.35, -0.045], [0, -0.05]];
    m.dove([s * 1.17 * U, O.y * U, -0.28 * U], dopo(giroY(s * O.fuori), giroZ(-s * 0.16)), () => {
      const U = U1 * O.grandi;
      // la piega dentro: un gancio che scende dall'alto e si chiude sopra il lobo
      m.tubo([[0.06, 0.29, 0.035, 0.004], [0.2, 0.2, 0.05, 0.022], [0.21, 0.02, 0.04, 0.026], [0.12, -0.13, 0.005, 0.024], [0.0, -0.16, -0.02, 0.02], [-0.07, -0.08, -0.03, 0.006]].map(([x, y, z, g]) => [-s * x * U, y * U, z * U, g * U]), { con: "liscio", id: da, col: mescola(pelle, mescola(gote, [0.42, 0.18, 0.1], 0.35), 0.1) }, { giro: 7, fitto: 4 });
      m.foglio(20, 8, (u, v) => {
        const [r, z] = profilo[Math.round(v * 8)];
        const a = u * TAU;
        const x = Math.cos(a) * r * 0.35;
        const y = Math.sin(a) * r * (Math.sin(a) > 0 ? 0.44 : 0.45);
        // il lobo è più stretto
        return [(x * (y < 0 ? 1 + 0.42 * y : 1)) * U, y * U, z * U];
      }, { con: "liscio", id: da, col: (_u, v) => mescola(pelle, mescola(gote, [0.42, 0.18, 0.1], 0.35), v > 0.7 ? 0.27 : v < 0.45 ? 0.16 : 0.05) }, { tondo: true });
    });
  }

  // i capelli: un guscio con l'orlo a punte, e sopra le ciocche
  const r = dado(P.ciuffi);
  const N = 26;
  const punte = Array.from({ length: N }, () => 0.7 + 0.6 * r());
  const dente = (a: number): number => {
    const q = ((a / TAU) * N + N) % N;
    const i = Math.floor(q);
    return punte[i] * (1 - Math.abs(2 * (q - i) - 1) ** 0.8);
  };
  const scuri = mescola(capelli, [0.05, 0.03, 0.02], 0.35);
  const col = (u: number, k: number): Colore => mescola(scuri, capelli, clamp(0.35 + 0.9 * k + 0.1 * Math.sin(u * 90)));
  m.foglio(N * 6, 16, (u, v) => {
    const a = u * TAU;
    const f1 = alza(orlo(a) - 0.2 * dente(a) + 0.08);
    const f = lerp(Math.PI / 2, f1, v ** 0.85);
    return per(dalVortice(a, f, 0.012 * Math.sin(a * N) * v - 0.07 * v ** 6), U);
  }, { con: "capelli", id: da + 1, col: (u, v) => col(u, 1 - v * 0.5) }, { tondo: true, riposo: (u, v) => [u * 7.5 * U, v * 2.6 * U, 0] });

  const ciocca = (a0: number, f0: number, a1: number, y1: number, largo: number, alza0: number, scappa: number, tinta: number): void => {
    const f1 = alza(y1);
    const n = 6;
    const s = 0.5 + 0.5 * Math.sin(a0 * 7);
    const P1 = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      const a = lerp(a0, a1, t * t * 0.6 + t * 0.4);
      const p = dalVortice(a, lerp(f0, f1, t), alza0 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08)) + (scappa > 0.05 ? scappa * K.scappa : scappa) * t ** 3);
      const w = 0.4 * t * t * (0.72 + 0.4 * s + 0.24 * Math.sin(vento.onda * (9 + 4 * s) + a0 * 11));
      return [(p[0] + vento.spinta[0] * w) * U, (p[1] - 0.12 * w * Math.hypot(...vento.spinta)) * U, (p[2] + vento.spinta[1] * w) * U, largo * U * Math.sin(Math.PI * (0.16 + 0.84 * t)) ** 0.8 * (t > 0.99 ? 0.02 : 1), 0.055 * U * (1 - t * 0.85)];
    });
    // la ciocca sta piatta sulla testa: il suo davanti è il fuori
    const meta = P1[3];
    const fuori = unita([meta[0] - CENTRO[0] * U, meta[1] - CENTRO[1] * U, meta[2] - CENTRO[2] * U]);
    const nuance: Colore = mescola(mescola(scuri, capelli, 0.55 + 0.45 * s), [0.75, 0.5, 0.28], 0.09 * tinta);
    m.tubo(P1, { con: "capelli", id: da + 1, col: nuance }, { giro: 8, fitto: 2, avanti: fuori, capi: false, riposo: [a0 * U * 3, a0, 0.4 * U] });
  };
  // l'ultimo giro, sull'orlo: la frangia davanti, le basette, la nuca
  for (let i = 0; i < 34; i++) {
    const a = ((i + 0.5 * r()) / 34) * TAU;
    const b = Math.abs(((a + Math.PI) % TAU) - Math.PI);
    const davanti = b < 0.9;
    // la frangia si apre dalla riga: più le ciocche ne sono lontane, più scendono
    const q = ((a - K.riga + Math.PI) % TAU) - Math.PI;
    const via = Math.min(1, Math.abs(q) / 1.1);
    const piega = davanti ? Math.sign(q) * K.forza * clamp(0.35 + via) + 0.25 * K.vario * (r() - 0.5) : 0.16 * (r() - 0.5);
    const y = orlo(a + piega) - (davanti ? Math.max(0, lerp(K.vicino, K.lontano, via) + K.vario * (r() - 0.5)) * clamp((1.35 - b) * 1.5) : b > 1.3 && b < 1.85 ? 0.07 * r() : 0.05 + 0.16 * r());
    ciocca(a, 0.95 - 0.35 * r(), a + piega, y, davanti ? 0.15 : 0.17, 0.05 + 0.03 * r(), davanti ? -0.03 : b < 2.2 ? 0.05 + 0.14 * r() : -0.04 + 0.08 * r(), r());
  }
  // il giro di mezzo: escono di lato e fanno la sagoma spettinata
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.6 * r()) / 24) * TAU;
    const b = Math.abs(((a + Math.PI) % TAU) - Math.PI);
    const y = lerp(orlo(a), 1.15, b < 0.8 ? 0.62 : 0.42 + 0.3 * r());
    ciocca(a, 1.25 - 0.2 * r(), a + 0.3 * (r() - 0.35), y, 0.17 + 0.06 * r(), 0.075 + 0.04 * r(), b < 0.8 ? 0.03 : 0.1 + 0.16 * r(), r());
  }
  // i ciuffi che scappano: rompono il profilo della testa da ogni lato
  for (let i = 0; i < 15; i++) {
    const a = ((i + 0.7 * r()) / 15) * TAU;
    const giu = i % 2 ? 1.28 + 0.2 * r() : 0.72 + 0.25 * r();
    const b = Math.abs(((a + Math.PI) % TAU) - Math.PI);
    ciocca(a - 0.12, 1.2, a + 0.22 * (r() - 0.3), b < 0.75 ? 1.42 : giu, 0.2 + 0.05 * r(), 0.08, 0.2 + 0.14 * r(), r());
  }
  // le punte del vortice: archetti che saltano su e ricadono
  for (let i = 0; i < K.punte; i++) {
    const a = ((i + 0.7 * r()) / K.punte) * TAU;
    const l = (0.55 + 0.3 * r()) * K.alte;
    const c = dalVortice(a, 1.42, 0.0);
    const fuori: V3 = [Math.sin(a), 0, Math.cos(a)];
    const w = 0.5 * (1 + 0.3 * Math.sin(vento.onda * 11 + a * 5));
    const Q = [0, 0.3, 0.65, 1].map((t) => {
      const p = piu(c, piu(per(fuori, 0.05 + l * (0.3 * t + 0.62 * t * t)), [vento.spinta[0] * w * t * 0.5, l * (0.78 * t - 0.62 * t * t) - 0.07, vento.spinta[1] * w * t * 0.5]));
      return [p[0] * U, p[1] * U, p[2] * U, U * [0.1, 0.125, 0.085, 0.004][Math.round(t * 3)], U * [0.05, 0.045, 0.03, 0.002][Math.round(t * 3)]];
    });
    m.tubo(Q, { con: "capelli", id: da + 1, col: mescola(scuri, capelli, 0.5 + 0.5 * r()) }, { giro: 8, fitto: 4, avanti: [0, 1, 0.01], capi: false, riposo: [a * U * 3, 0, 0] });
  }
}
