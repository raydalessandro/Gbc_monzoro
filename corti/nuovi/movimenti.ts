// nuovi/movimenti.ts — un movimento nuovo scritto coi dati: una fila di pose, con le mani che vanno in posti che hanno un nome. Puro.
//
// Chi lo scrive non dà angoli alle articolazioni: dice dove arriva la mano («mento», «fianco», «in_alto») e di quanto spostarla. Le braccia
// ci arrivano da sole. Il controllo prova il movimento sui tre corpi veri: se una mano non ci arriva, entra nella testa o nella pancia,
// o corre troppo, l'errore dice in quale posa e di quanti centimetri.

import { lerp } from "../motore/numeri";
import { MANO } from "../motore/solido/persona/gesti";
import type { Dita, PosaPersona } from "../motore/solido/persona/posa";
import { type Scheletro, quote, scheletro } from "../motore/solido/persona/scheletro";
import { type V3, gira, lungo, meno, per, piu, tra, trasposta } from "../motore/solido/vet";
import { ILLPOLLI, TRE } from "../persone/illpolli";
import { RAGAZZA, SIGNORE } from "../persone/prime_due";
import type { Paesano } from "../persone/scheda";
import { passaggio } from "../grammatica";
import type { Gesto } from "../copione/catalogo";
import { type Cosa, Lettore, cosa } from "./dati";

export const DITA = {
  riposo: MANO.riposo, morbide: MANO.morbida, aperte: MANO.aperta, pugno: MANO.pugno, indice: MANO.indica, presa: MANO.presa, tre: TRE,
  corna: { dita: [-0.1, 0.95, 1, -0.1], pollice: 0.95, apre: 0.3 }, vittoria: { dita: [-0.12, -0.1, 0.95, 1], pollice: 0.95, apre: 1.4 },
  pollice: { dita: [0.96, 1, 1, 0.98], pollice: -0.6, apre: 0 }, medio: { dita: [0.95, -0.1, 0.95, 1], pollice: 0.95, apre: 0 },
} as const satisfies Record<string, Dita>;
export const FORME: Record<keyof typeof DITA, string> = {
  riposo: "come vengono", morbide: "aperte ma molli", aperte: "ben aperte", pugno: "chiuse", indice: "solo l'indice", presa: "come se tenessero una lattina", tre: "pollice, indice e medio spalancati",
  corna: "indice e mignolo", vittoria: "indice e medio a V", pollice: "il pollice fuori dal pugno", medio: "il dito medio",
};

