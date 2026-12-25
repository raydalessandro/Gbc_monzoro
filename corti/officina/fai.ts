// officina/fai.ts — fa la pagina in un file solo, col copione dentro: si apre e gira il corto.
//
//   npx tsx officina/fai.ts uscita.html [copione.json]     senza copione ci mette «Il pullman»

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const QUI = dirname(fileURLToPath(import.meta.url));
const fascia = async (nome: string, format: "iife" | "esm" = "iife") => (await build({ entryPoints: [join(QUI, nome)], bundle: true, write: false, minify: true, format, external: ["node:*", "module"], target: "es2022", charset: "utf8", logLevel: "error" })).outputFiles[0].text;

export async function pagina(copione: string): Promise<string> {
  const pezzi: Record<string, string> = {
    COPIONE: copione.replace(/</g, "\\u003c"),
    MUSICA: readFileSync(join(QUI, "apertura.mp3")).toString("base64"),
    LAVORATORE: (await fascia("lavoratore.ts")).replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--"),
    VOCI: (await fascia("../voci/lavoratore.ts", "esm")).replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--"),
    PAGINA: (await fascia("pagina.ts")).replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--"),
  };
  return readFileSync(join(QUI, "pagina.html"), "utf8").replace(/@@(\w+)@@/g, (_, k: string) => pezzi[k]);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [uscita = "corto.html", copione = join(QUI, "../copione/esempi/il-pullman.json")] = process.argv.slice(2);
  void pagina(readFileSync(copione, "utf8")).then((html) => {
    writeFileSync(uscita, html);
    console.log(`${uscita}: ${Math.round(html.length / 1024)} KB`);
  });
}
