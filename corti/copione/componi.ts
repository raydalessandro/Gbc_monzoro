// copione/componi.ts — dal copione alle scene: calcola i tempi dal testo, e mette da solo quello che chi scrive non ha detto. Puro.
//
// Quello che fa da solo: chi parla si gira verso chi ha parlato prima; chi ascolta lo segue con gli occhi e un po' con la testa, ognuno a modo suo
// e in ritardo; illpolli fa le tre dita; il gallo si pavoneggia. Tutto quello che c'è scritto nel copione vince.

import { clamp, dado } from "../motore/numeri";
import type { Gesto } from "../motore/solido/persona/gesti";
import type { Ripresa } from "../motore/solido/quadro";
import { type V3, gira, giroY, piu } from "../motore/solido/vet";
import { GALLO, type PosaGallo, gallo } from "../bestie/gallo";
import { type Sonno, type Tappa, becco, recita } from "../bestie/gallo_recita";
import { BICI, bici } from "../cose/bici";
import { type Battuta, pose } from "../grammatica";
import type { Ombre } from "../luoghi/luogo";
import { cammino } from "../movimenti/cammina";
import { inBici, pedala } from "../movimenti/pedala";
import { RIPRESE as DELLA_CICLABILE } from "../luoghi/ciclabile";
import { TEMPI } from "../scene/discesa";
import type { Attore, Comparsa, Scena } from "../scene/palco";
import { conNuovi } from "../nuovi/insieme";
import { quandoSiMuove } from "../nuovi/movimenti";
import { type Catalogo, FACCE, type NomeFaccia, type NomeGesto, type Posto } from "./catalogo";
import type { Azione, Copione, Momento, ScenaScritta } from "./formato";
import { bastaPer, type Rumore, camminano, PARTE, rumori, via as laVia } from "./cammino";
import { type Base, type Fatto, MIEI, dovHaLaTesta, recitano, sta } from "./stare";
import { CONTINUA, DOPO, PRIMA, RISPONDE, quantoDura } from "./tempi";

// ------------------------------------------------------------------ i tempi --
/** Quanto ci mette a fare giorno (secondi). */
const ALBA = 8;

export interface Riga { t: number; dura: number; chi: string; testo: string; momento: number; voce?: Momento["voce"] }
export interface Pezzo { /** i movimenti scritti coi dati: quando arriva ogni posa, per farla vedere nelle prove */ pose?: readonly { t: number; testo: string }[]; da: number; dura: number; apertura?: { arriva: string; titolo: string }; scena?: Scena; luogo?: string; rumori?: readonly Rumore[]; righe: readonly Riga[]; /** da quando a quando dura ogni momento, dal principio della scena */ momenti: readonly (readonly [number, number])[] }
export interface Corto { titolo: string; dura: number; pezzi: readonly Pezzo[] }

// ------------------------------------------------------------------ chi sta dove --
interface InScena { chi: string; P: Posto; base?: Base; /** l'altezza a cui sta */ y: number; /** il centro della testa, nel mondo */ testa: V3; lattina: boolean }
/** Sulla panca il gallo sta sulle assi; da fermo guarda un po' di lato, che di faccia si vede solo il petto. */
const DI_LATO = 0.28;
const angolo = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function chiCe(s: ScenaScritta, { chi: CHI, luoghi: LUOGHI }: Catalogo): InScena[] {
  const L = LUOGHI[s.luogo];
  return s.in_scena.map(({ chi, posto, tiene }) => {
    const P = L.posti[posto];
    const suolo = L.luogo.quota?.(P.x, P.z) ?? 0;
    const lattina = tiene === "lattina";
    const persona = CHI[chi];
    if (L.si_va) return { chi, P, y: 0, lattina: false, testa: [P.x, chi === "gallo" ? 0.53 : P.bici ? 1.6 : persona.P!.misure.alto * 0.9, P.z] as V3, ...(persona.P ? { base: sta(persona.P, "in_piedi", false) } : {}) };
    if (!persona.P) { const y = P.seduta !== undefined ? P.seduta - 0.017 : suolo; return { chi, P, y, lattina, testa: [P.x, y + (chi === "gallo" ? 0.53 : 0.8), P.z] as V3 }; }
    const base = sta(persona.P, P.bici ? "in_sella" : P.seduta !== undefined ? { seduta: P.seduta } : "in_piedi", lattina);
    return { chi, P, base, lattina, y: P.seduta !== undefined ? 0 : suolo, testa: piu([P.x, P.seduta !== undefined ? 0 : suolo, P.z], gira(giroY(P.yaw), dovHaLaTesta(persona.P, base))) };
  });
}