/** Dove può andare una mano. Il punto è del polso, nello spazio della persona; `k` 1 la sua sinistra, −1 la destra. */
interface Punto { che: string; va: (S: Scheletro, P: Paesano, k: 1 | -1) => V3; gomito?: V3; dita: Dita; /** serve stare in piedi */ in_piedi?: true }
const testa = (S: Scheletro, p: V3): V3 => piu(S.testa.o, gira(S.testa.R, per(p, S.U)));
const busto = (S: Scheletro, P: Paesano, t: number, x: number, fuori: number): V3 => {
  const q = S.schiena(t);
  const r = P.busto.reduce((a, b) => (Math.abs(b[0] - t) < Math.abs(a[0] - t) ? b : a));
  return piu(q.o, gira(q.R, [x * r[1] * S.H, 0, (r[2] + r[3]) * S.H * Math.sqrt(Math.max(0, 1 - x * x)) + fuori]));
};
const spalla = (S: Scheletro, k: 1 | -1) => S.braccia[k > 0 ? 0 : 1].da;
const daSpalla = (S: Scheletro, k: 1 | -1, x: number, y: number, z: number): V3 => piu(spalla(S, k), per([k * x, y, z], S.H));
export const MANI = {
  davanti: { che: "davanti a sé, all'altezza del petto, il gomito piegato", va: (S, _, k) => daSpalla(S, k, 0.05, -0.1, 0.17), dita: MANO.morbida },
  avanti: { che: "il braccio quasi disteso in avanti", va: (S, _, k) => daSpalla(S, k, 0, -0.03, 0.27), dita: MANO.morbida },
  di_lato: { che: "il braccio allargato", va: (S, _, k) => daSpalla(S, k, 0.25, -0.06, 0.07), gomito: [0.2, -1, -0.3], dita: MANO.aperta },
  in_alto: { che: "su, accanto alla testa e più in alto", va: (S, _, k) => daSpalla(S, k, 0.11, 0.24, 0.05), gomito: [1, -0.2, -0.1], dita: MANO.aperta },
  spalla_sua: { che: "accanto alla sua spalla, la mano su", va: (S, _, k) => daSpalla(S, k, 0.1, 0.02, 0.09), gomito: [0.7, -0.9, -0.2], dita: MANO.morbida },
  altra_spalla: { che: "sull'altra spalla", va: (S, _, k) => piu(spalla(S, k > 0 ? -1 : 1), [k * 0.06, -0.04, 0.145]), gomito: [0.5, -0.5, 0.6], dita: MANO.morbida },
  petto: { che: "sul petto", va: (S, P, k) => busto(S, P, 0.68, k * 0.55, 0.045), gomito: [0.9, -0.5, 0.1], dita: MANO.morbida },
  pancia: { che: "sulla pancia", va: (S, P, k) => busto(S, P, 0.12, k * 0.62, 0.045), gomito: [1, -0.1, -0.2], dita: MANO.morbida },
  fianco: { che: "sul fianco, il gomito in fuori", va: (S, P, k) => { const q = S.schiena(0.05); return piu(q.o, gira(q.R, [k * (P.busto[1][1] * S.H + 0.045), 0, 0.03])); }, gomito: [1, 0.1, -0.35], dita: MANO.pugno },
  mento: { che: "sotto il mento, a pensare", va: (S, _, k) => testa(S, [k * 0.42, -2.35, 1.05]), gomito: [0.35, -1, 0.1], dita: { dita: [0.35, 0.5, 0.6, 0.7], pollice: 0.1, apre: 0.1 } },
  bocca: { che: "davanti alla bocca", va: (S, _, k) => testa(S, [k * 0.95, -1.55, 1.5]), gomito: [0.7, -0.9, 0], dita: MANO.presa },
  guancia: { che: "contro la guancia", va: (S, _, k) => testa(S, [k * 1.3, -1.9, 0.75]), gomito: [0.6, -1, 0.1], dita: MANO.riposo },
  fronte: { che: "la mano sulla fronte", va: (S, _, k) => testa(S, [k * 1.45, -0.55, 1.45]), gomito: [1, -0.5, 0.1], dita: MANO.morbida },
  orecchio: { che: "accanto all'orecchio, ad ascoltare o a telefonare", va: (S, _, k) => testa(S, [k * 1.75, -1.5, 0.35]), gomito: [0.8, -0.8, 0.1], dita: MANO.presa },
  sulla_testa: { che: "sopra la testa", va: (S, _, k) => testa(S, [k * 1.55, 1.1, 0.35]), gomito: [1, 0.1, 0.2], dita: MANO.morbida },
  ginocchio: { che: "sul ginocchio", va: (S, _, k) => piu(S.gambe[k > 0 ? 0 : 1].mezzo, [k * 0.01, 0.075, -0.02]), gomito: [0.7, -0.5, -0.35], dita: MANO.morbida },
} as const satisfies Record<string, Punto>;
export type NomePunto = keyof typeof MANI;

/** Una posa già pronta: dove vanno le mani, e quanto si muove il resto, sopra a come uno sta di suo. */
export interface MossaMano { dove: NomePunto; sposta: V3; dita: Dita; palmo: number }
interface Corpo { piega: number; inclina: number; torce: number; giu: number; lato: number; yaw: number; pitch: number; roll: number; destro: V3; sinistro: V3 }
export interface MossaPosa { in: number; tiene: number; mani: readonly [MossaMano | null, MossaMano | null]; corpo: Corpo }
export interface Mossa {
  /** quanto dura da quando parte a quando comincia a tornare; se si ripete, quanto dura un giro */
  lunga: number;
  ripete: boolean;
  /** muove i piedi o piega le ginocchia: si fa solo in piedi */
  gambe: boolean;
  /** usa anche la mano della lattina */
  due: boolean;
  pose: readonly MossaPosa[];
}
/** Un polso, nel tempo: gli stessi numeri di `Mano` in stare.ts. */
export interface Tenuta { mano: V3; verso: V3; dita: Dita; palmo: number }
const FERMO: Corpo = { piega: 0, inclina: 0, torce: 0, giu: 0, lato: 0, yaw: 0, pitch: 0, roll: 0, destro: [0, 0, 0], sinistro: [0, 0, 0] };
const fra = (a: Corpo, b: Corpo, u: number): Corpo => ({
  ...(Object.fromEntries((["piega", "inclina", "torce", "giu", "lato", "yaw", "pitch", "roll"] as const).map((k) => [k, lerp(a[k], b[k], u)])) as Omit<Corpo, "destro" | "sinistro">),
  destro: tra(a.destro, b.destro, u), sinistro: tra(a.sinistro, b.sinistro, u),
});

