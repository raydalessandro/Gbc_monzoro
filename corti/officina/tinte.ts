// officina/tinte.ts — dai colori dello schermo a quelli di un video (I420, BT.709, da 16 a 235). Puro.
//
// Lo si fa qui e non lo si lascia al browser: ognuno sceglierebbe a modo suo, e di notte i neri si impastano.

export function inPellicola({ data: p, width: w, height: h }: { data: Uint8ClampedArray; width: number; height: number }): ArrayBuffer {
  const y = new Uint8Array((w * h * 3) / 2);
  const [du, dv] = [w * h, (w * h * 5) / 4];
  for (let j = 0; j < h; j++)
    for (let i = 0, k = j * w * 4, o = j * w; i < w; i++, k += 4, o++) y[o] = 16.5 + 0.182586 * p[k] + 0.614231 * p[k + 1] + 0.062007 * p[k + 2];
  for (let j = 0; j < h; j += 2)
    for (let i = 0; i < w; i += 2) {
      const a = (j * w + i) * 4;
      const b = a + w * 4;
      const R = (p[a] + p[a + 4] + p[b] + p[b + 4]) / 4;
      const G = (p[a + 1] + p[a + 5] + p[b + 1] + p[b + 5]) / 4;
      const B = (p[a + 2] + p[a + 6] + p[b + 2] + p[b + 6]) / 4;
      const o = (j * w) / 4 + i / 2;
      y[du + o] = 128.5 - 0.100644 * R - 0.338572 * G + 0.439216 * B;
      y[dv + o] = 128.5 + 0.439216 * R - 0.398942 * G - 0.040274 * B;
    }
  return y.buffer;
}
