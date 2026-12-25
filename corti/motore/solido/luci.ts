// motore/solido/luci.ts — le ore del giorno, pronte da usare. Solo dati.

import type { Ora } from "./quadro";
import { unita } from "./vet";

/** La luce calma dei fogli di riferimento: chiara, dall'alto a sinistra, su carta. */
export const FOGLIO: Ora = {
  sole: unita([-0.45, 0.75, 0.75]),
  luce: [1.05, 1.02, 0.97],
  ombra: [0.86, 0.79, 0.73],
  terra: [0.76, 0.66, 0.57],
  cielo: { alto: [0.95, 0.89, 0.74], basso: [0.96, 0.9, 0.75], nuvole: [1, 1, 1], quante: 0 },
  aria: { colore: [0.96, 0.9, 0.75], metri: 1e7 },
  alone: 0,
};

/** Il primo sole: basso da est, luce d'oro, ombre lunghe e azzurre. */
export const ALBA: Ora = {
  sole: unita([0.93, 0.27, 0.28]),
  luce: [1.24, 1.05, 0.84],
  ombra: [0.58, 0.61, 0.74],
  terra: [0.56, 0.5, 0.5],
  cielo: { alto: [0.45, 0.6, 0.76], basso: [0.98, 0.82, 0.6], nuvole: [1.0, 0.86, 0.74], quante: 0.55 },
  aria: { colore: [0.86, 0.79, 0.72], metri: 2600 },
  alone: 0.6,
};
/** Prima dell'alba: il sole non c'è ancora, il cielo è blu con un filo chiaro a est. */
export const PRIMA_DELL_ALBA: Ora = {
  sole: unita([0.8, 0.5, 0.33]),
  luce: [0.34, 0.42, 0.6],
  ombra: [0.3, 0.36, 0.52],
  terra: [0.24, 0.26, 0.36],
  cielo: { alto: [0.13, 0.2, 0.37], basso: [0.52, 0.52, 0.6], nuvole: [0.36, 0.4, 0.55], quante: 0.5 },
  aria: { colore: [0.34, 0.41, 0.55], metri: 2200 },
  alone: 0.15,
};
/** Il giorno pieno: sole alto da sud, aria calda. */
export const GIORNO: Ora = {
  sole: unita([0.42, 0.8, 0.62]),
  luce: [1.16, 1.11, 1.0],
  ombra: [0.62, 0.66, 0.77],
  terra: [0.6, 0.55, 0.48],
  cielo: { alto: [0.36, 0.58, 0.78], basso: [0.86, 0.86, 0.78], nuvole: [1, 0.98, 0.93], quante: 0.6 },
  aria: { colore: [0.78, 0.82, 0.82], metri: 3600 },
  alone: 0.25,
};
/** La sera: il sole scende a ovest, le ombre sono viola. */
export const SERA: Ora = {
  sole: unita([-0.94, 0.2, 0.28]),
  luce: [1.27, 0.93, 0.72],
  ombra: [0.54, 0.52, 0.68],
  terra: [0.46, 0.35, 0.36],
  cielo: { alto: [0.42, 0.44, 0.62], basso: [0.98, 0.68, 0.48], nuvole: [0.95, 0.66, 0.6], quante: 0.62 },
  aria: { colore: [0.84, 0.66, 0.6], metri: 2600 },
  alone: 0.7,
};

/** Dentro una stanza col fuoco acceso: fuori è l'ora che è, e quello che rimbalza fra i muri resta un grigio lavanda, così il caldo lo fa solo il fuoco. `chiara`: quanto (1 di giorno, meno quando fuori è buio). */
export const stanza = (fuori: Ora, chiara = 1): Ora => ({ ...fuori, ombra: [0.47 * chiara, 0.49 * chiara, 0.6 * chiara], terra: [0.4 * chiara, 0.36 * chiara, 0.37 * chiara] });
/** L'alba di una giornata limpida: si vede fino al mare. */
export const limpida = (o: Ora): Ora => ({ ...o, aria: { ...o.aria, metri: o.aria.metri * 3.2 } });
