// nuovi/pezzi.ts — i pezzi con cui si compone un luogo nuovo: quelli dei luoghi già fatti, più qualcuno disegnato apposta. Ognuno attorno al proprio zero, la faccia verso +z. Puro.
//
// Di ogni pezzo si dice quanto ingombra (così nessuno ci finisce dentro), dove ci si siede, e se fa luce. I numeri dei pezzi sono quelli di luogo.ts.

import { clamp, dado, lerp, TAU } from "../motore/numeri";
import { type Colore, type Maglia, mescola } from "../motore/solido/maglia";
import { alberello, cespuglio } from "../motore/solido/natura";
import { type V3, giroX, giroZ } from "../motore/solido/vet";
import { BERLINA, FAMILIARE, FURGONE, UTILITARIA, auto } from "../luoghi/auto";
import { SCIVOLI, SEDUTA_PANCA, canestro, conifera, fontanella, globo, lanterna, panca, porta, scivolo } from "../luoghi/campetto_pezzi";
import { LAMPADA, lampione, palo, panettone, ringhiera, spoglio } from "../luoghi/ciclabile_pezzi";
import { ombrellone, sedia, tavolo, vaso } from "../luoghi/osteria";
import { lattina } from "../luoghi/panchina";
import { LETTERE } from "../persone/lettere";

export interface Dati { col?: Colore; testo?: string; seme: number; acceso: boolean; giorno: boolean }
export interface Tipo {
  che: string;
  /** quanto ingombra: larghezza e profondità, il centro lungo z, e l'altezza (metri) */
  ingombro: { w: number; d: number; z?: number; h: number };
  /** ci si siede: dove, e quanto è alta la seduta. `""` è il posto unico */
  siede?: Readonly<Record<string, { x: number; z: number; seduta: number }>>;
  /** dove sta la lampada, e che luce fa */
  luce?: { dove: V3; colore: Colore; raggio: number };
  colore?: true;
  testo?: true;
  disegna: (m: Maglia, d: Dati) => void;
}
const uguale = (c: Colore) => c;
const FERRO: Colore = [0.17, 0.2, 0.2];
const CEMENTO: Colore = [0.46, 0.45, 0.43];
const BIANCO: Colore = [0.84, 0.82, 0.76];
const SPENTA: Colore = [0.1, 0.11, 0.15];

/** Una parola fatta di tubi, alta `alta`, col centro in basso in `o`. Se è larga più di `largo` si stringe. `spesso`: 1 un tubo tondo, quasi 0 una pennellata. */
export function parola(m: Maglia, testo: string, o: V3, alta: number, largo: number, grosso: number, col: Colore, con: "luce" | "liscio", id = 0, spesso = 1): void {
  const L = [...testo].map((c) => LETTERE[c]);
  const tutto = L.reduce((s, l) => s + l.largo + 0.2, -0.2);
  const k = Math.min(alta, largo / tutto);
  let x = o[0] - (tutto * k) / 2;
  for (const l of L) {
    for (const T of l.tratti) m.tubo(T.map(([a, b]) => [x + a * k, o[1] + b * k, o[2], grosso * k, grosso * k * spesso]), { con, id, col }, { giro: 7, fitto: 2 });
    x += (l.largo + 0.2) * k;
  }
}
const seduti = (x: number, z: number, seduta: number) => ({ sinistra: { x: -x, z, seduta }, destra: { x, z, seduta } });
const macchina = (A: typeof UTILITARIA, che: string): Tipo => ({ che, colore: true, ingombro: { w: A.larga, d: A.lunga, h: A.vetri.tetto }, disegna: (m, { col }) => auto(m, col ? { ...A, col } : A, 173) });

