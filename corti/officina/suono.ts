// officina/suono.ts — i suoni di un corto, un pezzo alla volta: grilli, aria, il ronzio della luce, gli scatti, la latta, e le voci se ci sono. Puro.
//
// Si chiede da quale campione a quale: un corto di dieci minuti non deve stare tutto in memoria. Stesso corto, stesso suono.

import { clamp, dado, lerp } from "../motore/numeri";
import type { Corto, Pezzo } from "../copione/componi";
import { FOTOGRAMMI } from "../grammatica";
import { type Suoni, chiave } from "../voci/copione";

export const CAMPIONI = 48000;
const GIRO = 2 * Math.PI;
/** I rumori lunghi sono un nastro di undici secondi che gira, coi capi sfumati uno nell'altro. */
const NASTRO = 11 * CAMPIONI;

/** Che cosa si sente in un posto, da 0 a 1 circa. */
interface Aria { grilli: number; ronzio: number; foglie: number; aria: number; /** la bici elettrica che va */ bici?: number }
const NOTTE: Aria = { grilli: 1, ronzio: 1, foglie: 0, aria: 1 };
const DOVE: Record<string, Aria> = {
  panchina: NOTTE, tettoia: NOTTE,
  ciclabile: { grilli: 0.4, ronzio: 0, foglie: 0.35, aria: 1, bici: 1 }, ciclabile_lampione: { grilli: 0.4, ronzio: 0.6, foglie: 0.35, aria: 1 },
  osteria: { grilli: 0.35, ronzio: 0.7, foglie: 0.1, aria: 1 }, bar: { grilli: 0.45, ronzio: 0.6, foglie: 0.25, aria: 1 }, bar_panca: { grilli: 0.45, ronzio: 0.5, foglie: 0.25, aria: 1 }, bar_tramonto: { grilli: 0.12, ronzio: 0, foglie: 0.7, aria: 1.2 },
};
const CAMPETTO: Aria = { grilli: 0.8, ronzio: 0.4, foglie: 1, aria: 0.7 };
const GRILLI = [[4300, 0.92, 0.1, 0.02, 0.25], [4720, 1.27, 0.5, 0.014, 0.8], [3950, 1.71, 0.9, 0.009, 0.55]] as const;
const RIMBALZI = [[0.47, 0.34], [0.68, 0.17], [0.8, 0.08]] as const;
const LATTA = [[1180, 0.6, 0.05], [2730, 0.5, 0.04], [4410, 0.35, 0.025], [6900, 0.2, 0.015]] as const;

/** Rumore passato fra due filtri dolci, a volume `forza`. */
function nastro(seme: number, basso: number, alto: number, forza: number): Float32Array {
  const r = dado(seme);
  const orlo = CAMPIONI;
  const x = new Float32Array(NASTRO + orlo);
  const [ka, kb] = [1 - Math.exp((-GIRO * alto) / CAMPIONI), 1 - Math.exp((-GIRO * basso) / CAMPIONI)];
  let [a, a2, b, b2] = [0, 0, 0, 0];
  for (let i = 0; i < x.length; i++) {
    a += ka * (r() * 2 - 1 - a);
    a2 += ka * (a - a2);
    b += kb * (a2 - b);
    b2 += kb * (b - b2);
    x[i] = basso ? a2 - b2 : a2;
  }
  const y = x.slice(0, NASTRO);
  for (let i = 0; i < orlo; i++) { const u = i / orlo; y[i] = x[i] * Math.sqrt(u) + x[NASTRO + i] * Math.sqrt(1 - u); }
  let s = 0;
  for (let i = 0; i < NASTRO; i += 7) s += y[i] * y[i];
  const k = forza / Math.sqrt(s / (NASTRO / 7));
  return y.map((v) => v * k);
}

