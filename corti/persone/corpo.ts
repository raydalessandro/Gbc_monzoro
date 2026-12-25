// persone/corpo.ts — il corpo di Monzoro: adulti e ragazzi vestiti come oggi, sullo scheletro comune. Puro.
//
// Lo scheletro, le pose, i gesti e la camminata sono quelli di motore/solido/persona. Qui ci sono solo le superfici.

import { clamp, lerp, TAU } from "../motore/numeri";
import { type Maglia, type Modo, colore, mescola } from "../motore/solido/maglia";
import { PEZZI, ellisse, scansa, scuro } from "../motore/solido/persona/corpo";
import { ditaDaPugno } from "../motore/solido/persona/gesti";
import type { Dita, Persona, PosaPersona, Tratti } from "../motore/solido/persona/posa";
import { type Arto, type Scheletro, quote, scheletro } from "../motore/solido/persona/scheletro";
import { type V3, gira, lungoLinea, lungoY, meno, per, piu, scalare, tra, unita } from "../motore/solido/vet";
import { BORDO, BOTTONI, BUSTO, CALZONI, CAMICIA, CAPPUCCIO, COLLETTO, COLLO, FODERA, LACCI, MANICA, PELLE, POLSINO, SCARPA, STINCO, SUOLA, TASCA } from "./pezzi";
import type { Paesano } from "./scheda";
import { coda, testa } from "./testa";

/** La mano di un adulto: dita più lunghe e palmo più stretto di quella dei bambini. `s`: 1 la sinistra. */
function mano(m: Maglia, a: Arto, L: number, s: number, D: Dita, modo: Modo): void {
  m.dove(a.fine, a.R, () => {
    m.tubo([[0, -0.1, 0, 0.125, 0.155], [0, 0.1, 0, 0.12, 0.18], [0.01 * s, 0.3, 0, 0.118, 0.232], [0.02 * s, 0.5, -0.005, 0.092, 0.228]].map((p) => p.map((x) => x * L)), modo, { giro: 14, fitto: 3 });
    for (let i = 0; i < 4; i++) {
      const z = 0.162 - i * 0.108;
      const l = [0.42, 0.47, 0.44, 0.34][i];
      const P: number[][] = [[0.02 * s, 0.46, z, 0.062]];
      const piega = lerp(0.16, 1.45, D.dita[i]);
      const largo = -0.02 * i + D.apre * [0.16, 0.05, -0.05, -0.17][i] * Math.max(0, 1 - D.dita[i]);
      let g = piega * (0.45 + 0.08 * i);
      let p: V3 = [0.02 * s, 0.52 - 0.012 * (i - 1) ** 2, z];
      for (let j = 0; j < 3; j++) {
        const q = l * [0.44, 0.31, 0.25][j];
        p = piu(p, [s * Math.sin(g) * q, Math.cos(g) * q, largo * l]);
        P.push([...p, [0.06, 0.054, 0.045][j]]);
        g += piega * 0.75;
      }
      m.tubo(P.map((q) => q.map((x) => x * L)), modo, { giro: 8, fitto: 2 });
    }
    const g = lerp(0.25, 0.9, D.pollice);
    m.tubo([[0.02 * s, 0.08, 0.11, 0.08], [0.06 * s, 0.22, 0.225, 0.08], [(0.09 + 0.11 * g) * s, 0.38, 0.29 - 0.08 * g, 0.066], [(0.11 + 0.22 * g) * s, 0.52, 0.31 - 0.17 * g, 0.048]].map((p) => p.map((x) => x * L)), modo, { giro: 8, fitto: 2 });
  });
}

