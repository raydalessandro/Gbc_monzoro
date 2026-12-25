// luoghi/pianta.ts — la pianta di Monzoro, in metri: solo dati. Puro.
//
// Ricalcata a mano sulla vista satellitare che ha dato Ray: un punto della schermata vale circa un metro, x va verso est, z verso sud,
// l'origine è l'angolo in alto a sinistra. Fuori dalla schermata (x oltre 460, z oltre 667) il paese vero continua, qui comincia la campagna.

export type P2 = readonly [number, number];

/** Un corpo di fabbrica: i due capi del colmo, quanto è largo, quanto è alto in gronda. */
export interface Fabbrica {
  a: P2;
  b: P2;
  w: number;
  h: number;
  /** `coppi`: due falde; `piano`: tetto piatto (capannoni, tettoie) */
  tetto: "coppi" | "piano";
  /** che tinta ha il tetto da sopra */
  tinta: "cotto" | "arancio" | "bruno" | "rosso" | "grigio" | "bianco";
  /** il bar trattoria: pilastri di mattoni e gronda larga */
  pilastri?: boolean;
}
type Riga = readonly [ax: number, az: number, bx: number, bz: number, w: number, h: number, tinta?: Fabbrica["tinta"], tetto?: Fabbrica["tetto"]];
const CASE: readonly Riga[] = [
  // le due corti a nord-ovest: palazzine lunghe attorno al giardino
  [29, 81, 75, 65, 13, 9], [11.5, 86, 34.5, 154, 12, 9], [52, 145, 98, 129, 12, 9, "arancio"], [62, 175, 108, 159, 13, 9], [44, 180, 59, 226, 13, 9],
  [3, 6, 14, 40, 14, 7], [42, -4, 54, 34, 13, 7],
  // a nord-est della strada: capannone, villette, la schiera curva
  [102, 45, 128, 37, 13, 5, "bianco", "piano"], [106, 60, 119, 56, 12, 6], [140, 44, 153, 41, 17, 6.5, "arancio"], [154, 40, 170, 35, 15, 6.5],
  [109, 94, 124, 90, 13, 6], [128, 87, 144, 82, 12, 6, "bruno"], [149, 87, 162, 83, 9, 4, "bruno"], [162, 82, 173, 67, 10, 4, "bruno"],
  [189, 57, 192, 99, 11, 6, "bruno"], [158, 102, 174, 97, 13, 6.5], [120, 119, 133, 114, 14, 6, "grigio"], [142, 114, 153, 109, 12, 6, "arancio"],
  // le cascine
  [187, 128, 239, 123, 11, 6.5, "arancio"], [215, 136, 236, 133, 9, 4, "bruno"], [219, 157, 231, 155, 9, 4, "bruno"],
  [153, 139, 178, 131, 11, 7, "arancio"], [178, 134, 181, 164, 6, 5], [164, 143, 176, 180, 10, 7], [150, 198, 180, 187, 9, 7, "bruno"],
  [138, 164, 152, 160, 10, 6, "rosso"], [195, 172, 209, 167, 10, 6],
  [203, 190, 239, 177, 10, 6.5, "bruno"], [207, 203, 216, 200, 10, 6, "arancio"], [212, 214, 233, 206, 10, 6],
  // il quadrato col cortile bianco
  [160, 214, 196, 202, 16, 8], [165, 216, 177, 246, 15, 8], [195, 205, 206, 234, 14, 8], [183, 221, 189, 241, 13, 4, "bianco", "piano"],
  [184, 256, 196, 259, 13, 6, "rosso"], [199, 250, 212, 252, 12, 6, "rosso"], [196, 266, 209, 268, 12, 6, "rosso"], [176, 283, 188, 277, 12, 6], [220, 277, 232, 274, 14, 6.5, "arancio"],
  // il centro, lungo le due strade
  [184, 303, 236, 287, 12, 7.5, "bruno"], [205, 318, 242, 304, 9, 7, "bruno"], [240, 267, 286, 251, 12, 7], [287, 250, 311, 241, 11, 6.5, "bruno"],
  [245, 284, 250, 311, 10, 7, "arancio"], [253, 294, 270, 289, 10, 6], [312, 254, 321, 281, 11, 6.5], [320, 258, 352, 247, 13, 5, "grigio", "piano"], [327, 272, 364, 259, 11, 5, "grigio", "piano"],
  [353, 311, 374, 307, 13, 6.5, "arancio"], [387, 308, 417, 298, 14, 6.5], [440, 281, 455, 276, 14, 6, "grigio"], [437, 314, 458, 308, 14, 6, "grigio"], [452, 338, 466, 335, 13, 6, "rosso"],
  // la corte grande col giardino, e quella col cortiletto
  [198, 341, 266, 319, 12, 8, "bruno"], [205, 341, 228, 402, 12, 8, "bruno"], [229, 402, 284, 384, 10, 7, "bruno"],
  [268, 334, 300, 323, 14, 8, "bruno"], [274, 334, 288, 384, 12, 8, "bruno"], [299, 326, 310, 361, 11, 8, "bruno"], [283, 369, 311, 360, 11, 8, "bruno"],
  [334, 341, 341, 370, 16, 8], [360, 393, 399, 378, 12, 7], [337, 392, 353, 387, 8, 4, "rosso"], [401, 397, 409, 394, 5, 3, "rosso"],
  [437, 409, 454, 402, 13, 6], [448, 434, 464, 428, 14, 6],
  // il capannone bianco e la cascina accanto
  [120, 299, 137, 348, 20, 8, "bianco", "piano"], [136, 292, 144, 318, 8, 5, "grigio", "piano"], [148, 326, 154, 344, 11, 6], [157, 332, 168, 327, 7, 4, "bianco", "piano"],
  [140, 353, 178, 338, 8, 6.5, "bruno"], [174, 325, 189, 361, 10, 7.5, "arancio"], [157, 349, 165, 368, 7, 6], [164, 369, 189, 360, 8, 6.5],
  [107, 378, 125, 372, 12, 6, "rosso"], [131, 366, 137, 379, 7, 4, "arancio"],
  // a sud: la palestra lunga, la casetta, la corte quadrata
  [262, 437, 318, 420, 12, 5.5, "bruno"], [252, 460, 264, 456, 10, 4, "bruno"],
  [356, 434, 401, 420, 11, 8], [406, 424, 420, 463, 14, 8], [383, 487, 420, 473, 13, 8], [356, 442, 374, 484, 13, 8],
  // le due schiere in fondo
  [382, 525, 447, 504, 12, 7], [368, 546, 387, 538.5, 13, 7], [350, 606, 392, 587, 13, 7], [393, 586, 435, 570, 12, 7], [435, 564, 456, 553, 11, 7],
];
export const FABBRICHE: readonly Fabbrica[] = [
  ...CASE.map(([ax, az, bx, bz, w, h, tinta = "cotto", tetto = "coppi"]): Fabbrica => ({ a: [ax, az], b: [bx, bz], w, h, tinta, tetto })),
  { a: [171.5, 389], b: [181.5, 418], w: 14, h: 6.6, tinta: "bruno", tetto: "coppi", pilastri: true },
];