/** A che punto della fila di pose siamo: da quale, a quale, e quanto manca. Dopo l'ultima, se non si ripete, resta lì. */
function punto(M: Mossa, x: number): { da: number; a: number; u: number } {
  let t = M.ripete ? Math.max(0, x) % M.lunga : Math.max(0, x);
  const giri = M.ripete && x >= M.lunga;
  for (const [i, p] of M.pose.entries()) {
    if (t < p.in) return { da: i ? i - 1 : giri ? M.pose.length - 1 : -1, a: i, u: passaggio(t / p.in) };
    if (t < p.in + p.tiene) return { da: i, a: i, u: 1 };
    t -= p.in + p.tiene;
  }
  const u = M.pose.length - 1;
  return { da: u, a: u, u: 1 };
}
export const corpoDi = (M: Mossa, x: number): Corpo => { const { da, a, u } = punto(M, x); return fra(da < 0 ? FERMO : M.pose[da].corpo, M.pose[a].corpo, u); };
/** Il corpo di una mossa, sommato a come uno sta, pesato da quanto la mossa è cominciata o sta finendo. */
export function colCorpo(posa: Partial<PosaPersona>, C: Corpo, u: number, P: Paesano): Partial<PosaPersona> {
  const H = P.misure.alto;
  const piedi = posa.piedi ?? [{ a: [0.064 * H, 0.072 * H, 0] as V3, yaw: 0.3 }, { a: [-0.064 * H, 0.072 * H, 0] as V3, yaw: -0.3 }] as const;
  const muove = [C.sinistro, C.destro].some((p) => p.some((x) => x));
  return {
    ...posa, piega: (posa.piega ?? 0) + C.piega * u, inclina: (posa.inclina ?? 0) + C.inclina * u, torce: (posa.torce ?? 0) + C.torce * u, giu: (posa.giu ?? 0) + C.giu * u, lato: (posa.lato ?? 0) + C.lato * u,
    testaYaw: (posa.testaYaw ?? 0) + C.yaw * u, testaPitch: (posa.testaPitch ?? 0) + C.pitch * u, testaRoll: (posa.testaRoll ?? 0) + C.roll * u,
    ...(muove ? { piedi: [{ ...piedi[0], a: piu(piedi[0].a, per(C.sinistro, u)) }, { ...piedi[1], a: piu(piedi[1].a, per(C.destro, u)) }] as const } : {}),
  };
}
function tenuta(m: MossaMano, S: Scheletro, P: Paesano, k: 1 | -1): Tenuta {
  const Q: Punto = MANI[m.dove];
  const [f, s, a] = m.sposta;
  const g = Q.gomito ?? [0.45, -0.85, -0.3];
  return { mano: piu(Q.va(S, P, k), [k * f, s, a]), verso: [g[0] * k, g[1], g[2]], dita: m.dita, palmo: m.palmo };
}
export const mezzo = (a: Tenuta, b: Tenuta, u: number): Tenuta => ({
  mano: tra(a.mano, b.mano, u), verso: tra(a.verso, b.verso, u), palmo: lerp(a.palmo, b.palmo, u),
  dita: { dita: a.dita.dita.map((x, i) => lerp(x, b.dita.dita[i], u)) as unknown as Dita["dita"], pollice: lerp(a.dita.pollice, b.dita.pollice, u), apre: lerp(a.dita.apre, b.dita.apre, u) },
});
/** Dove stanno le mani `x` secondi dopo l'inizio, su uno scheletro già piegato come vuole la mossa. `base`: dove stanno se la mossa non le nomina. */
export function maniDi(M: Mossa, x: number, S: Scheletro, P: Paesano, base: readonly [Tenuta, Tenuta]): readonly [Tenuta | null, Tenuta | null] {
  const { da, a, u } = punto(M, x);
  return ([0, 1] as const).map((i) => {
    const k = i ? -1 : 1;
    const [A, B] = [da < 0 ? null : M.pose[da].mani[i], M.pose[a].mani[i]];
    if (!A && !B) return null;
    // la prima posa la raggiunge chi fa la scena, partendo da come sta: qui si è già lì
    if (da < 0) return tenuta(B ?? A!, S, P, k);
    return mezzo(A ? tenuta(A, S, P, k) : base[i], B ? tenuta(B, S, P, k) : base[i], u);
  }) as unknown as readonly [Tenuta | null, Tenuta | null];
}
/** Quando si muove, dall'inizio: servono i disegni fitti. */
export function quandoSiMuove(M: Mossa, dura: number): number[] {
  const T: number[] = [];
  for (let giro = 0; giro < dura; giro += M.lunga) {
    let t = giro;
    for (const p of M.pose) { for (let x = 0; x < p.in; x += 0.6) if (t + x < dura) T.push(t + x); t += p.in + p.tiene; }
    if (!M.ripete) break;
  }
  return T;
}

