// copione/catalogo.ts — tutto quello che un copione può nominare: chi, dove, in che posto, da quale inquadratura, con che gesto. Solo dati.
//
// È l'unico elenco: da qui leggono il controllo, il montaggio e il server che risponde agli amici. Un nome che non è qui non esiste.

import type { Ripresa } from "../motore/solido/quadro";
import type { V3 } from "../motore/solido/vet";
import { BAR_SERA, BAR_SERA_PANCA, BAR_TRAMONTO, RIPRESE as DEL_BAR } from "../luoghi/bar_battisti";
import { CICLABILE, RIPRESE as DELLA_CICLABILE } from "../luoghi/ciclabile";
import { PUNTI, type NomePunto, campetto } from "../luoghi/campetto";
import type { Luogo, Ombre } from "../luoghi/luogo";
import { OSTERIA, RIPRESE as DELL_OSTERIA } from "../luoghi/osteria";
import { PANCHINA, SEDUTA } from "../luoghi/panchina";
import { LUOGHI as SULLA_PIANTA } from "../luoghi/pianta";
import { RIPRESE as DELLA_TETTOIA, TETTOIA } from "../luoghi/tettoia";
import { ILLPOLLI } from "../persone/illpolli";
import { RAGAZZA, SIGNORE } from "../persone/prime_due";
import type { Mossa } from "../nuovi/movimenti";
import type { Paesano } from "../persone/scheda";
import type { NomeVoce } from "../voci/voci";

// ------------------------------------------------------------------ chi --
export interface Chi {
  che: string;
  /** come parla e come si comporta: serve a chi scrive le battute */
  carattere: string;
  /** le persone; il gallo e la bici si disegnano da sé */
  P?: Paesano;
  parla: boolean;
  /** con quale voce, fra quelle di voci/voci.ts */
  parla_con?: NomeVoce;
  /** chi ascolta: quanto ci va con la testa (il resto lo fanno gli occhi), e dopo quanto se ne accorge */
  segue?: { testa: number; tardi: number };
  /** gli angoli della bocca quando non fa niente, e il seme delle sue piccole mosse */
  riposo?: number;
  seme?: number;
}
export const CHI = {
  illpolli: { P: ILLPOLLI, segue: { testa: 0.75, tardi: 0.3 }, seme: 14, parla: true, parla_con: "svogliata", che: "Trentenne curvo, barba lunga castana, occhi chiari, cappellino con scritto ILLPOLLI. Ha una bici elettrica nera.", carattere: "Spiega la vita agli altri e se ne dimentica un pezzo. Fa sempre lo stesso gesto: pollice, indice e medio spalancati." },
  signore: { P: SIGNORE, segue: { testa: 0.22, tardi: 0.85 }, riposo: -0.15, seme: 5, parla: true, parla_con: "stanca", che: "Sessantenne robusto, barba bianca, occhiali, cardigan verde. Dietro le lenti gli occhi sono rossi, e al buio si vedono solo quelli.", carattere: "Parla poco e chiude lui. Dice cose enormi come se leggesse la lista della spesa. Non si gira quasi mai: muove gli occhi." },
  ragazza: { P: RAGAZZA, segue: { testa: 0.5, tardi: 0.5 }, seme: 22, parla: true, parla_con: "asciutta", che: "Ventisei anni, capelli lunghi scuri, felpa ocra, mani in tasca, BOH tatuato in faccia.", carattere: "Una parola sola quando ne servirebbero dieci. Smonta gli altri senza alzare la voce." },
  gallo: { segue: { testa: 0.85, tardi: 0.15 }, parla: true, parla_con: "sfacciata", che: "Un gallo vero, con le occhiaie. Che parli non stupisce nessuno.", carattere: "Sfacciato, parla tantissimo. Sembra che stia per dire una cosa complicatissima, poi è una banalità, ed è geniale." },
  bici: { parla: false, che: "La bici elettrica di illpolli, nera, con le gomme larghe. Sta sul cavalletto.", carattere: "" },
} as const satisfies Record<string, Chi>;
export type NomeChi = keyof typeof CHI;

