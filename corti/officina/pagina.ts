// officina/pagina.ts — la pagina che gira un corto nel browser di chi la apre. Niente parte verso internet: disegni, voci, suono e video si fanno lì.

import { type Corto, componi, provini } from "../copione/componi";
import { type Copione, controlla } from "../copione/formato";
import { regista } from "../copione/regista";
import type { Catalogo } from "../copione/catalogo";
import { FOTOGRAMMI } from "../grammatica";
import { MISURE, gira, puoGirare } from "./pellicola";
import { type Pittori, TELEFONO, pittori } from "./pittori";
import { CAMPIONI } from "./suono";
import type { Suoni } from "../voci/copione";
import { type Voci, voci } from "../voci/parla";

const uno = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const tempo = (s: number) => (s < 1.5 ? "un secondo" : s < 60 ? `${Math.round(s)} secondi` : `${Math.floor(s / 60)} minut${s < 120 ? "o" : "i"}${Math.round(s % 60) && s < 600 ? ` e ${Math.round(s % 60)} secondi` : ""}`);
const nomeFile = (t: string) => `${t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "corto"}.mp4`;
interface Scarica { save: (x: { filename: string; data: Blob }) => Promise<unknown> }

const LAVORATORE = uno("lavoratore").textContent!;
const quadro = uno<HTMLCanvasElement>("quadro");
const film = uno<HTMLVideoElement>("film");
/** come l'ha scritto chi l'ha scritto, e quello che si gira: con le voci ha i loro tempi e le loro bocche */
let scritto: { C: Copione; K: Catalogo };
let copione: Copione;
let corto: Corto;
let mano: Pittori | null = null;
let giro = 0;
let girando = false;
let finito: Blob | null = null;
let parlanti: Voci | null = null;
let accese = false;
let suoni: Suoni | null = null;
let dicendo: Promise<void> = Promise.resolve();
let dette = 0;

const mostra = (b: ImageBitmap | VideoFrame) => { quadro.getContext("2d")!.drawImage(b, 0, 0, quadro.width, quadro.height); };
const dice = (t: string) => { uno("stato").textContent = t; };

async function prova(): Promise<void> {
  const mio = ++giro;
  mano?.basta();
  mano = pittori(copione, LAVORATORE);
  const lista = uno("provini");
  const P = provini(corto);
  lista.replaceChildren(...P.map(({ testo }, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.append(Object.assign(document.createElement("canvas"), { width: 384, height: 216 }), Object.assign(document.createElement("span"), { textContent: testo }));
    b.addEventListener("click", () => void grande(i));
    return b;
  }));
  const visti: ImageBitmap[] = [];
  const grande = async (i: number) => { if (!visti[i] || girando) return; film.hidden = true; quadro.hidden = false; film.pause(); mostra(visti[i]); };
  dice(`Preparo ${P.length} fotogrammi di prova.`);
  let fatti = 0;
  await Promise.all(P.map(async ({ t }, i) => {
    const b = await mano!.dipinge(t, 960, 540, 1.5);
    if (mio !== giro) return b.close();
    visti[i] = b;
    (lista.children[i].firstChild as HTMLCanvasElement).getContext("2d")!.drawImage(b, 0, 0, 384, 216);
    if (i === 0) mostra(b);
    if (!girando && ++fatti < P.length) dice(`Fotogrammi di prova: ${fatti} di ${P.length}.`);
  }));
  if (mio === giro && !girando) dice((await puoGirare()) ? "Guarda le prove qui sotto. Se vanno bene, gira il corto." : "Le prove si vedono, ma questo browser non sa scrivere un video. Apri la pagina con Chrome, Edge o Safari aggiornato.");
}

