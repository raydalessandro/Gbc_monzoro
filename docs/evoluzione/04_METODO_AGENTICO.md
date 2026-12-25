# 04 — Metodo agentico

> Repository: `Gbc_monzoro` · fotografia al commit `af2a6cd` · 25 dicembre 2026
>
> Descrive come si è lavorato davvero nella prima giornata. Non è una regola per il futuro. Quasi tutto viene dai thread del progetto e dai messaggi di commit: in questa repo, fino a oggi, il metodo non era scritto.

## Chi fa che cosa

| Ruolo | Chi | Responsabilità |
|---|---|---|
| Autore | Ray | tono, aspetto, testi, scelte; approva guardando immagini e video; decide che cosa si pubblica |
| Coordinatore | un agente | riceve le richieste, apre i thread, passa le parole di Ray, a volte aggiunge un'interpretazione sua e la dichiara |
| Sistema | un thread | motore di Monzoro, contratti, unione dei rami, copione, pagina, server |
| Luoghi | un thread per luogo (tettoia, osteria, campetto, bar, paese dall'alto, ciclabile) | un luogo, dai riferimenti al video di prova |
| Dialoghi, primo corto, voci | un thread ciascuno | testo e regia; registrazione delle voci |
| Custode dell'evoluzione | il thread del sistema, dal 25 dicembre sera | questa documentazione |

Rispetto ai reparti di Rocco e Zara, qui **non ci sono ruoli permanenti scritti in repo**, tranne il custode. I thread nascono per un pezzo di lavoro e finiscono con lui.

## Come si dividono il lavoro

1. **Prima il contratto, poi il parallelo.** I cinque luoghi del pomeriggio sono partiti insieme solo dopo due commit che aprivano il palco ai luoghi, coi posti per nome e le ombre per ripresa (`6090bd6`, `da372cb`, in Isola). Ognuno aveva un ramo suo e file suoi.
2. **I file comuni hanno un padrone.** Chi ne aveva bisogno chiedeva una modifica precisa, facoltativa e senza effetto sulle scene esistenti. È successo due volte per la ciclabile (`587b6ca`, `36d4d4e`).
3. **Il padrone unisce.** Quattro rami di luoghi e il paese dall'alto sono stati uniti in pochi secondi, alle 14:40, senza modifiche a mano.
4. **La consegna è un messaggio con dentro tutto**: ramo, commit, nomi esportati, file altrui toccati, che cosa non va ancora.

Ray l'ha chiesto così: «Dividi il lavoro tra agenti cosi non calano i dettagli e il livello».

## Come si controlla

- **Guardando.** Fogli di fotogrammi a grandezza piena, prima di consegnare. Quasi tutti i difetti di [06](06_LIMITI_E_DEBITI.md) sono stati trovati così, non dalle prove automatiche.
- **Byte per byte.** Dopo un cambio che non deve cambiare l'immagine, gli stessi fotogrammi si rigirano e si confrontano.
- **Prove automatiche** su quello che è puro: vertici, tempi, errori, suono, server. Non c'è una prova automatica dell'immagine.
- **Dichiarando le lacune.** Ogni consegna dice che cosa non è a livello o non si è potuto controllare. Gli agenti non sentono l'audio e non vedono il video scorrere: il giudizio su voci e fluidità è di Ray.

## Dove interviene la persona

| Momento | Che cosa è successo |
|---|---|
| Scelta dell'aspetto | Ray ha risposto con parole sue a una scheda con quattro opzioni |
| Prova di stile a biro | realizzata per intero, rifiutata, tolta in un quarto d'ora ([09](09_REGISTRO_DECISIONI.md)) |
| Luoghi | Ray manda i riferimenti e corregge le posizioni sulla pianta |
| Pubblicazione del server | chiesta con una scheda, approvata; non ancora fatta |
| Cose nuove degli amici | restano nel loro copione: per entrare nel catalogo comune passano da Ray (strumento `proponi`) |

## Il contesto

- Le decisioni stanno in tre posti: i thread, i messaggi di commit, la memoria del progetto. Solo i messaggi di commit viaggiano con la repo.
- I riferimenti fotografici restano fuori dalle repo, per scelta.
- I file di passaggio fra thread (video, misure, piccole modifiche da applicare) stanno in una cartella condivisa del progetto, non qui: chi legge solo la repo non li vede.

## Che cosa non ha funzionato

- **Un suggerimento del coordinatore preso come richiesta.** Lo stile a biro nasce dal consiglio di dare all'immagine una materia sua; Ray aveva in mente la fisica, non il disegno. Costo: circa mezz'ora di lavoro e un video.
- **Consumare un limite comune senza accorgersene.** Ogni ramo spinto in Isola faceva partire tre anteprime; tanti thread in parallelo hanno esaurito i cento caricamenti giornalieri di Vercel e fermato la pubblicazione del server.
- **Un file escluso da un `.gitignore` scritto per il gioco**: chi clonava non poteva installare i corti. L'ha trovato un altro thread, non chi aveva fatto il lavoro (`af2a6cd`). Da allora la prova si fa anche da un clone pulito.

## Dipendenze del metodo

I thread di questa giornata sono sessioni di Claude (nei messaggi di commit, Claude Opus 5.6) in ambienti con quattro processori e senza scheda video. Quanto del metodo valga con altri modelli o con meno contesto non è stato provato.
