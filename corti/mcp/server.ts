// mcp/server.ts — il server a cui un amico collega il suo Claude. Non esegue niente: dà catalogo, regole, controllo e comandi esatti.

import { deflateSync } from "node:zlib";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { CATALOGO } from "../copione/catalogo";
import { type Corto, componi, provini } from "../copione/componi";
import { type Copione, type Esito, controlla } from "../copione/formato";
import { cosa } from "../nuovi/dati";
import { anteprima, diChe } from "../nuovi/anteprima";
import { type Nuovi, SPECIE, type Specie, conNuovi } from "../nuovi/insieme";
import { COME_SI_CREA } from "./creare";
import { COME_SI_SCRIVE, COSE, INIZIO, catalogo } from "./testi";

const testo = (t: string) => ({ content: [{ type: "text" as const, text: t }] });
const tempo = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const COPIONE = z.union([z.string(), z.record(z.string(), z.unknown())]).describe("Il copione intero: l'oggetto JSON, o lo stesso JSON come testo.");
const NUOVI = z.union([z.string(), z.record(z.string(), z.unknown())]).describe("Le cose nuove come stanno nel campo «nuovi» del copione: { \"personaggi\": { … }, \"movimenti\": { … }, \"luoghi\": { … } }.");
const leggi = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

function esamina(c: string | Record<string, unknown>): Esito {
  if (typeof c !== "string") return controlla(c);
  try { return controlla(JSON.parse(c)); } catch (e) { return { errori: [{ dove: "copione", che: `non è un JSON completo: ${(e as Error).message}` }], avvisi: [], copione: null, K: CATALOGO }; }
}
const elenco = (P: Esito["errori"]) => P.map(({ dove, che }) => `- ${dove}: ${che}`).join("\n");
/** Le cose nuove, e quello che non va. Chi manda il copione intero invece del solo campo `nuovi` si capisce lo stesso. */
function esaminaNuovi(x: string | Record<string, unknown>): { nuovi: Nuovi; nomi: string[]; K: Esito["K"]; errori: Esito["errori"] } {
  let y: unknown = x;
  try { if (typeof x === "string") y = JSON.parse(x); } catch (e) { return { nuovi: {}, nomi: [], K: CATALOGO, errori: [{ dove: "nuovi", che: `non è un JSON completo: ${(e as Error).message}` }] }; }
  if (cosa(y) && cosa(y.nuovi)) y = y.nuovi;
  const { K, problemi } = conNuovi(y);
  const nomi = cosa(y) ? SPECIE.flatMap((s) => Object.keys(((y as Nuovi)[s] ?? {}) as object)) : [];
  return { nuovi: y as Nuovi, nomi, K, errori: nomi.length || problemi.length ? problemi : [{ dove: "nuovi", che: `non c'è niente dentro. Si scrive { "personaggi": { "nome": { … } } }; le parti sono ${SPECIE.join(", ")}.` }] };
}
const UNO: Record<Specie, string> = { personaggi: "personaggio", movimenti: "movimento", luoghi: "luogo" };
/** I tempi, scena per scena: così si vede il ritmo prima di girare. */
function tempi(C: Corto): string {
  return C.pezzi.map((p) => (p.apertura ? `${tempo(p.da)}  apertura dall'alto, arriva a «${p.apertura.arriva}», titolo «${p.apertura.titolo}»` : [`${tempo(p.da)}  «${p.luogo}», ${Math.round(p.dura)} secondi, ${p.righe.length} battute`, ...p.momenti.map(([a, b], i) => { const r = p.righe.find((x) => x.momento === i); return `    ${tempo(p.da + (r ? r.t : a))}  ${r ? `${r.chi}: ${r.testo}` : `(silenzio, ${(b - a).toFixed(1)} secondi)`}`; })].join("\n"))).join("\n");
}
/** Il copione dentro l'indirizzo della pagina, dopo il cancelletto: non passa da nessun server. */
export const indirizzo = (base: string, C: Copione): string => `${base}/#c=${deflateSync(JSON.stringify(C), { level: 9 }).toString("base64url")}`;

/** Solo quella cosa: nel collegamento non serve il resto. */
const da = (nuovi: Nuovi, nome: string): Nuovi => { const s = diChe(nuovi, nome)!; return { [s]: { [nome]: nuovi[s]![nome] } }; };

