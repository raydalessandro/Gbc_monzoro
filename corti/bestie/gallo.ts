// bestie/gallo.ts — il gallo: è un gallo vero, parla, e nessuno ci fa caso. Puro.
//
// Il suo segno: le occhiaie di chi si alza alle cinque da sempre, e la punta della cresta che gli casca di lato.
// Lo zero è a terra fra le zampe, z è davanti, x verso la sua sinistra. La testa sta per conto suo: se il corpo si muove, lei resta dov'è.

import { clamp, dado, lerp, TAU } from "../motore/numeri";
import { type Colore, type Maglia, type Modo, colore, mescola } from "../motore/solido/maglia";
import { type M3, type V3, dopo, gira, giroX, giroY, giroZ, giuntura, lungoLinea, lungoY, meno, morbida, per, piu, tra, unita } from "../motore/solido/vet";
import { ciocca, punta } from "../persone/testa";

export const GALLO = {
  id: "gallo",
  tinte: { collo: "#d2691f", colloScuro: "#7a2410", petto: "#7c2a14", schiena: "#a83c14", sella: "#dc7f26", ala: "#8a3a18", barra: "#17392f", coda: "#0e1416", verde: "#1b5a4c", cresta: "#cf2b24", faccia: "#c63a2c", becco: "#dfb060", zampe: "#e0a983", iride: "#e08a2c", occhiaie: "#6b2f4c", bianca: "#e9e2d2" },
  /** quanto le palpebre pendono: come tutti gli altri */
  palpebre: 0.42,
} as const;

/** I numeri dei pezzi: fra due numeri diversi passa la riga d'inchiostro. */
const [CORPO, COLLO, ALA, SELLA, CODA, ZAMPE, TESTA, SOTTO, SOPRA, LINGUA, CRESTA, BARGIGLI, OCCHIO, PALPEBRA, ORLO, CODA_2, ALA_2] = Array.from({ length: 17 }, (_, i) => 210 + i);

export interface PassoZampa { avanti: number; alta: number; raccolte: number }
export interface PosaGallo {
  /** la testa: quanto si sposta (metri), e com'è girata (radianti) */
  testa?: V3;
  yaw?: number;
  pitch?: number;
  roll?: number;
  /** il corpo: petto in giù (+), e quanto si abbassa sulle zampe (metri) */
  corpo?: number;
  giu?: number;
  bocca?: number;
  /** 0 a mezz'asta … 1 chiuso (se sono due numeri: il suo occhio sinistro e il destro); e quanto li spalanca (0 … 1) */
  chiuso?: number | readonly [number, number];
  apre?: number;
  /** dove guarda: avanti (+) o indietro (−), in su (+) */
  gx?: number;
  gy?: number;
  /** i bargigli che dondolano, la cresta che gli va dietro (radianti) */
  dondola?: number;
  /** l'ala [sinistra, destra] che si apre per gesticolare, 0 … 1; e quanto si gonfia tutto, 0 … 1 */
  ali?: readonly [number, number];
  gonfia?: number;
  /** quanto alza la zampa [sinistra, destra], 0 … 1 */
  zampe?: readonly [number, number];
  /** quando cammina: dove sta ogni zampa [sinistra, destra], in avanti e quanto è alta (metri), e quanto sono raccolte le dita (0 … 1). Vince su `zampe` */
  passi?: readonly [PassoZampa, PassoZampa];
  resp?: number;
}

