// luoghi/tettoia.ts — la panchina di Monzoro: quella di panchina.ts sotto una tettoia di lamiera chiusa dietro, col parcheggio alle spalle. Puro.
//
// Il lampione resta la sola luce. Sta appena fuori dal bordo sinistro della tettoia: prende chi è seduto di lato e da davanti, lascia in ombra la lamiera
// dietro le teste e, da sopra, arriva fino alle prime auto. Fra terra e parete c'è una fessura: da dietro si vedono solo le gambe.
// Dietro il parcheggio, le case in fila coi tetti di tegole che si vedono sulla pianta in basso a destra; davanti, i campi.

import { clamp, dado, lerp } from "../motore/numeri";
import { type Colore, type Maglia, PASSO, PENNELLO, mescola } from "../motore/solido/maglia";
import { alberello } from "../motore/solido/natura";
import type { Ora, Ripresa } from "../motore/solido/quadro";
import { type V3, giroY, tra, unita } from "../motore/solido/vet";
import { type Auto, BERLINA, FAMILIARE, FURGONE, UTILITARIA, auto } from "./auto";
import type { Luogo } from "./luogo";
import { ACCESO, ASFALTO, NERO, SEDUTA, SPENTO, arredo } from "./panchina";

/** Mezza larghezza della tettoia, dov'è la parete, fin dove sporge il tetto, quant'è alto davanti e dietro, dove comincia la lamiera. */
const [MEZZA, PARETE, SPORGE, DAVANTI, DIETRO, FESSURA] = [1.2, -0.5, 0.8, 2.19, 2.04, 0.36];
/** La testa del lampione, da dove la luce cade sul parcheggio. */
const TESTA: V3 = [-1.31, 2.6, -0.48];
const ZINCO: Colore = [0.47, 0.5, 0.49];
const RUGGINE: Colore = [0.36, 0.19, 0.11];

/** Una lamiera grecata larga `largo`: a ogni passo una costa piatta, i fianchi obliqui. `p` mette il punto (lungo la larghezza, sporgenza, v). */
function lamiera(m: Maglia, largo: number, passo: number, alta: number, p: (x: number, s: number, v: number) => V3, nv: number, col: (x: number, v: number) => Colore, id: number): void {
  // gli spigoli sono doppi, così ogni faccia resta piatta
  const X: [number, number][] = [];
  const n = Math.round(largo / passo);
  for (let i = 0; i < n; i++) for (const [q, s] of [[0, 0], [0.34, 0], [0.34, 0], [0.48, 1], [0.48, 1], [0.86, 1], [0.86, 1], [1, 0]]) X.push([(i + q) * passo - largo / 2, s * alta]);
  m.foglio(X.length - 1, nv, (u, v) => { const [x, s] = X[Math.round(u * (X.length - 1))]; return p(x, s, v); }, { con: "liscio", id, col: (u, v) => col(X[Math.round(u * (X.length - 1))][0], v) }, { riposo: (u, v) => { const [x, s] = X[Math.round(u * (X.length - 1))]; return p(x, s, v); } });
}
const quotaTetto = (z: number) => lerp(DIETRO, DAVANTI, (z - PARETE) / (SPORGE - PARETE));