/** `base`: dove sta la pagina che gira i corti. */
export function creaServer(base: string): McpServer {
  const s = new McpServer({ name: "corti-monzoro", version: "0.1.0" }, { instructions: INIZIO });
  s.registerTool("inizia", { title: "Da dove si comincia", description: "Che cos'è, in che ordine si lavora e che tono hanno i corti di Monzoro. Da leggere per primo.", inputSchema: {}, annotations: leggi }, () => testo(INIZIO));
  s.registerTool("catalogo", { title: "Che cosa c'è", description: "Personaggi, luoghi, posti, inquadrature, gesti, facce, luci e voci che esistono già. Un corto si monta con questi, più quello che si crea con «come_si_crea». Col nome di un luogo dà i suoi posti e le sue inquadrature.", inputSchema: { cosa: z.enum(COSE).default("tutto").describe("«tutto», «personaggi», «luoghi», «recitazione», «voci», o il nome di un luogo.") }, annotations: leggi }, ({ cosa }) => testo(catalogo(cosa)));
  s.registerTool("come_si_scrive", { title: "Come si scrive un copione", description: "Il formato del copione, le regole di regia e un esempio intero. Da leggere prima di scriverne uno.", inputSchema: {}, annotations: leggi }, () => testo(COME_SI_SCRIVE));
  s.registerTool("controlla", { title: "Controlla il copione", description: "Dice in italiano che cosa non va e dove, e se va tutto bene quanto dura e a che secondo cade ogni battuta. Non gira niente.", inputSchema: { copione: COPIONE }, annotations: leggi }, ({ copione }) => {
    const e = esamina(copione);
    const avvisi = e.avvisi.length ? `\n\nAvvisi (si può girare lo stesso):\n${elenco(e.avvisi)}` : "";
    if (!e.copione) return testo(`Non si può ancora girare. ${e.errori.length === 1 ? "Un errore" : `${e.errori.length} errori`}:\n${elenco(e.errori)}${avvisi}`);
    const C = componi(e.copione);
    return testo(`Il copione va bene. Dura ${tempo(C.dura)} (i tempi delle battute sono stimati dal testo: quando i personaggi parlano comanda la voce, e può cambiare di qualche secondo).${avvisi}\n\n${tempi(C)}`);
  });
  s.registerTool("gira", { title: "I comandi per girarlo", description: "Per un copione senza errori dà il collegamento da aprire, dove il corto si gira da solo nel browser, e i comandi esatti per chi lavora in un terminale. Non esegue niente.", inputSchema: { copione: COPIONE }, annotations: leggi }, ({ copione }) => {
    const e = esamina(copione);
    if (!e.copione) return testo(`Prima vanno corretti questi errori:\n${elenco(e.errori)}`);
    const C = componi(e.copione);
    const link = indirizzo(base, e.copione);
    return testo(`Dura ${tempo(C.dura)}.

NEL BROWSER, senza installare niente. Dai alla persona questo collegamento, intero e così com'è:
${link}

Si apre la pagina col corto già dentro e i fotogrammi di prova. Per sentire i personaggi parlare si preme «Fai parlare i personaggi»: la prima volta scarica il motore delle voci, poi resta nel browser. Quando le prove vanno bene si preme «Gira il corto», si lascia la pagina aperta finché finisce, poi «Scarica il video». Meglio un computer con Chrome o Edge aggiornato. Il copione sta nell'indirizzo e disegni e voci si fanno lì: niente viene mandato via.

IN UN TERMINALE, dove ci sono Node e Playwright con Chromium. Salva il copione in corto.json, poi:
curl -fsSO ${base}/gira.mjs
CORTI_PAGINA=${base} node gira.mjs corto.json --prova     # solo i fotogrammi di prova, in corto-prova.png: guardali
CORTI_PAGINA=${base} node gira.mjs corto.json             # il video, in corto.mp4, con le voci (--muto per i soli sottotitoli)

Se il collegamento non si apre per com'è lungo: apri ${base}/, in fondo c'è «Il copione», incolla lì il JSON e premi «Usa questo copione».`);
  });
  s.registerTool("come_si_crea", { title: "Creare qualcosa di nuovo", description: "Il modulo per fare un personaggio, un movimento o un luogo che nel catalogo non c'è: i campi, gli elenchi da cui scegliere e un esempio. Da leggere prima di scriverne uno.", inputSchema: { cosa: z.enum(SPECIE).describe("«personaggi», «movimenti» o «luoghi».") }, annotations: leggi }, ({ cosa }) => testo(COME_SI_CREA[cosa]));
  s.registerTool("prova_un_pezzo", { title: "Vedere una cosa nuova prima di usarla", description: "Controlla i personaggi, i movimenti e i luoghi nuovi, dice in italiano che cosa non va e dove, e quando vanno bene dà per ognuno il collegamento per vederlo disegnato: il personaggio intero e da vicino, il movimento posa per posa su tre corpi, il luogo da ogni inquadratura. Non esegue e non salva niente.", inputSchema: { nuovi: NUOVI }, annotations: leggi }, ({ nuovi }) => {
    const e = esaminaNuovi(nuovi);
    if (e.errori.length) return testo(`Ancora no. ${e.errori.length === 1 ? "Una cosa" : `${e.errori.length} cose`} da sistemare:\n${elenco(e.errori)}`);
    return testo(`Va bene${e.nomi.length > 1 ? " tutto" : ""}. Prima di usarlo va guardato: dai alla persona ${e.nomi.length > 1 ? "questi collegamenti, interi" : "questo collegamento, intero"} e così com'è. Si apre la pagina coi fotogrammi di prova; si può anche girare, per vederlo muoversi.\n\n${e.nomi.map((nome) => {
      const C = anteprima(da(e.nuovi, nome), nome, e.K);
      return `${UNO[diChe(e.nuovi, nome)!]} «${nome}», ${provini(componi(C)).length} fotogrammi:\n${indirizzo(base, C)}`;
    }).join("\n\n")}\n\nPer chi lavora in un terminale: "gira" con un copione che lo usa, e \`--prova\`.\n\nQuando piace, si copia nel campo "nuovi" del copione e si usa per nome.`);
  });
  s.registerTool("proponi", { title: "Proporlo per il catalogo di tutti", description: "Prepara il messaggio da mandare a Ray per far entrare nel catalogo comune una cosa nuova venuta bene. Non lo manda e non lo salva: decide Ray.", inputSchema: { nuovi: NUOVI, nome: z.string().max(24).describe("Quale: il nome che le hai dato."), perche: z.string().min(3).max(400).describe("Perché può servire anche agli altri.") }, annotations: leggi }, ({ nuovi, nome, perche }) => {
    const e = esaminaNuovi(nuovi);
    if (e.errori.length) return testo(`Prima va sistemato:\n${elenco(e.errori)}`);
    const specie = diChe(e.nuovi, nome);
    if (!specie) return testo(`«${nome}» non c'è fra le cose nuove: ${e.nomi.join(", ")}.`);
    return testo(`Questo server non salva e non manda niente. Dai alla persona questo messaggio da mandare a Ray, col collegamento intero: dentro c'è tutto quello che serve per aggiungerlo.\n\n«Per i corti di Monzoro ho fatto un ${UNO[specie]} nuovo, ${nome}. ${perche} Guardalo qui: ${indirizzo(base, anteprima(da(e.nuovi, nome), nome, e.K))}»\n\nIntanto nel proprio corto si usa già: basta tenerlo nel campo "nuovi".`);
  });
  s.registerTool("manca", { title: "Chiedere una cosa che non c'è", description: "Quando al corto serve qualcosa che nel catalogo non c'è e che non si può fare nemmeno con «come_si_crea»: un animale, un oggetto in mano, un pezzo nuovo per i luoghi, una luce. Prepara il messaggio da mandare a Ray: non lo manda e non lo salva.", inputSchema: { che_cosa: z.string().min(3).max(300).describe("Che cosa serve."), a_che_serve: z.string().min(3).max(500).describe("In quale scena, e perché quello che c'è non basta."), intanto: z.string().max(300).optional().describe("Che cosa del catalogo si usa nel frattempo.") }, annotations: leggi }, ({ che_cosa, a_che_serve, intanto }) => testo(`Questo server non può aggiungerlo né salvare la richiesta. Dai alla persona questo messaggio da mandare a Ray:\n\n«Per i corti di Monzoro mi servirebbe: ${che_cosa}. ${a_che_serve}${intanto ? ` Intanto uso: ${intanto}.` : ""}»\n\nIntanto si va avanti con quello che c'è nel catalogo.`));
  return s;
}
