// motore/solido/persona/corpo.ts — una persona vestita, in volume: maglione, calzoni, scarponcini, fazzoletto, mantella. Puro.
//
// Non c'è pelle che si deforma: a ogni fotogramma le superfici si rifanno attorno ai giunti. Costa poco e non si rompe mai.

import { clamp, lerp, TAU } from "../../numeri";
import { type Colore, type Maglia, type Modo, colore, mescola } from "../maglia";
import { type M3, type V3, dopo, gira, giroX, giroY, giroZ, lungo, lungoLinea, lungoY, meno, per, piu, scalare, tra, trasposta, unita } from "../vet";
import { ditaDaPugno } from "./gesti";
import type { Dita, Persona, PosaPersona } from "./posa";
import { type Arto, type Scheletro, quote, scheletro } from "./scheletro";
import { testa } from "./testa";

/** Quanti numeri di pezzo prende una persona. */
export const PEZZI = 34;
export const [ORECCHIE, , COLLO, BUSTO, MANICA, , RISVOLTO, PELLE, CALZONI, CINTURA, TASCA, STINCO, SCARPA, , SUOLA, LACCI, FAZZOLETTO, CODE, NODO, MANTELLA, FODERA, CAPPUCCIO, SPILLA, LACCIO] = Array.from({ length: 24 }, (_, i) => i);

export const scuro = (c: Colore, u: number): Colore => mescola(c, [0.06, 0.035, 0.02], u);
export const ellisse = (a: number, x: number, z: number, e = 1): V3 => {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  return e === 1 ? [s * x, 0, c * z] : [Math.sign(s) * Math.abs(s) ** e * x, 0, Math.sign(c) * Math.abs(c) ** e * z];
};

/** La mano: palmo, quattro dita e il pollice. `s`: 1 la sinistra. Il palmo guarda x·s, il pollice z. */
function mano(m: Maglia, a: Arto, k: number, s: number, D: Dita, modo: Modo): void {
  const L = k * 0.078;
  m.dove(a.fine, a.R, () => {
    // il polso entra nel palmo senza gradino
    m.tubo([[0, -0.1 * L, 0, 0.17 * L, 0.2 * L], [0, 0.14 * L, 0, 0.16 * L, 0.24 * L], [0.01 * s * L, 0.36 * L, 0.0, 0.155 * L, 0.3 * L], [0.03 * s * L, 0.56 * L, -0.01 * L, 0.125 * L, 0.29 * L]], modo, { giro: 12, fitto: 3 });
    for (let i = 0; i < 4; i++) {
      const z = (0.2 - i * 0.135) * L;
      const l = [0.4, 0.45, 0.42, 0.33][i] * L;
      const P: number[][] = [[0.03 * s * L, 0.5 * L, z, 0.082 * L]];
      const piega = lerp(0.2, 1.45, D.dita[i]);
      // a ventaglio: ognuno va per la sua strada, e chiudendosi si riavvicinano
      const largo = -0.02 * i + D.apre * [0.16, 0.05, -0.05, -0.17][i] * Math.max(0, 1 - D.dita[i]);
      let g = piega * (0.45 + 0.08 * i);
      let p: V3 = [0.03 * s * L, 0.55 * L, z];
      for (let j = 0; j < 3; j++) {
        p = piu(p, [s * Math.sin(g) * l * [0.42, 0.32, 0.26][j], Math.cos(g) * l * [0.42, 0.32, 0.26][j], largo * l]);
        P.push([...p, [0.08, 0.074, 0.062][j] * L]);
        g += piega * 0.75;
      }
      m.tubo(P, modo, { giro: 8, fitto: 2 });
    }
    const g = lerp(0.25, 0.9, D.pollice);
    m.tubo([[0.02 * s * L, 0.1 * L, 0.14 * L, 0.1 * L], [0.07 * s * L, 0.26 * L, 0.3 * L, 0.1 * L], [(0.1 + 0.12 * g) * s * L, 0.42 * L, (0.38 - 0.1 * g) * L, 0.085 * L], [(0.12 + 0.25 * g) * s * L, 0.56 * L, (0.4 - 0.22 * g) * L, 0.062 * L]], modo, { giro: 8, fitto: 2 });
  });
}

