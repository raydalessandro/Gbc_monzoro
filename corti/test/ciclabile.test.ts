// La ciclabile e chi ci va: i piedi piantati, le ruote che girano dei metri che fanno, il posto che si ripete identico.
import { describe, expect, it } from "vitest";
import { Maglia, PASSO } from "../motore/solido/maglia";
import type { PosaPersona } from "../motore/solido/persona/posa";
import { CALMA } from "../motore/solido/aria";
import { scheletro } from "../motore/solido/persona/scheletro";
import { vivi } from "../motore/solido/persona/vivo";
import { type V3, dopo, gira, giroX, giroY, meno, piu } from "../motore/solido/vet";
import { PASSO_BICI, manopole, pedali } from "../cose/bici";
import { CICLABILE, GIRO, RIPRESE } from "../luoghi/ciclabile";
import { cammino, svogliata } from "../movimenti/cammina";
import { gruppo } from "../movimenti/gruppo";
import { inBici, pedala } from "../movimenti/pedala";
import { strada } from "../movimenti/strada";
import { zampetta } from "../movimenti/zampetta";
import { ILLPOLLI } from "../persone/illpolli";
import { RAGAZZA, SIGNORE } from "../persone/prime_due";

const S = strada({ da: [20, 0], a: [0, 0], parte: 0 });
const lontani = (a: V3, b: V3) => Math.hypot(...meno(a, b));

describe("camminare svogliati", () => {
  it.each([RAGAZZA, SIGNORE, ILLPOLLI])("$id: il piede a terra non scivola, le gambe ci arrivano, il corpo sta sulla strada", (P) => {
    const V = vivi({ P, seme: 3, cammino: cammino(P, S, 0, 0.5, 0.3), gesto: svogliata(P) }, CALMA, { quota: () => 0 });
    const H = P.misure.alto;
    // il punto della suola sotto la palla del piede, nel mondo
    const suole = (t: number) => { const q = V(t); return q.posa.piedi!.map((f) => piu(q.a, gira(giroY(q.yaw), piu(f.a, gira(dopo(giroY(f.yaw ?? 0), giroX(f.punta ?? 0)), [0, -0.072 * H, 0.058 * H]))))); };
    let fermi = 0;
    for (let t = 2; t < 20; t += 1 / 24) {
      const [a, b] = [suole(t), suole(t + 1 / 24)];
      const posa = V(t).posa;
      // un piede è a terra se la suola lo è in tutti e due i disegni: allora dev'essere nello stesso punto
      const giu = [0, 1].map((i) => Math.abs(a[i][1]) < 1e-4 && Math.abs(b[i][1]) < 1e-4);
      for (const i of [0, 1]) if (giu[i]) { fermi++; expect(lontani(a[i], b[i])).toBeLessThan(0.002); }
      expect(giu[0] || giu[1] || a.some((p) => p[1] < 0.03)).toBe(true);
      scheletro(P, posa as PosaPersona).gambe.forEach((g, i) => expect(lontani(g.fine, posa.piedi![i].a)).toBeLessThan(0.006));
      expect(Math.abs(V(t).a[0] - S.punto(S.metri(t), 0.5)[0])).toBeLessThan(0.02);
    }
    expect(fermi).toBeGreaterThan(300);
  });
});

describe("la bici a passo d'uomo", () => {
  const va = pedala(S);
  it("le ruote girano dei metri che fanno, e la ruota dietro va dove guarda", () => {
    const dietro = (t: number): V3 => { const d = va(t).dove; return [d.x + Math.sin(d.yaw) * PASSO_BICI.dietro, 0, d.z + Math.cos(d.yaw) * PASSO_BICI.dietro]; };
    let metri = 0;
    for (let t = 1; t < 20; t += 1 / 240) {
      const [a, b] = [dietro(t), dietro(t + 1 / 240)];
      metri += lontani(a, b);
      const y = va(t + 1 / 480).dove.yaw;
      // di traverso non scivola
      expect(Math.abs((b[0] - a[0]) * Math.cos(y) - (b[2] - a[2]) * Math.sin(y))).toBeLessThan(1e-5);
    }
    expect(Math.abs((va(20).bici.ruote! - va(1).bici.ruote!) * PASSO_BICI.raggio - metri) / metri).toBeLessThan(0.01);
  });
  it("i piedi stanno sui pedali e le mani sul manubrio", () => {
    const H = ILLPOLLI.misure.alto;
    for (let t = 2; t < 20; t += 0.1) {
      const q = va(t);
      const posa = inBici(q);
      const s = scheletro(ILLPOLLI, posa);
      posa.piedi!.forEach((f, i) => {
        expect(lontani(s.gambe[i].fine, f.a)).toBeLessThan(0.006);
        const suola = piu(f.a, gira(dopo(giroY(f.yaw!), giroX(f.punta!)), [0, -0.072 * H, 0.03 * H]));
        expect(lontani(suola, pedali(q.pedivelle)[i])).toBeLessThan(0.02);
      });
      s.braccia.forEach((b, i) => expect(lontani(b.fine, manopole(q.bici.sterzo)[i])).toBeLessThan(0.11));
    }
  });
});

