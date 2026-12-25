// nuovi/luoghi.ts — un luogo nuovo composto di pezzi pronti: che cosa c'è per terra, che cosa dietro, i pezzi, chi sta dove, da dove si guarda. Puro.
//
// Chi lo scrive pensa in metri, come su un foglio: x verso la destra di chi guarda, z verso chi guarda, lo zero in mezzo alla scena. La luce viene
// dalle lampade che ha messo, il buio attorno e le ombre vengono da soli: è la grammatica di Monzoro. Il controllo prova che nessuno stia dentro
// un pezzo e che ognuno si veda da almeno un'inquadratura.

import { clamp, lerp } from "../motore/numeri";
import { type Colore, type Maglia, PASSO, PENNELLO, colore, mescola } from "../motore/solido/maglia";
import type { Ripresa } from "../motore/solido/quadro";
import { type V3, giroY, unita } from "../motore/solido/vet";
import type { Dove, Posto, Quadro } from "../copione/catalogo";
import { DOPO_IL_SOLE, TRAMONTO } from "../luoghi/bar_battisti";
import type { Luogo } from "../luoghi/luogo";
import { ACCESO, NERO, SPENTO } from "../luoghi/panchina";
import { ALBEGGIA, MATTINA, fraOre } from "../luoghi/tettoia";
import { nonSiFanno } from "../persone/lettere";
import { type Cosa, Lettore, cosa, semeDi } from "./dati";
import { COLORI } from "./persone";
import { type Dati, type NomePezzo, PEZZI, SFONDI, TERRE, type NomeSfondo, type Tipo, parola } from "./pezzi";

const CAMPI = ["che", "ora", "terra", "sfondo", "scritte", "pezzi", "posti", "inquadrature"] as const;
export const ORE_NUOVE = { sera: "di sera, illuminato dalle lampade che ci metti (ne serve almeno una). Può anche fare giorno", tramonto: "al tramonto, col sole basso da sinistra" } as const;
const [LARGO, DIETRO, DAVANTI] = [12, 11, 5];
interface Pezzo { tipo: Tipo; nome: string; x: number; z: number; giro: number; dati: Pick<Dati, "col" | "testo" | "seme"> }
const nelPezzo = (p: Pezzo, x: number, z: number): readonly [number, number] => { const [c, s] = [Math.cos(p.giro), Math.sin(p.giro)]; const [dx, dz] = [x - p.x, z - p.z]; return [dx * c - dz * s, dx * s + dz * c]; };
const delPezzo = (p: Pezzo, x: number, z: number): readonly [number, number] => { const [c, s] = [Math.cos(p.giro), Math.sin(p.giro)]; return [p.x + x * c + z * s, p.z - x * s + z * c]; };
/** Quanto un punto è dentro l'ingombro di un pezzo, allargato di `attorno` (metri, 0 se è fuori). */
function dentro(p: Pezzo, x: number, z: number, attorno: number): number {
  const { w, d, z: zc = 0 } = p.tipo.ingombro;
  if (!w) return 0;
  const [a, b] = nelPezzo(p, x, z);
  return Math.max(0, Math.min(w / 2 + attorno - Math.abs(a), d / 2 + attorno - Math.abs(b - zc)));
}
/** Da `da` a `a` c'è di mezzo il pezzo? */
function copre(p: Pezzo, da: V3, a: V3): boolean {
  for (let i = 1; i < 40; i++) { const u = i / 40; if (lerp(da[1], a[1], u) < p.tipo.ingombro.h && dentro(p, lerp(da[0], a[0], u), lerp(da[2], a[2], u), 0) > 0.02) return true; }
  return false;
}