interface Colpo { t: number; forza: number; latta: boolean }
/** Il passero: due o tre cip, poi sta zitto un po'. */
const PASSERI = [[5.3, 0.4, 3900, 0.3, 3], [7.9, 3.1, 4400, 0.75, 2], [11.7, 6.4, 3600, 0.55, 4]] as const;
function passeri(t: number): [number, number] {
  let [l, r] = [0, 0];
  for (const [per, fase, f, pan, quanti] of PASSERI) {
    const x = (t + fase) % per;
    const n = Math.floor(x / 0.21);
    if (n >= quanti) continue;
    const y = x - n * 0.21;
    if (y > 0.085) continue;
    // ogni cip scende di tono in fretta
    const g = 0.03 * Math.sin((Math.PI * y) / 0.085) ** 2 * Math.sin(GIRO * (f * y + (f * 0.35 * y * (0.085 - y)) / 0.085));
    l += g * (1 - pan);
    r += g * pan;
  }
  return [l, r];
}
/** Gli scatti: ogni volta che la luce cambia, e la latta che rimbalza dopo essere caduta. */
export function colpi({ scena, dura }: Pezzo): Colpo[] {
  if (!scena) return [];
  const K: Colpo[] = [];
  const buio = scena.buio ?? Infinity;
  let prima = true;
  for (let n = 0; scena.acceso && n < Math.min(dura, buio) * FOTOGRAMMI; n++) {
    const ora = scena.acceso(n / FOTOGRAMMI);
    if (ora !== prima) K.push({ t: n / FOTOGRAMMI, forza: ora ? 0.06 : 0.1, latta: false });
    prima = ora;
  }
  if (buio < dura) K.push({ t: buio, forza: 0.32, latta: false });
  for (const a of scena.attori) if (a.sospesa && a.sospesa.cade < dura) for (const [d, forza] of RIMBALZI) K.push({ t: a.sospesa.cade + d, forza, latta: true });
  return K;
}