/** Una strada: per dove passa, quanto è larga, di che cosa è fatta; ogni quanti metri ha un lampione, e da che lato. */
export interface Strada {
  P: readonly P2[];
  w: number;
  di?: "asfalto" | "terra" | "vialetto";
  luci?: number;
}
/** La strada principale: taglia il paese da cima a fondo. */
export const PRINCIPALE: Strada = { P: [[52, -40], [66, 0], [78, 40], [92, 74], [110, 131], [128, 181], [143, 217], [157, 262], [171, 297], [186, 333], [196, 364], [205, 393]], w: 8, luci: 36 };
export const STRADE: readonly Strada[] = [
  PRINCIPALE,
  { P: [[-60, 82], [0, 63], [40, 53], [78, 42]], w: 8, luci: 62 },
  { P: [[92, 74], [130, 64], [178, 50], [196, 46]], w: 7, luci: 55 },
  { P: [[28, 159], [60, 149], [110, 133], [150, 123], [180, 113]], w: 7, luci: 64 },
  { P: [[-3, 66], [10, 110], [28, 159], [48, 215], [57, 240]], w: 5 },
  { P: [[122, 162], [138, 156], [155, 149]], w: 4 },
  { P: [[143, 210], [187, 189], [215, 175], [240, 167]], w: 7, luci: 60 },
  { P: [[216, 140], [216, 174]], w: 5 },
  { P: [[190, 188], [203, 222], [212, 245], [222, 253], [240, 248], [262, 241]], w: 6, luci: 70 },
  { P: [[146, 226], [104, 243], [95, 262], [83, 294]], w: 7, luci: 60 },
  { P: [[92, 272], [132, 280], [144, 290], [154, 314]], w: 6 },
  { P: [[171, 297], [222, 280]], w: 6 },
  { P: [[186, 333], [230, 318], [262, 306], [279, 304], [300, 313], [345, 328], [400, 343], [435, 353], [520, 378]], w: 8, luci: 52 },
  { P: [[301, 316], [319, 364]], w: 6, luci: 60 },
  { P: [[-160, 492], [0, 436], [40, 420], [105, 396], [165, 375], [196, 363]], w: 6 },
  { P: [[386, 339], [394, 355], [389, 367], [364, 372]], w: 7 },
  { P: [[347, 338], [362, 371]], w: 8 },
  { P: [[405, 344], [425, 396], [440, 445], [455, 490], [478, 560]], w: 8, luci: 56 },
  { P: [[412, 367], [440, 373], [520, 395]], w: 7 },
  { P: [[436, 353], [426, 322], [419, 300], [440, 296], [470, 290]], w: 5 },
  { P: [[446, 484], [380, 512], [355, 522], [310, 540], [272, 555]], w: 7, luci: 66 },
  { P: [[352, 519], [366, 494], [376, 484]], w: 4 },
  { P: [[353, 525], [360, 545], [371, 567]], w: 6 },
  { P: [[466, 527], [430, 542.5], [400, 555], [371, 568], [340, 585], [318, 596]], w: 8, luci: 70 },
  // fuori dal quadro della foto le strade continuano: di lì in poi sono inventate, ma non possono finire in un prato
  { P: [[52, -40], [34, -92], [10, -190], [-30, -340], [-50, -620], [-140, -1100]], w: 8 },
  { P: [[-60, 82], [-180, 122], [-330, 150], [-620, 260], [-1200, 420]], w: 8 },
  { P: [[-160, 492], [-280, 540], [-420, 570], [-800, 720], [-1300, 860]], w: 6 },
  { P: [[520, 378], [590, 397], [700, 418], [900, 480], [1300, 560], [1900, 740]], w: 8 },
  { P: [[520, 395], [560, 402], [600, 399]], w: 7 },
  { P: [[478, 560], [498, 622], [530, 720], [590, 860], [630, 1100], [740, 1500]], w: 8 },
  // il giro davanti al bar
  { P: [[203.5, 388], [206.5, 398], [211, 409], [203, 415], [193, 409], [188, 392], [191, 378]], w: 8, luci: 40 },
  // le strade bianche fra i campi
  { P: [[214, 428], [235, 475], [262, 530], [285, 580], [300, 615], [326, 668], [380, 790]], w: 4, di: "terra" },
  { P: [[196, 46], [345, 0], [560, -68]], w: 3, di: "terra" },
  { P: [[347, -1], [385, 110], [418, 210], [432, 250]], w: 4, di: "terra" },
  { P: [[385, 110], [560, 52]], w: 2.4, di: "terra" },
  // i vialetti dei giardini
  { P: [[30, 92], [38, 95], [62, 87]], w: 1.6, di: "vialetto" }, { P: [[41, 85], [45, 94], [60, 106], [80, 118]], w: 1.6, di: "vialetto" },
  { P: [[38, 95], [34, 104], [40, 113], [38, 122], [48, 129], [82, 117]], w: 1.6, di: "vialetto" }, { P: [[66, 187], [78, 184], [104, 177]], w: 1.4, di: "vialetto" },
  { P: [[238, 341], [242, 351], [232, 354], [240, 384]], w: 1.5, di: "vialetto" }, { P: [[242, 351], [255, 347], [264, 374]], w: 1.5, di: "vialetto" },
  { P: [[366, 443], [394, 433], [406, 464], [382, 474], [366, 443]], w: 3.4, di: "vialetto" }, { P: [[295, 556], [308, 578]], w: 1.4, di: "vialetto" },
];
/** Gli spiazzi asfaltati: il mezzo di un lato, il mezzo dell'altro, quanto sono larghi. */
export const SPIAZZI: readonly (readonly [number, number, number, number, number])[] = [
  [320, 436, 344, 492, 18], [119, 200, 129, 232, 11], [131, 240, 145, 270, 11], [307, 322, 316, 341, 13], [237, 426, 249, 449, 15], [361, 341, 371, 362, 12], [94, 276, 134, 291, 14], [237, 236, 257, 229, 20], [22, -4, 33, 48, 11], [84, 48, 98, 45, 20],
  // dietro la panchina
  [414.8, 536.2, 438.9, 526.4, 8],
];
/** Le file di macchine in sosta: da, a, quante, e se stanno di traverso alla fila. */
export const SOSTE: readonly (readonly [number, number, number, number, number, boolean])[] = [
  [314, 441, 336, 494, 17, true], [329, 435, 350, 485, 13, true], [124, 203, 133, 230, 6, true], [128, 246, 138, 270, 5, true], [139, 245, 148, 268, 5, true], [309, 325, 315, 340, 4, true],
  [235, 428, 245, 448, 6, true], [357, 341, 364, 361, 6, true], [368, 342, 373, 358, 4, true], [383, 569, 399, 562.5, 5, true],
  [8, 56, 70, 40, 7, false], [140, 57, 172, 47, 4, false], [164, 203, 184, 194, 3, false], [193, 421, 209, 418, 3, false], [15, 2, 24, 30, 6, true], [30, 0, 38, 24, 5, true],
];
/** I furgoni bianchi accanto al capannone. */
export const FURGONI: readonly P2[] = [[92.5, 303], [97, 301], [101.5, 299.5]];

