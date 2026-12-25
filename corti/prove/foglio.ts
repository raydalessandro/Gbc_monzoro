// prove/foglio.ts — il foglio di una persona: fronte, tre quarti, profilo, dietro, primi piani. In out/.
//
//   npx tsx prove/foglio.ts                          tutte, a misura 1.5
//   npx tsx prove/foglio.ts --chi ragazza --misura 2 --scala 1

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { build } from "esbuild";
import { apriChromium } from "../motore/browser.mjs";

const QUI = dirname(fileURLToPath(import.meta.url));
const FUORI = resolve(QUI, "../out");
const { values: v } = parseArgs({ options: { chi: { type: "string", default: "signore,ragazza,illpolli,insieme" }, misura: { type: "string", default: "1.5" }, scala: { type: "string", default: "1" } } });
const [misura, scala] = [Number(v.misura), Number(v.scala)];
mkdirSync(FUORI, { recursive: true });

/** Due quadri per foglio, larghi quanto un fotogramma vero: così la riga d'inchiostro è grossa come nel cartone. */
const viste = (chi: string): { nome: string; w: number; h: number; v: object }[] => chi === "insieme" ? [
  { nome: "a", w: 1920, h: 1080, v: { passo: 0.8, taglio: "intero", figure: [{ chi: "signore", giro: 0.45, posa: true, viso: { sorriso: 0.5 } }, { chi: "ragazza", giro: -0.5, posa: true, viso: { sorriso: 0.6, felice: 0.2 } }] } },
] : chi === "gallo" ? [
  { nome: "a", w: 1920, h: 1000, v: { passo: 0.62, taglio: [0.38, 0.76, 4.6], figure: [{ chi, giro: Math.PI / 2, gallo: {} }, { chi, giro: 0.7, gallo: { yaw: 0.5, roll: 0.2 } }, { chi, giro: 0, gallo: { corpo: -0.2, gonfia: 0.8, ali: [1, 1], bocca: 0.8, testa: [0, 0.03, -0.012] } }, { chi, giro: -2.5, gallo: { yaw: -0.7 } }] } },
  { nome: "b", w: 1920, h: 860, v: { passo: 0.27, taglio: [0.56, 0.19, 2], figure: [{ chi, giro: Math.PI / 2, gallo: {} }, { chi, giro: 0.75, gallo: { bocca: 0.7 } }, { chi, giro: 0, gallo: { roll: 0.3, apre: 1 } }] } },
] : chi === "bici" ? [
  { nome: "a", w: 1920, h: 1000, v: { passo: 1.75, taglio: [0.58, 0.95, 7], figure: [{ chi, giro: -Math.PI / 2, bici: { cavalletto: true } }, { chi, giro: 0.7, bici: { cavalletto: true, sterzo: 0.35 } }] } },
  { nome: "b", w: 1920, h: 1150, v: { passo: 1.75, taglio: [0.95, 1.1, 7], figure: [{ chi: "illpolli", giro: -0.95, posa: "sella", viso: { ciglio: [-0.5, 0.5] }, bici: { sterzo: 0.05, pende: 0.05 } }, { chi: "illpolli", giro: 0.6, posa: "sella", viso: { ciglio: [-0.5, 0.5] }, bici: { sterzo: 0.05, pende: 0.05 } }] } },
] : [
  { nome: "a", w: 1920, h: 1000, v: { passo: 0.92, taglio: "intero", figure: [{ chi, giro: 0.12 }, { chi, giro: -0.6, posa: true }, { chi, giro: Math.PI / 2, posa: true }, { chi, giro: Math.PI * 0.85, posa: true }] } },
  { nome: "b", w: 1920, h: 860, v: { passo: 0.33, taglio: "viso", figure: [{ chi, giro: 0, viso: { sorriso: 0.2 } }, { chi, giro: 0.6, viso: { sorriso: 0.9, felice: 0.3, bocca: 0.25 } }, { chi, giro: Math.PI / 2, viso: { sorriso: 0.1 } }] } },
];

async function fai(): Promise<void> {
  const js = (await build({ entryPoints: [join(QUI, "set.ts")], bundle: true, write: false, logLevel: "error" })).outputFiles[0].text;
  const lavori = v.chi!.split(",").flatMap((chi) => viste(chi).map((q) => ({ ...q, chi })));
  let n = 0;
  await Promise.all(Array.from({ length: Math.min(4, lavori.length) }, async () => {
    const browser = await apriChromium();
    const p = await browser.newPage();
    let guasto = "";
    p.on("pageerror", (e: Error) => { guasto = e.message; });
    await p.setContent("<body></body>");
    await p.addScriptTag({ content: js });
    if (guasto) throw new Error(guasto);
    while (n < lavori.length) {
      const q = lavori[n++];
      const u: string = await p.evaluate(([a, w, h, m]: [unknown, number, number, number]) => (window as unknown as { scatto: (...x: unknown[]) => string }).scatto(a, 1.2, w, h, m), [q.v, q.w * scala, q.h * scala, misura]);
      writeFileSync(join(FUORI, `${q.chi}_${q.nome}.jpg`), Buffer.from(u.split(",")[1], "base64"));
    }
    await browser.close();
  }));
  for (const chi of v.chi!.split(",")) {
    const quadri = viste(chi).map((q) => join(FUORI, `${chi}_${q.nome}.jpg`));
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...quadri.flatMap((q) => ["-i", q]), ...(quadri.length > 1 ? ["-filter_complex", "vstack"] : []), "-q:v", "2", "-frames:v", "1", join(FUORI, `foglio_${chi}.jpg`)]);
    console.log(`out/foglio_${chi}.jpg`);
  }
}
fai().catch((e: Error) => { console.error(e.message); process.exit(1); });
