// gira.mjs — gira un corto di Monzoro da un terminale: apre la pagina in Chromium e salva il video. Serve Playwright con Chromium.
//
//   CORTI_PAGINA=https://… node gira.mjs corto.json --prova      solo i fotogrammi di prova, in corto-prova.png
//   CORTI_PAGINA=https://… node gira.mjs corto.json              il video, in corto.mp4 (--grandezza 720 per farlo più in fretta, --muto senza le voci)

import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const PAGINA = process.env.CORTI_PAGINA;
const [file, ...resto] = process.argv.slice(2);
if (!file || !PAGINA) { console.error("Uso: CORTI_PAGINA=https://… node gira.mjs corto.json [--prova] [--grandezza 720] [--muto]"); process.exit(1); }
const prova = resto.includes("--prova");
const grandezza = resto.includes("--grandezza") ? resto[resto.indexOf("--grandezza") + 1] : "1080";
const muto = resto.includes("--muto");
const nome = file.replace(/\.json$/, "");
/** Playwright di questa cartella, o quello installato per tutti. */
async function playwright() {
  const via = [() => createRequire(join(process.cwd(), "x.js"))("playwright"), () => createRequire(join(execFileSync("npm", ["root", "-g"]).toString().trim(), "x.js"))("playwright")];
  for (const f of via) try { return f(); } catch { /* si prova la prossima */ }
  try { return await import("playwright"); } catch { console.error("Manca Playwright. Installa: npm i playwright && npx playwright install chromium"); process.exit(1); }
}
const { chromium } = await playwright();
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
p.on("pageerror", (e) => console.error(e.message));
await p.goto(/^https?:/.test(PAGINA) ? `${PAGINA}/` : pathToFileURL(PAGINA).href);
// le voci della pagina, se ci sono: si accendono prima, così i tempi sono già quelli veri
if (!prova && !muto) await p.waitForSelector("#voci:not([hidden])", { timeout: 8000 }).then(() => p.click("#voci")).catch(() => console.log("Qui non ci sono le voci: esce coi sottotitoli."));
const stato = () => p.textContent("#stato");
await p.evaluate((t) => { document.getElementById("testo").value = t; document.getElementById("usa").click(); }, readFileSync(file, "utf8"));
const guai = await p.$$eval("#guai li", (L) => L.map((l) => l.textContent));
if (guai.length) console.log(guai.join("\n"));
const aspetta = async (basta, ogni) => { let prima = ""; for (;;) { const t = await stato(); if (basta(t)) return t; if (t !== prima) console.log(prima = t); await new Promise((f) => setTimeout(f, ogni)); } };
if (await p.evaluate(() => document.getElementById("altro").open && !document.querySelector("#provini button"))) { await b.close(); process.exit(1); }
const pronto = await aspetta((t) => /gira il corto|non sa scrivere|non si riesce/.test(t), 2000);
if (prova) { await p.screenshot({ path: `${nome}-prova.png`, fullPage: true }); console.log(`${nome}-prova.png`); await b.close(); process.exit(0); }
if (!/gira il corto/.test(pronto)) { console.error(pronto); await b.close(); process.exit(1); }
const voci = await p.textContent("#delle_voci");
if (voci) console.log(voci);
await p.selectOption("#misura", grandezza);
await p.click("#gira");
const fine = await aspetta((t) => /^Fatto in|fermato/i.test(t), 15000);
console.log(fine);
if (/^Fatto in/.test(fine)) {
  const pezzi = await p.evaluate(async () => { const a = new Uint8Array(await window.GIRATO.video.arrayBuffer()); const P = []; for (let i = 0; i < a.length; i += 3 << 18) { let s = ""; const q = a.subarray(i, i + (3 << 18)); for (let j = 0; j < q.length; j += 32768) s += String.fromCharCode(...q.subarray(j, j + 32768)); P.push(btoa(s)); } return P; });
  writeFileSync(`${nome}.mp4`, Buffer.concat(pezzi.map((x) => Buffer.from(x, "base64"))));
  console.log(`${nome}.mp4`);
}
await b.close();
