// motore/solido/pittore.ts — dalle superfici (maglia.ts) al quadro dipinto. Gira solo nel browser.
//
// Il mondo è fatto di volumi veri: la camera va dove vuole e niente può scattare, perché non c'è niente che cambia disegno da
// un'angolazione all'altra. L'aspetto (pigmento, luce, inchiostro, aria) lo danno i programmi di pennelli.ts.

import { type Aria, MODI } from "./aria";
import { type Maglia, PASSO } from "./maglia";
import { ANGOLI, FINITURA, FOGLIO_V, OMBRA_F, OMBRA_V, PUNTI, VERTICI } from "./pennelli";
import { type Lume, type M4, type Nebbia, type Ora, type Ripresa, matriceSole, matrici, profilo } from "./quadro";
import type { V3 } from "./vet";
import { unita } from "./vet";

export interface DaDipingere {
  ripresa: Ripresa;
  ora: Ora;
  tempo: number;
  /** che aria tira: uguale per l'erba, le foglie e i vestiti */
  vento: Aria;
  lumi?: readonly Lume[];
  nebbia?: Nebbia;
  /** i camini accesi, fino a sei: da dove esce il fumo e quanto è (1: nove metri di pennacchio) */
  fumi?: readonly { dove: V3; quanto: number }[];
  /** dove poggia chi c'è: x, y, z, quanto è largo il contatto */
  piedi?: readonly (readonly [number, number, number, number])[];
  /** le ombre portate: attorno a che punto, e fin dove (m) */
  ombre?: { attorno: V3; raggio: number };
}
/** Una maglia già sulla scheda. */
export interface Caricata {
  vao: WebGLVertexArrayObject;
  n: number;
  /** i mucchi vicini di triangoli, con la loro scatola: quelli che la camera non vede non si dipingono */
  mucchi?: readonly Mucchio[];
}
interface Mucchio {
  da: number;
  n: number;
  /** la scatola: x, y, z minimi e massimi */
  s: readonly number[];
}
/** Quanti triangoli per mucchio, e di quanto il vento può spingere un punto fuori dalla sua scatola (metri). */
const PER_MUCCHIO = 5000;
const SPORGE = 0.8;

/** Divide i triangoli in mucchi, tagliando sempre dal lato più lungo. Riordina gli indici, non cambia nessun punto. */
export function ammucchia(v: Float32Array, t: Uint32Array, nt: number): { t: Uint32Array; mucchi: Mucchio[] } {
  const quanti = nt / 3;
  const C = new Float32Array(quanti * 3);
  for (let i = 0; i < quanti; i++) for (let k = 0; k < 3; k++) C[i * 3 + k] = (v[t[i * 3] * PASSO + k] + v[t[i * 3 + 1] * PASSO + k] + v[t[i * 3 + 2] * PASSO + k]) / 3;
  const chi = Uint32Array.from({ length: quanti }, (_, i) => i);
  const mucchi: Mucchio[] = [];
  const spacca = (da: number, a: number): void => {
    const [min, max] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    for (let i = da; i < a; i++) for (let k = 0; k < 3; k++) { const x = C[chi[i] * 3 + k]; if (x < min[k]) min[k] = x; if (x > max[k]) max[k] = x; }
    const lati = [0, 1, 2].map((k) => max[k] - min[k]);
    const k = lati.indexOf(Math.max(...lati));
    if (a - da > PER_MUCCHIO && lati[k] > 0) {
      // chi sta sotto la media di qua, gli altri di là
      let somma = 0;
      for (let i = da; i < a; i++) somma += C[chi[i] * 3 + k];
      const taglio = somma / (a - da);
      let m = da;
      for (let i = da; i < a; i++) if (C[chi[i] * 3 + k] < taglio) { const x = chi[i]; chi[i] = chi[m]; chi[m++] = x; }
      if (m > da && m < a) {
        spacca(da, m);
        spacca(m, a);
        return;
      }
    }
    const s = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = da; i < a; i++) for (let j = 0; j < 3; j++) for (let q = 0; q < 3; q++) { const x = v[t[chi[i] * 3 + j] * PASSO + q]; if (x < s[q]) s[q] = x; if (x > s[q + 3]) s[q + 3] = x; }
    mucchi.push({ da: da * 3, n: (a - da) * 3, s: s.map((x, q) => x + (q < 3 ? -SPORGE : SPORGE)) });
  };
  if (quanti) spacca(0, quanti);
  const out = new Uint32Array(nt);
  chi.forEach((c, i) => out.set(t.subarray(c * 3, c * 3 + 3), i * 3));
  return { t: out, mucchi };
}
/** Se una scatola può stare nel quadro: fuori è fuori quando tutti gli spigoli stanno oltre lo stesso bordo. */
export function siVede(M: M4, s: readonly number[]): boolean {
  let fuori = 63;
  for (let i = 0; i < 8 && fuori; i++) {
    const [x, y, z] = [s[i & 1 ? 3 : 0], s[i & 2 ? 4 : 1], s[i & 4 ? 5 : 2]];
    const p = [0, 1, 2, 3].map((r) => M[r] * x + M[r + 4] * y + M[r + 8] * z + M[r + 12]);
    fuori &= (p[0] < -p[3] ? 1 : 0) | (p[0] > p[3] ? 2 : 0) | (p[1] < -p[3] ? 4 : 0) | (p[1] > p[3] ? 8 : 0) | (p[2] < -p[3] ? 16 : 0) | (p[2] > p[3] ? 32 : 0);
  }
  return !fuori;
}
type G = WebGL2RenderingContext;
const LATO_BUIO = 2048;
/** il piano più vicino e il più lontano che si vedono, in metri */
const PIANI = [0.08, 24000] as const;