function tettoia(m: Maglia, acceso: boolean, giorno = false): void {
  const r = dado(77);
  // di giorno il lampione, anche acceso, non illumina niente
  const lume = acceso && !giorno ? 1 : 0;
  const caldo: Colore = [1, 0.84, 0.56];
  const lastra = Array.from({ length: 12 }, () => 0.93 + 0.14 * r());
  const tinta = (x: number) => lastra[Math.floor((x + MEZZA) / 0.6) + 4] ?? 1;
  const zinco = (k: number): Colore => ZINCO.map((c) => c * k) as unknown as Colore;
  // la parete vista da davanti: in basso prende il riverbero dell'asfalto, a sinistra quello del lampione; l'umido sale in ruggine dal bordo
  const macchia = (x: number, v: number) => clamp(1 - (v - 0.03 - 0.05 * Math.sin(x * 9) - 0.04 * Math.sin(x * 23 + 2)) / 0.1);
  const parete = (faccia: 1 | -1) => lamiera(m, MEZZA * 2 - 0.06, 0.18, 0.024, (x, s, v) => [x * faccia, lerp(FESSURA, DIETRO + 0.03, v), PARETE + (faccia > 0 ? s : -0.026 - s)], 26, (x0, v) => {
    const x = x0 * faccia;
    const riflesso = faccia > 0 ? 0.3 * Math.exp(-(((x + MEZZA) / 0.5) ** 2)) + 0.16 * (1 - v) ** 3 : 0.42 * Math.exp(-(((x + 1.2) / 0.75) ** 2)) * v;
    return mescola(mescola(zinco(tinta(x) * (faccia > 0 ? 0.8 : 0.86)), caldo, riflesso * lume), RUGGINE, macchia(x, v) * 0.5);
  }, faccia > 0 ? 150 : 151);
  parete(1);
  parete(-1);
  // il tetto: sotto è scuro, col riverbero che entra dal bordo; sopra lo prende il lampione da vicino
  const largo = MEZZA * 2 + 0.12;
  lamiera(m, largo, 0.18, 0.026, (x, s, v) => { const z = lerp(SPORGE, PARETE - 0.12, v); return [x, quotaTetto(z) + 0.05 + s, z]; }, 14, (x, v) => mescola(zinco(tinta(x) * 0.95), caldo, lume * 0.75 * Math.exp(-(((x + 1.2) / 0.7) ** 2) - ((v - 0.8) / 0.5) ** 2)), 152);
  lamiera(m, largo, 0.18, 0.026, (x, s, v) => { const z = lerp(PARETE - 0.12, SPORGE, v); return [x, quotaTetto(z) + 0.045 + s, z]; }, 14, (x, v) => mescola(zinco(0.55 + 0.25 * v), caldo, lume * 0.22 * Math.exp(-(((x + MEZZA) / 0.6) ** 2))), 152);
  // il telaio: due montanti dietro, due mensole che reggono lo sbalzo, tre traversi
  const ferro = zinco(0.72);
  for (const l of [1, -1]) {
    const x = l * (MEZZA - 0.02);
    m.scatola([x, 0, PARETE - 0.02], [0.075, DIETRO + 0.02, 0.075], { con: "liscio", id: 153, col: (_u, v) => mescola(ferro, RUGGINE, 0.6 * clamp(1 - v * 14)) }, 12);
    m.scatola([x, 0, PARETE - 0.02], [0.2, 0.018, 0.2], { con: "liscio", id: 154, col: zinco(0.5) });
    const lato = (s: number) => (u: number, v: number): V3 => { const z = lerp(PARETE, SPORGE - 0.03, s * l > 0 ? 1 - u : u); const h = lerp(0.2, 0.07, (z - PARETE) / (SPORGE - PARETE)); return [x + s * 0.024, quotaTetto(z) + 0.045 - h * (1 - v), z]; };
    m.foglio(6, 1, lato(1), { con: "liscio", id: 153, col: ferro });
    m.foglio(6, 1, lato(-1), { con: "liscio", id: 153, col: ferro });
    m.foglio(1, 6, (u, v) => { const z = lerp(PARETE, SPORGE - 0.03, v); return [x + (0.5 - u) * 0.048, quotaTetto(z) + 0.045 - lerp(0.2, 0.07, v), z]; }, { con: "liscio", id: 153, col: ferro });
  }
  for (const z of [-0.1, 0.42]) m.scatola([0, quotaTetto(z) - 0.012, z], [MEZZA * 2 - 0.08, 0.05, 0.05], { con: "liscio", id: 153, col: zinco(0.6) }, 4);
  m.scatola([0, 1.2, PARETE - 0.055], [MEZZA * 2 - 0.08, 0.05, 0.04], { con: "liscio", id: 153, col: ferro }, 4);
  // la scossalina davanti: è il filo di luce che disegna la tettoia nel buio
  m.foglio(40, 1, (u, v) => [lerp(-MEZZA - 0.07, MEZZA + 0.07, u), DAVANTI + 0.005 + 0.08 * v, SPORGE + 0.012], { con: "liscio", id: 154, col: (u) => mescola(zinco(1.05), caldo, lume * 0.55 * Math.exp(-((u / 0.3) ** 2))) });
  m.foglio(40, 1, (u, v) => [lerp(-MEZZA - 0.07, MEZZA + 0.07, u), DAVANTI + 0.085, SPORGE + 0.012 - 0.07 * v], { con: "liscio", id: 154, col: zinco(1.1) });
  for (const l of [1, -1]) m.foglio(8, 1, (u, v) => { const z = lerp(PARETE - 0.13, SPORGE + 0.012, l > 0 ? 1 - u : u); return [l * (MEZZA + 0.07), quotaTetto(z) + 0.005 + 0.08 * v, z]; }, { con: "liscio", id: 154, col: l < 0 ? mescola(zinco(1), caldo, 0.45 * lume) : zinco(0.8) });
  // le viti, e quello che ci hanno lasciato: due adesivi davanti, uno scarabocchio di bomboletta dietro
  for (const y of [0.42, 1.225, 1.98]) for (let i = 0; i < 6; i++) m.palla([-MEZZA + 0.3 + i * 0.36, y, PARETE + 0.026], [0.011, 0.011, 0.008], { con: "liscio", id: 155, col: mescola(zinco(0.8), RUGGINE, 0.5 * r()) }, 8, 5);
  for (const [x, y, w, h, a, c] of [[-0.98, 1.74, 0.13, 0.09, 0.12, [0.62, 0.3, 0.18]], [-0.9, 1.6, 0.08, 0.08, -0.2, [0.62, 0.6, 0.5]]] as const) m.dove([x, y, PARETE + 0.03], [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1]], () => m.scatola([0, -h / 2, 0], [w, h, 0.003], { con: "liscio", id: 156, col: c as Colore }));
  const firma = Array.from({ length: 34 }, (_, i) => { const t = i / 33; return [0.62 - 1.15 * t - 0.09 * Math.sin(t * 27), 0.9 + 0.19 * Math.sin(t * 21) * (1 - 0.35 * t) + 0.05 * Math.sin(t * 8), PARETE - 0.053, 0.017, 0.004]; });
  m.tubo(firma, { con: "liscio", id: 0, col: [0.16, 0.2, 0.42] }, { giro: 6, fitto: 3 });
}