// ------------------------------------------------------------------ leggere e controllare --
const CAMPI = ["che", "ripete", "pose"] as const;
const DI_POSA = ["in", "tiene", "destra", "sinistra", "busto", "testa", "ginocchia", "bacino", "piede_destro", "piede_sinistro"] as const;
const [VELOCE, LUNGO_MAX] = [3.2, 12];
/** Quanto entra nella testa un punto (metri, positivo se è dentro). */
function nellaTesta(S: Scheletro, p: V3): number {
  const q = gira(trasposta(S.testa.R), meno(p, S.testa.o));
  const [x, y, z] = [q[0] / (1.12 * S.U), (q[1] - 0.12 * S.U) / (1.3 * S.U), q[2] / (1.12 * S.U)];
  const d = Math.hypot(x, y, z);
  return d >= 1 ? 0 : (1 - d) * S.U * 1.15;
}
function nelBusto(S: Scheletro, P: Paesano, p: V3): number {
  let dentro = 0;
  for (const [t, w, f, a] of P.busto) {
    if (t < 0 || t > 0.95) continue;
    const s = S.schiena(t);
    const q = gira(trasposta(s.R), meno(p, s.o));
    if (Math.abs(q[1]) > 0.05 * S.H) continue;
    const d = Math.hypot(q[0] / (w * S.H), (q[2] - a * S.H) / (f * S.H));
    dentro = Math.max(dentro, (1 - d) * f * S.H);
  }
  return dentro;
}
const cm = (m: number) => `${Math.max(1, Math.round(m * 100))} centimetri`;

