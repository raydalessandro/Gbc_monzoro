// bestie/gallo_recita.ts — come recita il gallo: sfacciato, parla tantissimo, e sulla frase finale si ferma di colpo. Puro.
//
// Il becco e la testa seguono le parole scritte, quindi un discorso lungo non si ripete mai uguale. Chi fa il corto dà le battute
// e le pose grosse (`Tappa`: petto in fuori, ali, giri); gli scattini, i colpi di testa sulle parole e le palpebre vengono da soli.
// Le persone si muovono morbide, lui no: gli scatti sono i suoi.

import { batti, clamp, dado, lerp, rampa } from "../motore/numeri";
import { type V3, piu, tra } from "../motore/solido/vet";
import { type Battuta, CIFRE, daVoce } from "../grammatica";
import type { PosaGallo } from "./gallo";

/** Una posa tenuta: quando ci arriva, e com'è. Lui non ci scivola: ci scatta. */
export type Tappa = readonly [t: number, posa: PosaGallo];
/** Dove va a mettersi: quando parte, quanto si sposta dal suo posto (metri), da che parte si gira (radianti). */
export type Passo = readonly [t: number, dove: { x?: number; z?: number; yaw?: number }];
/** Quanto durano uno scatto della testa e un quarto di giro coi piedi (secondi). */
const [SCATTO, GIRO] = [0.075, 0.34];

// ------------------------------------------------------------------ le parole --
const APRE: Record<string, number> = { a: 0.95, à: 1, e: 0.62, è: 0.8, é: 0.62, o: 0.66, ò: 0.8, i: 0.34, ì: 0.45, u: 0.3, ù: 0.4 };
const peso = (c: string): number => (APRE[c] ? 1 : /[.!?]/.test(c) ? 3.4 : /[,:;]/.test(c) ? 2.6 : c === " " ? 0.35 : 0.55);
interface Lettera { t: number; apre: number }
interface Parola { t: number; testo: string; dopo: string }
/** Con la voce registrata le parole cadono dove si sente parlare, non nelle pause: da 0–1 del testo al secondo della battuta. */
function dove(b: Battuta): (u: number) => number {
  if (!b.bocca) return (u) => b.dura * u;
  const S = [0];
  for (const c of b.bocca) S.push(S[S.length - 1] + (c > "1" ? 1 : 0));
  const tutto = S[S.length - 1];
  return (u) => { const q = u * tutto; const i = Math.max(1, S.findIndex((s) => s >= q)); return Math.min(b.dura, (i - 1 + (q - S[i - 1]) / Math.max(1, S[i] - S[i - 1])) / CIFRE); };
}
/** Il tempo di ogni lettera e di ogni parola dentro la battuta: le vocali durano, le virgole si sentono. */
function dizione(b: Battuta): { lettere: Lettera[]; parole: Parola[] } {
  const C = [...b.testo.toLowerCase().replace(/[.!?]+$/, "")];
  const pesa = b.bocca ? (c: string) => (/[.!?,:;]/.test(c) ? 0.1 : peso(c)) : peso;
  const tutto = C.reduce((a, c) => a + pesa(c), 0);
  const quando = dove(b);
  const r = dado(Math.round(b.t * 100) + C.length);
  const lettere: Lettera[] = [{ t: b.t, apre: 0 }];
  const parole: Parola[] = [];
  let [x, forza, prima] = [0, 1, " "];
  for (const [i, c] of C.entries()) {
    const t = b.t + quando((x + pesa(c) / 2) / tutto);
    if (/[\s,.:;]/.test(prima) && /[^\s,.:;]/.test(c)) {
      const coda = C.slice(i).join("");
      const testo = coda.match(/^[^\s,.:;]+/)![0];
      parole.push({ t: b.t + quando(x / tutto), testo, dopo: coda[testo.length] ?? "" });
      forza = 0.72 + 0.28 * r();
    }
    lettere.push({ t, apre: (APRE[c] ?? (/[pbm,.:;]/.test(c) ? 0 : 0.14)) * forza });
    [x, prima] = [x + pesa(c), c];
  }
  lettere.push({ t: b.t + b.dura, apre: 0 });
  return { lettere, parole };
}
/** Quanto è aperto il becco: segue le vocali, si chiude su p, b, m e nelle pause. */
export function becco(B: readonly Battuta[], chi: string): (t: number) => number {
  const mie = B.filter((b) => b.chi === chi).map((b) => ({ b, L: dizione(b).lettere }));
  const nudo = (L: readonly Lettera[], t: number): number => { const i = L.findIndex((l) => l.t > t); return i <= 0 ? 0 : lerp(L[i - 1].apre, L[i].apre, (t - L[i - 1].t) / Math.max(1e-6, L[i].t - L[i - 1].t)); };
  return (t) => {
    const m = mie.find(({ b }) => t >= b.t && t < b.t + b.dura);
    if (m?.b.bocca) return daVoce(m.b.bocca, t - m.b.t);
    // un becco non fa in tempo a dire ogni lettera: si vede la sillaba
    return m ? [-0.035, 0, 0.035].reduce((a, d) => a + nudo(m.L, t + d), 0) / 3 : 0;
  };
}