/** Le grinze disegnate sulla stoffa: segni corti che si assottigliano ai capi. Ogni segno: da [u, v] a [u, v], e quanto è scuro. */
type Segno = readonly [number, number, number, number, number];
function grinza(segni: readonly Segno[], u: number, v: number, giro: number): number {
  let k = 0;
  for (const [u0, v0, u1, v1, forza] of segni) {
    // lontano dal segno non c'è niente da contare
    if (v < Math.min(v0, v1) - 0.13 || v > Math.max(v0, v1) + 0.13) continue;
    const [dx, dy] = [(u1 - u0) * giro, v1 - v0];
    let x = u - u0;
    x = (x - Math.round(x - (u1 - u0) / 2)) * giro;
    const t = clamp((x * dx + (v - v0) * dy) / (dx * dx + dy * dy));
    // il segno è un po' curvo
    const arco = 0.18 * Math.sin(Math.PI * t);
    const d = Math.hypot(x - dx * t + dy * arco, v - v0 - dy * t - dx * arco);
    const w = 0.0085 * Math.sin(Math.PI * lerp(0.12, 0.95, t));
    k = Math.max(k, forza * Math.exp(-((d / w) ** 2)));
  }
  return k;
}
// attorno alla gamba 0 è dietro e 0,5 davanti
const G_GAMBA: readonly Segno[] = [[0.35, 0.1, 0.43, 0.2, 0.24], [0.65, 0.12, 0.58, 0.21, 0.24], [0.4, 0.555, 0.51, 0.59, 0.27], [0.63, 0.6, 0.54, 0.625, 0.24], [0.37, 0.86, 0.54, 0.888, 0.32], [0.64, 0.905, 0.45, 0.93, 0.32], [0.92, 0.545, 0.06, 0.575, 0.3], [0.1, 0.6, 0.0, 0.62, 0.26], [0.9, 0.86, 0.05, 0.885, 0.32], [0.13, 0.91, 0.96, 0.935, 0.32], [0.22, 0.88, 0.3, 0.9, 0.26], [0.79, 0.87, 0.7, 0.895, 0.26], [0.86, 0.17, 0.95, 0.2, 0.22]];
const G_MANICA: readonly Segno[] = [[0.9, 0.45, 0.1, 0.49, 0.34], [0.12, 0.54, 0.92, 0.565, 0.34], [0.3, 0.47, 0.5, 0.5, 0.3], [0.68, 0.53, 0.52, 0.56, 0.3], [0.88, 0.8, 0.1, 0.835, 0.34], [0.38, 0.82, 0.6, 0.85, 0.34], [0.15, 0.87, 0.32, 0.89, 0.3], [0.85, 0.88, 0.66, 0.9, 0.3], [0.2, 0.2, 0.3, 0.3, 0.26], [0.78, 0.2, 0.7, 0.31, 0.26]];
const G_BUSTO: readonly Segno[] = [[0.2, 0.68, 0.15, 0.58, 0.32], [0.8, 0.68, 0.85, 0.57, 0.32], [0.3, 0.69, 0.35, 0.57, 0.32], [0.7, 0.68, 0.64, 0.58, 0.32], [0.22, 0.14, 0.26, 0.27, 0.32], [0.79, 0.14, 0.74, 0.25, 0.32], [0.33, 0.13, 0.31, 0.23, 0.3], [0.42, 0.13, 0.45, 0.22, 0.3], [0.56, 0.13, 0.54, 0.24, 0.3], [0.66, 0.14, 0.7, 0.22, 0.3], [0.4, 0.42, 0.5, 0.4, 0.22], [0.62, 0.46, 0.53, 0.44, 0.22], [0.17, 0.17, 0.19, 0.25, 0.28], [0.84, 0.16, 0.82, 0.24, 0.28]];
/** Il cardigan tira ai bottoni. */
const G_TIRA: readonly Segno[] = [[0.02, 0.46, 0.09, 0.5, 0.3], [0.98, 0.46, 0.91, 0.49, 0.3], [0.02, 0.33, 0.08, 0.35, 0.28], [0.98, 0.335, 0.92, 0.325, 0.28], [0.02, 0.58, 0.07, 0.64, 0.26], [0.98, 0.57, 0.93, 0.63, 0.26]];

/** Il punto del busto al giro `a` (0 davanti) e altezza `t`, staccato di `fuori` (frazione dell'altezza). */
function sulBusto(S: Scheletro, P: Paesano, posa: PosaPersona, a: number, t: number, fuori = 0): V3 {
  const linea = (i: 1 | 2 | 3) => lungoLinea(P.busto.map((r) => [r[0], r[i]] as const), t);
  const q = S.schiena(t);
  // sotto la vita la schiena non c'è: si scende dritti
  const giu = Math.min(0, t) * (P.misure.spalle - P.misure.vita) * S.H;
  const petto = t > 0.3 && t < 1 ? 1 + 0.018 * (posa.resp ?? 0) : 1;
  const p = ellisse(a, (linea(1) + fuori) * S.H, (linea(2) * petto + fuori) * S.H, 0.88);
  const scollo = -0.026 * S.H * clamp((t - 0.88) / 0.2) * clamp(0.35 + 0.65 * Math.cos(a));
  let w = piu(q.o, gira(q.R, [p[0], giu + scollo, p[2] + linea(3) * S.H * clamp(0.3 + 0.7 * Math.cos(a))]));
  // sui fianchi la stoffa sta sopra i calzoni, anche quando una gamba va in fuori
  if (t < 0.15) for (const c of S.gambe) w = scansa(w, c.da, c.mezzo, (P.gamba[0] * 1.1 + 0.006 + fuori) * S.H, unita(gira(q.R, [Math.sin(a), 0, Math.cos(a)])));
  return w;
}
/** 0 … 1: quanto una mano è infilata nella tasca della felpa. */
function inTasca(S: Scheletro, P: Paesano, b: Arto): number {
  if (P.veste.sopra !== "felpa") return 0;
  const [x, y, z] = meno(b.fine, S.bacino.o);
  return z > 0.045 * S.H && Math.abs(x) < 0.1 * S.H && Math.abs(y - 0.012 * S.H) < 0.03 * S.H ? 1 : 0;
}

