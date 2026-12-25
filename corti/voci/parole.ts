// voci/parole.ts — una battuta scritta diventa i numeri che il motore legge. Puro.

/** I segni che il motore conosce, in fila: il primo vale 2. Gli accenti stanno a parte, staccati dalla lettera. */
const SEGNI = " !\"$%&'()*+,-./0123456789:;<=>?ABCDEFGHIJKLMNOPQRSTUVWXYZ^abcdefghijklmnopqrstuvwxyz{}~";
const ACCENTI: Readonly<Record<string, number>> = { "\u0300": 145, "\u0301": 146, "\u0302": 147, "\u0303": 148, "\u0308": 152, "\u0327": 162, "€": 642, "°": 106 };

/** Il testo come va detto: via quello che non si pronuncia, e un punto in fondo se manca. */
export function daDire(t: string): string {
  const x = t.replace(/[–—‑]/g, "-").replace(/[“”«»]/g, '"').replace(/[‘’´`]/g, "'").replace(/…/g, "...").normalize("NFKD").replace(/[_[\]|/#<>\\]/g, " ").replace(/@/g, " chiocciola ");
  const y = [...x].filter((c) => SEGNI.includes(c) || c in ACCENTI || /\s/.test(c)).join("").replace(/\s+/g, " ").replace(/ ([,.!?;:'])/g, "$1").trim();
  return /[.!?;:,'")}]$/.test(y) ? y : `${y}.`;
}
/** Se dentro c'è almeno una lettera o una cifra: «...» non si dice. */
export const siDice = (t: string): boolean => /[a-z0-9]/i.test(daDire(t));
export const numeri = (t: string): number[] => [...`<it>${daDire(t)}</it>`].map((c) => ACCENTI[c] ?? SEGNI.indexOf(c) + 2);
