// motore/solido/aria.ts — l'aria che si muove: una grammatica, non una simulazione. Puro.
//
// Tre modi di soffiare, e quello che c'è in scena risponde tutto alla stessa aria: l'erba, le foglie, una mantella, i capelli.
//   dritto    una folata netta che attraversa il quadro da un capo all'altro: arriva di colpo e se ne va piano
//   onda      due ondate larghe e lente che si incrociano: una cosa muove quella accanto
//   vortice   girelli piccoli che nascono, si spostano e muoiono; attorno è quasi fermo
// La variabilità è seminata: pause, forza e posti cambiano sempre, ma lo stesso istante dà lo stesso soffio. La scheda video fa gli
// stessi conti (ARIA_GLSL): se cambia una riga qui, cambia anche là.

import type { V3 } from "./vet";

export const MODI = { fermo: 0, dritto: 1, onda: 2, vortice: 3 } as const;
export interface Aria {
  modo: keyof typeof MODI;
  /** 0 niente, 1 un vento che si sente bene, 2 forte */
  forza: number;
  /** verso dove va (radianti: 0 verso +z, π/2 verso +x). Nel vortice è dove si spostano i girelli */
  verso: number;
  seme?: number;
}
export const CALMA: Aria = { modo: "fermo", forza: 0, verso: 0 };

const fr = (x: number) => x - Math.floor(x);
const dado1 = (n: number) => fr(Math.sin(n * 12.9898) * 43758.5453);
/** Un rumore lungo una riga, 0…1, morbido. */
const filo = (x: number): number => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return dado1(i % 997) * (1 - u) + dado1((i + 1) % 997) * u;
};
const passo = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Una folata ogni tanto: sale svelta, scende piano, e fra una e l'altra c'è silenzio. */
const folata = (s: number): number => {
  const n = Math.floor(s);
  const f = s - n;
  const quando = 0.05 + 0.3 * dado1(n + 3.7);
  const forte = 0.35 + 0.65 * dado1(n + 9.1);
  return forte * passo(quando, quando + 0.1, f) * (1 - passo(quando + 0.16, 0.98, f));
};

/** Che aria c'è in un punto del mondo a un certo secondo: un vettore, lungo 1 quando il vento si sente bene. */
export function soffio(A: Aria, x: number, z: number, t: number): V3 {
  const f = A.forza;
  if (!f || A.modo === "fermo") return [0, 0, 0];
  const s = (A.seme ?? 0) * 17.3;
  const [dx, dz] = [Math.sin(A.verso), Math.cos(A.verso)];
  if (A.modo === "dritto") {
    const avanti = x * dx + z * dz;
    const lato = x * dz - z * dx;
    // il fronte non è un righello: qui arriva prima, là dopo
    const q = (t * 9 - avanti - 3.5 * filo(lato * 0.16 + s + 40)) / 46 + s;
    const k = f * (0.16 + 1.15 * folata(q));
    return [dx * k, 0, dz * k];
  }
  if (A.modo === "onda") {
    const un = (a: number, lungo: number, v: number, p: number) => {
      const [ax, az] = [Math.sin(A.verso + a), Math.cos(A.verso + a)];
      const q = (t * v - x * ax - z * az) / lungo + p + s;
      const k = 0.18 + 0.82 * filo(q) ** 2;
      return [ax * k, az * k];
    };
    const [a, b] = [un(0.55, 7.5, 2.6, 0), un(-0.55, 11, 3.4, 31)];
    return [f * 0.72 * (a[0] + b[0]) * 0.8, 0, f * 0.72 * (a[1] + b[1]) * 0.8];
  }
  // vortice: tre girelli per volta, ognuno col suo quando e il suo dove, in quadri di 14 metri
  const L = 14;
  const [cx, cz] = [Math.floor(x / L), Math.floor(z / L)];
  let [vx, vz, vy] = [dx * 0.1, dz * 0.1, 0];
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const n = (cx + i) * 7.13 + (cz + j) * 13.7 + s;
      const giro = t / 5.5 + dado1(n);
      const g = Math.floor(giro);
      const u = giro - g;
      const [px, pz] = [(cx + i + 0.2 + 0.6 * dado1(n + g * 3.1)) * L + dx * (u - 0.5) * 7, (cz + j + 0.2 + 0.6 * dado1(n + g * 5.3 + 2)) * L + dz * (u - 0.5) * 7];
      const [rx, rz] = [x - px, z - pz];
      const r = Math.hypot(rx, rz) + 0.001;
      const mano = dado1(n + g * 1.7) > 0.5 ? 1 : -1;
      const k = Math.sin(Math.PI * u) ** 2 * (0.4 + 0.8 * dado1(n + g)) * (r / 2.2) * Math.exp(1 - r / 2.2);
      vx += (mano * rz * k) / r - (0.3 * rx * k) / r;
      vz += (-mano * rx * k) / r - (0.3 * rz * k) / r;
      vy += 0.35 * k;
    }
  return [f * vx, f * vy, f * vz];
}

/** Gli stessi conti per la scheda video: `aria` è (modo, forza, verso, seme). */
export const ARIA_GLSL = `
uniform vec4 aria_;
float dado1(float n){return fract(sin(n*12.9898)*43758.5453);}
float filo(float x){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(dado1(i-997.*trunc(i/997.)),dado1(i+1.-997.*trunc((i+1.)/997.)),f);}
float folata(float s){float n=floor(s),f=s-n;float q=.05+.3*dado1(n+3.7);return (.35+.65*dado1(n+9.1))*smoothstep(q,q+.1,f)*(1.-smoothstep(q+.16,.98,f));}
vec2 onda_(float a,float lungo,float v,float p,vec2 P,float t,float s){vec2 d=vec2(sin(aria_.z+a),cos(aria_.z+a));float k=filo((t*v-dot(P,d))/lungo+p+s);return d*(.18+.82*k*k);}
vec3 soffio(vec2 P,float t){
  float f=aria_.y;if(aria_.x<.5||f<=0.)return vec3(0.);float s=aria_.w*17.3;vec2 d=vec2(sin(aria_.z),cos(aria_.z));
  if(aria_.x<1.5){float q=(t*9.-dot(P,d)-3.5*filo((P.x*d.y-P.y*d.x)*.16+s+40.))/46.+s;vec2 r=d*f*(.16+1.15*folata(q));return vec3(r.x,0.,r.y);}
  if(aria_.x<2.5){vec2 r=f*.576*(onda_(.55,7.5,2.6,0.,P,t,s)+onda_(-.55,11.,3.4,31.,P,t,s));return vec3(r.x,0.,r.y);}
  vec2 c=floor(P/14.);vec3 v=vec3(d.x*.1,0.,d.y*.1);
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 q=c+vec2(i,j);float n=q.x*7.13+q.y*13.7+s;float giro=t/5.5+dado1(n);float g=floor(giro),u=giro-g;
    vec2 p=(q+.2+.6*vec2(dado1(n+g*3.1),dado1(n+g*5.3+2.)))*14.+d*(u-.5)*7.;vec2 R=P-p;float r=length(R)+.001;float mano=dado1(n+g*1.7)>.5?1.:-1.;
    float k=sin(3.14159*u);k=k*k*(.4+.8*dado1(n+g))*(r/2.2)*exp(1.-r/2.2);v+=vec3(mano*R.y-.3*R.x,.35*r,-mano*R.x-.3*R.y)*k/r;}
  return f*v;}
`;
