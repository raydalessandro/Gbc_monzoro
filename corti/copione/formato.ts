// copione/formato.ts — com'è fatto un copione, e il controllo che dice in italiano che cosa non va. Puro.
//
// Un copione è un file di soli dati. Chi lo scrive sceglie nomi dal catalogo; se un nome non c'è, l'errore dice dove, e quale nome gli somiglia.

import { mancano } from "../scene/titolo";
import { bastaPer } from "./cammino";
import { type Cosa, type Problema, cosa } from "../nuovi/dati";
import { type Nuovi, conNuovi } from "../nuovi/insieme";
import { somiglia } from "../nuovi/somiglia";
import { ARRIVI, type Catalogo, FACCE, IN_MANO, LUCI, ORE, type NomeFaccia, SGUARDI, STRETTI, VOCE } from "./catalogo";
import { quantoDura } from "./tempi";

export interface Presenza { chi: string; posto: string; tiene?: "lattina" }
/** Quello che uno fa in un momento, oltre a parlare. */
export interface Azione { chi: string; gesto?: string; guarda?: string; faccia?: NomeFaccia }
export interface Momento extends Partial<Azione> {
  dice?: string;
  /** quanti secondi di silenzio prima (se c'è `dice`), o quanto dura questo momento muto */
  pausa?: number;
  /** quanto dura la battuta, se la voce vera è più lunga o più corta della stima */
  dura?: number;
  /** l'apertura della bocca nella voce registrata: una cifra da 0 a 9 ogni 40 millesimi. Va insieme a `dura` */
  bocca?: string;
  /** come la dice; se manca, normale */
  voce?: keyof typeof VOCE;
  /** lo stacco: da quale inquadratura si vede da qui in poi */
  inquadra?: string;
  luce?: keyof typeof LUCI;
  /** che cosa fanno gli altri intanto */
  mentre?: readonly Azione[];
}
export interface ScenaScritta {
  luogo: string;
  /** «giorno» se comincia che è già mattina; se manca, è sera */
  ora?: keyof typeof ORE;
  /** dove si cammina: da che punto partono. Se manca, da dove erano arrivati nella scena prima */
  parte_da?: string;
  in_scena: readonly Presenza[];
  inquadra?: string;
  momenti: readonly Momento[];
}
export interface Copione {
  titolo: string;
  /** l'apertura dall'alto: dove arriva e che titolo porta. Senza, arriva sul luogo della prima scena col titolo del corto; `false`: niente apertura */
  apertura?: false | { arriva?: string; titolo?: string };
  /** i personaggi, i movimenti e i luoghi fatti apposta per questo corto (nuovi/) */
  nuovi?: Nuovi;
  scene: readonly ScenaScritta[];
}
export type { Problema };
/** `K`: tutto quello che il copione può nominare, compreso quello che si è fatto. */
export interface Esito { errori: Problema[]; avvisi: Problema[]; copione: Copione | null; K: Catalogo }

const elenco = (veri: readonly string[]) => veri.join(", ");
const CAMPI = {
  copione: ["titolo", "apertura", "nuovi", "scene"],
  apertura: ["arriva", "titolo"],
  scena: ["luogo", "ora", "parte_da", "in_scena", "inquadra", "momenti"],
  presenza: ["chi", "posto", "tiene"],
  momento: ["chi", "dice", "gesto", "guarda", "faccia", "voce", "pausa", "dura", "bocca", "inquadra", "luce", "mentre"],
  azione: ["chi", "gesto", "guarda", "faccia"],
} as const;
export const LUNGA = 110;