// ------------------------------------------------------------------ da dove si vede --
/** Il quadro stretto attorno a chi si nomina: di fronte, dalla parte da cui il luogo si guarda. `mezza` è mezza altezza del quadro, in metri. */
export function stringi(quale: string, chi: readonly InScena[], fronte: readonly [number, number]): { ripresa: Ripresa; ombre: Ombre } {
  const [modo, nomi] = quale.split(":");
  const X = nomi.split("+").map((n) => chi.find((c) => c.chi === n.trim())!);
  const lato: V3 = [fronte[1], 0, -fronte[0]];
  const u = (p: V3) => p[0] * lato[0] + p[2] * lato[2];
  const [a, b] = [Math.min(...X.map((c) => u(c.testa))), Math.max(...X.map((c) => u(c.testa)))];
  const alto = Math.max(...X.map((c) => c.testa[1]));
  const basso = Math.min(...X.map((c) => c.testa[1]));
  const bestia = X.length === 1 && X[0].chi === "gallo";
  let mezza = modo === "primo" ? (bestia ? 0.245 : 0.3) : bestia ? 0.4 : 0.5;
  if (modo === "insieme") mezza = Math.max(0.5, ((b - a) / 2 + 0.42) * (9 / 16), (alto - basso) / 2 + 0.34);
  const giu = modo === "primo" ? (bestia ? 0.03 : 0.05) : bestia ? 0.17 : modo === "insieme" ? Math.max(0.12, (alto - basso) / 2) : 0.2;
  const c = X.reduce<V3>((s, x) => piu(s, [x.testa[0] / X.length, 0, x.testa[2] / X.length]), [0, 0, 0]);
  // chi sta accanto non deve entrare a metà faccia: ci si sposta dall'altra parte, di poco
  const largo = mezza * (16 / 9);
  const accanto = chi.filter((x) => x.base && !X.includes(x)).map((x) => u(x.testa) - (a + b) / 2).filter((d) => Math.abs(d) < largo + 0.3);
  const [sin, des] = [accanto.some((d) => d < 0), accanto.some((d) => d > 0)];
  const scosta = sin === des ? 0 : (sin ? 1 : -1) * 0.34 * mezza;
  const sposta = (a + b) / 2 + scosta - u(c);
  const qui: V3 = [c[0] + lato[0] * sposta, alto - giu, c[2] + lato[2] * sposta];
  const lontano = 3.6;
  return {
    ripresa: { da: [qui[0] + fronte[0] * lontano, qui[1] + 0.12, qui[2] + fronte[1] * lontano], a: qui, apre: mezza / lontano },
    ombre: { attorno: [qui[0], qui[1] - 0.3, qui[2]], raggio: Math.max(1.6, mezza * 3) },
  };
}

// ------------------------------------------------------------------ una scena --
/** Quanto uno ci va con la testa (il resto lo fanno gli occhi), e dopo quanto si accorge che qualcuno parla. */
const CON_CALMA = { testa: 0.5, tardi: 0.5 };
interface Mira { t: number; yaw: number; pitch: number; occhi: readonly [number, number] }