/** Il corpo è un uovo col petto in su: un punto al giro `a` (0 sopra) e lungo `f` (0 petto … π coda), staccato di `fuori`. */
const CENTRO: V3 = [0, 0.325, -0.01];
const RAGGI: V3 = [0.1, 0.104, 0.168];
const SU = giroX(-0.36);
const sulCorpo = (a: number, f: number, fuori = 0): V3 => {
  const s = Math.sin(f) ** 0.92;
  // verso la coda si assottiglia
  const k = 1 - 0.28 * clamp((f - 1.7) / 1.4);
  return piu(CENTRO, gira(SU, [Math.sin(a) * s * (RAGGI[0] * k + fuori), Math.cos(a) * s * (RAGGI[1] * k + fuori), Math.cos(f) * (RAGGI[2] + fuori)]));
};
/** Se un punto è dentro il corpo, lo porta fuori. */
function scansaCorpo(p: V3, fuori: number): V3 {
  const q = gira(giroX(0.36), meno(p, CENTRO));
  const d = Math.hypot(q[0] / (RAGGI[0] + fuori), q[1] / (RAGGI[1] + fuori), q[2] / (RAGGI[2] + fuori));
  return d >= 1 ? p : piu(CENTRO, gira(SU, per(q, 1 / d)));
}
/** Le penne che per scansare il corpo farebbero un ponte per aria non si mettono. */
const intera = (Q: readonly V3[]): boolean => { const L = Q.slice(1).map((p, i) => Math.hypot(...meno(p, Q[i]))); return Math.max(...L) < 2.4 * Math.min(...L) + 0.004; };
/** Attaccato al collo le penne sotto sono già del colore della mantellina: dove si apre non si vedono buchi. */
const sottoIlCollo = (p: V3): number => clamp(1.9 - Math.hypot(p[0], (p[1] - 0.372) * 0.9, (p[2] - 0.085) * 0.9) / 0.075);
/** Una penna: più scura lungo il rachide e alla radice, chiara in punta. */
const penna = (scuro: Colore, chiaro: Colore, k: number) => (u: number, v: number): Colore => mescola(scuro, chiaro, clamp(k * lerp(0.35, 1.1, v) * (1 - 0.5 * Math.exp(-(((u - 0.5) / 0.14) ** 2)))));

function corpo(m: Maglia, T: Record<keyof typeof GALLO.tinte, Colore>): void {
  const r = dado(61);
  const nero = mescola(T.petto, [0.05, 0.03, 0.03], 0.62);
  m.foglio(40, 26, (u, v) => sulCorpo(-u * TAU, 0.02 + v * 3.1), { con: "capelli", id: CORPO, col: (_u, v) => mescola(T.petto, nero, v * 0.7) }, { tondo: true, specchio: true, riposo: (u, v) => [u * 0.4, v * 0.1, 0] });
  // le penne del petto e della pancia, a file, dalla coda verso il petto
  for (let fila = 12; fila >= 0; fila--) for (let i = 0; i < 26; i++) {
    const a = ((i + (fila % 2) * 0.5 + 0.35 * r()) / 26) * TAU;
    const f = 0.25 + fila * 0.17 + 0.05 * r();
    const Q = [0, 0.35, 0.7, 1].map((t) => sulCorpo(a, f + 0.44 * t, 0.002 + 0.007 * Math.sin(Math.PI * (0.1 + 0.75 * t))));
    const sotto = clamp(-Math.cos(a) * 1.2 + (f - 1.6) * 0.7);
    ciocca(m, Q, CENTRO, punta(0.0185, 0.55), 0.0035, { con: "capelli", id: sottoIlCollo(Q[1]) > 0.4 ? COLLO : CORPO, col: penna(mescola(nero, T.colloScuro, sottoIlCollo(Q[1])), mescola(mescola(mescola(T.schiena, T.petto, clamp(1 - Math.cos(a))), nero, sotto * 0.8), T.collo, sottoIlCollo(Q[1])), 0.6 + 0.4 * r()) }, i * 0.07 + fila);
  }
}

/** L'ala aperta: un braccio corto che si alza dalla spalla, e le penne lunghe che ne scendono a ventaglio, come dita. */
function ventaglio(m: Maglia, T: Record<keyof typeof GALLO.tinte, Colore>, s: number, k: number, spalla: V3): void {
  const r = dado(43);
  const alza = lerp(-1.1, 0.62, k);
  const lungo = 0.15 * lerp(0.35, 1, k);
  const braccio = (u: number): V3 => piu(spalla, [s * Math.cos(alza) * lungo * u, Math.sin(alza) * lungo * u + 0.018 * Math.sin(Math.PI * u), 0.012 - 0.02 * u]);
  const fila = (n: number, da: number, lunga: number, larga: number, z: number, c0: Colore, c1: Colore) => {
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const o = piu(braccio(lerp(da, 1, u)), [0, 0, z]);
      // da giù, vicino al corpo, fino a dritta oltre la punta del braccio
      const giro = lerp(-1.5, alza + 0.3, u ** 1.15 * k) + 0.05 * (r() - 0.5);
      const L = lunga * lerp(0.35, 1, k) * (0.82 + 0.18 * Math.sin(Math.PI * (0.25 + 0.6 * u)));
      const Q = [0, 0.4, 0.75, 1].map((t): V3 => piu(o, [s * Math.cos(giro) * L * t, Math.sin(giro) * L * t - 0.02 * t * t * k, -0.025 * t * t]));
      ciocca(m, Q, piu(o, [0, 0, -0.4]), punta(larga, 0.6), 0.003, { con: "capelli", id: i % 2 ? ALA : ALA_2, col: penna(c0, c1, 0.65 + 0.35 * r()) }, i * 0.07 + s);
    }
  };
  const scura = mescola(T.ala, [0.06, 0.03, 0.03], 0.35);
  fila(10, 0.12, 0.17, 0.0185, -0.004, scura, mescola(T.ala, T.sella, 0.6));
  fila(9, 0.1, 0.095, 0.0175, 0.004, [0.03, 0.05, 0.05], T.barra);
  fila(8, 0.0, 0.055, 0.017, 0.011, T.colloScuro, T.schiena);
}

