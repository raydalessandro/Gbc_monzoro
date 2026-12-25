// Le cose nuove degli amici: gli esempi della guida funzionano, gli errori dicono dove e perché, e la roba storta non fa cadere niente.
import { inflateSync } from "node:zlib";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { beforeAll, describe, expect, it } from "vitest";
import { CATALOGO } from "../copione/catalogo";
import { componi, provini } from "../copione/componi";
import esempi from "../copione/esempi/nuovi.json";
import { controlla } from "../copione/formato";
import { creaServer } from "../mcp/server";
import { Maglia } from "../motore/solido/maglia";
import { anteprima } from "../nuovi/anteprima";
import { type Specie, conNuovi } from "../nuovi/insieme";
import { MANI } from "../nuovi/movimenti";
import { PEZZI, SFONDI, TERRE, type Tipo } from "../nuovi/pezzi";

const guai = (nuovi: unknown) => conNuovi(nuovi).problemi.map((e) => `${e.dove}: ${e.che}`).join("\n");
const { zia_pina } = esempi.personaggi;
const { retro_capannone } = esempi.luoghi;
const tizia = (altro: object) => ({ personaggi: { tizia: { ...zia_pina, ...altro } } });
const mossa = (...pose: unknown[]) => ({ movimenti: { mossa: { che: "si muove un po'", pose } } });
const posto = (altro: object) => ({ luoghi: { posto: { ...retro_capannone, ...altro } } });
const NOMI = { personaggi: "zia_pina", movimenti: "ci_pensa", luoghi: "retro_capannone" } as const;

describe("gli esempi della guida", () => {
  it("vanno bene", () => { expect(guai(esempi)).toBe(""); });
  it.each(Object.entries(NOMI))("l'anteprima di %s si compone, e fa vedere più di un fotogramma", (_, nome) => {
    const { K } = conNuovi(esempi);
    const e = controlla(JSON.parse(JSON.stringify(anteprima(esempi, nome, K))));
    expect(e.errori).toEqual([]);
    expect(provini(componi(e.copione!)).length).toBeGreaterThan(3);
  });
  it("insieme fanno un corto: lei, il suo gesto, quel posto, coi personaggi di sempre", () => {
    const e = controlla({ titolo: "prova", apertura: false, nuovi: esempi, scene: [{ luogo: "retro_capannone", in_scena: [{ chi: "zia_pina", posto: "al_fuoco" }, { chi: "gallo", posto: "muretto_sinistra" }], momenti: [{ chi: "zia_pina", dice: "Ho perso il conto.", gesto: "ci_pensa" }, { chi: "gallo", dice: "Di che cosa?", guarda: "zia_pina" }] }] });
    expect(e.errori).toEqual([]);
    expect(componi(e.copione!).pezzi[0].righe.map((r) => r.chi)).toEqual(["zia_pina", "gallo"]);
  });
  it("restano nel loro copione: il catalogo di tutti non cambia", () => {
    conNuovi(esempi);
    expect(Object.keys(CATALOGO.chi)).not.toContain("zia_pina");
    expect(controlla({ titolo: "x", apertura: false, scene: [{ luogo: "retro_capannone", in_scena: [{ chi: "zia_pina", posto: "al_fuoco" }], momenti: [{ pausa: 1 }] }] }).errori).not.toEqual([]);
  });
});

