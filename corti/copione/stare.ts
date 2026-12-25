// copione/stare.ts — come sta ognuno (seduto, in piedi, in sella) e come fa i gesti. Puro.
//
// Ogni persona ha un modo suo di stare, sempre lo stesso: è metà del personaggio. Un gesto sposta solo le mani (e un filo il busto),
// ci arriva morbido, ci resta finché serve e torna: sono le regole 4 e 5 di grammatica.ts.

import { lerp } from "../motore/numeri";
import { MANO } from "../motore/solido/persona/gesti";
import type { Dita, PosaPersona } from "../motore/solido/persona/posa";
import { type Scheletro, quote, scheletro } from "../motore/solido/persona/scheletro";
import { type V3, gira, giroY, per, piu, tra } from "../motore/solido/vet";
import { PASSA, passaggio, pose } from "../grammatica";
import { TRE } from "../persone/illpolli";
import { inSella } from "../persone/in_sella";
import type { Paesano } from "../persone/scheda";
import { type Mossa, colCorpo, corpoDi, maniDi } from "../nuovi/movimenti";

export interface Mano { mano: V3; verso: V3; dita: Dita; spalla?: number; /** quanto il palmo si gira in su, attorno all'avambraccio (radianti) */ palmo?: number }
export interface Base { corpo: Partial<PosaPersona>; mani: readonly [Mano, Mano]; /** la testa a riposo: su questa si sommano gli sguardi */ testa: { yaw: number; pitch: number; roll: number } }
export type Come = { seduta: number } | "in_piedi" | "in_sella";

