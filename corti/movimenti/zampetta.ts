// movimenti/zampetta.ts — il gallo che va: passettini fitti, una zampa piantata finché il corpo le passa sopra, la testa che si ferma
// a ogni passo e poi scatta avanti. Se deve recuperare corre, basso e col collo teso. Puro: i passi si contano una volta, poi si leggono.

import { clamp, lerp, TAU } from "../motore/numeri";
import type { PassoZampa, PosaGallo } from "../bestie/gallo";
import type { Dove } from "../scene/palco";
import type { Strada } from "./strada";

/** Una corsetta: quando comincia, quanti metri fa, a che velocità. Fra una e l'altra sta fermo. */
export interface Corsetta { parte: number; metri: number; velocita: number }
/** Quanto ci mette a prendere e perdere velocità: niente, è un gallo. */
const SCATTA = 0.16;
/** Quanto una zampa va avanti e indietro rispetto al corpo (metri). Più in là non arriva. */
const APERTA = 0.082;
const DT = 1 / 240;

interface Zampa { a: number; vola: boolean; u: number; da: number; scesa: boolean }
interface Istante { s: number; v: number; giro: number; z: readonly [PassoZampa, PassoZampa] }
/** Quanta parte del giro la zampa resta a terra: camminando più di metà, correndo un terzo. */
const terra = (v: number) => lerp(0.6, 0.34, clamp((v - 0.4) / 1.6));

function conta(C: readonly Corsetta[], dura: number): Istante[] {
  const L = [...C].sort((a, b) => a.parte - b.parte);
  const metri = (t: number) => L.reduce((s, c) => {
    const d = c.metri / c.velocita + SCATTA;
    const u = clamp(t - c.parte, 0, d);
    return s + (u < SCATTA ? (c.velocita * u * u) / (2 * SCATTA) : u > d - SCATTA ? c.metri - (c.velocita * (d - u) ** 2) / (2 * SCATTA) : c.velocita * (u - SCATTA / 2));
  }, 0);
  const da = Math.min(0, ...L.map((c) => c.parte));
  const Z: [Zampa, Zampa] = [{ a: 0.02, vola: false, u: 0, da: 0, scesa: false }, { a: -0.02, vola: false, u: 0, da: 0, scesa: false }];
  const F: Istante[] = [];
  let giro = 0.3;
  for (let i = 0; i * DT <= dura - da; i++) {
    const t = da + i * DT;
    const s = metri(t);
    const v = (metri(t + DT) - s) / DT;
    const D = terra(v);
    giro += (v * DT * D) / (2 * APERTA);
    const z = Z.map((q, k): PassoZampa => {
      const x = (((giro + k * 0.5) % 1) + 1) % 1;
      if (x < D) { q.scesa = false; if (q.vola) { q.vola = false; q.a = s + lerp(0.01, APERTA, clamp(v / 0.4)); } }
      else if (!q.vola && !q.scesa) { q.vola = true; q.u = 0; q.da = q.a - s; }
      if (q.vola) {
        // se si ferma con la zampa per aria, la posa subito
        q.u = Math.max(q.u, v > 0.05 ? (x - D) / (1 - D) : q.u + DT / 0.13);
        const [avanti, u] = [lerp(0.01 - 0.03 * k, APERTA, clamp(v / 0.4)), clamp(q.u)];
        if (u >= 1) { q.vola = false; q.scesa = true; q.a = s + avanti; }
        else return { avanti: lerp(q.da, avanti, u * u * (3 - 2 * u)), alta: (0.045 + 0.02 * clamp(v - 0.6)) * Math.sin(Math.PI * u ** 0.8), raccolte: Math.sin(Math.PI * u) ** 0.7 };
      }
      return { avanti: q.a - s, alta: 0, raccolte: 0 };
    }) as unknown as [PassoZampa, PassoZampa];
    F.push({ s, v, giro, z });
  }
  return F;
}

export interface Zampettata { dove: (t: number) => Dove; /** aggiunge alla posa del gallo (quella di recita, o ferma) le zampe, la testa che va a scatti, il corpo che dondola */ posa: (t: number, P?: PosaGallo) => PosaGallo; metri: (t: number) => number }
/** `S` dà da dove parte e da che parte va; quanto e quando corre lo dicono le corsette. */
export function zampetta(S: Strada, corsette: readonly Corsetta[], { avanti = 0, lato = 0, dura = 60 } = {}): Zampettata {
  const da = Math.min(0, ...corsette.map((c) => c.parte));
  const F = conta(corsette, dura);
  const at = (t: number): Istante => F[Math.round(clamp((t - da) / DT, 0, F.length - 1))];
  return {
    metri: (t) => at(t).s,
    dove: (t) => {
      const q = at(t);
      const va = clamp(q.v / 0.5);
      const [x, z] = S.punto(q.s, avanti, lato);
      // pende sulla zampa che sta a terra
      return { x, z, yaw: S.yaw + 0.04 * va * Math.sin(TAU * q.giro), pende: 0.075 * va * Math.sin(TAU * (q.giro + 0.1)) };
    },
    posa: (t, P = {}) => {
      const { v, giro, z } = at(t);
      const va = clamp(v / 0.5);
      const corre = clamp((v - 1.1) / 0.8);
      // la testa: ferma nel mondo mentre il corpo le va sotto, poi scatta avanti
      const x = (giro * 2) % 1;
      const mezzo = (APERTA / terra(v)) * 0.6;
      const testa = (x < 0.62 ? lerp(mezzo, -mezzo, x / 0.62) : lerp(-mezzo, mezzo, (1 - Math.cos((Math.PI * (x - 0.62)) / 0.38)) / 2)) * va * (1 - 0.8 * corre);
      const [tx, ty, tz] = P.testa ?? [0, 0, 0];
      return { ...P, passi: z, testa: [tx, ty - 0.05 * corre, tz + testa + 0.05 * corre], corpo: (P.corpo ?? 0) + 0.05 * va + 0.2 * corre, giu: Math.max(P.giu ?? 0, 0.012) + va * (0.012 + 0.006 * Math.cos(2 * TAU * giro)) + 0.012 * corre };
    },
  };
}
