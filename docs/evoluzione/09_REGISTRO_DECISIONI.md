# 09 — Registro decisioni

> Repository: `Gbc_monzoro` · fotografia al commit `af2a6cd` · 25 dicembre 2026
>
> Tutte le decisioni sono del 25 dicembre 2026. Le ore sono UTC. «Dal thread»: la ragione non sta nel codice né nei commit.

| # | Decisione | Alternative considerate | Ragione | Chi | Appiglio |
|---|---|---|---|---|---|
| D01 | Persone realistiche, inventate da zero, partendo dai bambini di Isola | caricature a inchiostro (raccomandata), animali, pixel come il gioco | scelta d'autore; un corpo comune esisteva già in Isola. Costo accettato: il tempo di disegno passa da meno di un'ora a ore per dieci minuti | Ray, 11:10 | dal thread; `07d85da` |
| D02 | Una grammatica visiva propria invece del realismo spinto | inseguire il realismo | quello che non è a livello diventa regola riconoscibile | Ray, 11:32 | `corti/grammatica.ts`, `b0da0c0` |
| D03 | Personaggi tutti adulti | età miste | il tono dei dialoghi | coordinatore, 11:31 | `corti/nuovi/persone.ts` accetta età da 18 anni |
| D04 | 24 disegni al secondo in movimento, 12 da fermi | 8 fissi | meno scatti senza perdere le pose tenute | Ray chiede, il thread sceglie i valori | `da900d7` |
| D05 | Via lo stile a biro | tre direzioni a confronto | «meglio prima» | Ray, 12:08 | `6dde289` |
| D06 | Scene solo dati, palco comune | un programma per scena | la terza scena ripeteva le prime due | thread del sistema | `6dde289` |
| D07 | Un contratto per i luoghi prima di dividerli fra agenti | farli in fila in un thread solo | Ray vuole che dettaglio e livello non calino | Ray, 13:43; thread del sistema | `6090bd6`, `da372cb` |
| D08 | Il paese in scala uno a dieci | ritarare riga e ombre sulla distanza | il motore resta quello di Isola, senza modifiche | thread del paese | `e862794` |
| D09 | L'apertura dall'alto è uguale per tutti, con due soli dati | un'apertura per corto | approvata come introduzione delle puntate | Ray, 14:41 | `corti/scene/apertura.ts` |
| D10 | Il copione nomina solo ciò che esiste | lasciare che l'AI scriva scene in codice | chi monta «non deve inventare nulla» | Ray, 10:13; thread del sistema | `14af6cc` |
| D11 | Tempi calcolati dal testo, mai scritti a mano | secondi nel copione | chi scrive non li sa; con le voci vere comanda `dura` | thread del sistema | `corti/copione/tempi.ts` |
| D12 | Il video si fa nel browser della persona | un server che disegna; solo il terminale | niente costi, niente installazioni, niente testi altrui da custodire | thread del sistema | `9676c8e` |
| D13 | Il server MCP dà comandi e non esegue | un server che gira i corti | richiesta esplicita, già così in `Isola_motion` | Ray, 10:13 | `cfdb90f` |
| D14 | Il copione viaggia dopo il `#` dell'indirizzo | salvarlo e dare un codice corto | niente da conservare. Costo: collegamenti lunghi | thread del sistema | `corti/mcp/server.ts` |
| D15 | Monzoro lascia la repo di Isola | restare in una sua cartella | Isola deve restare Isola; più avanti i corti si legheranno al gioco | Ray, 17:28 | `79c425c` |
| D16 | Copiare il motore invece di condividerlo | un pacchetto comune | quattro motori indipendenti, da unire a fine sviluppo | Ray, 17:28 e 19:54 | `79c425c`, [mandato](../CUSTODE_EVOLUZIONE.md) |
| D17 | Portare solo le parti usate | copiare tutto il motore di Isola | Monzoro non usava pupazzi, musica, episodi. Non risulta una decisione sulle prove del motore, rimaste indietro (L01) | thread del sistema | `79c425c` |
| D18 | Licenza a parte per `corti/`: tutti i diritti riservati | la MIT del gioco | la repo è pubblica e i corti sono un'opera | thread del sistema; una conferma di Ray non risulta | `corti/LICENZA.md` |
| D19 | Gli amici creano cose nuove scrivendo dati, mai codice | solo il catalogo; far scrivere TypeScript | non si esegue niente che arrivi da fuori | Ray chiede la possibilità, 17:32; il thread sceglie la forma | `1e6d8ee` |
| D20 | Una cosa nuova resta nel suo corto; nel catalogo comune entra se lo decide Ray | catalogo aperto | custodia dell'opera | thread del sistema | strumento `proponi` in `corti/mcp/server.ts` |
| D21 | Il server va sul Vercel di Ray | altri posti | scelta su scheda | Ray, 17:25 | online dal 26 dicembre, `corti-monzoro.vercel.app`, commit `2840335` |
| D22 | Un custode dell'evoluzione, uno per motore | un custode unico; unire subito | quattro ricerche indipendenti lette con lo stesso protocollo | Ray, 19:54 | [mandato](../CUSTODE_EVOLUZIONE.md) |
| D23 | Le voci nascono nel browser, da un modello ridotto; il modello non sta nella repo | un servizio a pagamento; registrarle tutte prima | niente costi, e le parole non escono dal computer. Costo: 117 MB la prima volta | thread delle voci | `d6ec6af` |

## Aperte

- Le voci: per ora restano queste; Ray vuole riprenderle più avanti insieme agli altri motori (Ray, 21:04).
- Se tenere fra i gesti la lattina che resta per aria: nessuno l'ha detto in modo esplicito.
- Quando il ramo dei corti arriva su `main`.