function ali(m: Maglia, T: Record<keyof typeof GALLO.tinte, Colore>, apre: readonly [number, number]): void {
  const r = dado(17);
  const scura = mescola(T.ala, [0.06, 0.03, 0.03], 0.55);
  for (const s of [1, -1]) {
    // si apre dalla spalla: in fuori, in su e un po' in avanti
    const [k, spalla]: [number, V3] = [apre[s > 0 ? 0 : 1], [s * 0.066, 0.4, 0.05]];
    const R = dopo(giroZ(s * 0.5 * k), giroY(s * 0.35 * k));
    if (k > 0.03) ventaglio(m, T, s, k, spalla);
    m.dove(meno(spalla, gira(R, spalla)), R, () => {
    // l'ala chiusa: un guscio posato sul fianco; z da davanti a dietro, y da sopra a sotto
    const guscio = (z: number, y: number, su = 0): V3 => scansaCorpo([s * (0.082 + 0.028 * Math.cos(clamp(z, -1, 1) * 1.3) * Math.cos(clamp(y, -1, 1) * 1.1) + su), 0.352 + 0.052 * y - 0.022 * (1 - z) * 0.5, -0.032 + 0.105 * z], 0.012 + su);
    m.foglio(18, 12, (u, v) => { const [a, q] = [u * TAU, v]; return guscio(Math.cos(a) * q * 0.95, Math.sin(a) * q * 0.95); }, { con: "capelli", id: ALA, col: scura }, { tondo: true, specchio: s < 0, riposo: (u, v) => [u * 0.1, v * 0.1, s] });
    const fila = (n: number, z0: number, z1: number, y0: number, y1: number, lunga: number, larga: number, su: number, giu: number, c0: Colore, c1: Colore) => {
      for (let i = 0; i < n; i++) {
        const u = (i + 0.3 * r()) / Math.max(1, n - 1);
        const [z, y] = [lerp(z0, z1, u), lerp(y0, y1, u)];
        const Q = [0, 0.35, 0.7, 1].map((t) => guscio(z - lunga * t, y - giu * t, su + 0.004 * Math.sin(Math.PI * t)));
        ciocca(m, Q, [0, 0.33, z * 0.1], punta(larga, 0.6), 0.003, { con: "capelli", id: ALA, col: penna(c0, c1, 0.65 + 0.35 * r()) }, i * 0.05 + s);
      }
    };
    // le remiganti color rame, la barra verde scura, le penne corte della spalla
    fila(9, 0.05, 0.2, -0.95, 0.45, 1.35, 0.013, 0.003, 0.12, scura, mescola(T.ala, T.sella, 0.35));
    fila(9, 0.3, 0.12, -0.9, 0.8, 0.62, 0.013, 0.007, 0.05, [0.03, 0.05, 0.05], T.barra);
    for (let k = 3; k >= 0; k--) fila(8 - k, 0.36 + 0.13 * k, 0.24 + 0.15 * k, -0.8 + 0.12 * k, 0.9 - 0.1 * k, 0.5, 0.0135, 0.011 + 0.001 * k, 0.03, T.colloScuro, T.schiena);
    });
  }
}