function busto(m: Maglia, S: Scheletro, P: Paesano, posa: PosaPersona, da: number): void {
  const { H } = S;
  const panno = colore(P.tinte.maglia);
  const [t0, t1] = [P.busto[0][0], P.busto[P.busto.length - 1][0]];
  const pieghe = (a: number, t: number) => 0.0062 * Math.sin(a * 5 + 2.1 * Math.sin(t * 5) + 1.3) * Math.exp(-(((t - 0.06) / 0.16) ** 2)) + 0.0032 * Math.sin(a * 4 + t * 7 + 1.5 * Math.sin(a * 2)) * clamp((1 - t) * 3);
  // la felpa si gonfia sopra l'orlo, che la stringe
  const sbuffo = (a: number, t: number) => pieghe(a, t) * clamp((t - t0 - 0.02) / 0.08) + 0.0065 * Math.exp(-(((t - t0 - 0.12) / 0.055) ** 2));
  const riposo = (u: number, v: number): V3 => { const p = ellisse(u * TAU, 0.1 * H, 0.08 * H); return [p[0], v * 0.34 * H, p[2]]; };
  const felpa = P.veste.sopra === "felpa";
  const sotto = felpa ? panno : colore(P.veste.camicia ?? "#ffffff");
  // la camicia ha il primo bottone aperto
  const scolla = (t: number) => (felpa ? 0 : lungoLinea([[t0, 0], [0.86, 0], [1.02, 0.36], [t1, 0.42]], t));
  if (!felpa) m.foglio(30, 12, (u, v) => sulBusto(S, P, posa, lerp(-0.45, 0.45, u), lerp(0.9, t1, v), -0.0115 - 0.012 * (2 * u - 1) ** 4 - 0.01 * clamp(1 - v * 4)), { con: "liscio", id: da + COLLO, col: mescola(colore(P.tinte.pelle), colore(P.tinte.gote), 0.25) });
  m.foglio(160, 100, (u, v) => { const t = lerp(t0, felpa ? t1 : 1.085 - 0.035 * Math.cos(u * TAU), v); const a = lerp(scolla(t), TAU - scolla(t), u); return sulBusto(S, P, posa, a, t, felpa ? sbuffo(a, t) : -0.004); }, { con: felpa ? "stoffa" : "liscio", id: da + (felpa ? BUSTO : CAMICIA), col: (u, v) => scuro(sotto, felpa ? 0.05 * (0.5 + 0.5 * Math.sin(u * TAU * 5 + v * 7)) + grinza(G_BUSTO, u, v, 1.6) : 0.02) }, { tondo: felpa, riposo });

  if (felpa) {
    const piena = S.braccia.map((b) => inTasca(S, P, b));
    // l'orlo a coste, che stringe
    m.foglio(120, 6, (u, v) => sulBusto(S, P, posa, u * TAU, lerp(t0 - 0.075, t0 + 0.035, v), 0.0015 + 0.003 * Math.sin(v * Math.PI) - 0.003 * (1 - v) + 0.0007 * Math.sin(u * TAU * 60)), { con: "stoffa", id: da + BORDO, col: (u) => scuro(panno, 0.1 + 0.1 * Math.sin(u * TAU * 60)) }, { tondo: true, riposo });
    // la tasca a marsupio, con le aperture di sbieco
    m.foglio(48, 26, (u, v) => { const x = lerp(-1, 1, u); const a = x * lungoLinea([[0, 0.94], [0.35, 0.94], [1, 0.56]], v); const t = lerp(t0 + 0.085, 0.36, v); return sulBusto(S, P, posa, a, t, 0.0045 + sbuffo(a, t) + 0.034 * piena[x > 0 ? 0 : 1] * clamp((Math.abs(x) - 0.06) / 0.34) ** 1.5 * Math.exp(-(((v - 0.42) / 0.23) ** 2))); }, { con: "stoffa", id: da + TASCA, col: (u, v) => scuro(panno, 0.03 + 0.2 * Math.exp(-(((Math.min(u, 1 - u, 1 - v) - 0.055) / 0.012) ** 2))) }, { riposo: (u, v) => [u * 0.2 * H, v * 0.1 * H, 3] });
    if (P.veste.filo) {
      const alta = (a: number) => 0.3 + 0.1 * Math.sin(a + 0.4) + 0.05 * Math.sin(a * 3 + 1);
      m.tubo(Array.from({ length: 90 }, (_, i) => { const a = (i / 89) * TAU; const t = alta(a); return [...sulBusto(S, P, posa, a, t, 0.0034 + sbuffo(a, t)), 0.0028 * H]; }), { con: "liscio", id: da + BOTTONI, col: colore(P.veste.filo) }, { giro: 6, fitto: 1, capi: false });
    }
  } else {
    // il cardigan: aperto a V fin quasi in vita, poi abbottonato
    const apre = (t: number) => lungoLinea([[t0, 0.05], [0.3, 0.035], [0.42, 0.05], [0.8, 0.4], [1, 0.66], [t1, 1]], t);
    const f = (u: number, v: number, fuori: number): V3 => { const t = lerp(t0 - 0.06, 1.03, v); const g = apre(t); const a = lerp(g, TAU - g, u); return sulBusto(S, P, posa, a, t, fuori + pieghe(a, t) * 0.8 - 0.004 * clamp(1 - v * 8)); };
    m.foglio(160, 100, (u, v) => f(u, v, 0.0075), { con: P.panno ?? "stoffa", id: da + BUSTO, col: (u, v) => scuro(panno, 0.05 * (0.5 + 0.5 * Math.sin(u * TAU * 5 + v * 6)) + 0.14 * clamp(1 - v * 13) + Math.max(grinza(G_BUSTO, u, v, 1.6), grinza(G_TIRA, u, v, 1.6))) }, { riposo });
    // il bordo a coste che gira attorno alla V
    for (const s of [0, 1]) m.tubo(Array.from({ length: 22 }, (_, i) => [...f(s, i / 21, 0.0085), 0.0095 * H * (1 - 0.75 * clamp((i - 17) / 4)), 0.004 * H * (1 - 0.6 * clamp((i - 17) / 4))]), { con: "stoffa", id: da + BORDO, col: (u, v) => scuro(panno, 0.16 + 0.05 * Math.sin(v * 160)) }, { giro: 10, fitto: 2, avanti: gira(S.schiena(0.5).R, [0, 0, 1]) });
    for (const [t, fuori] of [[-0.2, 0.0115], [0, 0.0168], [0.2, 0.0155], [0.38, 0.0145]]) m.palla(sulBusto(S, P, posa, 0.0, t, fuori), [0.0055 * H, 0.0055 * H, 0.002 * H], { con: "liscio", id: da + BOTTONI, col: colore("#4a3323") }, 12, 6);
    for (const t of [0.62, 0.8]) m.palla(sulBusto(S, P, posa, 0.0, t, 0.0005), [0.0032 * H, 0.0032 * H, 0.0018 * H], { con: "liscio", id: da + BOTTONI, col: scuro(sotto, 0.12) }, 10, 6);
  }

  // il collo
  const pelle = colore(P.tinte.pelle);
  const alto = S.schiena(1);
  const su = piu(S.testa.o, gira(S.testa.R, [0, -0.42 * S.U, -0.2 * S.U]));
  const giu = piu(alto.o, gira(alto.R, [0, -0.01 * H, -0.004 * H]));
  const r = P.collo * H;
  m.tubo([[...giu, r * 1.2], [...tra(giu, su, 0.5), r], [...su, r * 0.94]], { con: "liscio", id: da + COLLO, col: mescola(pelle, colore(P.tinte.gote), 0.12) }, { giro: 28, capi: false });
}