describe("quello che non va si dice, e dice dove", () => {
  it.each([
    ["nessun segno strano", tizia({ segni: {} }), /segni: serve almeno un segno strano/],
    ["un minorenne", tizia({ eta: 15 }), /eta: .*18.*adulti/],
    ["un taglio quasi giusto", tizia({ capelli: { taglio: "rasato" } }), /«rasati»/],
    ["un colore da discoteca", tizia({ vestiti: { sopra: "felpa", colore: "#ff00ff" } }), /troppo acceso/],
    ["la tasca sul cardigan", tizia({ sta: "mani_in_tasca" }), /felpa/],
    ["un campo inventato", tizia({ poteri: "vola" }), /«poteri» non esiste/],
    ["la mano che non arriva", mossa({ destra: { dove: "avanti", sposta: [0, 0, 25] } }), /posa 1: la mano destra non ci arriva: mancano \d+ centimetri/],
    ["la mano nella testa", mossa({ destra: { dove: "orecchio", sposta: [-16, 8, -3] } }), /posa 1: la mano destra entra nella testa/],
    ["la mano che corre", mossa({ in: 0.6, destra: { dove: "ginocchio" } }, { in: 0.2, destra: { dove: "in_alto" } }), /posa 2: la mano destra corre troppo .*"in": /],
    ["tutti e due i piedi per aria", mossa({ piede_destro: [0, 10, 0], piede_sinistro: [0, 10, 0] }), /almeno uno resta a terra/],
    ["un movimento infinito", mossa({ in: 3, tiene: 8, destra: { dove: "petto" } }, { in: 3, tiene: 8 }), /al massimo 12/],
    ["il buio", posto({ pezzi: [{ cosa: "panca", x: 0, z: 0 }], posti: {}, inquadrature: undefined }), /serve almeno una luce/],
    ["un pezzo dentro il muro", posto({ pezzi: [...retro_capannone.pezzi, { cosa: "berlina", x: 0, z: -4 }] }), /dentro il muro/],
    ["qualcuno dentro il distributore", posto({ posti: { li: { x: -2.6, z: -1.6 } } }), /posti, li: sta dentro «distributore»/],
    ["scrivere sui campi", posto({ sfondo: "campi" }), /si scrive solo su un muro/],
    ["un segno che non si disegna", posto({ scritte: [{ testo: "CIAO @" }] }), /«@»/],
    ["un nome già preso", { personaggi: { gallo: zia_pina } }, /«gallo» c'è già/],
    ["un nome con lo spazio", { personaggi: { "zia pina": zia_pina } }, /minuscolo/],
  ])("%s", (_, x, che) => { expect(guai(x)).toMatch(che); });
  it("un gesto fatto con le gambe non si fa da seduti", () => {
    const e = controlla({ titolo: "x", apertura: false, nuovi: mossa({ ginocchia: 10, tiene: 1 }), scene: [{ luogo: "tettoia", in_scena: [{ chi: "signore", posto: "sinistra" }], momenti: [{ chi: "signore", gesto: "mossa" }] }] });
    expect(e.errori.map((x) => x.che).join()).toMatch(/in piedi/);
  });
});

describe("la roba storta", () => {
  const brutti: unknown[] = [null, 3, "ciao", [], { personaggi: 3 }, { boh: {} }, { personaggi: { a1: null } }, { movimenti: { a1: { che: "qualcosa", pose: [null, 3, { destra: 4, busto: [], testa: { su: "x" } }] } } }, { movimenti: { a1: { pose: "x" } } }, { luoghi: { a1: { pezzi: [null, { cosa: "constructor" }, { cosa: "__proto__" }], posti: 3, inquadrature: { a: { guarda: [null, "x"] } }, scritte: {} } } }, { personaggi: { constructor: zia_pina, toString: 1 } }, JSON.parse('{ "personaggi": { "__proto__": { "che": "x" } }, "__proto__": { "luoghi": 1 } }'), { personaggi: Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`tizio${i}`, zia_pina])) }, { luoghi: { a1: { che: "un posto lungo", pezzi: Array.from({ length: 9999 }, () => ({ cosa: "albero", x: 0, z: 0 })) } } }, tizia({ eta: Number.NaN, alto: Number.POSITIVE_INFINITY, pelle: { x: 1 }, segni: { tatuaggio: ["MAI"] } })];
  it.each(brutti.map((x, i) => [i, x] as const))("numero %i: un errore, non una caduta", (_, x) => { expect(guai(x)).not.toBe(""); });
  it("non sporca gli oggetti di tutti", () => { for (const x of brutti) conNuovi(x); expect(({} as Record<string, unknown>).che).toBeUndefined(); expect(({} as Record<string, unknown>).luoghi).toBeUndefined(); });
});

