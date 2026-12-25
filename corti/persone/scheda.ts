// persone/scheda.ts — la scheda di una persona di Monzoro. Solo dati: è quello che si compila per farne una nuova.

import type { Persona } from "../motore/solido/persona/posa";

/** Una sezione del busto: a che altezza (0 vita … 1 spalle), mezza larghezza, mezza profondità, quanto sporge davanti; in frazioni dell'altezza. */
export type Sezione = readonly [t: number, largo: number, fondo: number, avanti: number];

/** Come sta di suo, da fermo e camminando: metà del personaggio è qui. */
export type Sta = "curvo" | "dritto" | "mani_dietro" | "mani_in_tasca";

export interface Paesano extends Persona {
  sta: Sta;
  testa: {
    /** capelli lunghi, raccolti in una coda: quanto pende (frazione dell'altezza). Senza, sono corti */
    lunghi?: number;
    /** 0 … 1: quanto la fronte è alta alle tempie; e quanto sono folti (1) */
    stempiati?: number;
    folti?: number;
    /** rasati a zero: resta solo l'ombra */
    rasati?: boolean;
    /** corti sopra e lunghi dietro, sciolti: quanto scendono (mezze larghezze del viso) */
    sciolti?: number;
    /** colori: le tempie se sono più chiare, la barba, la montatura degli occhiali. Se mancano, non ci sono */
    tempie?: string;
    barba?: string;
    occhiali?: string;
    /** quanto la barba scende oltre il mento (mezze larghezze del viso). Senza, è corta */
    barbaLunga?: number;
    /** il cappellino: calotta, visiera piatta, bottone e occhielli, e la scritta ricamata davanti (lettere e numeri) */
    cappello?: { calotta: string; visiera: string; bottone: string; scritta?: string };
    /** i capelli che escono dietro le orecchie, sotto il cappellino: quanto scendono (mezze larghezze del viso) */
    dietro?: number;
    /** 0 … 1: quanto il tempo ha segnato il viso */
    rughe?: number;
    /** 0 … 1: quanto le palpebre pendono sempre. A Monzoro nessuno spalanca gli occhi */
    palpebre?: number;
    /** 0 … 1: gli occhi arrossati; e le occhiaie */
    rossi?: number;
    occhiaie?: number;
    /** una scritta tatuata in faccia: dove sta (mezze larghezze del viso), quanto è alta, quanto pende (radianti) */
    scritta?: { testo: string; x: number; y: number; alta: number; pende: number };
    /** un cerotto sulla guancia, e un occhio nero: da che parte (1 la sua sinistra, −1 la destra) */
    cerotto?: 1 | -1;
    livido?: 1 | -1;
    /** l'anellino al naso */
    anello?: string;
    /** gli occhiali rotti, tenuti insieme col nastro adesivo */
    nastro?: string;
  };
  busto: readonly Sezione[];
  /** mezza larghezza di manica (spalla, gomito, polso), di gamba (coscia, ginocchio, orlo), del collo */
  manica: readonly [number, number, number];
  gamba: readonly [number, number, number];
  collo: number;
  veste: { sopra: "felpa" | "cardigan"; camicia?: string; cordini?: string; /** la cucitura chiara che gira storta attorno alla pancia */ filo?: string };
}
