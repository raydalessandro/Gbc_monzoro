// motore/solido/persona/scheletro.ts — dalla posa ai giunti: dove stanno bacino, busto, testa, braccia e gambe. Puro.
//
// Lo spazio della persona è in metri: lo zero è a terra sotto di lei, z è davanti, x è verso la sua sinistra.

import { lerp } from "../../numeri";
import { type M3, type V3, dopo, gira, giroX, giroY, giroZ, giuntura, lungoY, meno, per, piu, unita } from "../vet";
import type { Persona, PosaPersona } from "./posa";

export interface Arto {
  /** spalla o anca, gomito o ginocchio, polso o caviglia */
  da: V3;
  mezzo: V3;
  fine: V3;
  /** com'è girata la mano (o il piede) */
  R: M3;
}
export interface Scheletro {
  H: number;
  /** mezza larghezza del viso, in metri */
  U: number;
  bacino: { o: V3; R: M3 };
  /** la schiena: dal bacino (0) alle spalle (1), con quello che si piega in mezzo */
  schiena: (t: number) => { o: V3; R: M3 };
  testa: { o: V3; R: M3 };
  collo: V3;
  braccia: readonly [Arto, Arto];
  gambe: readonly [Arto, Arto];
}

/** Le altezze che non cambiano da un bambino all'altro se non col resto del corpo, in frazioni dell'altezza. */
export function quote(P: Persona) {
  const { spalle, vita } = P.misure;
  const k = spalle / 0.715;
  const g = vita / 0.51;
  return { anca: 0.42 * g, ginocchio: 0.247 * g, caviglia: 0.072, braccio: 0.158 * k, avambraccio: 0.142 * k, mano: 0.078 * k, ancaX: 0.055 * P.misure.pieno };
}

export function scheletro(P: Persona, posa: PosaPersona): Scheletro {
  const H = P.misure.alto;
  const U = P.misure.viso * H;
  const q = quote(P);
  const { spalle, vita, mento } = P.misure;
  const o: V3 = [posa.lato ?? 0, vita * H - (posa.giu ?? 0), posa.avanti ?? 0];
  const Rb = dopo(giroY(posa.bacino ?? 0), giroZ(posa.pende ?? 0));
  const L = (spalle - vita) * H;
  const [pi, to, inc] = [posa.piega ?? 0, posa.torce ?? 0, posa.inclina ?? 0];
  const vertebra = (t: number): M3 => dopo(Rb, dopo(giroY(to * t), dopo(giroX(pi * t), giroZ(inc * t))));
  const schiena = (t: number) => {
    // la strada della schiena si somma a pezzi: così si piega ad arco e non a libro
    let p = o;
    const n = 4;
    for (let i = 0; i < n; i++) p = piu(p, gira(vertebra(((i + 0.5) / n) * Math.max(0, t)), [0, (t * L) / n, 0]));
    return { o: p, R: vertebra(Math.max(0, t)) };
  };
  const alto = schiena(1);
  const resp = (posa.resp ?? 0) * 0.004 * H;
  const collo = piu(alto.o, gira(alto.R, [0, resp + 0.012 * H, -0.008 * H]));
  const perno = piu(alto.o, gira(alto.R, [0, (mento - spalle) * H - 0.01 * H + resp, 0]));
  const Rt = dopo(alto.R, dopo(giroY(posa.testaYaw ?? 0), dopo(giroX(posa.testaPitch ?? 0), giroZ(posa.testaRoll ?? 0))));
  const testa = { o: piu(perno, gira(Rt, [0, 1.18 * (P.tratti?.lungo ?? lerp(1, 0.9, P.misure.tondo)) * U + 0.01 * H, 0.18 * U])), R: Rt };

  const braccia = ([1, -1] as const).map((s, i): Arto => {
    // con la mantella addosso le mani stanno un po' avanti, fuori dai lembi
    const b = { ...(posa.mantella ? { avanti: 0.16, gomito: 0.5, fuori: 0.22 } : {}), ...posa.braccia?.[i] };
    const da = piu(alto.o, gira(alto.R, [s * P.misure.larghe * H, -0.012 * H + resp + (b.spalla ?? 0), 0]));
    const [a, c] = [q.braccio * H, q.avambraccio * H];
    let R: M3;
    let mezzo: V3;
    let fine: V3;
    if (b.mano) {
      const g = giuntura(da, b.mano, a, c, b.verso ?? gira(alto.R, [s * 0.5, -0.35, -1]));
      [mezzo, fine] = [g.mezzo, g.fine];
      const giu = unita(meno(fine, mezzo));
      // il pollice sta dalla parte da cui il gomito si piega
      R = b.verso && b.giro ? dopo(lungoY(giu, per(b.verso, -1)), b.giro) : lungoY(giu, meno(da, mezzo));
    } else {
      const A = dopo(alto.R, dopo(giroZ(s * (b.fuori ?? 0.2)), dopo(giroX(-(b.avanti ?? 0.03)), giroY(-s * (b.dentro ?? 0.3)))));
      const F = dopo(A, giroX(-(b.gomito ?? 0.22)));
      mezzo = piu(da, gira(A, [0, -a, 0]));
      fine = piu(mezzo, gira(F, [0, -c, 0]));
      R = dopo([per(F[0], -1), per(F[1], -1), F[2]], giroX(b.polso ?? 0));
    }
    return { da, mezzo, fine, R };
  });
  const gambe = ([1, -1] as const).map((s, i): Arto => {
    const da = piu(o, gira(Rb, [s * q.ancaX * H, (q.anca - vita) * H, 0]));
    const p = posa.piedi?.[i] ?? { a: [s * 0.064 * H, q.caviglia * H, 0] as V3, yaw: s * 0.3 };
    const yaw = p.yaw ?? s * 0.12;
    const g = giuntura(da, p.a, (q.anca - q.ginocchio) * H, (q.ginocchio - q.caviglia) * H, gira(dopo(Rb, giroY((yaw - (posa.bacino ?? 0)) * 0.5)), [0, 0, 1]));
    return { da, mezzo: g.mezzo, fine: g.fine, R: dopo(giroY(yaw), giroX(p.punta ?? 0)) };
  });
  return { H, U, bacino: { o, R: Rb }, schiena, testa, collo, braccia: braccia as unknown as [Arto, Arto], gambe: gambe as unknown as [Arto, Arto] };
}