describe("ogni voce degli elenchi si disegna davvero", () => {
  it.each(Object.entries(PEZZI as Readonly<Record<string, Tipo>>))("pezzo %s", (cosa, p) => {
    const { K, problemi } = conNuovi({ luoghi: { prova: { che: "un posto di prova", pezzi: [{ cosa, x: 0, z: -1, ...(p.testo ? { testo: "BOH" } : {}) }, { cosa: "lampione", x: 4, z: -2 }], posti: { qui: { x: 0, z: 2.6 } } } } });
    expect(problemi).toEqual([]);
    const m = new Maglia();
    K.luoghi.prova.luogo.disegna(m, true);
    expect(m.nv).toBeGreaterThan(0);
    expect(m.v.subarray(0, m.nv).every(Number.isFinite)).toBe(true);
  });
  it.each([...Object.keys(SFONDI).map((sfondo) => ({ sfondo })), ...Object.keys(TERRE).map((terra) => ({ terra })), { ora: "tramonto" }])("%j", (x) => { expect(guai({ luoghi: { prova: { che: "un posto di prova", pezzi: [{ cosa: "panca", x: 0, z: 0 }, { cosa: "globo", x: 1.6, z: -0.6 }], ...x } } })).toBe(""); });
  it.each(Object.keys(MANI))("la mano %s ci arriva, su tutti e tre i corpi", (dove) => { expect(guai(mossa({ in: 1, tiene: 1, destra: { dove }, sinistra: { dove } }))).toBe(""); });
});

describe("il server", () => {
  const c = new Client({ name: "prova", version: "0" });
  const chiedi = async (name: string, args: object) => ((await c.callTool({ name, arguments: args as Record<string, unknown> })).content as { text: string }[])[0].text;
  const dentro = (t: string) => [...t.matchAll(/#c=([\w-]+)/g)].map((m) => JSON.parse(inflateSync(Buffer.from(m[1], "base64url")).toString()));
  beforeAll(async () => { const [a, b] = InMemoryTransport.createLinkedPair(); await creaServer("https://esempio.test").connect(a); await c.connect(b); });
  it.each(Object.entries(NOMI))("la guida per i %s ha dentro il suo esempio", async (s, nome) => { expect(await chiedi("come_si_crea", { cosa: s as Specie })).toContain(nome); });
  it("prova_un_pezzo dà un collegamento per ogni cosa nuova, e ognuno ha dentro un copione buono", async () => {
    const L = dentro(await chiedi("prova_un_pezzo", { nuovi: esempi }));
    expect(L).toHaveLength(3);
    for (const x of L) expect(controlla(x).errori).toEqual([]);
  });
  it("prova_un_pezzo capisce anche il testo, il copione intero, e gli errori li dice", async () => {
    expect(dentro(await chiedi("prova_un_pezzo", { nuovi: JSON.stringify({ titolo: "x", nuovi: esempi }) }))).toHaveLength(3);
    expect(await chiedi("prova_un_pezzo", { nuovi: "{ rotto" })).toMatch(/JSON/);
    expect(await chiedi("prova_un_pezzo", { nuovi: {} })).toMatch(/niente dentro/);
    expect(await chiedi("prova_un_pezzo", { nuovi: tizia({ segni: {} }) })).toMatch(/segno strano/);
  });
  it("proponi prepara il messaggio con dentro solo quella cosa", async () => {
    const t = await chiedi("proponi", { nuovi: esempi, nome: "ci_pensa", perche: "Serve a tutti." });
    expect(Object.keys(dentro(t)[0].nuovi)).toEqual(["movimenti"]);
    expect(await chiedi("proponi", { nuovi: esempi, nome: "constructor", perche: "Serve a tutti." })).toMatch(/non c'è/);
  });
});
