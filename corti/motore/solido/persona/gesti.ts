// motore/solido/persona/gesti.ts — le mani che fanno qualcosa: le forme della mano e i gesti con un nome. Puro.
//
// Un gesto dice solo dove finiscono polso, dita e gomito. Il modo di arrivarci è uguale per tutti e viene dal disegno animato:
// un filo di rincorsa dalla parte opposta, un arco e non una riga, il polso che resta indietro, le dita che si aprono per ultime.

import { clamp, lerp, TAU } from "../../numeri";
import { type M3, type V3, croce, dopo, gira, giuntura, lungoY, meno, per, piu, scalare, tra, trasposta, unita, versoGiro } from "../vet";
import type { Braccio, Dita, Persona, PosaPersona } from "./posa";
import { type Arto, type Scheletro, quote, scheletro } from "./scheletro";

export const MANO = {
  riposo: { dita: [0.2, 0.27, 0.33, 0.4], pollice: 0.3, apre: 0.1 },
  morbida: { dita: [0.04, 0.09, 0.13, 0.2], pollice: 0.15, apre: 0.45 },
  aperta: { dita: [-0.1, -0.12, -0.1, -0.05], pollice: -0.25, apre: 1 },
  pugno: { dita: [0.96, 1, 1, 0.98], pollice: 1, apre: 0 },
  indica: { dita: [-0.12, 0.8, 0.92, 0.96], pollice: 0.85, apre: 0 },
  presa: { dita: [0.42, 0.46, 0.5, 0.55], pollice: 0.55, apre: 0.25 },
} as const satisfies Record<string, Dita>;

export type NomeGesto = "indica" | "saluta" | "scalda" | "scherma" | "fianchi" | "nuca" | "stringe" | "porge" | "posa" | "impasta" | "tiene" | "porta";
export interface Gesto {
  /** quando il gesto si comincia a vedere, e quanto resta prima di tornare giù (secondi) */
  t: number;
  dura: number;
  fa: NomeGesto;
  /** quale braccio: 0 il sinistro, 1 il destro (se il gesto è a due mani non serve) */
  con?: 0 | 1;
  /** un punto del mondo: quello che si indica, o dove si posa la mano */
  a?: V3 | ((t: number) => V3);
  /** solo per `porta`: quando comincia a posare quello che ha in mano, e dove (il punto sotto la cosa). Ci mette POSARE secondi, poi conviene che il gesto finisca */
  poi?: { t: number; a: V3 };
  /** solo per `porta`: mezza larghezza di quello che tiene (m) */
  largo?: number;
}
export const POSARE = 1.25;

/** Dove porta un gesto: tutto nello spazio della persona. */
interface Arrivo {
  polso: V3;
  /** da che parte vanno le dita e dove guarda il palmo */
  dita: V3;
  palmo: V3;
  /** da che parte sta il gomito */
  gomito: V3;
  forma: Dita;
}
interface Dove {
  P: Persona;
  S: Scheletro;
  /** 1 il sinistro, −1 il destro */
  s: number;
  spalla: V3;
  /** da quanto dura il gesto, e il punto a cui è rivolto */
  x: number;
  a: V3 | null;
  /** quanto è avanti a posare la cosa (0…1), e quanto è larga (m) */
  giu: number;
  largo: number;
}
const liscia = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };

/** Il giro dell'impasto, un secondo e mezzo: si spinge coi polsi e col peso (`spinge` 0…1), si ripiega verso di sé sollevando (`alza`). `volte`: quante pieghe sono già fatte; la pasta gira mentre è sollevata, quindi il numero sale piano, non a scatti. */
export function impasto(x: number): { spinge: number; alza: number; volte: number } {
  const giri = Math.max(0, x) / 1.5;
  const volte = Math.floor(giri);
  const p = giri - volte;
  // ogni spinta è un po' diversa dalla precedente
  const forza = 0.88 + 0.12 * Math.sin(volte * 2.4);
  // parte piano, il peso arriva, e si ferma un attimo in fondo
  const spinge = forza * (p < 0.5 ? liscia(p / 0.4) ** 1.4 : 1 - liscia((p - 0.5) / 0.36));
  return { spinge, alza: Math.sin(Math.PI * clamp((p - 0.52) / 0.4)) ** 2, volte: volte + liscia((p - 0.52) / 0.4) };
}