/** La strada del collo: `a` 0 davanti, π dietro. */
function giroCollo(k: number, a: number, largo: number, fondo: number, dietro: number, davanti: number): V3 {
  const c = Math.cos(a);
  return [Math.sin(a) * largo * k, lerp(dietro, davanti, ((1 + c) / 2) ** 1.6) * k, (c > 0 ? c * fondo : c * fondo * 0.85) * k];
}
function cappuccio(m: Maglia, S: Scheletro, P: Paesano, da: number): void {
  const { H } = S;
  const panno = colore(P.tinte.maglia);
  const alto = S.schiena(1);
  m.dove(alto.o, alto.R, () => {
    // il rotolo attorno al collo, più grosso dietro
    for (const [largo, fondo, dietro, davanti, r, fase] of [[0.055, 0.052, 0.024, -0.026, 0.0165, 0], [0.048, 0.046, 0.036, -0.016, 0.0125, 2]] as const)
      m.foglio(16, 56, (u, v) => {
        const a = lerp(0.12, TAU - 0.12, 1 - v);
        const c = giroCollo(H, a, largo, fondo, dietro, davanti);
        const d = unita(meno(giroCollo(H, a - 0.05, largo, fondo, dietro, davanti), giroCollo(H, a + 0.05, largo, fondo, dietro, davanti)));
        const B = lungoY(d, [0, 1, 0]);
        const w = u * TAU;
        const g = r * H * lerp(0.4, 1, clamp(Math.min(v, 1 - v) * 5) ** 0.7) * (1 - 0.18 * Math.cos(a)) * (1 + 0.07 * Math.sin(w * 3 + fase + a));
        return piu(c, piu(per(B[0], Math.sin(w) * g), per(B[2], Math.cos(w) * g * 0.8)));
      }, { con: "stoffa", id: da + CAPPUCCIO, col: (u) => scuro(panno, 0.04 + 0.12 * (0.5 + 0.5 * Math.sin(u * TAU * 3 + fase))) }, { tondo: true, riposo: (u, v) => [v * 0.4 * H, u * 0.06 * H, 1] });
    // la sacca, che pende sulla schiena
    m.foglio(28, 18, (u, v) => {
      const x = lerp(-1, 1, u);
      const punta = 1 - Math.abs(x) ** 2.4;
      return [-x * 0.064 * lerp(0.72, 1, Math.sin(v * Math.PI * 0.6)) * H, lerp(0.02, -0.092 * punta - 0.004 * (1 - punta), v) * H, -(lerp(0.044, 0.058, v) + 0.036 * Math.sin(v * Math.PI) ** 0.7 * punta ** 0.6) * Math.sqrt(Math.max(0.05, 1 - (x * 0.62) ** 2)) * H];
    }, { con: "stoffa", id: da + CAPPUCCIO, col: (u, v) => scuro(panno, 0.05 + 0.2 * Math.exp(-(((v - 0.9) / 0.03) ** 2)) + 0.04 * Math.sin(u * 15 + v * 6)) }, { riposo: (u, v) => [u * 0.2 * H, v * 0.15 * H, 2] });
    // i cordini
    const filo: Modo = { con: "liscio", id: da + LACCI, col: colore(P.veste.cordini ?? "#f0ead8") };
    for (const s of [1, -1]) m.tubo([[s * 0.017, -0.026, 0.066, 0.0021], [s * 0.021, -0.05, 0.0735, 0.0021], [s * 0.019, -0.08, 0.0755, 0.0021], [s * 0.021, s > 0 ? -0.118 : -0.108, 0.076, 0.0024]].map((p) => p.map((x) => x * H)), filo, { giro: 7, fitto: 4 });
  });
}
function colletto(m: Maglia, S: Scheletro, P: Paesano, da: number): void {
  const { H } = S;
  const tela = colore(P.veste.camicia ?? "#ffffff");
  const alto = S.schiena(1);
  m.dove(alto.o, alto.R, () => {
    // sale attorno al collo, si ripiega e scende: davanti finisce in due punte
    m.foglio(48, 12, (u, v) => {
      const a = lerp(0.3, TAU - 0.3, u);
      const punta = Math.exp(-(((Math.min(a, TAU - a) - 0.42) / 0.26) ** 2));
      const cresta = giroCollo(H, a, P.collo * 1.22, P.collo * 1.2, 0.042, -0.008);
      const fondo = giroCollo(H, a, P.collo * 1.7 + 0.008 * punta, P.collo * 1.62 + 0.026 * punta, 0.012, -0.022);
      const e = v < 0.3 ? tra(piu(cresta, [0, -0.02 * H, 0]), cresta, v / 0.3) : tra(cresta, piu(fondo, [0, -0.026 * H * punta, 0]), (v - 0.3) / 0.7);
      return v < 0.3 ? [e[0] * 0.97, e[1], e[2] * 0.97] : piu(e, per(unita([Math.sin(a), 0.6, Math.cos(a)]), 0.004 * H * Math.sin((Math.PI * (v - 0.3)) / 0.7)));
    }, { con: "liscio", id: da + COLLETTO, col: (_u, v) => scuro(tela, v < 0.3 ? 0.2 : 0.02 + 0.1 * Math.exp(-(((v - 0.9) / 0.02) ** 2))) });
  });
}