export interface Campo { P: readonly P2[]; di: "stoppia" | "grano" | "prato" | "scuro" }
/** I campi attorno, e i prati grandi dentro. Fuori dalla schermata gli orli tirano dritto. */
export const CAMPI: readonly Campo[] = [
  { di: "scuro", P: [[60, -40], [76, 32], [161, 9], [178, 48], [196, 44], [345, -1], [560, -70], [500, -260], [-20, -120]] },
  { di: "stoppia", P: [[204, 46], [345, 2], [382, 110], [245, 158], [243, 106], [212, 98]] },
  { di: "grano", P: [[349, 0], [560, -66], [600, 40], [386, 108]] },
  { di: "grano", P: [[388, 113], [600, 42], [640, 150], [419, 208]] },
  { di: "prato", P: [[242, 160], [383, 112], [417, 208], [312, 243], [298, 203], [256, 217]] },
  { di: "prato", P: [[322, 243], [420, 212], [437, 264], [366, 296], [368, 262]] },
  { di: "stoppia", P: [[421, 211], [640, 152], [660, 240], [446, 262]] },
  { di: "prato", P: [[-5, 74], [106, 393], [-160, 488], [-300, 160]] },
  { di: "prato", P: [[86, 411], [144, 390], [162, 437], [106, 458]] },
  { di: "stoppia", P: [[-160, 496], [84, 411], [106, 458], [170, 602], [-90, 700]] },
  { di: "grano", P: [[106, 458], [214, 424], [262, 560], [170, 602]] },
  { di: "grano", P: [[170, 602], [264, 562], [320, 668], [374, 790], [260, 830]] },
  { di: "stoppia", P: [[-90, 700], [170, 602], [260, 830], [0, 930]] },
  { di: "scuro", P: [[322, 650], [560, 552], [640, 760], [384, 790]] },
  { di: "prato", P: [[256, 468], [306, 440], [331, 508], [272, 535]] },
];
/** I fossi e le capezzagne fra un campo e l'altro. */
export const FOSSI: readonly (readonly P2[])[] = [
  [[106, 458], [150, 558], [170, 602], [200, 667], [260, 830]], [[-90, 700], [170, 602], [262, 562]], [[228, 47], [245, 100]], [[287, 28], [319, 121]], [[84, 411], [106, 458], [162, 437]], [[243, 158], [383, 111]], [[0, 390], [14, 424]],
];
/** Il contorno del paese: dentro sono orti, giardini e cortili. */
export const BORGO: readonly P2[] = [
  [-60, -40], [60, -40], [76, 32], [161, 9], [178, 51], [194, 47], [199, 98], [243, 107], [240, 165], [256, 217], [298, 204], [312, 243], [366, 262], [366, 298], [437, 264], [446, 262], [490, 262], [540, 420], [500, 578], [322, 647], [220, 422], [162, 438], [143, 387], [108, 402], [-5, 74], [-60, 90],
];

