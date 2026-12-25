// nuovi/insieme.ts — il catalogo di un copione: quello di tutti, più i personaggi, i movimenti e i luoghi che il copione porta con sé. Puro.
//
// Un copione che si è fatto un pezzo nuovo lo tiene scritto dentro, nel campo `nuovi`: così si gira dappertutto senza chiedere niente a nessuno.
// Per entrare nel catalogo di tutti un pezzo passa da Ray, e poi si scrive in persone/, movimenti/ o luoghi/ come gli altri.

import { ARRIVI, CATALOGO, type Catalogo, type Chi, type Dove, type Gesto, SGUARDI } from "../copione/catalogo";
import { type Cosa, Lettore, NOME, type Problema, cosa } from "./dati";
import { luogo } from "./luoghi";
import { movimento } from "./movimenti";
import { persona } from "./persone";

export const SPECIE = ["personaggi", "movimenti", "luoghi"] as const;
export type Specie = (typeof SPECIE)[number];
const QUANTI: Record<Specie, number> = { personaggi: 8, movimenti: 16, luoghi: 6 };
export type Nuovi = Partial<Record<Specie, Readonly<Record<string, unknown>>>>;

const pulito = <T>(...x: Readonly<Record<string, T>>[]): Record<string, T> => Object.assign(Object.create(null) as Record<string, T>, ...x);
export function conNuovi(nuovi: unknown): { K: Catalogo; problemi: Problema[] } {
  const L = new Lettore();
  const [chi, gesti, luoghi] = [pulito<Chi>(CATALOGO.chi), pulito<Gesto>(CATALOGO.gesti), pulito<Dove>(CATALOGO.luoghi)];
  const K: Catalogo = { chi, gesti, luoghi };
  if (nuovi === undefined) return { K, problemi: [] };
  if (!cosa(nuovi)) { L.no("nuovi", `è un oggetto con: ${SPECIE.join(", ")}.`); return { K, problemi: L.problemi }; }
  L.campi(nuovi, SPECIE, "nuovi");
  const usati = new Set([...Object.keys(chi), ...Object.keys(gesti), ...Object.keys(luoghi), ...Object.keys(SGUARDI), ...ARRIVI]);
  for (const s of SPECIE) {
    const x = nuovi[s];
    if (x === undefined) continue;
    if (!cosa(x)) { L.no(`nuovi, ${s}`, "è un oggetto: il nome della cosa nuova, e poi com'è fatta."); continue; }
    if (Object.keys(x).length > QUANTI[s]) { L.no(`nuovi, ${s}`, `sono ${Object.keys(x).length}: al massimo ${QUANTI[s]} in un corto.`); continue; }
    for (const [nome, dati] of Object.entries(x as Cosa)) {
      const dove = `nuovi, ${s}, ${nome.slice(0, 30)}`;
      if (!NOME.test(nome)) { L.no(dove, "il nome si scrive minuscolo, senza accenti né spazi, da 2 a 24 lettere: «zia_pina»."); continue; }
      if (usati.has(nome)) { L.no(dove, `«${nome}» c'è già: scegli un altro nome.`); continue; }
      usati.add(nome);
      if (s === "personaggi") chi[nome] = persona(L, nome, dati, dove);
      else if (s === "movimenti") gesti[nome] = movimento(L, dati, dove);
      else luoghi[nome] = luogo(L, nome, dati, dove);
    }
  }
  return { K, problemi: L.problemi };
}
