// voci/voci.ts — le voci pronte: come suonano, di che cosa sono fatte, chi le usa. Solo dati.
//
// Una voce è una miscela delle dieci del motore, spostata in su o in giù: nessuna è la voce di una persona, e nessuna imita qualcuno.
// Per farne una nuova si aggiunge una riga: le parti di `fatta` sommano a 1 (una parte sotto zero allontana da quella voce).

/** Le dieci voci di partenza, nell'ordine in cui stanno in stili.bin. */
export const PARTENZE = ["M1", "M2", "M3", "M4", "M5", "F1", "F2", "F3", "F4", "F5"] as const;
export type Partenza = (typeof PARTENZE)[number];
export interface Timbro {
  /** come suona, per chi deve sceglierla */
  che: string;
  fatta: Partial<Record<Partenza, number>>;
  /** semitoni in su o in giù: sposta tutto il timbro, come una gola più piccola o più grande */
  tono: number;
  /** quanto va svelta: 1 è il passo normale */
  passo: number;
}
export const VOCI = {
  // le quattro del cast: miscele cercate misurando la somiglianza con le voci registrate per i corti
  svogliata: { che: "uomo sui trenta, media e molle, senza fretta: è quella di illpolli", fatta: { M4: 0.84, M5: 0.2, F1: 0.11, F2: -0.13, F3: 0.05, F4: -0.07 }, tono: 0.4, passo: 0.95 },
  stanca: { che: "uomo anziano, bassa e lenta: è quella del signore", fatta: { M1: -0.16, M2: 0.29, M3: -0.11, M4: 0.71, M5: 0.34, F2: -0.11, F4: 0.04 }, tono: -2.1, passo: 0.9 },
  asciutta: { che: "donna sui venticinque, piana e secca: è quella della ragazza", fatta: { M1: 0.3, M2: -0.07, M4: 0.25, M5: 0.07, F1: 0.21, F2: -0.08, F3: 0.04, F4: -0.2, F5: 0.48 }, tono: 3.8, passo: 1 },
  sfacciata: { che: "acuta e veloce, da gallo: è quella del gallo", fatta: { M1: -0.3, M2: 0.08, M3: 0.35, M4: -0.27, M5: -0.2, F1: 0.62, F2: 0.23, F3: -0.1, F4: 0.52, F5: 0.07 }, tono: 2.9, passo: 1.12 },
  // le altre: per i personaggi nuovi
  vivace: { che: "uomo giovane, svelto e pieno di energia", fatta: { M1: 1 }, tono: 1, passo: 1.08 },
  seria: { che: "uomo sicuro e ben scandito, da chi annuncia qualcosa", fatta: { M3: 1 }, tono: 0, passo: 1 },
  calda: { che: "uomo basso e sommesso, da chi racconta una storia", fatta: { M5: 1 }, tono: 0, passo: 0.95 },
  cavernosa: { che: "bassissima e lenta: per una creatura grossa, o chi ha fumato tutta la vita", fatta: { M2: 1 }, tono: -4, passo: 0.92 },
  dolce: { che: "donna gentile e calma, un po' bassa", fatta: { F5: 1 }, tono: 0, passo: 0.95 },
  decisa: { che: "donna netta, da chi non ha tempo da perdere", fatta: { F4: 1 }, tono: 0, passo: 1.03 },
  squillante: { che: "ragazza giocosa, chiara e allegra", fatta: { F2: 1 }, tono: 1, passo: 1.05 },
  piccina: { che: "acutissima e svelta: per un bambino, un animale o una cosa piccola", fatta: { F2: 1 }, tono: 5, passo: 1.1 },
} as const satisfies Record<string, Timbro>;
export type NomeVoce = keyof typeof VOCI;
export const NOMI_VOCI = Object.keys(VOCI) as NomeVoce[];

/** Come cambia la voce col campo `voce` del momento: quanto va lenta e quanto forte arriva. */
export const MODI = { normale: { lenta: 1, forza: 1 }, piano: { lenta: 1.08, forza: 0.55 }, lenta: { lenta: 1.3, forza: 0.95 }, forte: { lenta: 0.97, forza: 1.35 } } as const;
export type Modo = keyof typeof MODI;
/** Per un personaggio nuovo che non dice con quale voce parla. */
export const VOCE_DI_RISERVA: NomeVoce = "svogliata";
