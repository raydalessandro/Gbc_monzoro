// motore/solido/persona/vivo.ts — una persona viva: cammina o sta, respira, sposta il peso, guarda, sbatte gli occhi, e la
// stoffa e i capelli rispondono all'aria. Puro: lo stesso secondo dà la stessa posa, in qualunque ordine si chieda.

import { batti, clamp, dado, lerp, TAU } from "../../numeri";
import { type Aria, soffio } from "../aria";
import { type V3, gira, giroY, meno } from "../vet";
import { type Andatura, type Cammino, type Suolo2, cammina } from "./passo";
import { type Gesto, conGesti } from "./gesti";
import type { Persona, PosaPersona, Viso } from "./posa";

export interface Sguardo {
  /** da quando */
  t: number;
  /** un punto del mondo da guardare; senza, davanti a sé */
  a?: V3 | ((t: number) => V3);
  /** quanto ci va anche la testa (1) e non solo gli occhi (0) */
  testa?: number;
  viso?: Viso;
}
export interface Vita {
  P: Persona;
  /** un cammino, o più d'uno (ognuno comincia dove finisce quello prima), o un posto dove stare */
  cammino: Cammino | readonly Cammino[] | { sta: readonly [number, number]; yaw: number };
  seme: number;
  mantella?: boolean;
  sguardi?: readonly Sguardo[];
  /** le mani che fanno qualcosa */
  gesti?: readonly Gesto[];
  /** quello che la scena mette in più, sopra il resto */
  gesto?: (t: number, w: Andatura) => Partial<PosaPersona>;
}
export interface Vivo {
  a: V3;
  yaw: number;
  posa: PosaPersona;
}

const liscia = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };
const angolo = (a: number) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;

/** Un rumore lento e morbido, −1…1. */
function lento(seme: number): (x: number) => number {
  const r = dado(seme);
  const V = Array.from({ length: 64 }, () => r() * 2 - 1);
  return (x) => { const i = Math.floor(x); const u = liscia(x - i); const g = (k: number) => V[((k % 64) + 64) % 64]; return lerp(g(i), g(i + 1), u); };
}
/** Una molla: quello che tira adesso si vede poco dopo, passa un po' oltre e torna. Pesi già sommati a 1. */
function molla(giri: number, smorza: number): { dt: number; w: number }[] {
  const n = 14;
  const lungo = 2.6 / smorza;
  const K = Array.from({ length: n }, (_, i) => { const dt = ((i + 0.5) / n) * lungo; return { dt, w: Math.exp(-smorza * dt) * Math.sin(giri * dt) }; });
  const s = K.reduce((a, k) => a + k.w, 0);
  return K.map((k) => ({ dt: k.dt, w: k.w / s }));
}
const PANNO = molla(4.2, 2.6);

