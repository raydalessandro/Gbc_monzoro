// scene/apertura.ts — l'inizio di un corto: Monzoro di sera vista dal cielo, e la camera che scende su un luogo.
//
// Solennità da grande cinema per un paese minuscolo: il titolo è più grande del paese. Quando la camera si è posata con ogni onore,
// una finestra si spegne: Monzoro va a letto. È l'unica ripresa che si muove: la grammatica (regola 6) tiene ferme quelle a terra.

import { clamp } from "../motore/numeri";
import { CALMA } from "../motore/solido/aria";
import { Maglia } from "../motore/solido/maglia";
import { type Caricata, Pittore } from "../motore/solido/pittore";
import { matrici } from "../motore/solido/quadro";
import type { V3 } from "../motore/solido/vet";
import { FOTOGRAMMI } from "../grammatica";
import { type Arrivo, DAVANTI_ALLA_PANCHINA, type Paese, SCALA, SERA_TARDI, nellaChioma, nelMondo, paese, tettoSu, vivo } from "../luoghi/paese";
import { APRE, TEMPI, camera, luogo } from "./discesa";
import { type Montata, righe as a_capo } from "./palco";
import { LETTERE, mancano } from "./titolo";

/** Il motorino: quando si vede, quando passa davanti alla panchina, e a quanti metri al secondo. */
const MOTORINO = { da: 3.4, a: 12, passa: 8.2, va: 14 };
const passa = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };

