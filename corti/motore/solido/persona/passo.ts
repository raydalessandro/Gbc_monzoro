// motore/solido/persona/passo.ts — camminare: da dove a dove, e a ogni istante dove stanno i piedi, il corpo, le braccia. Puro.
//
// Prima si decidono le ORME (una ogni passo, sul terreno vero), poi il corpo ci passa sopra: un piede a terra sta nella sua orma
// e non può scivolare, nemmeno se la camera gli gira attorno. Partire e fermarsi sono passi anche loro, più corti.

import { clamp, lerp, TAU } from "../../numeri";
import { type V3, dopo, gira, giroX, giroY, meno, piu } from "../vet";
import type { Persona, Piede, PosaPersona } from "./posa";

export interface Cammino {
  /** per dove passa (x, z del mondo); la strada fra un punto e l'altro è curva */
  punti: readonly (readonly [number, number])[];
  /** quando muove il primo piede (secondi) */
  parte: number;
  /** passi al secondo (un bambino tranquillo: 1.9) e quanto è lungo un passo, in altezze (0.36) */
  ritmo?: number;
  passo?: number;
  /** da che parte guarda quando si ferma (radianti); se manca, come arriva */
  fine?: number;
  /** da che parte guarda prima di partire */
  inizio?: number;
  /** quanto è vivace: rimbalzo e braccia (1) */
  brio?: number;
  /** cammina all'indietro: la strada è quella, ma guarda da dove viene. Il piede tocca prima con la punta e si stacca dal tallone */
  indietro?: boolean;
}
export interface Suolo2 {
  quota: (x: number, z: number) => number;
}
export interface Andatura {
  /** dove sta nel mondo e da che parte guarda */
  a: V3;
  yaw: number;
  posa: PosaPersona;
  /** 0 fermo … 1 in cammino */
  va: number;
  /** la velocità, nel mondo (metri al secondo) */
  corre: readonly [number, number];
}

const morbido = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
export const versoVicino = (a: number, b: number, u: number): number => a + (((((b - a) % TAU) + TAU * 1.5) % TAU) - Math.PI) * u;