const chiusa = (p: number): Dita => ({ dita: [p - 0.05, p, p + 0.04, p + 0.1], pollice: p, apre: 0.1 });
const due = (f: (k: 1 | -1) => Mano): readonly [Mano, Mano] => [f(1), f(-1)];
/** In sella le mani stanno sulle manopole: si prendono da lì. */
export function sta(P: Paesano, come: Come, lattina: boolean): Base {
  const H = P.misure.alto;
  if (come === "in_sella") {
    const { braccia, testaPitch = 0, testaYaw = 0, testaRoll = 0, ...corpo } = inSella();
    return { corpo, mani: braccia as unknown as readonly [Mano, Mano], testa: { yaw: testaYaw, pitch: testaPitch, roll: testaRoll } };
  }
  if (come === "in_piedi") {
    if (P.sta === "mani_dietro") return {
      corpo: { piega: -0.07, avanti: 0.012 * H }, testa: { yaw: 0, pitch: 0.08, roll: 0 },
      // le mani dietro la schiena; con la lattina, una sola
      mani: [{ mano: [0.022 * H, 0.55 * H, -0.112 * H], verso: [1, 0, -0.2], dita: chiusa(0.55) }, lattina ? { mano: [-0.1 * H, 0.6 * H, 0.15 * H], verso: [-0.6, -0.8, -0.2], dita: MANO.presa } : { mano: [-0.03 * H, 0.565 * H, -0.128 * H], verso: [-1, 0, -0.2], dita: chiusa(0.35) }],
    };
    if (P.sta === "mani_in_tasca") return {
      corpo: { lato: 0.022 * H, pende: 0.075, inclina: -0.11, piega: 0.06, giu: 0.006 * H, piedi: [{ a: [0.05 * H, 0.072 * H, 0], yaw: 0.25 }, { a: [-0.095 * H, 0.072 * H, 0.05 * H], yaw: -0.45 }] }, testa: { yaw: 0, pitch: 0.02, roll: 0.07 },
      mani: [{ mano: [0.064 * H, 0.606 * H, 0.072 * H], verso: [0.8, -0.2, -0.5], dita: chiusa(0.3) }, lattina ? { mano: [-0.09 * H, 0.61 * H, 0.15 * H], verso: [-0.6, -0.8, -0.2], dita: MANO.presa } : { mano: [-0.02 * H, 0.606 * H, 0.072 * H], verso: [-0.8, -0.2, -0.5], dita: chiusa(0.3) }],
    };
    if (P.sta === "dritto") return {
      corpo: { piega: 0.03, piedi: [{ a: [0.062 * H, 0.072 * H, 0], yaw: 0.22 }, { a: [-0.066 * H, 0.072 * H, 0.015 * H], yaw: -0.3 }] }, testa: { yaw: 0, pitch: 0, roll: 0 },
      mani: due((k) => (lattina && k < 0 ? { mano: [-0.1 * H, 0.6 * H, 0.15 * H], verso: [-0.6, -0.8, -0.2], dita: MANO.presa } : { mano: [k * 0.142 * H, 0.475 * H, 0.012 * H], verso: [0.5 * k, -0.85, -0.25], dita: MANO.riposo })),
    };
    return {
      corpo: { piega: 0.15, avanti: -0.02 * H, piedi: [{ a: [0.075 * H, 0.072 * H, 0.02 * H], yaw: 0.3 }, { a: [-0.075 * H, 0.072 * H, 0], yaw: -0.35 }] }, testa: { yaw: 0, pitch: -0.1, roll: 0.03 },
      mani: due((k) => (lattina && k < 0 ? { mano: [-0.1 * H, 0.6 * H, 0.15 * H], verso: [-0.6, -0.8, -0.2], dita: MANO.presa } : { mano: [k * 0.135 * H, 0.47 * H, 0.04 * H], verso: [0.5 * k, -0.85, -0.25], dita: MANO.morbida })),
    };
  }
  const { seduta: alta } = come;
  const q = quote(P);
  const bacino = alta + 0.085;
  const giu = q.anca * H - bacino;
  const y = P.misure.vita * H - q.anca * H + bacino;
  // su un posto basso le gambe si allungano
  const lunghe = (0.45 - alta) * 0.7;
  const fermo = { giu, lato: 0, inclina: 0, torce: 0, bacino: 0, pende: 0 };
  if (P.sta === "mani_dietro") return {
    corpo: { ...fermo, avanti: -0.03, piega: 0.02, piedi: [{ a: [0.15, 0.125, 0.36 + lunghe], yaw: 0.3 }, { a: [-0.2, 0.125, 0.38 + lunghe], yaw: -0.4 }] }, testa: { yaw: 0, pitch: 0.05, roll: 0 },
    mani: [{ mano: [0.16, alta + 0.21, 0.28], verso: [0.7, -0.55, -0.35], dita: MANO.morbida }, lattina ? { mano: [-0.2, alta + 0.26, 0.31], verso: [-0.6, -0.8, -0.2], dita: MANO.presa } : { mano: [-0.17, alta + 0.21, 0.28], verso: [-0.7, -0.55, -0.35], dita: MANO.morbida }],
  };
  if (P.sta === "mani_in_tasca") return {
    corpo: { ...fermo, giu: giu + 0.01, avanti: 0.05, piega: -0.13, inclina: -0.03, piedi: [{ a: [0.13, 0.125, 0.55 + lunghe], yaw: 0.3, punta: -0.25 }, { a: [-0.05, 0.14, 0.6 + lunghe], yaw: -0.1, punta: -0.3 }] }, testa: { yaw: 0, pitch: 0.12, roll: 0.05 },
    mani: due((k) => (lattina && k < 0 ? { mano: [-0.15, alta + 0.27, 0.27], verso: [-0.6, -0.8, -0.2], dita: MANO.presa } : { mano: [k * 0.074, y + 0.012, 0.15], verso: [0.8 * k, -0.35, -0.5], dita: chiusa(0.3) })),
  };
  if (P.sta === "dritto") return {
    corpo: { ...fermo, avanti: 0, piega: 0.05, piedi: [{ a: [0.11, 0.125, 0.4 + lunghe], yaw: 0.2 }, { a: [-0.11, 0.125, 0.4 + lunghe], yaw: -0.2 }] }, testa: { yaw: 0, pitch: 0, roll: 0 },
    mani: due((k) => (lattina && k < 0 ? { mano: [-0.15, alta + 0.26, 0.31], verso: [-0.6, -0.8, -0.2], dita: MANO.presa } : { mano: [k * 0.13, alta + 0.21, 0.3], verso: [0.7 * k, -0.55, -0.35], dita: MANO.riposo })),
  };
  return {
    corpo: { ...fermo, avanti: -0.02, piega: 0.5, piedi: [{ a: [0.16, 0.13, 0.42 + lunghe], yaw: 0.25 }, { a: [-0.16, 0.13, 0.42 + lunghe], yaw: -0.25 }] }, testa: { yaw: 0, pitch: -0.33, roll: 0 },
    mani: due((k) => (lattina && k < 0 ? { mano: [-0.12, alta + 0.25, 0.46], verso: [-0.7, -0.75, -0.2], dita: MANO.presa } : { mano: [k * 0.08, alta + 0.23, 0.46], verso: [0.75 * k, -0.75, -0.25], dita: MANO.morbida })),
  };
}

