// motore/solido/persona/posa.ts — com'è fatta una persona, com'è vestita, e in che posa sta. Solo dati.

import type { Maglia, Pennello } from "../maglia";
import type { M3, V3 } from "../vet";
import type { Scheletro } from "./scheletro";

/** Le misure, in frazioni dell'altezza; `alto` è l'altezza in metri. */
export interface Misure {
  alto: number;
  /** mezza larghezza del viso: è l'unità con cui si misura tutta la testa */
  viso: number;
  /** a che altezza stanno mento, spalle, vita, orlo dei calzoni */
  mento: number;
  spalle: number;
  vita: number;
  orlo: number;
  /** quanto stanno larghe le spalle (dal centro), e quanto è pieno il corpo (1) */
  larghe: number;
  pieno: number;
  /** quanto è tondo e pieno (0 … 1: mani, scarpe), e dove stanno gli occhi (dal centro del viso) */
  tondo: number;
  occhi: { x: number };
}
/**
 * I tratti di un viso: quello che fa riconoscere un fratello dall'altro anche in sagoma, senza vestiti né colori.
 * Si misurano come la testa (testa.ts): mezze larghezze del viso, zero in mezzo agli occhi, y in su.
 */
export interface Tratti {
  /** quanto è larga tutta la testa (1), e quanto è lungo il viso dagli occhi al mento (1) */
  largo: number;
  lungo: number;
  /** quanto si allarga (+) o si stringe (−) agli zigomi, alla mascella, al mento */
  zigomi: number;
  mascella: number;
  mento: number;
  naso: { y: number; punta: number; ponte: number; largo: number };
  /** mezza larghezza e mezza altezza dell'occhio, quanto sale il canto di fuori, a che altezza sta, il raggio dell'iride */
  occhi: { w: number; h: number; su: number; y: number; iride: number };
  /** quanto sale in mezzo, quanto è grosso e lungo, quanto pende in fuori (+) e quanto si muove (1) */
  ciglia: { y: number; arco: number; grosso: number; lungo: number; pende: number; mosse: number };
  /** `storto`: quanto un canto sorride più dell'altro (+ la sua sinistra). `socchiusa`: quanto resta aperta quando nessuno la comanda e non è triste né concentrato */
  bocca: { y: number; largo: number; storto: number; socchiusa: number };
  orecchie: { grandi: number; fuori: number; y: number };
  chioma: {
    /** quanto è larga e quanto è alta */
    gonfia: number;
    alta: number;
    /** la frangia: da che giro si apre, di quanto le ciocche scappano di lì, quanto scendono vicino e lontano, quanto sono disuguali */
    riga: number;
    forza: number;
    vicino: number;
    lontano: number;
    vario: number;
    /** quanto scappano i ciuffi di lato (1), e quante e quanto alte sono le punte del vortice */
    scappa: number;
    punte: number;
    alte: number;
  };
}
/** I colori di una persona (esadecimali). */
export interface Tinte {
  pelle: string;
  capelli: string;
  maglia: string;
  calzoni: string;
  scarpe: string;
  suola: string;
  lacci: string;
  fazzoletto: string;
  mantella: string;
  fodera: string;
  orlo?: string;
  iride: string;
  gote: string;
  lentiggini: number;
  /** le mani, se non sono del colore della pelle (il pelo scuro di una volpe) */
  mani?: string;
  /** quello che ci resta sopra lavorando: la farina */
  polvere?: string;
}
export interface Persona {
  id: string;
  misure: Misure;
  tinte: Tinte;
  /** solo per chi ha la testa di testa.ts */
  tratti?: Tratti;
  /** il seme dei ciuffi: ognuno ha la sua testa */
  ciuffi: number;
  /** la mantella: fin dove scende (frazione dell'altezza), e se la chiude una spilla (altrimenti il fazzoletto sta sopra) */
  cade: number;
  spilla?: boolean;
  /** con che pennello si dipinge la maglia: lana (stoffa) se non si dice, tela liscia (liscio) */
  panno?: Pennello;
  /** chi non è un bambino si disegna da sé: il corpo sullo stesso scheletro, e la sua tela del viso */
  disegna?: (m: Maglia, P: Persona, posa: PosaPersona, quale: number) => Scheletro;
  dipinge?: (c: CanvasRenderingContext2D, P: Persona, V: Viso, ox: number, oy: number, lato: number) => void;
}

/** La faccia: gli stessi nomi di PosaBase (motore/contratti.ts), dove il significato è lo stesso. */
export interface Viso {
  gx?: number;
  gy?: number;
  chiuso?: number;
  pup?: number;
  bocca?: number;
  sorriso?: number;
  felice?: number;
  /** [la sua sinistra, la sua destra]: −1 giù … 1 su */
  ciglio?: readonly [number, number];
  /** le sopracciglia: −1 in pena (su al centro) … 1 aggrottate (giù al centro) */
  cruccio?: number;
  strizza?: number;
  /** le orecchie che si muovono, [la sua sinistra, la sua destra]: −1 indietro … 1 dritte in avanti */
  orecchie?: readonly [number, number];
}
/** Com'è chiusa una mano: indice, medio, anulare, mignolo (0 stesi … 1 chiusi), il pollice, e quanto le dita si aprono a ventaglio. */
export interface Dita {
  dita: readonly [number, number, number, number];
  pollice: number;
  apre: number;
}
export interface Braccio {
  /** il braccio in avanti e in fuori, il gomito piegato, il gomito girato verso il corpo (radianti) */
  avanti?: number;
  fuori?: number;
  gomito?: number;
  dentro?: number;
  /** la mano chiusa: 0 aperta … 1 pugno */
  pugno?: number;
  /** oppure: dove deve arrivare il polso, nello spazio della persona (metri) */
  mano?: V3;
  /** con `mano`: da che parte sta il gomito, e com'è girata la mano rispetto all'avambraccio */
  verso?: V3;
  giro?: M3;
  /** le dita una per una (vince su `pugno`), il polso piegato avanti (+), quanto si alza la spalla (metri) */
  dita?: Dita;
  polso?: number;
  /** quanto corre il braccio che oscilla (−1…1): il polso ci va dietro */
  trascina?: number;
  spalla?: number;
}
/** Dove sta la caviglia, nello spazio della persona (metri dal suolo di riferimento), e com'è girato il piede. */
export interface Piede {
  a: V3;
  /** punta in giù (+) o tallone in giù (−) */
  punta?: number;
  yaw?: number;
}
export interface PosaPersona {
  /** il bacino: quanto scende, quanto va di lato e in avanti (metri), quanto gira e pende */
  giu?: number;
  lato?: number;
  avanti?: number;
  bacino?: number;
  pende?: number;
  /** il busto rispetto al bacino: piegato in avanti, girato, inclinato di lato */
  piega?: number;
  torce?: number;
  inclina?: number;
  /** la testa rispetto al busto */
  testaYaw?: number;
  testaPitch?: number;
  testaRoll?: number;
  /** [sinistra, destra] sue */
  braccia?: readonly [Braccio, Braccio];
  piedi?: readonly [Piede, Piede];
  viso?: Viso;
  resp?: number;
  /** la mantella: se c'è, e dove la spinge l'aria (nello spazio della persona, 0…1) */
  mantella?: { spinta: readonly [number, number]; onda: number } | null;
  /** l'aria addosso anche senza mantella (capelli, fazzoletto), e il tempo della stoffa */
  vento?: readonly [number, number];
  onda?: number;
  /** la coda, per chi ce l'ha: di lato e in su, alla radice e in punta (radianti) */
  coda?: { lato: number; su: number; puntaLato: number; puntaSu: number };
}
