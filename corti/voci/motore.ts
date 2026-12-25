// voci/motore.ts — dal testo al suono, col modello Supertonic 3. Non sa dove gira: riceve chi fa i conti (onnxruntime) e i quattro modelli già aperti.
//
// Stesso testo e stessa voce, stesso suono: il rumore da cui nasce viene da un seme preso dalle parole.

import { dado } from "../motore/numeri";
import { bocca, pareggia, ricampiona, rifila } from "./ascolta";
import { numeri } from "./parole";
import { MODI, type Modo, PARTENZE, type Partenza, type Timbro } from "./voci";

/** Quello che serve di onnxruntime. */
export interface Tensore { data: unknown; dims: readonly number[] }
export interface Conti { Tensor: new (tipo: "float32" | "int64", dati: Float32Array | BigInt64Array, dims: readonly number[]) => Tensore }
export interface Modello { run: (x: Record<string, Tensore>) => Promise<Record<string, Tensore>> }
export const MODELLI = ["duration_predictor", "text_encoder", "vector_estimator", "vocoder"] as const;
export type Modelli = Record<(typeof MODELLI)[number], Modello>;

export const ESCE = 48000;
const [NASCE, FETTA, CANALI, PASSI] = [44100, 3072, 144, 8];
/** Quanto è grande uno stile: come suona (50 × 256) e come va a tempo (8 × 16). */
const [SUONA, TEMPO] = [12800, 128];
/** Il volume dei momenti forti di una battuta normale. */
const VOLUME = 0.2;

/** stili.bin: per ogni voce di partenza una scala e i suoi numeri in due byte. */
export function stili(b: ArrayBuffer): Record<Partenza, Float32Array> {
  const uno = 4 + (SUONA + TEMPO) * 2;
  if (b.byteLength !== uno * PARTENZE.length) throw new Error("stili.bin non è intero");
  return Object.fromEntries(PARTENZE.map((p, i) => { const k = new DataView(b).getFloat32(i * uno, true); return [p, Float32Array.from(new Int16Array(b.slice(i * uno + 4, (i + 1) * uno)), (x) => x * k)]; })) as Record<Partenza, Float32Array>;
}
function mescola(S: Record<Partenza, Float32Array>, { fatta }: Timbro): Float32Array {
  const y = new Float32Array(SUONA + TEMPO);
  for (const [p, quanto] of Object.entries(fatta) as [Partenza, number][]) S[p].forEach((v, i) => { y[i] += v * quanto; });
  return y;
}
const semeDelTesto = (t: string): number => [...t].reduce((s, c) => (Math.imul(s, 31) + c.codePointAt(0)!) >>> 0, 17);

export interface Detta { /** un canale, a 48000 */ suono: Float32Array; dura: number; bocca: string }
/** Dice una battuta. Con `entro` (secondi) la dice in quel tempo, senza correre più di metà in più. */
export async function di(C: Conti, M: Modelli, S: Record<Partenza, Float32Array>, testo: string, timbro: Timbro, modo: Modo = "normale", entro?: number): Promise<Detta> {
  const { lenta, forza } = MODI[modo];
  const su = 2 ** (timbro.tono / 12);
  const stile = mescola(S, timbro);
  const n = numeri(testo);
  const f = (dati: Float32Array, ...dims: number[]) => new C.Tensor("float32", dati, dims);
  const text_ids = new C.Tensor("int64", BigInt64Array.from(n, BigInt), [1, n.length]);
  const text_mask = f(new Float32Array(n.length).fill(1), 1, 1, n.length);
  const style_ttl = f(stile.slice(0, SUONA), 1, 50, 256);
  const naturale = ((await M.duration_predictor.run({ text_ids, text_mask, style_dp: f(stile.slice(SUONA), 1, 8, 16) })).duration.data as Float32Array)[0];
  const voluta = (naturale * lenta) / (1.05 * timbro.passo);
  // chi parla più acuto si fa parlare più a lungo, perché dopo il tono lo accorcia
  const dura = (entro ? Math.min(1.35, Math.max(0.67, entro / voluta)) * voluta : voluta) * su;
  const { text_emb } = await M.text_encoder.run({ text_ids, text_mask, style_ttl });
  const L = Math.ceil((dura * NASCE) / FETTA);
  const r = dado(semeDelTesto(testo));
  let x: Tensore = f(Float32Array.from({ length: CANALI * L }, () => Math.sqrt(-2 * Math.log(Math.max(1e-4, r()))) * Math.cos(2 * Math.PI * r())), 1, CANALI, L);
  const latent_mask = f(new Float32Array(L).fill(1), 1, 1, L);
  for (let k = 0; k < PASSI; k++) x = (await M.vector_estimator.run({ noisy_latent: x, text_emb, style_ttl, latent_mask, text_mask, current_step: f(Float32Array.of(k), 1), total_step: f(Float32Array.of(PASSI), 1) })).denoised_latent;
  const grezzo = ((await M.vocoder.run({ latent: x })).wav_tts.data as Float32Array).slice(0, Math.floor(dura * NASCE));
  const suono = pareggia(rifila(ricampiona(grezzo, NASCE, ESCE, su), ESCE), ESCE, VOLUME * forza);
  if (!suono.length) throw new Error(`«${testo}» non si sente`);
  return { suono, dura: Math.round((suono.length / ESCE) * 100) / 100, bocca: bocca(suono, ESCE) };
}
