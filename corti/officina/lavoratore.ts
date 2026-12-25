// officina/lavoratore.ts — uno dei pittori della pagina: riceve il copione, poi un secondo alla volta, e rimanda il disegno.
//
// Gira fuori dalla pagina (un Worker), così la pagina resta viva e i disegni si fanno in più di uno alla volta.

import { componi } from "../copione/componi";
import type { Copione } from "../copione/formato";
import { regista } from "../copione/regista";
import type { Montata } from "../scene/palco";
import { inPellicola } from "./tinte";

export type Ordine = { copione: Copione } | { i: number; t: number; larga: number; alta: number; misura: number; /** per il video: i colori come li vuole la pellicola, non un'immagine */ film?: boolean };
export type Risposta = { i: number; disegno: ImageBitmap } | { i: number; punti: ArrayBuffer } | { i: number; guaio: string };

// il motore chiede le tele alla pagina; qui la pagina non c'è, e le tele sono quelle fuori schermo
const qui = globalThis as unknown as { document?: unknown; onmessage: (e: { data: Ordine }) => void; postMessage: (r: Risposta, t?: Transferable[]) => void };
qui.document ??= { createElement: () => new OffscreenCanvas(1, 1) };

let corto: Montata | null = null;
qui.onmessage = ({ data }) => {
  if ("copione" in data) return void (corto = regista(componi(data.copione)));
  const { i, t, larga, alta, misura, film } = data;
  try {
    const tela = corto!.dipinge(t, larga, alta, misura) as unknown as OffscreenCanvas;
    if (film) { const punti = inPellicola(tela.getContext("2d")!.getImageData(0, 0, larga, alta)); return qui.postMessage({ i, punti }, [punti]); }
    const disegno = tela.transferToImageBitmap();
    qui.postMessage({ i, disegno }, [disegno]);
  } catch (e) {
    qui.postMessage({ i, guaio: (e as Error).message });
  }
};