function coda(m: Maglia, T: Record<keyof typeof GALLO.tinte, Colore>): void {
  const r = dado(29);
  const radice = sulCorpo(0, 2.75);
  const verde = (k: number) => (u: number, v: number): Colore => mescola(T.coda, T.verde, clamp(k * (0.25 + 0.75 * Math.sin(Math.PI * clamp(v * 1.05))) * (0.45 + 0.9 * Math.abs(u - 0.42))));
  // le timoniere dritte, a ventaglio
  for (let i = 0; i < 14; i++) {
    const [s, k] = [i % 2 ? 1 : -1, (i >> 1) / 6];
    const alza = lerp(1.15, 0.25, k);
    const L = 0.2;
    const Q = [0, 0.4, 0.75, 1].map((t): V3 => piu(radice, [s * (0.008 + 0.028 * k) * (0.4 + t), Math.sin(alza) * L * t, -Math.cos(alza) * L * t]));
    ciocca(m, Q, piu(radice, [-s * 0.4, 0.05, -0.1]), punta(0.02, 0.7), 0.003, { con: "capelli", id: CODA, col: verde(0.4) }, i * 0.1);
  }
  // le falciformi: salgono, girano e ricadono, ognuna per conto suo
  for (let i = 21; i >= 0; i--) {
    const s = i % 2 ? 1 : -1;
    const k = (i >> 1) / 10;
    const L = lerp(1.18, 0.5, k) * (0.9 + 0.2 * r());
    const apre = 0.9 + 0.3 * r();
    const via = s * (0.005 + 0.06 * k + 0.014 * r());
    const Q = ([[0, 0], [-0.04, 0.105], [-0.115, 0.182], [-0.205, 0.185], [-0.282, 0.122], [-0.33, 0.03]] as const).map(([z, y], j): V3 => piu(radice, [via * (0.35 + 0.32 * j), y * L * lerp(1.02, 0.62, k), z * L * apre]));
    ciocca(m, Q, piu(radice, [-s * 0.35, -0.02, -0.12]), (t) => 0.0175 * lungoLinea([[0, 0.4], [0.3, 1], [0.7, 0.9], [0.9, 0.42], [1, 0.03]], t), 0.004, { con: "capelli", id: i % 4 < 2 ? CODA : CODA_2, col: i === 5 ? penna(mescola(T.bianca, T.coda, 0.5), T.bianca, 1) : verde(0.35 + 0.65 * r()) }, i * 0.1 + 4);
  }
}
/** Le penne lunghe della groppa, che cadono ai lati della coda. */
function sella(m: Maglia, T: Record<keyof typeof GALLO.tinte, Colore>): void {
  const r = dado(43);
  for (let i = 0; i < 84; i++) {
    const a = lerp(-1.25, 1.25, ((i * 0.618) % 1));
    const f = lerp(1.45, 2.45, i / 84);
    const da = sulCorpo(a, f, 0.006);
    const L = 0.085 + 0.045 * r();
    const Q = [0, 0.33, 0.66, 1].map((t): V3 => scansaCorpo(piu(da, [Math.sin(a) * 0.045 * t, -0.05 * t * t * (0.4 + Math.abs(a)) - 0.012 * t, -L * t]), 0.009 + 0.004 * t));
    if (intera(Q)) ciocca(m, Q, CENTRO, punta(0.0085, 0.35), 0.0026, { con: "capelli", id: SELLA, col: penna(T.colloScuro, T.sella, 0.55 + 0.5 * r()) }, i * 0.03);
  }
}

