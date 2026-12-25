// mcp/testi.ts — quello che il server racconta: il catalogo a parole, come si scrive un copione, com'è il tono. Puro.
//
// Gli elenchi non si scrivono qui: escono dal catalogo, così il server non può nominare una cosa che non c'è.

import { ARRIVI, CHI, FACCE, GESTI, LUCI, LUOGHI, ORE, SGUARDI, STRETTI, VOCE } from "../copione/catalogo";
import { LUNGA } from "../copione/formato";
import { VOCI } from "../voci/voci";
import esempio from "../copione/esempi/il-pullman.json";

const voci = (x: Readonly<Record<string, string | { che: string }>>) => Object.entries(x).map(([k, v]) => `- ${k}: ${typeof v === "string" ? v : v.che}`).join("\n");
const { bici: _, ...persone } = CHI;
const { da_solo: __, ...senzaDaSolo } = STRETTI;

export const INIZIO = `Monzoro è un paese vicino a Milano. Qui si fanno corti animati: un gruppo di amici strani, di sera, su una panchina o in un parcheggio, che parlano.

Questo server NON esegue niente e NON disegna niente: dà il catalogo, le regole, il controllo e i comandi esatti. Il corto lo gira il computer di chi lo fa.

Come si lavora, in quest'ordine:
1. Chiedi alla persona di che cosa parla il corto, chi c'è, dove. Se ha già il testo, si usa il suo: non riscriverlo se non te lo chiede.
2. Leggi "catalogo" e "come_si_scrive".
3. Scrivete insieme la sceneggiatura a parole: scene, battute, chi guarda chi, dove si tace. Falla leggere e approvare prima di andare avanti.
4. Traduci tutto in un copione JSON usando solo nomi del catalogo, o di cose nuove fatte così: "come_si_crea" dà il modulo per un personaggio, un movimento o un luogo, "prova_un_pezzo" lo controlla e lo fa vedere. Nel corto di chi le ha fatte valgono subito. Un nome che non esiste non si scrive: quello che non si può nemmeno creare si chiede con "manca", e intanto si usa la cosa più vicina.
5. Passa il copione a "controlla" finché non ci sono errori. Leggi anche gli avvisi e i tempi.
6. Passa il copione a "gira": ti dà il collegamento da aprire e, per chi lavora in un terminale, i comandi. Dagli alla persona così come sono.

Il tono: ironico, grottesco, spinto. Gente staccata dalla vita, a cui non importa niente di niente, che con parole banali dice cose di una profondità enorme. Parolacce e doppi sensi vanno bene. Si ride per quello che dicono, non per quello che fanno: le battute corte, i silenzi lunghi, e la frase grossa detta come se fosse la lista della spesa. Nessuno spiega la battuta. I personaggi sono tutti adulti e inventati: niente prese in giro di persone vere riconoscibili.`;

const DELLE_VOCI = `Come funzionano: chi scrive non fa niente. Ogni battuta la dice la voce di quel personaggio, la durata e la bocca vengono da lì, e "voce" nel momento (piano, lenta, forte) cambia come la dice. Le fa il computer di chi apre la pagina, gratis: la prima volta si preme «Fai parlare i personaggi» e si scarica il motore, che la pagina dice quanto pesa. Senza, il corto si gira lo stesso coi sottotitoli.
Un personaggio nuovo sceglie la sua con "parla_con". Le voci sono inventate: non si usano per far finta che parli una persona vera, e chi pubblica il video dice che sono fatte dal computer.
Per farla dire bene: frasi corte, la punteggiatura dove si respira, i numeri strani e le sigle scritti come si pronunciano («u esse bi»). Le risate e i versi scritti («ahah», «mmh») non vengono: meglio un silenzio o una faccia.
Chi ha registrato la battuta con la sua voce mette "dura" e "bocca" nel momento: quella battuta non viene toccata, e il suono lo monta lui.`;

