// movimenti/gruppo.ts — un gruppo che va da un posto a un altro, detto con pochi dati: chi, come va, da dove a dove, a che velocità, chi guarda chi. Puro.
//
//   const G = gruppo(CICLABILE, { da: "lampione", a: "slargo", parte: -2, battute: BATTUTE, chi: [
//     { chi: "ragazza_felpa", fa: "cammina", lato: 0.4 }, { chi: "illpolli", fa: "pedala", avanti: 0.5, lato: -0.8 }, { chi: "gallo", fa: "zampetta", avanti: -1 },
//   ], guarda: [[2, "ragazza_felpa", "illpolli"]] });
//   monta({ luogo: CICLABILE, ...G.scena, inquadra: [[0, G.segue(RIPRESE.fianco), G.ombre({ attorno: [0, 0.9, 0], raggio: 2.6 })]] });

import { clamp, lerp } from "../motore/numeri";
import type { Viso } from "../motore/solido/persona/posa";
import type { Ripresa } from "../motore/solido/quadro";
import type { V3 } from "../motore/solido/vet";
import { GALLO, gallo } from "../bestie/gallo";
import { type Tappa, becco, recita } from "../bestie/gallo_recita";
import { bici } from "../cose/bici";
import { type Battuta, pose } from "../grammatica";
import type { Luogo, Ombre } from "../luoghi/luogo";
import { ILLPOLLI } from "../persone/illpolli";
import { RAGAZZA, SIGNORE } from "../persone/prime_due";
import type { Attore, Comparsa, Scena } from "../scene/palco";
import { cammino, svogliata } from "./cammina";
import { inBici, pedala } from "./pedala";
import { type P2, type Strada, SVOGLIATI, accompagna, ombreCon, strada } from "./strada";
import { type Corsetta, zampetta } from "./zampetta";

const PERSONE = { [SIGNORE.id]: { P: SIGNORE, seme: 5 }, [RAGAZZA.id]: { P: RAGAZZA, seme: 22 }, [ILLPOLLI.id]: { P: ILLPOLLI, seme: 14 } } as const;
export interface Uno {
  /** "signore_barba", "ragazza_felpa", "illpolli" o "gallo" */
  chi: string;
  /** in bici ci va solo illpolli (la bici è sua), zampetta solo il gallo */
  fa: "cammina" | "pedala" | "zampetta";
  /** dove sta nel gruppo (metri): più avanti (+) o indietro, e di lato (+ alla sinistra di chi cammina) */
  avanti?: number;
  lato?: number;
  /** la faccia che fa */
  viso?: (t: number) => Viso;
  /** solo il gallo: le sue corsette, se non va col gruppo, e le pose grosse (gallo_recita.ts) */
  corsette?: readonly Corsetta[];
  tappe?: readonly Tappa[];
  fermo?: readonly (readonly [number, number])[];
}
/** Chi guarda chi, da quel secondo: un nome, "avanti" o "terra". */
export type Sguardo = readonly [t: number, chi: string, verso: string];
export interface Spostamento {
  /** il nome di un posto del luogo, o un punto [x, z] */
  da: string | P2;
  a: string | P2;
  /** quando partono: negativo se la scena comincia che stanno già andando */
  parte?: number;
  /** metri al secondo, uguale per tutti */
  velocita?: number;
  chi: readonly Uno[];
  guarda?: readonly Sguardo[];
  battute?: readonly Battuta[];
  /** quanto dura la scena (secondi) */
  dura?: number;
}
export interface Gruppo {
  strada: Strada;
  /** da mettere nella scena così com'è */
  scena: Pick<Scena, "attori" | "comparse" | "corre" | "mosse" | "battute">;
  /** una ripresa detta nello spazio del gruppo (x la loro sinistra, z avanti), che li accompagna */
  segue: (r: Ripresa) => (t: number) => Ripresa;
  ombre: (o: Ombre) => (t: number) => Ombre;
  /** la stessa cosa, ma stando con uno solo: se lui si ferma si ferma anche la camera, morbida */
  con: (chi: string) => { segue: (r: Ripresa) => (t: number) => Ripresa; ombre: (o: Ombre) => (t: number) => Ombre };
}

const punto = (L: Luogo, p: string | P2): P2 => {
  if (typeof p !== "string") return p;
  const q = L.posti?.[p];
  if (!q) throw new Error(`Qui non c'è nessun posto che si chiama "${p}". Ci sono: ${Object.keys(L.posti ?? {}).join(", ")}.`);
  return [q.x, q.z];
};

