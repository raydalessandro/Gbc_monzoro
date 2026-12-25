// voci/lavoratore.ts — chi dice le battute, fuori dalla pagina (un Worker): scarica il motore una volta, poi parla.
//
// I file stanno accanto alla pagina, in voci/, e il browser se li tiene: la seconda volta non si scarica niente. Le parole non escono dal computer.

import * as ort from "onnxruntime-web/wasm";
import { type Conti, MODELLI, type Modelli, di, stili } from "./motore";
import type { Modo, Partenza, Timbro } from "./voci";

/** voci/elenco.json: i file, quanto pesano, e la versione. Se cambia si scarica di nuovo. */
export interface Elenco { versione: string; file: Record<string, number> }
export type Domanda = { base: string; elenco: Elenco } | { i: number; testo: string; timbro: Timbro; modo: Modo; entro?: number };
export type Risposta = { arrivati: number } | { pronto: true } | { guaio: string; i?: number } | { i: number; suono: Float32Array; dura: number; bocca: string };
export const SCAFFALE = (versione: string): string => `voci-monzoro-${versione}`;

const qui = globalThis as unknown as { onmessage: (e: { data: Domanda }) => void; postMessage: (r: Risposta, t?: Transferable[]) => void };
let M: Modelli;
let S: Record<Partenza, Float32Array>;

async function accendi(base: string, { versione, file }: Elenco): Promise<void> {
  // dove il browser non dà uno scaffale (pagina aperta senza https) si scarica ogni volta
  const scaffale = typeof caches === "undefined" ? null : await caches.open(SCAFFALE(versione)).catch(() => null);
  let arrivati = 0;
  const prendi = async (nome: string): Promise<ArrayBuffer> => {
    const url = `${base}${nome}?v=${versione}`;
    const c = await scaffale?.match(url);
    if (c) { const b = await c.arrayBuffer(); if (b.byteLength === file[nome]) { qui.postMessage({ arrivati: arrivati += b.byteLength }); return b; } }
    const r = await fetch(url);
    if (!r.ok || !r.body) throw new Error(`${nome} non si scarica (${r.status})`);
    const tutto = new Uint8Array(file[nome]);
    let n = 0;
    for (const L = r.body.getReader(); ;) {
      const { done, value } = await L.read();
      if (done) break;
      if (n + value.length > tutto.length) throw new Error(`${nome} non è quello giusto`);
      tutto.set(value, n);
      n += value.length;
      qui.postMessage({ arrivati: arrivati += value.length });
    }
    if (n !== tutto.length) throw new Error(`${nome} è arrivato a metà`);
    await scaffale?.put(url, new Response(tutto)).catch(() => {});
    return tutto.buffer;
  };
  ort.env.wasm.wasmBinary = await prendi("conti.wasm");
  // più conti insieme solo dove la pagina è isolata: altrove il browser non lo permette
  ort.env.wasm.numThreads = (globalThis as { crossOriginIsolated?: boolean }).crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  S = stili(await prendi("stili.bin"));
  const m: Partial<Modelli> = {};
  for (const n of MODELLI) m[n] = (await ort.InferenceSession.create(await prendi(`${n}.onnx`), { executionProviders: ["wasm"] })) as unknown as Modelli[typeof n];
  M = m as Modelli;
}
/** Una cosa alla volta, nell'ordine in cui arriva. */
let fila: Promise<void> = Promise.resolve();
qui.onmessage = ({ data }) => {
  fila = fila.then(async () => {
    try {
      if ("base" in data) { await accendi(data.base, data.elenco); return qui.postMessage({ pronto: true }); }
      const { i, testo, timbro, modo, entro } = data;
      const d = await di(ort as unknown as Conti, M, S, testo, timbro, modo, entro);
      qui.postMessage({ i, ...d }, [d.suono.buffer]);
    } catch (e) { qui.postMessage({ guaio: (e as Error).message, ...("i" in data ? { i: data.i } : {}) }); }
  });
};