function zampe(m: Maglia, T: Record<keyof typeof GALLO.tinte, Colore>, alza: readonly [number, number], anca: (p: V3) => V3, passi?: PosaGallo["passi"]): void {
  const pelle: Modo = { con: "liscio", id: ZAMPE, col: T.zampe };
  const unghia: Modo = { con: "liscio", id: ZAMPE, col: colore("#4b3a34") };
  const r = dado(7);
  [1, -1].forEach((s, i) => {
    const passo = passi?.[i];
    const su = passo ? passo.raccolte : clamp(alza[i]);
    const q = anca([s * 0.05, 0.27, -0.005]);
    const piede: V3 = passo ? [s * 0.036, 0.013 + passo.alta, 0.02 + passo.avanti] : [s * 0.05, 0.013 + 0.09 * su, 0.02 + 0.035 * su];
    // camminando il tallone si piega all'indietro, come a tutti gli uccelli
    const tallone: V3 = passo ? giuntura(q, piede, 0.139, 0.135, [0, 0.1, -1]).mezzo : [s * 0.052, 0.137 + 0.05 * su, -0.028];
    // la coscia di piume
    m.tubo([[...q, 0.046, 0.056], [...tra(q, tallone, 0.5), 0.034, 0.042], [...tra(q, tallone, 0.95), 0.0145, 0.016]], { con: "capelli", id: CORPO, col: mescola(T.petto, [0.06, 0.03, 0.03], 0.5) }, { giro: 20 });
    for (let k = 0; k < 40; k++) {
      const [a, t] = [r() * TAU, 0.05 + 0.6 * r()];
      const g = (t_: number) => { const c = tra(q, tallone, t_); const w = lerp(0.05, 0.016, t_); return piu(c, [Math.sin(a) * w, 0, Math.cos(a) * w * 1.18]); };
      ciocca(m, [0, 0.4, 0.75, 1].map((x) => g(Math.min(1.02, t + 0.4 * x))), tra(q, tallone, t), punta(0.012, 0.5), 0.0025, { con: "capelli", id: CORPO, col: penna(mescola(T.petto, [0.05, 0.03, 0.03], 0.7), T.petto, 0.5 + 0.5 * r()) }, k * 0.1);
    }
    m.tubo([[...tallone, 0.0125], [...tra(tallone, piede, 0.5), 0.0098], [...piede, 0.0115]], { ...pelle, col: (_u, v) => mescola(T.zampe, colore("#9a5b3c"), 0.35 * (Math.sin(v * 70) > 0.55 ? 1 : 0)) }, { giro: 12, fitto: 14 });
    // lo sperone
    m.tubo([[...tra(piede, tallone, 0.32), 0.0062], [...piu(tra(piede, tallone, 0.34), [-s * 0.01, 0.002, -0.018]), 0.0042], [...piu(tra(piede, tallone, 0.34), [-s * 0.014, 0.01, -0.03]), 0.0012]], pelle, { giro: 8 });
    for (const [g, L] of [[0, 0.076], [0.55, 0.062], [-0.55, 0.062], [Math.PI - 0.2 * s, 0.032]]) {
      const chiude = su * 0.9;
      const d: V3 = [Math.sin(g) * (1 - 0.6 * su), 0, Math.cos(g)];
      const p = (t: number, y: number): V3 => piu(piede, [d[0] * L * t, y - chiude * L * Math.min(1, t) ** 2 * 0.8, d[2] * L * t]);
      m.tubo([[...p(0, 0), 0.0105], [...p(0.45, 0.004), 0.0085], [...p(0.85, -0.004), 0.0068]], pelle, { giro: 10, fitto: 4 });
      m.tubo([[...p(0.86, -0.003), 0.0055], [...p(1.05, -0.004), 0.004], [...p(1.22, -0.011), 0.0012]], unghia, { giro: 8 });
    }
  });
}

