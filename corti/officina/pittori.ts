// officina/pittori.ts — chi dipinge: più lavoratori insieme se il browser li dà, se no la pagina da sola.

import { componi } from "../copione/componi";
import type { Copione } from "../copione/formato";
import { regista } from "../copione/regista";
import type { Ordine, Risposta } from "./lavoratore";
import { inPellicola } from "./tinte";

export interface Pittori { quanti: number; dipinge: (t: number, larga: number, alta: number, misura: number) => Promise<ImageBitmap>; /** lo stesso disegno, già coi colori da video */ scatta: (t: number, larga: number, alta: number, misura: number) => Promise<ArrayBuffer>; basta: () => void }

/** Un telefono ha meno memoria: due pittori bastano, se no il browser chiude la pagina. */
export const TELEFONO = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 2 && /Mac/.test(navigator.userAgent));

/** Se qui un lavoratore riesce a dipingere in volume. */
function siPuo(): boolean {
  try { return typeof Worker !== "undefined" && !!new OffscreenCanvas(1, 1).getContext("webgl2"); } catch { return false; }
}
export function pittori(C: Copione, codice: string): Pittori {
  const daSola = (): Pittori => {
    const corto = regista(componi(C));
    // fra un disegno e l'altro la pagina respira
    const poi = <X>(f: () => X | Promise<X>) => new Promise<X>((ok, no) => setTimeout(() => { try { ok(f()); } catch (e) { no(e as Error); } }));
    return { quanti: 1, basta: () => {}, dipinge: (t, l, a, m) => poi(() => createImageBitmap(corto.dipinge(t, l, a, m))), scatta: (t, l, a, m) => poi(() => inPellicola(corto.dipinge(t, l, a, m).getContext("2d")!.getImageData(0, 0, l, a))) };
  };
  if (!siPuo()) return daSola();
  const quanti = Math.max(1, Math.min(TELEFONO ? 2 : 6, (navigator.hardwareConcurrency || 4) - 1));
  const url = URL.createObjectURL(new Blob([codice], { type: "text/javascript" }));
  const attesa = new Map<number, { ok: (b: never) => void; no: (e: Error) => void }>();
  const fila: Ordine[] = [];
  const liberi: Worker[] = [];
  const tutti: Worker[] = [];
  let n = 0;
  const avanti = () => { while (liberi.length && fila.length) liberi.pop()!.postMessage(fila.shift()); };
  for (let k = 0; k < quanti; k++) {
    const w = new Worker(url);
    w.postMessage({ copione: C } satisfies Ordine);
    w.onmessage = ({ data }: MessageEvent<Risposta>) => {
      const chi = attesa.get(data.i);
      attesa.delete(data.i);
      if ("guaio" in data) chi?.no(new Error(data.guaio)); else chi?.ok(("punti" in data ? data.punti : data.disegno) as never);
      liberi.push(w);
      avanti();
    };
    w.onerror = (e) => { for (const x of attesa.values()) x.no(new Error(e.message || "un pittore si è fermato")); attesa.clear(); };
    liberi.push(w);
    tutti.push(w);
  }
  const chiedi = <X>(o: { t: number; larga: number; alta: number; misura: number; film?: boolean }) => new Promise<X>((ok, no) => { const i = n++; attesa.set(i, { ok, no }); fila.push({ i, ...o }); avanti(); });
  return {
    quanti,
    dipinge: (t, larga, alta, misura) => chiedi({ t, larga, alta, misura }),
    scatta: (t, larga, alta, misura) => chiedi({ t, larga, alta, misura, film: true }),
    basta: () => { for (const w of tutti) w.terminate(); URL.revokeObjectURL(url); for (const x of attesa.values()) x.no(new Error("fermato")); attesa.clear(); },
  };
}