/** `daDove`: dove si cammina, il punto della strada da cui partono (metri). */
export function componiScena(s: ScenaScritta, seme: number, K: Catalogo, daDove = 0): { /** dove si cammina, dove sono arrivati */ arrivano?: number; rumori?: Rumore[]; scena: Scena; pose: { t: number; testo: string }[]; dura: number; righe: Riga[]; momenti: (readonly [number, number])[] } {
  const { chi: CHI, luoghi: LUOGHI, gesti: GESTI } = K;
  const L = LUOGHI[s.luogo];
  const qui = chiCe(s, K);
  const segue = (c: string) => CHI[c].segue ?? CON_CALMA;
  const r = dado(seme * 37 + 11);
  const con = (c: string) => qui.find((x) => x.chi === c)!;
  const id = (c: string) => (c === "gallo" ? GALLO.id : CHI[c].P?.id ?? c);

  const battute: Battuta[] = [];
  const pose_: { t: number; testo: string }[] = [];
  const righe: Riga[] = [];
  const momenti: (readonly [number, number])[] = [];
  const mire = new Map<string, Mira[]>(qui.map((c) => [c.chi, []]));
  const facce = new Map<string, [number, NomeFaccia][]>(qui.map((c) => [c.chi, [[0, "neutra"]]]));
  const fatti = new Map<string, Fatto[]>(qui.map((c) => [c.chi, []]));
  const gesti = new Map<string, Gesto[]>(qui.map((c) => [c.chi, []]));
  const sospese = new Map<string, { da: number; cade: number }>();
  const tappe: Tappa[] = [[0, { yaw: -0.2 }]];
  const passi: [number, { yaw: number }][] = [];
  const fermo: [number, number][] = [];
  const sonni: Sonno[] = [];
  const soste: { da: number; a: number }[] = [];
  /** chi guarda qualcosa perché c'è scritto: resta così finché non gli si dice altro */
  const fissi = new Set<string>();
  const ultimo = new Map<string, string>();
  const quadro = (q: string): { ripresa: Ripresa; ombre?: Ombre } => (q.startsWith("da_solo:") ? { ripresa: DELLA_CICLABILE.restaSolo as Ripresa, ombre: { attorno: [0, 0.8, 4.5], raggio: 7 } } : q.includes(":") ? stringi(q, qui, L.fronte) : L.quadri[q]);
  const stacchi: [number, string][] = [[0, s.inquadra ?? Object.keys(L.quadri)[0]]];

  /** Verso che cosa: gli angoli rispetto a come è seduto. */
  const verso = (c: InScena, cosa: string): [number, number] => {
    if (cosa === "davanti") return [clamp(angolo(Math.atan2(L.fronte[0], L.fronte[1]) - c.P.yaw), -0.7, 0.7), 0];
    if (cosa === "terra") return [0.1, 0.42];
    if (cosa === "cielo") return [0.05, -0.42];
    // il lato di chi guarda, anche dove la camera non guarda da z
    if (cosa === "sinistra" || cosa === "destra") { const k = cosa === "destra" ? 1 : -1; return [clamp(angolo(Math.atan2(L.fronte[0] * 0.5 + k * L.fronte[1], L.fronte[1] * 0.5 - k * L.fronte[0]) - c.P.yaw), -1.3, 1.3), 0]; }
    const d = con(cosa).testa;
    const [x, y, z] = [d[0] - c.testa[0], d[1] - c.testa[1], d[2] - c.testa[2]];
    return [clamp(angolo(Math.atan2(x, z) - c.P.yaw), -1.5, 1.5), clamp(-Math.atan2(y, Math.hypot(x, z)), -0.5, 0.5)];
  };
  /** quanto guarda in su o in giù il gallo: resta anche mentre si pavoneggia */
  let muso = 0;
  const guarda = (chi: string, cosa: string, t: number, quanto = 1) => {
    if (ultimo.get(chi) === cosa) return;
    ultimo.set(chi, cosa);
    const c = con(chi);
    const [a, p] = verso(c, cosa);
    const k = clamp(segue(chi).testa * quanto, 0, 1);
    const [yaw, pitch] = [clamp(a * k, -0.78, 0.78), p * Math.max(k, 0.4)];
    if (chi === "gallo") { muso = cosa === "terra" ? 0.5 : cosa === "cielo" ? -0.6 : p * 0.5; tappe.push([t, { ...tappe[tappe.length - 1][1], yaw: clamp(a - DI_LATO, -0.95, 0.95), pitch: muso }]); }
    else mire.get(chi)!.push({ t, yaw, pitch, occhi: [clamp((a - yaw) / 0.6, -0.85, 0.85), clamp((p - pitch) / 0.4 + (cosa === "cielo" ? -0.5 : cosa === "terra" ? 0.5 : 0), -0.8, 0.8)] });
  };
  /** Le pose del gallo: quella di prima non torna mai uguale due volte di fila. */
  let giri = Math.floor(r() * 4);
  const pavone = (t: number, yaw: number, di: Partial<PosaGallo> = {}) => { const v = [{ pitch: -0.08, roll: 0 }, { pitch: 0.05, roll: 0.1 }, { pitch: -0.12, roll: -0.08 }, { pitch: 0.02, roll: 0.14 }][giri++ % 4]; tappe.push([t, { corpo: -0.2, gonfia: 0.8, testa: [0, 0.03, -0.012], yaw, ...v, pitch: v.pitch + muso, ...di }]); };
  const fa = (a: Partial<Azione> & { chi: string }, t: number, fine: number) => {
    const { chi, gesto, faccia } = a;
    if (faccia) facce.get(chi)!.push([t, faccia]);
    if (!gesto || gesto === "niente") return;
    const dura = Math.max(0.95, fine - t);
    const testaGallo = () => tappe[tappe.length - 1][1].yaw ?? 0;
    if (chi === "gallo") {
      const [giro, sonno] = [passi[passi.length - 1]?.[1].yaw ?? 0, sonni[sonni.length - 1]];
      const girato = Math.round(giro / Math.PI) % 2 === 1;
      if (gesto === "di_spalle") { if (!girato) passi.push([inizia ? -9 : t, { yaw: giro + Math.PI }]); return; }
      if (gesto === "apre_un_occhio") { if (sonno) sonno.sbircia = t; return; }
      if (gesto === "dorme" || gesto === "si_addormenta") {
        if (sonno && sonno.a === Infinity) return;
        const lento = inizia && gesto === "dorme" ? 0.01 : gesto === "dorme" ? 1.1 : Math.max(2.2, dura);
        sonni.push({ da: inizia && gesto === "dorme" ? -9 : t, a: Infinity, lento });
        tappe.push([t, { yaw: testaGallo() * 0.5 }]);
        return;
      }
      if (gesto === "resta_indietro") { soste.push({ da: t, a: Infinity }); return; }
      if (gesto === "li_raggiunge") { soste[soste.length - 1].a = t; return; }
      if (girato) passi.push([t, { yaw: giro + Math.PI }]);
      if (gesto === "si_rigira") return;
      const y = testaGallo();
      // due gesti di fila con le ali: quello di prima non le richiude più, o si chiuderebbero mentre si riaprono
      if (gesto === "ali_aperte" || gesto === "un_ala" || gesto === "sbatte_ali") for (let i = tappe.length - 1; i > 0; i--) if (tappe[i][0] > t) tappe.splice(i, 1);
      if (gesto === "tronfio") pavone(t, y);
      if (gesto === "ali_aperte") { pavone(t, y, { ali: [0.95, 0.95] }); pavone(fine, y); }
      if (gesto === "un_ala") { pavone(t, y, { ali: [0.85, 0], apre: 0.35 }); pavone(fine, y); }
      if (gesto === "sbatte_ali") { for (let i = 0; i < 4; i++) tappe.push([t + i * 0.28, { corpo: i % 2 ? 0.02 : -0.12, gonfia: 0.5, yaw: y, giu: i % 2 ? 0.02 : 0, ali: i % 2 ? [0.25, 0.25] : [1, 1] }]); pavone(t + 1.15, y); }
      if (gesto === "fermo") { tappe.push([t, { corpo: -0.08, gonfia: 0.35, yaw: y * 0.4, pitch: 0.03, apre: 0.55 }]); fermo.push([t + 0.1, fine]); }
      return;
    }
    if (gesto === "lascia_lattina") return void sospese.set(chi, { da: t, cade: Infinity });
    if (gesto === "lattina_cade") return void sospese.set(chi, { ...sospese.get(chi)!, cade: t });
    const mossa = GESTI[gesto!]?.mossa;
    if (mossa) mossa.pose.reduce((q, p, i) => { pose_.push({ t: t + q + p.in + p.tiene / 2, testo: `${gesto}, posa ${i + 1}` }); return q + p.in + p.tiene; }, 0);
    if (mossa) return void fatti.get(chi)!.push({ fa: gesto!, t, dura: mossa.ripete ? Math.max(dura, mossa.lunga) : mossa.lunga, mossa });
    if (MIEI.includes(gesto as NomeGesto)) return void fatti.get(chi)!.push({ fa: gesto!, t, dura: gesto === "beve" ? Math.max(1.5, fine - t) : gesto === "spalle" ? Math.min(1.3, dura) : dura });
    const c = con(chi);
    const dove = ultimo.get(chi);
    const punto = dove && qui.some((x) => x.chi === dove) ? con(dove).testa : undefined;
    // indica con la mano dalla parte giusta, se ha tutte e due le mani libere
    const mano: 0 | 1 = c.lattina ? 0 : gesto === "indica" && punto ? (verso(c, dove!)[0] >= 0 ? 0 : 1) : 1;
    const avanti: V3 = piu(c.testa, gira(giroY(c.P.yaw), [mano ? -0.3 : 0.3, -0.25, 3]));
    gesti.get(chi)!.push({ t, dura, fa: gesto as Gesto["fa"], con: mano, ...(gesto === "indica" ? { a: punto ? piu(punto, [0, -0.15, 0]) : dove === "cielo" ? piu(c.testa, [0.5, 3, 1]) : avanti } : {}) });
  };

  let t = 0;
  /** siamo nel primo momento: quello che uno fa, lo sta già facendo */
  let inizia = true;
  let alba: Scena["alba"] = s.ora === "giorno" ? { da: -1, dura: 0 } : undefined;
  let parlava: string | null = null;
  let buio = Infinity;
  const tremori: number[] = [];
  for (const [i, m] of s.momenti.entries()) {
    const da = t;
    inizia = i === 0;
    // un movimento muto senza «pausa» si prende il tempo che gli serve
    const serve = m.dice ? 0 : Math.max(0, ...[m, ...(m.mentre ?? [])].map((a) => GESTI[a.gesto ?? "niente"].mossa?.lunga ?? 0));
    const silenzio = m.pausa ?? (serve ? serve + 0.4 : m.dice ? (i === 0 ? PRIMA : parlava === m.chi ? CONTINUA : RISPONDE) : i === 0 ? PRIMA : 0.9);
    const inizio = da + silenzio;
    const dura = m.dice ? m.dura ?? quantoDura(m.chi!, m.dice, m.voce) : 0;
    const fine = inizio + dura;
    // lo stacco sta all'inizio del silenzio: prima si vede chi sta per parlare, poi parla
    if (m.inquadra) { const quando = i === 0 ? 0 : da + Math.min(0.2, silenzio / 2); if (quando === 0) stacchi[0] = [0, m.inquadra]; else stacchi.push([quando, m.inquadra]); }
    const via = Math.max(da + 0.1, m.dice ? inizio - 0.28 : da + 0.15);
    const chiudi = m.dice ? fine + 0.35 : inizio;
    // in un momento muto la luce cambia subito, e il silenzio viene dopo
    const scatta = m.dice ? inizio : da + 0.6;
    if (m.luce === "sfarfalla") tremori.push(scatta);
    if (m.luce === "alba") alba = { da: scatta, dura: ALBA };
    if (m.luce === "spenta") { if (!alba) tremori.push(scatta - 0.5); buio = scatta; }
    const detto = [...(m.chi ? [{ ...m, chi: m.chi }] : []), ...(m.mentre ?? [])];
    for (const a of detto) if (a.guarda) { if (a.guarda === "chi_parla") { fissi.delete(a.chi); if (m.dice && a.chi !== m.chi) guarda(a.chi, m.chi!, via); } else { fissi.add(a.chi); guarda(a.chi, a.guarda, via); } }
    if (m.dice) {
      const chi = m.chi!;
      const primo = parlava !== chi;
      battute.push({ chi: id(chi), t: inizio, dura, testo: m.dice, piano: m.voce === "piano", ...(m.bocca ? { bocca: m.bocca } : {}) });
      righe.push({ t: inizio, dura, chi, testo: m.dice, momento: i, voce: m.voce });
      if (primo) {
        // risponde a chi ha parlato prima; se comincia lui, parla davanti a sé
        if (!fissi.has(chi)) guarda(chi, parlava ?? "davanti", via, 0.8);
        for (const c of qui) if (c.chi !== chi && c.chi !== "bici" && !fissi.has(c.chi)) guarda(c.chi, chi, inizio + segue(c.chi).tardi * (0.8 + 0.5 * r()));
      }
      // se dormiva, parlare lo sveglia
      if (chi === "gallo" && m.gesto !== "si_addormenta") { const s = sonni[sonni.length - 1]; if (s && s.a === Infinity) s.a = via; }
      if (chi === "gallo" && (!m.gesto || m.gesto === "di_spalle")) pavone(via, tappe[tappe.length - 1][1].yaw ?? 0);
      if (chi === "illpolli" && !m.gesto && primo && !con(chi).P.bici) fa({ chi, gesto: "tre_dita" }, via, chiudi);
      parlava = chi;
    }
    for (const a of detto) fa(a, via, chiudi);
    momenti.push([da, fine]);
    t = fine;
  }
  const dura = t + DOPO;
  for (const f of fermo) if (f[1] >= t - 0.4) f[1] = dura;

  // un gesto del gallo sveglia anche senza parole
  for (const m of [...sonni]) { const x = tappe.find(([y]) => y > m.da + 0.05 && m.a === Infinity); if (x) m.a = x[0]; }
  const g = qui.find((c) => c.chi === "gallo");
  const va = L.si_va ? laVia(daDove, dura, g ? { avanti: g.P.z, lato: g.P.x } : null, soste) : null;
  const attori: Attore[] = qui.filter((c) => c.base).map((c, i): Attore => {
    const P = CHI[c.chi].P!;
    const B = c.base!;
    const q = dado(seme * 7 + i * 13);
    const M = [{ t: -9, yaw: 0, pitch: 0, occhi: [0, 0.05] as const }, ...mire.get(c.chi)!].sort((a, b) => a.t - b.t);
    const K = M.map((m) => [m.t, { yaw: B.testa.yaw + m.yaw, pitch: B.testa.pitch + m.pitch, roll: B.testa.roll + (q() - 0.5) * 0.12 }] as const);
    // mentre parla la testa accompagna: un cenno all'inizio di ogni battuta
    const cenni = battute.filter((b) => b.chi === P.id);
    const testa = (x: number) => {
      const p = pose(K, x);
      const b = cenni.find((y) => x >= y.t - 0.28 && x < y.t + y.dura + 0.6);
      const e = b ? Math.min(1, Math.max(0, (x - b.t + 0.28) / 0.5)) * Math.min(1, Math.max(0, (b.t + b.dura + 0.6 - x) / 0.6)) : 0;
      return { ...p, pitch: p.pitch - 0.05 * e * e * (3 - 2 * e) };
    };
    const F = facce.get(c.chi)!;
    const riposo = CHI[c.chi].riposo ?? 0.04;
    const Q = F.map(([x, n]) => { const f: { che: string; sorriso?: number; ciglio?: readonly [number, number]; cruccio?: number; chiuso?: number } = FACCE[n]; return [x, { sorriso: f.sorriso ?? riposo, a: f.ciglio?.[0] ?? 0, b: f.ciglio?.[1] ?? 0, cruccio: f.cruccio ?? 0, chiuso: f.chiuso ?? 0 }] as const; });
    const T = (x: number) => { const p = testa(x); return { yaw: p.yaw - B.testa.yaw, pitch: p.pitch - B.testa.pitch }; };
    const sella = va && c.P.bici ? pedala(va.S, c.P.z, c.P.x) : null;
    const come: Pick<Attore, "posa" | "cammino" | "dove"> = !va ? { posa: recitano(P, B, fatti.get(c.chi)!, c.lattina, testa) }
      : sella ? { posa: (x) => inBici(sella(x), T(x)), dove: (x) => sella(x).dove }
      : { posa: camminano(P, fatti.get(c.chi)!, T), cammino: cammino(P, va.S, PARTE, c.P.z, c.P.x) };
    return {
      P, x: c.P.x, z: c.P.z, yaw: c.P.yaw, ...come, seme: CHI[c.chi].seme ?? 9 + i,
      gesti: gesti.get(c.chi)!, lattina: c.lattina ? 1 : undefined, sospesa: sospese.get(c.chi),
      viso: (x) => {
        const f = pose(Q, x);
        const m = [...M].reverse().find((k) => k.t <= x) ?? M[0];
        const parla = c.chi === "illpolli" && cenni.some((b) => x >= b.t - 0.2 && x < b.t + b.dura + 0.3) ? 0.35 : 0;
        return { sorriso: f.sorriso, ciglio: [f.a + parla, f.b + parla * 0.4], cruccio: f.cruccio, chiuso: clamp(f.chiuso), gx: m.occhi[0], gy: m.occhi[1] };
      },
    };
  });
  const comparse: Comparsa[] = [];
  let mosseGallo: number[] = [];
  if (g) {
    const vivo = recita({ chi: GALLO.id, battute, seme: seme + 12, dura, tappe: [...tappe].sort((a, b) => a[0] - b[0]), passi, fermo, sonni });
    const apre = becco(battute, GALLO.id);
    mosseGallo = vivo.mosse;
    if (va) comparse.push({ id: GALLO.id, x: 0, dove: va.Z!.dove, disegna: (m, x) => { gallo(m, { ...va.Z!.posa(x, vivo.posa(x)), bocca: apre(x) }); return [[0, 0, 0.02, 0.09]]; } });
    else comparse.push({
      id: GALLO.id, x: g.P.x, y: g.y, z: g.P.z, yaw: g.P.yaw + DI_LATO,
      disegna: (m, x) => { const d = vivo.dove(x); m.dove([d.x, 0, d.z], giroY(d.yaw), () => gallo(m, { ...vivo.posa(x), bocca: apre(x) })); return [[d.x, 0, d.z + 0.02, 0.08]]; },
    });
  }
  for (const c of qui) {
    if (c.chi !== "bici" && !c.P.bici) continue;
    const sella = c.chi !== "bici";
    if (va) { const q = pedala(va.S, c.P.z, c.P.x); comparse.push({ x: 0, dove: (x) => q(x).dove, disegna: (m, x) => { bici(m, q(x).bici); return [[0, 0, 0.57, 0.14], [0, 0, -0.55, 0.14]]; } }); continue; }
    comparse.push({ x: c.P.x, y: c.y, z: c.P.z, yaw: c.P.yaw, disegna: (m) => { bici(m, sella ? { sterzo: 0.06, pende: BICI.pende } : { cavalletto: true, sterzo: 0.25 }); return [[0, 0, 0.57, 0.14], [0, 0, -0.55, 0.14]]; } });
  }
  const inizi = [...mire.values()].flatMap((M) => M.map((m) => m.t));
  const facceMosse = [...facce.values()].flatMap((F) => F.slice(1).map(([x]) => x));
  const manoMosse = [...fatti.values(), ...gesti.values()].flatMap((F) => F.flatMap((f) => [f.t, f.t + f.dura, ...("mossa" in f && f.mossa ? quandoSiMuove(f.mossa, f.dura).map((x) => f.t + x) : [])]));
  return {
    dura, righe, momenti, pose: pose_, arrivano: va?.finisce,
    rumori: va ? rumori(va, qui.filter((c) => c.base).map((c) => ({ P: CHI[c.chi].P!, avanti: c.P.z, lato: c.P.x, bici: !!c.P.bici })), soste, dura) : undefined,
    scena: {
      alba, corre: va ? [[0, dura]] : undefined, luogo: L.luogo, attori, comparse, battute,
      mosse: [...inizi, ...facceMosse, ...manoMosse, ...mosseGallo, ...battute.map((b) => b.t - 0.28)].sort((a, b) => a - b),
      inquadra: stacchi.map(([x, q]) => { const { ripresa, ombre } = quadro(q);
        if (!va) return [x, ripresa, ombre] as const;
        // con uno rimasto indietro ci sta la camera; se guarda gli altri andare via, sta ferma dov'è lui
        const lui = q === "primo:gallo" || q === "mezzo:gallo" || q.startsWith("da_solo:");
        if (q.startsWith("da_solo:")) { const p = (y: V3): V3 => [y[0] + g!.P.x, y[1], y[2] + g!.P.z]; const fermi = x + 0.6; const R = va.segue({ ...ripresa, da: p(ripresa.da), a: p(ripresa.a) }, true)(fermi); return [x, R, va.ombre({ ...ombre!, attorno: p(ombre!.attorno) }, true)(fermi)] as const; }
        return [x, va.segue(ripresa, lui), ombre && va.ombre(ombre, lui)] as const;
      }),
      acceso: tremori.length ? (x) => !tremori.some((h) => x >= h && x < h + 0.5 && Math.floor((x - h) * 8) % 2 === 0) : undefined,
      buio: buio === Infinity ? undefined : buio,
    },
  };
}