class Programma {
  readonly p: WebGLProgram;
  private readonly u = new Map<string, WebGLUniformLocation | null>();
  constructor(
    private readonly g: G,
    v: string,
    f: string,
  ) {
    this.p = g.createProgram()!;
    for (const [tipo, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]] as const) {
      const x = g.createShader(tipo)!;
      g.shaderSource(x, s);
      g.compileShader(x);
      if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(`pennello: ${g.getShaderInfoLog(x)}`);
      g.attachShader(this.p, x);
    }
    g.linkProgram(this.p);
    if (!g.getProgramParameter(this.p, g.LINK_STATUS)) throw new Error(`pennello: ${g.getProgramInfoLog(this.p)}`);
  }
  usa(): this {
    this.g.useProgram(this.p);
    return this;
  }
  private dove(n: string): WebGLUniformLocation | null {
    if (!this.u.has(n)) this.u.set(n, this.g.getUniformLocation(this.p, n));
    return this.u.get(n)!;
  }
  /** Un numero, un vettore (di 2, 3 o 4), una matrice. */
  dai(valori: Record<string, number | readonly number[] | M4>): this {
    const { g } = this;
    for (const [n, x] of Object.entries(valori)) {
      const l = this.dove(n);
      if (typeof x === "number") g.uniform1f(l, x);
      else if (x.length === 16 && x instanceof Float32Array) g.uniformMatrix4fv(l, false, x);
      else if (x.length === 2) g.uniform2fv(l, x as number[]);
      else if (x.length === 3) g.uniform3fv(l, x as number[]);
      else g.uniform4fv(l, x as number[]);
    }
    return this;
  }
  interi(valori: Record<string, number>): this {
    for (const [n, x] of Object.entries(valori)) this.g.uniform1i(this.dove(n), x);
    return this;
  }
  tanti(n: string, quanti: 3 | 4, x: number[]): this {
    if (x.length) this.g[quanti === 3 ? "uniform3fv" : "uniform4fv"](this.dove(`${n}[0]`), x);
    return this;
  }
}

export class Pittore {
  readonly tela: HTMLCanvasElement;
  private readonly g: G;
  private readonly corpo: Programma;
  private readonly ombra: Programma;
  private readonly angoli: Programma;
  private readonly fine: Programma;
  private readonly quadro: { fb: WebGLFramebuffer; tinta: WebGLTexture; forma: WebGLTexture; fondo: WebGLTexture };
  private readonly mezzo: { fb: WebGLFramebuffer; t: WebGLTexture; w: number; h: number };
  private readonly buio: { fb: WebGLFramebuffer; t: WebGLTexture };
  private readonly foglio: WebGLVertexArrayObject;
  private readonly visi: WebGLTexture;
  private mobile?: { v: WebGLBuffer; t: WebGLBuffer; vao: WebGLVertexArrayObject };