/** Un gesto in un pezzo di tempo: da `t` ci va, a `t + dura` torna. */
export interface Fatto { fa: string; t: number; dura: number; /** se è un movimento scritto coi dati */ mossa?: Mossa }
/** I gesti che si fanno qui; indicare, salutare, la nuca e i fianchi li fa il motore. */
export type Mio = "tre_dita" | "mano_aperta" | "due_mani" | "spalle" | "si_sporge" | "beve";
export const MIEI: readonly string[] = ["tre_dita", "mano_aperta", "due_mani", "spalle", "si_sporge", "beve"];

/** Dove vanno le mani in un gesto (null: quella mano non si muove), e quanto si piega il busto. */
export function arrivo(P: Paesano, S: Scheletro, fa: Mio, base: readonly [Mano, Mano], libera: 0 | 1): { mani: readonly [Mano | null, Mano | null]; piega?: number; pitch?: number } {
  const H = P.misure.alto;
  const da = (k: 1 | -1, x: number, y: number, z: number): V3 => piu(S.braccia[k > 0 ? 0 : 1].da, [k * x * H, y * H, z * H]);
  const una = (f: (k: 1 | -1) => Mano): readonly [Mano | null, Mano | null] => (libera ? [null, f(-1)] : [f(1), null]);
  if (fa === "tre_dita") return { piega: -0.06, mani: due((k) => ({ mano: da(k, 0.035, -0.05, 0.17), verso: [0.5 * k, -0.75, -0.25], dita: TRE })) };
  if (fa === "mano_aperta") return { mani: una((k) => ({ mano: da(k, 0.11, -0.115, 0.165), verso: [0.45 * k, -0.85, -0.3], palmo: 1.15, dita: MANO.morbida })) };
  if (fa === "due_mani") return { mani: due((k) => ({ mano: da(k, 0.1, -0.1, 0.165), verso: [0.45 * k, -0.85, -0.3], palmo: 1.15, dita: MANO.aperta })) };
  if (fa === "spalle") return { mani: due((k) => ({ ...base[k > 0 ? 0 : 1], spalla: 0.05 })) };
  if (fa === "si_sporge") return { piega: 0.24, pitch: -0.14, mani: [null, null] };
  // la lattina alla bocca: la testa va indietro di poco
  const [x, y, z] = piu(S.testa.o, gira(S.testa.R, per([0, -0.79, 1.02], S.U)));
  return { pitch: -0.2, mani: [null, { mano: [x - 0.075, y - 0.03, z + 0.075], verso: [-0.75, -0.6, 0.1], dita: MANO.presa }] };
}
export const mescola = (a: Mano, b: Mano, u: number): Mano => ({
  mano: tra(a.mano, b.mano, u), verso: tra(a.verso, b.verso, u), spalla: lerp(a.spalla ?? 0, b.spalla ?? 0, u), palmo: lerp(a.palmo ?? 0, b.palmo ?? 0, u),
  dita: { dita: a.dita.dita.map((x, i) => lerp(x, b.dita.dita[i], u)) as unknown as Dita["dita"], pollice: lerp(a.dita.pollice, b.dita.pollice, u), apre: lerp(a.dita.apre, b.dita.apre, u) },
});

