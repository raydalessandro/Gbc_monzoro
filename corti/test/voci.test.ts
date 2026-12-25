// Le voci: ognuno ha la sua, il copione prende i loro tempi, e il suono esce dove deve. Il motore vero si prova nel browser (voci/README.md).
import { describe, expect, it } from "vitest";
import { CATALOGO } from "../copione/catalogo";
import { componi } from "../copione/componi";
import pullman from "../copione/esempi/il-pullman.json";
import esempi from "../copione/esempi/nuovi.json";
import { controlla } from "../copione/formato";
import { catalogo } from "../mcp/testi";
import { conNuovi } from "../nuovi/insieme";
import { CAMPIONI, suona } from "../officina/suono";
import { bocca, pareggia, ricampiona, rifila } from "../voci/ascolta";
import { battute, chiave, conVoci } from "../voci/copione";
import { type Conti, type Modelli, di } from "../voci/motore";
import { daDire, numeri, siDice } from "../voci/parole";
import { NOMI_VOCI, PARTENZE, type Partenza, VOCI } from "../voci/voci";

const nota = (hz: number, secondi: number, campioni: number, forza = 0.5) => Float32Array.from({ length: Math.round(secondi * campioni) }, (_, i) => forza * Math.sin((2 * Math.PI * hz * i) / campioni));
const giri = (a: Float32Array) => a.reduce((s, x, i) => s + (i && a[i - 1] < 0 && x >= 0 ? 1 : 0), 0);
const silenzio = (s: number, c: number) => new Float32Array(Math.round(s * c));
const insieme = (...P: Float32Array[]) => { const y = new Float32Array(P.reduce((s, p) => s + p.length, 0)); let n = 0; for (const p of P) { y.set(p, n); n += p.length; } return y; };

describe("l'elenco delle voci", () => {
  it("ogni voce è una miscela intera", () => { for (const v of NOMI_VOCI) expect(Object.values(VOCI[v].fatta).reduce((s, x) => s + x, 0)).toBeCloseTo(1, 2); });
  it("chi parla ha la sua, e i soliti quattro non se la dividono", () => {
    const loro = Object.values(CATALOGO.chi).filter((c) => c.parla).map((c) => c.parla_con);
    expect(loro).not.toContain(undefined);
    expect(new Set(loro).size).toBe(loro.length);
  });
  it("il server le racconta tutte", () => { for (const v of NOMI_VOCI) expect(catalogo("voci")).toContain(`- ${v}: `); });
  it("un personaggio nuovo sceglie la sua; una che non c'è si dice", () => {
    const con = (parla_con: unknown) => conNuovi({ personaggi: { tizia: { ...esempi.personaggi.zia_pina, parla_con } } });
    for (const v of NOMI_VOCI) expect(con(v).K.chi.tizia.parla_con).toBe(v);
    expect(con("profondissima").problemi.map((p) => p.dove).join()).toContain("parla_con");
  });
});

describe("le parole", () => {
  it("gli accenti si staccano, le virgolette e i trattini si raddrizzano, il punto si mette", () => {
    expect(daDire("«È girato»  — disse")).toBe("\"E\u0300 girato\" - disse.");
    expect(numeri("è.").slice(4, -5)).toEqual([64, 145, 15]);
  });
  it("tutto quello che si può scrivere ha un numero", () => { expect(numeri("Perché? L'ha “rotto” … già! 100% €5 🙂 [x]_/\\").every((n) => n >= 2)).toBe(true); });
  it("quello che non si dice non si dice", () => { expect(siDice("...")).toBe(false); expect(siDice("Boh.")).toBe(true); });
});