export const PEZZI = {
  panca: { che: "una panchina di listelli, da due", ingombro: { w: 1.8, d: 0.7, z: -0.05, h: 0.86 }, siede: seduti(0.42, 0, SEDUTA_PANCA), disegna: (m, { seme }) => panca(m, seme) },
  sedia: { che: "una sedia di plastica coi braccioli, da osteria", ingombro: { w: 0.55, d: 0.55, h: 0.9 }, siede: { "": { x: 0, z: 0, seduta: 0.44 } }, colore: true, disegna: (m, { col }) => sedia(m, col ?? BIANCO, 173) },
  tavolino: { che: "un tavolino di plastica con due birre, le carte e il posacenere", ingombro: { w: 0.82, d: 0.82, h: 0.75 }, colore: true, disegna: (m, { col, seme }) => tavolo(m, col ?? BIANCO, 170, seme) },
  muretto: {
    che: "un muretto basso di cemento, lungo due metri: ci si siede", ingombro: { w: 2, d: 0.36, h: 0.45 }, siede: seduti(0.5, 0.04, 0.45),
    disegna: (m) => { m.scatola([0, 0, 0], [2, 0.39, 0.3], { con: "pietra", id: 150, col: CEMENTO }, 6); m.scatola([0, 0.39, 0], [2.04, 0.06, 0.36], { con: "pietra", id: 151, col: [0.56, 0.55, 0.52] }, 6); },
  },
  scivolo: { che: "la casetta coi due scivoli dei bambini: ci si siede in fondo", ingombro: { w: 2.6, d: 3.6, z: -1.6, h: 2.4 }, siede: { rosso: { ...SCIVOLI.rosso, seduta: SCIVOLI.seduta }, giallo: { ...SCIVOLI.giallo, seduta: SCIVOLI.seduta } }, disegna: (m) => scivolo(m) },
  lampione: { che: "il lampione stradale, alto, col braccio in avanti", ingombro: { w: 0.3, d: 0.3, h: 5.5 }, luce: { dove: [0, LAMPADA.alta - 0.5, LAMPADA.sporge + 0.3], colore: [0.95, 0.72, 0.4], raggio: 8.5 }, disegna: (m, { acceso }) => lampione(m, acceso, uguale) },
  globo: { che: "un lampione col globo, da giardinetto", ingombro: { w: 0.25, d: 0.25, h: 2.8 }, luce: { dove: [0, 2.4, 0.5], colore: [0.95, 0.68, 0.34], raggio: 6.5 }, disegna: (m, { acceso }) => globo(m, 2.55, acceso) },
  lanterna: { che: "un lampione a lanterna, scuro", ingombro: { w: 0.25, d: 0.25, h: 2.75 }, luce: { dove: [0, 2.35, 0.45], colore: [0.9, 0.66, 0.34], raggio: 6 }, disegna: (m, { acceso }) => lanterna(m, 2.6, acceso) },
  insegna: {
    che: "un'insegna su due pali con una parola; di sera la parola è accesa", ingombro: { w: 2.2, d: 0.3, h: 3.3 }, colore: true, testo: true, luce: { dove: [0, 2.7, 0.7], colore: [0.6, 0.42, 0.26], raggio: 4 },
    disegna: (m, { col = [0.2, 0.09, 0.09], testo = "", acceso, giorno }) => {
      for (const x of [-0.85, 0.85]) m.tubo([[x, 0, 0, 0.04], [x, 3.2, 0, 0.04]], { con: "liscio", id: 165, col: FERRO }, { giro: 10 });
      m.scatola([0, 2.4, 0.06], [2.2, 0.82, 0.1], { con: "liscio", id: 166, col }, 4);
      m.scatola([0, 2.36, 0.05], [2.28, 0.9, 0.06], { con: "liscio", id: 167, col: mescola(col, [0, 0, 0], 0.4) }, 4);
      parola(m, testo, [0, 2.58, 0.135], 0.46, 1.9, 0.065, acceso && !giorno ? [1, 0.85, 0.58] : giorno ? BIANCO : [0.3, 0.29, 0.3], acceso && !giorno ? "luce" : "liscio");
    },
  },
  cartello: {
    che: "un cartello blu su un palo, con una parola", ingombro: { w: 1.2, d: 0.15, h: 2.6 }, colore: true, testo: true,
    disegna: (m, { col = [0.05, 0.2, 0.5], testo = "" }) => {
      m.tubo([[0, 0, 0, 0.03], [0, 2.6, 0, 0.03]], { con: "liscio", id: 169, col: [0.44, 0.46, 0.47] }, { giro: 10 });
      m.scatola([0, 2.1, 0.045], [1.2, 0.42, 0.02], { con: "liscio", id: 168, col: BIANCO }, 2);
      m.scatola([0, 2.12, 0.05], [1.16, 0.38, 0.02], { con: "liscio", id: 168, col }, 2);
      parola(m, testo, [0, 2.2, 0.062], 0.21, 1.02, 0.075, BIANCO, "liscio");
    },
  },
  distributore: {
    che: "il distributore di bibite, acceso anche quando è tutto spento intorno", ingombro: { w: 0.95, d: 0.8, h: 1.85 }, colore: true, luce: { dove: [0, 1.2, 0.95], colore: [0.55, 0.62, 0.68], raggio: 3.4 },
    disegna: (m, { col = [0.42, 0.1, 0.1], seme, acceso, giorno }) => {
      const r = dado(seme);
      const vivo = acceso && !giorno;
      m.scatola([0, 0.06, 0], [0.92, 1.78, 0.74], { con: "liscio", id: 176, col }, 4);
      m.scatola([0, 0, 0], [0.86, 0.06, 0.66], { con: "liscio", id: 177, col: [0.07, 0.07, 0.08] });
      m.scatola([-0.1, 0.62, 0.372], [0.62, 1.08, 0.01], { con: vivo ? "luce" : "liscio", id: 178, col: vivo ? [0.8, 0.86, 0.9] : [0.16, 0.18, 0.2] });
      for (let j = 0; j < 4; j++) {
        m.scatola([-0.1, 0.64 + j * 0.265, 0.388], [0.62, 0.018, 0.03], { con: "liscio", id: 179, col: [0.2, 0.2, 0.22] });
        for (let i = 0; i < 6; i++) m.dove([-0.345 + i * 0.098, 0.658 + j * 0.265, 0.4], giroZ(0), () => lattina(m, ([[0.72, 0.2, 0.16], [0.3, 0.42, 0.3], [0.75, 0.55, 0.16], [0.2, 0.3, 0.5]] as const)[Math.floor(r() * 4)], 180));
      }
      m.scatola([0.33, 0.95, 0.374], [0.14, 0.5, 0.012], { con: "liscio", id: 181, col: [0.1, 0.1, 0.12] });
      m.scatola([0.33, 1.32, 0.382], [0.09, 0.05, 0.01], { con: vivo ? "luce" : "liscio", id: 0, col: vivo ? [0.4, 0.85, 0.5] : SPENTA });
      m.scatola([-0.1, 0.24, 0.374], [0.6, 0.2, 0.014], { con: "liscio", id: 181, col: [0.05, 0.05, 0.06] });
    },
  },
  cassonetto: {
    che: "il cassonetto dell'immondizia, col coperchio che non chiude", ingombro: { w: 1.4, d: 1.05, h: 1.35 }, colore: true,
    disegna: (m, { col = [0.16, 0.3, 0.2] }) => {
      const scuro = mescola(col, [0, 0, 0], 0.4);
      m.foglio(4, 6, (u, v) => { const [a, b] = ([[-1, 1], [1, 1], [1, -1], [-1, -1], [-1, 1]] as const)[Math.round(u * 4)]; const k = lerp(0.86, 1, v); return [a * 0.66 * k, 0.18 + 0.92 * v, b * 0.48 * k]; }, { con: "liscio", id: 171, col });
      for (const x of [-0.45, 0, 0.45]) m.scatola([x, 0.22, 0.46], [0.05, 0.82, 0.05], { con: "liscio", id: 172, col: scuro }, 3);
      m.scatola([0, 1.08, 0], [1.4, 0.05, 1.03], { con: "liscio", id: 172, col: scuro });
      m.dove([0, 1.13, -0.46], giroX(-0.14), () => m.scatola([0, 0, 0.48], [1.36, 0.1, 0.98], { con: "liscio", id: 173, col: mescola(col, [1, 1, 1], 0.08) }, 3));
      m.palla([0.28, 1.16, 0.34], [0.26, 0.13, 0.17], { con: "stoffa", id: 174, col: [0.12, 0.12, 0.15] }, 16, 9);
      for (const x of [-0.5, 0.5]) for (const z of [-0.34, 0.34]) m.palla([x, 0.09, z], [0.04, 0.09, 0.09], { con: "liscio", id: 175, col: [0.06, 0.06, 0.07] }, 10, 8);
    },
  },
  cestino: {
    che: "un cestino pieno che nessuno svuota", ingombro: { w: 0.45, d: 0.45, h: 0.75 },
    disegna: (m) => {
      m.foglio(28, 6, (u, v) => { const a = u * TAU; const q = 0.19 + 0.025 * v; return [Math.sin(a) * q, 0.12 + 0.52 * v, Math.cos(a) * q]; }, { con: "liscio", id: 168, col: (u) => mescola([0.2, 0.3, 0.24], [0.08, 0.12, 0.1], 0.5 + 0.5 * Math.sin(u * TAU * 14)) }, { tondo: true });
      m.tubo([[0, 0, -0.24, 0.022], [0, 0.72, -0.24, 0.022]], { con: "liscio", id: 165, col: FERRO }, { giro: 8 });
      m.palla([0, 0.63, 0], [0.2, 0.1, 0.2], { con: "stoffa", id: 169, col: [0.13, 0.13, 0.15] }, 16, 8);
    },
  },
  bidone: {
    che: "un bidone di latta col fuoco dentro", ingombro: { w: 0.65, d: 0.65, h: 1.15 }, luce: { dove: [0, 1.25, 0.25], colore: [1.25, 0.55, 0.18], raggio: 4.5 },
    disegna: (m, { seme, acceso }) => {
      const r = dado(seme);
      const giro = (y: number, q: number, a: number): V3 => [Math.sin(a) * q, y, Math.cos(a) * q];
      m.foglio(32, 18, (u, v) => giro(0.88 * v, 0.29 + 0.012 * Math.max(0, Math.sin(v * Math.PI * 6)) ** 6, u * TAU), { con: "liscio", id: 182, col: (u, v) => mescola([0.36, 0.2, 0.13], [0.12, 0.1, 0.1], clamp(0.5 + 0.5 * Math.sin(u * 19 + v * 7) * Math.sin(v * 11 - u * 5) + 0.5 * v ** 4)) }, { tondo: true });
      m.foglio(24, 2, (u, v) => giro(0.8, 0.28 * (1 - v), u * TAU), { con: acceso ? "luce" : "liscio", id: 183, col: acceso ? [0.9, 0.34, 0.08] : [0.08, 0.07, 0.07] });
      // le lingue: quelle dietro rosse e larghe, quelle davanti gialle e corte
      if (acceso) for (let i = 0; i < 16; i++) {
        const [k, a, pende] = [i / 15, r() * TAU, 0.1 * (r() - 0.5)];
        const [x, z, h] = [Math.sin(a) * 0.19 * Math.sqrt(r()), lerp(-0.14, 0.16, k), lerp(0.5, 0.2, k) * lerp(0.7, 1.15, r())];
        m.tubo([[x, 0.78, z, 0.055], [x + pende, 0.8 + h * 0.4, z, 0.046], [x - pende * 0.6, 0.8 + h * 0.75, z, 0.02], [x + pende * 0.4, 0.8 + h, z, 0.003]], { con: "luce", id: 0, col: mescola([0.86, 0.22, 0.05], [1, 0.78, 0.3], k) }, { giro: 8, fitto: 5 });
      }
    },
  },
  ombrellone: { che: "l'ombrellone rosso e bianco da bar", ingombro: { w: 0.4, d: 0.4, h: 2.45 }, disegna: (m) => ombrellone(m, 185, 0.2) },
  vaso: { che: "una cassetta di cotto col lauro", ingombro: { w: 0.96, d: 0.34, h: 1 }, disegna: (m, { seme }) => vaso(m, 164, [[-0.3, 0.86], [0, 1], [0.3, 0.9]], seme) },
  porta: { che: "la porta da calcetto con la rete", ingombro: { w: 3.2, d: 1.2, z: -0.55, h: 2.1 }, disegna: (m) => porta(m, 0.004) },
  canestro: { che: "il canestro da basket", ingombro: { w: 0.3, d: 0.3, h: 3.4 }, disegna: (m) => canestro(m, 0.004) },
  fontanella: { che: "la fontanella di ghisa", ingombro: { w: 0.5, d: 0.6, h: 1.16 }, disegna: (m) => fontanella(m) },
  ringhiera: { che: "una ringhiera nera, lunga due metri", ingombro: { w: 2, d: 0.1, h: 0.98 }, disegna: (m) => ringhiera(m, 2, 0, uguale) },
  panettone: { che: "il panettone giallo di cemento, contro le macchine", ingombro: { w: 0.5, d: 0.5, h: 0.4 }, disegna: (m, { seme }) => panettone(m, uguale, seme) },
  palo: { che: "il palo della luce, alto, senza lampada", ingombro: { w: 0.35, d: 0.35, h: 8 }, disegna: (m) => palo(m, 8, uguale) },
  cabina: {
    che: "una cabina del telefono che non serve più a nessuno, con la luce dentro", ingombro: { w: 1, d: 1, h: 2.35 }, luce: { dove: [0, 1.9, 0.8], colore: [0.5, 0.56, 0.5], raggio: 3 },
    disegna: (m, { acceso, giorno }) => {
      const rosso: Colore = [0.5, 0.12, 0.1];
      for (const x of [-0.46, 0.46]) for (const z of [-0.46, 0.46]) m.scatola([x, 0, z], [0.07, 2.2, 0.07], { con: "liscio", id: 186, col: rosso }, 3);
      m.scatola([0, 2.2, 0], [1.04, 0.16, 1.04], { con: "liscio", id: 187, col: rosso }, 2);
      m.scatola([0, 2.18, 0], [0.8, 0.02, 0.8], { con: acceso && !giorno ? "luce" : "liscio", id: 188, col: acceso && !giorno ? [0.8, 0.88, 0.8] : SPENTA });
      m.scatola([0, 0, 0], [1, 0.05, 1], { con: "liscio", id: 187, col: [0.3, 0.3, 0.3] });
      m.scatola([0, 0.05, -0.47], [0.86, 2.13, 0.02], { con: "liscio", id: 189, col: [0.24, 0.28, 0.27] }, 3);
      for (const x of [-0.46, 0.46]) for (const y of [0.75, 1.45]) m.scatola([x, y, 0], [0.04, 0.05, 0.9], { con: "liscio", id: 186, col: rosso });
      m.scatola([0, 1.05, -0.38], [0.34, 0.5, 0.14], { con: "liscio", id: 172, col: [0.13, 0.14, 0.15] });
      m.tubo([[-0.1, 1.16, -0.29, 0.024], [-0.1, 1.42, -0.29, 0.024]], { con: "liscio", id: 173, col: [0.05, 0.05, 0.06] }, { giro: 8 });
    },
  },
  albero: { che: "un albero con le foglie", ingombro: { w: 0.4, d: 0.4, h: 5 }, disegna: (m, { seme, giorno }) => alberello(m, [0, 0, 0], 5, giorno ? [0.3, 0.4, 0.2] : [0.2, 0.26, 0.17], seme) },
  albero_spoglio: { che: "un albero senza foglie", ingombro: { w: 0.4, d: 0.4, h: 5.5 }, disegna: (m, { seme }) => spoglio(m, 5.5, seme, uguale) },
  abete: { che: "un abete", ingombro: { w: 1, d: 1, h: 5 }, disegna: (m, { seme, giorno }) => conifera(m, 5, 1.5, giorno ? [0.2, 0.32, 0.2] : [0.13, 0.2, 0.15], seme) },
  cespuglio: { che: "un cespuglio", ingombro: { w: 1.2, d: 1, h: 0.9 }, disegna: (m, { seme, giorno }) => cespuglio(m, [0, 0, 0], 1.2, 0.9, giorno ? [0.27, 0.37, 0.18] : [0.17, 0.23, 0.14], seme) },
  lattine: { che: "tre lattine vuote per terra", ingombro: { w: 0, d: 0, h: 0.1 }, disegna: (m, { seme }) => { const r = dado(seme); for (const c of [[0.7, 0.2, 0.16], [0.3, 0.42, 0.3], [0.68, 0.5, 0.16]] as const) m.dove([lerp(-0.4, 0.4, r()), 0.033, lerp(-0.3, 0.3, r())], giroZ(-1.57), () => lattina(m, c, 172)); } },
  utilitaria: macchina(UTILITARIA, "un'auto piccola, alta e squadrata"),
  familiare: macchina(FAMILIARE, "una familiare lunga, con le barre sul tetto"),
  berlina: macchina(BERLINA, "una berlina col baule"),
  furgone: macchina(FURGONE, "il furgone bianco. Ce n'è sempre uno"),
} as const satisfies Record<string, Tipo>;
export type NomePezzo = keyof typeof PEZZI;