export function luogo(L: Lettore, nome: string, x: unknown, dove: string): Dove {
  const vuoto: Dove = { che: "", luogo: { disegna: () => {}, acceso: ACCESO, spento: SPENTO }, posti: {}, quadri: {}, fronte: [0, 1], arrivo: null };
  if (!cosa(x)) { L.no(dove, "dev'essere un oggetto. Chiedi `come_si_crea` per il modulo."); return vuoto; }
  L.campi(x, CAMPI, dove);
  const che = L.testo(x.che, 8, 240, `${dove}, che`, "in una riga, che posto è");
  const ora = L.nome(x.ora, Object.keys(ORE_NUOVE) as (keyof typeof ORE_NUOVE)[], `${dove}, ora`, "sera");
  const terra = TERRE[L.nome(x.terra, Object.keys(TERRE) as (keyof typeof TERRE)[], `${dove}, terra`, "asfalto")];
  const fondo = SFONDI[L.nome(x.sfondo, Object.keys(SFONDI) as NomeSfondo[], `${dove}, sfondo`, "case")];
  const muro = "scrive" in fondo;
  const lista = (k: string, quanti: number): Cosa[] => {
    const y = x[k];
    if (y === undefined) return [];
    if (!Array.isArray(y) || y.length > quanti) { L.no(`${dove}, ${k}`, `è un elenco, al massimo ${quanti}.`); return []; }
    return y.filter((v, i): v is Cosa => cosa(v) || (L.no(`${dove}, ${k} ${i + 1}`, "dev'essere un oggetto."), false));
  };
  const tinta = (y: unknown, d: string): Colore | undefined => (y === undefined ? undefined : colore(COLORI[L.nome(y, Object.keys(COLORI) as (keyof typeof COLORI)[], d)]));
  const parola_ = (y: unknown, quante: number, d: string): string => { const t = L.testo(y, 1, quante, d, "la parola che ci va scritta").toUpperCase(); const M = nonSiFanno(t); if (M.length) L.no(d, `non sappiamo disegnare ${M.map((c) => `«${c}»`).join(" ")}: solo lettere e numeri.`); return M.length ? "" : t; };
  const metri = (y: unknown, a: number, b: number, d: string, se?: number) => { if (y === undefined && se === undefined) L.no(d, "manca: è in metri."); return L.numero(y, a, b, d, se ?? 0, "metri"); };
  const gradi = (y: unknown, d: string) => (L.numero(y, -180, 180, d, 0, "gradi: 0 verso chi guarda, 90 verso la destra del quadro") * Math.PI) / 180;

  // le scritte sul muro
  const scritte = lista("scritte", 4).map((s, i) => {
    const d = `${dove}, scritte ${i + 1}`;
    L.campi(s, ["testo", "x", "alta", "da_terra", "colore"], d);
    return { testo: parola_(s.testo, 24, `${d}, testo`), x: metri(s.x, -10, 10, `${d}, x`, 0), alta: metri(s.alta, 0.15, 1.2, `${d}, alta`, 0.4), y: metri(s.da_terra, 0.3, 4, `${d}, da_terra`, 1.5), col: tinta(s.colore, `${d}, colore`) ?? colore(COLORI.blu_notte) };
  });
  if (scritte.length && !muro) L.no(`${dove}, scritte`, `si scrive solo su un muro: serve "sfondo" fra ${Object.entries(SFONDI).filter(([, f]) => "scrive" in f).map(([k]) => k).join(", ")}. Se no usa un pezzo «insegna» o «cartello».`);

  // i pezzi
  const contati = new Map<string, number>();
  const pezzi = lista("pezzi", 40).map((p, i): Pezzo => {
    const d = `${dove}, pezzi ${i + 1}`;
    const quale = L.nome(p.cosa, Object.keys(PEZZI) as NomePezzo[], `${d}, cosa`);
    const tipo: Tipo = PEZZI[quale];
    L.campi(p, ["cosa", "x", "z", "gira", ...(tipo.colore ? ["colore"] : []), ...(tipo.testo ? ["testo"] : [])], `${d} (${quale})`);
    const n = (contati.get(quale) ?? 0) + 1;
    contati.set(quale, n);
    return {
      tipo, nome: n > 1 ? `${quale}${n}` : quale, x: metri(p.x, -LARGO, LARGO, `${d}, x`), z: metri(p.z, -DIETRO, DAVANTI, `${d}, z`), giro: gradi(p.gira, `${d}, gira`),
      dati: { seme: 5 + i * 7 + (semeDi(nome) % 50), col: tipo.colore ? tinta(p.colore, `${d}, colore`) : undefined, testo: tipo.testo ? parola_(p.testo, 12, `${d}, testo`) : undefined },
    };
  });
  for (const [i, p] of pezzi.entries()) if (muro && p.z - p.tipo.ingombro.d / 2 < fondo.z - 0.05) L.no(`${dove}, pezzi ${i + 1} (${p.nome})`, `finisce dentro il muro, che sta a z ${fondo.z}: portalo più avanti.`);
  const lampade = pezzi.filter((p) => p.tipo.luce);
  if (ora === "sera" && !lampade.length) L.no(`${dove}, pezzi`, `di sera serve almeno una luce, se no non si vede niente. Fanno luce: ${Object.entries(PEZZI).filter(([, t]) => "luce" in t).map(([k]) => k).join(", ")}.`);

  // chi sta dove: i posti a sedere li danno i pezzi, quelli in piedi si scrivono
  const posti: Record<string, Posto> = {};
  for (const p of pezzi) for (const [k, s] of Object.entries(p.tipo.siede ?? {})) { const [a, b] = delPezzo(p, s.x, s.z); posti[k ? `${p.nome}_${k}` : p.nome] = { x: a, z: b, yaw: p.giro, seduta: s.seduta, che: `seduto: ${p.nome}${k ? `, ${k}` : ""}` }; }
  if (x.posti !== undefined && !cosa(x.posti)) L.no(`${dove}, posti`, "è un oggetto: { \"accanto_al_palo\": { \"x\": 1, \"z\": 0.5, \"gira\": -30 } }.");
  for (const [k, v] of Object.entries(cosa(x.posti) ? x.posti : {}).slice(0, 12)) {
    const d = `${dove}, posti, ${k.slice(0, 30)}`;
    if (!/^[a-z][a-z0-9_]{1,30}$/.test(k)) { L.no(d, "il nome si scrive minuscolo, senza accenti né spazi."); continue; }
    if (k in posti) { L.no(d, "è già il nome di un posto a sedere: scegline un altro."); continue; }
    if (!cosa(v)) { L.no(d, "si scrive { \"x\": 1, \"z\": 0.5, \"gira\": -30 }."); continue; }
    L.campi(v, ["x", "z", "gira", "che", "bici"], d);
    const P: Posto = { x: metri(v.x, -6, 6, `${d}, x`), z: metri(v.z, -8, 3.5, `${d}, z`), yaw: gradi(v.gira, `${d}, gira`), che: v.che === undefined ? "in piedi" : L.testo(v.che, 3, 120, `${d}, che`, "dov'è"), ...(v.bici === true ? { bici: true as const } : {}) };
    for (const p of pezzi) { const q = dentro(p, P.x, P.z, P.bici ? 0.35 : 0.2); if (q > 0.02 && p.tipo.ingombro.h > 0.15) L.no(d, `sta dentro «${p.nome}» di ${Math.ceil(q * 100)} centimetri: spostalo.`); }
    if (muro && P.z < fondo.z + 0.35) L.no(d, `è dentro il muro, che sta a z ${fondo.z}: portalo più avanti.`);
    for (const [k2, P2] of Object.entries(posti)) if (Math.hypot(P.x - P2.x, P.z - P2.z) < 0.45) L.no(d, `è addosso al posto «${k2}»: fra due persone ci vuole mezzo metro.`);
    posti[k] = P;
  }
  const dove_ = Object.values(posti);
  if (!dove_.length) { L.no(`${dove}, posti`, "non c'è nessun posto dove stare: aggiungi una panca, una sedia, o dei `posti` in piedi."); return vuoto; }
  const [x0, x1] = [Math.min(...dove_.map((p) => p.x)), Math.max(...dove_.map((p) => p.x))];
  const centro: V3 = [(x0 + x1) / 2, 0, dove_.reduce((s, p) => s + p.z, 0) / dove_.length];

  // da dove si vede
  const inquadra = (d: string, [gx, gz]: readonly [number, number], largo: number, da: number, alta: number | undefined, detto: string): Quadro => {
    const mezza = (largo * 9) / 32;
    const apre = largo > 3.4 ? 0.268 : 0.17;
    const l = mezza / apre;
    const y = alta ?? (largo > 3.4 ? Math.max(1.05, mezza * 0.72) : 1.15);
    const ripresa: Ripresa = { da: [gx + Math.sin(da) * l, y + 0.12, gz + Math.cos(da) * l], a: [gx, y, gz], apre };
    for (const p of pezzi) if (p.tipo.ingombro.h > y - 0.3 && dentro(p, ripresa.da[0], ripresa.da[2], 0.25) > 0) L.no(d, `la camera finisce dentro «${p.nome}»: cambia "da" o "largo".`);
    if (ripresa.da[2] < fondo.z + 0.3 && fondo.z > -12) L.no(d, "la camera finisce dietro il fondo: di lì non si vede niente. Cambia \"da\".");
    return { ripresa, che: detto, ombre: { attorno: [gx, 0.9, gz], raggio: clamp(largo * 0.55, 1.8, 6) } };
  };
  const quadri: Record<string, Quadro> = {};
  if (x.inquadrature !== undefined && !cosa(x.inquadrature)) L.no(`${dove}, inquadrature`, "è un oggetto: { \"largo\": { \"guarda\": [0, 0], \"largo\": 7 } }.");
  for (const [k, v] of Object.entries(cosa(x.inquadrature) ? x.inquadrature : {}).slice(0, 8)) {
    const d = `${dove}, inquadrature, ${k.slice(0, 30)}`;
    if (!/^[a-z][a-z0-9_]{1,30}$/.test(k)) { L.no(d, "il nome si scrive minuscolo, senza accenti né spazi."); continue; }
    if (!cosa(v)) { L.no(d, "si scrive { \"guarda\": [0, 0], \"largo\": 7 }."); continue; }
    L.campi(v, ["guarda", "largo", "da", "alta", "che"], d);
    const g = v.guarda;
    if (!Array.isArray(g) || g.length !== 2 || !g.every((n) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 12)) { L.no(`${d}, guarda`, "è il punto che sta in mezzo al quadro: [x, z], in metri."); continue; }
    quadri[k] = inquadra(d, [g[0], g[1]], metri(v.largo, 1.6, 14, `${d}, largo`, 7), gradi(v.da, `${d}, da`), v.alta === undefined ? undefined : metri(v.alta, 0.3, 3, `${d}, alta`), v.che === undefined ? "inquadratura del posto" : L.testo(v.che, 3, 120, `${d}, che`, "che cosa si vede"));
  }
  if (!Object.keys(quadri).length) quadri.largo = inquadra(`${dove}, inquadrature`, [centro[0], centro[2]], Math.max(6, x1 - x0 + 3.6), 0, undefined, "tutto il posto e chi c'è");
  for (const [k, p] of Object.entries(posti)) {
    const testa: V3 = [p.x, p.seduta ? 1.2 : 1.6, p.z];
    const davanti = Object.values(quadri).map(({ ripresa: r }) => pezzi.find((q) => q.nome !== k && !k.startsWith(`${q.nome}_`) && copre(q, r.da, testa)));
    if (davanti.every(Boolean)) L.no(`${dove}, posti, ${k}`, `la faccia di chi sta qui non si vede mai: davanti c'è «${davanti[0]!.nome}». Sposta il pezzo o il posto, o aggiungi un'inquadratura da un'altra parte.`);
  }

  // la luce: viene dalla lampada più vicina a chi parla, ma sempre un po' da davanti, che le facce si vedano
  const luci = lampade.map((p) => { const l = p.tipo.luce!; const [a, b] = delPezzo(p, l.dove[0], l.dove[2]); return { dove: [a, l.dove[1], b] as V3, colore: l.colore, raggio: l.raggio }; }).sort((a, b) => Math.hypot(a.dove[0] - centro[0], a.dove[2] - centro[2]) - Math.hypot(b.dove[0] - centro[0], b.dove[2] - centro[2]));
  const prima = luci[0]?.dove ?? [-1.5, 3, 1];
  const sole = unita([clamp((prima[0] - centro[0]) / 6, -0.55, 0.55), 0.66, 0.76]);
  const buio = (m: Maglia, da: number, quanto: number) => {
    for (let i = da; i < m.nv; i++) {
      const q = i * PASSO;
      if (m.v[q + 12] === PENNELLO.luce) continue;
      const [px, pz] = [m.v[q], m.v[q + 2]];
      const d = Math.min(Math.hypot(px - centro[0], (pz - centro[2]) * 1.15) - 1.6, ...luci.map((l) => Math.hypot(px - l.dove[0], pz - l.dove[2]) - 0.35 * l.raggio * (0.4 + 0.6 * Math.max(...l.colore))));
      const k = clamp(d / 7) ** 0.75 * quanto;
      for (let j = 0; j < 3; j++) m.v[q + 9 + j] = lerp(m.v[q + 9 + j], NERO[j], k);
    }
  };
  const disegna = (chiaro: boolean) => (m: Maglia, acceso: boolean) => {
    let da = m.nv;
    m.foglio(150, 110, (u, v) => [lerp(-18, 18, u), 0, lerp(-14, 8, 1 - v)], { con: terra.con, id: 0, col: (u, v) => { const [a, b] = [lerp(-18, 18, u), lerp(-14, 8, 1 - v)]; return mescola(terra.col, [0.12, 0.11, 0.12], 0.14 + 0.12 * Math.sin(a * 1.3 + Math.sin(b * 0.9)) * Math.sin(b * 1.1)); } }, { riposo: (u, v) => [u * 36, v * 22, 0] });
    if ("lastra" in terra && terra.lastra > 1) for (let i = -9; i <= 9; i++) { m.scatola([i * terra.lastra, 0.001, -3], [0.018, 0.003, 18], { con: "liscio", id: 0, col: mescola(terra.col, NERO, 0.55) }, 30); if (i > -6 && i < 6) m.scatola([0, 0.001, i * terra.lastra - 1], [27, 0.003, 0.018], { con: "liscio", id: 0, col: mescola(terra.col, NERO, 0.55) }, 40); }
    for (const p of pezzi) m.dove([p.x, 0, p.z], giroY(p.giro), () => p.tipo.disegna(m, { ...p.dati, acceso, giorno: chiaro }));
    if (!chiaro) buio(m, da, 0.96);
    m.foglio(1, 1, (u, v) => [lerp(-90, 90, u), -0.02, lerp(60, -90, v)], { con: "liscio", id: 0, col: chiaro ? mescola(terra.col, [0.5, 0.5, 0.46], 0.4) : NERO });
    da = m.nv;
    fondo.disegna(m, { giorno: chiaro, acceso, seme: 11 + (semeDi(nome) % 200) });
    for (const s of scritte) parola(m, s.testo, [s.x, s.y, fondo.z + ("scrive" in fondo ? fondo.scrive : 0)], s.alta, 9, 0.08, s.col, "liscio", 0, 0.3);
    if (!chiaro && muro) buio(m, da, 0.9);
  };
  const tramonto = ora === "tramonto";
  const Q: Luogo = {
    disegna: disegna(tramonto), acceso: tramonto ? TRAMONTO : { ...ACCESO, sole }, spento: tramonto ? DOPO_IL_SOLE : { ...SPENTO, sole },
    ...(tramonto ? {} : { giorno: { disegna: disegna(true), ora: (k: number) => fraOre(ALBEGGIA, MATTINA, k) } }),
    lumi: (_t, acceso) => (acceso && !tramonto ? luci.slice(0, 4) : []),
    ombre: { attorno: [centro[0], 0.9, centro[2]], raggio: 4 },
  };
  return { che, luogo: Q, posti, quadri, fronte: [0, 1], arrivo: null };
}
