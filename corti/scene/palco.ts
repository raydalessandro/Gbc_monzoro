// scene/palco.ts — il palco: chi scrive una scena dà solo i dati (`Scena`), qui si disegna. Gira nel browser.
//
// Una scena è dove siamo (`luogo`: la panchina, se non si dice altro), chi c'è e dove sta, che cosa fa ognuno, le battute, gli stacchi, quando la luce è accesa.

import { clamp } from "../motore/numeri";
import { CALMA } from "../motore/solido/aria";
import { Maglia } from "../motore/solido/maglia";
import { persona } from "../motore/solido/persona/corpo";
import type { PosaPersona, Viso } from "../motore/solido/persona/posa";
import { type Scheletro, quote } from "../motore/solido/persona/scheletro";
import { dipingiViso } from "../motore/solido/persona/viso";
import type { Andatura, Cammino } from "../motore/solido/persona/passo";
import { type Vita, vivi } from "../motore/solido/persona/vivo";
import { type Caricata, Pittore } from "../motore/solido/pittore";
import { type Ripresa, matrici } from "../motore/solido/quadro";
import { type V3, dopo, gira, giroX, giroY, giroZ, per, piu } from "../motore/solido/vet";
import { type Battuta, bocca, scatto } from "../grammatica";
import type { Luogo, Ombre } from "../luoghi/luogo";
import { PANCHINA, SEDUTA, lattina } from "../luoghi/panchina";
import type { Paesano } from "../persone/scheda";

/** Dove sta qualcosa che si muove (metri; l'altezza è del suolo, se non si dice), e da che parte è girata. */
export interface Dove { x: number; y?: number; z: number; yaw: number; /** quanto pende verso la sua sinistra (radianti, il perno è a terra) */ pende?: number }
/** I numeri di pezzo delle cose che uno tiene in mano. */
const IN_MANO = 140;
export interface Attore {
  P: Paesano;
  /** dove sta (metri), e da che parte è girato (radianti: 0 verso la camera, + verso destra di chi guarda) */
  x: number;
  z?: number;
  yaw?: number;
  /** se si muove: un cammino (o più d'uno) coi piedi che toccano davvero, o un posto che cambia nel tempo (in sella, su un'auto) */
  cammino?: Cammino | readonly Cammino[];
  dove?: (t: number) => Dove;
  posa: (t: number, w: Andatura) => Partial<PosaPersona>;
  viso: (t: number) => Viso;
  /** i gesti del motore, sopra la posa (indicare, salutare…) */
  gesti?: Vita["gesti"];
  /** la mano che tiene la lattina: 0 la sua sinistra, 1 la destra */
  lattina?: 0 | 1;
  /** la stranezza: a `da` la lascia e lei resta lì per aria; a `cade` cade. Nessuno ci fa caso */
  sospesa?: { da: number; cade: number };
  seme: number;
}
/** Chi o che cosa sta in scena e non è una persona: il gallo, la bici. */
export interface Comparsa {
  /** se parla, l'id che usa nelle battute */
  id?: string;
  x: number;
  y?: number;
  z?: number;
  yaw?: number;
  /** dov'è, se si muove: vince su x, y, z, yaw */
  dove?: (t: number) => Dove;
  /** la disegna attorno al proprio zero; torna dove tocca terra: [x, y, z, quanto è larga l'ombra] */
  disegna: (m: Maglia, t: number, bocca: number) => readonly (readonly [number, number, number, number])[];
}
export interface Scena {
  luogo?: Luogo;
  comparse?: readonly Comparsa[];
  attori: readonly Attore[];
  battute: readonly Battuta[];
  /** quando comincia un gesto: lì i disegni si infittiscono */
  mosse: readonly number[];
  /** gli stacchi: da che secondo, quale ripresa e, se servono diverse da quelle del luogo, dove cadono le ombre (strette nei primi piani).
   *  Di regola la camera è ferma; se chi parla è in movimento, ripresa e ombre possono seguirlo: una funzione del tempo */
  inquadra: readonly (readonly [number, Ripresa | ((t: number) => Ripresa), (Ombre | ((t: number) => Ombre))?])[];
  /** da quando a quando qualcosa si muove senza fermarsi (cammina, pedala): lì i disegni sono sempre 24 al secondo */
  corre?: readonly (readonly [da: number, a: number])[];
  /** se la luce è accesa, e da quando è spenta per sempre */
  acceso?: (t: number) => boolean;
  buio?: number;
  /** quando fa giorno (il luogo deve saperlo fare): il cielo comincia a schiarire a `da` e ci mette `dura` secondi. Già giorno: `{ da: -1, dura: 0 }` */
  alba?: { da: number; dura: number };
}

