// copione/tempi.ts — quanto dura una battuta, stimato dal testo. Puro.
//
// Le lettere al secondo vengono dalle scene già fatte; quando ci saranno le voci comanda `dura`.

import { VOCE } from "./catalogo";

const LETTERE_AL_SECONDO: Record<string, number> = { gallo: 18.5, illpolli: 16, signore: 14.5, ragazza: 15.5 };
export function quantoDura(chi: string, testo: string, voce?: keyof typeof VOCE): number {
  const virgole = (testo.slice(0, -1).match(/[,;:.!?…]/g) ?? []).length;
  return Math.round((0.28 + (testo.length / (LETTERE_AL_SECONDO[chi] ?? 15.5) + virgole * 0.14) * (voce ? VOCE[voce].lenta : 1)) * 100) / 100;
}
/** Il silenzio fra due battute, se non si dice altro: di meno se è lo stesso che continua. All'inizio e in fondo alla scena un respiro. */
export const [CONTINUA, RISPONDE, PRIMA, DOPO] = [0.4, 0.75, 1, 1.4];
