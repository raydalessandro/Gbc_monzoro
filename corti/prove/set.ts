// prove/set.ts — nel browser: una persona sul foglio, su carta. `scatto(vista, t, larga, alta, misura)`.

import * as LUCI from "../motore/solido/luci";
import { Maglia } from "../motore/solido/maglia";
import { CALMA } from "../motore/solido/aria";
import { persona } from "../motore/solido/persona/corpo";
import { dipingiViso } from "../motore/solido/persona/viso";
import type { Viso } from "../motore/solido/persona/posa";
import { type Vita, vivi } from "../motore/solido/persona/vivo";
import { Pittore } from "../motore/solido/pittore";
import { type V3, gira, giroY, piu } from "../motore/solido/vet";
import { RAGAZZA, SIGNORE, STA } from "../persone/prime_due";
import { ILLPOLLI, STA_ILLPOLLI } from "../persone/illpolli";
import type { Paesano } from "../persone/scheda";
import { type PosaGallo, gallo } from "../bestie/gallo";
import { type StatoBici, bici } from "../cose/bici";
import { inSella } from "../persone/in_sella";

const VISO = 1024;
const PIANO = { quota: () => 0 };
const CHI: Record<string, Paesano> = { signore: SIGNORE, ragazza: RAGAZZA, illpolli: ILLPOLLI };
const POSE = { ...STA, [ILLPOLLI.id]: STA_ILLPOLLI };
/** Una figura del foglio: chi, quanto è girata, che faccia ha, se sta nella sua posa o dritta. */
interface Figura { chi: string; giro: number; viso?: Viso; posa?: boolean | "sella"; gallo?: PosaGallo; bici?: StatoBici }
interface Vista { figure: Figura[]; /** quanto stanno lontane fra loro (m) */ passo: number; taglio: "intero" | "busto" | "viso" | readonly [su: number, mezzo: number, lontano: number] }
let pittore: Pittore | null = null;
let misure = "";
const visi = Object.assign(document.createElement("canvas"), { width: VISO * 2, height: VISO * 2 });

function scatto(v: Vista, t: number, larga: number, alta: number, misura = 2): string {
  const m_ = `${larga}x${alta}x${misura}`;
  if (misure !== m_) [pittore, misure] = [new Pittore(larga, alta, misura), m_];
  const p = pittore as Pittore;
  const ferma = new Maglia();
  const carta = [0.93, 0.885, 0.79] as const;
  // un foglio di carta che dietro sale: niente orizzonte
  ferma.foglio(2, 40, (u, v) => { const s = v * 16 - 5; const [z, y] = s < 7 ? [-s, 0] : s < 10 ? [-7 - 1.91 * Math.sin((s - 7) / 1.91), 1.91 * (1 - Math.cos((s - 7) / 1.91))] : [-8.91, 1.91 + (s - 10) * 14]; return [(u - 0.5) * 40, y, z]; }, { con: "liscio", id: 0, col: carta });
  const viva = new Maglia();
  const piedi: [number, number, number, number][] = [];
  const c = visi.getContext("2d")!;
  const n = v.figure.length;
  v.figure.forEach((f, i) => {
    const P = CHI[f.chi];
    const x = (i - (n - 1) / 2) * v.passo;
    if (f.bici) viva.dove([x, 0, 0], giroY(f.giro), () => bici(viva, f.bici));
    if (f.gallo) viva.dove([x, 0, 0], giroY(f.giro), () => gallo(viva, f.gallo));
    if (f.gallo || f.bici) for (const z of f.bici ? [0.57, -0.55] : [0.02]) { const q = gira(giroY(f.giro), [0, 0, z]); piedi.push([x + q[0], 0, q[2], f.bici ? 0.14 : 0.1]); }
    if (!P) return;
    const vita: Vita = { P, seme: 3, cammino: { sta: [x, 0], yaw: 0 }, gesto: f.posa === "sella" ? () => inSella({ yaw: -0.5 }) : f.posa ? POSE[P.id] : undefined, sguardi: [{ t: -9, viso: f.viso ?? { sorriso: 0.35 } }] };
    const q = vivi(vita, CALMA, PIANO)(t);
    const a: V3 = [x, q.a[1], 0];
    const yaw = q.yaw + f.giro;
    viva.dove(a, giroY(yaw), () => {
      const S = persona(viva, P, q.posa, i);
      for (const l of S.gambe) { const [fx, y, fz] = piu(a, gira(giroY(yaw), l.fine)); piedi.push([fx, 0, fz, Math.min(0.15, Math.max(0.01, 0.15 - 0.6 * (y - 0.072 * P.misure.alto)))]); }
    });
    dipingiViso(c, P, { ...q.posa.viso, chiuso: 0 }, (i % 2) * VISO, i < 2 ? VISO : 0, VISO);
  });
  p.mettiVisi(visi);
  const P0 = CHI[v.figure[0].chi] ?? ILLPOLLI;
  const H = Math.max(...v.figure.map((f) => (CHI[f.chi] ?? P0).misure.alto));
  const [su, mezzo, lontano] = typeof v.taglio !== "string" ? v.taglio : { intero: [0.5 * H, 0.55 * H, 6], busto: [0.79 * H, 0.27 * H, 2], viso: [(P0.misure.mento + 0.05) * H, 0.12 * H, 2.2] }[v.taglio];
  const quadro = p.dipingi({
    ripresa: { da: [0, su + 0.05 * lontano, lontano], a: [0, su, 0], apre: mezzo / lontano },
    ora: LUCI.FOGLIO, lumi: [], tempo: t, vento: CALMA, piedi,
    ombre: { attorno: [0, 0.9, 0], raggio: 3.2 },
  }, [p.carica(ferma)], viva);
  const d = Object.assign(document.createElement("canvas"), { width: larga, height: alta });
  const g = d.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(quadro, 0, 0, larga, alta);
  return d.toDataURL("image/jpeg", 0.93);
}
Object.assign(window, { scatto });