// ------------------------------------------------------------------ dove --
/** Dove si va, x è alla sinistra di chi cammina e z è avanti; dove si sta, sono i metri del luogo. */
export interface Posto { x: number; z: number; yaw: number; seduta?: number; /** ci sta la bici: da sola, o con illpolli in sella */ bici?: true; che: string }
export interface Quadro { ripresa: Ripresa; ombre?: Ombre; che: string }
export interface Dove {
  che: string;
  luogo: Luogo;
  posti: Readonly<Record<string, Posto>>;
  /** le inquadrature del posto; la prima è quella da cui si parte se non si dice niente */
  quadri: Readonly<Record<string, Quadro>>;
  /** da che parte sta la camera, sul piano, quando si stringe su qualcuno */
  fronte: readonly [number, number];
  /** dove scende la veduta dall'alto quando il corto comincia qui; null se sulla pianta non c'è */
  arrivo: keyof typeof SULLA_PIANTA | null;
  /** qui non si sta fermi: tutta la scena la fanno andando. Da dove si può partire */
  si_va?: Readonly<Record<string, number>>;
}
const posto = (p: { x: number; z: number; yaw: number; seduta?: number }, che: string): Posto => ({ ...p, che });
const quadro = (ripresa: Ripresa, che: string, ombre?: Ombre): Quadro => ({ ripresa, che, ombre });
const strette = (attorno: V3, raggio: number): Ombre => ({ attorno, raggio });

const sotto = (che: string, luogo: Luogo, largo: Ripresa, altri: Record<string, Quadro>, seduti: number): Dove => ({
  che, luogo, fronte: [0, 1], arrivo: "panchina",
  posti: {
    sinistra: { x: -seduti, z: 0, yaw: 0, seduta: SEDUTA, che: "seduto sulla panchina, a sinistra di chi guarda" },
    centro: { x: 0, z: 0, yaw: 0, seduta: SEDUTA, che: "seduto in mezzo alla panchina" },
    destra: { x: seduti, z: 0, yaw: 0, seduta: SEDUTA, che: "seduto sulla panchina, a destra" },
    in_piedi_sinistra: { x: -1.5, z: 0.75, yaw: 0.6, che: "in piedi davanti al lampione, girato verso la panchina" },
    in_piedi_destra: { x: 1.5, z: 0.75, yaw: -0.6, che: "in piedi a destra, girato verso la panchina" },
    bici_destra: { x: 1.62, z: 0.66, yaw: -0.62, bici: true, che: "la bici ferma a destra della panchina; illpolli può starci in sella" },
  },
  quadri: { largo: quadro(largo, "tutta la panchina e chi c'è"), ...altri },
});
const NEL_CAMPETTO: Record<Exclude<NomePunto, "veduta">, { che: string; posti: Record<string, string>; quadri: Record<string, string>; bici?: Posto }> = {
  porta: {
    che: "Il campetto, davanti alla porta: rete, montagnola dietro, lampione a globo.",
    posti: { palo: "in piedi accanto al palo di sinistra", mezzo: "in piedi in mezzo alla porta", altro_palo: "in piedi accanto al palo di destra" },
    quadri: { largo: "tutta la porta", due: "chi sta in mezzo e chi sta al palo di sinistra, a mezza figura" },
  },
  panchine: {
    che: "Il campetto, le due panchine in fondo, con lo scivolo appena fuori.",
    posti: { sinistra: "seduto sulla panchina di sinistra", sinistra2: "seduto sulla panchina di sinistra, dall'altra parte", destra: "seduto sulla panchina di destra", destra2: "seduto sulla panchina di destra, dall'altra parte" },
    quadri: { largo: "tutte e due le panchine", sinistra: "la panchina di sinistra", destra: "la panchina di destra" },
  },
  scivolo: {
    che: "Il campetto, in fondo ai due scivoli dei bambini: ci si siedono gli adulti.",
    posti: { rosso: "seduto in fondo allo scivolo rosso", giallo: "seduto in fondo allo scivolo giallo" },
    quadri: { largo: "gli scivoli e la casetta", due: "chi è seduto, più da vicino" },
  },
  montagnola: {
    che: "Il campetto, seduti per terra ai piedi della montagnola.",
    posti: { sinistra: "seduto per terra a sinistra", destra: "seduto per terra a destra" },
    quadri: { largo: "la montagnola", due: "chi è seduto, più da vicino" },
  },
};
function alCampetto(n: Exclude<NomePunto, "veduta">): Dove {
  const { che, posti, quadri } = NEL_CAMPETTO[n];
  const P = PUNTI[n] as unknown as { posti: Record<string, Posto>; riprese: Record<string, Ripresa> };
  const { da, a } = P.riprese.largo;
  const l = Math.hypot(da[0] - a[0], da[2] - a[2]);
  return {
    che, luogo: campetto(n), arrivo: "campetto", fronte: [(da[0] - a[0]) / l, (da[2] - a[2]) / l],
    posti: Object.fromEntries(Object.entries(posti).map(([k, c]) => [k, posto(P.posti[k], c)])),
    quadri: Object.fromEntries(Object.entries(quadri).map(([k, c]) => [k, quadro(P.riprese[k], c)])),
  };
}
const alBar = (che: string, luogo: Luogo, prima: "largo" | "panca"): Dove => {
  const P = luogo.posti!;
  const Q: Record<string, Quadro> = {
    largo: quadro(DEL_BAR.largo, "tutta la facciata con le insegne, e il piazzale"),
    piazzale: quadro(DEL_BAR.piazzale, "chi sta sul piazzale, a mezza figura", strette([8.9, 1.6, 4], 6)),
    soglia: quadro(DEL_BAR.soglia, "la porta del circolo e chi sta sotto la gronda", strette([11.1, 1.8, 1], 4.5)),
    panca: quadro(DEL_BAR.panca, "la panca lungo il muro", strette([16.3, 1.5, 1.2], 3.6)),
  };
  return {
    che, luogo, fronte: [0, 1], arrivo: "bar",
    posti: {
      piazzale_sinistra: posto(P.piazzale_sinistra, "in piedi sul piazzale, a sinistra"),
      piazzale_centro: posto(P.piazzale_centro, "in piedi sul piazzale, in mezzo"),
      piazzale_destra: posto(P.piazzale_destra, "in piedi sul piazzale, a destra"),
      soglia: posto(P.soglia, "in piedi davanti alla porta del circolo"),
      portico: posto(P.portico, "in piedi sotto la gronda, fra i pilastri"),
      panca_sinistra: posto(P.panca_sinistra, "seduto sulla panca lungo il muro, a sinistra"),
      panca_destra: posto(P.panca_destra, "seduto sulla panca lungo il muro, a destra"),
      cordolo: posto(P.cordolo, "seduto per terra sul cordolo del marciapiede"),
      bici_piazzale: { x: 5.9, z: 6.5, yaw: 0.55, bici: true, che: "la bici ferma sul piazzale, a sinistra; illpolli può starci in sella" },
    },
    quadri: Object.fromEntries(Object.entries(Q).sort(([a], [b]) => Number(b === prima) - Number(a === prima))),
  };
};

