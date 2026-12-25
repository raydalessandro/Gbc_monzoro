// copione/cammino.ts — una scena in cui vanno: chi cammina, chi pedala, il gallo che zampetta, e la camera che li accompagna. Puro.
//
// Qui dentro lo spazio è quello del gruppo: x la loro sinistra (la strada, da dove si guarda), z avanti. Il gruppo va dritto lungo la pista.


import type { Dita, PosaPersona } from "../motore/solido/persona/posa";
import type { Andatura } from "../motore/solido/persona/passo";
import { type Arto, type Scheletro, scheletro } from "../motore/solido/persona/scheletro";
import type { Ripresa } from "../motore/solido/quadro";
import { type V3, giroY, meno, per, scalare, unita } from "../motore/solido/vet";
import { PASSA, pose } from "../grammatica";
import type { Ombre } from "../luoghi/luogo";
import { cammino, svogliata } from "../movimenti/cammina";
import { pedala } from "../movimenti/pedala";
import { AVVIO, SVOGLIATI, type Strada, accompagna, ombreCon, strada } from "../movimenti/strada";
import { type Corsetta, type Zampettata, zampetta } from "../movimenti/zampetta";
import type { Paesano } from "../persone/scheda";
import { type Fatto, MIEI, type Mano, type Mio, arrivo, conMosse, mescola } from "./stare";

/** Le scene cominciano che stanno già andando, e finiscono prima che arrivino. */
export const PARTE = -2;
const [RESTA, CORRE, SCATTA] = [0.16, 2.1, 0.16];
/** Quanta strada c'è, dalla partenza alla fine del posto (metri), e quanti secondi ci si può stare. */
const FINE = -60;
export const bastaPer = (x: number): number => Math.floor((x - FINE) / SVOGLIATI) - 4;

export interface Via { S: Strada; Z: Zampettata | null; /** la camera che va col gruppo, o con uno che è rimasto indietro */ segue: (r: Ripresa, colGallo: boolean) => (t: number) => Ripresa; ombre: (o: Ombre, colGallo: boolean) => (t: number) => Ombre; finisce: number }
/** `da`: la x da cui partono. `soste`: quando il gallo si ferma, e quando riparte per raggiungerli (se riparte). */
export function via(da: number, dura: number, gallo: { avanti: number; lato: number } | null, soste: readonly { da: number; a: number }[]): Via {
  const S = strada({ da: [da, 0], a: [da - SVOGLIATI * (dura + 8), 0], parte: PARTE });
  const C: Corsetta[] = [];
  let t = PARTE;
  for (const q of soste) {
    C.push({ parte: t, metri: SVOGLIATI * Math.max(0.2, q.da - t - SCATTA), velocita: SVOGLIATI });
    if (q.a === Infinity) { t = Infinity; break; }
    // di corsa finché non è di nuovo al suo posto
    const corsa = (SVOGLIATI * (q.a - q.da + RESTA)) / (CORRE - SVOGLIATI);
    C.push({ parte: q.a, metri: CORRE * corsa, velocita: CORRE });
    t = q.a + corsa + SCATTA / 2;
  }
  if (t !== Infinity) C.push({ parte: t, metri: SVOGLIATI * (dura + 6 - t), velocita: SVOGLIATI });
  const Z = gallo && zampetta(S, C, { ...gallo, dura: dura + 2 });
  // la camera col gallo non inchioda quando si ferma lui: è la media di un secondo attorno
  const morbida: Strada = Z ? { ...S, metri: (x) => { let s = 0; for (let k = -10; k <= 10; k++) s += Z.metri(x + k * 0.05) * (1 + Math.cos((Math.PI * k) / 11)); return s / 22; } } : S;
  return { S, Z, segue: (r, g) => accompagna(g ? morbida : S, r), ombre: (o, g) => ombreCon(g ? morbida : S, o), finisce: da - S.metri(dura) };
}

