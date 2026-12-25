// nuovi/somiglia.ts — il nome giusto più vicino a uno scritto male. Puro.

/** Quante lettere bisogna cambiare per passare da una parola all'altra. */
function lontane(a: string, b: string): number {
  let riga = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) riga = riga.reduce<number[]>((r, sopra, j) => [...r, j ? Math.min(sopra + 1, r[j - 1] + 1, riga[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : i], []);
  return riga[b.length];
}
const pulito = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[\s-]+/g, "_");
/** Il nome giusto più vicino a quello scritto, se ce n'è uno abbastanza vicino. */
export function somiglia(nome: string, veri: readonly string[]): string | null {
  const n = pulito(nome).slice(0, 60);
  const m = veri.map((v) => ({ v, d: v.startsWith(n) || n.startsWith(v) ? 1 : lontane(n, v) })).sort((a, b) => a.d - b.d)[0];
  return m && m.d <= Math.max(2, n.length * 0.34) ? m.v : null;
}