/** Da `da` in poi, quello che si è costruito perde colore allontanandosi dal lampione: oltre `lontano` metri è buio. */
function cala(m: Maglia, da: number, lontano: number): void {
  for (let i = da; i < m.nv; i++) {
    const q = i * PASSO;
    if (m.v[q + 12] === PENNELLO.luce) continue;
    const k = clamp((Math.hypot(m.v[q] - TESTA[0], m.v[q + 2] - TESTA[2]) - 1.5) / lontano) ** 0.7 * 0.96;
    for (let j = 0; j < 3; j++) m.v[q + 9 + j] = lerp(m.v[q + 9 + j], NERO[j], k);
  }
}

/** Le auto del parcheggio: posto (da sinistra), modello, muso verso la panchina o no. Il posto dietro la tettoia è vuoto: di lì si guarda da dietro. */
const POSTO = 2.5;
const FILA = -4.75;
const AUTO: readonly (readonly [number, Auto, boolean, number])[] = [
  [-3, FAMILIARE, true, 0.02], [-2, { ...UTILITARIA, col: [0.24, 0.34, 0.33] }, false, -0.03], [-1, UTILITARIA, true, 0.05],
  [1, FURGONE, true, -0.02], [2, BERLINA, false, 0.03], [3, { ...FAMILIARE, col: [0.3, 0.3, 0.29] }, true, 0],
];
const postoX = (i: number) => i * POSTO + 0.25;

/** Il cielo di notte che si vede sopra i tetti: le stelle, poche e piccole, più fitte in alto. */
function stelle(m: Maglia): void {
  const r = dado(1207);
  for (let i = 0; i < 420; i++) {
    const [x, y, k] = [lerp(-40, 40, r()), 9.9 + 16 * r() ** 1.15, r()];
    const g = 0.03 + 0.045 * k ** 4;
    m.palla([x, y, -31], [g, g, g], { con: "luce", id: 0, col: mescola([0.42, 0.46, 0.6], [0.95, 0.93, 0.85], k ** 2) }, 6, 4);
  }
}