/** I movimenti scritti coi dati, sopra a una posa: prima si piega il corpo, poi le mani vanno dove devono su quel corpo. `mani`: dove stanno da sole. */
export function conMosse(P: Paesano, posa: Partial<PosaPersona>, mani: readonly [Mano, Mano], fatti: readonly Fatto[], t: number, lattina: boolean): { posa: Partial<PosaPersona>; mani: readonly [Mano, Mano] } {
  for (const { mossa: M, t: da, dura } of fatti) {
    const x = t - da;
    if (!M || x <= 0 || x >= dura + PASSA) continue;
    const resta = x > dura ? 1 - passaggio((x - dura) / PASSA) : 1;
    const viene = passaggio(x / M.pose[0].in) * resta;
    posa = colCorpo(posa, corpoDi(M, Math.min(x, dura)), resta, P);
    const va = maniDi(M, Math.min(x, dura), scheletro(P, posa as PosaPersona), P, mani.map((m) => ({ ...m, palmo: m.palmo ?? 0 })) as unknown as Parameters<typeof maniDi>[4]);
    mani = mani.map((m, i) => { const v = va[i]; return v && !(i && lattina) ? mescola(m, v, viene) : m; }) as unknown as readonly [Mano, Mano];
  }
  return { posa, mani };
}
/** La persona intera in ogni momento (con la lattina la destra resta dov'è): base, gesti, e la testa che le passa chi fa la scena (già sommata a quella di riposo). */
export function recitano(P: Paesano, B: Base, fatti: readonly Fatto[], lattina: boolean, testa: (t: number) => { yaw: number; pitch: number; roll: number }): (t: number) => Partial<PosaPersona> {
  const S = scheletro(P, { ...B.corpo, testaYaw: B.testa.yaw, testaPitch: B.testa.pitch, testaRoll: B.testa.roll, piedi: B.corpo.piedi ?? [{ a: [0.1, 0.12, 0], yaw: 0 }, { a: [-0.1, 0.12, 0], yaw: 0 }] } as PosaPersona);
  const F = fatti.filter((f) => MIEI.includes(f.fa)).map((f) => ({ ...f, va: arrivo(P, S, f.fa as Mio, B.mani, lattina ? 0 : 1), u: [[0, { u: 0 }], [f.t, { u: 1 }], [f.t + f.dura, { u: 0 }]] as readonly (readonly [number, { u: number }])[] }));
  return (t) => {
    const T = testa(t);
    let mani = [...B.mani] as [Mano, Mano];
    let [piega, pitch] = [B.corpo.piega ?? 0, T.pitch];
    for (const f of F) {
      const { u } = pose(f.u, t, ["u"]);
      if (Math.abs(u) < 1e-4) continue;
      mani = mani.map((m, i) => (f.va.mani[i] && !(i && lattina && f.fa !== "beve") ? mescola(m, f.va.mani[i]!, u) : m)) as [Mano, Mano];
      piega += (f.va.piega ?? 0) * u;
      pitch += (f.va.pitch ?? 0) * u;
    }
    const con = conMosse(P, { ...B.corpo, piega, torce: (B.corpo.torce ?? 0) + T.yaw * 0.12, testaYaw: T.yaw, testaPitch: pitch, testaRoll: T.roll }, mani, fatti, t, lattina);
    return { ...con.posa, braccia: con.mani.map((m, i) => (m.palmo ? { ...m, giro: giroY((i ? 1 : -1) * m.palmo) } : m)) as unknown as PosaPersona["braccia"] };
  };
}
/** Il centro della testa, coi piedi (o la sedia) nel posto dato: serve a chi inquadra e a chi guarda. */
export function dovHaLaTesta(P: Paesano, B: Base): V3 {
  return scheletro(P, { ...B.corpo, testaPitch: B.testa.pitch, piedi: [{ a: [0.1, 0.12, 0], yaw: 0 }, { a: [-0.1, 0.12, 0], yaw: 0 }], braccia: B.mani } as unknown as PosaPersona).testa.o;
}
