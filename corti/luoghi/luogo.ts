// luoghi/luogo.ts — che cosa dev'essere un luogo perché una scena ci possa stare dentro. Solo il contratto. Puro.
//
// I numeri dei pezzi (fra due numeri diversi passa la riga d'inchiostro): 0 niente riga; 1-139 le persone; 140-149 le cose in mano;
// 150-189 il luogo; 190-209 la bici; 210-229 il gallo; 240-243 i visi. Un luogo usa solo 0 e 150-189, e può ripeterli fra cose lontane.

import type { Maglia } from "../motore/solido/maglia";
import type { Lume, Nebbia, Ora } from "../motore/solido/quadro";
import type { V3 } from "../motore/solido/vet";

export interface Luogo {
  /** le cose ferme. Si disegna due volte sole: con la luce accesa e con la luce spenta */
  disegna: (m: Maglia, acceso: boolean) => void;
  /** la luce: accesa, e quando va via */
  acceso: Ora;
  spento: Ora;
  /** lo stesso posto di giorno, se c'è: le cose ferme ridipinte, e la luce da quando albeggia (0) a giorno fatto (1) */
  giorno?: { disegna: (m: Maglia, acceso: boolean) => void; ora: (k: number) => Ora };
  /** quello che nel luogo si muove (una tenda, un'insegna che sfarfalla): si ridisegna a ogni fotogramma, quindi poca roba */
  vivo?: (m: Maglia, t: number, acceso: boolean) => void;
  /** la luce in un punto, se cambia da un punto all'altro (una strada coi lampioni): vince su `acceso` e `spento` */
  ora?: (qui: V3, acceso: boolean) => Ora;
  /** i lumi vicini (al massimo quattro); `qui` è il centro di quello che si guarda */
  lumi?: (t: number, acceso: boolean, qui: V3) => readonly Lume[];
  nebbia?: Nebbia;
  /** dove cadono le ombre: il centro, e quanti metri attorno. Più è largo, meno sono precise */
  ombre?: Ombre;
  /** quanto è alto il terreno in un punto, se non è tutto piano */
  quota?: (x: number, z: number) => number;
  /** i posti dove uno può stare, con un nome: dove, da che parte guarda, e l'altezza della seduta (niente: in piedi) */
  posti?: Readonly<Record<string, { x: number; z: number; yaw: number; seduta?: number }>>;
}
export interface Ombre { attorno: V3; raggio: number }