function parcheggio(m: Maglia, acceso: boolean, giorno = false): void {
  const r = dado(58);
  /** il colore di notte, o quello di giorno */
  const G = (notte: Colore, chiaro: Colore): Colore => (giorno ? chiaro : notte);
  const calando = (da: number, lontano: number) => { if (!giorno) cala(m, da, lontano); };
  // per terra: davanti il tondo di luce della panchina, dietro la chiazza che il lampione fa sulle prime auto; sotto le auto è nero
  const sotto = (x: number, z: number) => Math.max(0, ...AUTO.map(([i, A]) => clamp(1.25 - Math.max(Math.abs(x - postoX(i)) / (A.larga / 2 + 0.12), Math.abs(z - FILA) / (A.lunga / 2 + 0.1))) * 4));
  const suolo = (x: number, z: number): Colore => {
    if (giorno) return mescola(ASFALTO, [0.17, 0.17, 0.19], 0.8 * clamp(sotto(x, z)) + 0.08 * Math.sin(x * 1.3 + Math.sin(z * 0.9)) + 0.08);
    const a = clamp((Math.hypot(x + 0.5, (z - 0.1) * 1.25) - 1.6) / 3.2) ** 0.8 * 0.97;
    const b = clamp((Math.hypot(x - TESTA[0], (z + 1.6) * 0.95) - 1.4) / 6.2) ** 0.75 * 0.97;
    // la tettoia fa ombra dietro di sé
    return mescola(ASFALTO, NERO, clamp(Math.max(Math.min(a, b), 0.92 * clamp(sotto(x, z)))));
  };
  const terra = (x0: number, x1: number, z0: number, z1: number, nu: number, nv: number) => m.foglio(nu, nv, (u, v) => [lerp(x0, x1, u), 0, lerp(z1, z0, v)], { con: "liscio", id: 0, col: (u, v) => suolo(lerp(x0, x1, u), lerp(z1, z0, v)) }, { riposo: (u, v) => [lerp(x0, x1, u), lerp(z1, z0, v), 2] });
  terra(-14, 14, -10, 6, 200, 120);
  // il resto del mondo per terra: buio
  m.foglio(1, 1, (u, v) => [lerp(-90, 90, u), -0.012, lerp(90, -40, v)], { con: "liscio", id: 0, col: G(NERO, [0.3, 0.36, 0.2]) });
  const riga = (P: (v: number) => [number, number], w: number, n = 20) => m.foglio(2, n, (u, v) => { const [x, z] = P(v); return [x + (u - 0.5) * w, 0.005, z]; }, { con: "liscio", id: 0, col: (u, v) => { const [x, z] = P(v); return mescola([0.72, 0.7, 0.62], suolo(x, z), clamp(0.12 + 0.35 * r() + (giorno ? 0 : suolo(x, z)[0] < 0.1 ? 0.7 : 1 - suolo(x, z)[0] / ASFALTO[0]))); } }, { riposo: (u, v) => [u, v * 5, 3] });
  // le righe davanti, come nella prima panchina, e quelle dei posti dietro
  for (const x of [-3.1, -0.7, 1.7]) riga((v) => [x + 0.055 + 0.5 * (1 - v), lerp(4, 0.95, v)], 0.11);
  for (let i = -5; i <= 5; i++) riga((v) => [postoX(i) + POSTO / 2, lerp(-2.4, -7, v)], 0.1);
  // il cordolo, coi fermaruote
  let da = m.nv;
  m.scatola([0, 0, -1.75], [28, 0.13, 0.16], { con: "liscio", id: 157, col: [0.45, 0.44, 0.42] }, 60);
  calando(da, 8);
  da = m.nv;
  AUTO.forEach(([i, A, muso, storta], k) => m.dove([postoX(i), 0, FILA + storta], giroY((muso ? 0 : Math.PI) + storta), () => auto(m, A, k % 2 ? 173 : 178)));
  calando(da, 7.5);
  // le case in fila: due piani, tetti di tegole, e solo tre finestre accese
  const [zc, gronda, colmo] = [-17, 5.5, 7.9];
  const muro = G([0.115, 0.11, 0.14], [0.66, 0.55, 0.4]);
  const [persiana, grondaia, vetro] = [G([0.075, 0.1, 0.095], [0.2, 0.31, 0.26]), G([0.07, 0.07, 0.09], [0.32, 0.29, 0.28]), G([0.045, 0.05, 0.085], [0.2, 0.25, 0.3])];
  m.scatola([0, 0, zc - 4.5], [70, gronda, 9], { con: "liscio", id: 183, col: muro }, 8);
  // le file di tegole, ognuna un filo diversa
  m.foglio(280, 32, (u, v) => { const f = Math.floor(v * 16 + 1e-6); const su = clamp((f + (Math.round(v * 32) % 2 ? 1 : 0)) / 16); return [lerp(-35.4, 35.4, u), lerp(gronda - 0.12, colmo, su) + (Math.round(v * 32) % 2 ? 0 : 0.06), lerp(zc + 0.6, zc - 4.5, su)]; }, { con: "liscio", id: 184, col: () => mescola(G([0.15, 0.08, 0.07], [0.5, 0.25, 0.17]), G([0.1, 0.06, 0.065], [0.36, 0.18, 0.14]), r()) });
  m.scatola([0, gronda - 0.22, zc + 0.6], [70.8, 0.12, 0.12], { con: "liscio", id: 185, col: grondaia });
  const viva = ["-1.3", "1.1", "3.0"];
  for (let c = -5; c <= 5; c++) {
    const x0 = c * 6.4 + 0.6;
    m.scatola([x0 - 3.2, 0, zc + 0.03], [0.09, gronda - 0.2, 0.09], { con: "liscio", id: 185, col: grondaia });
    m.scatola([x0 + 1.4, colmo - 0.9, zc - 3.4], [0.7, 1.35, 0.6], { con: "liscio", id: 186, col: G([0.13, 0.08, 0.075], [0.45, 0.26, 0.2]) });
    for (const [j, dx, y, w, h] of [[0, -1.7, 3.25, 0.95, 1.3], [1, 0.1, 3.25, 0.95, 1.3], [2, 1.9, 3.25, 0.95, 1.3], [3, -1.5, 0.95, 1.2, 1.3]] as const) {
      const accesa = viva.includes(`${c}.${j}`);
      m.scatola([x0 + dx, y, zc + 0.01], [w, h, 0.05], { con: giorno ? "liscio" : "luce", id: 187, col: accesa && !giorno ? [0.75, 0.55, 0.26] : vetro });
      if (accesa) { m.scatola([x0 + dx, y, zc + 0.04], [0.05, h, 0.03], { con: giorno ? "liscio" : "luce", id: 188, col: G([0.12, 0.09, 0.07], [0.7, 0.66, 0.58]) }); }
      // le persiane: aperte di qua e di là, o chiuse
      if (accesa || r() < 0.55) for (const l of [1, -1]) m.scatola([x0 + dx + l * (w * 0.76), y - 0.02, zc + 0.04], [w * 0.48, h + 0.04, 0.05], { con: "liscio", id: 188, col: persiana });
      else m.scatola([x0 + dx, y - 0.02, zc + 0.05], [w, h + 0.04, 0.05], { con: "liscio", id: 188, col: persiana });
    }
    m.scatola([x0 + 1.2, 0, zc + 0.01], [1, 2.15, 0.05], { con: "liscio", id: 188, col: G([0.1, 0.07, 0.06], [0.36, 0.22, 0.15]) });
  }
  // le siepi dei giardinetti, dall'altra parte della via
  for (let i = 0; i < 80; i++) { const x = lerp(-26, 26, (i + r()) / 80); const g = 0.45 + 0.3 * r(); m.palla([x, 0.4 + 0.3 * r(), -13.2 - 0.6 * r()], [g * 1.2, g, g * 0.8], { con: "foglia", id: 0, col: G(mescola([0.12, 0.17, 0.12], NERO, clamp(0.35 + Math.abs(x) / 22)), mescola([0.22, 0.34, 0.17], [0.3, 0.38, 0.18], r())) }, 14, 10); }
  // due alberi di lato: chiudono il quadro
  for (const [x, z, h, s] of [[-8.6, -9.4, 5.2, 4], [9.4, -9.8, 5.8, 8], [17, -3.4, 5.5, 5], [-17, 1.5, 5.5, 6]] as const) { const q = m.nv; alberello(m, [x, 0, z], h, G([0.17, 0.22, 0.15], [0.3, 0.4, 0.2]), s); if (!giorno) for (let i = q; i < m.nv; i++) for (let j = 0; j < 3; j++) m.v[i * PASSO + 9 + j] = lerp(m.v[i * PASSO + 9 + j], NERO[j], 0.62); }
  // davanti, dove guardano loro: il campo, i pioppi in fondo, due luci di cascina
  for (let i = 0; i < 60; i++) { const x = lerp(-60, 60, (i + r()) / 60); const h = 2 + 3.4 * r() * (0.5 + 0.5 * Math.sin(i * 0.7)); m.palla([x, h * 0.45, 62 + 5 * r()], [1.5 + 0.9 * r(), h, 1.2], { con: "foglia", id: 0, col: G([0.03, 0.036, 0.055], [0.28, 0.37, 0.24]) }, 10, 8); }
  for (const [x, y] of [[-13, 1.7], [-12.1, 1.7], [21, 2.2]]) m.scatola([x, y, 58], [0.32, 0.36, 0.05], { con: giorno ? "liscio" : "luce", id: 0, col: giorno ? vetro : acceso ? [0.7, 0.5, 0.24] : [0.5, 0.36, 0.18] });
  if (!giorno) stelle(m);
}

