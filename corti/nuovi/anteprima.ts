// nuovi/anteprima.ts — il copione che fa vedere una cosa nuova prima di usarla: un personaggio da vicino e intero, un movimento posa per posa, un luogo da ogni parte. Puro.

import type { Catalogo } from "../copione/catalogo";
import type { Copione, Momento } from "../copione/formato";
import { type Nuovi, SPECIE, type Specie } from "./insieme";

export const diChe = (nuovi: Nuovi, nome: string): Specie | undefined => SPECIE.find((s) => Object.hasOwn(nuovi[s] ?? {}, nome));
/** `K`: il catalogo di `nuovi`, già senza errori. */
export function anteprima(nuovi: Nuovi, nome: string, K: Catalogo): Copione {
  const specie = diChe(nuovi, nome)!;
  const copione = (scene: Copione["scene"]): Copione => ({ titolo: `Prova di ${nome}`, apertura: false, nuovi, scene });
  const vede = (...Q: string[]): Momento[] => Q.map((inquadra) => ({ inquadra, pausa: 1.6 }));
  if (specie === "personaggi") return copione([
    { luogo: "bar", in_scena: [{ chi: nome, posto: "piazzale_centro" }, { chi: "illpolli", posto: "piazzale_destra" }], momenti: [...vede("piazzale", `mezzo:${nome}`), { chi: nome, guarda: "davanti", inquadra: `primo:${nome}`, pausa: 1.6 }, { chi: nome, guarda: "illpolli", pausa: 1.6 }, { chi: nome, dice: "Io ero qui prima.", gesto: "mano_aperta", guarda: "illpolli", inquadra: `mezzo:${nome}` }] },
    { luogo: "tettoia", in_scena: [{ chi: nome, posto: "centro" }], momenti: vede("largo", `mezzo:${nome}`) },
  ]);
  if (specie === "movimenti") {
    const [a, b, c] = ["signore", "ragazza", "illpolli"] as const;
    const tutti = (chi: string, altri: readonly string[]): Momento => ({ chi, gesto: nome, mentre: altri.map((x) => ({ chi: x, gesto: nome })) });
    return copione([
      { luogo: "bar", in_scena: [{ chi: a, posto: "piazzale_sinistra" }, { chi: b, posto: "piazzale_centro" }, { chi: c, posto: "piazzale_destra" }], momenti: [{ ...tutti(a, [b, c]), inquadra: "piazzale" }, { pausa: 1 }] },
      ...(K.gesti[nome].in_piedi ? [] : [{ luogo: "tettoia", in_scena: [{ chi: a, posto: "sinistra" }, { chi: b, posto: "centro" }, { chi: c, posto: "destra" }], momenti: [{ ...tutti(a, [b, c]), inquadra: `insieme:${a}+${b}+${c}` }, { pausa: 1 }] }]),
    ]);
  }
  const L = K.luoghi[nome];
  const posti = Object.keys(L.posti).filter((p) => !L.posti[p].bici);
  const gente = ["signore", "ragazza", "illpolli", "gallo"].slice(0, posti.length);
  const scena = { luogo: nome, in_scena: gente.map((chi, i) => ({ chi, posto: posti[i] })) };
  return copione([{ ...scena, momenti: [...vede(...Object.keys(L.quadri)), ...vede(...gente.map((g) => `mezzo:${g}`))] }, ...(L.luogo.giorno ? [{ ...scena, ora: "giorno" as const, momenti: vede(Object.keys(L.quadri)[0]) }] : [])]);
}