/** La strada: punti fitti a distanza nota, con la direzione. */
function strada(C: Cammino): { lunga: number; at: (s: number) => { x: number; z: number; yaw: number } } {
  const P = C.punti;
  const Q: [number, number][] = [];
  const g = (i: number) => P[clamp(i, 0, P.length - 1)];
  for (let i = 0; i < P.length - 1; i++)
    for (let k = 0; k < 24; k++) {
      const [a, b, c, d, t] = [g(i - 1), g(i), g(i + 1), g(i + 2), k / 24];
      const f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      Q.push([f(0), f(1)]);
    }
  Q.push([...g(P.length - 1)] as [number, number]);
  const S = [0];
  for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  const lunga = S[S.length - 1];
  const dove = (s: number): [number, number] => {
    const q = clamp(s, 0, lunga);
    let i = 1;
    while (i < S.length - 1 && S[i] < q) i++;
    const u = (q - S[i - 1]) / Math.max(1e-6, S[i] - S[i - 1]);
    return [lerp(Q[i - 1][0], Q[i][0], u), lerp(Q[i - 1][1], Q[i][1], u)];
  };
  const at = (s: number) => {
    const [x, z] = dove(s);
    const [a, b] = [dove(Math.max(0, s - 0.12)), dove(Math.min(lunga, s + 0.12))];
    return { x, z, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
  };
  return { lunga, at };
}

/** Dove il tallone, la caviglia e la palla del piede stanno, in altezze. */
const PALLA = 0.058;
const CAVIGLIA = 0.072;
/** Quanta parte del ciclo il piede sta a terra oltre mezzo passo per parte. */
const TIENE = 0.6;

export function cammina(P: Persona, C: Cammino, S: Suolo2): { dura: number; at: (t: number) => Andatura } {
  const H = P.misure.alto;
  const via = strada(C);
  const N = Math.max(2, Math.round(via.lunga / ((C.passo ?? 0.36) * H)));
  const L = via.lunga / N;
  const ritmo = C.ritmo ?? 1.9;
  const brio = C.brio ?? 1;
  // com'è piegato il piede quando tocca e quando si stacca
  const [tocca, stacca] = C.indietro ? [0.32 * brio, -0.2] : [-0.3 * brio, 0.62];
  // la fase conta i passi: parte da −0.5, arriva a N+0.5; accelera e frena in un passo e mezzo
  const [da, fin] = [-0.5, N + 0.5];
  const acc = Math.min(0.75, (fin - da) / ritmo / 2);
  const dura = (fin - da) / ritmo + acc;
  const fase = (t: number): number => {
    const u = clamp(t - C.parte, 0, dura);
    if (u < acc) return da + (ritmo * u * u) / (2 * acc);
    if (u > dura - acc) return fin - (ritmo * (dura - u) ** 2) / (2 * acc);
    return da + ritmo * (u - acc / 2);
  };
  // il corpo: segue la fase, ma parte e si ferma morbido fra le sue ultime orme
  const corpo = (f: number): number => {
    const dolce = (x: number) => (x <= -0.5 ? 0 : x >= 0.5 ? x : ((x + 0.5) ** 2) / 2);
    return clamp(f < N / 2 ? dolce(f) : N - dolce(N - f), 0, N) * L;
  };
  const guarda = (s: number): number => {
    let y = via.at(s).yaw + (C.indietro ? Math.PI : 0);
    if (C.inizio !== undefined) y = versoVicino(C.inizio, y, morbido(s / (1.6 * L)));
    if (C.fine !== undefined) y = versoVicino(y, C.fine, morbido((s - via.lunga + 2 * L) / (2 * L)));
    return y;
  };
  /** l'orma k-esima, del piede `s` (+1 sinistro) */
  const orma = (k: number, s: number): { x: number; z: number; yaw: number } => {
    const q = clamp(k, 0, N) * L;
    const c = via.at(q);
    const y = guarda(q);
    const ferma = k <= 0 || k >= N ? 1 : 0;
    const largo = lerp(0.043, 0.064, ferma) * H;
    return { x: c.x + s * Math.cos(y) * largo, z: c.z - s * Math.sin(y) * largo, yaw: y + s * lerp(0.1, 0.3, ferma) };
  };
  // un'orma nel vuoto non si vede finché non si gira: meglio dirlo subito
  for (let k = 0; k <= N; k++) {
    const [a, b] = [via.at(k * L), orma(k, k % 2 ? -1 : 1)];
    if (Math.abs(S.quota(a.x, a.z) - S.quota(b.x, b.z)) > 0.5) throw new Error(`${P.id}: al passo ${k} mette il piede nel vuoto`);
    if (k && Math.abs(S.quota(b.x, b.z) - S.quota(orma(k - 1, k % 2 ? 1 : -1).x, orma(k - 1, k % 2 ? 1 : -1).z)) > 0.6 * H) throw new Error(`${P.id}: al passo ${k} il suolo fa un salto`);
  }
  /** quanto il suolo sale andando in una direzione */
  const sale = (x: number, z: number, y: number) => (S.quota(x + Math.sin(y) * 0.1, z + Math.cos(y) * 0.1) - S.quota(x - Math.sin(y) * 0.1, z - Math.cos(y) * 0.1)) / 0.2;

  /** La caviglia nel mondo, la punta e il verso, per il piede `s` alla fase f. */
  const piede = (f: number, s: number) => {
    // il sinistro prende le orme pari, il destro le dispari
    const pari = s > 0 ? 0 : 1;
    const k = 2 * Math.floor((f - pari + TIENE + 0.0) / 2) + pari;
    const w = f - k; // −0.6 … 1.4
    const [A, B] = [orma(k, s), orma(k + 2, s)];
    const fermo = clamp(k, 0, N) === clamp(k + 2, 0, N);
    const appoggia = (o: { x: number; z: number; yaw: number }, punta: number): V3 => {
      // il piede gira sulla palla se il tallone si alza, sul tallone se è la punta a stare su
      const perno = punta > 0 ? PALLA * H : -0.03 * H;
      const pend = Math.atan(sale(o.x, o.z, o.yaw));
      const R = dopo(giroY(o.yaw), giroX(punta - pend));
      const q = dopo(giroY(o.yaw), giroX(-pend));
      const g: V3 = piu([o.x, S.quota(o.x, o.z), o.z], gira(q, [0, 0, perno]));
      return piu(g, gira(R, [0, CAVIGLIA * H, -perno]));
    };
    const vivo = clamp(k, 0, N) !== clamp(k - 2, 0, N) ? 1 : 0;
    if (w <= TIENE || fermo) {
      const tacco = tocca * vivo * (1 - morbido((w + TIENE) / 0.22));
      const alza = fermo ? 0 : stacca * morbido((w - 0.16) / (TIENE - 0.16)) ** 1.5;
      const punta = tacco + alza;
      const pend = Math.atan(sale(A.x, A.z, A.yaw));
      return { a: appoggia(A, punta), punta: punta - pend, yaw: A.yaw, terra: 1 - clamp(Math.abs(alza) * 1.2) };
    }
    const u = (w - TIENE) / (2 - 2 * TIENE);
    const [a, b] = [appoggia(A, stacca), appoggia(B, tocca)];
    const e = morbido(u) * 0.75 + u * 0.25;
    const arco = Math.sin(Math.PI * u ** 0.85) * 0.055 * H * brio;
    const [x, z] = [lerp(a[0], b[0], e), lerp(a[2], b[2], e)];
    const p: V3 = [x, Math.max(lerp(a[1], b[1], e) + arco, S.quota(x, z) + (CAVIGLIA + 0.012 * Math.sin(Math.PI * u)) * H), z];
    const pa = Math.atan(sale(A.x, A.z, A.yaw));
    const pb = Math.atan(sale(B.x, B.z, B.yaw));
    return { a: p, punta: lerp(stacca - pa, tocca - pb, morbido(u * 1.15)), yaw: versoVicino(A.yaw, B.yaw, e), terra: 0 };
  };

  const at = (t: number): Andatura => {
    const f = fase(t);
    const s = corpo(f);
    const qui = via.at(s);
    const yaw = guarda(s);
    const ds = (corpo(fase(t + 0.03)) - corpo(fase(t - 0.03))) / 0.06;
    const va = clamp(ds / (ritmo * L));
    const [D, E] = [piede(f, 1), piede(f, -1)];
    // l'altezza del corpo: quella delle due orme, più vicina alla bassa
    const [ya, yb] = [D.a[1] - CAVIGLIA * H, E.a[1] - CAVIGLIA * H];
    const suo = S.quota(qui.x, qui.z);
    const y = Math.min(suo, lerp(Math.min(ya, yb), suo, 0.55));
    const o: V3 = [qui.x, y, qui.z];
    const R = giroY(-yaw);
    const loc = (p: V3): V3 => gira(R, meno(p, o));
    const piedi = [D, E].map((q): Piede => ({ a: loc(q.a), punta: q.punta, yaw: q.yaw - yaw })) as unknown as [Piede, Piede];
    // f intero: il corpo passa sopra il piede a terra (sinistro nei pari); a metà fra due orme sta nel punto più basso
    const onda = Math.cos(TAU * f);
    const lato = Math.cos(Math.PI * f);
    const avanza = (C.indietro ? -1 : 1) * Math.sin(Math.PI * f); // chi è avanti: >0 il sinistro sta andando indietro
    const salita = sale(qui.x, qui.z, yaw);
    // le gambe non si allungano: se il passo è largo il bacino scende
    const giuBase = 0.012 * H;
    const lunga = (0.42 * (P.misure.vita / 0.51) - CAVIGLIA) * H * 0.992;
    const anca = (P.misure.vita - 0) * H - (P.misure.vita - 0.42 * (P.misure.vita / 0.51)) * H;
    let giu = lerp(0.002 * H, giuBase - 0.011 * H * onda * brio, va);
    for (const [i, q] of piedi.entries()) {
      const d = Math.hypot(q.a[0] - (i ? -1 : 1) * 0.055 * H - 0.012 * H * lato * va, q.a[2]);
      const alto = Math.sqrt(Math.max(0, lunga * lunga - d * d)) + q.a[1];
      giu = Math.max(giu, anca - alto);
    }
    const gir = 0.13 * brio * va;
    const oscilla = 0.42 * brio * va;
    const braccia = ([1, -1] as const).map((b) => {
      // il braccio va col piede dell'altra parte
      const k = b * avanza;
      // il gomito arriva dopo la spalla
      const kg = b * Math.sin(Math.PI * f - 0.55);
      return { avanti: 0.03 + oscilla * (k > 0 ? k : 0.72 * k) , fuori: 0.17 + 0.03 * va, gomito: 0.24 + va * (0.14 + 0.3 * Math.max(0, kg)), dentro: 0.3, trascina: b * Math.cos(Math.PI * f) };
    }) as unknown as PosaPersona["braccia"];
    return {
      a: o,
      yaw,
      va,
      corre: [Math.sin(yaw) * ds * (C.indietro ? -1 : 1), Math.cos(yaw) * ds * (C.indietro ? -1 : 1)],
      posa: {
        giu,
        lato: 0.012 * H * lato * va,
        avanti: 0.012 * H * va,
        bacino: -gir * avanza,
        pende: 0.035 * lato * va * brio,
        piega: va * ((C.indietro ? -0.02 : 0.05) + 0.35 * clamp(salita, -0.15, 0.5)),
        torce: 1.75 * gir * avanza,
        inclina: -0.045 * lato * va * brio,
        testaYaw: -0.75 * gir * avanza,
        testaPitch: -0.03 * va + 0.018 * va * Math.cos(TAU * f + 0.9) - va * 0.25 * clamp(salita, -0.1, 0.4),
        testaRoll: 0.018 * lato * va,
        braccia,
        piedi,
      },
    };
  };
  return { dura, at };
}