/** Gli alberi: x, z, raggio della chioma. */
export const ALBERI: readonly (readonly [number, number, number])[] = [
  [80, 85, 5], [74, 88, 4], [55, 84, 3], [32, 97, 3], [54, 92, 3], [87, 98, 4], [89, 105, 4], [32, 111, 3], [44, 113, 4], [53, 110, 6], [64, 113, 4], [68, 103, 4], [86, 117, 4], [43, 128, 3], [42, 139, 4], [46, 150, 3],
  [75, 194, 5], [85, 190, 3], [96, 187, 6], [111, 176, 4], [111, 192, 5], [128, 197, 4], [72, 217, 4], [88, 214, 4], [100, 212, 3], [68, 232, 3], [85, 228, 4], [95, 236, 3], [77, 240, 4], [66, 262, 4], [73, 270, 4],
  [108, 251, 4], [118, 247, 5], [124, 257, 4], [115, 262, 4], [150, 268, 3], [153, 281, 4], [120, 356, 6], [107, 353, 4], [27, 411, 9], [38, 436, 9],
  [133, 25, 5], [150, 20, 6], [161, 17, 5], [177, 25, 4], [181, 37, 5], [178, 15, 4], [103, 82, 2.5], [142, 70, 3.5], [151, 68, 3], [136, 139, 4], [128, 145, 4], [145, 137, 3.5], [141, 178, 5], [151, 183, 4], [148, 173, 4], [156, 166, 3], [186, 171, 4],
  [205, 148, 5], [200, 157, 4], [230, 191, 5], [223, 196, 4], [228, 226, 7], [221, 236, 4], [294, 214, 5], [275, 219, 3], [281, 226, 3], [290, 229, 3], [269, 231, 3], [285, 215, 3], [320, 299, 6], [310, 302, 5], [330, 295, 4], [378, 350, 5],
  [395, 325, 6], [410, 334, 4], [345, 312, 3], [380, 318, 3], [171, 265, 4], [167, 252, 3.5], [262, 355, 4], [266, 366, 4], [225, 349, 3], [291, 348, 4], [293, 354, 4], [155, 365, 3], [146, 370, 3], [160, 420, 4], [190, 425, 3],
  [313, 452, 3.5], [317, 463, 3.5], [320, 473, 3.5], [324, 484, 3.5], [327, 495, 3.5], [345, 556, 5], [352, 561, 4], [348, 571, 5], [346, 546, 4], [300, 566, 4], [294, 576, 4], [309, 551, 4], [320, 544, 3], [331, 541, 3], [306, 584, 4], [338, 576, 3],
  [386, 452, 6], [380, 445, 5], [394, 459, 5], [388, 465, 5], [392, 446, 4], [366, 403, 3], [378, 406, 3], [390, 400, 3], [400, 411, 3.5], [345, 405, 4], [331, 411, 3.5], [321, 400, 4], [308, 392, 4], [300, 405, 3], [345, 425, 3],
  [430, 471, 4], [426, 482, 3.5], [432, 412, 3], [428, 431, 3], [404, 527, 3], [418, 521, 2.5], [432, 520, 3], [446, 516, 3], [360, 616, 4], [372, 611, 3], [401, 598, 3], [430, 584, 3.5], [449, 572, 4], [331, 612, 4], [341, 621, 3], [325, 626, 4], [246, 470, 4], [236, 440, 3.5], [240, 455, 3], [366, 505, 3.5],
];
/** I pioppi in fila sotto il prato grande: da, a, quanti. */
export const PIOPPI: readonly (readonly [number, number, number, number, number])[] = [[287, 535, 333, 517, 12]];
/** Le siepi: spessore 1,2 m, alte quanto una persona. */
export const SIEPI: readonly (readonly P2[])[] = [
  [[288, 552], [316, 541], [350, 531]], [[297, 580], [310, 592], [336, 580], [366, 568]], [[158, 254], [166, 278]], [[206, 300], [238, 278], [262, 270]], [[343, 299], [341, 318]], [[262, 330], [272, 378]], [[398, 534.5], [441, 517.5]], [[375, 497], [430, 477]], [[214, 416], [226, 408], [254, 400]],
];

