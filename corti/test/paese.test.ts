// La discesa su Monzoro: un dato solo cambia l'arrivo, e la camera non entra mai in una casa.
import { describe, expect, it } from "vitest";
import { dentroCasa, lampioni } from "../luoghi/paese";
import { FABBRICHE, LUOGHI } from "../luoghi/pianta";
import { TEMPI, aria, camera, luogo } from "../scene/discesa";

describe("Monzoro dall'alto", () => {
  const nomi = Object.keys(LUOGHI);
  it.each([...nomi, "60,150", "200,300"])("scende su «%s» senza toccare i tetti", (n) => expect(aria(luogo(n))).toBeGreaterThan(2));
  it.each(nomi.filter((n) => n !== "bar"))("«%s» è all'aperto", (n) => expect(FABBRICHE.some((f) => dentroCasa(f, luogo(n).dove[0], luogo(n).dove[1]))).toBe(false));
  it("parte uguale per tutti e arriva dove si chiede", () => {
    const [a, b] = [camera(luogo("panchina"), 0), camera(luogo("60,150"), 0)];
    a.occhio.forEach((x, i) => expect(x).toBeCloseTo(b.occhio[i], 3));
    for (const n of nomi) { const { occhio, lontano } = camera(luogo(n), TEMPI.dura); expect(Math.hypot(occhio[0] - luogo(n).dove[0], occhio[2] - luogo(n).dove[1])).toBeLessThanOrEqual(lontano + 1e-6); }
  });
  it("si avvicina sempre, e da ferma sta ferma", () => {
    for (let t = 0; t < TEMPI.ferma; t += 0.1) expect(camera(luogo(""), t + 0.1).lontano).toBeLessThanOrEqual(camera(luogo(""), t).lontano + 1e-6);
    expect(camera(luogo(""), TEMPI.ferma)).toEqual(camera(luogo(""), TEMPI.dura));
  });
  it("un luogo che non c'è lo dice", () => expect(() => luogo("osteria")).toThrow(/non è un luogo/));
  it("i lampioni stanno fuori dalle case", () => { for (const l of lampioni()) expect(FABBRICHE.some((f) => dentroCasa(f, l.x, l.z))).toBe(false); });
});
