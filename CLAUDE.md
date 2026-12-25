# Gbc_monzoro: chi legge che cosa

Due cose separate nella stessa repo: non si usano a vicenda.

| Se tocchi | Leggi prima |
|---|---|
| i corti animati (`corti/`): motore, personaggi, luoghi, copione, pagina, server MCP | [corti/README.md](corti/README.md). Prima di salvare: `cd corti && npm run check` |
| il gioco (`index.html`, `modules/`, `tools/`) | [tools/MODULE_API.md](tools/MODULE_API.md) |
| la documentazione dell'evoluzione del motore (`docs/evoluzione/`) | [.claude/agents/custode-evoluzione.md](.claude/agents/custode-evoluzione.md). La tiene solo lui |

- Si lavora su un ramo e si arriva a `main` con una pull request: `main` pubblica il gioco da solo.
- La repo è pubblica: niente fotografie, niente dati personali, niente segreti.
- Se nei corti introduci una tecnica nuova, cambi un contratto o fai una misura, scrivilo nel messaggio di commit col motivo e con quello che non ha funzionato: è da lì che il custode ricostruisce la storia.