export function movimento(L: Lettore, x: unknown, dove: string): Gesto {
  const riserva: Gesto = { che: "" };
  if (!cosa(x)) { L.no(dove, "dev'essere un oggetto con `che` e `pose`. Chiedi `come_si_crea` per il modulo."); return riserva; }
  L.campi(x, CAMPI, dove);
  const che = L.testo(x.che, 6, 200, `${dove}, che`, "in una riga, che cosa fa");
  if (x.ripete !== undefined && typeof x.ripete !== "boolean") L.no(`${dove}, ripete`, "si scrive true o false.");
  if (!Array.isArray(x.pose) || !x.pose.length || x.pose.length > 12) { L.no(`${dove}, pose`, "serve un elenco da 1 a 12 pose."); return riserva; }
  const ripete = x.ripete === true;
  if (ripete && x.pose.length < 2) L.no(`${dove}, pose`, "per ripetersi servono almeno due pose, se no resta fermo.");
  const prima = L.problemi.length;
  const pose = x.pose.map((p: unknown, i): MossaPosa => {
    const qui = `${dove}, posa ${i + 1}`;
    if (!cosa(p)) { L.no(qui, "dev'essere un oggetto, per esempio { \"destra\": { \"dove\": \"mento\" }, \"tiene\": 1 }."); return { in: 0.6, tiene: 0.4, mani: [null, null], corpo: FERMO }; }
    L.campi(p, DI_POSA, qui);
    const mano = (n: "destra" | "sinistra"): MossaMano | null => {
      const m = p[n];
      if (m === undefined) return null;
      const q = `${qui}, ${n}`;
      if (!cosa(m)) { L.no(q, "si scrive { \"dove\": \"mento\" }."); return null; }
      L.campi(m, ["dove", "sposta", "dita", "palmo_su"], q);
      const d = L.nome(m.dove, Object.keys(MANI) as NomePunto[], `${q}, dove`);
      const s = L.terna(m.sposta, 25, `${q}, sposta`, "centimetri: in fuori, in su, in avanti");
      if (m.palmo_su !== undefined && typeof m.palmo_su !== "boolean") L.no(`${q}, palmo_su`, "si scrive true o false.");
      return { dove: d, sposta: per(s, 0.01), dita: m.dita === undefined ? MANI[d].dita : DITA[L.nome(m.dita, Object.keys(DITA) as (keyof typeof DITA)[], `${q}, dita`)], palmo: m.palmo_su === true ? 1.15 : 0 };
    };
    const gradi = (n: "busto" | "testa", campi: readonly [string, string, string], lim: readonly [number, number, number]): V3 => {
      const b = p[n];
      if (b === undefined) return [0, 0, 0];
      const q = `${qui}, ${n}`;
      if (!cosa(b)) { L.no(q, `è un oggetto con: ${campi.join(", ")} (gradi).`); return [0, 0, 0]; }
      L.campi(b, campi, q);
      return campi.map((k, j) => (L.numero((b as Cosa)[k], -lim[j], lim[j], `${q}.${k}`, 0, "gradi") * Math.PI) / 180) as unknown as V3;
    };
    // positivo: avanti (o in su), verso la sua destra
    const [piega, torce, inclina] = gradi("busto", ["avanti", "gira", "pende"], [40, 35, 20]);
    const [su, yaw, roll] = gradi("testa", ["su", "gira", "pende"], [30, 45, 25]);
    const piede = (n: "piede_destro" | "piede_sinistro"): V3 => {
      const s = L.terna(p[n], 45, `${qui}, ${n}`, "centimetri: in fuori, in su, in avanti");
      if (s[1] < 0) L.no(`${qui}, ${n}`, "il piede non va sotto terra: il secondo numero è 0 o più.");
      return per([(n === "piede_destro" ? -1 : 1) * s[0], Math.max(0, s[1]), s[2]], 0.01);
    };
    const [destro, sinistro] = [piede("piede_destro"), piede("piede_sinistro")];
    if (destro[1] > 0 && sinistro[1] > 0) L.no(qui, "i piedi sono tutti e due per aria: almeno uno resta a terra.");
    return {
      in: L.numero(p.in, 0.2, 3, `${qui}, in`, 0.6, "secondi per arrivarci"), tiene: L.numero(p.tiene, 0, 8, `${qui}, tiene`, 0.3, "secondi fermo lì"),
      mani: [mano("sinistra"), mano("destra")],
      corpo: { piega, torce: -torce, inclina, pitch: -su, yaw: -yaw, roll, giu: L.numero(p.ginocchia, 0, 30, `${qui}, ginocchia`, 0, "di quanti centimetri si abbassa") / 100, lato: -L.numero(p.bacino, -12, 12, `${qui}, bacino`, 0, "centimetri verso la sua destra") / 100, destro, sinistro },
    };
  });
  const M: Mossa = {
    pose, ripete, lunga: pose.reduce((s, p) => s + p.in + p.tiene, 0), due: pose.some((p) => p.mani[1]),
    gambe: pose.some(({ corpo: c }) => c.giu > 0 || c.lato !== 0 || [...c.destro, ...c.sinistro].some((v) => v)),
  };
  if (M.lunga > LUNGO_MAX) L.no(dove, `dura ${M.lunga.toFixed(1)} secondi: al massimo ${LUNGO_MAX}. Se dev'essere lungo, fallo corto e metti "ripete": true.`);
  if (L.problemi.length === prima) prova(L, M, dove);
  return { che, mossa: M, in_cammino: M.gambe ? undefined : true, in_piedi: M.gambe ? true : undefined, due: M.due ? true : undefined };
}

