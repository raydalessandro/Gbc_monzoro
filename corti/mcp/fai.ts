// mcp/fai.ts — mette insieme il sito: la pagina che gira i corti, il server MCP e lo script per il terminale. In out/sito/.
//
//   npx tsx mcp/fai.ts            fa la cartella
//   npx tsx mcp/fai.ts --vercel      la fa anche nella forma che Vercel mette online, in .vercel/output/ (npm run sito)
//   npx tsx mcp/fai.ts --apri 8787   e la serve su questo computer, per provarla

import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { pagina } from "../officina/fai";

const QUI = dirname(fileURLToPath(import.meta.url));
export const SITO = resolve(QUI, "../out/sito");
/** Il motore delle voci già confezionato, o un'altra cartella dove sta. */
const MODELLO = resolve(process.env.CORTI_VOCI ?? join(QUI, "../voci/modello"));
export async function sito(): Promise<void> {
  rmSync(SITO, { recursive: true, force: true });
  mkdirSync(join(SITO, "api"), { recursive: true });
  mkdirSync(join(SITO, "public"));
  writeFileSync(join(SITO, "public/index.html"), await pagina(readFileSync(join(QUI, "../copione/esempi/il-pullman.json"), "utf8")));
  await build({ entryPoints: [join(QUI, "api.ts")], outfile: join(SITO, "api/mcp.js"), bundle: true, platform: "node", format: "cjs", target: "node20", logLevel: "error", footer: { js: "module.exports = module.exports.default;" } });
  // le voci pesano, e non stanno nella repo: si fanno con voci/confeziona.py. Senza, il sito va lo stesso, coi sottotitoli
  if (existsSync(join(MODELLO, "elenco.json"))) cpSync(MODELLO, join(SITO, "public/voci"), { recursive: true }); else console.warn(`Senza voci: manca ${MODELLO}. Vedi voci/README.md.`);
  writeFileSync(join(SITO, "public/gira.mjs"), readFileSync(join(QUI, "gira.mjs"), "utf8"));
  writeFileSync(join(SITO, "package.json"), `${JSON.stringify({ name: "corti-monzoro", private: true, engines: { node: ">=20" } }, null, 2)}\n`);
}
/** La stessa cartella come la vuole Vercel: le pagine da una parte, il server come funzione. */
function perVercel(): void {
  const fuori = resolve(QUI, "../.vercel/output");
  const funzione = join(fuori, "functions/api/mcp.func");
  rmSync(fuori, { recursive: true, force: true });
  mkdirSync(funzione, { recursive: true });
  cpSync(join(SITO, "public"), join(fuori, "static"), { recursive: true });
  cpSync(join(SITO, "api/mcp.js"), join(funzione, "index.js"));
  writeFileSync(join(funzione, ".vc-config.json"), JSON.stringify({ runtime: "nodejs22.x", handler: "index.js", launcherType: "Nodejs", shouldAddHelpers: true, maxDuration: 30 }));
  writeFileSync(join(fuori, "config.json"), JSON.stringify({ version: 3, routes: [{ src: "/voci/.*", headers: { "Cache-Control": "public, max-age=3600" }, continue: true }, { handle: "filesystem" }] }));
}
const TIPI: Record<string, string> = { ".html": "text/html; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".wasm": "application/wasm" };
/** Serve la cartella com'è, come farà il sito vero. Torna come chiuderla. */
export async function servi(porta: number): Promise<() => void> {
  const risponde = createRequire(import.meta.url)(join(SITO, "api/mcp.js")) as (q: unknown, r: unknown) => Promise<void>;
  const s = createServer((q, r) => {
    const via = (q.url ?? "/").split("?")[0];
    if (via === "/api/mcp") return void risponde(q, r);
    const file = join(SITO, "public", via === "/" ? "index.html" : via.slice(1));
    if (!/^\/([\w-]+\/)?[\w-]*(\.\w+)?$/.test(via) || !existsSync(file) || !statSync(file).isFile()) { r.statusCode = 404; return void r.end(); }
    r.setHeader("Content-Type", TIPI[extname(file)] ?? "application/octet-stream");
    r.end(readFileSync(file));
  });
  await new Promise<void>((f) => s.listen(porta, "127.0.0.1", f));
  return () => void s.close();
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const k = process.argv.indexOf("--apri");
  void sito().then(async () => { console.log(SITO); if (process.argv.includes("--vercel")) perVercel(); if (k > 0) { const porta = Number(process.argv[k + 1] ?? 8787); await servi(porta); console.log(`http://localhost:${porta}/ e, per Claude, http://localhost:${porta}/api/mcp`); } });
}