export const LUOGHI: Readonly<Record<string, Dove>> = {
  panchina: sotto("La panchina sotto il lampione, di sera, in fondo al parcheggio. Dietro, una siepe e un palazzo.", PANCHINA, { da: [0, 1.3, 6.6], a: [0, 1.13, 0], apre: 0.268 }, {}, 0.62),
  tettoia: sotto("La stessa panchina sotto una tettoia di lamiera, col parcheggio e le auto dietro.", TETTOIA, DELLA_TETTOIA.largo, {
    trequarti: quadro(DELLA_TETTOIA.trequarti, "di tre quarti, con le auto: per aprire, non per i dialoghi"),
    dietro: quadro(DELLA_TETTOIA.dietro, "da dietro la lamiera: si vedono solo le gambe. Per finire, o per un silenzio"),
  }, 0.68),
  osteria: {
    che: "L'osteria con la porta accesa, due tavolini fuori e la televisione che va.", luogo: OSTERIA, fronte: [0, 1], arrivo: null,
    posti: {
      tavolo_sinistra: posto(OSTERIA.posti!.tavolo_sinistra, "seduto al tavolino di destra, dal lato della porta"),
      tavolo_centro: posto(OSTERIA.posti!.tavolo_centro, "seduto al tavolino di destra, contro il muro"),
      tavolo_destra: posto(OSTERIA.posti!.tavolo_destra, "seduto al tavolino di destra, dal lato esterno"),
      altro_tavolo_sinistra: posto(OSTERIA.posti!.altro_tavolo_sinistra, "seduto al tavolino di sinistra, dal lato esterno"),
      altro_tavolo_destra: posto(OSTERIA.posti!.altro_tavolo_destra, "seduto al tavolino di sinistra, dal lato della porta"),
      porta_sinistra: posto(OSTERIA.posti!.porta_sinistra, "in piedi davanti alla porta, a sinistra"),
      porta_destra: posto(OSTERIA.posti!.porta_destra, "in piedi davanti alla porta, a destra"),
      sulla_soglia: posto(OSTERIA.posti!.sulla_soglia, "in piedi sulla soglia, controluce"),
      bici_davanti: { x: -2.7, z: 3, yaw: 0.75, bici: true, che: "la bici ferma sul marciapiede davanti all'osteria; illpolli può starci in sella" },
    },
    quadri: {
      facciata: quadro(DELL_OSTERIA.facciata, "tutta la facciata"),
      porta: quadro(DELL_OSTERIA.porta, "chi sta davanti alla porta", strette([0, 1.1, 0.8], 2.6)),
      tavolo: quadro(DELL_OSTERIA.tavolo, "chi è seduto al tavolino di destra", strette([2.3, 1, 0.9], 2.4)),
    },
  },
  ciclabile: {
    che: "La ciclabile verso Cusago, di sera: pista rossa, lampioni, muretto e siepe. Qui camminano per tutta la scena, e la camera li accompagna.", luogo: CICLABILE, arrivo: null,
    fronte: [0.78, 0.626], si_va: { inizio: 60, alberi: 38, lampione: 12, cartelli: -4, slargo: -14 },
    posti: {
      davanti: { x: 0.05, z: 0.3, yaw: 0, che: "cammina, un passo avanti" },
      dietro: { x: 0.6, z: -0.5, yaw: 0, che: "cammina, mezzo passo indietro, dalla parte della strada" },
      in_fondo: { x: -0.25, z: -1.45, yaw: 0, che: "chiude la fila: è il posto del gallo" },
      bici: { x: -0.72, z: 1.2, yaw: 0, bici: true, che: "illpolli in sella che pedala a passo d'uomo accanto a loro" },
    },
    quadri: {
      davanti: quadro(DELLA_CICLABILE.davanti, "da davanti, di tre quarti: si vedono tutti e la strada già fatta", { attorno: [0, 0.8, 0], raggio: 3.2 }),
      fianco: quadro(DELLA_CICLABILE.fianco, "di fianco dalla strada, tutti interi, col muretto e i lampioni che scorrono", { attorno: [0, 0.8, 0], raggio: 3.2 }),
      mezzo: quadro(DELLA_CICLABILE.mezzo, "di fianco, dalla vita in su: per chi parla", { attorno: [0, 1, 0.2], raggio: 2.2 }),
      piedi: quadro(DELLA_CICLABILE.piedi, "solo i piedi e le ruote: per un silenzio", { attorno: [0, 0.8, 0], raggio: 3.2 }),
      basso: quadro(DELLA_CICLABILE.basso, "all'altezza del gallo: degli altri si vedono le gambe", { attorno: [0, 0.8, 1.2], raggio: 3 }),
    },
  },
  ciclabile_lampione: {
    che: "La ciclabile verso Cusago, fermi sotto un lampione, col muretto dietro.", luogo: CICLABILE, fronte: [0, 1], arrivo: null,
    posti: {
      sinistra: { x: 6.55, z: -0.3, yaw: 0.45, che: "in piedi sulla pista, a sinistra di chi guarda" },
      centro: { x: 7.5, z: -0.65, yaw: 0, che: "in piedi sulla pista, in mezzo" },
      destra: { x: 8.45, z: -0.3, yaw: -0.45, che: "in piedi sulla pista, a destra" },
      davanti: { x: 7.45, z: 0.55, yaw: 0.2, che: "in mezzo, più vicino a chi guarda: è il posto del gallo" },
      bici_destra: { x: 9.75, z: 0.15, yaw: -0.7, bici: true, che: "la bici ferma a destra; illpolli può starci in sella" },
    },
    quadri: { largo: quadro({ da: [7.8, 1.35, 7.4], a: [7.8, 1.08, 0], apre: 0.235 }, "tutti interi, col lampione e il muretto", { attorno: [7.8, 0.9, 0], raggio: 3.2 }) },
  },
  campetto_porta: alCampetto("porta"),
  campetto_panchine: alCampetto("panchine"),
  campetto_scivolo: alCampetto("scivolo"),
  campetto_montagnola: alCampetto("montagnola"),
  bar: alBar("Il bar trattoria di sera, con le due insegne accese e il piazzale davanti.", BAR_SERA, "largo"),
  bar_panca: alBar("Il bar trattoria di sera, dalla parte della panca lungo il muro.", BAR_SERA_PANCA, "panca"),
  bar_tramonto: alBar("Il bar trattoria al tramonto, con la luce arancione radente.", BAR_TRAMONTO, "largo"),
};
/** Dove può scendere l'apertura dall'alto. */
export const ARRIVI = Object.keys(SULLA_PIANTA);

