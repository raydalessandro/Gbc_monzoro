// L'osteria: i numeri dei pezzi stanno nel loro campo, le scritte sono quelle vere, i posti ci sono.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Maglia, PASSO } from "../motore/solido/maglia";
import { componi } from "../luoghi/insegne";
import { OSTERIA } from "../luoghi/osteria";

describe("l'osteria di Monzoro", () => {
  it.each([true, false])("usa solo i numeri del luogo, senza punti storti (accesa: %s)", (acceso) => {
    const m = new Maglia();
    OSTERIA.disegna(m, acceso);
    OSTERIA.vivo?.(m, 3, acceso);
    const fuori = new Set<number>();
    let storti = 0;
    for (let i = 0; i < m.nv; i++) {
      const id = m.v[i * PASSO + 13];
      if (id !== 0 && (id < 150 || id > 189)) fuori.add(id);
      for (let k = 0; k < PASSO; k++) if (!Number.isFinite(m.v[i * PASSO + k])) storti++;
    }
    expect([...fuori]).toEqual([]);
    expect(storti).toBe(0);
  });
  it("scrive i nomi del locale e nessuna marca", () => {
    const testo = readFileSync(new URL("../luoghi/osteria.ts", import.meta.url), "utf8");
    for (const s of ['"NUOVA"', '"POSTERIA"', '"E"', '"OSTERIA"', '"MONZORO"', '"BAR TABACCHI"']) expect(testo).toContain(s);
    expect(testo).not.toMatch(/algida|lavazza|lotteria/i);
  });
  it("si ferma davanti a una lettera che non sa fare", () => {
    expect(() => componi({ testo: "NUOVX", mano: "fiorita", x: 0, y: 0, alta: 1, larga: 1 })).toThrow(/X/);
  });
  it("ha al massimo quattro lumi, e da spenta nessuno", () => {
    expect(OSTERIA.lumi!(0, true, [0, 1, 0]).length).toBeLessThanOrEqual(4);
    expect(OSTERIA.lumi!(0, false, [0, 1, 0])).toEqual([]);
  });
});
