// mcp/creare.ts — quello che il server racconta a chi vuole un personaggio, un movimento o un luogo nuovo: il modulo, gli elenchi, un esempio. Puro.
//
// Come in testi.ts, gli elenchi escono dal codice che li disegna. Gli esempi sono in copione/esempi/nuovi.json, e una prova li tiene senza errori.

import { LUOGHI } from "../copione/catalogo";
import esempi from "../copione/esempi/nuovi.json";
import type { Specie } from "../nuovi/insieme";
import { ORE_NUOVE } from "../nuovi/luoghi";
import { FORME, MANI } from "../nuovi/movimenti";
import { ASCOLTA, CAPELLI, CIGLIA, COLORI, CORPORATURE, FACCE_FORMA, NASI, OCCHI, PELLI, SEGNI, STANNO, TAGLI } from "../nuovi/persone";
import { VOCI, VOCE_DI_RISERVA } from "../voci/voci";
import { PEZZI, SFONDI, TERRE, type Tipo } from "../nuovi/pezzi";

const nomi = (x: object) => Object.keys(x).join(", ");
const voci = (x: Readonly<Record<string, string | { che: string }>>) => Object.entries(x).map(([k, v]) => `  - ${k}: ${typeof v === "string" ? v : v.che}`).join("\n");
const pezzo = ([k, p]: [string, Tipo]) => {
  const { w, d } = p.ingombro;
  const note = [w ? `${w} × ${d} metri` : "", p.siede ? `posti: ${Object.keys(p.siede).map((s) => (s ? `${k}_${s}` : k)).join(", ")}` : "", p.luce ? "fa luce" : "", p.colore ? "vuole anche `colore`, se vuoi" : "", p.testo ? "serve `testo`, al massimo 12 lettere" : ""].filter(Boolean).join("; ");
  return `  - ${k}: ${p.che} (${note})`;
};

const COME = `COME SI LAVORA
1. Fatti raccontare dalla persona com'è, a parole sue. Prima guarda nel catalogo se c'è già qualcosa di simile.
2. Riempi il modulo qui sotto. Si sceglie solo dagli elenchi: niente codice, niente immagini, niente campi in più.
3. Passalo a "prova_un_pezzo" finché non ci sono errori, e dai alla persona il collegamento: lo vede disegnato prima di usarlo. Si ritocca finché le piace.
4. Mettilo nel copione, nel campo "nuovi", e usalo per nome come tutto il resto: { "titolo": "…", "nuovi": { … }, "scene": [ … ] }.
Se è venuto bene e può servire a tutti, "proponi" prepara il messaggio per Ray: nel catalogo comune entra solo se dice di sì.

I nomi: minuscoli, senza accenti né spazi, e che non ci siano già.`;
const es = (s: Specie) => `ESEMPIO, già provato:\n${JSON.stringify({ [s]: esempi[s] }, null, 1)}`;

