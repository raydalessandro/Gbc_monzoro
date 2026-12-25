# 07 — Benchmark e validazione

> Repository: `Gbc_monzoro` · fotografia al commit `af2a6cd` · 25 dicembre 2026 · i percorsi partono da `corti/`

## La macchina

Tutte le misure vengono da contenitori con **4 processori, 15 GB di memoria e nessuna scheda video**: WebGL2 è calcolato dal processore. Oggi: Node 22.24, Chromium di Playwright (build 1243), ffmpeg 6.1.1. I tempi ballano del 10-20% da un giro all'altro (misura di Isola): valgono i confronti fatti di fila.

**Nessuna misura esiste con una scheda video**, che è il caso normale per un amico col suo computer.

## Misure rifatte oggi, al commit `af2a6cd`

| Che cosa | Risultato |
|---|---|
| Prove automatiche | 163 su 163 in 6 file, 7,0 s |
| Prove dopo l'arrivo delle voci (`6163ab1`) | 179 su 179 in 7 file, 10,5 s |
| Tipi (`tsc --noEmit`) | nessun errore |
| Corto di misura (sotto), 1920×1080 dipinto a 1,5 | 10,4 s di film, 249 fotogrammi, 213 disegni diversi: **148 s** e **153 s** in due giri |
| Costo di un disegno, tutto compreso, con quattro browser | **0,70-0,72 s** |
| Determinismo | i due giri danno 249 fotogrammi, video e suono **identici byte per byte** |

Il determinismo è provato sulla stessa macchina e con le stesse versioni. Fra macchine o browser diversi **non è stato provato**, e con una scheda video vera i punti possono cambiare.

Il corto di misura: due persone sotto la tettoia, poi una persona e il gallo che camminano sulla ciclabile. Si gira con `npm run gira -- <file>`.

```json
{"titolo":"misura","apertura":false,"scene":[{"luogo":"tettoia","in_scena":[{"chi":"signore","posto":"sinistra"},{"chi":"illpolli","posto":"centro"}],"momenti":[{"chi":"signore","dice":"Domani piove.","inquadra":"largo"},{"chi":"illpolli","dice":"Domani.","inquadra":"mezzo:illpolli"},{"pausa":1}]},{"luogo":"ciclabile","in_scena":[{"chi":"ragazza","posto":"davanti"},{"chi":"gallo","posto":"in_fondo"}],"momenti":[{"chi":"gallo","dice":"Io cammino."},{"pausa":1}]}]}
```

## Misure della giornata, non rifatte

| Che cosa | Risultato | Da dove viene |
|---|---|---|
| Scena seduta di 19 s, 1080p | 3 min 46 s | thread del sistema |
| Scena in cammino di 29,5 s, 1080p | circa 12 min | thread della ciclabile |
| Pagina nel browser, 720p | circa 30 s per ogni secondo di corto | thread del sistema |
| Anteprima di una cosa nuova nella pagina | 33-41 s | thread del sistema |
| Lunghezza dei collegamenti di anteprima | 543-839 caratteri | thread del sistema |
| Primo corto, circa 6 minuti, 103 battute | girato, 5 minuti e 47 secondi di film; il tempo vero di lavorazione non è stato annotato | thread del primo corto, sul motore di `79c425c` più le sue modifiche |

Dal motore di Isola (`animazione/docs/RENDER.md`, a misura doppia): 1,04-1,22 s a fotogramma sulla sua scena più pesante, con quattro browser. Le tre misure non si confrontano fra loro: cambiano scena e fittezza.

### Che cosa vuol dire per un corto di dieci minuti

Dieci minuti sono 14.400 fotogrammi. Al costo misurato oggi, e se si muove sempre qualcosa, sono poco meno di tre ore; se si sta fermi quasi sempre, circa la metà. È un calcolo, non una prova.

## Pesi

| Che cosa | Peso |
|---|---|
| La pagina intera, col motore dentro | 1,17 MB |
| Il server MCP costruito | 1,95 MB |
| Il corto di misura, 10,4 s in 1080p | 7,1 MB |

## Consumi

Non misurati: memoria della pagina durante un corto lungo, energia, uso di gettoni dei modelli. Il motore non chiama nessun modello mentre disegna, compone o controlla: i modelli servono solo a chi scrive il codice o il copione.

## Modelli usati

| Per che cosa | Modello | Dove si sa |
|---|---|---|
| scrivere motore, luoghi, copione | Claude Opus 5.6 | messaggi di commit |
| voci del primo corto | Qwen3-TTS 1.7B | dal thread; non è nel codice |
| voci nella pagina | Supertonic 3, ridotto a 8 bit | `voci/confeziona.py` |

## Che cosa coprono le prove

| File | Che cosa controlla |
|---|---|
| `test/copione.test.ts` | errori, composizione di ogni luogo, posto e inquadratura, alba, rumori, suono a pezzi, server |
| `test/nuovi.test.ts` | cose nuove: esempi, errori, dati storti, ogni voce degli elenchi, strumenti del server |
| `test/ciclabile.test.ts` | piedi e zampe piantati, ruote, luogo che si ripete, lumi |
| `test/campetto.test.ts`, `test/osteria.test.ts` | numeri dei pezzi, posti, scritte, lumi |
| `test/paese.test.ts` | la discesa dall'alto |
| `test/voci.test.ts` | battute da dire, durate, bocca, volume, voci diverse; il motore è finto |

**Non coperti**: il motore in `motore/` da solo ([06](06_LIMITI_E_DEBITI.md), L01), l'aspetto delle immagini, la pagina, la bocca sul viso, il motore vero delle voci, tettoia, bar e panchina per conto loro.

## Confronti di immagini fatti

- Dopo il trasferimento da Isola, fotogrammi e suoni identici (messaggio di `79c425c`).
- Dopo l'arrivo delle cose nuove (`1e6d8ee`), nove fotogrammi su nove identici in tre scene: gallo, strada, alba.

I fotogrammi di riferimento **non sono conservati nella repo**: per rifare il confronto bisogna rigirarli dai due commit.

## Non verificato

- Un Claude vero collegato al server; una persona fuori dal progetto che fa un corto.
- La pagina con una scheda video, su telefono, in Safari e in Firefox.
- Suono e voci a orecchio, da parte di chi ha scritto il codice.
- Un corto lungo girato per intero, da terminale o nella pagina.
- Il server pubblicato e raggiungibile da fuori.
