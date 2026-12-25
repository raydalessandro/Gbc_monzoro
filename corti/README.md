# I corti di Monzoro

> **La licenza MIT del repository non vale per questa cartella**: tutti i diritti riservati, vedi [LICENZA.md](LICENZA.md).

Corti animati nello stesso paese del gioco. Questa cartella sta in piedi da sola: ha il suo motore e non usa niente né del gioco né di altre repo. Il gioco non usa niente di qui.

| Cartella | Che cosa c'è |
|---|---|
| `motore/` | il disegno in volume: numeri, superfici, pennelli, luci, scheletro, camminata. Copia sua, nata da quello di Isola |
| `persone/`, `bestie/`, `cose/` | chi c'è: illpolli, il signore, la ragazza, il gallo, la bici |
| `luoghi/` | dove si gira, e la pianta del paese (`pianta.ts`) |
| `movimenti/` | camminare, pedalare, zampettare |
| `grammatica.ts` | le regole che fanno riconoscere un corto di Monzoro |
| `copione/` | un corto è un file di soli dati. `catalogo.ts` è l'elenco di ciò che esiste, `formato.ts` lo controlla, `componi.ts` lo mette in scena |
| `nuovi/` | personaggi, movimenti e luoghi che gli amici si fanno da soli, scritti a dati dentro il copione: chi li legge li controlla uno per uno e non esegue mai niente. Per entrare nel catalogo di tutti passano da Ray |
| `voci/` | come parlano: l'elenco delle voci e il motore che le fa nel browser. Il motore pesa e si prepara a parte: [voci/README.md](voci/README.md) |
| `officina/` | la pagina che gira un corto nel browser, coi suoni |
| `mcp/` | il server a cui si collega un Claude: dà catalogo, regole, controllo e comandi, non esegue niente |
| `scene/` | le scene di prova, e `gira.ts` che gira da terminale |

```bash
npm ci
npm run check                                   # prove e tipi
npm run gira -- copione/esempi/il-pullman.json  # esce out/il-pullman/corto.mp4 (servono ffmpeg e Playwright con Chromium)
npm run gira -- corto.json --prova tutte         # solo un fotogramma per battuta, in un foglio
npm run prova-sito                              # pagina e server su questo computer
npm run sito                                    # la forma che Vercel mette online
npm run sito-con-voci                           # la stessa, dopo aver preparato le voci: è quella che si pubblica
```

Il punto in cui il gioco potrà agganciarsi è il copione: è JSON, si apre in un corto con l'indirizzo della pagina (`mcp/server.ts`, `indirizzo`).
