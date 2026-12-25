// voci/copione.ts — le battute di un copione che vanno dette, e il copione coi tempi e le bocche delle voci. Puro: chi parla davvero lo riceve.

import type { Catalogo } from "../copione/catalogo";
import type { Copione } from "../copione/formato";
import type { Detta } from "./motore";
import { siDice } from "./parole";
import { type Modo, type NomeVoce, VOCI } from "./voci";

export interface Battuta { /** il nome con cui il suono si ritrova quando si gira */ chiave: string; chi: string; testo: string; voce: NomeVoce; modo: Modo; entro?: number }
export const chiave = (chi: string, testo: string, modo?: string): string => `${chi}|${modo ?? "normale"}|${testo}`;
/** I suoni delle battute, col loro nome. */
export type Suoni = ReadonlyMap<string, Float32Array>;

/** Con che voce parla uno. Chi non ne ha una sta zitto e resta coi sottotitoli. */
const voceDi = (K: Catalogo, chi: string): NomeVoce | undefined => K.chi[chi]?.parla_con;
/** Le battute da dire, ognuna una volta sola. Una battuta che ha già la sua `bocca` ha una voce registrata: non si tocca. */
export function battute(C: Copione, K: Catalogo): Battuta[] {
  const B = new Map<string, Battuta>();
  for (const s of C.scene) for (const m of s.momenti) {
    const voce = m.dice && m.bocca === undefined && siDice(m.dice) ? voceDi(K, m.chi!) : undefined;
    if (!voce) continue;
    const k = chiave(m.chi!, m.dice!, m.voce);
    if (!B.has(k)) B.set(k, { chiave: k, chi: m.chi!, testo: m.dice!, voce, modo: m.voce ?? "normale", entro: m.dura });
  }
  return [...B.values()];
}
/** Lo stesso copione, con quanto durano e come muovono la bocca le battute dette. Una `dura` scritta resta: comanda chi ha scritto. */
export function conVoci(C: Copione, dette: ReadonlyMap<string, Pick<Detta, "dura" | "bocca">>): Copione {
  return { ...C, scene: C.scene.map((s) => ({ ...s, momenti: s.momenti.map((m) => {
    const d = m.dice && m.bocca === undefined ? dette.get(chiave(m.chi!, m.dice, m.voce)) : undefined;
    return d ? { ...m, dura: Math.max(0.2, m.dura ?? d.dura), bocca: d.bocca } : m;
  }) })) };
}
export const timbro = (v: NomeVoce) => VOCI[v];