function maniche(m: Maglia, S: Scheletro, P: Paesano, posa: PosaPersona, da: number): void {
  const { H } = S;
  const panno = colore(P.tinte.maglia);
  const pelle = colore(P.tinte.pelle);
  const alto = S.schiena(1);
  const [g0, g1, g2] = P.manica;
  const avanti = gira(alto.R, [0, 0, 1]);
  S.braccia.forEach((b, i) => {
    const s = i ? -1 : 1;
    const su = unita(meno(b.mezzo, b.da));
    const giu = unita(meno(b.fine, b.mezzo));
    const p = (q: V3, r: number, z = r) => [...q, r * H, z * H];
    const piegato = 1 - Math.max(0, scalare(su, giu));
    m.tubo([p(piu(b.da, gira(alto.R, [-s * 0.027 * H, -0.006 * H, -0.004 * H])), g0 * 0.55, g0 * 0.8), p(piu(piu(b.da, per(su, 0.022 * H)), gira(alto.R, [-s * 0.003 * H, 0, 0])), g0 * 0.98, g0 * 1.18), p(tra(b.da, b.mezzo, 0.5), lerp(g0, g1, 0.45), lerp(g0, g1, 0.4) * 1.04), p(b.mezzo, g1), p(tra(b.mezzo, b.fine, 0.5), lerp(g1, g2, 0.45)), p(tra(b.mezzo, b.fine, 0.86), g2 * 1.12), p(tra(b.mezzo, b.fine, 0.93), g2 * 0.95)], { con: P.panno ?? "stoffa", id: da + MANICA + i, col: (u, v) => scuro(panno, 0.05 * (0.5 + 0.5 * Math.sin(u * TAU * 2 + v * 30)) + grinza(G_MANICA, u, v, 0.6)) }, {
      giro: 56, fitto: 14, avanti, riposo: [0.3 * s, 0, 0],
      // le pieghe: attorno al gomito, e dove la stoffa si ammucchia sopra il polsino
      rilievo: (u, v) => 1 + (0.02 + 0.05 * piegato) * Math.sin(v * 70 + 2.2 * Math.sin(u * TAU + i)) * Math.exp(-(((v - 0.52) / 0.12) ** 2)) + 0.045 * Math.sin(v * 95 + 2.4 * Math.sin(u * TAU + 1)) * Math.exp(-(((v - 0.9) / 0.09) ** 2)),
    });
    // in tasca il polso non si vede: la manica sparisce sotto la stoffa
    if (inTasca(S, P, b)) return;
    m.tubo([p(tra(b.mezzo, b.fine, 0.9), g2 * 0.92), p(tra(b.mezzo, b.fine, 0.94), g2 * 1.0), p(tra(b.mezzo, b.fine, 1.02), g2 * 0.95), p(tra(b.mezzo, b.fine, 1.05), g2 * 0.82)], { con: "stoffa", id: da + POLSINO, col: (u) => scuro(panno, 0.13 + 0.08 * Math.sin(u * TAU * 22)) }, { giro: 44, fitto: 4, avanti, capi: false });
    if (P.veste.camicia) m.tubo([p(tra(b.mezzo, b.fine, 0.98), g2 * 0.86), p(tra(b.mezzo, b.fine, 1.085), g2 * 0.84)], { con: "liscio", id: da + CAMICIA, col: colore(P.veste.camicia) }, { giro: 20, avanti, capi: false });
    const polso = P.misure.pieno * 0.0152;
    m.tubo([p(tra(b.mezzo, b.fine, 0.8), polso * 1.1), p(piu(b.fine, per(giu, 0.004 * H)), polso * 0.92, polso * 1.12)], { con: "liscio", id: da + PELLE, col: pelle }, { giro: 14, avanti: b.R[2] });
    mano(m, b, H * 0.1 * lerp(0.94, 1.06, P.misure.tondo), s, posa.braccia?.[i]?.dita ?? ditaDaPugno(posa.braccia?.[i]?.pugno ?? 0.25), { con: "liscio", id: da + PELLE, col: pelle });
    m.dove(b.fine, b.R, () => m.segna(`mano${(da - 1) / PEZZI}.${i}`));
  });
}