export function vivi(V: Vita, A: Aria, S: Suolo2): (t: number) => Vivo {
  const { P, seme } = V;
  // coi gomiti in fuori la stoffa farebbe da tenda e il braccio la bucherebbe
  if (V.mantella && V.gesti?.some((g) => g.fa === "fianchi")) throw new Error(`${P.id}: con la mantella addosso le mani non vanno sui fianchi`);
  const H = P.misure.alto;
  const fermo = "sta" in V.cammino ? V.cammino : null;
  const strade = fermo ? [] : [V.cammino as Cammino | readonly Cammino[]].flat() as Cammino[];
  strade.forEach((c, i) => {
    const prima = strade[i - 1];
    if (!prima) return;
    const [a, b] = [prima.punti[prima.punti.length - 1], c.punti[0]];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.01 || c.parte < prima.parte + cammina(P, prima, S).dura) throw new Error(`${P.id}: il cammino ${i + 1} non comincia dove e quando è finito quello prima`);
  });
  const passi = strade.map((c) => ({ da: c.parte, at: cammina(P, c, S).at }));
  const base = (t: number): Andatura => {
    if (!fermo) { let i = 0; while (i + 1 < passi.length && passi[i + 1].da <= t) i++; return passi[i].at(t); }
    const [x, z] = fermo!.sta;
    const s = [1, -1].map((k): V3 => gira(giroY(fermo!.yaw), [k * 0.064 * H, 0, k * 0.01 * H]));
    const y = Math.min(...s.map((q) => S.quota(x + q[0], z + q[2])));
    const piedi = s.map((q, i) => ({ a: [(i ? -1 : 1) * 0.064 * H, S.quota(x + q[0], z + q[2]) - y + 0.072 * H, (i ? -1 : 1) * 0.01 * H] as V3, yaw: (i ? -1 : 1) * 0.3 }));
    return { a: [x, y, z], yaw: fermo!.yaw, va: 0, corre: [0, 0], posa: { piedi: piedi as unknown as PosaPersona["piedi"] } };
  };
  const r = dado(seme * 97 + 5);
  const [n1, n2, n3, n4] = [1, 2, 3, 4].map((k) => lento(seme * 31 + k));
  const fiato = 0.24 + 0.05 * r();
  // le ciglia: ogni due o cinque secondi, qualche volta due colpi vicini
  const occhi: number[] = [];
  for (let t = r() * 2.5 - 4; t < 400; t += 1.9 + 3.4 * r()) {
    occhi.push(t);
    if (r() < 0.16) occhi.push(t + 0.38);
  }
  const G = [...(V.sguardi ?? [])].sort((a, b) => a.t - b.t);

  const mira = (g: Sguardo | undefined, t: number, w: Andatura): [number, number] => {
    if (!g?.a) return [0, 0];
    const a = typeof g.a === "function" ? g.a(t) : g.a;
    const d = meno(a, [w.a[0], w.a[1] + (P.misure.mento + 0.09) * H, w.a[2]]);
    return [clamp(angolo(Math.atan2(d[0], d[2]) - w.yaw), -1.75, 1.75), clamp(-Math.atan2(d[1], Math.hypot(d[0], d[2])), -0.6, 0.6)];
  };

  return (t) => {
    const w = base(t);
    const sta = 1 - w.va;
    const p = w.posa;
    // lo sguardo: prima vanno gli occhi, poi la testa, e il busto segue di poco
    let k = -1;
    while (k + 1 < G.length && G[k + 1].t <= t) k++;
    const [ora, prima] = [G[k], G[k - 1]];
    const da = ora ? t - ora.t : 9;
    const [m0, m1] = [mira(prima, t, w), mira(ora, t, w)];
    const [q0, q1] = [prima?.testa ?? 0.8, ora?.testa ?? 0.8];
    const uo = liscia(da / 0.14);
    const quanto = Math.abs(m1[0] - m0[0]);
    const ut = liscia((da - 0.07) / (0.38 + 0.28 * quanto));
    const testa = [lerp(m0[0] * q0, m1[0] * q1, ut), lerp(m0[1] * q0, m1[1] * q1, ut)];
    const occhio = [lerp(m0[0], m1[0], uo) - testa[0], lerp(m0[1], m1[1], uo) - testa[1]];
    const busto = clamp(testa[0], -1.75, 1.75) * 0.22;
    // il peso passa da una gamba all'altra, piano, e ci resta
    const peso = clamp(n1(t / 4.3) * 1.9, -1, 1) * sta;
    const viso: Viso = { ...(prima?.viso ?? {}) };
    for (const c of ["bocca", "sorriso", "felice", "cruccio", "strizza"] as const) {
      const [a, b] = [prima?.viso?.[c] ?? 0, ora?.viso?.[c] ?? 0];
      viso[c] = lerp(a, b, liscia(da / 0.3));
    }
    const [c0, c1] = [prima?.viso?.ciglio ?? [0, 0], ora?.viso?.ciglio ?? [0, 0]];
    viso.ciglio = [lerp(c0[0], c1[0], liscia(da / 0.22)), lerp(c0[1], c1[1], liscia(da / 0.22))];
    viso.gx = clamp(occhio[0] / 0.55 + 0.07 * Math.round(n3(t * 0.9) * 1.4), -1, 1);
    viso.gy = clamp(occhio[1] / 0.4 + 0.05 * Math.round(n4(t * 0.8) * 1.4), -1, 1);
    // quando lo sguardo salta lontano, le palpebre lo accompagnano
    const salto = quanto > 0.5 && ora ? [ora.t - 0.02] : [];
    viso.chiuso = Math.max(ora?.viso?.chiuso ?? 0, batti(t, occhi.filter((o) => Math.abs(o - t) < 1).concat(salto)));

    // l'aria addosso: quella vera del posto, meno la propria corsa, passata per la molla della stoffa
    let [ax, az] = [0, 0];
    for (const h of PANNO) {
      const q = base(t - h.dt);
      const v = soffio(A, q.a[0], q.a[2], t - h.dt);
      ax += h.w * (v[0] - 0.55 * q.corre[0]);
      az += h.w * (v[2] - 0.55 * q.corre[1]);
    }
    const s = gira(giroY(-w.yaw), [ax, 0, az]);
    const forte = Math.hypot(s[0], s[2]);
    const tetto = forte > 1.25 ? 1.25 / forte : 1;
    const respiro = Math.sin(TAU * fiato * t + seme);
    const passo = p.piedi;
    const braccia = ([0, 1] as const).map((i) => {
      const b = p.braccia?.[i] ?? { avanti: 0.05, fuori: 0.17, gomito: 0.26, dentro: 0.3 };
      const l = i ? -1 : 1;
      const riposo = V.mantella ? { avanti: 0.1, gomito: 0.42, fuori: 0.2 } : { avanti: 0.04, gomito: 0.3, fuori: 0.16 };
      return {
        ...b,
        avanti: lerp((b.avanti ?? 0) * (V.mantella ? 0.55 : 1) + (V.mantella ? 0.12 : 0), riposo.avanti + 0.05 * n2(t / 3.1 + i * 9), sta),
        gomito: lerp((b.gomito ?? 0) + (V.mantella ? 0.12 : 0), riposo.gomito + 0.07 * n3(t / 3.7 + i * 5), sta),
        fuori: lerp(b.fuori ?? 0.17, riposo.fuori + 0.03 * l * peso, sta),
        dentro: 0.3,
        // il polso resta indietro rispetto al braccio che oscilla
        polso: -0.55 * (b.trascina ?? 0) * w.va + 0.1 * n1(t / 4.1 + i * 7) * sta,
        pugno: lerp(0.34, 0.26 + 0.1 * n4(t / 5 + i * 3), sta),
      };
    }) as unknown as PosaPersona["braccia"];
    const posa: PosaPersona = {
      ...p,
      piedi: passo,
      braccia,
      giu: (p.giu ?? 0) + sta * 0.003 * H * Math.abs(peso),
      lato: (p.lato ?? 0) + 0.02 * H * peso,
      pende: (p.pende ?? 0) + 0.055 * peso,
      bacino: (p.bacino ?? 0) + 0.05 * sta * n2(t / 5.1) + busto * 0.25 * sta,
      inclina: (p.inclina ?? 0) - 0.06 * peso,
      torce: (p.torce ?? 0) + busto,
      piega: (p.piega ?? 0) + 0.015 * sta * respiro * 0.3 + 0.02 * sta,
      testaYaw: (p.testaYaw ?? 0) + testa[0] - busto * (1 + 0.25 * sta) + 0.03 * n4(t / 2.3),
      testaPitch: (p.testaPitch ?? 0) + testa[1] - (p.piega ?? 0) * 0.7 + 0.025 * n3(t / 2.9),
      testaRoll: (p.testaRoll ?? 0) + 0.05 * n1(t / 3.3 + 7) * (0.4 + 0.6 * sta) - 0.1 * testa[0] * 0.5,
      resp: respiro * (0.8 + 0.5 * w.va),
      viso,
      mantella: V.mantella ? { spinta: [s[0] * tetto, s[2] * tetto], onda: t * 0.55 + seme } : null,
      vento: [s[0] * tetto, s[2] * tetto],
      onda: t * 0.55 + seme,
    };
    const tutta = { ...posa, ...(V.gesto?.(t, w) ?? {}) };
    return { a: w.a, yaw: w.yaw, posa: V.gesti ? conGesti(P, tutta, V.gesti, t, (q) => gira(giroY(-w.yaw), meno(q, w.a))) : tutta };
  };
}