/** I rumori che fanno andando, letti dai movimenti: se cambia un passo cambia anche il suo suono. `forza` va da 0 a 1. */
export interface Rumore { t: number; che: "passo" | "unghia" | "ruota"; forza: number }
export function rumori(v: Via, gente: readonly { P: Paesano; avanti: number; lato: number; bici: boolean }[], soste: readonly { da: number; a: number }[], dura: number): Rumore[] {
  const R: Rumore[] = [];
  // se il gallo è rimasto solo e la camera è con lui, gli altri si sentono sempre meno
  for (const { P, avanti, lato, bici } of gente) {
    if (bici) {
      // quando non spinge, la ruota libera ticchetta
      const va = pedala(v.S, avanti, lato);
      for (let t = 0; t < dura; t += 1 / 13.5) if ((va(t + 0.05).pedivelle - va(t - 0.05).pedivelle) * 10 < 0.35) R.push({ t, che: "ruota", forza: 1 });
      continue;
    }
    // il tallone tocca sei decimi di passo prima che il corpo ci sia sopra (passo.ts)
    const c = cammino(P, v.S, PARTE, avanti, lato);
    for (let k = 0; ; k++) { const t = c.parte + AVVIO / 2 + (k - 0.1) / c.ritmo!; if (t > dura) break; if (t > 0) R.push({ t, che: "passo", forza: P.misure.pieno < 0.9 ? 0.55 : k % 2 ? 1 : 0.86 }); }
  }
  if (v.Z) for (let t = 1 / 240; t < dura; t += 1 / 240) {
    const [a, b] = [v.Z.posa(t - 1 / 240).passi!, v.Z.posa(t).passi!];
    for (const i of [0, 1]) if (a[i].alta > 0 && b[i].alta === 0) R.push({ t, che: "unghia", forza: 1 });
  }
  const lontani = (t: number) => { const s = soste.find((q) => t >= q.da && t < q.a); return s ? Math.max(0.15, 1 - (t - s.da) * 0.11) : 1; };
  return R.map((r) => (r.che === "unghia" ? r : { ...r, forza: r.forza * lontani(r.t) })).sort((a, b) => a.t - b.t);
}

const gomito = (b: Arto): V3 => { const u = unita(meno(b.fine, b.da)); const d = meno(b.mezzo, b.da); return unita(meno(d, per(u, scalare(d, u)))); };
const LENTE: Dita = { dita: [0.25, 0.3, 0.34, 0.4], pollice: 0.3, apre: 0.1 };
const maniOra = (S: Scheletro, posa: Partial<PosaPersona>) => [0, 1].map((i): Mano => { const b = posa.braccia?.[i]; return { mano: b?.mano ?? S.braccia[i].fine, verso: b?.verso ?? gomito(S.braccia[i]), dita: b?.dita ?? LENTE }; }) as unknown as readonly [Mano, Mano];
/** Chi cammina e intanto fa un gesto: le mani partono da dove sono in quel passo. */
export function camminano(P: Paesano, fatti: readonly Fatto[], testa: (t: number) => { yaw: number; pitch: number }): (t: number, w: Andatura) => Partial<PosaPersona> {
  const base = svogliata(P, testa);
  const F = fatti.filter((f) => MIEI.includes(f.fa)).map((f) => ({ fa: f.fa as Mio, u: [[0, { u: 0 }], [f.t, { u: 1 }], [f.t + f.dura, { u: 0 }]] as readonly (readonly [number, { u: number }])[] }));
  return (t, w) => {
    let posa = base(t, w);
    for (const f of F) {
      const { u } = pose(f.u, t, ["u"]);
      if (Math.abs(u) < 1e-3) continue;
      const S = scheletro(P, posa as PosaPersona);
      const ora = maniOra(S, posa);
      const va = arrivo(P, S, f.fa, ora, 1);
      const piega = (posa.piega ?? 0) + (va.piega ?? 0) * u;
      posa = { ...posa, piega, testaPitch: (posa.testaPitch ?? 0) + (va.pitch ?? 0) * u, braccia: ora.map((m, i) => { const v = va.mani[i]; if (!v) return posa.braccia?.[i] ?? {}; const q = mescola(m, v, u); return { ...q, giro: q.palmo ? giroY((i ? 1 : -1) * q.palmo) : posa.braccia?.[i]?.giro && u < 0.5 ? posa.braccia[i].giro : undefined }; }) as unknown as PosaPersona["braccia"] };
    }
    if (fatti.some((f) => f.mossa && t > f.t && t < f.t + f.dura + PASSA)) {
      const S = scheletro(P, posa as PosaPersona);
      const con = conMosse(P, posa, maniOra(S, posa), fatti, t, false);
      posa = { ...con.posa, braccia: con.mani.map((m, i) => ({ ...m, giro: m.palmo ? giroY((i ? 1 : -1) * m.palmo) : undefined })) as unknown as PosaPersona["braccia"] };
    }
    return posa;
  };
}