/** Mezza larghezza della testa: qui le teste sono grandi, anche la sua. */
const K = 0.052;
const TESTA_FERMA: V3 = [0, 0.555, 0.125];
function testa(m: Maglia, T: Record<keyof typeof GALLO.tinte, Colore>, P: PosaGallo): void {
  const k = (p: V3): V3 => per(p, K);
  const bocca = clamp(P.bocca ?? 0);
  m.segna("gallo");
  // il cranio: davanti è pelle rossa, dietro cominciano le penne
  m.palla([0, 0, 0], k([0.8, 0.88, 1.0]), { con: "liscio", id: TESTA, col: (u, v) => { const z = Math.cos(u * TAU) * Math.cos((v - 0.5) * Math.PI); return mescola(T.colloScuro, T.faccia, clamp((z + 0.3) * 6)); } }, 36, 24);
  // il becco: due mezzi coni che si aprono; dentro è rosso scuro
  const dentro = colore("#7a231f");
  const corno = (v: number) => mescola(T.becco, colore("#8a5a2c"), 0.6 * clamp(v * 1.4 - 0.5));
  const mezzo = (s: 1 | -1, id: number, lungo: number, alto: number) => m.foglio(28, 16, (u, v) => {
    const a = u * TAU;
    const q = 1 - v;
    const [w, h] = [0.42 * q ** 0.72, alto * q ** 0.8];
    const c = Math.cos(a);
    // sopra scende a uncino
    return k([Math.sin(a) * w, s * (c * s > 0 ? Math.abs(c) * h : -0.05 * q * Math.abs(c)) - (s > 0 ? 0.2 * v ** 2.6 : -0.02 * v), lungo * v]);
  }, { con: "liscio", id, col: (u, v) => (Math.cos(u * TAU) * s < -0.12 ? dentro : corno(v)) }, { tondo: true, specchio: true });
  m.dove(k([0, -0.1, 0.72]), giroX(-0.2 * bocca), () => {
    mezzo(1, SOPRA, 1.08, 0.36);
    for (const s of [1, -1]) m.palla(k([s * 0.2, 0.2, 0.36]), k([0.05, 0.035, 0.09]), { con: "liscio", id: SOPRA, col: colore("#7d4a26") }, 10, 6);
  });
  m.dove(k([0, -0.13, 0.66]), giroX(0.78 * bocca), () => {
    mezzo(-1, SOTTO, 0.92, 0.24);
    if (bocca > 0.05) m.tubo([[0, 0.05, 0.1, 0.13], [0, 0.1, 0.4, 0.12], [0, 0.09, 0.66, 0.04]].map((p) => p.map((x) => x * K)), { con: "liscio", id: LINGUA, col: colore("#d9756a") }, { giro: 10, avanti: [0, 1, 0] });
  });
  // la cresta: cinque punte, quella dietro casca di lato
  const D = P.dondola ?? 0;
  const punte = [[0.08, 0.62], [0.26, 0.95], [0.46, 1.12], [0.67, 1.0], [0.88, 0.72]] as const;
  m.foglio(110, 14, (u, v) => {
    const h = 0.36 * Math.sin(Math.PI * clamp(u, 0.02, 0.98)) ** 0.5 + Math.max(...punte.map(([c, a]) => a * Math.max(0, 1 - ((u - c) / 0.108) ** 2) ** 0.62)) * 0.92;
    const [y, x] = [Math.sin(Math.PI * v) ** 0.55 * h, Math.cos(Math.PI * v)];
    const a = lerp(0.86, -0.98, u);
    const base: V3 = [0, Math.sqrt(Math.max(0.02, 1 - a * a * 0.94)) * 0.88 - 0.12, a];
    const casca = clamp((u - 0.55) / 0.25) * Math.max(0, y - 0.25) ** 1.4;
    return k([x * lerp(0.15, 0.055, clamp(y)) + casca * 0.95 + D * 0.45 * y * y, base[1] + y - casca * 0.75, base[2] - 0.32 * y * u - 0.05 * y]);
  }, { con: "liscio", id: CRESTA, col: (u, v) => mescola(T.cresta, colore("#7a1418"), 0.38 * (1 - Math.sin(Math.PI * v)) + 0.1 * Math.sin(u * 60)) }, { specchio: true });
  // i bargigli
  for (const s of [1, -1]) m.dove(k([s * 0.24, -0.42, 0.7]), dopo(giroZ(D * 1.3 + s * 0.1), giroX(0.12 - 0.35 * bocca)), () => m.foglio(20, 14, (u, v) => { const a = u * TAU; const w = Math.sin(Math.PI * v ** 0.75) ** 0.8; return k([Math.sin(a) * 0.12 * w, -1.12 * v, Math.cos(a) * 0.36 * w - 0.1 * v]); }, { con: "liscio", id: BARGIGLI, col: (_u, v) => mescola(T.cresta, colore("#8c1a1c"), 0.35 * (1 - v)) }, { tondo: true, specchio: true }));
  occhi(m, T, P);
}