describe("il suono di una battuta", () => {
  it("il silenzio attorno se ne va, quello in mezzo resta", () => {
    const a = rifila(insieme(silenzio(0.5, 48000), nota(200, 0.4, 48000), silenzio(0.3, 48000), nota(200, 0.4, 48000), silenzio(0.7, 48000)), 48000);
    expect(a.length / 48000).toBeCloseTo(1.16, 1);
  });
  it("il volume va dove si chiede e non sfonda mai", () => {
    expect(Math.max(...pareggia(nota(200, 0.5, 48000, 0.01), 48000, 0.2))).toBeCloseTo(0.2 * Math.SQRT2, 1);
    expect(Math.max(...pareggia(nota(200, 0.5, 48000), 48000, 5))).toBeLessThanOrEqual(0.9);
  });
  it("la bocca si apre dove si parla: una cifra ogni 40 millesimi", () => { expect(bocca(insieme(silenzio(0.2, 48000), nota(200, 0.2, 48000)), 48000)).toMatch(/^0{5}[89]{5}$/); });
  it("il tono sale e la battuta si accorcia", () => {
    const a = ricampiona(nota(200, 1, 44100), 44100, 48000, 1.5);
    expect(a.length).toBeCloseTo(32000, -1);
    expect(giri(a) / (a.length / 48000)).toBeCloseTo(300, -1);
  });
  it("esce lunga quanto chiesto, a volume pari, e sempre uguale", async () => {
    class Tensor { constructor(_: string, readonly data: unknown, readonly dims: readonly number[]) {} }
    let rumore: number[] = [];
    const M: Modelli = {
      duration_predictor: { run: async () => ({ duration: { data: Float32Array.of(2.1), dims: [1] } }) },
      text_encoder: { run: async () => ({ text_emb: { data: new Float32Array(1), dims: [1] } }) },
      vector_estimator: { run: async (x) => { if ((x.current_step.data as Float32Array)[0] === 0) rumore = [...(x.noisy_latent.data as Float32Array).slice(0, 5)]; return { denoised_latent: x.noisy_latent }; } },
      vocoder: { run: async (x) => ({ wav_tts: { data: nota(150, (x.latent.dims[2] * 3072) / 44100, 44100, 0.05), dims: [1] } }) },
    };
    const S = Object.fromEntries(PARTENZE.map((p) => [p, new Float32Array(12928)])) as Record<Partenza, Float32Array>;
    const fatta = { M1: 1 };
    const d = (tono: number, entro?: number) => di({ Tensor } as unknown as Conti, M, S, "Boh.", { che: "", fatta, tono, passo: 1 }, "normale", entro);
    const [a, prima, su] = [await d(0), rumore, await d(5)];
    expect(a.dura).toBeCloseTo(2, 1);
    expect(rumore).toEqual(prima);
    expect(su.dura).toBeCloseTo(2, 1);
    expect(giri(su.suono) / giri(a.suono)).toBeCloseTo(2 ** (5 / 12), 1);
    expect((await d(0, 2.5)).dura).toBeCloseTo(2.5, 1);
    expect(a.bocca.length).toBe(Math.ceil(a.suono.length / 1920));
  });
});

describe("il copione che parla", () => {
  const { copione: C, K } = controlla(pullman);
  const B = battute(C!, K);
  const dette = new Map(B.map((b, i) => [b.chiave, { dura: 1 + i / 10, bocca: "5".repeat(25 + Math.ceil(i * 2.5)) }]));
  it("ogni battuta si dice una volta, con la voce di chi la dice", () => {
    expect(B.length).toBeGreaterThan(5);
    for (const b of B) expect(b.voce).toBe(K.chi[b.chi].parla_con);
  });
  it("coi tempi delle voci resta un copione buono, e i tempi sono i loro", () => {
    const e = controlla(JSON.parse(JSON.stringify(conVoci(C!, dette))));
    expect(e.errori).toEqual([]);
    for (const p of componi(e.copione!).pezzi) for (const r of p.righe) expect(r.dura).toBeCloseTo(dette.get(chiave(r.chi, r.testo, r.voce))!.dura, 5);
  });
  it("una battuta già registrata non si tocca", () => {
    const D = { ...C!, scene: C!.scene.map((s) => ({ ...s, momenti: s.momenti.map((m) => (m.dice ? { ...m, dura: 3, bocca: "123" } : m)) })) };
    expect(battute(D, K)).toEqual([]);
    expect(conVoci(D, dette)).toEqual(D);
  });
  it("il suono cade sulla sua battuta, uguale anche chiesto a pezzi", () => {
    const corto = componi(conVoci(C!, dette));
    const p = corto.pezzi.find((x) => x.righe.length)!;
    const r = p.righe[0];
    const V = new Map([[chiave(r.chi, r.testo, r.voce), nota(300, r.dura, CAMPIONI, 0.4)]]);
    const da = Math.round((p.da + r.t) * CAMPIONI) - 4800;
    const [con, senza] = [suona(corto, null, V), suona(corto, null)];
    const diverso = (x: number, n: number) => Math.max(...con(x, n)[0].map((v, i) => Math.abs(v - senza(x, n)[0][i])));
    expect(diverso(da, 4700)).toBe(0);
    expect(diverso(da + 9600, 2000)).toBeGreaterThan(0.3);
    const tutto = con(da, 9600)[0];
    expect([...con(da, 5000)[0], ...con(da + 5000, 4600)[0]]).toEqual([...tutto]);
  }, 30000);
});