// ------------------------------------------------------------------ per terra e sul fondo --
export const TERRE = {
  asfalto: { che: "asfalto", con: "liscio", col: [0.36, 0.36, 0.38] }, cemento: { che: "cemento a lastre", con: "pietra", col: [0.48, 0.47, 0.45], lastra: 1.5 }, mattoni: { che: "autobloccanti rossi", con: "pietra", col: [0.46, 0.27, 0.21], lastra: 0.4 },
  erba: { che: "un prato", con: "erba", col: [0.24, 0.32, 0.13] }, terra: { che: "terra battuta", con: "terra", col: [0.4, 0.31, 0.21] },
} as const satisfies Record<string, { che: string; con: "liscio" | "pietra" | "erba" | "terra"; col: Colore; lastra?: number }>;

/** Il fondo: `z` è dove comincia la facciata; ci si può scrivere sopra se `scrive`. */
export interface Fondo { che: string; z: number; /** ci si scrive sopra: quanto stacca la vernice dal fondo (metri) */ scrive?: number; disegna: (m: Maglia, d: { giorno: boolean; acceso: boolean; seme: number }) => void }
/** Le finestre di una facciata: `viva` dice quali sono accese. */
function finestra(m: Maglia, x: number, y: number, z: number, w: number, h: number, viva: boolean, giorno: boolean, id = 187): void {
  m.scatola([x, y - 0.06, z + 0.02], [w + 0.16, h + 0.12, 0.04], { con: "liscio", id: 188, col: giorno ? [0.7, 0.66, 0.58] : [0.2, 0.18, 0.17] });
  m.scatola([x, y, z + 0.03], [w, h, 0.05], { con: giorno ? "liscio" : "luce", id, col: giorno ? [0.2, 0.25, 0.3] : viva ? [0.75, 0.55, 0.26] : [0.045, 0.05, 0.085] });
  m.scatola([x, y, z + 0.06], [0.05, h, 0.02], { con: "liscio", id: 188, col: giorno ? [0.7, 0.66, 0.58] : [0.12, 0.1, 0.09] });
}
const notte = (giorno: boolean, n: Colore, g: Colore): Colore => (giorno ? g : n);
export const SFONDI = {
  muro: {
    che: "il muro di una casa, vicino, con due finestre e una porta chiusa. Ci si può scrivere sopra", z: -3, scrive: 0.012,
    disegna: (m, { giorno, acceso }) => {
      m.foglio(60, 20, (u, v) => [lerp(-14, 14, u), 6.2 * v, -3], { con: "intonaco", id: 183, col: (u, v) => mescola([0.72, 0.6, 0.42], [0.42, 0.36, 0.3], clamp(0.5 * clamp(1 - v * 9) + 0.16 * Math.sin(u * 31) * Math.sin(v * 9 + u * 12))) }, { riposo: (u, v) => [u * 28, v * 6.2, 0] });
      m.scatola([0, 0, -2.98], [28, 0.45, 0.06], { con: "pietra", id: 184, col: [0.44, 0.42, 0.4] }, 20);
      for (const [x, viva] of [[-5.4, false], [5.2, true]] as const) { finestra(m, x, 1.25, -3, 1, 1.35, viva && acceso, giorno); for (const s of [-1, 1]) m.scatola([x + s * 0.82, 1.18, -2.95], [0.52, 1.48, 0.05], { con: "legno", id: 185, col: [0.2, 0.29, 0.24] }); }
      m.scatola([2.9, 0, -2.97], [1.12, 2.24, 0.06], { con: "pietra", id: 184, col: [0.5, 0.48, 0.45] });
      m.scatola([2.9, 0, -2.95], [0.96, 2.14, 0.06], { con: "legno", id: 186, col: [0.3, 0.17, 0.11] }, 3);
      m.palla([3.24, 1.02, -2.9], [0.03, 0.03, 0.03], { con: "liscio", id: 0, col: [0.7, 0.6, 0.35] }, 8, 6);
      m.tubo([[-7.6, 0, -2.92, 0.05], [-7.6, 6.2, -2.92, 0.05]], { con: "liscio", id: 185, col: [0.2, 0.14, 0.12] }, { giro: 10 });
    },
  },
  capannone: {
    che: "un capannone di lamiera con la serranda abbassata. Ci si può scrivere sopra", z: -4, scrive: 0.055,
    disegna: (m, { giorno, seme }) => {
      const r = dado(seme);
      const n = 180;
      m.foglio(n * 2, 1, (u, v) => { const i = Math.round(u * n * 2); return [lerp(-16, 16, u), 6.4 * v, -4 + (i % 4 < 2 ? 0.05 : 0)]; }, { con: "liscio", id: 183, col: (u, v) => mescola([0.42, 0.45, 0.45], [0.3, 0.19, 0.13], 0.5 * clamp(1 - v * 2) * clamp(Math.sin(u * 47) + 0.3)) });
      m.scatola([-3.4, 0, -3.92], [3.7, 3.4, 0.08], { con: "liscio", id: 184, col: [0.2, 0.22, 0.23] });
      for (let i = 0; i < 17; i++) m.scatola([-3.4, 0.04 + i * 0.195, -3.87], [3.5, 0.165, 0.05], { con: "liscio", id: 185 + (i % 2), col: mescola([0.4, 0.37, 0.33], [0.3, 0.28, 0.27], r()) }, 3);
      m.scatola([3.6, 0, -3.93], [0.95, 2.1, 0.06], { con: "liscio", id: 187, col: [0.3, 0.13, 0.1] });
      for (const x of [1.2, 6.4]) m.scatola([x, 4.3, -3.93], [2.2, 0.8, 0.06], { con: giorno ? "liscio" : "luce", id: 188, col: notte(giorno, [0.05, 0.055, 0.09], [0.24, 0.29, 0.33]) });
    },
  },
  case: {
    che: "una fila di case basse dall'altra parte della strada, con qualche finestra accesa", z: -14,
    disegna: (m, { giorno, seme }) => {
      const r = dado(seme);
      let x = -34;
      for (let i = 0; x < 34; i++) {
        const [w, h] = [5 + 3 * r(), 4.6 + 2.2 * r()];
        const muro = notte(giorno, mescola([0.115, 0.11, 0.14], [0.15, 0.125, 0.13], r()), mescola([0.68, 0.57, 0.42], [0.6, 0.42, 0.34], r()));
        m.scatola([x + w / 2, 0, -17], [w, h, 6], { con: "liscio", id: 183 + (i % 2), col: muro }, 3);
        m.foglio(1, 6, (u, v) => [lerp(x - 0.1, x + w + 0.1, u), lerp(h - 0.1, h + 1.7, v), lerp(-13.6, -17, v)], { con: "tetto", id: 185, col: notte(giorno, [0.12, 0.075, 0.07], [0.5, 0.28, 0.2]) }, { riposo: (u, v) => [u * w, v * 3.6, i * 9] });
        const k = Math.floor(w / 2);
        for (let j = 0; j < k; j++) for (const y of [0.95, 3.1]) finestra(m, x + (w * (j + 0.5)) / k, y, -14, 0.85, 1.15, r() < 0.17, giorno);
        x += w;
      }
      for (let i = 0; i < 60; i++) { const q = lerp(-26, 26, (i + r()) / 60); const g = 0.4 + 0.3 * r(); m.palla([q, 0.35 + 0.25 * r(), -12.2 - 0.5 * r()], [g * 1.2, g, g * 0.8], { con: "foglia", id: 0, col: notte(giorno, [0.07, 0.095, 0.085], [0.24, 0.34, 0.16]) }, 11, 7); }
    },
  },
  palazzi: {
    che: "tre palazzoni di periferia, lontani, pieni di finestre", z: -20,
    disegna: (m, { giorno, seme }) => {
      const r = dado(seme);
      for (const [x, z, w, h] of [[-13, -26, 13, 17], [3.5, -31, 12, 22], [17, -25, 11, 14]] as const) {
        m.scatola([x, 0, z], [w, h, 6], { con: "liscio", id: 183, col: notte(giorno, [0.1, 0.105, 0.15], [0.62, 0.58, 0.52]) }, 4);
        const [a, b] = [Math.floor(w / 2), Math.floor(h / 2.8)];
        for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) {
          const [px, py] = [x - w / 2 + (w * (i + 0.5)) / a, 1.3 + j * 2.8];
          m.scatola([px, py, z + 3.02], [1, 1.25, 0.04], { con: giorno ? "liscio" : "luce", id: 187, col: giorno ? [0.22, 0.27, 0.33] : r() < 0.2 ? mescola([0.75, 0.55, 0.26], [0.5, 0.6, 0.66], r() < 0.25 ? 1 : 0) : [0.045, 0.05, 0.085] });
        }
      }
      for (let i = 0; i < 60; i++) { const q = lerp(-28, 28, (i + r()) / 60); const g = 0.6 + 0.5 * r(); m.palla([q, 0.4 + 0.3 * r(), -14.5 - 0.7 * r()], [g * 1.2, g, g * 0.8], { con: "foglia", id: 0, col: notte(giorno, [0.07, 0.095, 0.085], [0.24, 0.34, 0.16]) }, 11, 7); }
    },
  },
  campi: {
    che: "i campi, coi pioppi in fondo e due luci di cascina", z: -40,
    disegna: (m, { giorno, seme }) => {
      const r = dado(seme);
      m.foglio(40, 20, (u, v) => [lerp(-70, 70, u), -0.01, lerp(-12, -62, v)], { con: "erba", id: 0, col: (u, v) => mescola(notte(giorno, [0.05, 0.06, 0.06], [0.42, 0.4, 0.2]), notte(giorno, [0.035, 0.04, 0.055], [0.34, 0.38, 0.2]), v + 0.1 * Math.sin(u * 60)) }, { riposo: (u, v) => [u * 140, v * 50, 0] });
      for (let i = 0; i < 70; i++) { const x = lerp(-60, 60, (i + r()) / 70); const h = 2.4 + 4 * r() * (0.5 + 0.5 * Math.sin(i * 0.7)); m.palla([x, h * 0.45, -55 - 4 * r()], [1.4 + 0.8 * r(), h, 1.2], { con: "foglia", id: 0, col: notte(giorno, [0.045, 0.055, 0.075], [0.28, 0.34, 0.2]) }, 11, 8); }
      m.scatola([-15, 0, -50], [9, 3.4, 5], { con: "liscio", id: 183, col: notte(giorno, [0.07, 0.07, 0.1], [0.6, 0.45, 0.34]) });
      for (const x of [-17.4, -16]) m.scatola([x, 1.4, -47.45], [0.6, 0.7, 0.05], { con: giorno ? "liscio" : "luce", id: 0, col: notte(giorno, [0.7, 0.5, 0.24], [0.2, 0.24, 0.28]) });
    },
  },
  siepe: {
    che: "una siepe alta e scura, e sopra solo cielo", z: -4,
    disegna: (m, { giorno, seme }) => { const r = dado(seme); for (let i = 0; i < 150; i++) { const x = lerp(-15, 15, (i + r()) / 150); const g = 0.42 + 0.26 * r(); m.palla([x, 0.3 + 1.5 * r(), -4.4 - 0.4 * r()], [g * 1.1, g, g * 0.8], { con: "foglia", id: 0, col: notte(giorno, mescola([0.13, 0.18, 0.12], [0.09, 0.13, 0.1], r()), mescola([0.28, 0.38, 0.18], [0.2, 0.3, 0.14], r())) }, 12, 8); } },
  },
} as const satisfies Record<string, Fondo>;
export type NomeSfondo = keyof typeof SFONDI;