/** Il sole viene su dai campi, dove guardano loro: in faccia a chi è seduto. */
export const ALBEGGIA: Ora = {
  sole: unita([0.42, 0.24, 0.86]), luce: [0.44, 0.45, 0.56], ombra: [0.33, 0.38, 0.55], terra: [0.24, 0.26, 0.36],
  cielo: { alto: [0.2, 0.29, 0.48], basso: [0.6, 0.55, 0.6], nuvole: [0.62, 0.5, 0.58], quante: 0.4 }, aria: { colore: [0.42, 0.47, 0.6], metri: 260 }, alone: 0,
};
export const MATTINA: Ora = {
  sole: unita([0.36, 0.52, 0.8]), luce: [1.2, 1.04, 0.84], ombra: [0.56, 0.6, 0.72], terra: [0.52, 0.48, 0.44],
  cielo: { alto: [0.42, 0.61, 0.78], basso: [0.9, 0.84, 0.72], nuvole: [1, 0.95, 0.87], quante: 0.45 }, aria: { colore: [0.76, 0.79, 0.79], metri: 420 }, alone: 0,
};
export const fraOre = (a: Ora, b: Ora, k: number): Ora => ({
  sole: unita(tra(a.sole, b.sole, k)), luce: mescola(a.luce, b.luce, k), ombra: mescola(a.ombra, b.ombra, k), terra: mescola(a.terra, b.terra, k), alone: 0,
  cielo: { alto: mescola(a.cielo.alto, b.cielo.alto, k), basso: mescola(a.cielo.basso, b.cielo.basso, k), nuvole: mescola(a.cielo.nuvole, b.cielo.nuvole, k), quante: lerp(a.cielo.quante, b.cielo.quante, k) },
  aria: { colore: mescola(a.aria.colore, b.aria.colore, k), metri: lerp(a.aria.metri, b.aria.metri, k) },
});

