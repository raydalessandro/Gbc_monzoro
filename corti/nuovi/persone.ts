// nuovi/persone.ts — un personaggio nuovo scritto a parole (età, corporatura, faccia, vestiti, il suo segno strano) diventa una scheda. Puro.
//
// Chi lo scrive non tocca mai le misure: sceglie da elenchi, e le misure escono da quelle dei tre corpi già provati. Così sta seduto,
// cammina e fa i gesti come gli altri. La grammatica resta obbligatoria: palpebre a mezz'asta, e almeno un segno strano in faccia.

import { clamp, lerp } from "../motore/numeri";
import type { Tratti } from "../motore/solido/persona/posa";
import type { Chi } from "../copione/catalogo";
import { disegna } from "../persone/corpo";
import { ILLPOLLI } from "../persone/illpolli";
import { nonSiFanno } from "../persone/lettere";
import { RAGAZZA, SIGNORE } from "../persone/prime_due";
import type { Paesano, Sta } from "../persone/scheda";
import { dipinge } from "../persone/viso";
import { NOMI_VOCI, VOCE_DI_RISERVA } from "../voci/voci";
import { type Cosa, Lettore, cosa, semeDi } from "./dati";

const chiavi = <T extends object>(x: T) => Object.keys(x) as (keyof T & string)[];

export const CORPORATURE = { magro: RAGAZZA, medio: ILLPOLLI, robusto: SIGNORE } as const;
export const PELLI = { chiara: ["#ecc3a2", "#dc8a72"], rosea: ["#e6b492", "#d97f66"], olivastra: ["#d2a176", "#c4744f"], ambrata: ["#bf8a5e", "#ad6444"], bruna: ["#996847", "#854b35"], scura: ["#7a5039", "#683c2c"] } as const;
export const COLORI = {
  nero: "#1d1c22", grafite: "#3a3a42", grigio: "#7d7a76", grigio_chiaro: "#b4b0a8", bianco: "#e8e2d4", panna: "#e4d6b6", sabbia: "#c9ad86", cammello: "#a97c4c", marrone: "#6b4a35", testa_di_moro: "#3f2b22",
  senape: "#c98a3c", arancio_bruciato: "#b8612f", mattone: "#9c4532", bordeaux: "#662730", rosa_antico: "#bd7f7c", prugna: "#553650", lilla: "#8f7fa3", blu_notte: "#262f4a", blu: "#36507c", carta_da_zucchero: "#7f9bae", petrolio: "#2b5357", verde_bottiglia: "#2c4a39", verde_oliva: "#5d6540", salvia: "#8b9b7c",
} as const;
export const CAPELLI = { neri: "#1f1a1a", castano_scuro: "#3c271d", castani: "#5a3a26", castano_chiaro: "#80583a", biondi: "#b8925a", rossi: "#93452a", grigi: "#75706a", bianchi: "#c9c4ba", rosa: "#b0697c", verdi: "#4f7059", blu: "#3d5480" } as const;
export const OCCHI = { azzurri: "#6fb2d6", verdi: "#6d8f5c", nocciola: "#8a6a3c", castani: "#4d3a22", grigi: "#7f8b92", neri: "#251c18" } as const;
export const TAGLI = {
  corti: "corti, pettinati indietro", stempiati: "corti, e la fronte che avanza", rasati: "rasati a zero: resta l'ombra", coda: "lunghi, legati in una coda", sciolti: "corti sopra e lunghi dietro, sciolti sulle spalle", cappellino: "un cappellino con la visiera piatta; con `scritta` ci si ricama sopra una parola",
} as const;
export const FACCE_FORMA = { ovale: "la più normale", tonda: "larga, guance piene", lunga: "stretta, mento lungo", quadrata: "mascella larga" } as const;
export const NASI = { piccolo: { punta: 0.2, largo: 0.125 }, dritto: { punta: 0.28, largo: 0.15 }, grosso: { punta: 0.32, largo: 0.215 }, lungo: { punta: 0.4, largo: 0.16 } } as const;
export const CIGLIA = { sottili: 0.052, normali: 0.075, folte: 0.112 } as const;
export const STANNO: Record<Sta, string> = {
  curvo: "curvo in avanti; seduto, coi gomiti sulle ginocchia", dritto: "dritto, le braccia lungo i fianchi", mani_dietro: "la pancia avanti e le mani dietro la schiena", mani_in_tasca: "il peso su una gamba e le mani nella tasca della felpa (solo con la felpa)",
};
export const ASCOLTA = {
  si_gira: { che: "si gira subito verso chi parla", segue: { testa: 0.75, tardi: 0.3 } },
  con_calma: { che: "si gira a metà, dopo un attimo", segue: { testa: 0.5, tardi: 0.5 } },
  solo_occhi: { che: "muove solo gli occhi, e tardi", segue: { testa: 0.22, tardi: 0.85 } },
} as const;
/** I segni strani: in faccia, che si leggono da lontano. Ne serve almeno uno. */
export const SEGNI = {
  occhi_rossi: "gli occhi arrossati: true", tatuaggio: "una parola tatuata sulla guancia, al massimo 6 lettere: \"MAI\"", cerotto: "un cerotto sulla guancia: \"destra\" o \"sinistra\"", occhio_nero: "un occhio pesto: \"destra\" o \"sinistra\"",
  occhiali_rotti: "gli occhiali tenuti insieme col nastro adesivo: true (servono gli `occhiali`)", anello: "un anello al naso: true", barba_lunghissima: "la barba fino al petto: true (serve la `barba`)", scritta: "la parola ricamata sul cappellino, al massimo 9 lettere (serve `capelli.taglio`: \"cappellino\")",
} as const;

