// scene/gira.ts — gira una scena di Monzoro: ventiquattro fotogrammi al secondo, ma si disegnano solo quelli diversi. In out/<scena>/.
//
//   npx tsx scene/gira.ts lampione --prova 0.5,3,5     solo quei secondi, piccoli, in un foglio
//   npx tsx scene/gira.ts lampione                     tutto, 1920×1080
//   npx tsx scene/gira.ts --copione il-pullman.json    un corto scritto coi soli dati (copione/): esce corto.mp4, col suono
//   … --prova tutte                                          un fotogramma per battuta, e ogni posa dei movimenti nuovi
//   … --riprendi                                               se si è interrotto: tiene i fotogrammi già disegnati
//   … --variante sospesa                                       la stessa scena con la sua stranezza, in out/lampione-sospesa/

import { execFileSync } from "node:child_process";
import { closeSync, copyFileSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync, writeSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { build } from "esbuild";
import { apriChromium } from "../motore/browser.mjs";
import { type Corto, componi, provini } from "../copione/componi";
import { controlla } from "../copione/formato";
import { FOTOGRAMMI } from "../grammatica";
import { CAMPIONI, suona } from "../officina/suono";

const QUI = dirname(fileURLToPath(import.meta.url));
const { values: v, positionals: [nome_ = "lampione"] } = parseArgs({ allowPositionals: true, options: { prova: { type: "string" }, riprendi: { type: "boolean", default: false }, copione: { type: "string" }, dura: { type: "string" }, da: { type: "string", default: "0" }, a: { type: "string" }, variante: { type: "string", default: "" } } });
const scritto = v.copione ? controlla(JSON.parse(readFileSync(v.copione, "utf8"))) : null;
for (const { dove, che } of scritto?.avvisi ?? []) console.log(`avviso, ${dove}: ${che}`);
if (scritto && !scritto.copione) { for (const { dove, che } of scritto.errori) console.error(`${dove}: ${che}`); process.exit(1); }
const corto = scritto?.copione ? componi(scritto.copione) : null;
const scena = corto ? "corto" : nome_;
const FUORI = resolve(QUI, "../out", (v.copione ? basename(v.copione, ".json") : scena) + (v.variante && `-${v.variante}`));
const prova = v.prova === "tutte" && corto ? provini(corto).map((p) => p.t) : v.prova?.split(",").map(Number);
const cartella = join(FUORI, prova ? "prova" : "disegni");
if (prova) rmSync(cartella, { recursive: true, force: true });
mkdirSync(cartella, { recursive: true });
const da = Math.round(Number(v.da) * FOTOGRAMMI);
const secondi = prova ?? Array.from({ length: Math.round(Number(v.a ?? v.dura ?? corto?.dura ?? 19) * FOTOGRAMMI) - da }, (_, i) => (da + i) / FOTOGRAMMI);
/** Mette il suono al video muto, senza ricomprimere le immagini. */
function colSuono(c: Corto): string {
  const grezzo = execFileSync("ffmpeg", ["-loglevel", "error", "-i", resolve(QUI, "../officina/apertura.mp3"), "-f", "f32le", "-ac", "2", "-ar", String(CAMPIONI), "-"], { maxBuffer: 1 << 28 });
  const A = new Float32Array(grezzo.buffer.slice(grezzo.byteOffset, grezzo.byteOffset + grezzo.byteLength));
  const canale = (k: number) => Float32Array.from({ length: A.length / 2 }, (_, i) => A[i * 2 + k]);
  const pezzo = suona(c, [canale(0), canale(1)]);
  const [suono, uscita] = [join(FUORI, "suono.f32"), join(FUORI, "corto.mp4")];
  const f = openSync(suono, "w");
  const tutti = Math.round(c.dura * CAMPIONI);
  for (let da = 0; da < tutti; da += CAMPIONI * 10) {
    const [L, R] = pezzo(da, Math.min(CAMPIONI * 10, tutti - da));
    const x = new Float32Array(L.length * 2);
    for (let i = 0; i < L.length; i++) { x[i * 2] = L[i]; x[i * 2 + 1] = R[i]; }
    writeSync(f, new Uint8Array(x.buffer));
  }
  closeSync(f);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", join(FUORI, "muto.mp4"), "-f", "f32le", "-ac", "2", "-ar", String(CAMPIONI), "-i", suono, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", uscita]);
  rmSync(suono);
  return uscita;
}
async function gira(): Promise<void> {
  const js = (await build({ entryPoints: [join(QUI, `${scena}.ts`)], bundle: true, write: false, logLevel: "error" })).outputFiles[0].text;
  let n = 0;
  const doppi: [number, number][] = [];
  await Promise.all(Array.from({ length: 4 }, async () => {
    const browser = await apriChromium();
    const p = await browser.newPage();
    p.on("pageerror", (e: Error) => console.error(e.message));
    await p.setContent("<body></body>");
    await p.evaluate(([s, c]: unknown[]) => { Object.assign(window, { VARIANTE: s, COPIONE: c }); }, [v.variante, scritto?.copione ?? null]);
    await p.addScriptTag({ content: js });
    while (n < secondi.length) {
      const i = n++;
      // da fermi un disegno vale due fotogrammi: il secondo si copia alla fine
      const vero: number = await p.evaluate((t: number) => (window as unknown as { quale: (t: number) => number }).quale(t), secondi[i]);
      const doppio = !prova && Math.round(vero * FOTOGRAMMI) !== da + i && Math.round(vero * FOTOGRAMMI) >= da;
      if (doppio) { doppi.push([da + i, Math.round(vero * FOTOGRAMMI)]); continue; }
      const file = join(cartella, `${String(prova ? i : da + i).padStart(4, "0")}.jpg`);
      if (v.riprendi && existsSync(file)) continue;
      const u: string = await p.evaluate(([t, m]: [number, number]) => (window as unknown as { disegno: (...x: number[]) => string }).disegno(t, 1920, 1080, m), [secondi[i], prova ? 1 : 1.5] as [number, number]);
      writeFileSync(file, Buffer.from(u.split(",")[1], "base64"));
    }
    await browser.close();
  }));
  const nome = (i: number) => join(cartella, `${String(i).padStart(4, "0")}.jpg`);
  for (const [a, b] of doppi) copyFileSync(nome(b), nome(a));
  const ingresso = ["-y", "-loglevel", "error", "-framerate", String(FOTOGRAMMI), "-start_number", String(prova ? 0 : da), "-i", join(cartella, "%04d.jpg")];
  if (prova) execFileSync("ffmpeg", [...ingresso, "-vf", `scale=960:-1,tile=2x${Math.ceil(prova.length / 2)}`, "-frames:v", "1", join(FUORI, "prova.jpg")]);
  else execFileSync("ffmpeg", [...ingresso, "-r", "24", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p", join(FUORI, "muto.mp4")]);
  if (corto && !prova && !v.da.match(/[1-9]/) && !v.a && !v.dura) return void console.log(colSuono(corto));
  console.log(join(FUORI, prova ? "prova.jpg" : "muto.mp4"));
}
gira().catch((e: Error) => { console.error(e.message); process.exit(1); });