/** Gli occhi della famiglia: bianco caldo, iride chiara, la riga scura sopra, la palpebra a mezz'asta. Sotto, le occhiaie. */
function occhi(m: Maglia, T: Record<keyof typeof GALLO.tinte, Colore>, P: PosaGallo): void {
  const R = 0.43 * K;
  const inchiostro = colore("#3a2417");
  for (const s of [1, -1]) {
    const chiuso = clamp(typeof P.chiuso === "object" ? P.chiuso[s > 0 ? 0 : 1] : P.chiuso ?? 0);
    // guardano di lato e un po' avanti
    const via = unita([s * 0.86, 0.1, 0.52]);
    const B = lungoY([0, 1, 0], via);
    m.dove([s * 0.5 * K, 0.2 * K, 0.3 * K], B, () => {
      const g = unita([-s * 0.34 * (P.gx ?? 0), 0.26 * (P.gy ?? 0) - 0.02, 1]);
      const G = lungoY(g, [0, 1, 0]);
      const anelli = [0, 0.2, 0.29, 0.3, 0.45, 0.575, 0.6, 0.62, 0.9, 1.3, 1.75];
      const tinte: Colore[] = [[0.08, 0.05, 0.04], [0.08, 0.05, 0.04], [0.08, 0.05, 0.04], mescola(T.iride, [0.25, 0.1, 0.04], 0.25), T.iride, mescola(T.iride, [0.2, 0.08, 0.04], 0.45), [0.22, 0.12, 0.08], colore("#fbf3e2"), colore("#fbf3e2"), colore("#efe0cc"), colore("#efe0cc")];
      m.foglio(36, anelli.length - 1, (u, v) => { const [a, f] = [u * TAU, anelli[anelli.length - 1 - Math.round(v * (anelli.length - 1))]]; return per(gira(G, [Math.sin(a) * Math.sin(f), Math.cos(f), Math.cos(a) * Math.sin(f)]), R); }, { con: "liscio", id: OCCHIO, col: (_u, v) => tinte[tinte.length - 1 - Math.round(v * (tinte.length - 1))] }, { tondo: true });
      m.palla(per(unita(piu(g, [0.13, 0.17, 0])), R * 0.99), [R * 0.095, R * 0.105, R * 0.05], { con: "luce", id: OCCHIO, col: [1, 0.98, 0.94] }, 10, 6);
      // le palpebre girano attorno all'asse orizzontale dell'occhio
      const su = 0.3 * Math.max(0, P.gy ?? 0) * (1 - chiuso) + lerp(lerp(0.78, 0.78 - 1.1 * GALLO.palpebre, 1 - clamp(P.apre ?? 0)), -0.42, chiuso);
      const palpebra = (da: number, a: number, q: number, col: (v: number) => Colore) => m.foglio(28, 10, (u, v) => { const [w, f] = [u * Math.PI, lerp(da, a, v)]; return [Math.cos(w) * R * q, Math.sin(w) * Math.sin(f) * R * q, Math.sin(w) * Math.cos(f) * R * q]; }, { con: "liscio", id: PALPEBRA, col: (_u, v) => col(v) }, { specchio: a > da });
      palpebra(su, 2.1, 1.1, (v) => mescola(mescola(T.faccia, T.occhiaie, 0.35), T.faccia, v * 2));
      palpebra(-0.62, -1.75, 1.09, (v) => mescola(T.occhiaie, T.faccia, clamp(v * 1.5 - 0.55)));
      // la piega sotto l'occhio di chi dorme poco
      const riga = (f: number, q: number, g0: number, c: Colore, da: number, a: number) => m.tubo(Array.from({ length: 13 }, (_, i) => { const w = lerp(da, a, i / 12); return [Math.cos(w) * R * q, Math.sin(w) * Math.sin(f) * R * q, Math.sin(w) * Math.cos(f) * R * q, g0 * R * (0.35 + 0.65 * Math.sin((Math.PI * i) / 12))]; }), { con: "liscio", id: ORLO, col: c }, { giro: 6, fitto: 1 });
      riga(su, 1.12, 0.085, inchiostro, 0.12, 3.02);
      riga(-0.98, 1.12, 0.05, mescola(T.occhiaie, [0.15, 0.05, 0.1], 0.35), 0.7, 2.44);
    });
  }
}

