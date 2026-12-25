// voci/parla.ts — le voci viste dalla pagina: ci sono? quanto pesano? accendile, e falle dire un copione.

import type { Catalogo } from "../copione/catalogo";
import type { Copione } from "../copione/formato";
import { type Suoni, battute, conVoci, timbro } from "./copione";
import { type Domanda, type Elenco, type Risposta, SCAFFALE } from "./lavoratore";
import type { Detta } from "./motore";

export interface Voci {
  /** quanto c'è da scaricare, in MB; 0 se il browser ce le ha già */
  mb: number;
  accendi: (avanza: (mb: number) => void) => Promise<void>;
  /** Il copione coi tempi delle voci, e i suoni. `basta` ferma fra una battuta e l'altra. Le battute che non riescono restano coi sottotitoli. */
  dillo: (C: Copione, K: Catalogo, avanza: (fatte: number, tutte: number) => void, basta: () => boolean) => Promise<{ copione: Copione; suoni: Suoni; zitte: string[] } | null>;
}
/** Le voci di questo sito, o null se qui non ci sono (la pagina aperta da un file, o dentro Claude). */
export async function voci(codice: string): Promise<Voci | null> {
  if (!/^https?:$/.test(location.protocol) || typeof Worker === "undefined") return null;
  const base = new URL("voci/", location.href.split("#")[0]).href;
  const elenco = await fetch(`${base}elenco.json`).then((r) => (r.ok ? (r.json() as Promise<Elenco>) : null)).catch(() => null);
  if (!elenco?.file) return null;
  const tutto = Object.values(elenco.file).reduce((s, x) => s + x, 0);
  const gia = typeof caches === "undefined" ? 0 : await caches.open(SCAFFALE(elenco.versione)).then((c) => c.keys()).then((k) => k.length).catch(() => 0);
  const attesa = new Map<number, { ok: (d: Detta) => void; no: (e: Error) => void }>();
  /** quello che si è già detto non si ridice: cambiare una battuta costa solo quella */
  const dette = new Map<string, Detta>();
  let w: Worker | null = null;
  let acceso: Promise<void> | null = null;
  let n = 0;
  const manda = (d: Domanda) => w!.postMessage(d);
  const accendi: Voci["accendi"] = (avanza) => acceso ??= new Promise<void>((ok, no) => {
    const url = URL.createObjectURL(new Blob([codice], { type: "text/javascript" }));
    w = new Worker(url, { type: "module" });
    const male = (e: Error) => { acceso = null; w?.terminate(); w = null; URL.revokeObjectURL(url); no(e); for (const x of attesa.values()) x.no(e); attesa.clear(); };
    w.onerror = (e) => male(new Error(e.message || "le voci si sono fermate"));
    w.onmessage = ({ data }: MessageEvent<Risposta>) => {
      if ("arrivati" in data) return avanza(data.arrivati / 1e6);
      if ("pronto" in data) return ok();
      const chi = "i" in data && data.i !== undefined ? attesa.get(data.i) : undefined;
      if ("guaio" in data) return chi ? (attesa.delete(data.i!), chi.no(new Error(data.guaio))) : male(new Error(data.guaio));
      attesa.delete(data.i);
      chi?.ok(data);
    };
    manda({ base, elenco });
  });
  return {
    mb: gia >= Object.keys(elenco.file).length ? 0 : Math.ceil(tutto / 1e6),
    accendi,
    dillo: async (C, K, avanza, basta) => {
      await accendi(() => {});
      const B = battute(C, K);
      const zitte: string[] = [];
      const qui = new Map<string, Detta>();
      for (const [k, b] of B.entries()) {
        if (basta()) return null;
        avanza(k, B.length);
        const nome = `${b.voce}|${b.entro ?? ""}|${b.chiave}`;
        try {
          if (!dette.has(nome)) dette.set(nome, await new Promise<Detta>((ok, no) => { const i = n++; attesa.set(i, { ok, no }); manda({ i, testo: b.testo, timbro: timbro(b.voce), modo: b.modo, entro: b.entro }); }));
          qui.set(b.chiave, dette.get(nome)!);
        } catch (e) { if (!w) throw e; zitte.push(b.testo); }
      }
      return basta() ? null : { copione: conVoci(C, qui), suoni: new Map([...qui].map(([k, d]) => [k, d.suono])), zitte };
    },
  };
}
