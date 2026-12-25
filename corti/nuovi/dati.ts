// nuovi/dati.ts — leggere dati scritti da altri e dire in italiano che cosa non va. Puro.
//
// Qui dentro non si esegue mai niente di quello che arriva: ogni campo è un nome di un elenco, un numero fra due limiti, o un testo corto.

import { somiglia } from "./somiglia";

export interface Problema { dove: string; che: string }
export type Cosa = Record<string, unknown>;
export const cosa = (x: unknown): x is Cosa => typeof x === "object" && x !== null && !Array.isArray(x);
const mostra = (x: unknown) => { const s = typeof x === "string" ? `«${x}»` : JSON.stringify(x) ?? "niente"; return s.length > 60 ? `${s.slice(0, 57)}…` : s; };

/** Un lettore che raccoglie i problemi: ogni domanda torna il valore buono, o quello di riserva se quello scritto non va. */
export class Lettore {
  readonly problemi: Problema[] = [];
  no(dove: string, che: string): void { this.problemi.push({ dove, che }); }
  campi(x: Cosa, quali: readonly string[], dove: string): void {
    for (const k of Object.keys(x)) if (!quali.includes(k)) { const s = somiglia(k, quali); this.no(dove, `il campo «${k}» non esiste${s ? `: forse volevi «${s}»` : ""}. Qui si può scrivere: ${quali.join(", ")}.`); }
  }
  /** Uno dei nomi dell'elenco. Senza riserva è obbligatorio. */
  nome<T extends string>(x: unknown, veri: readonly T[], dove: string, riserva?: T): T {
    if (x === undefined && riserva !== undefined) return riserva;
    if (typeof x === "string" && (veri as readonly string[]).includes(x)) return x as T;
    const s = typeof x === "string" ? somiglia(x, veri) : null;
    this.no(dove, `${x === undefined ? "manca" : `${mostra(x)} non c'è`}. ${s ? `Forse volevi «${s}»? ` : ""}Si sceglie fra: ${veri.join(", ")}.`);
    return riserva ?? veri[0];
  }
  numero(x: unknown, da: number, a: number, dove: string, riserva: number, che = ""): number {
    if (x === undefined) return riserva;
    if (typeof x === "number" && x >= da && x <= a) return x;
    this.no(dove, `dev'essere un numero fra ${da} e ${a}${che && ` (${che})`}, non ${mostra(x)}.`);
    return riserva;
  }
  /** Un testo obbligatorio, fra tante e tante lettere. */
  testo(x: unknown, da: number, a: number, dove: string, che: string): string {
    if (typeof x === "string" && x.trim().length >= da && x.length <= a) return x.trim();
    this.no(dove, typeof x !== "string" ? `manca: ${che}.` : `è di ${x.trim().length} lettere: fra ${da} e ${a}. ${che[0].toUpperCase()}${che.slice(1)}.`);
    return "";
  }
  /** Tre (o due) numeri in fila. */
  terna(x: unknown, limite: number, dove: string, che: string): [number, number, number] {
    if (x === undefined) return [0, 0, 0];
    if (Array.isArray(x) && x.length === 3 && x.every((n) => typeof n === "number" && Math.abs(n) <= limite)) return x as [number, number, number];
    this.no(dove, `sono tre numeri fra -${limite} e ${limite}, ${che}, non ${mostra(x)}.`);
    return [0, 0, 0];
  }
}
/** I nomi che gli amici danno alle cose nuove. */
export const NOME = /^[a-z][a-z0-9_]{1,23}$/;
/** Un numero sempre uguale per lo stesso nome: il seme dei suoi ciuffi, delle sue foglie. */
export const semeDi = (nome: string): number => [...nome].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7);