function scarpa(m: Maglia, a: Arto, k: number, P: Paesano, da: number, i: number): void {
  const tela = colore(P.tinte.scarpe);
  const suola = colore(P.tinte.suola);
  const y0 = -quote(P).caviglia;
  const largo = (z: number) => lungoLinea([[-0.044, 0], [-0.038, 0.017], [-0.015, 0.0245], [0.03, 0.0275], [0.068, 0.0315], [0.092, 0.027], [0.108, 0.014], [0.114, 0]], z);
  const alto = (z: number) => lungoLinea([[-0.044, 0.034], [-0.03, 0.05], [0, 0.055], [0.022, 0.052], [0.05, 0.036], [0.078, 0.027], [0.1, 0.019], [0.114, 0.006]], z);
  m.dove(a.fine, a.R, () => {
    m.foglio(20, 44, (u, v) => {
      const z = -0.044 + 0.158 * v;
      const f = (u - 0.5) * Math.PI;
      return [Math.sign(Math.sin(f)) * Math.abs(Math.sin(f)) ** 0.75 * largo(z) * k, (y0 + 0.011 + Math.max(0, Math.cos(f)) ** 0.62 * alto(z)) * k, z * k];
    }, { con: "liscio", id: da + SCARPA + i, col: (u, v) => { const w = Math.abs(u - 0.5) * 2; const punta = Math.exp(-(((v - 0.8 + 0.06 * w * w) / 0.013) ** 2)); const fianco = Math.exp(-(((v - 0.42 - 0.2 * w) / 0.013) ** 2)) * clamp((w - 0.3) * 5); return scuro(tela, 0.08 * w + 0.4 * clamp(punta + fianco)); } });
    // la suola, spessa
    m.foglio(72, 6, (u, v) => {
      const t = (1 - u) * TAU;
      const z = 0.035 - Math.cos(t) * 0.081;
      const j = Math.round(v * 6);
      const g = [0.02, 0.97, 1.02, 1.02, 1.0, 0.95, 0.7][j];
      const w = (largo(clamp(z, -0.0435, 0.1135)) + 0.0035) * g * Math.sign(Math.sin(t) || 1);
      return [w * k, (y0 + [0, 0, 0.004, 0.012, 0.017, 0.0185, 0.0185][j]) * k, (0.035 + (z - 0.035) * g) * k];
    }, { con: "liscio", id: da + SUOLA, col: (_u, v) => scuro(suola, v < 0.4 ? 0.12 : 0) }, { tondo: true });
    const L: Modo = { con: "liscio", id: da + LACCI, col: colore(P.tinte.lacci) };
    for (const z of [0.032, 0.043, 0.054, 0.064]) m.tubo([[-0.0135, -0.004, 0.0], [0, 0.0035, 0.001], [0.0135, -0.004, 0]].map(([x, y, dz]) => [x * k, (y0 + 0.0115 + alto(z) + y) * k, (z + dz) * k, 0.0021 * k]), L, { giro: 6, fitto: 4 });
  });
}