/** Lo scarponcino, nel posto della caviglia: tomaia, suola, linguetta, lacci col fiocco. */
function scarpa(m: Maglia, a: Arto, k: number, P: Persona, da: number, i: number): void {
  const cuoio = colore(P.tinte.scarpe);
  const c = quote(P).caviglia;
  const y0 = -c;
  m.dove(a.fine, a.R, () => {
    const largo = (z: number) => lungoLinea([[-0.047, 0], [-0.042, 0.02], [-0.02, 0.031], [0.02, 0.033], [0.06, 0.041], [0.085, 0.039], [0.104, 0.025], [0.112, 0]], z);
    const alto = (z: number) => lungoLinea([[-0.047, 0.034], [-0.03, 0.06], [0, 0.072], [0.03, 0.062], [0.055, 0.046], [0.08, 0.041], [0.1, 0.028], [0.112, 0.012]], z);
    // la tomaia: archi da un lato all'altro, dal tallone alla punta
    m.foglio(18, 40, (u, v) => {
      const z = -0.047 + 0.159 * v;
      const f = (u - 0.5) * Math.PI;
      const w = largo(z);
      return [-Math.sign(Math.sin(f)) * Math.abs(Math.sin(f)) ** 0.8 * w * k * -1, (y0 + 0.009 + Math.max(0, Math.cos(f)) ** 0.62 * alto(z)) * k, z * k];
    }, { con: "liscio", id: da + SCARPA + i, col: (u, v) => { const w = Math.abs(u - 0.5) * 2; const cuciture = Math.exp(-(((v - 0.6 + 0.1 * w * w) / 0.02) ** 2)) + Math.exp(-(((v - 0.27) / 0.02) ** 2)); return scuro(cuoio, 0.1 * w + 0.4 * clamp(cuciture)); } });
    // il gambale, col bordo imbottito
    m.foglio(20, 8, (u, v) => {
      const an = u * TAU;
      const y = lerp(0.03, 0.106 + 0.004 * Math.cos(an), Math.min(1, v * 1.15));
      const w = lerp(0.029, 0.0345, v) + (v > 0.86 ? -0.004 * (v - 0.86) * 60 * (v - 0.86) : 0);
      const p = ellisse(an, w * (v > 0.99 ? 0.8 : 1), (w + 0.006) * (v > 0.99 ? 0.8 : 1));
      return [p[0] * k, (y0 + y) * k, (p[2] - 0.006) * k];
    }, { con: "liscio", id: da + SCARPA + i, col: (_u, v) => scuro(cuoio, v > 0.8 ? 0.28 : 0.03) }, { tondo: true });
    // dentro è buio
    m.foglio(16, 1, (u, v) => { const p = ellisse(u * TAU, 0.031 * (1 - v), 0.036 * (1 - v)); return [p[0] * k, (y0 + 0.1) * k, (p[2] - 0.006) * k]; }, { con: "liscio", id: da + SCARPA + i, col: scuro(cuoio, 0.7) }, { tondo: true });
    // la suola
    const suola = colore(P.tinte.suola);
    const contorno = (u: number, g: number): V3 => {
      const t = u * TAU;
      const z = 0.0325 - Math.cos(t) * 0.0835;
      return [Math.sin(t) >= 0 ? (largo(clamp(z, -0.0465, 0.1115)) + 0.005) * g : -(largo(clamp(z, -0.0465, 0.1115)) + 0.005) * g, 0, 0.0325 + (z - 0.0325) * g];
    };
    m.foglio(64, 5, (u, v) => {
      const j = Math.round(v * 5);
      const p = contorno(1 - u, [0.02, 1, 1.01, 1.01, 0.97, 0.7][j]);
      return [p[0] * k, (y0 + [0, 0, 0.004, 0.013, 0.0165, 0.0165][j]) * k, p[2] * k];
    }, { con: "liscio", id: da + SUOLA, col: suola }, { tondo: true });
    // la linguetta e i lacci
    const L = colore(P.tinte.lacci);
    m.tubo([[0, y0 + 0.066, 0.034, 0.013, 0.004], [0, y0 + 0.09, 0.0305, 0.015, 0.004], [0, y0 + 0.113, 0.034, 0.013, 0.003]].map((p) => p.map((x) => x * k)), { con: "liscio", id: da + LACCI, col: scuro(cuoio, 0.12) }, { giro: 8, fitto: 3 });
    const filo = (Q: number[][], g = 0.0022) => m.tubo(Q.map((p) => [p[0] * k, (y0 + p[1]) * k, p[2] * k, g * k]), { con: "liscio", id: da + LACCIO, col: L }, { giro: 5, fitto: 3 });
    for (const [y, z, w] of [[0.064, 0.044, 0.016], [0.075, 0.0375, 0.016], [0.087, 0.035, 0.0165]] as const) {
      filo([[-w, y - 0.003, z - 0.009], [0, y + 0.004, z + 0.003], [w, y + 0.004, z - 0.009]]);
      filo([[-w, y + 0.004, z - 0.009], [0, y + 0.003, z + 0.004], [w, y - 0.003, z - 0.009]]);
    }
    for (const s of [-1, 1]) {
      filo([[0, 0.093, 0.039], [s * 0.014, 0.1, 0.044], [s * 0.026, 0.094, 0.044], [s * 0.016, 0.088, 0.043], [0, 0.092, 0.04]]);
      filo([[0, 0.092, 0.04], [s * 0.01, 0.082, 0.047], [s * 0.017, 0.07, 0.047]]);
    }
  });
}

/** Le misure del busto, in frazioni dell'altezza: [quanto su lungo la schiena, mezza larghezza, mezza profondità]. */
const BUSTO_T: readonly (readonly [number, number, number])[] = [[-0.09, 0.088, 0.066], [-0.06, 0.099, 0.0765], [0.04, 0.0985, 0.0765], [0.25, 0.09, 0.068], [0.5, 0.091, 0.066], [0.72, 0.092, 0.065], [0.88, 0.085, 0.062], [0.98, 0.068, 0.056], [1.06, 0.045, 0.041], [1.12, 0.038, 0.037]];
export const fascia = (i: 1 | 2, t: number) => lungoLinea(BUSTO_T.map((r) => [r[0], r[i]] as const), t);

export function busto(m: Maglia, S: Scheletro, P: Persona, posa: PosaPersona, da: number): void {
  const { H } = S;
  const lana = colore(P.tinte.maglia);
  const g = P.misure.pieno;
  const resp = 1 + 0.018 * (posa.resp ?? 0);
  m.foglio(36, 30, (u, v) => {
    const t = lerp(-0.09, 1.12, v);
    const a = u * TAU;
    const q = S.schiena(t);
    // il maglione sbuffa sopra la vita, a pieghe larghe
    const pieghe = 0.0022 * Math.sin(a * 7 + 1.3) * Math.exp(-(((t - 0.02) / 0.09) ** 2)) + 0.0016 * Math.sin(a * 4 + t * 9) * Math.exp(-(((t - 0.3) / 0.3) ** 2));
    const petto = t > 0.3 && t < 1 ? resp : 1;
    const p = ellisse(a, (fascia(1, t) * g + pieghe) * H, (fascia(2, t) * g * petto + pieghe) * H, 0.86);
    // lo scollo: davanti scende
    const scollo = -0.034 * H * clamp((t - 0.9) / 0.22) * clamp(0.35 + 0.65 * Math.cos(a));
    return piu(q.o, gira(q.R, [p[0], scollo, p[2]]));
  }, { con: P.panno ?? "stoffa", id: da + BUSTO, col: (u, v) => scuro(lana, 0.13 * clamp(1 - v * 9) + 0.05 * (0.5 + 0.5 * Math.sin(u * TAU * 7 + 1.3)) * clamp(1 - v * 4)) }, { tondo: true, riposo: (u, v) => { const p = ellisse(u * TAU, 0.09 * H, 0.066 * H); return [p[0], v * 0.25 * H, p[2]]; } });
  // il collo
  const pelle = colore(P.tinte.pelle);
  const alto = S.schiena(1);
  const su = piu(S.testa.o, gira(S.testa.R, [0, -0.62 * S.U, -0.32 * S.U]));
  const giu = piu(alto.o, gira(alto.R, [0, 0.0, -0.006 * H]));
  const r = 0.031 * H * lerp(1, 1.1, P.misure.tondo);
  m.tubo([[...giu, r * 1.25], [...tra(giu, su, 0.5), r], [...su, r]], { con: "liscio", id: da + COLLO, col: mescola(pelle, colore(P.tinte.gote), 0.22) }, { giro: 14, capi: false });
}