// ------------------------------------------------------------------ il corpo --
interface Tic { t: number; yaw: number; pitch: number; roll: number; z: number }
export interface Recita {
  tappe: readonly Tappa[];
  battute: readonly Battuta[];
  chi: string;
  seme: number;
  dura?: number;
  passi?: readonly Passo[];
  /** da quando a quando non muove più niente, nemmeno le palpebre: la frase finale e la faccia dopo */
  fermo?: readonly (readonly [number, number])[];
  sonni?: readonly Sonno[];
}
/** Dorme da `da` ad `a`: le palpebre ci mettono `lento` secondi a scendere, il respiro si allunga. Da `sbircia` apre un occhio solo. */
export interface Sonno { da: number; a: number; lento: number; sbircia?: number }
const alla = <X extends { t: number }>(L: readonly X[], t: number) => { let i = 0; while (i + 1 < L.length && L[i + 1].t <= t) i++; return [L[Math.max(0, i - 1)], L[i]] as const; };

export function recita({ tappe, battute, chi, seme, dura = 60, passi = [], fermo = [], sonni = [] }: Recita): { posa: (t: number) => PosaGallo; dove: (t: number) => { x: number; z: number; yaw: number }; mosse: number[] } {
  const r = dado(seme);
  /** quanto dorme: 0 sveglio … 1 profondo; e quanto ha aperto l'occhio con cui sbircia */
  const dorme = (t: number) => sonni.reduce((s, q) => Math.max(s, rampa(t, q.da, q.da + q.lento) * (1 - rampa(t, q.a, q.a + 0.3))), 0);
  const sbircia = (t: number) => sonni.reduce((s, q) => Math.max(s, q.sbircia !== undefined && t < q.a + 0.3 ? rampa(t, q.sbircia, q.sbircia + 0.45) : 0), 0);
  const zitto = (t: number) => fermo.some(([a, b]) => t >= a - 0.01 && t < b) || sonni.some((q) => t >= q.da + q.lento * 0.4 && t < q.a);
  const mie = battute.filter((b) => b.chi === chi);
  const parla = (t: number) => mie.some((b) => t >= b.t - 0.15 && t < b.t + b.dura + 0.1);
  let tic: Tic[] = [{ t: -1, yaw: 0, pitch: 0, roll: 0, z: 0 }];
  // da zitto: gli scattini a caso di ogni gallina
  for (let t = 0.5 * r(); t < dura; t += [0.22, 0.45, 0.9, 1.5][Math.floor(r() * 4)] + 0.3 * r()) if (!parla(t)) tic.push({ t, yaw: (r() - 0.5) * 0.3, pitch: (r() - 0.5) * 0.16, roll: (r() - 0.5) * 0.24, z: (r() - 0.5) * 0.014 });
  // quando parla: un colpo in avanti sulle parole che pesano, e a ogni virgola cambia occhio
  let lato = 1;
  for (const b of mie) {
    let ultimo = -1;
    for (const p of dizione(b).parole) {
      if (p.testo.length > 3 && p.t - ultimo > 0.34) {
        const k = 0.7 + 0.6 * r();
        tic.push({ t: p.t, yaw: lato * 0.1 * k, pitch: 0.13 * k, roll: lato * 0.05, z: 0.016 * k }, { t: p.t + 0.15, yaw: lato * 0.12, pitch: -0.03, roll: lato * 0.09, z: -0.004 });
        ultimo = p.t;
      }
      if (/[,:;.]/.test(p.dopo)) lato = -lato;
    }
  }
  tic = tic.filter((x) => !zitto(x.t)).concat([...fermo.map(([t]) => t), ...sonni.map((q) => q.da + q.lento * 0.4)].map((t) => ({ t, yaw: 0, pitch: 0, roll: 0, z: 0 }))).sort((a, b) => a.t - b.t);
  const ciglia: number[] = [];
  for (let t = 1 + r(); t < dura; t += 1.6 + 2.6 * r()) if (!zitto(t) && !zitto(t + 0.25)) ciglia.push(t);

  const T = tappe.map(([t, posa]) => ({ t, posa }));
  const W = [{ t: -9, x: 0, z: 0, yaw: 0 }, ...passi.map(([t, d]) => ({ t, x: d.x ?? 0, z: d.z ?? 0, yaw: d.yaw ?? 0 }))];
  const u = (t: number, da: number, d = SCATTO) => clamp((t - da) / d);
  const dove = (t: number) => { const [a, b] = alla(W, t); const k = rampa(t, b.t, b.t + GIRO); return { x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), yaw: lerp(a.yaw, b.yaw, k) }; };
  const nudo = (t: number) => {
    const [a, b] = alla(tic, t);
    const [p, q] = alla(T, t);
    const [w, z] = [u(t, b.t), u(t, q.t)];
    const n = (k: "yaw" | "pitch" | "roll" | "corpo" | "giu" | "apre" | "gx" | "gy", d = z) => lerp(p.posa[k] ?? 0, q.posa[k] ?? 0, d);
    const v = (x: PosaGallo): V3 => x.testa ?? [0, 0, 0];
    const lento = u(t, q.t, 0.17);
    const due = (k: "zampe" | "ali", i: 0 | 1) => lerp(p.posa[k]?.[i] ?? 0, q.posa[k]?.[i] ?? 0, lento);
    // quando si gira la testa resta dov'era, poi arriva prima del corpo
    const [da, a_] = alla(W, t);
    const k = clamp((t - a_.t) / GIRO);
    const testaVa = k < 1 ? lerp(da.yaw, a_.yaw, clamp((k - 0.25) / 0.25)) - dove(t).yaw : 0;
    const passo = k > 0 && k < 1 ? Math.sin(Math.PI * k * 2) : 0;
    return {
      yaw: n("yaw") + lerp(a.yaw, b.yaw, w) + testaVa, pitch: n("pitch") + lerp(a.pitch, b.pitch, w), roll: n("roll") + lerp(a.roll, b.roll, w),
      testa: piu(tra(v(p.posa), v(q.posa), z), [0, 0, lerp(a.z, b.z, w)]),
      corpo: n("corpo", lento), giu: n("giu", lento), gonfia: lerp(p.posa.gonfia ?? 0, q.posa.gonfia ?? 0, u(t, q.t, 0.3)),
      apre: n("apre"), gx: n("gx"), gy: n("gy"), ali: [due("ali", 0), due("ali", 1)] as const,
      zampe: [Math.max(due("zampe", 0), passo), Math.max(due("zampe", 1), -passo)] as const,
    };
  };
  return {
    dove,
    mosse: [...T.map((x) => x.t), ...tic.map((x) => x.t), ...passi.map(([t]) => t), ...sonni.flatMap((q) => [q.a, ...(q.sbircia === undefined ? [] : [q.sbircia]), ...Array.from({ length: Math.ceil(q.lento * 2) }, (_, i) => q.da + i / 2)])].filter((t) => t > 0),
    posa: (t) => {
      const x = nudo(t);
      // la carne molle resta indietro e dondola
      let dondola = 0;
      for (let i = 1; i <= 10; i++) { const d = i * 0.045; const [g, h] = [nudo(t - d), nudo(t - d - 0.045)]; dondola += (g.yaw - h.yaw + 0.8 * (g.roll - h.roll) + 0.5 * (g.pitch - h.pitch)) * Math.cos(d * 17) * Math.exp(-d * 5.5); }
      const s = dorme(t);
      const batte = batti(t * 1.7, ciglia.map((c) => c * 1.7));
      const giu = Math.max(batte, s);
      const testa = s * (1 - 0.35 * sbircia(t));
      return {
        ...x, dondola: -clamp(dondola, -0.6, 0.6), chiuso: s ? [giu, Math.max(batte, s * (1 - 0.8 * sbircia(t)))] : giu,
        // la testa gli cala nel petto, le penne si gonfiano, e il respiro diventa quello di uno che dorme
        pitch: x.pitch + 0.34 * testa, roll: x.roll + 0.1 * testa, testa: piu(x.testa, [0, -0.028 * s, -0.012 * s]), gonfia: lerp(x.gonfia, 0.55 + 0.35 * Math.sin(t * 1.9), s), giu: x.giu + 0.03 * s,
        resp: lerp(Math.sin(t * 3.4), 1.7 * Math.sin(t * 1.9), s),
      };
    },
  };
}
