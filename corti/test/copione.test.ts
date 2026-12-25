// Il copione: quello che non c'è si dice dove e perché, quello che c'è si compone sempre uguale. E il server lo racconta senza inventare.
import { inflateSync } from "node:zlib";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { beforeAll, describe, expect, it } from "vitest";
import { CHI, GESTI, LUOGHI } from "../copione/catalogo";
import { componi } from "../copione/componi";
import esempio from "../copione/esempi/il-pullman.json";
import { type Copione, type Momento, type ScenaScritta, controlla } from "../copione/formato";
import { creaServer } from "../mcp/server";
import { CAMPIONI, colpi, suona } from "../officina/suono";
import { Maglia, PASSO } from "../motore/solido/maglia";

const scena = (momenti: unknown[], altro: object = {}): unknown => ({ titolo: "prova", apertura: false, scene: [{ luogo: "tettoia", in_scena: [{ chi: "signore", posto: "sinistra" }, { chi: "gallo", posto: "centro" }], momenti, ...altro }] });
const cammina = (momenti: unknown[], altro: object = {}) => scena(momenti, { luogo: "ciclabile", in_scena: [{ chi: "ragazza", posto: "davanti" }, { chi: "gallo", posto: "in_fondo" }], ...altro });
const errori = (x: unknown) => controlla(x).errori.map((e) => `${e.dove}: ${e.che}`).join("\n");
const buono = (x: unknown): Copione => { const e = controlla(x); expect(e.errori).toEqual([]); return e.copione!; };
const battuta = { chi: "signore", dice: "Ecco." };

describe("il controllo", () => {
  it("l'esempio va bene", () => { expect(controlla(esempio)).toMatchObject({ errori: [] }); });
  it.each([
    ["un nome quasi giusto", scena([{ chi: "signor", dice: "Ecco." }]), /signore/],
    ["un luogo che non c'è", scena([battuta], { luogo: "stazione" }), /stazione/],
    ["un gesto che non c'è", scena([{ ...battuta, gesto: "balla" }]), /balla/],
    ["un gesto di un altro", scena([{ ...battuta, gesto: "tre_dita" }]), /tre_dita/],
    ["chi non è in scena", scena([{ chi: "illpolli", dice: "Ecco." }]), /illpolli/],
    ["una battuta troppo lunga", scena([{ chi: "signore", dice: "a".repeat(200) }]), /110/],
    ["il giorno dove non c'è", scena([battuta], { luogo: "panchina", ora: "giorno" }), /giorno/],
    ["restare indietro da fermi", scena([{ chi: "gallo", dice: "Ecco.", gesto: "resta_indietro" }]), /resta_indietro/],
  ])("%s è un errore, e dice quale", (_, c, che) => { expect(errori(c)).toMatch(che); expect(controlla(c).copione).toBeNull(); });
  it.each([null, 3, [], {}, { scene: 1 }, { titolo: "x", scene: [null] }, scena([null, 4, { chi: {} }])])("roba storta non lo fa cadere: %j", (x) => { expect(controlla(x).errori.length).toBeGreaterThan(0); });
  it("una camminata ha una fine: dieci minuti di fila non ci stanno", () => { expect(errori(cammina([{ pausa: 600 }]))).not.toBe(""); });
});

