// scene/ciclabile.ts — prova di movimento: in quattro sulla ciclabile verso Cusago. Due a piedi, illpolli in bici a passo d'uomo, il gallo dietro.
//
// Le battute sono un segnaposto: il testo vero lo scrive chi fa il corto. I tempi sono stimati: con le voci vere si rifanno.

import type { Ripresa } from "../motore/solido/quadro";
import type { Battuta } from "../grammatica";
import { CICLABILE, RIPRESE } from "../luoghi/ciclabile";
import { gruppo } from "../movimenti/gruppo";
import { monta } from "./palco";

const [LUI, LEI, POLLI, GALLO] = ["signore_barba", "ragazza_felpa", "illpolli", "gallo"];
const BATTUTE: readonly Battuta[] = [
  { chi: LEI, t: 3.0, dura: 1.3, testo: "Ma a Cusago cosa c’è?" },
  { chi: POLLI, t: 6.0, dura: 0.6, testo: "Niente." },
  { chi: LEI, t: 8.2, dura: 1.5, testo: "E allora perché ci andiamo?" },
  { chi: LUI, t: 11.2, dura: 2.5, testo: "Perché il niente di Monzoro l’abbiamo già visto." },
  { chi: GALLO, t: 16.0, dura: 1.8, testo: "Dite che la strada va a Cusago." },
  { chi: GALLO, t: 18.5, dura: 2.2, testo: "La strada non va da nessuna parte. Sta lì." },
  { chi: GALLO, t: 21.4, dura: 1.1, testo: "Siete voi che andate." },
];
export const FINE = 29.5;
export const CORSETTE = [{ parte: -2, metri: 15.9, velocita: 0.87 }, { parte: 25.6, metri: 9, velocita: 2.1 }];
export const G = gruppo(CICLABILE, {
  da: [20, 0], a: "cusago", parte: -2, battute: BATTUTE, dura: FINE,
  chi: [
    { chi: LUI, fa: "cammina", avanti: -0.5, lato: 0.6, viso: (t) => ({ sorriso: -0.1, ciglio: t > 11 && t < 14 ? [0.4, 0.1] : [0, 0] }) },
    { chi: LEI, fa: "cammina", avanti: 0.3, lato: 0.05, viso: (t) => ({ sorriso: t > 14 && t < 16 ? 0.3 : 0 }) },
    { chi: POLLI, fa: "pedala", avanti: 1.2, lato: -0.72, viso: (t) => ({ sorriso: 0.05, ciglio: t > 5.8 && t < 7.5 ? [0.4, 0.1] : [0, 0] }) },
    // va con loro, si ferma per dirla bene, resta solo, corre
    { chi: GALLO, fa: "zampetta", avanti: -1.45, lato: -0.25, corsette: CORSETTE,
      tappe: [[0, { yaw: 0.2 }], [15.6, { yaw: 0.1, pitch: -0.08, apre: 0.3 }], [17.9, { yaw: 0, corpo: -0.2, gonfia: 0.7, pitch: -0.1 }], [21.2, { yaw: 0.15, corpo: -0.12, gonfia: 0.5, pitch: 0.02, apre: 0.5 }], [24.4, { yaw: -0.5, corpo: 0, gonfia: 0 }], [25.3, { yaw: 0 }]], fermo: [[22.5, 24.4]] },
  ],
  guarda: [[2.7, LEI, POLLI], [5.7, POLLI, LEI], [7.4, POLLI, "avanti"], [7.9, LEI, "terra"], [8.3, LEI, LUI], [10.9, LUI, LEI], [14.2, LUI, "avanti"], [14.6, LEI, "avanti"]],
});
const GAL = G.con(GALLO);
const D = RIPRESE;
const [LARGHE, STRETTE, SOLO] = [{ attorno: [0, 0.8, 0], raggio: 3.2 }, { attorno: [0, 1, 0.2], raggio: 2.2 }, { attorno: [0, 0.4, 0.4], raggio: 1.6 }] as const;
if (typeof window !== "undefined") monta({
  luogo: CICLABILE, ...G.scena,
  inquadra: [
    [0, G.segue(D.davanti), G.ombre(LARGHE)],
    [5.4, G.segue(D.fianco), G.ombre(LARGHE)],
    [9.9, G.segue(D.piedi), G.ombre(LARGHE)],
    [11.0, G.segue(D.mezzo), G.ombre(STRETTE)],
    // la camera sta col gallo: quando si ferma lui, gli altri escono di campo
    [15.4, GAL.segue(D.basso), GAL.ombre({ attorno: [0, 0.8, 1.2], raggio: 3 })],
    [18.3, GAL.segue(D.muso), GAL.ombre(SOLO)],
    [22.7, GAL.segue(D.restaSolo)(24), GAL.ombre({ attorno: [0, 0.8, 4.5], raggio: 7 })(24)],
  ],
});