/**
 * I luoghi dove può scendere la camera. Per spostarne uno si cambia `dove`; per aggiungerne uno basta una riga.
 * `guarda`: da che parte sta la camera quando arriva, in gradi (0 da sud, 90 da est, −90 da ovest).
 */
export interface Luogo { dove: P2; guarda?: number; /** quanto è lontana la camera all'arrivo (m), e di quanti gradi guarda in giù */ vicino?: number; giu?: number }
export const LUOGHI = {
  /** «in basso a destra» (Ray). Il punto esatto è una stima: davanti alle macchine in sosta fra le due schiere */
  panchina: { dove: [429, 536.6], guarda: 22, vicino: 17.5, giu: 19 },
  /** il campetto recintato fra gli alberi */
  campetto: { dove: [331, 560], guarda: -12, vicino: 46, giu: 36 },
  /** il campo da calcio, nel cerchio grande: il prato sopra i pioppi */
  calcio: { dove: [294, 487], guarda: -15, vicino: 95, giu: 34 },
  /** il bar trattoria, visto dalla parte dei pilastri */
  bar: { dove: [182, 401], guarda: 86, vicino: 44, giu: 21 },
} as const satisfies Record<string, Luogo>;
/** Il campo da calcio dentro il prato grande: lungo, largo, come è girato (radianti). */
export const CALCIO = { lungo: 62, largo: 36, giro: -1.22 };
/** Il campetto: quanto è lungo e largo, e come è girato (radianti). */
export const CAMPETTO = { lungo: 30, largo: 19, giro: 0.36 };
/** La panchina guarda verso la camera che arriva; il parcheggio le sta dietro. */
export const PANCHINA_GIRO = (LUOGHI.panchina.guarda * Math.PI) / 180;