async function apertura(): Promise<Float32Array[] | null> {
  try {
    const s = atob(uno("musica").textContent!.trim());
    const dati = Uint8Array.from(s, (c) => c.charCodeAt(0));
    const b = await new OfflineAudioContext(2, CAMPIONI, CAMPIONI).decodeAudioData(dati.buffer);
    return Array.from({ length: b.numberOfChannels }, (_, k) => b.getChannelData(k));
  } catch { return null; }
}
async function via(): Promise<void> {
  if (girando) { girando = false; return; }
  await dicendo;
  girando = true;
  finito = null;
  const mio = giro;
  const bottone = uno<HTMLButtonElement>("gira");
  const barra = uno<HTMLProgressElement>("barra");
  bottone.textContent = "Ferma";
  uno("salva").hidden = film.hidden = true;
  quadro.hidden = barra.hidden = false;
  film.pause();
  // lo schermo non si deve spegnere a metà, dove il browser lo permette
  const sveglio = await (navigator as { wakeLock?: { request: (x: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen").catch(() => null);
  const inizio = performance.now();
  let ultimo = 0;
  try {
    const M = MISURE[uno<HTMLSelectElement>("misura").value];
    const r = await gira(corto, regista(corto).quale, mano!, M, await apertura(), suoni, (n, tutti, b) => {
      const ora = performance.now();
      if (ora - ultimo < 700 && n < tutti) return;
      ultimo = ora;
      barra.value = n / tutti;
      mostra(b);
      const manca = ((ora - inizio) / 1000 / n) * (tutti - n);
      dice(n < 24 ? "Si comincia a girare." : `Fatti ${tempo(n / FOTOGRAMMI)} su ${tempo(corto.dura)}. Mancano circa ${tempo(manca)}: tieni aperta la pagina.`);
    }, () => !girando || mio !== giro);
    if (!r) return dice("Fermato. Puoi ricominciare quando vuoi.");
    finito = r.video;
    if (film.src) URL.revokeObjectURL(film.src);
    film.src = URL.createObjectURL(r.video);
    film.poster = quadro.toDataURL("image/jpeg", 0.8);
    film.hidden = false;
    quadro.hidden = true;
    uno("salva").hidden = false;
    dice(`Fatto in ${tempo((performance.now() - inizio) / 1000)}. Il video pesa ${(r.video.size / 1e6).toFixed(1)} MB.`);
    Object.assign(window, { GIRATO: r });
  } catch (e) {
    dice(`Si è fermato: ${(e as Error).message}`);
  } finally {
    girando = false;
    barra.hidden = true;
    bottone.textContent = finito ? "Gira di nuovo" : "Gira il corto";
    await sveglio?.release().catch(() => {});
  }
}
async function salva(): Promise<void> {
  if (!finito) return;
  const filename = nomeFile(corto.titolo);
  // dentro Claude i file si salvano chiedendo a chi guarda; fuori, come ovunque
  const dentro = (window as unknown as { claude?: { use: (n: string) => Promise<Scarica | null> } }).claude;
  if (dentro) {
    try {
      const d = await dentro.use("downloads");
      if (d) { await d.save({ filename, data: finito }); return dice(`Salvato: ${filename}`); }
    } catch (e) {
      const { code } = e as { code?: string };
      return dice(code === "declined" ? "Non salvato. Il video resta qui finché la pagina è aperta." : "Qui non si riesce a salvare: apri la pagina da un computer.");
    }
  }
  const a = Object.assign(document.createElement("a"), { href: film.src, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
}

/** Mette in pagina il copione da girare, e ne fa le prove. */
function monta(C: Copione, S: Suoni | null): void {
  copione = C;
  suoni = S;
  corto = componi(C);
  const scene = C.scene.length;
  uno("quanto").textContent = `Dura ${tempo(corto.dura)}, ${scene === 1 ? "una scena" : `${scene} scene`}, ${corto.pezzi.reduce((s, p) => s + p.righe.length, 0)} battute${S ? ", con le voci" : ""}.`;
  prova().catch((e: Error) => { if (e.message !== "fermato") dice(`Qui non si riesce a disegnare: ${e.message}`); });
}
const delleVoci = (t: string) => { uno("delle_voci").textContent = t; uno("delle_voci").hidden = !t; };
/** Fa dire le battute, poi rimonta il corto coi tempi veri. Se non ci riesce il corto resta coi sottotitoli, e lo dice. */
async function parla(): Promise<void> {
  const mio = ++dette;
  const { C, K } = scritto;
  // le prove coi tempi stimati non servono più: si rifanno con quelli veri
  giro++;
  mano?.basta();
  accese = true;
  uno("voci").hidden = true;
  try {
    await parlanti!.accendi((mb) => { if (mio === dette) dice(parlanti!.mb ? `Scarico le voci: ${Math.floor(mb)} di ${parlanti!.mb} MB. Solo la prima volta.` : "Accendo le voci."); });
    const r = await parlanti!.dillo(C, K, (fatte, tutte) => dice(`Preparo le voci: ${fatte} di ${tutte}.`), () => mio !== dette);
    if (!r) return;
    delleVoci(r.zitte.length ? `${r.zitte.length === 1 ? "Una battuta non è venuta e resta" : `${r.zitte.length} battute non sono venute e restano`} coi sottotitoli: ${r.zitte.map((t) => `«${t}»`).join(", ")}.` : "Le voci le fa il computer: non sono di nessuno. Se pubblichi il video, scrivilo.");
    monta(r.copione, r.suoni);
  } catch (e) {
    if (mio !== dette) return;
    accese = false;
    uno("voci").hidden = false;
    delleVoci(`Le voci qui non partono (${(e as Error).message}). Il corto si gira lo stesso, coi sottotitoli.`);
    monta(C, null);
  }
}
const fallePartire = () => { dicendo = parla(); };
/** Se il sito ha le voci: già scaricate partono da sole, se no c'è il tasto, che dice quanto pesano. */
async function cercaVoci(): Promise<void> {
  parlanti = await voci(uno("chiparla").textContent!);
  if (!parlanti) return;
  uno("voci").textContent = `Fai parlare i personaggi (scarica ${parlanti.mb} MB)`;
  if (parlanti.mb) uno("voci").hidden = false; else accese = true;
}

function carica(testo: string): void {
  const guai = uno("guai");
  let dati: unknown;
  try { dati = JSON.parse(testo); } catch (e) { guai.replaceChildren(Object.assign(document.createElement("li"), { textContent: `Il testo non è un copione completo: ${(e as Error).message}` })); return; }
  const { errori, avvisi, copione: buono, K } = controlla(dati);
  guai.replaceChildren(...[...errori, ...avvisi].map(({ dove, che }) => Object.assign(document.createElement("li"), { textContent: `${dove}: ${che}` })));
  if (!buono) return;
  girando = false;
  finito = null;
  scritto = { C: buono, K };
  uno("titolo").textContent = buono.titolo;
  film.hidden = true;
  quadro.hidden = false;
  uno("salva").hidden = true;
  uno("gira").textContent = "Gira il corto";
  uno<HTMLDetailsElement>("altro").open = errori.length + avvisi.length > 0;
  dette++;
  if (accese) fallePartire(); else monta(buono, null);
}
uno("voci").addEventListener("click", () => { if (!girando) fallePartire(); });
uno("gira").addEventListener("click", () => void via());
uno("salva").addEventListener("click", () => void salva());
uno("usa").addEventListener("click", () => carica(uno<HTMLTextAreaElement>("testo").value));
uno<HTMLSelectElement>("misura").value = TELEFONO ? "720" : "1080";
/** Il copione può arrivare nell'indirizzo, dopo il cancelletto (mcp/server.ts): compresso, e resta su questo computer. */
async function dallIndirizzo(): Promise<string | null> {
  const c = /[#&]c=([\w-]+)/.exec(location.hash)?.[1];
  if (!c) return null;
  const dati = Uint8Array.from(atob(c.replace(/-/g, "+").replace(/_/g, "/")), (x) => x.charCodeAt(0));
  return JSON.stringify(JSON.parse(await new Response(new Blob([dati]).stream().pipeThrough(new DecompressionStream("deflate"))).text()), null, 2);
}
async function parti(): Promise<void> {
  let testo = uno("copione").textContent!.trim();
  let guasto = false;
  try { testo = (await dallIndirizzo()) ?? testo; } catch { guasto = true; }
  uno<HTMLTextAreaElement>("testo").value = testo;
  carica(testo);
  if (guasto) { uno("guai").append(Object.assign(document.createElement("li"), { textContent: "Il collegamento è arrivato tagliato, quindi qui c'è il corto di esempio. Incolla il copione nel riquadro qui sotto." })); uno<HTMLDetailsElement>("altro").open = true; }
}
window.addEventListener("hashchange", () => void parti());
void cercaVoci().then(parti);
