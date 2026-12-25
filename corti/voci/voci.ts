// voci/voci.ts — le voci pronte: come suonano, di che cosa sono fatte, chi le usa. Solo dati.
//
// Una voce è una miscela delle dieci del motore, spostata in su o in giù: nessuna è la voce di una persona, e nessuna imita qualcuno.
// Per farne una nuova si aggiunge una riga: le parti di `fatta` sommano a 1.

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
  svogliata: { che: "uomo sui trenta, media e molle, senza fretta: è quella di illpolli", fatta: { M1: 1 }, tono: 0, passo: 0.95 },
  stanca: { che: "uomo anziano, molto bassa: è quella del signore", fatta: { M2: 1 }, tono: 0, passo: 0.9 },
  asciutta: { che: "donna sui venticinque, piana e secca: è quella della ragazza", fatta: { F1: 1 }, tono: 0, passo: 1 },
  sfacciata: { che: "acuta e veloce, da gallo: è quella del gallo", fatta: { M4: 1 }, tono: 5, passo: 1.12 },
} as const satisfies Record<string, Timbro>;
export type NomeVoce = keyof typeof VOCI;
export const NOMI_VOCI = Object.keys(VOCI) as NomeVoce[];

/** Come cambia la voce col campo `voce` del momento: quanto va lenta e quanto forte arriva. */
export const MODI = { normale: { lenta: 1, forza: 1 }, piano: { lenta: 1.08, forza: 0.55 }, lenta: { lenta: 1.3, forza: 0.95 }, forte: { lenta: 0.97, forza: 1.35 } } as const;
export type Modo = keyof typeof MODI;
/** Per un personaggio nuovo che non dice con quale voce parla. */
export const VOCE_DI_RISERVA: NomeVoce = "svogliata";
