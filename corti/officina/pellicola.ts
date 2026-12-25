// officina/pellicola.ts — dal corto al file mp4, tutto dentro il browser: ventiquattro fotogrammi al secondo e il suono.

import { ArrayBufferTarget, Muxer } from "mp4-muxer";
import type { Corto } from "../copione/componi";
import { FOTOGRAMMI } from "../grammatica";
import type { Pittori } from "./pittori";
import type { Suoni } from "../voci/copione";
import { CAMPIONI, suona } from "./suono";

const VIDEO = [["avc", "avc1.640028"], ["avc", "avc1.4d0028"], ["avc", "avc1.42e028"], ["hevc", "hvc1.1.6.L120.90"], ["vp9", "vp09.00.40.08"]] as const;
const AUDIO = [["aac", "mp4a.40.2"], ["opus", "opus"]] as const;
export interface Misura { larga: number; alta: number; /** quanti punti si dipingono per ognuno che si vede */ fitta: number; bit: number }
export const MISURE: Record<string, Misura> = { "1080": { larga: 1920, alta: 1080, fitta: 1.5, bit: 6e6 }, "720": { larga: 1280, alta: 720, fitta: 1.5, bit: 3e6 } };

/** Come questo browser sa scrivere un video, o null se non sa. */
async function comeVideo({ larga, alta, bit }: Misura) {
  if (typeof VideoEncoder === "undefined") return null;
  for (const [nome, codec] of VIDEO) {
    const config: VideoEncoderConfig = { codec, width: larga, height: alta, bitrate: bit, framerate: FOTOGRAMMI, latencyMode: "quality", ...(nome === "avc" ? { avc: { format: "avc" as const } } : {}) };
    if ((await VideoEncoder.isConfigSupported(config).catch(() => null))?.supported) return { nome, config };
  }
  return null;
}
async function comeAudio() {
  if (typeof AudioEncoder === "undefined") return null;
  for (const [nome, codec] of AUDIO) {
    const config: AudioEncoderConfig = { codec, sampleRate: CAMPIONI, numberOfChannels: 2, bitrate: 128000 };
    if ((await AudioEncoder.isConfigSupported(config).catch(() => null))?.supported) return { nome, config };
  }
  return null;
}
export const puoGirare = async () => !!(await comeVideo(MISURE["720"]));

export interface Girato { video: Blob; come: string }
/** `avanza` riceve quanti fotogrammi sono pronti e quanti sono in tutto, e a volte il disegno appena fatto. Se `ferma` diventa vero, ci si ferma. */
export async function gira(C: Corto, quale: (t: number) => number, P: Pittori, M: Misura, apertura: Float32Array[] | null, voci: Suoni | null, avanza: (fatti: number, tutti: number, disegno: VideoFrame) => void, ferma: () => boolean): Promise<Girato | null> {
  const [v, a] = [await comeVideo(M), await comeAudio()];
  if (!v) throw new Error("questo browser non sa scrivere un video. Serve Chrome, Edge o Safari aggiornato.");
  const muxer = new Muxer({ target: new ArrayBufferTarget(), fastStart: "in-memory", video: { codec: v.nome, width: M.larga, height: M.alta, frameRate: FOTOGRAMMI }, ...(a ? { audio: { codec: a.nome, sampleRate: CAMPIONI, numberOfChannels: 2 } } : {}) });
  let guaio: Error | null = null;
  const male = (e: Error) => void (guaio = e);
  const video = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m ?? undefined), error: male });
  video.configure(v.config);
  const audio = a ? new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m ?? undefined), error: male }) : null;
  if (a) audio!.configure(a.config);
  const suoni = suona(C, apertura, voci);
  const tutti = Math.round(C.dura * FOTOGRAMMI);
  // si dipingono solo i disegni diversi: da fermi uno vale due fotogrammi
  const disegni = Array.from({ length: tutti }, (_, n) => Math.max(0, Math.round(quale(n / FOTOGRAMMI) * FOTOGRAMMI)));
  const diversi = [...new Set(disegni)].sort((x, y) => x - y);
  const pronti = new Map<number, Promise<ArrayBuffer>>();
  let chiesti = 0;
  let prima = -1;
  let punti: ArrayBuffer | null = null;
  try {
    for (let n = 0; n < tutti; n++) {
      if (ferma()) return null;
      if (guaio) throw guaio;
      const d = disegni[n];
      if (d !== prima) {
        while (chiesti < diversi.length && pronti.size < P.quanti * 2) { const x = diversi[chiesti++]; const p = P.scatta(x / FOTOGRAMMI, M.larga, M.alta, M.fitta); p.catch(() => {}); pronti.set(x, p); }
        punti = await pronti.get(d)!;
        pronti.delete(d);
        prima = d;
      }
      const f = new VideoFrame(punti!, { format: "I420", codedWidth: M.larga, codedHeight: M.alta, colorSpace: { matrix: "bt709", primaries: "bt709", transfer: "bt709", fullRange: false }, timestamp: Math.round((n * 1e6) / FOTOGRAMMI), duration: Math.round(1e6 / FOTOGRAMMI) });
      video.encode(f, { keyFrame: n % (4 * FOTOGRAMMI) === 0 });
      avanza(n + 1, tutti, f);
      f.close();
      if (audio && n % FOTOGRAMMI === 0) {
        const quanti = Math.min(CAMPIONI, Math.round(C.dura * CAMPIONI) - (n / FOTOGRAMMI) * CAMPIONI);
        const [L, R] = suoni((n / FOTOGRAMMI) * CAMPIONI, quanti);
        const data = new Float32Array(quanti * 2);
        data.set(L);
        data.set(R, quanti);
        const s = new AudioData({ format: "f32-planar", sampleRate: CAMPIONI, numberOfFrames: quanti, numberOfChannels: 2, timestamp: Math.round((n * 1e6) / FOTOGRAMMI), data });
        audio.encode(s);
        s.close();
      }
      while (video.encodeQueueSize > 6 && !guaio) await new Promise((ok) => setTimeout(ok, 15));
    }
    await video.flush();
    await audio?.flush();
    if (guaio) throw guaio;
    muxer.finalize();
    return { video: new Blob([muxer.target.buffer], { type: "video/mp4" }), come: `${v.nome}${a ? `, ${a.nome}` : ", senza suono"}` };
  } finally {
    if (video.state !== "closed") video.close();
    if (audio && audio.state !== "closed") audio.close();
  }
}