/** Seduti: il bacino scende sulla panchina, i piedi stanno avanti. `alta` è l'altezza della seduta. */
export const seduto = (P: Paesano, alta = SEDUTA) => { const q = quote(P); return { giu: q.anca * P.misure.alto - (alta + 0.085), y: P.misure.vita * P.misure.alto - q.anca * P.misure.alto + alta + 0.085 }; };
/** La lattina impugnata, nello spazio della persona; `giu` è quanto è caduta (metri). */
function impugna(m: Maglia, S: Scheletro, mano: 0 | 1, id: number, giu = 0): void {
  const b = S.braccia[mano];
  const [x, y, z] = piu(b.fine, gira(b.R, [mano ? -0.045 : 0.045, 0.085, -0.06]));
  m.dove([x, Math.max(0.035, y - giu), z], dopo(b.R, giroX(Math.PI / 2)), () => lattina(m, [0.62, 0.16, 0.13], id));
}

const inPiedi = (yaw: number, pende = 0) => (pende ? dopo(giroY(yaw), giroZ(-pende)) : giroY(yaw));
const PIANO = { quota: () => 0 };
const adesso = <X>(x: X | ((t: number) => X), t: number): X => (typeof x === "function" ? (x as (t: number) => X)(t) : x);
const VISO = 1024;
/** Ognuno ha il suo colore di parole, lo stesso in tutti i corti; per chi non è qui, uno a turno. */
const PAROLE: Record<string, string> = { signore_barba: "#f4ecd8", illpolli: "#f3b75a", gallo: "#cfe0f2", ragazza_felpa: "#f2b8a0" };
const TINTE = ["#f4ecd8", "#f3b75a", "#cfe0f2", "#f2b8a0", "#cfe6b8"];

