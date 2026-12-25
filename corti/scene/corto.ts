// scene/corto.ts — un corto scritto come copione, per gira.ts: `gira.ts --copione file.json`.

import { componi } from "../copione/componi";
import type { Copione } from "../copione/formato";
import { regista } from "../copione/regista";

const { dipinge, quale } = regista(componi((window as unknown as { COPIONE: Copione }).COPIONE));
Object.assign(window, { quale, disegno: (t: number, larga: number, alta: number, misura: number) => dipinge(t, larga, alta, misura).toDataURL("image/jpeg", 0.94) });