const GESTI: Record<NomeGesto, { due?: true; /** quanto l'arco si allarga (1): di più se la mano deve passare attorno alla spalla */ arco?: number; /** quanto ci mette a salire (1) */ calma?: number; corpo?: (s: number, x: number, basso: number) => { torce?: number; inclina?: number; piega?: number; /** le ginocchia, e il sedere che va indietro (altezze) */ giu?: number; avanti?: number }; va: (q: Dove) => Arrivo }> = {
  indica: {
    corpo: (s) => ({ torce: -0.12 * s, inclina: 0.02 * s }),
    va: ({ P, S, s, spalla, a }) => {
      const d = unita(a ? meno(a, spalla) : [0.2 * s, 0.05, 1]);
      const q = quote(P);
      return { polso: piu(spalla, per(d, (q.braccio + q.avambraccio) * S.H * 0.95)), dita: d, palmo: [-0.75 * s, -0.65, 0], gomito: [0.5 * s, -0.8, -0.2], forma: MANO.indica };
    },
  },
  saluta: {
    corpo: (s) => ({ inclina: 0.05 * s }),
    va: ({ P, S, s, spalla, x }) => {
      // chi ha la testa grande per il suo corpo allarga il braccio, o la mano gli finisce sul viso
      const largo = 0.115 + 0.05 * P.misure.tondo;
      const onda = Math.sin(TAU * 2.1 * x) * clamp(x / 0.4);
      return { polso: piu(spalla, [(largo + 0.018 * onda) * s * S.H, (0.125 - 0.03 * P.misure.tondo) * S.H, 0.085 * S.H]), dita: [s * (0.12 + 0.42 * onda), 1, 0.05], palmo: [0, 0, 1], gomito: [0.75 * s, -0.75, -0.1], forma: MANO.aperta };
    },
  },
  scalda: {
    due: true,
    corpo: () => ({ piega: 0.09 }),
    va: ({ S, s, spalla, x }) => {
      const v = Math.sin(x * 1.7 + s);
      return { polso: piu(spalla, [-0.012 * s * S.H, (-0.105 + 0.006 * v) * S.H, (0.215 + 0.008 * Math.sin(x * 1.1 + 2 * s)) * S.H]), dita: [-0.12 * s, 0.86, 0.42], palmo: [-0.1 * s, -0.42, 0.88], gomito: [0.45 * s, -0.85, -0.3], forma: MANO.morbida };
    },
  },
  scherma: {
    arco: 2.3,
    calma: 1.2,
    corpo: () => ({ piega: 0.03 }),
    va: ({ S, s }) => {
      const p = (v: V3) => piu(S.testa.o, gira(S.testa.R, per(v, S.U)));
      return { polso: p([1.02 * s, 0.52, 1.02]), dita: gira(S.testa.R, [-1 * s, 0.16, 0.12]), palmo: gira(S.testa.R, [0.1 * s, -0.95, 0.3]), gomito: [0.85 * s, -0.5, 0.1], forma: { ...MANO.morbida, apre: 0 } };
    },
  },
  fianchi: {
    due: true,
    va: ({ P, S, s }) => ({ polso: piu(S.bacino.o, gira(S.bacino.R, [0.135 * s * S.H * P.misure.pieno, 0.028 * S.H, -0.004 * S.H])), dita: [-0.62 * s, -0.42, 0.66], palmo: [-0.72 * s, -0.1, -0.68], gomito: [1 * s, 0.1, -0.35], forma: MANO.presa }),
  },
  nuca: {
    arco: 2.6,
    calma: 1.35,
    corpo: (s) => ({ inclina: -0.03 * s }),
    va: ({ S, s, x }) => {
      const g = Math.sin(TAU * 2.6 * x) * 0.05 * clamp((x - 0.45) * 4);
      const p = (v: V3) => piu(S.testa.o, gira(S.testa.R, per(v, S.U)));
      return { polso: p([1.42 * s, 0.1 + g, -0.45]), dita: gira(S.testa.R, [-0.55 * s, 0.8, -0.22]), palmo: gira(S.testa.R, [-0.85 * s, -0.5, 0.1]), gomito: [0.95 * s, -0.35, 0.1], forma: MANO.presa };
    },
  },
  stringe: {
    corpo: () => ({ piega: 0.07 }),
    va: ({ S, s }) => {
      const { o, R } = S.schiena(0.72);
      return { polso: piu(o, gira(R, [0.045 * s * S.H, 0, 0.115 * S.H])), dita: gira(R, [-0.88 * s, 0.46, 0.05]), palmo: gira(R, [0, 0, -1]), gomito: [0.7 * s, -0.75, 0], forma: MANO.pugno };
    },
  },
  porge: {
    due: true,
    corpo: () => ({ piega: 0.06 }),
    va: ({ S, s, a }) => {
      const { o, R } = S.schiena(0.42);
      const c = a ?? piu(o, gira(R, [0, 0, 0.25 * S.H]));
      return { polso: piu(c, [0.062 * s * S.H, -0.01 * S.H, -0.03 * S.H]), dita: [-0.42 * s, 0.05, 0.9], palmo: [-0.62 * s, 0.78, 0], gomito: [0.35 * s, -0.9, -0.3], forma: MANO.presa };
    },
  },
  // una cosa lunga e sottile nel pugno, dritta davanti a sé (il bastoncino): il pollice sta in alto
  tiene: {
    va: ({ S, s, spalla, x }) => ({ polso: piu(spalla, [(0.012 + 0.004 * Math.sin(x * 0.9)) * s * S.H, (-0.2 + 0.006 * Math.sin(x * 1.3)) * S.H, 0.165 * S.H]), dita: [-0.5 * s, 0.12, 0.85], palmo: [-0.85 * s, 0, -0.5], gomito: [0.35 * s, -0.9, -0.35], forma: { dita: [0.8, 0.84, 0.86, 0.88], pollice: 0.8, apre: 0 } }),
  },
  // una cosa tonda tenuta dai lati con due mani davanti alla pancia (la pagnotta); poi, se c'è `poi`, giù a posarla piegando le ginocchia
  porta: {
    due: true,
    corpo: (_s, _x, basso) => ({ piega: 0.05 + 1.32 * basso, giu: 0.24 * basso, avanti: 0.015 * basso }),
    va: ({ S, s, a, giu, largo }) => {
      const { o, R } = S.schiena(0.3);
      const qui = piu(o, gira(R, [0, 0, 0.1 * S.H + largo]));
      const u = liscia(giu / 0.92);
      const c = a ? piu(tra(qui, a, u), [0, 0.05 * S.H * Math.sin(Math.PI * u) ** 2, 0]) : qui;
      return { polso: piu(c, [s * (largo + 0.014 * S.H), 0.042 * S.H, -0.042 * S.H]), dita: [-0.2 * s, -0.12, 0.95], palmo: [-0.95 * s, 0.22 * (1 - u), -0.15], gomito: [0.6 * s, -0.75, -0.35], forma: { dita: [0.1, 0.12, 0.16, 0.22], pollice: 0.35, apre: 0.25 } };
    },
  },
  // le mani sull'impasto che sta in `a` (il punto del tavolo sotto la pasta)
  impasta: {
    due: true,
    calma: 1.4,
    corpo: (_s, x) => { const { spinge } = impasto(x - 0.6); return { piega: 0.13 + 0.17 * spinge }; },
    va: ({ S, s, a, x }) => {
      const { spinge, alza } = impasto(x - 0.6);
      const c = a ?? [0, S.H * 0.52, 0.36 * S.H];
      const alto = 0.122 - 0.05 * spinge + 0.04 * alza;
      return { polso: piu(c, [(0.052 + 0.012 * alza) * s * S.H, alto * S.H, (-0.09 + 0.085 * spinge - 0.02 * alza) * S.H]), dita: [-0.2 * s, -0.42 + 0.2 * spinge - 0.2 * alza, 0.9], palmo: [-0.12 * s, -0.95, -0.25], gomito: [0.62 * s, -0.5, -0.6], forma: { ...MANO.morbida, dita: [0.22, 0.2, 0.22, 0.28].map((d) => d + 0.3 * alza) as unknown as Dita["dita"], apre: 0.35 } };
    },
  },
  posa: {
    corpo: (s) => ({ inclina: -0.02 * s, torce: -0.06 * s }),
    va: ({ S, s, spalla, a }) => {
      const c = a ?? piu(spalla, [0.25 * s * S.H, -0.05 * S.H, 0]);
      const d = unita(meno(c, spalla));
      const piano = unita([d[0], 0, d[2]]);
      return { polso: piu(meno(c, per(piano, 0.05 * S.H)), [0, 0.026 * S.H, 0]), dita: [piano[0], -0.18, piano[2]], palmo: [0, -1, 0], gomito: [0.5 * s, -0.8, -0.3], forma: MANO.morbida };
    },
  },
};