// ------------------------------------------------------------------ che cosa si può chiedere a uno --
/** Le inquadrature che si calcolano da sole su chi si nomina: «primo:gallo», «mezzo:illpolli», «insieme:signore+gallo». */
export const STRETTI = {
  primo: "primo piano di uno solo: «primo:gallo». Per la frase che conta",
  mezzo: "uno solo dalla vita in su: «mezzo:illpolli»",
  da_solo: "da dietro e dal basso, uno fermo che guarda gli altri andarsene: «da_solo:gallo». Solo dove si cammina, dopo «resta_indietro»",
  insieme: "due o tre vicini, dalla vita in su: «insieme:signore+gallo»",
} as const;
export const FACCE = {
  neutra: { che: "la solita faccia, palpebre a mezz'asta" },
  mezzo_sorriso: { che: "un angolo della bocca che sale", sorriso: 0.4 },
  sopracciglio: { che: "un sopracciglio su: «ah sì?»", ciglio: [0.65, -0.05] },
  perplessa: { che: "ci sta pensando, e non torna", ciglio: [-0.3, 0.45], cruccio: 0.25 },
  seccata: { che: "gli hanno rotto le scatole", cruccio: 0.65, sorriso: -0.25 },
  triste: { che: "gli occhi giù agli angoli", cruccio: -0.65, sorriso: -0.25 },
  occhi_chiusi: { che: "chiude gli occhi e li tiene chiusi", chiuso: 1 },
} as const satisfies Record<string, { che: string; sorriso?: number; ciglio?: readonly [number, number]; cruccio?: number; chiuso?: number }>;
export type NomeFaccia = keyof typeof FACCE;

