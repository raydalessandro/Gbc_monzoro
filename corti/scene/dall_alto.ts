// scene/dall_alto.ts — l'apertura da sola, per guardarla o girarla a parte.
//
//   npx tsx scene/gira.ts dall_alto --dura 15                          sulla panchina
//   npx tsx scene/gira.ts dall_alto --dura 15 --variante campetto      su un altro luogo di pianta.ts
//   … --variante 331,560                                                       su un punto qualsiasi della pianta
//   … --variante "bar|IL PULLMAN"                                              con un altro titolo

import { apertura } from "./apertura";

const [arriva, scritta] = ((window as unknown as { VARIANTE?: string }).VARIANTE ?? "").split("|");
const { dipinge, quale } = apertura(arriva, scritta || undefined);
Object.assign(window, { quale, disegno: (t: number, larga: number, alta: number, misura: number) => dipinge(t, larga, alta, misura).toDataURL("image/jpeg", 0.95) });