/** `apertura` è il suono già pronto della discesa dall'alto, un canale per orecchio. `voci`: le battute dette, a 48000 campioni. */
export function suona(C: Corto, apertura: readonly Float32Array[] | null, voci?: Suoni | null): (da: number, quanti: number) => [Float32Array, Float32Array] {
  const aria = nastro(3, 0, 60, 0.012);
  const foglie = nastro(8, 900, 5200, 0.0085);
  const K = C.pezzi.map(colpi);
  const dette = C.pezzi.map((p) => p.righe.flatMap((r) => { const suono = voci?.get(chiave(r.chi, r.testo, r.voce)); return suono ? [{ da: Math.round((p.da + r.t) * CAMPIONI), suono }] : []; }));
  const passo = nastro(14, 500, 2600, 0.05);
  const gomme = nastro(17, 160, 900, 0.007);
  const grana = dado(21);
  const rumore = Float32Array.from({ length: 4800 }, () => (grana() + grana() + grana() - 1.5) * 1.4);
  return (da, quanti) => {
    const [L, R] = [new Float32Array(quanti), new Float32Array(quanti)];
    C.pezzi.forEach((p, k) => {
      const inizio = Math.round(p.da * CAMPIONI);
      const lungo = Math.round(p.dura * CAMPIONI);
      const [a, b] = [Math.max(da, inizio), Math.min(da + quanti, inizio + lungo)];
      if (a >= b) return;
      if (p.apertura) {
        if (apertura) for (let i = a; i < b; i++) { L[i - da] += apertura[0][i - inizio] ?? 0; R[i - da] += (apertura[1] ?? apertura[0])[i - inizio] ?? 0; }
        return;
      }
      const q = DOVE[p.luogo ?? ""] ?? CAMPETTO;
      const s = p.scena!;
      const buio = s.buio ?? Infinity;
      const { alba } = s;
      const inSella = q.bici && s.attori.some((x) => x.dove);
      let vicini: Pezzo["rumori"] = [];
      let luce = 1;
      let giorno = 0;
      for (let i = a; i < b; i++) {
        const j = i - inizio;
        const t = j / CAMPIONI;
        if (j % 480 === 0 || i === a) luce = t < buio && (s.acceso?.(t) ?? true) ? 1 : t < buio ? 0.2 : 0;
        if (j % 480 === 0 || i === a) { giorno = !alba || t < alba.da ? 0 : alba.dura ? clamp((t - alba.da) / alba.dura) : 1; vicini = p.rumori?.filter((n) => n.t > t - 0.35 && n.t < t + 0.02); }
        // quando si spegne la luce i grilli tacciono un attimo, poi tornano
        const zitti = t < buio ? 1 : clamp((t - buio - 1.5) / 1.5);
        let [l, r] = [0, 0];
        for (const [f, per, fase, v, pan] of GRILLI) {
          const x = (t + fase + k * 0.37) % per;
          if (x > 0.33) continue;
          const g = v * q.grilli * zitti * (1 - clamp(giorno * 2)) * Math.max(0, Math.sin(GIRO * x * 27)) ** 1.5 * Math.min(1, x / 0.05) * Math.sin(GIRO * f * t);
          l += g * (1 - pan);
          r += g * pan;
        }
        if (q.foglie) {
          const folata = (o: number) => 0.35 + 0.65 * clamp(Math.sin((GIRO * t) / 7.3 + o) * 0.6 + Math.sin((GIRO * t) / 3.1 + 2 * o) * 0.4) ** 1.5;
          l += foglie[i % NASTRO] * q.foglie * folata(0.4);
          r += foglie[(i + 190000) % NASTRO] * q.foglie * folata(1.3);
        }
        if (giorno > 0.45) { const [x, y] = passeri(t); const g = clamp((giorno - 0.45) * 2.5); l += x * g; r += y * g; }
        const z = 0.018 * q.ronzio * luce;
        const sotto = z ? z * (Math.sin(GIRO * 100 * t) + 0.6 * Math.sin(GIRO * 200 * t) + 0.35 * Math.sin(GIRO * 300 * t) + 0.2 * Math.sin(GIRO * 700 * t)) : 0;
        l += sotto + aria[i % NASTRO] * q.aria;
        r += sotto + aria[(i + 900) % NASTRO] * q.aria;
        for (const c of K[k]) {
          const x = t - c.t;
          if (x < 0 || x > 0.35) continue;
          const g = rumore[Math.floor(x * CAMPIONI) % rumore.length];
          const y = c.forza * (c.latta ? LATTA.reduce((w, [f, m, d]) => w + m * Math.sin(GIRO * f * x) * Math.exp(-x / d), 0.4 * g * Math.exp(-x / 0.006)) : Math.exp(-x / 0.012) * (0.5 * g + Math.sin(GIRO * 170 * x)));
          l += y;
          r += y;
        }
        for (const n of vicini ?? []) {
          const x = t - n.t;
          if (x < 0 || x > 0.33) continue;
          const g = passo[(Math.floor(x * CAMPIONI) + Math.floor(n.t * 7919) * 37) % NASTRO];
          const y = n.che === "passo" ? n.forza * (0.085 * Math.sin(GIRO * (62 + 18 * n.forza) * x) * Math.exp(-x / 0.026) + 1.1 * g * Math.exp(-x / 0.018) + 0.3 * g * Math.exp(-(((x - 0.12) / 0.055) ** 2)))
            : n.forza * (n.che === "unghia" ? 0.05 : 0.018) * rumore[Math.floor(x * CAMPIONI) % rumore.length] * Math.exp(-x / 0.0022);
          l += y * 0.9;
          r += y;
        }
        if (inSella) {
          const f = GIRO * 148 * t + 0.76 * Math.sin(GIRO * 0.37 * t);
          const m = 0.009 * (0.5 * Math.sin(f) + 0.35 * Math.sin(2 * f + 0.4) + 0.12 * Math.sin(5 * f)) + gomme[i % NASTRO];
          l += m;
          r += m * 0.75;
        }
        // da una scena all'altra il suono non fa scalini
        const orlo = 1.6 * lerp(0, 1, clamp(Math.min(t, p.dura - t) / 0.04));
        L[i - da] = Math.tanh(l * orlo);
        R[i - da] = Math.tanh(r * orlo);
      }
      // le voci stanno in mezzo, sopra i suoni del posto
      for (const v of dette[k]) for (let i = Math.max(a, v.da); i < Math.min(b, v.da + v.suono.length); i++) { const x = v.suono[i - v.da]; L[i - da] = Math.max(-1, Math.min(1, L[i - da] + x)); R[i - da] = Math.max(-1, Math.min(1, R[i - da] + x)); }
    });
    return [L, R];
  };
}