// ------------------------------------------------------------------ tutto il corto --
/** Il corto intero: l'apertura dall'alto, poi le scene una dopo l'altra con uno stacco netto. Il copione dev'essere già passato da `controlla`. */
export function componi(C: Copione): Corto {
  const { K } = conNuovi(C.nuovi);
  const LUOGHI = K.luoghi;
  const pezzi: Pezzo[] = [];
  let da = 0;
  /** dove si cammina: il punto a cui erano arrivati */
  let strada = NaN;
  if (C.apertura !== false) {
    pezzi.push({ da, dura: TEMPI.dura, righe: [], momenti: [], apertura: { arriva: C.apertura?.arriva ?? LUOGHI[C.scene[0].luogo].arrivo ?? "panchina", titolo: C.apertura?.titolo ?? C.titolo } });
    da += TEMPI.dura;
  }
  C.scene.forEach((s, i) => {
    const V = LUOGHI[s.luogo].si_va;
    // si riparte da dove si era, se la strada che resta basta
    const inizio = V ? (s.parte_da ? V[s.parte_da] : !Number.isNaN(strada) && bastaPer(strada) > 1.3 * s.momenti.reduce((t, m) => t + (m.pausa ?? RISPONDE) + (m.dice ? m.dura ?? quantoDura(m.chi!, m.dice, m.voce) : 0), 4) ? strada : Object.values(V)[0]) : 0;
    const { scena, dura: d, righe, momenti, pose, arrivano, rumori } = componiScena(s, i + 1, K, inizio);
    if (arrivano !== undefined) strada = arrivano;
    // si contano fotogrammi interi: se no il suono e le immagini scivolano
    const dura = Math.ceil(d * 24) / 24;
    pezzi.push({ da, dura, scena, righe, momenti, luogo: s.luogo, rumori, pose });
    da += dura;
  });
  return { titolo: C.titolo, dura: da, pezzi };
}
/** I secondi da far vedere prima di girare: il titolo, ogni battuta a metà, ogni silenzio; di un movimento nuovo, tutte le pose. */
export function provini(C: Corto): { t: number; testo: string }[] {
  return C.pezzi.flatMap((p) => (p.apertura ? [{ t: p.da + p.dura * 0.27, testo: p.apertura.titolo }] : p.momenti.flatMap(([a, b], i) => {
    const r = p.righe.find((x) => x.momento === i);
    const pose = r ? [] : (p.pose ?? []).filter((q) => q.t >= a && q.t < b);
    return pose.length ? pose.map((q) => ({ t: p.da + q.t, testo: q.testo })) : [{ t: p.da + (r ? r.t + r.dura * 0.6 : (a + b) / 2), testo: r?.testo ?? "(silenzio)" }];
  })));
}