export function catalogo(cosa: string): string {
  if (cosa in LUOGHI) {
    const L = LUOGHI[cosa];
    return `LUOGO «${cosa}»: ${L.che}\n${L.si_va ? `Qui si cammina per tutta la scena. Si può partire da: ${Object.keys(L.si_va).join(", ")} (campo "parte_da").\n` : ""}${L.luogo.giorno ? "Qui può fare giorno: \"ora\": \"giorno\" sulla scena, o \"luce\": \"alba\" in un momento.\n" : ""}\nPosti:\n${voci(L.posti)}\n\nInquadrature (la prima è quella da cui si parte):\n${voci(L.quadri)}\nE le strette, su chi vuoi:\n${voci(L.si_va ? STRETTI : senzaDaSolo)}`;
  }
  if (cosa === "personaggi") return `PERSONAGGI\n${Object.entries(persone).map(([k, c]) => `- ${k}: ${c.che} ${c.carattere} Parla con la voce «${c.parla_con}».`).join("\n")}\n- bici: ${CHI.bici.che} Si mette nei posti segnati per la bici; illpolli può starci in sella (allora il posto è di illpolli, e «bici» non si scrive).`;
  if (cosa === "voci") return `VOCI\n${voci(VOCI)}\n\n${DELLE_VOCI}`;
  if (cosa === "luoghi") return `LUOGHI (chiedi "catalogo" col nome del luogo per i posti e le inquadrature)\n${voci(LUOGHI)}\n\nL'apertura dall'alto può scendere su: ${ARRIVI.join(", ")}.`;
  if (cosa === "recitazione") {
    const di = (chi: "gallo" | "persone") => Object.entries(GESTI).filter(([k, g]) => k !== "niente" && ("solo" in g ? (g.solo as readonly string[]).includes("gallo") === (chi === "gallo") : chi === "persone")).map(([k, g]) => {
      const note = ["solo" in g && chi === "persone" ? `solo ${(g.solo as readonly string[]).join(", ")}` : "", "lattina" in g ? "serve la lattina" : "", "in_piedi" in g ? "solo in piedi" : "", "in_sella" in g ? "anche in sella" : "", "in_cammino" in g ? ("solo_in_cammino" in g ? "solo dove si cammina" : "anche camminando") : ""].filter(Boolean).join("; ");
      return `- ${k}: ${g.che}${note ? ` (${note})` : ""}`;
    }).join("\n");
    return `GESTI DELLE PERSONE\n${di("persone")}\n\nGESTI DEL GALLO\n${di("gallo")}\n\nFACCE (solo le persone)\n${voci(FACCE)}\n\nDOVE SI GUARDA (oltre al nome di chi è in scena)\n${voci(SGUARDI)}\n\nCOME SI DICE UNA BATTUTA\n${voci(VOCE)}\n\nLUCE\n${voci(LUCI)}\n\nORA DELLA SCENA\n${voci(ORE)}`;
  }
  return [catalogo("personaggi"), catalogo("luoghi"), catalogo("recitazione"), catalogo("voci")].join("\n\n");
}
export const COSE = ["tutto", "personaggi", "luoghi", "recitazione", "voci", ...Object.keys(LUOGHI)] as [string, ...string[]];

export const COME_SI_SCRIVE = `IL COPIONE è un JSON di soli dati.

{ "titolo": "…",
  "apertura": { "arriva": "panchina", "titolo": "…" },   ← facoltativa: Monzoro dall'alto, 15 secondi. Senza, scende da sola sul primo luogo; false per non averla
  "nuovi": { "personaggi": { … }, "movimenti": { … }, "luoghi": { … } },   ← facoltativo: le cose fatte con "come_si_crea"
  "scene": [ {
    "luogo": "tettoia",
    "ora": "giorno",                                       ← facoltativo, solo dove il luogo lo permette
    "in_scena": [ { "chi": "signore", "posto": "sinistra", "tiene": "lattina" } ],
    "inquadra": "largo",
    "momenti": [ … ] } ] }

UN MOMENTO è una battuta o un silenzio:
- "chi" e "dice": chi parla e che cosa dice, al massimo ${LUNGA} lettere. Un discorso lungo si divide in più momenti con lo stesso "chi".
- "pausa": i secondi di silenzio PRIMA della battuta; da sola, senza "dice", è un silenzio lungo così. Senza "pausa" passano 0,75 secondi (0,4 se continua lo stesso).
- "inquadra": da qui si vede così, finché non si cambia. Lo stacco cade prima della battuta.
- "guarda", "gesto", "faccia": che cosa fa chi parla. "mentre": [ { "chi": …, "guarda": … } ] è quello che fanno intanto gli altri.
- "voce": come la dice. "luce": che cosa fa la luce. "dura": in quanti secondi va detta; quasi mai serve, il tempo lo dà la voce.

QUELLO CHE VIENE DA SOLO, e quindi non serve scrivere: chi parla guarda chi ha parlato prima; chi ascolta si gira a modo suo; voci (chiedi "catalogo" di «voci»), bocche, palpebre, respiro; illpolli fa le tre dita; il gallo si pavoneggia; i sottotitoli; i suoni del posto. Un "guarda" scritto resta finché non se ne scrive un altro (o "chi_parla").

LA REGIA, in poche regole:
- Si comincia larghi, si stringe sulla frase che conta, si torna larghi per il silenzio dopo.
- Il primo piano è uno o due per scena: se è sempre stretto non pesa più.
- Prima della battuta finale 1,2-2 secondi di pausa; dopo, almeno 2 di silenzio.
- Pochi gesti. Fermi si ride di più.
- Dieci minuti sono circa 110-130 battute, in 5-8 scene. Per un primo corto meglio 1-2 minuti.

ESEMPIO INTERO, già girato:
${JSON.stringify(esempio, null, 1)}`;
