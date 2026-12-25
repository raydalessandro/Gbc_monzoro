// motore/solido/maglia.ts — le superfici: griglie di punti che diventano triangoli. Puro, si prova senza schermo.
//
// Tutto si costruisce con una griglia (`foglio`): tubi, corpi tondi, stoffe, muri. Ogni punto porta il colore, il posto che
// aveva A RIPOSO (la grana del colore sta attaccata lì: se il braccio si muove, la grana va con lui), il pennello con cui si
// dipinge e il numero del pezzo: dove due pezzi diversi si toccano passa la riga d'inchiostro.

import { type M3, type V3, FERMA, croce, gira, lungoY, meno, morbida, per, piu, unita } from "./vet";

/** I pennelli: come si dipinge una superficie (pittore.ts li conosce per numero). */
export const PENNELLO = { liscio: 0, stoffa: 1, capelli: 2, viso: 3, terra: 4, pietra: 5, legno: 6, foglia: 7, muro: 8, acqua: 9, luce: 10, tetto: 11, erba: 12, fronda: 13, intonaco: 14, rupe: 15, pelo: 16, balza: 17 } as const;
export type Pennello = keyof typeof PENNELLO;

/** Numeri per punto: posto 3, normale 3, riposo 3, colore 3, pennello, pezzo. */
export const PASSO = 14;

export type Colore = readonly [number, number, number];
export const colore = (h: string): Colore => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as unknown as Colore;
export const mescola = (a: Colore, b: Colore, u: number): Colore => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

export interface Modo {
  col: Colore | ((u: number, v: number) => Colore);
  con?: Pennello;
  /** il numero del pezzo, 1…254: fra due numeri diversi passa l'inchiostro. 0: mai inchiostro */
  id?: number;
}

/** Un posto nel mondo: dov'è e com'è girato. */
export interface Posto {
  o: V3;
  R: M3;
}

export class Maglia {
  v = new Float32Array(PASSO * 4096);
  t = new Uint32Array(3 * 8192);
  /** quanti punti, e quanti indici */
  nv = 0;
  nt = 0;
  /** i posti segnati mentre si costruisce: le teste, le mani, una bocca. Chi viene dopo ci può attaccare qualcosa */
  readonly segni = new Map<string, Posto>();
  private R: M3 = FERMA;
  private O: V3 = [0, 0, 0];

  /** Quello che si costruisce dentro `fai` sta nel posto `o`, girato di `r`. Si può mettere uno dentro l'altro. */
  dove(o: V3, r: M3, fai: () => void): void {
    const [R, O] = [this.R, this.O];
    this.O = piu(O, gira(R, o));
    this.R = [gira(R, r[0]), gira(R, r[1]), gira(R, r[2])];
    fai();
    [this.R, this.O] = [R, O];
  }
  /** Segna il posto dove si sta costruendo, con un nome. */
  segna(nome: string): void {
    this.segni.set(nome, { o: this.O, R: this.R });
  }
  private posto(punti: number, indici: number): void {
    if ((this.nv + punti) * PASSO > this.v.length) {
      const n = new Float32Array(Math.max(this.v.length * 2, (this.nv + punti) * PASSO));
      n.set(this.v);
      this.v = n;
    }
    if (this.nt + indici > this.t.length) {
      const n = new Uint32Array(Math.max(this.t.length * 2, this.nt + indici));
      n.set(this.t);
      this.t = n;
    }
  }
  punto(p: V3, n: V3, r: V3, c: Colore, con: number, id: number): number {
    this.posto(1, 0);
    const q = gira(this.R, p);
    const m = gira(this.R, n);
    this.v.set([q[0] + this.O[0], q[1] + this.O[1], q[2] + this.O[2], m[0], m[1], m[2], r[0], r[1], r[2], c[0], c[1], c[2], con, id], this.nv * PASSO);
    return this.nv++;
  }
  triangolo(a: number, b: number, c: number): void {
    this.posto(0, 3);
    this.t[this.nt++] = a;
    this.t[this.nt++] = b;
    this.t[this.nt++] = c;
  }