const CAMPI = ["che", "carattere", "eta", "alto", "corporatura", "pelle", "viso", "capelli", "barba", "occhiali", "vestiti", "segni", "sta", "ascolta", "parla_con"] as const;
const DENTRO = { viso: ["forma", "naso", "occhi", "sopracciglia"], capelli: ["taglio", "colore"], vestiti: ["sopra", "colore", "camicia", "calzoni", "scarpe"] } as const;
export const LATI = ["destra", "sinistra"] as const;

/** Un colore: un nome della tavolozza, o un esadecimale che non sia troppo acceso per Monzoro di sera. */
function colore(L: Lettore, x: unknown, tavolozza: Readonly<Record<string, string>>, dove: string, riserva: string): string {
  if (x === undefined || x === true) return riserva;
  if (typeof x === "string" && /^#[0-9a-f]{6}$/i.test(x)) {
    const c = [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
    if (Math.max(...c) - Math.min(...c) > 155) L.no(dove, `«${x}» è troppo acceso: qui di sera i colori sono spenti. Abbassa la saturazione, o scegli fra: ${Object.keys(tavolozza).join(", ")}.`);
    return x.toLowerCase();
  }
  return tavolozza[L.nome(x, Object.keys(tavolozza), dove)];
}
const scuro = (c: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("")}`;

/** La scheda e il posto nel catalogo. `nome` è già controllato. */
export function persona(L: Lettore, nome: string, x: unknown, dove: string): Chi {
  if (!cosa(x)) { L.no(dove, "dev'essere un oggetto. Chiedi `come_si_crea` per il modulo."); return { che: "", carattere: "", parla: true, P: ILLPOLLI }; }
  L.campi(x, CAMPI, dove);
  const dentro = (k: keyof typeof DENTRO): Cosa => { const y = x[k]; if (y === undefined) return {}; if (!cosa(y)) { L.no(`${dove}, ${k}`, `dev'essere un oggetto con: ${DENTRO[k].join(", ")}.`); return {}; } L.campi(y, DENTRO[k], `${dove}, ${k}`); return y; };
  const che = L.testo(x.che, 10, 240, `${dove}, che`, "in una riga, chi è e che aspetto ha");
  const carattere = L.testo(x.carattere, 10, 240, `${dove}, carattere`, "come parla e come si comporta: serve a chi scrive le sue battute");
  const eta = L.numero(x.eta, 18, 95, `${dove}, eta`, 40, "a Monzoro sono tutti adulti");
  const alto = L.numero(x.alto, 1.5, 1.98, `${dove}, alto`, 1.72, "metri");
  const B: Paesano = CORPORATURE[L.nome(x.corporatura, chiavi(CORPORATURE), `${dove}, corporatura`, "medio")];
  const [pelle, gote] = PELLI[L.nome(x.pelle, chiavi(PELLI), `${dove}, pelle`, "rosea")];
  const viso = dentro("viso");
  const forma = L.nome(viso.forma, chiavi(FACCE_FORMA), `${dove}, viso.forma`, "ovale");
  const naso = NASI[L.nome(viso.naso, chiavi(NASI), `${dove}, viso.naso`, "dritto")];
  const iride = OCCHI[L.nome(viso.occhi, chiavi(OCCHI), `${dove}, viso.occhi`, "castani")];
  const ciglia = CIGLIA[L.nome(viso.sopracciglia, chiavi(CIGLIA), `${dove}, viso.sopracciglia`, "normali")];
  const chioma = dentro("capelli");
  const taglio = L.nome(chioma.taglio, chiavi(TAGLI), `${dove}, capelli.taglio`, "corti");
  const vecchio = clamp((eta - 48) / 24);
  const capelli = colore(L, chioma.colore, CAPELLI, `${dove}, capelli.colore`, vecchio > 0.6 ? CAPELLI.bianchi : CAPELLI.castani);
  const barba = x.barba === undefined || x.barba === false ? undefined : colore(L, x.barba, CAPELLI, `${dove}, barba`, capelli);
  const occhiali = x.occhiali === undefined || x.occhiali === false ? undefined : colore(L, x.occhiali, COLORI, `${dove}, occhiali`, COLORI.testa_di_moro);
  const veste = dentro("vestiti");
  const sopra = L.nome(veste.sopra, ["felpa", "cardigan"] as const, `${dove}, vestiti.sopra`, "felpa");
  const maglia = colore(L, veste.colore, COLORI, `${dove}, vestiti.colore`, COLORI.blu_notte);
  const camicia = colore(L, veste.camicia, COLORI, `${dove}, vestiti.camicia`, COLORI.bianco);
  if (veste.camicia !== undefined && sopra === "felpa") L.no(`${dove}, vestiti.camicia`, "la camicia si vede solo sotto il cardigan: con la felpa toglila.");
  const calzoni = colore(L, veste.calzoni, COLORI, `${dove}, vestiti.calzoni`, COLORI.grafite);
  const scarpe = colore(L, veste.scarpe, COLORI, `${dove}, vestiti.scarpe`, COLORI.marrone);
  const sta = L.nome(x.sta, chiavi(STANNO), `${dove}, sta`, "dritto");
  if (sta === "mani_in_tasca" && sopra !== "felpa") L.no(`${dove}, sta`, "la tasca davanti ce l'ha solo la felpa: metti `vestiti.sopra`: \"felpa\", o scegli un altro modo di stare.");
  const { segue } = ASCOLTA[L.nome(x.ascolta, chiavi(ASCOLTA), `${dove}, ascolta`, "con_calma")];

  const parla_con = L.nome(x.parla_con, NOMI_VOCI, `${dove}, parla_con`, VOCE_DI_RISERVA);

  // il segno strano
  const S = cosa(x.segni) ? x.segni : {};
  if (x.segni !== undefined && !cosa(x.segni)) L.no(`${dove}, segni`, "dev'essere un oggetto, per esempio { \"tatuaggio\": \"MAI\" }.");
  L.campi(S, chiavi(SEGNI), `${dove}, segni`);
  if (!chiavi(SEGNI).some((k) => S[k])) L.no(`${dove}, segni`, `serve almeno un segno strano in faccia, che si legga da lontano: è la regola di Monzoro. Si sceglie fra: ${chiavi(SEGNI).join(", ")}.`);
  const vero = (k: "occhi_rossi" | "occhiali_rotti" | "anello" | "barba_lunghissima"): boolean => { if (S[k] !== undefined && typeof S[k] !== "boolean") L.no(`${dove}, segni.${k}`, "si scrive true."); return S[k] === true; };
  const lato = (k: "cerotto" | "occhio_nero") => (S[k] === undefined ? undefined : L.nome(S[k], LATI, `${dove}, segni.${k}`) === "sinistra" ? 1 as const : -1 as const);
  const parola = (k: "tatuaggio" | "scritta", quante: number): string | undefined => {
    if (S[k] === undefined) return undefined;
    const t = L.testo(S[k], 1, quante, `${dove}, segni.${k}`, "una parola sola, corta").toUpperCase();
    const M = nonSiFanno(t);
    if (M.length) L.no(`${dove}, segni.${k}`, `non sappiamo disegnare ${M.map((c) => `«${c}»`).join(" ")}: solo lettere e numeri.`);
    return M.length ? "" : t;
  };
  const [tatuaggio, scritta, cerotto, livido] = [parola("tatuaggio", 6), parola("scritta", 9), lato("cerotto"), lato("occhio_nero")];
  if (scritta && taglio !== "cappellino") L.no(`${dove}, segni.scritta`, "la scritta sta sul cappellino: serve `capelli`: { \"taglio\": \"cappellino\" }.");
  if (vero("occhiali_rotti") && !occhiali) L.no(`${dove}, segni.occhiali_rotti`, "gli occhiali non ci sono: aggiungi `occhiali` con un colore.");
  if (vero("barba_lunghissima") && !barba) L.no(`${dove}, segni.barba_lunghissima`, "la barba non c'è: aggiungi `barba` con un colore.");
  if (tatuaggio && cerotto === 1) L.no(`${dove}, segni.cerotto`, "sulla guancia sinistra c'è già il tatuaggio: metti il cerotto a destra.");

  const T = B.tratti as Tratti;
  const k = { ovale: [0, 0, 0, 0, 0], tonda: [0.08, -0.06, 0.02, 0.09, 0.06], lunga: [-0.05, 0.1, 0.05, -0.04, -0.04], quadrata: [0.05, 0, -0.01, 0.11, 0.15] }[forma];
  const P: Paesano = {
    ...B, id: nome, ciuffi: 3 + (semeDi(nome) % 90), sta, disegna, dipinge, misure: { ...B.misure, alto },
    tratti: {
      ...T, largo: 0.99 + k[0], lungo: 1.09 + k[1], zigomi: 0.045 + k[2], mascella: 0.02 + k[3], mento: k[4],
      naso: { ...T.naso, ...naso, ponte: lerp(0.09, 0.15, clamp((naso.punta - 0.2) / 0.15)) },
      occhi: { w: 0.198, h: lerp(0.142, 0.118, vecchio), su: lerp(0.02, -0.012, vecchio), y: 0, iride: 0.119 },
      ciglia: { ...T.ciglia, y: 0.28, grosso: ciglia, arco: 0.055 },
    },
    tinte: { ...B.tinte, pelle, gote, capelli, maglia, calzoni, scarpe, suola: scuro(scarpe, 0.62), lacci: scuro(scarpe, 0.75), iride, lentiggini: 0, polvere: undefined, fodera: scuro(maglia, 0.8) },
    testa: {
      barba, occhiali, barbaLunga: S.barba_lunghissima === true ? 1.65 : undefined,
      stempiati: taglio === "stempiati" ? 0.9 : 0.25 * vecchio, folti: taglio === "stempiati" ? 0.8 : 1, rasati: taglio === "rasati" || undefined,
      lunghi: taglio === "coda" ? 0.16 : undefined, sciolti: taglio === "sciolti" ? 1.7 : undefined, dietro: taglio === "cappellino" ? 1 : undefined,
      cappello: taglio === "cappellino" ? { calotta: scuro(maglia, 0.55), visiera: COLORI.sabbia, bottone: COLORI.bianco, scritta: scritta || undefined } : undefined,
      palpebre: 0.33, rughe: vecchio || undefined, occhiaie: lerp(0.3, 0.65, vecchio), rossi: S.occhi_rossi === true ? 1 : undefined,
      scritta: tatuaggio ? { testo: tatuaggio, x: 0.55, y: -0.37, alta: tatuaggio.length > 3 ? 0.21 * (3.4 / tatuaggio.length) : 0.21, pende: 0.1 } : undefined,
      cerotto, livido, anello: S.anello === true ? "#d8d4c6" : undefined, nastro: S.occhiali_rotti === true ? "#ece7da" : undefined,
    },
    veste: { sopra, camicia: sopra === "cardigan" ? camicia : undefined, cordini: COLORI.bianco },
  };
  return { P, parla: true, parla_con, che, carattere, segue, seme: 3 + (semeDi(nome) % 40), riposo: sta === "mani_dietro" ? -0.1 : 0.04 };
}