function calzoni(m: Maglia, S: Scheletro, P: Paesano, da: number): void {
  const { H } = S;
  const tela = colore(P.tinte.calzoni);
  const { o, R } = S.bacino;
  const q = quote(P);
  const cav = (q.anca - P.misure.vita) * H;
  const [, w0, z0, d0] = P.busto[0];
  const [c0, c1, c2] = P.gamba;
  m.foglio(44, 14, (u, v) => {
    const a = u * TAU;
    const p = ellisse(a, lungoLinea([[0, w0 * 0.55], [0.3, w0 * 0.95], [0.6, w0 * 0.96], [1, w0 * 0.88]], v) * H, lungoLinea([[0, z0 * 0.72], [0.3, z0 * 0.93], [0.6, z0 * 0.94], [1, z0 * 0.86]], v) * H, 0.88);
    return piu(o, gira(R, [p[0], lerp(cav - 0.012 * H, 0.01 * H, v), p[2] + 0.4 * d0 * H]));
  }, { con: "stoffa", id: da + CALZONI, col: tela }, { tondo: true, riposo: (u, v) => [Math.sin(u * TAU) * 0.1 * H, v * 0.12 * H, Math.cos(u * TAU) * 0.07 * H] });
  S.gambe.forEach((c, i) => {
    const s = i ? -1 : 1;
    const giu = unita(meno(c.fine, c.mezzo));
    const piegata = 0.4 + 2.2 * (1 - Math.max(0, scalare(unita(meno(c.mezzo, c.da)), giu)));
    const orlo = tra(c.mezzo, c.fine, clamp((q.ginocchio - P.misure.orlo) / (q.ginocchio - q.caviglia), 0.1, 1.2));
    const avanti = gira(R, [0, 0, 1]);
    const p = (w: V3, r: number, z = r) => [...w, r * H, z * H];
    m.tubo([p(piu(c.da, gira(R, [-s * 0.004 * H, 0.03 * H, 0])), c0 * 0.92, c0 * 1.12), p(piu(c.da, [0, -0.02 * H, 0]), c0, c0 * 1.14), p(tra(c.da, c.mezzo, 0.45), lerp(c0, c1, 0.45), lerp(c0, c1, 0.4) * 1.05), p(c.mezzo, c1, c1 * 1.03), p(tra(c.mezzo, orlo, 0.5), lerp(c1, c2, 0.5) * 1.02, lerp(c1, c2, 0.5) * 1.07), p(orlo, c2, c2 * 1.12)], {
      con: "stoffa", id: da + CALZONI,
      // la cucitura di lato e l'orlo; sui jeans la coscia è più chiara
      col: (u, v) => mescola(scuro(tela, 0.3 * Math.exp(-(((v - 0.965) / 0.005) ** 2)) + 0.22 * Math.exp(-(((Math.abs(u - 0.5) - 0.25) / 0.012) ** 2)) * (s > 0 === u < 0.5 ? 1 : 0) + grinza(G_GAMBA, u, v, 0.55)), [0.75, 0.8, 0.84], (P.tinte.polvere ? 0.2 : 0) * Math.exp(-(((v - 0.38) / 0.2) ** 2)) * clamp(Math.cos(u * TAU))),
    }, { giro: 60, fitto: 18, avanti, capi: false, riposo: [0.4 * s, 0, 0], rilievo: (u, v) => 1 + piegata * 0.045 * Math.sin(v * 75 + 2.2 * Math.sin(u * TAU + i)) * Math.exp(-(((v - 0.56) / 0.09) ** 2)) + 0.085 * Math.sin(v * 78 + 2.6 * Math.sin(u * TAU + i * 2)) * Math.exp(-(((v - 0.93) / 0.075) ** 2)) + 0.03 * Math.sin(v * 38 + 3 * Math.sin(u * TAU + 1 + i)) * Math.exp(-(((v - 0.12) / 0.1) ** 2)) });
    m.tubo([p(tra(c.mezzo, orlo, 0.8), c2 * 0.7), p(piu(orlo, per(giu, -0.001 * H)), c2 * 0.955, c2 * 1.07)], { con: "stoffa", id: da + FODERA, col: scuro(tela, 0.55) }, { giro: 22, avanti, capi: false });
    m.tubo([p(tra(c.mezzo, c.fine, 0.6), 0.022), p(piu(c.fine, per(giu, 0.022 * H)), 0.0205, 0.024)], { con: "stoffa", id: da + STINCO, col: colore(P.tinte.fodera) }, { giro: 16, avanti, capi: false });
    scarpa(m, c, H * lerp(0.98, 1.04, P.misure.tondo), P, da, i);
  });
}

/** Da mettere in `disegna` nella scheda di chi vive a Monzoro. */
export function disegna(m: Maglia, P0: Persona, posa0: PosaPersona, quale: number): Scheletro {
  const P = P0 as Paesano;
  // le spalle di chi è cresciuto scendono dal collo, quelle dei bambini stanno su
  const posa: PosaPersona = { ...posa0, braccia: [0, 1].map((i) => ({ ...posa0.braccia?.[i], spalla: (posa0.braccia?.[i]?.spalla ?? 0) - 0.013 * P.misure.alto })) as unknown as PosaPersona["braccia"] };
  const S = scheletro(P, posa);
  const da = 1 + quale * PEZZI;
  calzoni(m, S, P, da);
  busto(m, S, P, posa, da);
  maniche(m, S, P, posa, da);
  if (P.veste.sopra === "felpa") cappuccio(m, S, P, da);
  if (P.veste.camicia) colletto(m, S, P, da);
  m.dove(S.testa.o, S.testa.R, () => testa(m, P, S.U, quale, da));
  if (P.testa.lunghi) coda(m, P, S, posa, da);
  return S;
}
export type { Tratti };