export function maniche(m: Maglia, S: Scheletro, P: Persona, posa: PosaPersona, da: number): void {
  const { H } = S;
  const lana = colore(P.tinte.maglia);
  const pelle = colore(P.tinte.pelle);
  const g = P.misure.pieno;
  const alto = S.schiena(1);
  S.braccia.forEach((b, i) => {
    const s = i ? -1 : 1;
    const su = unita(meno(b.mezzo, b.da));
    const giu = unita(meno(b.fine, b.mezzo));
    const c = piu(b.mezzo, per(giu, 0.026 * H));
    const avanti = gira(alto.R, [0, 0, 1]);
    const dentro = piu(b.da, gira(alto.R, [-s * 0.03 * H, 0.004 * H, 0]));
    const p = (q: V3, r: number, z = r) => [...q, r * H * g, z * H * g];
    // la manica: parte dentro la spalla, si gonfia sopra il risvolto
    m.tubo([p(dentro, 0.034, 0.042), p(piu(b.da, per(su, 0.012 * H)), 0.0365, 0.042), p(tra(b.da, b.mezzo, 0.45), 0.034, 0.036), p(tra(b.da, b.mezzo, 0.85), 0.035, 0.036), p(c, 0.036, 0.037)], { con: P.panno ?? "stoffa", id: da + MANICA + i, col: (_u, v) => scuro(lana, 0.12 * clamp((v - 0.7) * 3)) }, { giro: 22, fitto: 7, avanti, riposo: [0.3 * s, 0, 0], rilievo: (u, v) => 1 + 0.03 * Math.sin(v * 58 + 2.4 * Math.sin(u * TAU + i * 2)) * Math.exp(-(((v - 0.8) / 0.12) ** 2)) + 0.012 * Math.sin(u * TAU * 3 + v * 9) * v });
    m.tubo([p(piu(b.mezzo, per(giu, 0.012 * H)), 0.0375), p(piu(b.mezzo, per(giu, 0.02 * H)), 0.0425), p(piu(b.mezzo, per(giu, 0.032 * H)), 0.043), p(piu(b.mezzo, per(giu, 0.044 * H)), 0.0415), p(piu(b.mezzo, per(giu, 0.05 * H)), 0.034)], { con: P.panno ?? "stoffa", id: da + RISVOLTO, col: (_u, v) => scuro(lana, 0.04 + 0.3 * Math.exp(-(((v - 0.52) / 0.05) ** 2))) }, { giro: 18, fitto: 3, avanti, capi: false, riposo: [0.7 * s, 0, 0] });
    // chi ha il pelo ha le mani di un altro colore, e il pelo si scurisce piano verso il polso
    const guanti = P.tinte.mani ? colore(P.tinte.mani) : null;
    const m1: Modo = guanti ? { con: "pelo", id: da + PELLE, col: (_u, v) => mescola(pelle, guanti, clamp((v - 0.3) / 0.42)) } : { con: "liscio", id: da + PELLE, col: pelle };
    const polvere = P.tinte.polvere ? colore(P.tinte.polvere) : null;
    const m2: Modo = guanti ? { con: "liscio", id: da + PELLE, col: polvere ? (u, v) => mescola(guanti, polvere, 0.72 * clamp(1.6 * Math.sin(u * 9 + v * 5 + s) * Math.sin(v * 13 + u * 4) - 0.25)) : guanti } : m1;
    m.tubo([p(piu(b.mezzo, per(giu, 0.02 * H)), 0.0235), p(tra(b.mezzo, b.fine, 0.55), 0.021), p(tra(b.mezzo, b.fine, 0.92), 0.0155, 0.0175), p(piu(b.fine, per(giu, 0.004 * H)), 0.0145, 0.0175)], m1, { giro: 14, fitto: 3, avanti: b.R[2], capi: true });
    mano(m, b, H * lerp(1, 1.08, P.misure.tondo), s, posa.braccia?.[i]?.dita ?? ditaDaPugno(posa.braccia?.[i]?.pugno ?? 0.25), m2);
    m.dove(b.fine, b.R, () => m.segna(`mano${(da - 1) / PEZZI}.${i}`));
  });
}

