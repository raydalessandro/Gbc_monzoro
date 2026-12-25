import { describe, expect, it } from "vitest";
import { Maglia, PASSO } from "../motore/solido/maglia";
import { type NomePunto, PUNTI, campetto, quota } from "../luoghi/campetto";

const monta = (nome: NomePunto) => { const m = new Maglia(); campetto(nome).disegna(m, true); return m; };

describe("il campetto di Monzoro", () => {
  const m = monta("porta");

  it("usa solo i numeri dei luoghi: 0 e da 150 a 189", () => {
    const id = new Set<number>();
    for (let i = 0; i < m.nv; i++) id.add(m.v[i * PASSO + 13]);
    expect([...id].filter((n) => n !== 0 && (n < 150 || n > 189))).toEqual([]);
  });

  it("è sempre lo stesso: due volte, gli stessi vertici", () => {
    const n = monta("porta");
    expect(n.nv).toBe(m.nv);
    let diversi = 0;
    for (let i = 0; i < m.nv * PASSO; i++) if (m.v[i] !== n.v[i] || Number.isNaN(m.v[i])) diversi++;
    expect(diversi).toBe(0);
  });

  it("dove si sta, i piedi sono a terra e non dentro la montagnola", () => {
    for (const [nome, P] of Object.entries(PUNTI)) for (const [posto, q] of Object.entries(P.posti as Record<string, { x: number; z: number; yaw: number; seduta?: number }>)) {
      const avanti = q.seduta ? 0.45 : 0;
      expect(Math.abs(quota(q.x + Math.sin(q.yaw) * avanti, q.z + Math.cos(q.yaw) * avanti)), `${nome}/${posto}`).toBeLessThan(0.03);
    }
  });
});