export interface Gesto { che: string; /** scritto coi dati, in questo copione */ mossa?: Mossa; /** chi lo sa fare; se manca, tutte le persone */ solo?: readonly string[]; /** serve la lattina in mano */ lattina?: true; /** solo in piedi */ in_piedi?: true; /** gli servono due mani: niente lattina */ due?: true; /** in sella le mani stanno sul manubrio */ in_sella?: true; /** si fa anche camminando */ in_cammino?: true; /** ha senso solo dove si cammina */ solo_in_cammino?: true }
const DEL_GALLO = ["gallo"] as const;
export const GESTI = {
  niente: { che: "resta fermo", in_sella: true, in_cammino: true, solo: ["illpolli", "signore", "ragazza", "gallo"] },
  tre_dita: { che: "le due mani su con pollice, indice e medio spalancati: il gesto di illpolli, lo fa da solo quando parla", in_cammino: true, solo: ["illpolli"] },
  mano_aperta: { che: "una mano davanti, aperta: «e allora?»", in_cammino: true },
  due_mani: { che: "tutte e due le mani aperte davanti: «è così»", in_cammino: true },
  spalle: { che: "alza le spalle", in_sella: true, in_cammino: true },
  indica: { che: "punta il dito verso chi o che cosa dice `guarda` (senza, davanti a sé)", in_cammino: true },
  saluta: { che: "alza una mano e saluta", in_cammino: true },
  nuca: { che: "si gratta dietro la testa", in_cammino: true },
  fianchi: { che: "le mani sui fianchi", in_piedi: true, due: true },
  si_sporge: { che: "si sporge in avanti verso chi guarda: sta per dire un segreto", in_sella: true },
  beve: { che: "beve dalla lattina", lattina: true },
  lascia_lattina: { che: "apre la mano e la lattina resta ferma per aria. Nessuno ci fa caso", lattina: true },
  lattina_cade: { che: "la lattina lasciata per aria cade", lattina: true },
  tronfio: { che: "petto in fuori, testa alta: come parla di solito", in_cammino: true, solo: DEL_GALLO },
  ali_aperte: { che: "apre tutte e due le ali: l'annuncio solenne", in_cammino: true, solo: DEL_GALLO },
  un_ala: { che: "apre un'ala sola e indica", in_cammino: true, solo: DEL_GALLO },
  sbatte_ali: { che: "due sbattute d'ali e si ricompone", in_cammino: true, solo: DEL_GALLO },
  di_spalle: { che: "si gira di spalle e ci resta, anche se parla, finché non fa un altro gesto. Nel primo momento di una scena è già girato", solo: DEL_GALLO },
  si_rigira: { che: "torna a girarsi verso gli altri, senza fare altro", solo: DEL_GALLO },
  si_addormenta: { che: "le palpebre gli calano piano mentre parla, la testa scende, e poi dorme finché non fa altro", solo: DEL_GALLO },
  dorme: { che: "dorme: occhi chiusi, respiro lungo. Resta così finché non parla o non fa altro. Nel primo momento di una scena dorme già", solo: DEL_GALLO },
  apre_un_occhio: { che: "dorme ancora, ma apre un occhio solo", solo: DEL_GALLO },
  resta_indietro: { che: "si ferma mentre gli altri vanno avanti. Con «primo:gallo» o «da_solo:gallo» la camera resta con lui", in_cammino: true, solo_in_cammino: true, solo: DEL_GALLO },
  li_raggiunge: { che: "di corsa, torna al suo posto nel gruppo", in_cammino: true, solo_in_cammino: true, solo: DEL_GALLO },
  fermo: { che: "si ferma di colpo, non muove più niente: per la frase finale e il silenzio dopo", solo: DEL_GALLO },
} as const satisfies Record<string, Gesto>;
export type NomeGesto = keyof typeof GESTI;
/** Dove si può guardare, oltre a qualcuno che è in scena. */
export const SGUARDI = {
  davanti: "davanti a sé, verso chi guarda il corto",
  terra: "per terra",
  cielo: "in su",
  sinistra: "fuori campo, a sinistra di chi guarda",
  destra: "fuori campo, a destra",
  chi_parla: "torna a seguire chi parla, come fa da solo se non gli si dice niente",
} as const;
export const LUCI = {
  sfarfalla: "la luce trema mezzo secondo e resta accesa",
  alba: "fa giorno: in otto secondi il cielo passa dalla notte alla mattina, e resta giorno. Il lampione resta acceso. Conviene un momento muto con l'inquadratura larga e una pausa di almeno 8 secondi",
  spenta: "la luce si spegne e resta spenta fino alla fine della scena. Del signore si vedono solo gli occhi rossi. Di giorno si spegne solo il lampione",
} as const;
/** Quando comincia la scena. */
export const ORE = { sera: "com'è il luogo di solito", giorno: "di mattina, col lampione ancora acceso" } as const;
/** Come si dice una battuta. Senza le voci cambia solo quanto dura, e se è sussurrata le parole sullo schermo sono più piccole; come cambia la voce sta in voci/voci.ts. */
export const VOCE = {
  piano: { che: "sussurrata", lenta: 1.12 },
  lenta: { che: "detta con calma, le parole staccate", lenta: 1.4 },
  forte: { che: "gridata", lenta: 0.95 },
} as const satisfies Record<string, { che: string; lenta: number }>;
export const IN_MANO = ["lattina"] as const;

/** Tutto quello che un copione può nominare: il catalogo, più quello che il copione si è fatto da sé. */
export interface Catalogo { chi: Readonly<Record<string, Chi>>; luoghi: Readonly<Record<string, Dove>>; gesti: Readonly<Record<string, Gesto>> }
export const CATALOGO: Catalogo = { chi: CHI, luoghi: LUOGHI, gesti: GESTI };