describe("la composizione", () => {
  it("due gesti di fila con le ali: il secondo le tiene aperte fino in fondo", () => {
    const p = componi(buono(scena([{ chi: "gallo", dice: "Il tempo è un pullman che non passa.", gesto: "ali_aperte" }, { chi: "gallo", dice: "E tu sei la fermata, amico mio, da sempre.", gesto: "ali_aperte" }]))).pezzi[0];
    const G = p.scena!.comparse!.find((c) => c.id === "gallo")!;
    const largo = (t: number) => { const m = new Maglia(); G.disegna(m, t, 0); let [a, b] = [9, -9]; for (let i = 0; i < m.nv; i++) { const x = m.v[i * PASSO]; a = Math.min(a, x); b = Math.max(b, x); } return b - a; };
    const { t, dura } = p.righe[1];
    const aperte = largo(p.righe[0].t + p.righe[0].dura / 2);
    for (const q of [0.35, 0.5, 0.65]) expect(largo(t + dura * q)).toBeGreaterThan(aperte * 0.85);
  });
  it("ogni luogo, ogni posto e ogni inquadratura si compongono", () => {
    for (const [luogo, L] of Object.entries(LUOGHI)) {
      const posto = Object.keys(L.posti).find((p) => !L.posti[p].bici)!;
      const C = componi(buono({ titolo: "x", apertura: false, scene: [{ luogo, in_scena: [{ chi: "signore", posto }], momenti: Object.keys(L.quadri).map((inquadra): Momento => ({ ...battuta, inquadra } as Momento)) }] }));
      expect(C.pezzi[0].righe).toHaveLength(Object.keys(L.quadri).length);
      expect(C.dura).toBeGreaterThan(2);
    }
  });
  it("le battute non si accavallano, e i pezzi sono in fila", () => {
    const C = componi(buono(esempio));
    let da = 0;
    for (const p of C.pezzi) {
      expect(p.da).toBeCloseTo(da, 6);
      da += p.dura;
      p.righe.forEach((r, i) => { if (i) expect(r.t).toBeGreaterThanOrEqual(p.righe[i - 1].t + p.righe[i - 1].dura); expect(r.t + r.dura).toBeLessThanOrEqual(p.dura); });
    }
    expect(C.dura).toBeCloseTo(da, 6);
  });
  it("l'alba comincia nel suo momento", () => {
    const C = componi(buono(scena([battuta, { pausa: 9, luce: "alba" }, battuta])));
    const { alba } = C.pezzi[0].scena!;
    const [a, b] = C.pezzi[0].momenti[1];
    expect(alba!.da).toBeGreaterThanOrEqual(a);
    expect(alba!.da + alba!.dura).toBeLessThanOrEqual(b);
  });
  it("chi cammina fa rumore, chi sta fermo no", () => {
    expect(componi(buono(cammina([{ pausa: 4 }]))).pezzi[0].rumori!.length).toBeGreaterThan(8);
    expect(componi(buono(scena([{ pausa: 4 }]))).pezzi[0].rumori ?? []).toHaveLength(0);
  });
});

describe("il suono", () => {
  const C = componi(buono(cammina([{ chi: "ragazza", dice: "Allora andiamo." }, { pausa: 2 }])));
  it("fatto a pezzi o tutto insieme è lo stesso, e non satura", () => {
    const [tutto] = suona(C, null)(0, 2 * CAMPIONI);
    const f = suona(C, null);
    const [a, b] = [f(0, CAMPIONI)[0], f(CAMPIONI, CAMPIONI)[0]];
    let [scarto, alto, forza] = [0, 0, 0];
    tutto.forEach((x, i) => { scarto = Math.max(scarto, Math.abs(x - (i < CAMPIONI ? a[i] : b[i - CAMPIONI]))); alto = Math.max(alto, Math.abs(x)); forza += x * x; });
    expect(scarto).toBeLessThan(1e-6);
    expect(alto).toBeLessThan(1);
    expect(forza).toBeGreaterThan(0);
  });
  it("la luce che si spegne fa uno scatto, e poi più niente", () => {
    const p = componi(buono(scena([battuta, { pausa: 3, luce: "spenta" }]))).pezzi[0];
    const K = colpi(p);
    expect(K.filter((c) => c.t === p.scena!.buio)).toHaveLength(1);
    expect(K.every((c) => c.t <= p.scena!.buio!)).toBe(true);
  });
});

describe("il server", () => {
  const amico = new Client({ name: "amico", version: "1" });
  const chiedi = async (name: string, a: Record<string, unknown> = {}) => ((await amico.callTool({ name, arguments: a })).content as { text: string }[])[0].text;
  beforeAll(async () => { const [x, y] = InMemoryTransport.createLinkedPair(); await creaServer("https://esempio.test").connect(x); await amico.connect(y); });
  it("il catalogo nomina tutto quello che c'è", async () => {
    const t = await chiedi("catalogo");
    for (const k of [...Object.keys(CHI), ...Object.keys(LUOGHI), ...Object.keys(GESTI).filter((g) => g !== "niente")]) expect(t).toContain(`- ${k}: `);
    for (const [k, L] of Object.entries(LUOGHI)) { const u = await chiedi("catalogo", { cosa: k }); for (const n of [...Object.keys(L.posti), ...Object.keys(L.quadri)]) expect(u).toContain(`- ${n}: `); }
  });
  it("con gli errori non dà i comandi, senza dà il collegamento che contiene il copione", async () => {
    expect(await chiedi("gira", { copione: scena([{ chi: "zio", dice: "Ciao." }]) as object })).not.toContain("#c=");
    expect(await chiedi("controlla", { copione: "{ rotto" })).toMatch(/JSON/);
    const c = /#c=([\w-]+)/.exec(await chiedi("gira", { copione: JSON.stringify(esempio) }))![1];
    const dentro = JSON.parse(inflateSync(Buffer.from(c, "base64url")).toString()) as { scene: ScenaScritta[] };
    expect(controlla(dentro).copione).toEqual(controlla(esempio).copione);
  });
});