  /** `fitto`: quanti punti veri per ogni punto del quadro (i bordi vengono lisci perché poi si rimpicciolisce) */
  constructor(
    readonly w: number,
    readonly h: number,
    readonly fitto = 2,
  ) {
    this.tela = document.createElement("canvas");
    this.tela.width = Math.round(w * fitto);
    this.tela.height = Math.round(h * fitto);
    const g = this.tela.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!g) throw new Error("qui non c'è WebGL 2: il mondo in volume non si può dipingere");
    this.g = g;
    this.corpo = new Programma(g, VERTICI, PUNTI);
    this.ombra = new Programma(g, OMBRA_V, OMBRA_F);
    this.angoli = new Programma(g, FOGLIO_V, ANGOLI);
    this.fine = new Programma(g, FOGLIO_V, FINITURA);
    const [W, H] = [this.tela.width, this.tela.height];
    const tinta = this.immagine(g.RGBA8, W, H, g.RGBA, g.UNSIGNED_BYTE);
    const forma = this.immagine(g.RGBA8, W, H, g.RGBA, g.UNSIGNED_BYTE);
    const fondo = this.immagine(g.DEPTH_COMPONENT32F, W, H, g.DEPTH_COMPONENT, g.FLOAT);
    const fb = g.createFramebuffer()!;
    g.bindFramebuffer(g.FRAMEBUFFER, fb);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tinta, 0);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, g.TEXTURE_2D, forma, 0);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, fondo, 0);
    g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]);
    this.quadro = { fb, tinta, forma, fondo };
    // gli angoli in penombra, a mezza misura
    const [mw, mh] = [Math.ceil(W / 2), Math.ceil(H / 2)];
    g.getExtension("EXT_color_buffer_float");
    const mt = this.immagine(g.RG16F, mw, mh, g.RG, g.HALF_FLOAT);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    const mf = g.createFramebuffer()!;
    g.bindFramebuffer(g.FRAMEBUFFER, mf);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, mt, 0);
    this.mezzo = { fb: mf, t: mt, w: mw, h: mh };
    const t = this.immagine(g.DEPTH_COMPONENT24, LATO_BUIO, LATO_BUIO, g.DEPTH_COMPONENT, g.UNSIGNED_INT);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_FUNC, g.LEQUAL);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    const fo = g.createFramebuffer()!;
    g.bindFramebuffer(g.FRAMEBUFFER, fo);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, t, 0);
    g.drawBuffers([g.NONE]);
    this.buio = { fb: fo, t };
    this.foglio = g.createVertexArray()!;
    g.bindVertexArray(this.foglio);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    for (const q of [this.angoli, this.fine].map((x) => g.getAttribLocation(x.p, "p"))) {
      g.enableVertexAttribArray(q);
      g.vertexAttribPointer(q, 2, g.FLOAT, false, 0, 0);
    }
    this.visi = this.immagine(g.RGBA8, 1, 1, g.RGBA, g.UNSIGNED_BYTE);
    g.bindVertexArray(null);
  }

  private immagine(dentro: number, w: number, h: number, come: number, tipo: number): WebGLTexture {
    const { g } = this;
    const t = g.createTexture()!;
    g.bindTexture(g.TEXTURE_2D, t);
    g.texImage2D(g.TEXTURE_2D, 0, dentro, w, h, 0, come, tipo, null);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.NEAREST], [g.TEXTURE_MAG_FILTER, g.NEAREST], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
    return t;
  }
  private colonne(): void {
    const { g } = this;
    [3, 3, 3, 3, 2].reduce((da, n, i) => {
      g.enableVertexAttribArray(i);
      g.vertexAttribPointer(i, n, g.FLOAT, false, PASSO * 4, da * 4);
      return da + n;
    }, 0);
  }
  /** Mette sulla scheda una maglia che non cambia. */
  carica(m: Maglia): Caricata {
    const { g } = this;
    const { t, mucchi } = ammucchia(m.v, m.t, m.nt);
    const vao = g.createVertexArray()!;
    g.bindVertexArray(vao);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, m.v.subarray(0, m.nv * PASSO), g.STATIC_DRAW);
    this.colonne();
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ELEMENT_ARRAY_BUFFER, t, g.STATIC_DRAW);
    g.bindVertexArray(null);
    return { vao, n: m.nt, mucchi };
  }
  /** Quella che cambia a ogni fotogramma: i personaggi. */
  private aggiorna(m: Maglia): Caricata {
    const { g } = this;
    this.mobile ??= { v: g.createBuffer()!, t: g.createBuffer()!, vao: g.createVertexArray()! };
    g.bindVertexArray(this.mobile.vao);
    g.bindBuffer(g.ARRAY_BUFFER, this.mobile.v);
    g.bufferData(g.ARRAY_BUFFER, m.v.subarray(0, m.nv * PASSO), g.DYNAMIC_DRAW);
    this.colonne();
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.mobile.t);
    g.bufferData(g.ELEMENT_ARRAY_BUFFER, m.t.subarray(0, m.nt), g.DYNAMIC_DRAW);
    g.bindVertexArray(null);
    return { vao: this.mobile.vao, n: m.nt };
  }
  /** I visi dipinti: quattro per tela (in basso a sinistra, a destra, sopra…). */
  mettiVisi(k: HTMLCanvasElement): void {
    const { g } = this;
    g.bindTexture(g.TEXTURE_2D, this.visi);
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, k);
    g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }

  dipingi(d: DaDipingere, ferme: readonly Caricata[], mobile: Maglia): HTMLCanvasElement {
    const { g } = this;
    const [W, H] = [this.tela.width, this.tela.height];
    const prop = W / H;
    const tutte = [...(mobile.nt ? [this.aggiorna(mobile)] : []), ...ferme];
    const M = matrici(d.ripresa, prop);
    const sole = unita(d.ora.sole);
    const aria_ = [MODI[d.vento.modo], d.vento.forza, d.vento.verso, d.vento.seme ?? 0];
    // prima chi è vicino: quello che copre non si dipinge due volte
    const o = d.ripresa.da;
    const distanza = (s: readonly number[]) => Math.hypot(...[0, 1, 2].map((k) => Math.max(s[k] - o[k], 0, o[k] - s[k + 3])));
    const tira = (vista: M4) => {
      const giro: { vao: WebGLVertexArrayObject; da: number; n: number; q: number }[] = [];
      for (const { vao, n, mucchi } of tutte) {
        if (!mucchi) giro.push({ vao, da: 0, n, q: -1 });
        else for (const m of mucchi) if (siVede(vista, m.s)) giro.push({ vao, da: m.da, n: m.n, q: distanza(m.s) });
      }
      giro.sort((a, b) => a.q - b.q);
      let ultimo: WebGLVertexArrayObject | null = null;
      for (const { vao, da, n } of giro) {
        if (vao !== ultimo) g.bindVertexArray((ultimo = vao));
        g.drawElements(g.TRIANGLES, n, g.UNSIGNED_INT, da * 4);
      }
    };
    g.disable(g.CULL_FACE);
    g.enable(g.DEPTH_TEST);
    // le ombre portate
    const vs = matriceSole(sole, d.ombre?.attorno ?? [0, 0, 0], d.ombre?.raggio ?? 1);
    if (d.ombre) {
      g.bindFramebuffer(g.FRAMEBUFFER, this.buio.fb);
      g.viewport(0, 0, LATO_BUIO, LATO_BUIO);
      g.clear(g.DEPTH_BUFFER_BIT);
      g.enable(g.POLYGON_OFFSET_FILL);
      g.polygonOffset(1.5, 3);
      this.ombra.usa().dai({ vs, tempo: d.tempo, aria_ });
      tira(vs);
      g.disable(g.POLYGON_OFFSET_FILL);
    }
    // i punti
    g.bindFramebuffer(g.FRAMEBUFFER, this.quadro.fb);
    g.viewport(0, 0, W, H);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    const lumi = Array.from({ length: 4 }, (_, i) => d.lumi?.[i] ?? { dove: [0, 0, 0], colore: [0, 0, 0], raggio: 0 });
    const piedi = (d.piedi ?? []).slice(0, 12);
    this.corpo
      .usa()
      .dai({ vp: M.vicina, vs, tempo: d.tempo, aria_, occhio: d.ripresa.da, sole, cLuce: d.ora.luce, cOmbra: d.ora.ombra, cTerra: d.ora.terra, dx: M.destra, su: M.su, passoBuio: 1 / LATO_BUIO, profili: [0, 1, 2, 3].map((i) => { const h = mobile.segni.get(`viso${i}`); return h ? profilo(h, d.ripresa.da) : 0; }), metroBuio: 1 / (12 * (d.ombre?.raggio ?? 1)), granoBuio: (2 * (d.ombre?.raggio ?? 1)) / LATO_BUIO, conBuio: d.ombre ? 1 : 0 })
      .tanti("lumeP", 4, lumi.flatMap((l) => [...l.dove, l.raggio]))
      .tanti("lumeC", 3, lumi.flatMap((l) => [...l.colore]))
      .tanti("piedi", 4, piedi.flat())
      .interi({ buio: 0, visi: 1, quantiPiedi: piedi.length });
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, this.buio.t);
    g.activeTexture(g.TEXTURE1);
    g.bindTexture(g.TEXTURE_2D, this.visi);
    tira(M.vp);
    // gli angoli, poi la finitura
    const apre = [d.ripresa.apre * prop, d.ripresa.apre];
    g.disable(g.DEPTH_TEST);
    [this.quadro.tinta, this.quadro.forma, this.quadro.fondo].forEach((t, i) => {
      g.activeTexture(g.TEXTURE0 + i);
      g.bindTexture(g.TEXTURE_2D, t);
    });
    g.bindVertexArray(this.foglio);
    g.bindFramebuffer(g.FRAMEBUFFER, this.mezzo.fb);
    g.viewport(0, 0, this.mezzo.w, this.mezzo.h);
    this.angoli.usa().interi({ forma: 1, fondo: 2 }).dai({ apre, piani: PIANI });
    g.drawArrays(g.TRIANGLES, 0, 3);
    g.activeTexture(g.TEXTURE3);
    g.bindTexture(g.TEXTURE_2D, this.mezzo.t);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.viewport(0, 0, W, H);
    const { cielo, aria } = d.ora;
    const n = d.nebbia;
    const fumi = (d.fumi ?? []).slice(0, 6);
    this.fine
      .usa()
      .interi({ tinta: 0, forma: 1, fondo: 2, angoli: 3, quantiFumi: fumi.length })
      .tanti("fumi", 4, fumi.flatMap((f) => [...f.dove, f.quanto]))
      .dai({
        occhio: d.ripresa.da, dx: M.destra, su: M.su, av: M.avanti, apre, px: [1 / W, 1 / H], riga: (0.86 * this.fitto * this.w) / 1920, sole,
        cLuce: d.ora.luce, cAlto: cielo.alto, cBasso: cielo.basso, cNuvole: [...cielo.nuvole, cielo.quante], aria: [...aria.colore, aria.metri], alone: d.ora.alone,
        nebbia: n ? [...n.colore, n.metri] : [0, 0, 0, 0], nebbiaQ: n ? [n.quota, n.sfuma] : [0, 1], squarcio: n?.squarcio ? [...n.squarcio.dove, n.squarcio.raggio] : [0, 0, 0, 0], tempo: d.tempo, tira: [Math.sin(d.vento.verso) * d.vento.forza * 0.5, Math.cos(d.vento.verso) * d.vento.forza * 0.5], piani: PIANI,
      });
    g.drawArrays(g.TRIANGLES, 0, 3);
    g.bindVertexArray(null);
    g.activeTexture(g.TEXTURE0);
    g.finish();
    return this.tela;
  }
}