describe("il gallo che zampetta", () => {
  it("la zampa a terra non scivola, nemmeno quando si ferma e quando corre", () => {
    const Z = zampetta(S, [{ parte: 0, metri: 6, velocita: 0.87 }, { parte: 10, metri: 8, velocita: 2.1 }], { dura: 20 });
    let fermi = 0;
    for (let t = 0; t < 18; t += 1 / 24) for (const i of [0, 1]) {
      const [a, b] = [t, t + 1 / 24].map((q) => ({ z: Z.posa(q).passi![i], s: Z.metri(q) }));
      if (a.z.alta || b.z.alta) continue;
      const d = Math.abs(a.z.avanti + a.s - b.z.avanti - b.s);
      // fra i due disegni può aver fatto un passo intero solo correndo
      if (d < 0.05) { fermi++; expect(d).toBeLessThan(1e-6); }
      expect(Math.abs(a.z.avanti)).toBeLessThan(0.12);
    }
    expect(fermi).toBeGreaterThan(300);
  });
});

describe("la ciclabile verso Cusago", () => {
  const m = new Maglia();
  CICLABILE.disegna(m, true);
  it("usa solo i numeri del luogo, senza punti storti", () => {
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
  it("si ripete identica, così a uno stacco si può ricominciare", () => {
    // quanti punti e di che colore, metro per metro, su un tratto e sullo stesso tratto un giro prima
    const conta = (da: number) => { const N = new Float64Array(50 * 4); for (let i = 0; i < m.nv; i++) { const k = Math.floor(m.v[i * PASSO] - da + 0.0005); if (k >= 0 && k < 50 && m.v[i * PASSO + 13] !== 160 && Math.abs(m.v[i * PASSO + 2]) < 9) { N[k * 4 + 1] += m.v[i * PASSO + 9]; N[k * 4 + 2] += m.v[i * PASSO + 1]; } } return N; };
    const [a, b] = [conta(-104), conta(-104 + GIRO)];
    const [sa, sb] = [a, b].map((N) => N.reduce((s, x) => s + x, 0));
    expect(sa).toBeGreaterThan(1000);
    expect(Math.abs(sa - sb) / sa).toBeLessThan(0.01);
  });
  it("ha al massimo quattro lumi, che non saltano mentre ci si passa sotto", () => {
    let prima = 0;
    for (let x = -60; x < 60; x += 0.05) {
      const L = CICLABILE.lumi!(0, true, [x, 1, 0]);
      expect(L.length).toBeLessThanOrEqual(4);
      const somma = L.reduce((s, l) => s + l.colore[0], 0);
      if (x > -60) expect(Math.abs(somma - prima)).toBeLessThan(0.02);
      prima = somma;
    }
    expect(CICLABILE.lumi!(0, false, [0, 1, 0])).toEqual([]);
  });
  it("il gruppo si chiede per nome, e chi sbaglia nome lo sa", () => {
    const G = gruppo(CICLABILE, { da: "lampione", a: "slargo", chi: [{ chi: "ragazza_felpa", fa: "cammina" }, { chi: "illpolli", fa: "pedala", lato: -0.8 }, { chi: "gallo", fa: "zampetta", avanti: -1 }], guarda: [[2, "ragazza_felpa", "illpolli"]] });
    expect(G.scena.attori).toHaveLength(2);
    expect(G.scena.comparse).toHaveLength(2);
    expect(G.segue(RIPRESE.fianco)(3).da[0]).toBeLessThan(7.5);
    expect(() => gruppo(CICLABILE, { da: "piazza", a: "slargo", chi: [] })).toThrow(/piazza/);
    expect(() => gruppo(CICLABILE, { da: "lampione", a: "slargo", chi: [{ chi: "signore_barba", fa: "pedala" }] })).toThrow(/illpolli/);
  });
});