/** Il movimento sui tre corpi: ci arriva? passa attraverso qualcosa? corre troppo? Per ogni posa si dice solo il guaio più grosso. */
function prova(L: Lettore, M: Mossa, dove: string): void {
  const peggio = new Map<number, { quanto: number; che: string }>();
  const guaio = (i: number, quanto: number, che: string) => { if (quanto > (peggio.get(i)?.quanto ?? 0)) peggio.set(i, { quanto, che }); };
  for (const P of [SIGNORE, RAGAZZA, ILLPOLLI] as const) {
    const H = P.misure.alto;
    const q = quote(P);
    const braccio = (q.braccio + q.avambraccio) * H;
    const quando = M.pose.map((_, i) => M.pose.slice(0, i + 1).reduce((s, p) => s + p.in + p.tiene, 0) - M.pose[i].tiene);
    const S = M.pose.map((p) => scheletro(P, colCorpo({}, p.corpo, 1, P)));
    M.pose.forEach((p, i) => {
      ([0, 1] as const).forEach((j) => {
        const m = p.mani[j];
        if (!m) return;
        const [k, nome] = [j ? -1 : 1, j ? "destra" : "sinistra"] as const;
        const t = tenuta(m, S[i], P, k as 1 | -1);
        const troppo = lungo(meno(t.mano, S[i].braccia[j].da)) - braccio;
        // sul ginocchio ci si arriva piegandosi o da seduti: lì il braccio si ferma dove può
        if (troppo > 0.015 && m.dove !== "ginocchio") guaio(i, troppo, `la mano ${nome} non ci arriva: mancano ${cm(troppo)}. Riduci «sposta» o piega il busto.`);
        const [a, b] = [nellaTesta(S[i], t.mano), nelBusto(S[i], P, t.mano)];
        if (a > 0.012) guaio(i, a, `la mano ${nome} entra nella testa di ${cm(a)}: spostala in fuori o in avanti.`);
        if (b > 0.012) guaio(i, b, `la mano ${nome} entra nel corpo di ${cm(b)}: spostala in avanti o in fuori.`);
        const n = M.pose[i + 1]?.mani[j] ?? (M.ripete && i === M.pose.length - 1 ? M.pose[0].mani[j] : null);
        if (!n) return;
        const h = (i + 1) % M.pose.length;
        const w = tenuta(n, S[h], P, k as 1 | -1);
        const corre = lungo(meno(w.mano, t.mano)) / M.pose[h].in;
        if (corre > VELOCE) guaio(h, corre, `la mano ${nome} corre troppo (${corre.toFixed(1)} metri al secondo, al massimo ${VELOCE}): metti "in": ${(Math.ceil((lungo(meno(w.mano, t.mano)) / VELOCE) * 10) / 10).toFixed(1)} o di più.`);
        for (const u of [0.25, 0.5, 0.75]) {
          const c = nellaTesta(scheletro(P, colCorpo({}, corpoDi(M, quando[i] + M.pose[i].tiene + u * M.pose[h].in), 1, P)), tra(t.mano, w.mano, u));
          if (c > 0.02) guaio(h, c, `per arrivarci la mano ${nome} passa dentro la testa: aggiungi in mezzo una posa che ci gira attorno, per esempio «spalla_sua».`);
        }
      });
      for (const [j, g] of S[i].gambe.entries()) {
        const vuole = piu([(j ? -1 : 1) * 0.064 * H, q.caviglia * H, 0], j ? p.corpo.destro : p.corpo.sinistro);
        const corto = lungo(meno(vuole, g.da)) - (q.anca - q.caviglia) * H;
        if (corto > 0.02) guaio(i, corto, `il piede ${j ? "destro" : "sinistro"} non ci arriva: mancano ${cm(corto)}. Avvicinalo, o aggiungi «ginocchia».`);
      }
    });
  }
  for (const [i, { che }] of [...peggio].sort((a, b) => a[0] - b[0])) L.no(`${dove}, posa ${i + 1}`, che);
}