export function gruppo(L: Luogo, { da, a, parte = 0, velocita = SVOGLIATI, chi, guarda = [], battute = [], dura = 60 }: Spostamento): Gruppo {
  const S = strada({ da: punto(L, da), a: punto(L, a), parte, velocita });
  const bestia = chi.find((c) => c.fa === "zampetta");
  const Z = bestia && zampetta(S, bestia.corsette ?? [{ parte, metri: S.lunga, velocita }], { avanti: bestia.avanti, lato: bestia.lato, dura });
  for (const c of chi) {
    if ((c.fa === "zampetta") !== (c.chi === GALLO.id)) throw new Error(`${c.chi}: zampettare lo fa il gallo, e il gallo sa fare solo quello.`);
    if (c.fa === "pedala" && c.chi !== ILLPOLLI.id) throw new Error(`${c.chi}: la bici è di illpolli, la guida solo lui.`);
    if (c.fa !== "zampetta" && !PERSONE[c.chi]) throw new Error(`Non conosco nessuno che si chiama "${c.chi}". Ci sono: ${Object.keys(PERSONE).join(", ")}, ${GALLO.id}.`);
  }
  /** dove sta uno nel gruppo, e quanto è alta la sua faccia */
  const sta = (id: string, t: number): readonly [avanti: number, lato: number, alto: number] | null => {
    const c = chi.find((q) => q.chi === id);
    if (!c) return null;
    return [(c.avanti ?? 0) + (c === bestia ? Z!.metri(t) - S.metri(t) : 0), c.lato ?? 0, c === bestia ? 0.55 : c.fa === "pedala" ? 1.42 : 1.6];
  };
  const verso = (io: string, chi_: string, t: number): { yaw: number; pitch: number } => {
    if (chi_ === "terra") return { yaw: 0.05, pitch: 0.2 };
    const [A, B] = [sta(io, t)!, sta(chi_, t)];
    if (!B) { if (chi_ !== "avanti") throw new Error(`${io} guarda "${chi_}", che nel gruppo non c'è.`); return { yaw: 0, pitch: 0 }; }
    const [z, x] = [B[0] - A[0], B[1] - A[1]];
    return { yaw: clamp(Math.atan2(x, z), -1.5, 1.5), pitch: clamp(Math.atan2(A[2] - B[2], Math.hypot(x, z)), -0.3, 0.75) };
  };
  /** la testa va verso chi si guarda; l'ultimo pezzo lo fanno gli occhi */
  const testa = (io: string) => {
    const G = [[-99, io, "avanti"] as Sguardo, ...guarda.filter(([, q]) => q === io)].sort((p, q) => p[0] - q[0]);
    return (t: number) => {
      let i = 0;
      while (i + 1 < G.length && G[i + 1][0] <= t) i++;
      const u = i ? pose([[0, { u: 0 }], [G[i][0], { u: 1 }]], t).u : 1;
      const [p, q] = [verso(io, G[Math.max(0, i - 1)][2], t), verso(io, G[i][2], t)];
      return { yaw: lerp(p.yaw, q.yaw, u), pitch: lerp(p.pitch, q.pitch, u) };
    };
  };
  const attori = chi.filter((c) => c.fa !== "zampetta").map((c): Attore => {
    const { P, seme } = PERSONE[c.chi];
    const g = testa(c.chi);
    const T = (t: number) => { const q = g(t); return { yaw: clamp(q.yaw * 0.72, -0.95, 0.95), pitch: q.pitch * 0.6 }; };
    const viso = (t: number): Viso => { const q = g(t); const V = c.viso?.(t) ?? {}; return { ...V, gx: clamp(q.yaw * 0.62 + (V.gx ?? 0), -1, 1), gy: clamp(-q.pitch * 0.8 + (V.gy ?? 0), -1, 1) }; };
    if (c.fa === "cammina") return { P, seme, x: 0, cammino: cammino(P, S, parte, c.avanti, c.lato), posa: svogliata(P, T), viso };
    const va = pedala(S, c.avanti, c.lato);
    return { P, seme, x: 0, dove: (t) => va(t).dove, posa: (t) => inBici(va(t), T(t)), viso };
  });
  const comparse: Comparsa[] = chi.filter((c) => c.fa === "pedala").map((c) => {
    const va = pedala(S, c.avanti, c.lato);
    return { x: 0, dove: (t) => va(t).dove, disegna: (m, t) => { bici(m, va(t).bici); return [[0, 0, 0.57, 0.14], [0, 0, -0.55, 0.14]]; } };
  });
  let mosse: number[] = guarda.map(([t]) => t);
  if (bestia && Z) {
    const R = recita({ chi: GALLO.id, battute, seme: 12, dura, tappe: bestia.tappe ?? [[0, {}]], fermo: bestia.fermo });
    const B = becco(battute, GALLO.id);
    comparse.push({ id: GALLO.id, x: 0, dove: Z.dove, disegna: (m, t) => { gallo(m, { ...Z.posa(t, R.posa(t)), bocca: B(t) }); return [[0, 0, 0.02, 0.09]]; } });
    mosse = [...mosse, ...R.mosse];
  }
  return {
    strada: S,
    scena: { attori, comparse, battute, mosse, corre: [[Math.max(0, parte), Math.min(dura, S.arriva + 0.5)]] },
    segue: (r) => accompagna(S, r),
    ombre: (o) => ombreCon(S, o),
    con: (id) => {
      const io = chi.find((c) => c.chi === id);
      const metri = (t: number) => (io && io === bestia ? Z!.metri(t) : S.metri(t));
      // la camera non inchioda: la media di un secondo attorno
      const morbida: Strada = { ...S, metri: (t) => { let s = 0; for (let k = -10; k <= 10; k++) s += metri(t + k * 0.05) * (1 + Math.cos((Math.PI * k) / 11)); return s / 22; } };
      const via = (p: V3): V3 => [p[0] + (io?.lato ?? 0), p[1], p[2] + (io?.avanti ?? 0)];
      return { segue: (r) => accompagna(morbida, { ...r, da: via(r.da), a: via(r.a) }), ombre: (o) => ombreCon(morbida, { ...o, attorno: via(o.attorno) }) };
    },
  };
}