  /**
   * Un foglio di nu × nv quadretti: `f(u, v)` dà il punto, u e v da 0 a 1. `tondo`: il bordo u=1 si richiude su u=0.
   * `riposo` dice dove sta la grana (se non c'è, nel punto stesso). La faccia buona è quella da cui u gira in senso antiorario e v sale.
   */
  foglio(nu: number, nv: number, f: (u: number, v: number) => V3, { col, con = "liscio", id = 1 }: Modo, { tondo = false, specchio = false, riposo }: { tondo?: boolean; /** taglia i quadretti sull'altra diagonale: serve alla fodera, che è lo stesso foglio visto da dietro e senza questo lo buca nelle pieghe */ specchio?: boolean; riposo?: (u: number, v: number) => V3 } = {}): void {
    const G: V3[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) G.push(f(tondo && i === nu ? 0 : i / nu, j / nv));
    const g = (i: number, j: number) => G[j * (nu + 1) + i];
    const k = PENNELLO[con];
    const da = this.nv;
    const poli = new Map<number, V3>();
    const polo = (j: number): V3 => {
      let s = poli.get(j);
      if (s) return s;
      s = [0, 0, 0];
      for (let i = 0; i < nu; i++) s = piu(s, croce(meno(g(i + 1, j), g(i, j)), meno(g(i, Math.min(nv, j + 1)), g(i, Math.max(0, j - 1)))));
      poli.set(j, s);
      return s;
    };
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const du = tondo ? meno(g((i + 1) % nu, j), g((i - 1 + nu) % nu, j)) : meno(g(Math.min(nu, i + 1), j), g(Math.max(0, i - 1), j));
        const dv = meno(g(i, Math.min(nv, j + 1)), g(i, Math.max(0, j - 1)));
        let n = croce(du, dv);
        if (Math.hypot(...n) < 1e-12) {
          // al polo i punti coincidono: la normale è la media di quelle dell'anello accanto (su una cima piatta guarda in su, su una punta esce dalla punta)
          if (j === 0 || j === nv) n = polo(j ? nv - 1 : 1);
          if (Math.hypot(...n) < 1e-12) n = j === 0 ? meno(g(i, 0), g(i, 1)) : meno(g(i, j), g(i, j - 1));
        }
        const p = g(i, j);
        this.punto(p, unita(n), riposo ? riposo(i / nu, j / nv) : p, typeof col === "function" ? col(i / nu, j / nv) : col, k, id);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = da + j * (nu + 1) + i;
        const [b, c, d] = [a + 1, a + nu + 2, a + nu + 1];
        this.triangolo(a, b, specchio ? d : c);
        if (specchio) this.triangolo(b, c, d);
        else this.triangolo(a, c, d);
      }
  }

  /** Un corpo tondo attorno a una riga: anelli [x, y, z, raggio, raggio avanti-dietro?]. `avanti` tiene fermo il giro della grana; `rilievo` ingrossa o stringe punto per punto (le pieghe). */
  tubo(P: readonly (readonly number[])[], modo: Modo, { giro = 12, fitto = 4, avanti = [0, 0, 1] as V3, capi = true, quadro = 1, riposo = [0, 0, 0] as V3, rilievo = undefined as ((u: number, v: number) => number) | undefined } = {}): void {
    const C = P.length > 2 ? morbida(P, fitto) : P.map((p) => [...p]);
    const N = C.length - 1;
    const c3 = (i: number): V3 => C[i] as unknown as V3;
    const B: M3[] = C.map((_, i) => lungoY(meno(c3(Math.min(N, i + 1)), c3(Math.max(0, i - 1))), avanti));
    let L = 0;
    const lung = C.map((_, i) => (i ? (L += Math.hypot(...meno(c3(i), c3(i - 1)))) : 0));
    // i capi tondi: due anelli che si stringono, prima e dopo
    const anelli = C.map((c, i) => ({ c: c3(i), b: B[i], rx: c[3], rz: c[4] ?? c[3], l: lung[i] }));
    if (capi) {
      const cap = (i: number, s: number) =>
        [0.5, 0.86, 1].map((a, n) => {
          const q = anelli[i];
          const k = [0.866, 0.5, 0.001][n];
          return { ...q, c: piu(q.c, per(q.b[1], s * a * Math.min(q.rx, q.rz))), rx: q.rx * k, rz: q.rz * k, l: q.l + s * a * q.rx };
        });
      const [prima, poi] = [cap(0, -1).reverse(), cap(N, 1)];
      anelli.unshift(...prima);
      anelli.push(...poi);
    }
    const n = anelli.length - 1;
    this.foglio(
      giro,
      n,
      (u, v) => {
        const q = anelli[Math.round(v * n)];
        const a = u * Math.PI * 2;
        let [x, z] = [Math.sin(a), Math.cos(a)];
        if (quadro !== 1) [x, z] = [Math.sign(x) * Math.abs(x) ** quadro, Math.sign(z) * Math.abs(z) ** quadro];
        const k = rilievo ? rilievo(u, v) : 1;
        return piu(q.c, piu(per(q.b[0], x * q.rx * k), per(q.b[2], z * q.rz * k)));
      },
      modo,
      { tondo: true, riposo: (u, v) => { const q = anelli[Math.round(v * n)]; return [riposo[0] + Math.sin(u * 6.2832) * q.rx, riposo[1] + q.l, riposo[2] + Math.cos(u * 6.2832) * q.rz]; } },
    );
  }

  /** Una palla schiacciata come si vuole. */
  palla(c: V3, [rx, ry, rz]: V3, modo: Modo, nu = 16, nv = 10): void {
    this.foglio(nu, nv, (u, v) => {
      const [a, b] = [u * Math.PI * 2, (v - 0.5) * Math.PI];
      return [c[0] + Math.sin(a) * Math.cos(b) * rx, c[1] + Math.sin(b) * ry, c[2] + Math.cos(a) * Math.cos(b) * rz];
    }, modo, { tondo: true });
  }

  /** Un pezzo piano, dato dai quattro angoli in senso antiorario visti da fuori. */
  quadro(a: V3, b: V3, c: V3, d: V3, modo: Modo, n = 1, m = n): void {
    const ab = (p: V3, q: V3, u: number): V3 => piu(p, per(meno(q, p), u));
    this.foglio(n, m, (u, v) => ab(ab(a, b, u), ab(d, c, u), v), modo);
  }
  /** Una scatola, col centro della base in `c`: larga, alta, profonda. */
  scatola(c: V3, [w, h, d]: V3, modo: Modo, n = 1): void {
    const p = (x: number, y: number, z: number): V3 => [c[0] + (x * w) / 2, c[1] + y * h, c[2] + (z * d) / 2];
    this.quadro(p(-1, 0, 1), p(1, 0, 1), p(1, 1, 1), p(-1, 1, 1), modo, n);
    this.quadro(p(1, 0, -1), p(-1, 0, -1), p(-1, 1, -1), p(1, 1, -1), modo, n);
    this.quadro(p(1, 0, 1), p(1, 0, -1), p(1, 1, -1), p(1, 1, 1), modo, n);
    this.quadro(p(-1, 0, -1), p(-1, 0, 1), p(-1, 1, 1), p(-1, 1, -1), modo, n);
    this.quadro(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), modo, n);
    this.quadro(p(-1, 0, -1), p(1, 0, -1), p(1, 0, 1), p(-1, 0, 1), modo, n);
  }
}
