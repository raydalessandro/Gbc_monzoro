# 06 — Limiti e debiti

> Repository: `Gbc_monzoro` · fotografia al commit `af2a6cd` · 25 dicembre 2026 · i percorsi partono da `corti/`
>
> Le voci chiuse non si cancellano: si segnano chiuse, col commit.

## Rischi architetturali

| # | Che cosa | Perché conta | Stato |
|---|---|---|---|
| L01 | **Le prove del motore non sono venute via col motore.** In Isola `cartoni.solido.test.ts`, `cartoni.passi.test.ts` e altre controllano aria, vita e passi. Qui `test/` ha solo le prove di Monzoro. Nel trasferimento è stato tolto anche il commento che rimandava a quella prova (`motore/solido/aria.ts`) | la regola «se cambi una riga qui, cambiala anche nella scheda video» non ha più niente che la controlli | aperto, trovato in questa ricognizione |
| L02 | **Copia intera del motore** (3.533 righe) in due repo, oggi uguali | una correzione fatta da una parte non arriva dall'altra. È una scelta voluta ([09](09_REGISTRO_DECISIONI.md)), ma il costo cresce ogni giorno | accettato |
| L03 | **Il copione non ha un numero di versione** | collegamenti e file già mandati agli amici possono smettere di funzionare a un cambio di formato | aperto; pesa dal giorno in cui il server è pubblico |
| L04 | **Opera e motore mescolati nello strato di mezzo**: `scene/palco.ts` conosce lattina, occhi rossi, panchina; `copione/componi.ts` conosce gallo e ciclabile | ogni caso nuovo allunga gli stessi due file; il trasferimento chiede di aprirli | aperto |
| L05 | **Nessuna CI per i corti.** L'unico flusso di GitHub pubblica il gioco | le prove girano solo se chi lavora se ne ricorda | aperto |
| L06 | Numeri dei pezzi assegnati per convenzione | due cose con lo stesso numero vicine perdono la riga fra loro, senza errori | prova solo su tre luoghi |
| L07 | **Cartelle che si usano a vicenda**: `copione/` con `nuovi/` e con `scene/`, `movimenti/` con `scene/` | non se ne può portare via una sola; oggi funziona perché tutto finisce in un pacchetto unico | aperto, trovato in questa ricognizione |

## Limiti del disegno

| # | Che cosa | Effetto |
|---|---|---|
| L08 | La riga d'inchiostro è proporzionale alla larghezza del quadro | sotto i 1920 punti di larghezza dipinta tende a sparire: si dipinge più fitto e poi si riduce |
| L09 | Una sola luce che fa ombra, e parallela | il lampione illumina ma l'ombra non parte da lui; pali e alberi lungo quella direzione fanno ombre finte su chi parla |
| L10 | Al massimo quattro lumi vicini e quattro persone | il resto si dipinge nei colori o resta fuori |
| L11 | Il pennello `luce` mostra il colore al quadrato | un colore scelto a occhio esce più scuro |
| L12 | Pieghe dei vestiti semplici | si nota sui calzoni, nei campi stretti |
| L13 | Le lettere ai lati del cappellino finiscono dietro la curva quando la testa gira | come su un cappellino vero, ma la scritta si legge meno |

## Limiti di quello che si può raccontare

- Si cammina solo sulla ciclabile, dritti e a velocità costante.
- Solo la tettoia sa fare giorno. L'osteria e la ciclabile non hanno un punto d'arrivo per l'apertura dall'alto.
- Un solo animale. Niente oggetti in mano oltre alla lattina.
- Niente musica oltre all'apertura. Le voci ci sono dal `d6ec6af`, senza risate né grida.
- Senza voci le durate delle battute sono stimate dal testo.

## Prestazioni

- Senza scheda video un corto di dieci minuti chiede ore. I numeri sono in [07](07_BENCHMARK_E_VALIDAZIONE.md).
- Nel browser il video sta tutto in memoria fino alla fine, e chiudere la pagina fa perdere il lavoro.

## Dipendenze

- `npm audit`, rifatto oggi: 4 segnalazioni, due critiche. Riguardano `vitest`, le due parti che si porta dietro (`@vitest/mocker`, `tinypool`) ed `esbuild` (solo il server di sviluppo su Windows). Sono strumenti di sviluppo e non finiscono nella pagina; `esbuild` serve però a costruirla. La correzione completa chiede un salto di versione di `vitest`: non provata.
- Playwright e ffmpeg servono al giro da terminale ma non sono in `package.json`: chi clona lo scopre dal README.

## Pubblicazione

- Il server MCP non è ancora in linea: il 25 dicembre il limite giornaliero di caricamenti di Vercel era esaurito.
- Il flusso che pubblica il gioco toglie `corti/` ma non `docs/`: il giorno in cui questo ramo arriva su `main`, anche questa documentazione verrebbe servita dal sito del gioco. La repo è già pubblica, quindi non svela niente di nuovo; è disordine, non un guaio.

## Tentativi falliti, e perché

| Tentativo | Com'è andata | Che cosa si è fatto |
|---|---|---|
| Otto disegni al secondo, come segno di stile (`b0da0c0`, Isola) | troppo a scatti per Ray | 24 in movimento, 12 da fermi (`da900d7`) |
| Tutto il quadro a biro su carta (`da900d7`) | rifiutato: rompeva il realismo già approvato | tolto (`6dde289`), scheda `MONZORO-003` |
| Un uovo al tegamino sul cappellino | «non rende» | una scritta ricamata (`d14aba7`) |
| Testa rasata come guscio liscio | sembrava una cuffia di legno | pennello liscio, guscio più spesso, stesso numero della testa così la riga non la contorna |
| Lettere C e G a tratti | si leggevano U | ridisegnate in `persone/lettere.ts` |
| Fuoco fatto di due masse | sembrava un oggetto | sedici lingue |
| Scritte sul muro a distanza fissa | facevano ombre sospese, o affondavano nella lamiera | una distanza per ogni fondo |
| Mano sull'altra spalla | entrava nel corpo di 3 cm. L'ha trovato una prova, non l'occhio | punto spostato |
| Pelli scure sotto il lampione | i tratti sparivano da lontano | un tono più chiaro (`b8fdcd3`): è un rimedio sul colore, non sulla luce |
| Persone nuove senza velocità di parola | durate non valide | 15,5 lettere al secondo se non è scritto altro |
| Ridipingere solo ciò che si muove, e una passata di sola profondità | immagini uguali e un browser solo più veloce, ma con quattro browser su quattro processori il ritmo restava quello | non portato nel codice |
| Voci con Qwen3-TTS a 8 bit | parlato incomprensibile | virgola mobile a 32 bit: si capisce, ma servono circa 9 secondi per ogni secondo di voce |
| Due gesti di fila con le ali del gallo | il primo, finendo, richiudeva il secondo dopo 0,3 secondi. Visto girando il primo corto | il secondo cancella la chiusura del primo; ora c'è una prova |
| Corsivo sottile per le battute dette piano | si leggeva male | grassetto corsivo |
| Girare solo un tratto da terminale (`--da`) | i disegni uscivano, il video no: ffmpeg cercava il numero zero | si parte dal numero giusto |

Le due su ridipingere e su Qwen3-TTS vengono dai thread del primo corto e delle voci: in questa repo non c'è niente con cui rifarle.