function calzoni(m: Maglia, S: Scheletro, P: Persona, da: number): void {
  const { H } = S;
  const tela = colore(P.tinte.calzoni);
  const g = P.misure.pieno;
  const { o, R } = S.bacino;
  const q = quote(P);
  const cav = (q.anca - P.misure.vita) * H;
  // il bacino: dalla vita al cavallo
  const forma = (a: number, v: number): V3 => {
    const y = lerp(cav - 0.03 * H, 0.012 * H, v);
    const x = lungoLinea([[0, 0.06], [0.25, 0.098], [0.55, 0.101], [0.8, 0.092], [1, 0.086]], v) * g * H;
    const z = lungoLinea([[0, 0.058], [0.25, 0.0665], [0.55, 0.071], [0.8, 0.068], [1, 0.0635]], v) * g * H;
    const pieghe = 0.0016 * H * Math.sin(a * 16) * clamp((v - 0.6) * 3);
    const p = ellisse(a, x + pieghe, z + pieghe, 0.88);
    return piu(o, gira(R, [p[0], y, p[2]]));
  };
  m.foglio(40, 12, (u, v) => forma(u * TAU, v), { con: "stoffa", id: da + CALZONI, col: (u, v) => scuro(tela, 0.09 * clamp((v - 0.6) * 3) * (0.5 + 0.5 * Math.sin(u * TAU * 16))) }, { tondo: true, riposo: (u, v) => [Math.sin(u * TAU) * 0.1 * H, v * 0.12 * H, Math.cos(u * TAU) * 0.07 * H] });
  // la cintura di stoffa, e il cordino col fiocco
  m.foglio(40, 5, (u, v) => {
    const p = ellisse(u * TAU, (0.0895 + 0.0035 * Math.sin(v * Math.PI)) * g * H, (0.0655 + 0.0035 * Math.sin(v * Math.PI)) * g * H, 0.88);
    return piu(o, gira(R, [p[0], lerp(-0.012, 0.016, v) * H, p[2]]));
  }, { con: "stoffa", id: da + CINTURA, col: scuro(tela, 0.1) }, { tondo: true });
  const corda = mescola(tela, [0.72, 0.56, 0.32], 0.55);
  const filo = (Q: V3[], r = 0.0026) => m.tubo(Q.map((p) => [...piu(o, gira(R, [p[0] * H, p[1] * H, p[2] * H * g])), r * H]), { con: "liscio", id: da + LACCIO, col: corda }, { giro: 6, fitto: 4 });
  for (const s of [-1, 1]) {
    filo([[0, 0, 0.073], [s * 0.01, -0.006, 0.077], [s * 0.021, -0.028, 0.079], [s * 0.012, -0.036, 0.079], [s * 0.004, -0.018, 0.077], [0, -0.001, 0.074]]);
    filo([[0, 0, 0.074], [s * 0.005, -0.02, 0.079], [s * 0.008, -0.045, 0.08], [s * 0.009, -0.064, 0.08]]);
  }
  m.palla(piu(o, gira(R, [0, 0, 0.0745 * H * g])), [0.0055 * H, 0.005 * H, 0.0045 * H], { con: "liscio", id: da + LACCIO, col: corda }, 8, 6);
  // la tasca dietro, a destra
  m.foglio(8, 8, (u, v) => {
    const p = forma(Math.PI + lerp(0.2, 0.78, u), lerp(0.08, 0.56, v));
    return piu(p, gira(R, [-0.0012 * H, 0, -0.0035 * H]));
  }, { con: "stoffa", id: da + TASCA, col: (_u, v) => scuro(tela, 0.03 + 0.2 * Math.exp(-(((v - 0.86) / 0.03) ** 2))) });

  S.gambe.forEach((c, i) => {
    const s = i ? -1 : 1;
    const giu = unita(meno(c.fine, c.mezzo));
    // l'orlo sta a metà stinco: la stoffa è larga e cade dritta
    // le pieghe della stoffa: dietro il ginocchio se la gamba si piega, e sopra l'orlo
    const piegata = 0.5 + 2.2 * (1 - Math.max(0, scalare(unita(meno(c.mezzo, c.da)), giu)));
    const quanto = clamp((q.ginocchio - P.misure.orlo) / (q.ginocchio - q.caviglia), 0.1, 0.97);
    const orlo = tra(c.mezzo, c.fine, quanto);
    const avanti = gira(R, [0, 0, 1]);
    const p = (w: V3, r: number, z = r) => [...w, r * H * g, z * H * g];
    const dentro = piu(c.da, gira(R, [-s * 0.004 * H, 0.04 * H, 0]));
    m.tubo([p(dentro, 0.046, 0.06), p(c.da, 0.054, 0.068), p(tra(c.da, c.mezzo, 0.4), 0.0535, 0.06), p(c.mezzo, 0.047, 0.05), p(tra(c.mezzo, orlo, 0.55), 0.0475, 0.05), p(orlo, 0.049, 0.052)], { con: "stoffa", id: da + CALZONI, col: (u, v) => scuro(tela, 0.34 * Math.exp(-(((v - 0.955) / 0.007) ** 2)) + 0.07 * (0.5 + 0.5 * Math.sin(u * 19 + v * 23)) * v) }, { giro: 28, fitto: 7, avanti, capi: false, riposo: [0.4 * s, 0, 0], rilievo: (u, v) => 1 + piegata * (0.022 * Math.sin(v * 62 + 2.2 * Math.sin(u * TAU + i)) * Math.exp(-(((v - 0.6) / 0.13) ** 2)) * (0.4 + 0.6 * Math.cos(u * TAU + 3.14))) + 0.016 * Math.sin(v * 48 + 2.6 * Math.sin(u * TAU * 2 + i * 2)) * Math.exp(-(((v - 0.86) / 0.1) ** 2)) + 0.012 * Math.sin(u * TAU * 5 + v * 6 + i) * v });
    // dentro la gamba dei calzoni è buio
    m.tubo([p(tra(c.mezzo, orlo, 0.8), 0.02), p(piu(orlo, per(giu, -0.0015 * H)), 0.0485, 0.0515)], { con: "stoffa", id: da + CALZONI, col: scuro(tela, 0.55) }, { giro: 22, avanti, capi: false });
    const pelle = colore(P.tinte.pelle);
    m.tubo([p(tra(c.mezzo, c.fine, 0.45), 0.029), p(tra(c.mezzo, c.fine, 0.8), 0.0235), p(tra(c.mezzo, c.fine, 1.0), 0.0225)], { con: "liscio", id: da + STINCO, col: mescola(pelle, colore(P.tinte.gote), 0.12) }, { giro: 14, avanti, capi: false });
    scarpa(m, c, H * lerp(1, 1.06, P.misure.tondo), P, da, i);
  });
}