export const TETTOIA: Luogo = {
  disegna: (m, acceso) => { arredo(m, acceso, dado(41)); tettoia(m, acceso); parcheggio(m, acceso); },
  acceso: ACCESO,
  spento: SPENTO,
  giorno: { disegna: (m, acceso) => { arredo(m, acceso, dado(41)); tettoia(m, acceso, true); parcheggio(m, acceso, true); }, ora: (k) => fraOre(ALBEGGIA, MATTINA, k) },
  // la luce che scavalca la tettoia e cade sul parcheggio: da davanti quasi non si vede, da dietro è tutto
  lumi: (_t, acceso) => (acceso ? [{ dove: [TESTA[0], 2.75, TESTA[2] - 0.75], colore: [1.5, 1.12, 0.62], raggio: 6.5 }] : []),
  ombre: { attorno: [0, 1, 0], raggio: 3.3 },
  posti: { sinistra: { x: -0.68, z: 0, yaw: 0, seduta: SEDUTA }, centro: { x: 0, z: 0, yaw: 0, seduta: SEDUTA }, destra: { x: 0.68, z: 0, yaw: 0, seduta: SEDUTA } },
};

/** Le inquadrature del posto, da usare così come sono. Sempre dritte in faccia a qualcosa: alla panchina, al fianco, alla parete. */
export const RIPRESE = {
  /** la tettoia intera; ai lati si vedono le auto */
  largo: { da: [0, 1.3, 6.6], a: [0, 1.24, 0], apre: 0.285 },
  /** i tre dalla vita in su */
  mezzo: { da: [0, 1.16, 4], a: [0, 1.05, 0.2], apre: 0.118 },
  /** di tre quarti, da sinistra: tutto il posto in un quadro solo, auto comprese. È l'unica non di fronte: per aprire, non per i dialoghi */
  trequarti: { da: [-4.5, 1.45, 5.2], a: [-0.72, 1.17, -1.2], apre: 0.25 },
  /** dal posto vuoto: la parete chiusa, e sotto le gambe */
  dietro: { da: [0.25, 0.95, -8.4], a: [0.1, 1.22, 0], apre: 0.255 },
} satisfies Record<string, Ripresa>;