export function controlla(dati: unknown): Esito {
  const { K, problemi } = conNuovi(cosa(dati) ? dati.nuovi : undefined);
  const { chi: CHI, luoghi: LUOGHI, gesti: GESTI } = K;
  const DI_GIORNO = Object.entries(LUOGHI).filter(([, l]) => l.luogo.giorno).map(([k]) => k);
  const VOCI = Object.entries(CHI).filter(([, c]) => c.parla).map(([k]) => k);
  const errori: Problema[] = [...problemi];
  const avvisi: Problema[] = [];
  const no = (dove: string, che: string) => void errori.push({ dove, che });
  const occhio = (dove: string, che: string) => void avvisi.push({ dove, che });
  /** È uno dei nomi veri? Se no, lo dice e propone. */
  const fra = (x: unknown, veri: readonly string[], dove: string, che: string): x is string => {
    if (typeof x === "string" && veri.includes(x)) return true;
    const s = typeof x === "string" ? somiglia(x, veri) : null;
    no(dove, `${typeof x === "string" ? `«${x}»` : JSON.stringify(x) ?? "niente"} non è ${che} che esiste. ${s ? `Forse volevi «${s}»? ` : ""}Ci sono: ${elenco(veri)}.`);
    return false;
  };
  const campi = (x: Cosa, quali: keyof typeof CAMPI, dove: string) => {
    for (const k of Object.keys(x)) if (!(CAMPI[quali] as readonly string[]).includes(k)) { const s = somiglia(k, CAMPI[quali]); no(dove, `il campo «${k}» non esiste${s ? `: forse volevi «${s}»` : ""}. Qui si può scrivere: ${elenco(CAMPI[quali])}.`); }
  };
  const secondi = (x: unknown, dove: string, che: string, da: number, a: number) => { if (x !== undefined && (typeof x !== "number" || !(x >= da && x <= a))) no(dove, `${che} dev'essere un numero di secondi fra ${da} e ${a}, non ${JSON.stringify(x)}.`); };
  const lettere = (x: unknown, dove: string) => { const M = typeof x === "string" ? mancano(x) : []; if (M.length) no(dove, `nel titolo non sappiamo disegnare ${M.map((c) => `«${c}»`).join(" ")}: usa lettere, numeri e la punteggiatura normale.`); if (typeof x === "string" && x.length > 44) no(dove, `il titolo è di ${x.length} lettere: al massimo 44, se no diventa piccolo.`); };

  if (!cosa(dati)) return { errori: [{ dove: "copione", che: "dev'essere un oggetto JSON con titolo e scene." }], avvisi, copione: null, K };
  campi(dati, "copione", "copione");
  if (typeof dati.titolo !== "string" || !dati.titolo.trim()) no("titolo", "manca il titolo del corto.");
  const ap = dati.apertura;
  if (ap !== undefined && ap !== false) {
    if (!cosa(ap)) no("apertura", "si scrive { \"arriva\": …, \"titolo\": … }, oppure false per non averla.");
    else {
      campi(ap, "apertura", "apertura");
      if (ap.arriva !== undefined) fra(ap.arriva, ARRIVI, "apertura.arriva", "un punto della pianta");
      if (ap.titolo !== undefined && typeof ap.titolo !== "string") no("apertura.titolo", "dev'essere un testo.");
    }
  }
  if (ap !== false) lettere(cosa(ap) && ap.titolo !== undefined ? ap.titolo : dati.titolo, "titolo");
  if (!Array.isArray(dati.scene) || !dati.scene.length) { no("scene", "serve almeno una scena."); return { errori, avvisi, copione: null, K }; }
  const prima = cosa(dati.scene[0]) ? LUOGHI[dati.scene[0].luogo as string] : undefined;
  if (ap !== false && prima && !prima.arrivo && !(cosa(ap) && ap.arriva)) occhio("apertura", `sulla pianta di Monzoro «${(dati.scene[0] as Cosa).luogo as string}» non c'è ancora: l'apertura scende sulla panchina. Puoi scegliere un altro arrivo: ${elenco(ARRIVI)}.`);

  dati.scene.forEach((s: unknown, i) => {
    const qui = `scena ${i + 1}`;
    if (!cosa(s)) return no(qui, "dev'essere un oggetto con luogo, in_scena e momenti.");
    campi(s, "scena", qui);
    const L = fra(s.luogo, Object.keys(LUOGHI), `${qui}, luogo`, "un luogo") ? LUOGHI[s.luogo] : null;
    if (s.ora !== undefined && fra(s.ora, Object.keys(ORE), `${qui}, ora`, "un'ora") && s.ora === "giorno" && L && !L.luogo.giorno) no(`${qui}, ora`, `in «${s.luogo as string}» è sempre sera. Di giorno per adesso c'è solo: ${elenco(DI_GIORNO)}.`);
    if (s.parte_da !== undefined && L) { if (!L.si_va) no(`${qui}, parte_da`, `in «${s.luogo as string}» stanno fermi: «parte_da» serve solo dove si cammina.`); else fra(s.parte_da, Object.keys(L.si_va), `${qui}, parte_da`, "un punto della strada"); }
    // chi c'è
    const dentro = new Map<string, Cosa>();
    /** se un nome in in_scena è sbagliato, è inutile dire a ogni battuta che manca */
    let incerti = false;
    if (!Array.isArray(s.in_scena) || !s.in_scena.length) no(`${qui}, in_scena`, "di' chi c'è e in che posto sta.");
    else s.in_scena.forEach((p: unknown, k) => {
      const dove = `${qui}, in_scena ${k + 1}`;
      if (!cosa(p)) return no(dove, "si scrive { \"chi\": …, \"posto\": … }.");
      campi(p, "presenza", dove);
      if (!fra(p.chi, Object.keys(CHI), dove, "un personaggio")) return void (incerti = true);
      if (dentro.has(p.chi)) return no(dove, `«${p.chi}» c'è già: in una scena ognuno sta in un posto solo.`);
      dentro.set(p.chi, p);
      if (p.tiene !== undefined && fra(p.tiene, IN_MANO, dove, "una cosa da tenere in mano") && !CHI[p.chi].P) no(dove, `«${p.chi}» non ha le mani.`);
      if (!L || !fra(p.posto, Object.keys(L.posti), dove, `un posto di «${s.luogo as string}»`)) return;
      const P = L.posti[p.posto];
      if (p.chi === "bici" && !P.bici) { const B = Object.entries(L.posti).filter(([, q]) => q.bici).map(([n]) => n); no(dove, B.length ? `la bici qui sta solo in: ${elenco(B)}.` : `in «${s.luogo as string}» la bici non ci sta.`); }
      else if (P.bici && p.chi !== "bici" && p.chi !== "illpolli") no(dove, `«${p.posto}» è il posto della bici, e in sella ci va solo illpolli.`);
      else if (P.bici && p.tiene) no(dove, "in sella le mani stanno sul manubrio: niente lattina.");
      for (const [altro, a] of dentro) {
        const A = altro !== p.chi && typeof a.posto === "string" ? L.posti[a.posto] : undefined;
        if (A && Math.hypot(A.x - P.x, A.z - P.z) < 0.4) no(dove, `«${p.chi}» e «${altro}» stanno nello stesso posto${a.posto === p.posto ? "" : ` («${p.posto}» e «${a.posto as string}» si toccano)`}.`);
      }
    });
    if (L?.si_va) for (const [c, p] of dentro) {
      if (c === "bici") no(`${qui}, in_scena`, "qui la bici va, e la guida illpolli: metti illpolli in «bici» e togli «bici» dall'elenco.");
      if (p.tiene) no(`${qui}, in_scena`, "camminando la lattina non si tiene.");
    }
    const persone = [...dentro.keys()].filter((c) => CHI[c].P);
    const inquadra = (x: unknown, dove: string) => {
      if (!L) return;
      const m = typeof x === "string" ? /^(\w+):(.+)$/.exec(x) : null;
      if (!m) return void fra(x, Object.keys(L.quadri), dove, `un'inquadratura di «${s.luogo as string}» (oltre a primo:chi, mezzo:chi, insieme:chi+chi)`);
      if (!fra(m[1], Object.keys(STRETTI), dove, "un modo di stringere")) return;
      const chi = m[2].split("+").map((c) => c.trim());
      if (m[1] === "insieme" ? chi.length < 2 || chi.length > 3 : chi.length !== 1) return no(dove, m[1] === "insieme" ? "«insieme» vuole due o tre nomi: «insieme:signore+gallo»." : `«${m[1]}» vuole un nome solo: «${m[1]}:${chi[0]}».`);
      if (m[1] === "da_solo" && !(L.si_va && chi[0] === "gallo")) return no(dove, "«da_solo» c'è solo dove si cammina, e solo per il gallo: «da_solo:gallo».");
      if (!chi.every((c) => presente(c, dove)) || m[1] !== "insieme") return;
      const X = chi.map((c) => L.posti[dentro.get(c)!.posto as string]).filter(Boolean);
      const lontani = Math.max(...X.flatMap((a) => X.map((b) => Math.hypot(a.x - b.x, a.z - b.z))));
      if (lontani > 3.2) no(dove, `${chi.join(" e ")} sono a ${lontani.toFixed(1)} metri l'uno dall'altro: insieme non ci stanno, usa un'inquadratura larga.`);
    };
    const presente = (c: unknown, dove: string): c is string => {
      if (typeof c === "string" && dentro.has(c)) return true;
      if (typeof c === "string" && c in CHI) { if (!incerti) no(dove, `«${c}» non è in questa scena: aggiungilo in in_scena, o scegli fra ${elenco([...dentro.keys()])}.`); }
      else fra(c, Object.keys(CHI), dove, "un personaggio");
      return false;
    };
    if (persone.length > 4) no(`${qui}, in_scena`, "al massimo quattro persone; gallo e bici non contano.");
    if (s.inquadra !== undefined) inquadra(s.inquadra, `${qui}, inquadra`);

    // che cosa succede
    if (!Array.isArray(s.momenti) || !s.momenti.length) return no(`${qui}, momenti`, "serve almeno un momento.");
    let buio = false;
    let giorno = s.ora === "giorno";
    let [fermo, dorme] = [false, false];
    let lasciata: Record<string, boolean> = {};
    const azione = (a: Cosa, dove: string) => {
      if (!presente(a.chi, dove)) return;
      const c = a.chi;
      const p = dentro.get(c)!;
      if (c === "bici") return no(dove, "la bici sta ferma: non parla e non fa gesti.");
      if (a.guarda !== undefined && !(typeof a.guarda === "string" && dentro.has(a.guarda))) {
        if (typeof a.guarda === "string" && a.guarda in CHI) no(dove, `«${a.guarda}» non è in questa scena, quindi «${c}» non può guardarlo.`);
        else fra(a.guarda, [...dentro.keys(), ...Object.keys(SGUARDI)], dove, "qualcuno o qualcosa da guardare");
      }
      if (a.guarda === c) no(dove, `«${c}» non può guardare se stesso.`);
      if (a.faccia !== undefined && fra(a.faccia, Object.keys(FACCE), dove, "una faccia") && c === "gallo") no(dove, "il gallo non ha le facce delle persone: usa i suoi gesti.");
      if (a.gesto === undefined || !fra(a.gesto, Object.keys(GESTI), dove, "un gesto")) return;
      const G = GESTI[a.gesto];
      const suoi = Object.entries(GESTI).filter(([k, g]) => k === "niente" || (g.solo ? g.solo.includes(c) : c !== "gallo")).map(([k]) => k);
      if (!suoi.includes(a.gesto)) return no(dove, `«${a.gesto}» non è un gesto di «${c}». I suoi sono: ${elenco(suoi)}.`);
      const P = L?.posti[p.posto as string];
      if (L?.si_va && !G.in_cammino) return no(dove, `«${a.gesto}» camminando non si fa. Si può: ${elenco(Object.entries(GESTI).filter(([k, g]) => suoi.includes(k) && g.in_cammino).map(([k]) => k))}.`);
      if (L && !L.si_va && G.solo_in_cammino) return no(dove, `«${a.gesto}» si fa solo dove camminano: ${elenco(Object.entries(LUOGHI).filter(([, l]) => l.si_va).map(([k]) => k))}.`);
      if (L?.si_va && P?.bici && a.gesto !== "niente") return no(dove, "pedalando illpolli tiene il manubrio: può solo guardare e parlare.");
      if (a.gesto === "resta_indietro") { if (fermo) no(dove, "il gallo è già rimasto indietro."); fermo = true; }
      if (a.gesto === "li_raggiunge") { if (!fermo) no(dove, "il gallo è già con loro: prima serve «resta_indietro»."); fermo = false; }
      if (a.gesto === "si_addormenta" || a.gesto === "dorme") dorme = true;
      else if (a.gesto === "apre_un_occhio") { if (!dorme) no(dove, "il gallo è sveglio: prima serve «dorme» o «si_addormenta»."); }
      else if (c === "gallo" && a.gesto !== "niente") dorme = false;
      if (P?.bici && !G.in_sella) no(dove, `in sella illpolli tiene il manubrio: può fare solo ${elenco(Object.entries(GESTI).filter(([k, g]) => suoi.includes(k) && g.in_sella).map(([k]) => k))}.`);
      if (G.in_piedi && P?.seduta !== undefined) no(dove, `«${a.gesto}» si fa solo in piedi, e «${c}» è seduto.`);
      if (G.lattina && p.tiene !== "lattina") no(dove, `per «${a.gesto}» serve la lattina: scrivi "tiene": "lattina" accanto a «${c}» in in_scena.`);
      if (G.due && p.tiene) no(dove, `per «${a.gesto}» ${G.mossa ? "serve la mano destra" : "servono due mani"}, e «${c}» ha la lattina.`);
      if (a.gesto === "lattina_cade" && !lasciata[c]) no(dove, `la lattina di «${c}» non è per aria: prima serve il gesto «lascia_lattina».`);
      if ((a.gesto === "beve" || a.gesto === "lascia_lattina") && lasciata[c]) no(dove, `«${c}» ha già lasciato la lattina.`);
      if (a.gesto === "lascia_lattina") lasciata = { ...lasciata, [c]: true };
    };
    s.momenti.forEach((m: unknown, k) => {
      const dove = `${qui}, momento ${k + 1}`;
      if (!cosa(m)) return no(dove, "dev'essere un oggetto, per esempio { \"chi\": \"gallo\", \"dice\": \"…\" }.");
      campi(m, "momento", dove);
      secondi(m.pausa, dove, "«pausa»", 0, 20);
      secondi(m.dura, dove, "«dura»", 0.2, 30);
      if (m.dice !== undefined) {
        if (typeof m.dice !== "string" || !m.dice.trim()) no(dove, "«dice» è vuoto.");
        else {
          if (m.chi === undefined) no(dove, "c'è una battuta ma non c'è «chi» la dice.");
          if (m.dice.length > LUNGA) no(dove, `la battuta è di ${m.dice.length} lettere: al massimo ${LUNGA}, se no i sottotitoli non ci stanno. Dividila in due momenti con lo stesso «chi».`);
          if (typeof m.chi === "string" && m.chi in CHI && !VOCI.includes(m.chi)) return no(dove, `«${m.chi}» non parla.`);
        }
      } else if (m.dura !== undefined) no(dove, "«dura» serve solo con una battuta; per un silenzio usa «pausa».");
      if (m.bocca !== undefined && (typeof m.bocca !== "string" || !/^\d{1,800}$/.test(m.bocca) || m.dura === undefined)) no(dove, "«bocca» è fatta di sole cifre, una ogni 40 millesimi, e va insieme a «dura».");
      if (m.chi !== undefined) azione(m, dove);
      else if (m.gesto !== undefined || m.guarda !== undefined || m.faccia !== undefined) no(dove, "c'è un gesto, uno sguardo o una faccia, ma non c'è «chi».");
      if (m.inquadra !== undefined) inquadra(m.inquadra, dove);
      if (typeof m.pausa === "number" && m.dice === undefined) for (const a of [m, ...(Array.isArray(m.mentre) ? m.mentre.filter(cosa) : [])]) {
        const M = typeof a.gesto === "string" ? GESTI[a.gesto]?.mossa : undefined;
        if (M && !M.ripete && m.pausa < M.lunga) occhio(dove, `«${a.gesto as string}» dura ${M.lunga.toFixed(1)} secondi e il silenzio ${m.pausa}: finirà nel momento dopo. Senza «pausa» il silenzio dura quanto serve.`);
      }
      if (m.voce !== undefined && fra(m.voce, Object.keys(VOCE), dove, "un modo di dirla") && m.dice === undefined) no(dove, "«voce» dice come si dice una battuta, e qui la battuta non c'è.");
      if (m.luce !== undefined && fra(m.luce, Object.keys(LUCI), dove, "una cosa che fa la luce")) {
        if (m.luce === "alba") { if (L && !L.luogo.giorno) no(dove, `in «${s.luogo as string}» è sempre sera. L'alba per adesso c'è solo in: ${elenco(DI_GIORNO)}.`); else if (giorno) no(dove, "è già giorno."); giorno = true; }
        else if (buio) no(dove, "la luce è già spenta: per riaccenderla serve una scena nuova.");
        else if (m.luce === "spenta") buio = true;
      }
      if (m.mentre !== undefined) {
        if (!Array.isArray(m.mentre)) no(dove, "«mentre» è un elenco: [{ \"chi\": …, \"guarda\": … }].");
        else m.mentre.forEach((a: unknown, j) => { const d = `${dove}, mentre ${j + 1}`; if (!cosa(a)) return no(d, "dev'essere un oggetto con «chi»."); campi(a, "azione", d); if (a.chi === m.chi) no(d, `«${a.chi as string}» è già quello del momento: scrivi lì gesto, guarda e faccia.`); azione(a, d); });
      }
      if (typeof m.inquadra === "string" && m.inquadra.startsWith("da_solo:") && L?.si_va && !fermo) no(dove, "«da_solo» fa vedere il gallo che guarda gli altri andarsene: prima deve fare «resta_indietro».");
      if (m.chi === "gallo" && m.dice !== undefined && m.gesto !== "si_addormenta") dorme = false;
      if (Object.keys(m).length === 0) no(dove, "è vuoto.");
    });
    if (L?.si_va && !errori.length) {
      const M = s.momenti as unknown as Momento[];
      const lunga = M.reduce((t, m) => t + (m.pausa ?? 0.75) + (m.dice ? m.dura ?? quantoDura(m.chi!, m.dice, m.voce) : 0), 2.4);
      const basta = bastaPer(L.si_va[(s.parte_da as string | undefined) ?? Object.keys(L.si_va)[0]]);
      if (lunga > basta) no(qui, `dura circa ${Math.round(lunga)} secondi, e partendo da qui la strada basta per ${basta}. ${s.parte_da && s.parte_da !== Object.keys(L.si_va)[0] ? `Parti da «${Object.keys(L.si_va)[0]}», o dividila` : "Dividila"} in due scene.`);
    }
    const parlano = s.momenti.filter((m: unknown) => cosa(m) && m.dice !== undefined) as Cosa[];
    if (parlano.length > 5 && !s.momenti.some((m: unknown) => cosa(m) && m.inquadra !== undefined)) occhio(qui, "non c'è nemmeno uno stacco: dopo cinque battute conviene cambiare inquadratura, almeno sulla frase che conta.");
  });
  return { errori, avvisi, copione: errori.length ? null : (dati as unknown as Copione), K };
}