const SALE = 0.44;
const SCENDE = 0.55;
/** chi si è chinato si rialza con calma, dopo che le mani hanno lasciato */
const RIALZA = 0.95;
/** Quanto si è dentro un gesto: poco sotto zero nella rincorsa, poco sopra uno quando arriva, uno finché resta. */
export function quanto(x_: number, dura: number, calma = 1, scende = SCENDE): number {
  if (x_ <= 0 || x_ >= dura + scende) return 0;
  const x = x_ / calma;
  const su = (x < 0.13 ? -0.05 * liscia(x / 0.13) : lerp(-0.05, 1, liscia((x - 0.13) / (SALE - 0.05)))) + 0.055 * Math.sin(Math.PI * clamp((x - 0.42) / 0.36)) ** 2;
  return su * (1 - liscia((x_ - dura) / scende));
}

/** Com'è messo un braccio, detto in modo che si possa mescolare con un altro. */
interface Stato {
  polso: V3;
  gomito: V3;
  /** la mano rispetto all'avambraccio */
  giro: M3;
  forma: Dita;
}
const telaio = (da: V3, polso: V3, gomito: V3, a: number, c: number): M3 => {
  const g = giuntura(da, polso, a, c, gomito);
  return lungoY(unita(meno(g.fine, g.mezzo)), per(gomito, -1));
};
const fuoriAsse = (b: Arto): V3 => {
  const u = unita(meno(b.fine, b.da));
  const d = meno(b.mezzo, b.da);
  return unita(meno(d, per(u, scalare(d, u))));
};
const mescolaDita = (a: Dita, b: Dita, u: number): Dita => ({ dita: a.dita.map((x, i) => lerp(x, b.dita[i], u)) as unknown as Dita["dita"], pollice: lerp(a.pollice, b.pollice, u), apre: lerp(a.apre, b.apre, u) });
export const ditaDaPugno = (p: number): Dita => ({ dita: [p - 0.05, p, p + 0.04, p + 0.1], pollice: p, apre: 0.1 });