/** Il punto di una stoffa che gira attorno al collo: `a` 0 davanti, π dietro. */
function giroCollo(H: number, a: number, largo: number, fondo: number, dietro: number, davanti: number): V3 {
  const c = Math.cos(a);
  return [Math.sin(a) * largo * H, lerp(dietro, davanti, ((1 + c) / 2) ** 1.6) * H, (c > 0 ? c * fondo : c * fondo * 0.82) * H];
}
function fazzoletto(m: Maglia, S: Scheletro, P: Persona, da: number, sotto: boolean, onda: number, sopra: boolean): void {
  const { H } = S;
  // annodato sopra la mantella gira più largo
  const k = H * P.misure.pieno * (sopra ? 1.24 : 1);
  const alto = S.schiena(1);
  const stoffa = colore(P.tinte.fazzoletto);
  m.dove(alto.o, alto.R, () => {
    const rotolo = (largo: number, fondo: number, dietro: number, davanti: number, r: number, id: number, fase: number) => {
      const n = 40;
      m.foglio(12, n, (u, v) => {
        const a = lerp(0.1, TAU - 0.1, 1 - v);
        const c = giroCollo(k, a, largo, fondo, dietro, davanti);
        const d = unita(meno(giroCollo(k, a - 0.05, largo, fondo, dietro, davanti), giroCollo(k, a + 0.05, largo, fondo, dietro, davanti)));
        const B = lungoY(d, [0, 1, 0]);
        const w = u * TAU;
        const stretto = lerp(0.42, 1, clamp(Math.min(v, 1 - v) * 6) ** 0.7);
        const ri = r * k * stretto * (1 + 0.1 * Math.sin(w * 3 + fase + a * 1.5));
        return piu(c, piu(per(B[0], Math.sin(w) * ri), per(B[2], Math.cos(w) * ri * 0.8)));
      }, { con: "stoffa", id: da + id, col: (u) => scuro(stoffa, 0.1 + 0.16 * Math.sin(u * TAU * 3 + fase)) }, { tondo: true, riposo: (u, v) => [v * 0.4 * H, u * 0.06 * H, 0] });
    };
    rotolo(0.066, 0.064, 0.034, -0.03, 0.0195, FAZZOLETTO, 0);
    rotolo(0.055, 0.056, 0.055, -0.02, 0.0175, FAZZOLETTO, 2);
    if (sotto) return;
    // la punta dietro, stesa sulla schiena
    m.foglio(16, 10, (u, v) => {
      const x = lerp(-1, 1, u) * (1 - v) ** 0.9 * 0.07;
      const y = lerp(0.036, -0.062, v) - 0.03 * Math.abs(x / 0.07) ** 1.6 * (1 - v);
      const z = -(0.0555 + 0.011 * v) * Math.sqrt(Math.max(0.1, 1 - (x / 0.105) ** 2)) - 0.0035 - 0.006 * Math.sin(v * Math.PI) - 0.002 * Math.sin(u * 14) * (1 - v);
      return [-x * k, y * k, z * k];
    }, { con: "stoffa", id: da + FAZZOLETTO, col: (u, v) => scuro(stoffa, 0.08 + 0.1 * (0.5 + 0.5 * Math.sin(u * 14 + v * 4))) });
  });
  m.dove(alto.o, alto.R, () => {
    const nodo: V3 = [0, -0.03 * k, 0.07 * k];
    m.palla(nodo, [0.0125 * k, 0.0165 * k, 0.0115 * k], { con: "stoffa", id: da + NODO, col: scuro(stoffa, 0.06) }, 14, 10);
    for (const s of [-1, 1]) {
      const o = onda * s;
      m.tubo([[s * 0.004, -0.036, 0.071, 0.006, 0.004], [s * 0.014, -0.062, 0.076, 0.0165, 0.0055], [s * (0.022 + 0.01 * o), -0.095, 0.077 + 0.006 * Math.abs(onda), 0.0205, 0.0055], [s * (0.027 + 0.022 * o), -0.128, 0.074 + 0.014 * Math.abs(onda), 0.0135, 0.004], [s * (0.03 + 0.034 * o), -0.156, 0.071 + 0.022 * Math.abs(onda), 0.0008, 0.0008]].map((p) => p.map((x) => x * k)), { con: "stoffa", id: da + CODE, col: (u, v) => scuro(stoffa, 0.05 + 0.2 * Math.exp(-(((u - 0.0) / 0.06) ** 2)) * (1 - v)) }, { giro: 12, fitto: 5, avanti: [0.12 * s, 0, 1], capi: false, riposo: [s * 0.2, 0, 0] });
    }
  });
}

/** Spinge `p` fuori da una capsula, lungo `fuori`; se il pezzo va proprio di là si uscirebbe tardi, e allora va verso `appoggio`. */
export function scansa(p: V3, a: V3, b: V3, r: number, fuori: V3, appoggio?: V3): V3 {
  // si chiama centinaia di migliaia di volte per fotogramma e quasi sempre il punto è già fuori: fin qui niente vettori nuovi
  const [bx, by, bz, px, py, pz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1));
  const d: V3 = [px - bx * t, py - by * t, pz - bz * t];
  const D = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
  if (D >= r) return p;
  const ab: V3 = [bx, by, bz];
  // quanto manca per uscire andando verso `fuori`
  const e = scalare(d, fuori);
  const w2 = Math.max(0, D * D - e * e);
  const serve = Math.sqrt(Math.max(0, r * r - w2)) - e;
  if (appoggio) {
    const asse = unita(ab);
    const tanto = clamp((Math.abs(scalare(asse, fuori)) - 0.45) / 0.25);
    if (tanto > 0) {
      const v = unita(meno(appoggio, per(asse, scalare(appoggio, asse))));
      const h = scalare(d, v);
      const q = piu(p, per(v, Math.sqrt(Math.max(0, r * r - Math.max(0, D * D - h * h))) - h));
      return tanto < 1 && serve > 0 && serve < 2.6 * r ? tra(piu(p, per(fuori, serve)), q, tanto) : q;
    }
  }
  return serve > 0 && serve < 2.6 * r ? piu(p, per(fuori, serve)) : p;
}