/** Se fra un punto e la camera c'è un tetto o la chioma di un albero. */
function coperto([x, y, z]: V3, occhio: V3): boolean {
  const [vx, vy, vz] = [occhio[0] - x, occhio[1] - y, occhio[2] - z];
  const l = Math.hypot(vx, vy, vz);
  if (vy <= 0) return true;
  for (let s = 1.2; s < Math.min(l, (13 / vy) * l); s += 1.5) {
    const [a, b, c] = [x + (vx / l) * s, y + (vy / l) * s, z + (vz / l) * s];
    if (b < tettoSu(a, c, 0) || nellaChioma(a, b, c)) return true;
  }
  return false;
}
/** Un punto della pianta nel quadro: da -1 a 1, e quanto è lontano. */
const posto = (vp: ArrayLike<number>, p: V3): V3 => { const W = nelMondo(...p); const [a, b, d] = [0, 1, 3].map((k) => vp[k] * W[0] + vp[4 + k] * W[1] + vp[8 + k] * W[2] + vp[12 + k]); return [a / d, b / d, d]; };
/** Il titolo a righe: su una se ci sta, se no su due. Ogni riga coi suoi pezzi e quanto è lunga (in corpi). */
function componi(testo: string, spazio: number): { righe: string[]; lunga: number } {
  const lung = (r: string) => [...r].reduce((s, c) => s + (c === " " ? 0.32 : LETTERE[c][0] / 1000) + spazio, -spazio);
  const righe = lung(testo) > 9.4 ? a_capo(testo, 0, lung) : [testo];
  return { righe, lunga: Math.max(...righe.map(lung)) };
}
function titolo(g: CanvasRenderingContext2D, testo: string, larga: number, alta: number, t: number): void {
  const luce = passa(0.9, 2.1, t) * (1 - passa(4.1, 5.3, t));
  if (luce <= 0) return;
  // si allarga piano mentre resta in cielo
  const spazio = 0.2 + 0.018 * t;
  // la misura si decide una volta sola, al suo più largo: se no il titolo si restringerebbe mentre si allarga
  const { righe, lunga } = componi(testo, 0.2 + 0.018 * 5.3);
  const corpo = Math.min(alta * (righe.length > 1 ? 0.13 : 0.19), (larga * 0.84) / lunga);
  g.save();
  g.globalAlpha = luce;
  g.fillStyle = "#f2dfb8";
  g.shadowColor = "rgba(8,8,22,.75)";
  g.shadowBlur = alta * 0.018;
  righe.forEach((riga, i) => {
    const lung = [...riga].reduce((s, c) => s + (c === " " ? 0.32 : LETTERE[c][0] / 1000) + spazio, -spazio) * corpo;
    let x = (larga - lung) / 2;
    const y = alta * (righe.length > 1 ? 0.22 : 0.3) + i * corpo * 1.25;
    for (const c of riga) {
      if (c === " ") { x += (0.32 + spazio) * corpo; continue; }
      const [passo, d] = LETTERE[c];
      g.save();
      g.translate(x, y);
      g.scale(corpo / 1000, -corpo / 1000);
      g.fill(new Path2D(d));
      g.restore();
      x += (passo / 1000 + spazio) * corpo;
    }
  });
  g.restore();
}
/** L'apertura pronta di ogni corto: si scelgono solo dove si arriva (un luogo di pianta.ts, o «x,y» sulla pianta) e il titolo. Dura TEMPI.dura secondi. */
export function apertura(arriva: string, scritta = "MONZORO"): Montata {
  const L = luogo(arriva);
  const TITOLO = scritta.toUpperCase();
  const M = mancano(TITOLO);
  if (M.length) throw new Error(`il titolo ha ${M.join(" ")}, che non sappiamo disegnare`);
  let pittore: Pittore | null = null;
  let chiave = "";
  let P: Paese;
  let fondo: Caricata;
  function arrivo(formato: number): Arrivo {
    const { occhio, guarda } = camera(L, TEMPI.dura);
    const { vp } = matrici({ da: nelMondo(...occhio), a: nelMondo(...guarda), apre: APRE }, formato);
    return {
      dove: L.dove,
      vede: (p) => { const [X, Y, d] = posto(vp, p); return d < 0.1 ? null : [X, Y]; },
      // di faccia, e senza niente davanti: tre punti, perché non la tagli un ramo
      scoperta: (f) => {
        const [dx, dz] = [occhio[0] - f.p[0], occhio[2] - f.p[2]];
        if ((Math.sin(f.yaw) * dx + Math.cos(f.yaw) * dz) / Math.hypot(dx, dz) < 0.45) return false;
        return [-1, 0, 1].every((k) => !coperto([f.p[0] + Math.sin(f.yaw) + k * Math.cos(f.yaw), f.p[1], f.p[2] + Math.cos(f.yaw) - k * Math.sin(f.yaw)], occhio));
      },
    };
  }
  function dipinge(t: number, larga: number, alta: number, misura: number): HTMLCanvasElement {
    const fitto = misura > 1 ? 2 : 1;
    if (chiave !== `${larga}x${alta}x${fitto}`) {
      chiave = `${larga}x${alta}x${fitto}`;
      pittore = new Pittore(larga, alta, fitto);
      const m = new Maglia();
      P = paese(m, arrivo(larga / alta));
      fondo = pittore.carica(m);
    }
    const { occhio, guarda } = camera(L, t);
    const ripresa = { da: nelMondo(...occhio), a: nelMondo(...guarda), apre: APRE };
    const viva = new Maglia();
    const metri = t > MOTORINO.da && t < MOTORINO.a ? DAVANTI_ALLA_PANCHINA + (t - MOTORINO.passa) * MOTORINO.va : null;
    const accesa = t < TEMPI.buio;
    const fanale = vivo(viva, P, metri, accesa);
    const lumi = fanale ? [{ dove: nelMondo(...fanale.strada), colore: [0.62, 0.54, 0.38] as V3, raggio: 0.75 }] : [];
    const quadro = pittore!.dipingi({ ripresa, ora: SERA_TARDI, lumi, tempo: t, vento: CALMA, ombre: { attorno: [0, 0, 0], raggio: 36 } }, [fondo], viva);
    const d = Object.assign(document.createElement("canvas"), { width: larga, height: alta });
    const g = d.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.drawImage(quadro, 0, 0, larga, alta);
    // gli aloni: la luce che si allarga nell'aria umida
    const { vp } = matrici(ripresa, larga / alta);
    g.globalCompositeOperation = "lighter";
    const alone = (p: V3, col: V3, r: number, forza = 1) => {
      const [a, b, d] = posto(vp, p);
      if (d < 0.1 || coperto(p, occhio)) return;
      const [X, Y] = [(a * 0.5 + 0.5) * larga, (0.5 - b * 0.5) * alta];
      const vero = ((r * SCALA) / (d * APRE)) * alta * 0.5;
      const R = Math.max(vero, alta * 0.0052);
      if (X < -R || Y < -R || X > larga + R || Y > alta + R) return;
      const k = forza * (vero < R ? 0.62 : 0.62 - 0.27 * clamp((vero / alta - 0.0052) * 30));
      const q = g.createRadialGradient(X, Y, 0, X, Y, R);
      q.addColorStop(0, `rgba(${col.join(",")},${k})`);
      q.addColorStop(0.22, `rgba(${col.join(",")},${k * 0.42})`);
      q.addColorStop(1, `rgba(${col.join(",")},0)`);
      g.fillStyle = q;
      g.fillRect(X - R, Y - R, R * 2, R * 2);
    };
    for (const a of P.aloni) alone(a.p, a.col as V3, a.r);
    if (accesa && P.ultima) alone(P.ultima.p, [255, 170, 80], 1.3);
    if (fanale) alone(fanale.lampada, [255, 238, 200], 1.1, 1.2);
    g.globalCompositeOperation = "source-over";
    titolo(g, TITOLO, larga, alta, t);
    // il buio agli orli, e dal nero
    const v = g.createRadialGradient(larga / 2, alta * 0.52, alta * 0.45, larga / 2, alta * 0.52, larga * 0.62);
    v.addColorStop(0, "rgba(6,7,18,0)");
    v.addColorStop(1, "rgba(6,7,18,.5)");
    g.fillStyle = v;
    g.fillRect(0, 0, larga, alta);
    const nero = 1 - passa(0, 1.1, t);
    if (nero > 0) { g.fillStyle = `rgba(4,5,12,${nero})`; g.fillRect(0, 0, larga, alta); }
    return d;
  }
  return { dipinge, quale: (t) => Math.floor(t * FOTOGRAMMI + 1e-6) / FOTOGRAMMI };
}