function collo(m: Maglia, T: Record<keyof typeof GALLO.tinte, Colore>, base: V3, o: V3, R: M3, gonfia: number): void {
  const su = piu(o, gira(R, per([0, -0.1, -0.35], K)));
  const L = Math.hypot(...meno(su, base));
  const C = morbida([[...su, 0.0415], [...piu(su, [0, -0.3 * L, -0.12 * L]), 0.042], [...tra(su, piu(base, [0, 0.01, 0.0]), 0.66), 0.052 * gonfia], [...base, 0.066 * gonfia]], 5);
  const n = C.length - 1;
  const F = C.map((p, i) => ({ c: [p[0], p[1], p[2]] as unknown as V3, r: p[3], B: lungoY(meno(C[Math.max(0, i - 1)] as unknown as V3, C[Math.min(n, i + 1)] as unknown as V3), [0, 0, 1]) }));
  // `t`: 0 sotto la testa … 1 alla base; oltre, la mantellina si apre sulle spalle
  const punto = (a: number, t: number, fuori: number): V3 => {
    const x = clamp(t) * n;
    const i = Math.min(n - 1, Math.floor(x));
    const [p, q] = [F[i], F[i + 1]];
    const w = x - i;
    const d = (f: typeof p): V3 => piu(f.c, piu(per(f.B[0], Math.sin(a) * (f.r + fuori)), per(f.B[2], Math.cos(a) * (f.r + fuori))));
    const e = tra(d(p), d(q), w);
    const oltre = Math.max(0, t - 1);
    return oltre ? scansaCorpo(piu(e, [Math.sin(a) * 0.075 * oltre, -0.12 * oltre, Math.cos(a) * 0.055 * oltre - 0.02 * oltre]), 0.02 + fuori) : e;
  };
  m.foglio(30, 18, (u, v) => punto(u * TAU, 1 - v, 0), { con: "capelli", id: COLLO, col: (_u, v) => mescola(T.colloScuro, T.collo, v) }, { tondo: true, riposo: (u, v) => [u * 0.3, v * 0.1, 0] });
  const r = dado(83);
  const file = 9;
  for (let f = file - 1; f >= 0; f--) {
    const quante = 24 + f * 2;
    for (let i = 0; i < quante; i++) {
      const a = ((i + (f % 2) * 0.5 + 0.4 * r()) / quante) * TAU;
      const [t0, l] = [-0.06 + f * 0.125 + 0.04 * r(), lerp(0.36, 0.62, f / file) * (0.85 + 0.3 * r())];
      const Q = [0, 0.33, 0.66, 1].map((t) => punto(a + 0.05 * Math.sin(i * 3.1) * t, Math.max(0, t0) + l * t, 0.003 + 0.006 * Math.sin(Math.PI * (0.1 + 0.7 * t))));
      if (!intera(Q)) continue;
      const oro = mescola(T.collo, T.sella, 0.7 * (1 - f / file));
      ciocca(m, Q, tra(su, base, clamp(t0 + l * 0.4)), punta(0.0105, 0.4), 0.003, { con: "capelli", id: COLLO, col: penna(T.colloScuro, mescola(oro, T.colloScuro, 0.3 * r()), 0.75 + 0.35 * r()) }, i * 0.04 + f);
    }
  }
}

/** Il gallo intero. Torna dov'è la testa. */
export function gallo(m: Maglia, P: PosaGallo = {}): { o: V3; R: M3 } {
  const T = Object.fromEntries(Object.entries(GALLO.tinte).map(([k, v]) => [k, colore(v)])) as Record<keyof typeof GALLO.tinte, Colore>;
  const giu = P.giu ?? 0;
  const perno: V3 = [0, 0.27 - giu, 0];
  const Rc = giroX(P.corpo ?? 0);
  const inCorpo = (p: V3): V3 => piu(perno, gira(Rc, meno(p, [0, 0.27, 0])));
  const o = piu(TESTA_FERMA, P.testa ?? [0, 0, 0]);
  const R = dopo(giroY(P.yaw ?? 0), dopo(giroX(P.pitch ?? 0), giroZ(P.roll ?? 0)));
  zampe(m, T, P.zampe ?? [0, 0], inCorpo, P.passi);
  m.dove(inCorpo([0, 0, 0]), Rc, () => {
    const f = 1 + 0.012 * (P.resp ?? 0) + 0.13 * (P.gonfia ?? 0);
    m.dove([0, 0, 0], [[f, 0, 0], [0, 1, 0], [0, 0, 1]], () => { corpo(m, T); coda(m, T); sella(m, T); ali(m, T, P.ali ?? [0, 0]); });
  });
  collo(m, T, inCorpo([0, 0.372, 0.092]), o, R, 1 + 0.16 * (P.gonfia ?? 0));
  m.dove(o, R, () => testa(m, T, P));
  return { o, R };
}