function mantella(m: Maglia, S: Scheletro, P: Persona, vento: { spinta: readonly [number, number]; onda: number }, da: number): void {
  const { H } = S;
  const g = P.misure.pieno;
  const k = H * g;
  const panno = colore(P.tinte.mantella);
  const fodera = colore(P.tinte.fodera);
  const orlo = P.tinte.orlo ? colore(P.tinte.orlo) : scuro(panno, 0.25);
  const alto = S.schiena(1);
  const lunga = P.misure.spalle - P.cade;
  const [nu, nv] = [80, 40];
  // in basso la stoffa segue il bacino, in alto le spalle
  const giuR = lungoY([0, 1, 0], gira(S.bacino.R, [0, 0, 1]));
  const larghe = (v: number) => lungoLinea([[0, 0.06], [0.05, 0.085], [0.12, 0.118], [0.2, 0.134], [0.45, 0.152], [1, 0.186]], v);
  const fonde = (v: number) => lungoLinea([[0, 0.056], [0.05, 0.066], [0.12, 0.074], [0.2, 0.08], [0.45, 0.095], [1, 0.13]], v);
  const scende = (v: number) => lungoLinea([[0, 0], [0.05, -0.006], [0.12, -0.02], [0.2, -0.055], [1, -lunga]], v);
  // il collo della mantella segue il rotolo del cappuccio: alto dietro, basso davanti
  const collo = (a: number, v: number) => (1 - clamp(v / 0.2)) * lerp(0.045, -0.036, ((1 + Math.cos(a)) / 2) ** 1.6) + 0.034 * Math.sin(a) ** 2 * Math.exp(-(((v - 0.09) / 0.075) ** 2));
  const apre = (v: number) => lungoLinea([[0, 0.12], [0.1, 0.16], [0.3, 0.55], [0.6, 0.86], [1, 1.02]], v);
  // la stoffa non attraversa chi la porta
  /** quanto il braccio sta in fuori: tesa sopra, la stoffa ha bisogno di più spazio */
  const steso = (b: Arto) => clamp((Math.abs(scalare(unita(meno(b.mezzo, b.da)), giuR[0])) - 0.35) / 0.3);
  /** quanto il braccio è sollevato, di lato o in avanti: solo allora la stoffa gli sta sopra; se pende, gli passa di fianco */
  const levato = (b: Arto) => Math.max(steso(b), clamp(1 + 1.25 * unita(meno(b.mezzo, b.da))[1]));
  // quasi tutta la stoffa è lontana da braccia e gambe: una sfera attorno a ognuna dice subito se vale la pena di guardare
  const sfera = (b: Arto, r: number) => ({ c: b.mezzo, r2: (Math.max(lungo(meno(b.da, b.mezzo)), lungo(meno(b.fine, b.mezzo))) + r * k) ** 2 });
  const tocca = ({ c, r2 }: { c: V3; r2: number }, p: V3) => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2 < r2;
  const braccia = S.braccia.map((b) => ({ b, qui: sfera(b, 0.15), disteso: steso(b), su: levato(b), /* sul gomito in fuori la stoffa si appoggia; se la mano è alzata scivola dietro il braccio */ alzato: clamp((unita(meno(b.fine, b.mezzo))[1] + 0.1) / 0.6) }));
  const gambe = S.gambe.map((c) => ({ c, qui: sfera(c, 0.1) }));
  // la schiena a fette, calcolata una volta sola
  const fondo = S.schiena(0).o[1];
  const busto = Array.from({ length: 210 }, (_, i) => { const q = S.schiena(i / 200 - 0.09); return { q, T: trasposta(q.R) }; });
  const schiena = lungo(meno(alto.o, S.schiena(0).o)) + 0.05 * H;
  /** quanto il busto è piegato in avanti */
  const chino = clamp((scalare(unita(meno(S.schiena(1).o, S.schiena(0).o)), giuR[2]) - 0.13) / 0.17);
  const spingi = (p0: V3, a: number, v: number, dentro: number): V3 => {
    let p = p0;
    if (v <= 0.07) return p;
    const fuori = unita(gira(giuR, [Math.sin(a) * 1.0, 0, Math.cos(a) < 0 ? Math.cos(a) * 1.3 : Math.cos(a) * 0.4]));
    for (const [i, { b, qui, disteso, su, alzato }] of braccia.entries()) if (((i ? -1 : 1) * Math.sin(a) > 0.05 || Math.cos(a) < -0.3) && tocca(qui, p)) {
      const sopra = v < 0.6 ? unita(tra(fuori, tra([0, 1, 0], per(giuR[2], -1), alzato), Math.max(alzato, su) * clamp((0.6 - v) / 0.12))) : undefined;
      p = scansa(p, b.da, b.mezzo, ((sopra ? 0.058 + 0.009 * disteso : 0.053) - dentro) * k, fuori, sopra);
      // davanti alla spalla la manica è più piena: col passo il braccio ci spinge contro
      if (v > 0.1) p = scansa(p, b.da, tra(b.da, b.mezzo, 0.35), (0.053 + 0.017 * clamp((v - 0.1) / 0.06) - dentro) * k, fuori, sopra);
      // il gomito e il risvolto della manica, che sono più grossi
      p = scansa(p, tra(b.da, b.mezzo, 0.6), b.mezzo, (0.068 - dentro) * k, fuori, sopra);
      p = scansa(p, b.mezzo, tra(b.mezzo, b.fine, 0.34), (0.062 - dentro) * k, fuori, sopra);
      p = scansa(p, b.mezzo, b.fine, (0.055 - dentro) * k, fuori, sopra);
      p = scansa(p, b.fine, piu(b.fine, per(b.R[1], 0.075 * k)), (0.036 - dentro) * k, fuori);
    }
    // il busto e il bacino: col vento addosso, o col peso su una gamba, la schiena bucherebbe la stoffa
    if (v > 0.14) {
      const t = (p[1] - fondo) / (alto.o[1] - fondo);
      if (t > -0.32 && t < 0.95) {
        const { q, T } = busto[Math.round((Math.max(t, -0.09) + 0.09) * 200)];
        const l = gira(T, meno(p, q.o));
        const su = 0.013 * H - dentro * k;
        const e = Math.hypot(l[0] / (fascia(1, Math.max(t, -0.09)) * g * H + su), l[2] / (fascia(2, Math.max(t, -0.09)) * g * H + su));
        if (e < 1 && e > 0.2) p = piu(p, gira(q.R, [l[0] * (1 / e - 1), 0, l[2] * (1 / e - 1)]));
      }
    }
    if (v > 0.14) for (const { c, qui } of gambe) if (tocca(qui, p)) {
      // chi si china spinge indietro il sedere: i calzoni lì sono più larghi della coscia
      if (chino > 0) p = scansa(p, c.da, tra(c.da, c.mezzo, 0.35), (0.068 + 0.026 * chino - dentro) * k, fuori);
      p = scansa(p, c.da, c.mezzo, (0.068 - dentro) * k, fuori);
      p = scansa(p, c.mezzo, c.fine, (0.062 - dentro) * k, fuori);
    }
    return p;
  };
  const angolo = (u: number, v: number) => lerp(apre(v), TAU - apre(v), u);
  const punto = (u: number, v: number, dentro: number): V3 => {
    const a = angolo(u, v);
    const cade = clamp((v - 0.12) / 0.88);
    const pieghe = cade ** 0.8 * (0.017 * Math.sin(a * 8 + 0.7 + 0.5 * Math.sin(v * 3)) + 0.009 * Math.sin(a * 13 + 2 + v));
    const e = ellisse(a, (larghe(v) + pieghe - dentro) * k, (fonde(v) + pieghe - dentro) * k);
    const y = scende(v) * H + collo(a, v) * k + (0.012 * Math.cos(a) - 0.006 * Math.sin(a * 8 + 0.7)) * H * cade;
    const su = piu(alto.o, gira(alto.R, [e[0], y, e[2]]));
    // sotto le spalle la stoffa cade a piombo
    const px = piu(alto.o, piu(gira(giuR, [e[0], 0, e[2]]), [0, y, 0]));
    let p = tra(su, px, clamp((v - 0.15) * 2.2));
    // sulla schiena piegata la stoffa sta sdraiata fino ai fianchi, e solo da lì cade
    const sdraiata = chino * clamp(0.25 - 1.5 * Math.cos(a));
    if (sdraiata > 0) p = tra(p, piu(alto.o, piu(gira(alto.R, [e[0], Math.max(y, -schiena), e[2]]), [0, Math.min(0, y + schiena), 0])), sdraiata);
    const R = giuR;
    const [sx, sz] = vento.spinta;
    const ondeggia = cade ** 1.6 * (0.55 + 0.45 * Math.sin(a * 2 + v * 3.2 - vento.onda * 5));
    let soffiata = gira(R, [sx * ondeggia * 0.16 * H, Math.hypot(sx, sz) * cade * cade * 0.035 * H, sz * ondeggia * 0.16 * H]);
    // verso il corpo la stoffa si appoggia e si ferma: se ci entrasse, uscirebbe in mezzo alle gambe
    const via = gira(R, unita([Math.sin(a), 0, Math.cos(a)]));
    const entra = scalare(soffiata, via);
    if (entra < 0) soffiata = piu(soffiata, per(via, Math.max(entra * 0.3, -0.016 * H) - entra));
    p = piu(p, soffiata);
    return spingi(p, a, v, dentro);
  };
  // dopo aver scansato il corpo la stoffa si distende: i vicini si tirano
  const distesa = (dentro: number): V3[] => {
    let G = Array.from({ length: (nu + 1) * (nv + 1) }, (_, i) => punto((i % (nu + 1)) / nu, Math.floor(i / (nu + 1)) / nv, dentro));
    for (let giro = 0; giro < 4; giro++)
      G = G.map((p, n) => {
        const [i, j] = [n % (nu + 1), Math.floor(n / (nu + 1))];
        if (j < 4) return p;
        const at = (x: number, y: number) => G[clamp(y, 0, nv) * (nu + 1) + clamp(x, 0, nu)];
        const media = per(piu(piu(at(i - 1, j), at(i + 1, j)), piu(at(i, j - 1), at(i, j + 1))), 0.25);
        const disteso = i === 0 || i === nu || j === nv ? tra(p, per(piu(at(i, j - 1), at(i, j + 1)), 0.5), j === nv ? 0 : 0.4) : tra(p, media, 0.3);
        return spingi(disteso, angolo(i / nu, j / nv), j / nv, dentro);
      });
    // quando ci si china, dal punto più in fuori della schiena la stoffa cade dritta: non rientra a disegnare il sedere e i polpacci
    if (chino > 0)
      for (let i = 0; i <= nu; i++) {
        let filo = Infinity;
        for (let j = 5; j <= nv; j++) {
          const [sopra, p] = [G[(j - 1) * (nu + 1) + i], G[j * (nu + 1) + i]];
          const avanti = scalare(p, giuR[2]);
          filo = Math.min(avanti, filo + 0.12 * Math.max(0, sopra[1] - p[1]));
          G[j * (nu + 1) + i] = piu(p, per(giuR[2], (filo - avanti) * chino * clamp(-1.6 * Math.cos(angolo(i / nu, j / nv)))));
        }
      }
    return G;
  };
  const G = distesa(0);
  const at = (u: number, v: number) => G[Math.round(v * nv) * (nu + 1) + Math.round(u * nu)];
  const riposo = (u: number, v: number): V3 => [Math.sin(u * TAU) * 0.16 * H, -v * lunga * H, Math.cos(u * TAU) * 0.12 * H];
  m.foglio(nu, nv, at, { con: "stoffa", id: da + MANTELLA, col: (u, v) => { const b = Math.min(u * 26, (1 - u) * 26, (1 - v) * 22); const riga = Math.exp(-(((b - 0.75) / 0.18) ** 2)) + 0.22 * clamp(-Math.sin(lerp(0.95, TAU - 0.95, u) * 8 + 0.7)) * v; return mescola(panno, orlo, P.tinte.orlo && b < 0.75 ? 0.9 : 0.55 * riga); } }, { riposo });
  // la fodera, un filo più dentro: girata dall'altra parte
  const N: V3[] = G.map((p, n) => {
    const [i, j] = [n % (nu + 1), Math.floor(n / (nu + 1))];
    const q = (x: number, y: number) => G[clamp(y, 0, nv) * (nu + 1) + clamp(x, 0, nu)];
    const [a, b] = [meno(q(i + 1, j), q(i - 1, j)), meno(q(i, j + 1), q(i, j - 1))];
    const c = unita([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
    const bordo = i === 0 || i === nu || j === nv ? 0 : 1;
    return piu(p, per(c, 0.0045 * H * bordo));
  });
  m.foglio(nu, nv, (u, v) => N[Math.round(v * nv) * (nu + 1) + Math.round((1 - u) * nu)], { con: "stoffa", id: da + FODERA, col: scuro(fodera, 0.12) }, { specchio: true, riposo: (u, v) => piu(riposo(u, v), [3, 0, 0]) });

  // il cappuccio: un rotolo morbido attorno al collo e la borsa che cade dietro
  m.dove(alto.o, alto.R, () => {
    for (const [largo, fondo, dietro, davanti, r, fase] of [[0.077, 0.069, 0.04, -0.034, 0.025, 0.4], [0.066, 0.061, 0.056, -0.022, 0.02, 2.2]] as const)
      m.foglio(12, 40, (u, v) => {
        const a = lerp(0.12, TAU - 0.12, 1 - v);
        const c = giroCollo(k, a, largo, fondo, dietro, davanti);
        const d = unita(meno(giroCollo(k, a - 0.05, largo, fondo, dietro, davanti), giroCollo(k, a + 0.05, largo, fondo, dietro, davanti)));
        const B = lungoY(d, [0, 1, 0]);
        const w = u * TAU;
        const ri = r * k * lerp(0.35, 1, clamp(Math.min(v, 1 - v) * 5) ** 0.7) * (1 + 0.08 * Math.sin(w * 3 + fase + a));
        return piu(c, piu(per(B[0], Math.sin(w) * ri), per(B[2], Math.cos(w) * ri * 0.85)));
      }, { con: "stoffa", id: da + CAPPUCCIO, col: (u) => scuro(panno, 0.05 + 0.12 * (0.5 + 0.5 * Math.sin(u * TAU * 3 + fase))) }, { tondo: true, riposo: (u, v) => [v * 0.5 * H, u * 0.08 * H, 1] });
    // la borsa: due falde a V, una dentro l'altra
    for (const [w, giu, fuori, id] of [[0.098, -0.098, 0.04, CAPPUCCIO], [0.076, -0.052, 0.05, CAPPUCCIO + 0]] as const)
      m.foglio(24, 14, (u, v) => {
        const x = lerp(-1, 1, u);
        const punta = 1 - Math.abs(x) ** 1.9;
        const y = lerp(0.05, giu * punta + 0.02 * (1 - punta), v);
        const z = -(0.052 + fuori * Math.sin(v * Math.PI * 0.82) * punta ** 0.7 + 0.012 * v) * Math.sqrt(Math.max(0.05, 1 - (x * 0.72) ** 2));
        return [-x * w * lerp(0.86, 1, Math.sin(v * Math.PI)) * k, y * k, z * k - 0.012 * k];
      }, { con: "stoffa", id: da + id, col: (u, v) => scuro(panno, 0.04 + 0.22 * Math.exp(-(((v - 0.9) / 0.03) ** 2)) + 0.06 * Math.sin(u * 17 + v * 6)) }, { riposo: (u, v) => [u * 0.2 * H, v * 0.15 * H, 2 + w] });
    if (!P.spilla) return;
    // la spilla
    const c: V3 = [0, -0.037 * k, 0.088 * k];
    m.dove(c, giroX(0.25), () => {
      m.palla([0, 0, 0], [0.0125 * k, 0.0125 * k, 0.0065 * k], { con: "liscio", id: da + SPILLA, col: (_u, v) => mescola([0.62, 0.42, 0.18], [0.36, 0.22, 0.08], Math.abs(v - 0.5) * 1.2) }, 14, 8);
      m.palla([0, 0, 0.005 * k], [0.006 * k, 0.006 * k, 0.004 * k], { con: "liscio", id: da + SPILLA, col: [0.8, 0.6, 0.3] }, 10, 6);
    });
  });
}

/** Una persona intera, nel posto dove si sta costruendo (`Maglia.dove`). `quale`: 0…3, per i numeri dei pezzi e la faccia. */
export function persona(m: Maglia, P: Persona, posa: PosaPersona, quale = 0): Scheletro {
  if (P.disegna) return P.disegna(m, P, posa, quale);
  const S = scheletro(P, posa);
  const da = 1 + quale * PEZZI;
  calzoni(m, S, P, da);
  busto(m, S, P, posa, da);
  maniche(m, S, P, posa, da);
  const aria = posa.mantella;
  fazzoletto(m, S, P, da, !!aria && !!P.spilla, Math.sin((aria?.onda ?? posa.onda ?? 0) * 3) * 0.12 * Math.hypot(...(aria?.spinta ?? posa.vento ?? [0, 0])), !!aria && !P.spilla);
  if (aria) mantella(m, S, P, aria, da);
  const via: M3 = dopo(giroY(-(posa.testaYaw ?? 0)), giroZ(0));
  const v = aria?.spinta ?? posa.vento ?? [0, 0];
  const s = gira(via, [v[0], 0, v[1]]);
  m.dove(S.testa.o, S.testa.R, () => testa(m, P, S.U, quale, da + ORECCHIE, { spinta: [s[0], s[2]], onda: aria?.onda ?? posa.onda ?? 0.35 }));
  return S;
}