/** La posa con dentro i gesti di quel momento. `verso` porta un punto del mondo nello spazio della persona. */
export function conGesti(P: Persona, posa: PosaPersona, G: readonly Gesto[], t: number, verso: (p: V3) => V3): PosaPersona {
  const vivi = G.filter((g) => t > g.t && t < g.t + g.dura + (g.poi ? RIALZA : SCENDE) + 0.2);
  if (!vivi.length) return posa;
  // il corpo accompagna il braccio
  let [torce, inclina, piega, giu, avanti] = [posa.torce ?? 0, posa.inclina ?? 0, posa.piega ?? 0, posa.giu ?? 0, posa.avanti ?? 0];
  const posando = (g: Gesto) => (g.poi ? clamp((t - g.poi.t) / POSARE) : 0);
  for (const g of vivi) {
    // più in basso è il posto dove si posa, più ci si piega
    const basso = g.poi ? liscia(posando(g)) * clamp((0.5 * P.misure.alto - verso(g.poi.a)[1]) / (0.3 * P.misure.alto)) : 0;
    const c = GESTI[g.fa].corpo?.(g.con ? -1 : 1, t - g.t, basso);
    const u = quanto(t - g.t, g.dura, GESTI[g.fa].calma, g.poi ? RIALZA : SCENDE);
    torce += u * (c?.torce ?? 0);
    inclina += u * (c?.inclina ?? 0);
    piega += u * (c?.piega ?? 0);
    giu += u * (c?.giu ?? 0) * P.misure.alto;
    avanti += u * (c?.avanti ?? 0) * P.misure.alto;
  }
  const col = { ...posa, torce, inclina, piega, giu, avanti, testaPitch: (posa.testaPitch ?? 0) - 0.7 * (piega - (posa.piega ?? 0)), testaYaw: (posa.testaYaw ?? 0) - (torce - (posa.torce ?? 0)) };
  const S = scheletro(P, col);
  const q = quote(P);
  const [a, c] = [q.braccio * S.H, q.avambraccio * S.H];
  const braccia = ([0, 1] as const).map((i): Braccio => {
    const miei = vivi.filter((g) => GESTI[g.fa].due || (g.con ?? 0) === i);
    const b = col.braccia?.[i] ?? {};
    if (!miei.length) return b;
    const s = i ? -1 : 1;
    const arto = S.braccia[i];
    const g0 = fuoriAsse(arto);
    let st: Stato = { polso: arto.fine, gomito: g0, giro: dopo(trasposta(telaio(arto.da, arto.fine, g0, a, c)), arto.R), forma: b.dita ?? ditaDaPugno(b.pugno ?? 0.25) };
    let spalla = 0;
    for (const g of miei) {
      // due mani non partono mai insieme: la seconda arriva un attimo dopo, e mai nello stesso punto
      const dopo_ = GESTI[g.fa].due && g.fa !== "porta" && i !== (g.con ?? 0);
      const x = t - g.t - (dopo_ ? 0.09 : 0);
      const mondo = g.poi?.a ?? (typeof g.a === "function" ? g.a(t) : g.a);
      const v0 = GESTI[g.fa].va({ P, S, s, spalla: arto.da, x, a: mondo ? verso(mondo) : null, giu: posando(g), largo: g.largo ?? 0.06 * S.H });
      const v = dopo_ && g.fa !== "fianchi" ? { ...v0, polso: piu(v0.polso, [0, -0.014 * S.H, -0.012 * S.H]) } : v0;
      const [u, uMano, uDita] = [0, 0.06, 0.1].map((d) => quanto(x - d, g.dura, GESTI[g.fa].calma));
      // X è il palmo (per il sinistro), Y le dita
      const Y = unita(v.dita);
      const X = unita(meno(per(v.palmo, s), per(Y, scalare(per(v.palmo, s), Y))));
      const gomito = unita(v.gomito);
      const giro = dopo(trasposta(telaio(arto.da, v.polso, gomito, a, c)), [X, Y, croce(X, Y)]);
      // la strada è un arco: passa un po' in fuori e in avanti
      const arco = Math.sin(Math.PI * clamp(u)) * 0.05 * S.H * (GESTI[g.fa].arco ?? 1);
      st = {
        polso: piu(tra(st.polso, v.polso, u), [0.7 * s * arco, 0, 0.8 * arco]),
        gomito: unita(tra(st.gomito, gomito, clamp(u))),
        giro: versoGiro(st.giro, giro, uMano),
        forma: mescolaDita(st.forma, v.forma, uDita),
      };
      spalla = lerp(spalla, clamp((v.polso[1] - arto.da[1]) / (0.25 * S.H) + 0.45, 0, 1) * 0.026 * S.H, clamp(u));
    }
    return { ...b, mano: st.polso, verso: st.gomito, giro: st.giro, dita: st.forma, spalla };
  });
  return { ...col, braccia: braccia as unknown as [Braccio, Braccio] };
}
