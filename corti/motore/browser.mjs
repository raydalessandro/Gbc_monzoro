// motore/browser.mjs — apre il Chromium che dipinge.
//
// Fuori dal package.json: Playwright, col suo Chromium (PLAYWRIGHT_MODULE e CHROME_PATH se non sono nei posti soliti).

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RADICE = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Il disegno in volume usa WebGL2: senza scheda video lo fa il processore. */
const VOLUME = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

export async function apriChromium() {
  let pw;
  const tentativi = [process.env.PLAYWRIGHT_MODULE, "playwright", "playwright-core"].filter(Boolean);
  for (const m of tentativi) {
    try {
      pw = createRequire(join(RADICE, "package.json"))(m);
      break;
    } catch {}
  }
  if (!pw) {
    try {
      const radiceGlobale = execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim();
      pw = createRequire(join(radiceGlobale, "noop.js"))("playwright");
    } catch {}
  }
  if (!pw) throw new Error("Playwright non trovato: installalo (npm i -g playwright) o indica PLAYWRIGHT_MODULE.");
  const suo = process.env.CHROME_PATH;
  return pw.chromium.launch({ args: VOLUME, ...(suo && existsSync(suo) ? { executablePath: suo } : {}) });
}