/** Che cosa sa fare una scena montata: dipingersi su una tela, e dire quale disegno si vede in quel secondo. */
export interface Montata { dipinge: (t: number, larga: number, alta: number, misura: number) => HTMLCanvasElement; quale: (t: number) => number }
/** Mette la scena a disposizione di gira.ts: `disegno(t, larga, alta, misura)` e `quale(t)`. */
export function monta(s: Scena): void {
  const { dipinge, quale } = allestisci(s);
  Object.assign(window, { quale, disegno: (t: number, larga: number, alta: number, misura: number) => dipinge(t, larga, alta, misura).toDataURL("image/jpeg", 0.94) });
}
/** Le cose ferme di un luogo, già caricate: due scene nello stesso posto non lo disegnano due volte. */
const CARICATI = new WeakMap<Pittore, Map<Luogo, Partial<Record<string, Caricata>>>>();
function fondoDi(p: Pittore, l: Luogo, acceso: boolean, giorno: boolean): Caricata {
  const tutti = CARICATI.get(p) ?? new Map<Luogo, Partial<Record<string, Caricata>>>();
  CARICATI.set(p, tutti);
  const suoi = tutti.get(l) ?? {};
  tutti.set(l, suoi);
  const quale = `${acceso ? "acceso" : "spento"}${giorno ? " di giorno" : ""}`;
  if (!suoi[quale]) { const m = new Maglia(); (giorno ? l.giorno! : l).disegna(m, acceso); suoi[quale] = p.carica(m); }
  return suoi[quale];
}
/** Nell'alba, fin qui si passa dalla notte dipinta al giorno dipinto (che è ancora blu); da qui in poi sale la luce. */
const SCHIARISCE = 0.42;
/** Le parole su una riga, o su due se non ci stanno: si va a capo vicino alla metà, meglio dopo una virgola. */
export function righe(testo: string, larga: number, misura: (s: string) => number): string[] {
  if (misura(testo) <= larga) return [testo];
  const tagli = [...testo.matchAll(/ /g)].map((m) => m.index).map((i) => ({ i, quanto: Math.max(misura(testo.slice(0, i)), misura(testo.slice(i + 1))) * (/[,.:;?!]/.test(testo[i - 1]) ? 0.85 : 1) }));
  if (!tagli.length) return [testo];
  const { i } = tagli.reduce((a, b) => (b.quanto < a.quanto ? b : a));
  return [testo.slice(0, i), testo.slice(i + 1)];
}
/** `daAltri`: di chi ne ha già uno (più scene nella stessa pagina si passano lo stesso). */
export function allestisci(s: Scena, daAltri?: (larga: number, alta: number, misura: number) => Pittore): Montata {
  const luogo = s.luogo ?? PANCHINA;
  const { alba } = s;
  if (alba && !luogo.giorno) throw new Error("In questo luogo non fa mai giorno.");
  if (s.attori.length > 4) throw new Error("In un quadro stanno al massimo quattro persone: il gallo e le cose non contano.");
  const suolo = luogo.quota ? { quota: luogo.quota } : PIANO;
  const mosse = [...s.mosse, ...(alba ? Array.from({ length: Math.ceil(alba.dura * 2) }, (_, i) => alba.da + i / 2) : []), ...(s.corre ?? []).flatMap(([da, a]) => Array.from({ length: Math.ceil((a - da) / 0.5) }, (_, i) => da + i * 0.5))];
  const vite = s.attori.map(({ P, x, z = 0, yaw = 0, cammino, posa, gesti, seme }): Vita => ({ P, seme, cammino: cammino ?? { sta: [x, z], yaw }, gesto: posa, gesti }));
  const vive = vite.map((v) => vivi(v, CALMA, suolo));
  let pittore: Pittore | null = null;
  let chiave = "";
  const visi = Object.assign(document.createElement("canvas"), { width: VISO * 2, height: VISO * 2 });
  const buio = s.buio ?? Infinity;

  function dipinge(t0: number, larga: number, alta: number, misura: number): HTMLCanvasElement {
    const t = scatto(t0, mosse);
    if (chiave !== `${larga}x${alta}x${misura}`) {
      chiave = `${larga}x${alta}x${misura}`;
      pittore = daAltri?.(larga, alta, misura) ?? new Pittore(larga, alta, misura);
    }
    const p = pittore!;
    const acceso = t < buio && (s.acceso?.(t) ?? true);
    const [, rip, omb] = [...s.inquadra].reverse().find(([da]) => da <= t)!;
    const [ripresa, ombre] = [adesso(rip, t), adesso(omb, t)];
    const cade = ombre ?? luogo.ombre ?? { attorno: [0, 0.8, 0], raggio: 2.6 };
    const ora = luogo.ora?.(cade.attorno, acceso) ?? (acceso ? luogo.acceso : luogo.spento);
    /** 0 notte … 1 giorno fatto */
    const fa = !alba || t < alba.da ? 0 : alba.dura ? clamp((t - alba.da) / alba.dura) : 1;
    const viva = new Maglia();
    luogo.vivo?.(viva, t, acceso);
    const c = visi.getContext("2d")!;
    const occhi: V3[] = [];
    const piedi: [number, number, number, number][] = [];
    s.attori.forEach(({ P, dove: va, viso, lattina: mano, sospesa }, i) => {
      const q = vive[i](t);
      const faccia = viso(t);
      const chiuso = Math.max(q.posa.viso?.chiuso ?? 0, faccia.chiuso ?? 0);
      // si sta fermi: di quello che si muove da solo restano il respiro e le palpebre
      const d = va?.(t);
      const [qui, R]: [V3, ReturnType<typeof giroY>] = d ? [[d.x, d.y ?? suolo.quota(d.x, d.z), d.z], inPiedi(d.yaw, d.pende)] : [q.a, giroY(q.yaw)];
      viva.dove(qui, R, () => {
        const S = persona(viva, P, q.posa, i);
        for (const l of S.gambe) { const [fx, , fz] = piu(qui, gira(R, piu(l.fine, [0, 0, 0.05]))); piedi.push([fx, suolo.quota(fx, fz), fz, clamp(0.16 - 0.9 * (l.fine[1] - 0.14), 0.001, 0.16)]); }
        if (P.testa.rossi && chiuso <= 0.6) for (const k of [1, -1]) occhi.push(piu(qui, gira(R, piu(S.testa.o, gira(S.testa.R, per([k * P.misure.occhi.x * 1.07, 0, 1.06], S.U))))));
        if (mano !== undefined) {
          const via = sospesa && t >= sospesa.da;
          // dov'era la mano quando l'ha lasciata
          impugna(viva, via ? persona(new Maglia(), P, vive[i](sospesa.da).posa, i) : S, mano, IN_MANO + i, via ? 4.9 * Math.max(0, t - sospesa.cade) ** 2 : 0);
        }
      });
      dipingiViso(c, P, { ...q.posa.viso, ...faccia, bocca: bocca(s.battute, P.id, t), chiuso }, (i % 2) * VISO, i < 2 ? VISO : 0, VISO);
    });
    for (const { id, x: x0, y: y0 = 0, z: z0 = 0, yaw: yaw0 = 0, dove: va, disegna: fai } of s.comparse ?? []) {
      const { x, y, z, yaw, pende } = va ? ((d) => ({ y: suolo.quota(d.x, d.z), pende: 0, ...d }))(va(t)) : { x: x0, y: y0, z: z0, yaw: yaw0, pende: 0 };
      const R = inPiedi(yaw, pende);
      viva.dove([x, y, z], R, () => { for (const [a, b, d, w] of fai(viva, t, id ? bocca(s.battute, id, t) : 0)) { const q = piu([x, y, z], gira(R, [a, b, d])); piedi.push([q[0], q[1], q[2], w]); } });
    }
    p.mettiVisi(visi);
    const d = Object.assign(document.createElement("canvas"), { width: larga, height: alta });
    const g = d.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    const stende = (giorno: boolean, quanto: number) => {
      const quadro = p.dipingi({ ripresa, ora: giorno ? luogo.giorno!.ora(clamp((fa - SCHIARISCE) / (1 - SCHIARISCE))) : ora, lumi: giorno ? [] : [...(luogo.lumi?.(t, acceso, cade.attorno) ?? [])], nebbia: luogo.nebbia, tempo: t, vento: CALMA, piedi: piedi.slice(0, 12), ombre: cade }, [fondoDi(p, luogo, acceso, giorno)], viva);
      g.globalAlpha = quanto;
      g.drawImage(quadro, 0, 0, larga, alta);
      g.globalAlpha = 1;
    };
    if (fa < SCHIARISCE) stende(false, 1);
    if (fa > 0) stende(true, clamp(fa / SCHIARISCE));
    const { vp } = matrici(ripresa, larga / alta);
    const nel = ([x, y, z]: V3): [number, number] => { const h = [0, 1, 3].map((k) => vp[k] * x + vp[4 + k] * y + vp[8 + k] * z + vp[12 + k]); return [(h[0] / h[2] * 0.5 + 0.5) * larga, (0.5 - h[1] / h[2] * 0.5) * alta]; };
    // al buio restano solo gli occhi rossi di chi li ha
    if (t >= buio && !fa) for (const o of occhi) {
      const [x, y] = nel(o);
      const R = (0.05 / (ripresa.apre * 6.6)) * alta * 0.5;
      const a = g.createRadialGradient(x, y, 0, x, y, R);
      a.addColorStop(0, "rgba(255,70,40,.95)");
      a.addColorStop(0.28, "rgba(255,40,25,.75)");
      a.addColorStop(1, "rgba(255,30,20,0)");
      g.globalCompositeOperation = "lighter";
      g.fillStyle = a;
      g.fillRect(x - R, y - R, R * 2, R * 2);
      g.globalCompositeOperation = "source-over";
    }
    // le parole, finché serve a leggerle
    const b = [...s.battute].reverse().find((q) => q.t <= t && t < q.t + Math.max(q.dura + 0.6, 1.5) && !s.inquadra.some(([k]) => k >= q.t + q.dura && k <= t));
    if (b) {
      const k = alta / 1080;
      const chi = [...s.attori.map((a) => a.P.id), ...(s.comparse ?? []).filter((a) => a.id).map((a) => a.id)].indexOf(b.chi);
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      g.font = `${b.piano ? "italic bold" : "bold"} ${(b.piano ? 43 : 46) * k}px "DejaVu Sans", sans-serif`;
      const x = larga / 2;
      const y = alta - 62 * k;
      g.lineJoin = "round";
      g.lineWidth = 11 * k;
      g.strokeStyle = "#0b0d16";
      g.fillStyle = PAROLE[b.chi] ?? TINTE[chi % TINTE.length];
      const R = righe(b.testo, larga * 0.88, (s) => g.measureText(s).width);
      R.forEach((r, i) => { const h = y - (R.length - 1 - i) * 58 * k; g.strokeText(r, x, h); g.fillText(r, x, h); });
    }
    return d;
  }
  return { dipinge, quale: (t) => scatto(t, mosse) };
}
