// persone/viso.ts — la faccia dipinta: quella del corpo comune, più i segni dell'età. Gira nel browser.

import { clamp, lerp, rgba } from "../motore/numeri";
import { colore } from "../motore/solido/maglia";
import type { Persona, Tratti, Viso } from "../motore/solido/persona/posa";
import { dipingiViso, segno } from "../motore/solido/persona/viso";
import type { Paesano } from "./scheda";

/** I segni che rendono strano uno di Monzoro: occhi rossi, occhiaie, scritte, anelli. */
function segni(c: CanvasRenderingContext2D, P: Paesano, V: Viso, ox: number, oy: number, lato: number): void {
  const { rossi = 0, occhiaie = 0, scritta, anello, cerotto, livido } = P.testa;
  const k = lato / 2.7;
  const { occhi: O, naso: N } = P.tratti as Tratti;
  c.save();
  c.beginPath();
  c.rect(ox, oy, lato, lato);
  c.clip();
  c.setTransform(k, 0, 0, -k, ox + lato / 2, oy + lato - 1.45 * k);
  c.lineCap = "round";
  const apre = (1 - clamp(V.chiuso ?? 0)) * (1 - 0.35 * clamp(V.felice ?? 0));
  for (const s of [1, -1]) {
    c.save();
    c.translate(s * P.misure.occhi.x, O.y);
    if (occhiaie) {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, rgba("#5b2f4a", 0.62 * occhiaie));
      g.addColorStop(0.6, rgba("#5b2f4a", 0.4 * occhiaie));
      g.addColorStop(1, rgba("#5b2f4a", 0));
      c.save();
      c.beginPath();
      c.rect(-1, -1, 2, 1 - O.h * 0.75);
      c.clip();
      c.translate(0, -O.h * 0.8);
      c.scale(O.w * 1.25, 0.2);
      c.fillStyle = g;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
    if (livido === s) {
      c.save();
      c.globalCompositeOperation = "multiply";
      c.scale(1, 0.86);
      const g = c.createRadialGradient(0, 0, O.h, 0, -0.04, 0.4);
      g.addColorStop(0, rgba("#6a3f86", 0.75));
      g.addColorStop(0.62, rgba("#8a5a86", 0.55));
      g.addColorStop(0.85, rgba("#b9a25a", 0.3));
      g.addColorStop(1, rgba("#b9a25a", 0));
      // l'occhio resta pulito: si dipinge attorno
      c.beginPath();
      c.rect(-1, -1, 2, 2);
      c.ellipse(0, 0, O.w, O.h * Math.max(0.25, apre), 0, 0, Math.PI * 2, true);
      c.clip();
      c.fillStyle = g;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
    if (rossi && apre > 0.08) {
      // la stessa mandorla del viso comune: il rosso resta dentro l'occhio
      const [w, su, giu] = [O.w, lerp(-0.05, O.h, apre), -O.h * lerp(0.25, 0.86, apre) + 0.1 * (V.strizza ?? 0) + 0.1 * (V.felice ?? 0)];
      c.beginPath();
      c.moveTo(-w * s, -0.02);
      c.bezierCurveTo(-w * 0.86 * s, su * 1.12, w * 0.55 * s, su * 1.22 + O.su * 0.6, w * s, O.su);
      c.bezierCurveTo(w * 0.8 * s, giu * 1.12 + O.su * 0.5, -w * 0.62 * s, giu * 1.18, -w * s, -0.02);
      c.save();
      c.clip();
      c.globalCompositeOperation = "multiply";
      c.fillStyle = rgba("#ff5a48", 0.85 * rossi);
      c.fillRect(-1, -1, 2, 2);
      c.globalCompositeOperation = "source-over";
      for (const [x0, y0, x1, y1] of [[-0.98, 0, -0.5, 0.18], [-0.95, -0.1, -0.52, -0.25], [0.98, 0.1, 0.55, 0.22], [0.96, 0, 0.6, -0.2]]) segno(c, [[x0 * w * s, y0 * O.h], [(x0 * 0.6 + x1 * 0.4) * w * s, (y0 + y1) * 0.5 * O.h + 0.012], [x1 * w * s, y1 * O.h]], 0.013, rgba("#b3150f", 0.9 * rossi), 0.2, 0.1);
      c.restore();
      c.strokeStyle = rgba("#b8332a", 0.75 * rossi);
      c.lineWidth = 0.03;
      c.beginPath();
      c.moveTo(w * s, O.su);
      c.bezierCurveTo(w * 0.8 * s, giu * 1.12 + O.su * 0.5, -w * 0.62 * s, giu * 1.18, -w * s, -0.02);
      c.stroke();
    }
    c.restore();
  }
  if (cerotto) {
    c.save();
    c.translate(cerotto * 0.55, -0.42);
    c.rotate(cerotto * 0.42);
    c.fillStyle = rgba("#5b3a26", 0.35);
    c.beginPath();
    c.roundRect(-0.215, -0.085, 0.43, 0.16, 0.075);
    c.fill();
    c.fillStyle = "#e9c9a2";
    c.beginPath();
    c.roundRect(-0.21, -0.07, 0.42, 0.145, 0.07);
    c.fill();
    c.fillStyle = "#f3e4cd";
    c.fillRect(-0.075, -0.065, 0.15, 0.135);
    c.fillStyle = rgba("#a07a55", 0.8);
    for (const x of [-0.16, -0.115, 0.115, 0.16]) for (const y of [-0.025, 0.03]) c.fillRect(x - 0.008, y - 0.008, 0.016, 0.016);
    c.restore();
  }
  if (scritta) {
    c.save();
    c.translate(scritta.x, scritta.y);
    c.rotate(scritta.pende);
    c.scale(1, -1);
    c.font = `bold ${scritta.alta}px "DejaVu Serif", serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    // sulla pelle scura l'inchiostro blu sparisce: si tatua in bianco
    c.fillStyle = Math.max(...colore(P.tinte.pelle)) < 0.6 ? rgba("#e6dcc6", 0.8) : rgba("#1d2b46", 0.9);
    c.fillText(scritta.testo, 0, 0);
    c.restore();
  }
  if (anello) {
    c.strokeStyle = anello;
    c.lineWidth = 0.034;
    c.beginPath();
    c.arc(0, N.y - 0.135, 0.062, Math.PI * 0.82, Math.PI * 2.18);
    c.stroke();
  }
  c.restore();
}

export function dipinge(c: CanvasRenderingContext2D, P0: Persona, V: Viso, ox: number, oy: number, lato: number): void {
  const P = P0 as Paesano;
  const pende = P.testa.palpebre ?? 0;
  const W: Viso = { ...V, chiuso: pende + (1 - pende) * (V.chiuso ?? 0) };
  dipingiViso(c, { ...P, dipinge: undefined }, W, ox, oy, lato);
  segni(c, P, W, ox, oy, lato);
  const e = P.testa.rughe ?? 0;
  if (!e) return;
  const k = lato / 2.7;
  const { occhi: O, naso: N, bocca: B, ciglia: S } = P.tratti as Tratti;
  const x = P.misure.occhi.x;
  const riga = (Q: [number, number][], w: number, f: number) => segno(c, Q, w, rgba("#7a4229", f * e), 0.5, 0.15);
  c.save();
  c.beginPath();
  c.rect(ox, oy, lato, lato);
  c.clip();
  c.setTransform(k, 0, 0, -k, ox + lato / 2, oy + lato - 1.45 * k);
  const ride = Math.max(0, V.sorriso ?? 0);
  for (const s of [1, -1]) {
    // la borsa sotto l'occhio, le zampe di gallina, la piega dal naso alla bocca
    riga([[s * (x - O.w * 0.9), O.y - O.h * 1.35], [s * x, O.y - O.h * 1.9], [s * (x + O.w * 0.95), O.y - O.h * 1.3]], 0.02, 0.6);
    for (const [dy, l] of [[0.07, 0.14], [0, 0.17], [-0.07, 0.13]]) riga([[s * (x + O.w * 1.25), O.y + dy * 0.6], [s * (x + O.w * 1.25 + l), O.y + dy * 1.7]], 0.017, 0.35 + 0.35 * ride);
    riga([[s * (N.largo + 0.06), N.y + 0.03], [s * (N.largo + 0.17), (N.y + B.y) / 2], [s * (B.largo + 0.13), B.y + 0.07]], 0.028, 0.65);
  }
  const su = 0.05 * ((V.ciglio?.[0] ?? 0) + (V.ciglio?.[1] ?? 0));
  for (const [y, w] of [[S.y + 0.27, 0.42], [S.y + 0.38, 0.34]]) riga([[-w, y + su - 0.015], [-w * 0.4, y + su + 0.02], [w * 0.35, y + su + 0.012], [w, y + su - 0.02]], 0.018, 0.5);
  c.restore();
}