export const COME_SI_CREA: Record<Specie, string> = {
  personaggi: `UN PERSONAGGIO NUOVO

${COME}

LE REGOLE DI MONZORO, che il controllo pretende: è adulto, ha le palpebre a mezz'asta come tutti (vengono da sole), e ha almeno un segno strano in faccia che si legge da lontano.
Quella che non può controllare: è inventato. Niente persone vere riconoscibili, famose o del paese, a meno che la persona da disegnare sia d'accordo. Niente marchi veri nelle scritte.
Cammina, sta seduto e fa i gesti come gli altri. Non serve altro.

IL MODULO (obbligatori: che, carattere, segni)
"che": in una riga, chi è e che aspetto ha. "carattere": come parla e come si comporta; serve a scrivere le sue battute.
"eta": da 18 a 95. "alto": metri, da 1.5 a 1.98. "corporatura": ${nomi(CORPORATURE)}. "pelle": ${nomi(PELLI)}.
"viso": { "forma": ${nomi(FACCE_FORMA)}; "naso": ${nomi(NASI)}; "occhi": ${nomi(OCCHI)}; "sopracciglia": ${nomi(CIGLIA)} }
"capelli": { "taglio", "colore" }. Colori: ${nomi(CAPELLI)}. Tagli:
${voci(TAGLI)}
"barba": un colore dei capelli, o true per lo stesso colore. "occhiali": un colore dei vestiti. Senza, non ci sono.
"vestiti": { "sopra": felpa o cardigan; "colore"; "camicia" (solo col cardigan); "calzoni"; "scarpe" }. Colori: ${nomi(COLORI)}. Va bene anche un colore scritto "#6b4a35", se non è acceso.
"sta": come sta quando non fa niente.
${voci(STANNO)}
"ascolta": che cosa fa quando parla un altro.
${voci(ASCOLTA)}
"parla_con": con quale voce parla (se non lo dici, «${VOCE_DI_RISERVA}»). Sceglila su età e carattere, e diversa da quelle di chi gli parla accanto.
${voci(VOCI)}
"segni": uno o più.
${voci(SEGNI)}

${es("personaggi")}`,

  movimenti: `UN MOVIMENTO NUOVO

${COME}

Un movimento è una fila di pose, da 1 a 12, al massimo 12 secondi in tutto. Alla fine si torna da soli a stare come prima. Non si danno angoli ai gomiti: si dice dove va la mano, e il braccio ci arriva. Il controllo lo prova su tre corpi diversi, un magro, un medio e uno largo: se una mano non arriva, entra nella testa o corre troppo, dice in quale posa e di quanto.
Nel copione si usa come un gesto: "gesto": "ci_pensa". Lo può fare chiunque tranne il gallo e la bici. Se muove solo braccia, busto e testa si fa anche da seduti e camminando; se muove gambe o bacino, solo in piedi.
Fermi si ride di più: due o tre pose tenute a lungo valgono più di dieci veloci.

IL MODULO
"che": in una riga, che cosa fa. "pose": l'elenco. "ripete": true se ricomincia finché dura il momento.
OGNI POSA, tutto facoltativo:
"in": i secondi per arrivarci, da 0.2 a 3 (se non c'è, 0.6). "tiene": i secondi fermo lì, da 0 a 8 (0.3).
"destra", "sinistra": le mani di chi si muove, non di chi guarda. { "dove", "sposta": [in fuori, in su, in avanti] in centimetri, al massimo 25; "dita"; "palmo_su": true }. Una mano senza "dove" fa quello che farebbe da sola.
"busto": { "avanti": gradi, -40/40; "gira": verso la sua destra, -35/35; "pende": -20/20 }
"testa": { "su": gradi, -30/30 (negativo guarda in basso); "gira": verso la sua destra, -45/45; "pende": -25/25 }
"ginocchia": di quanti centimetri si abbassa, da 0 a 30. "bacino": centimetri verso la sua destra, -12/12.
"piede_destro", "piede_sinistro": [in fuori, in su, in avanti] in centimetri. Almeno uno resta a terra.
Dove va la mano:
${voci(Object.fromEntries(Object.entries(MANI).map(([k, v]) => [k, v.che])))}
Le dita:
${voci(FORME)}

${es("movimenti")}`,

  luoghi: `UN LUOGO NUOVO

${COME}

Si compone di pezzi pronti, come su un foglio visto dall'alto, in metri: "x" verso la destra di chi guarda, "z" verso chi guarda, lo zero in mezzo alla scena. Chi parla sta attorno allo zero, il fondo è a z negativa. Le ombre, il buio attorno e la luce delle lampade vengono da soli. Prima di cominciare guarda se basta un luogo che c'è: ${Object.keys(LUOGHI).join(", ")}.
Niente marchi veri nelle scritte e nelle insegne.
Poche cose, vicine a chi parla: il resto lo mangia il buio. Il controllo dice se qualcuno sta dentro un pezzo, se la camera ci finisce dentro, o se una faccia non si vede mai.

IL MODULO
"che": in una riga, che posto è.
"ora":
${voci(ORE_NUOVE)}
"terra": ${nomi(TERRE)}.
"sfondo": che cosa si vede dietro.
${Object.entries(SFONDI).map(([k, f]) => `  - ${k}: ${f.che} (sta a z ${f.z})`).join("\n")}
"scritte": sul muro, al massimo 4: { "testo": al massimo 24 lettere, "x", "da_terra": metri, "alta": metri, "colore" }.
"pezzi": al massimo 40: { "cosa", "x", "z", "gira": gradi, 0 verso chi guarda e 90 verso la destra del quadro }. "x" da -12 a 12, "z" da -11 a 5.
${Object.entries(PEZZI as Readonly<Record<string, Tipo>>).map(pezzo).join("\n")}
  I colori: ${nomi(COLORI)}.
"posti": dove si sta in piedi: { "nome_del_posto": { "x", "z", "gira", "che" } }. Fra due persone almeno mezzo metro. I posti a sedere li danno i pezzi, coi nomi scritti sopra; il secondo pezzo uguale si chiama «sedia2», il terzo «sedia3». Con "bici": true ci sta la bici.
"inquadrature": { "nome": { "guarda": [x, z] il punto in mezzo al quadro, "largo": quanti metri ci stanno, da 1.6 a 14, "da": da che parte si guarda in gradi, 0 è di fronte, "alta": a che altezza, "che" } }. La prima è quella da cui si parte. Senza, ce n'è una larga che prende tutto. Le strette (mezzo, primo, insieme) ci sono sempre.

${es("luoghi")}`,
};
