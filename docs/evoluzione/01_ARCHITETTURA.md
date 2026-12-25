# 01 — Architettura

> Repository: `Gbc_monzoro` · fotografia al commit `af2a6cd`, voci al `6163ab1` · 25 dicembre 2026 · i percorsi partono da `corti/`

TypeScript, 14.196 righe più le voci, nessuna dipendenza a tempo di disegno: WebGL2 e tela 2D del browser. Tutto quello che non dipinge è puro e gira anche in Node.

## I componenti

| Cartella | Righe | Responsabilità | Dipende da |
|---|---|---|---|
| `motore/` | 3.533 | numeri, tempo, superfici, pennelli, luci, scheletro, camminata, gesti. Non sa niente di Monzoro | niente |
| `grammatica.ts` | 67 | le regole dell'opera: quanti disegni al secondo, come si passa da una posa all'altra, la bocca | `motore/numeri.ts` |
| `persone/` | 1.077 | corpo, testa e viso di adulti; le schede dei personaggi; le lettere ricamate | `motore/`, `cose/` (le mani sul manubrio) |
| `bestie/`, `cose/` | 486, 151 | il gallo e come recita; la bici | `motore/`, `grammatica.ts`, `persone/` |
| `luoghi/` | 3.683 | il contratto `Luogo`, i luoghi, la pianta del paese | `motore/` |
| `movimenti/` | 449 | camminare, pedalare, zampettare, andare in gruppo | `motore/`, `persone/`, `bestie/`, `cose/`, `luoghi/`; di `scene/palco.ts` la forma della scena |
| `scene/` | 1.170 | `palco.ts`, dai dati al disegno; `apertura.ts`, la discesa dall'alto; `gira.ts`, il giro da terminale; le scene di prova | tutto quanto sopra |
| `copione/` | 1.134 | il catalogo, il formato e il suo controllo, la composizione | tutto quanto sopra |
| `nuovi/` | 960 | personaggi, movimenti e luoghi scritti a dati da chi usa il sistema | `motore/`, `copione/`, `persone/`, `luoghi/` |
| `voci/` | 340 | dal testo al suono, alla durata e alla bocca; l'elenco delle voci pronte. Il modello non sta nella repo | `motore/numeri.ts`, `copione/` |
| `officina/` | 563 | la pagina: pittori in parallelo, pellicola, suono | `copione/`, `scene/` |
| `mcp/` | 354 | il server, i suoi testi, la forma per la pubblicazione | `copione/`, `nuovi/`, `officina/` |
| `test/` | 433 | sei file di prove | |

Le frecce non vanno tutte in giù: `copione/` e `nuovi/` si usano a vicenda, e così `copione/` e `scene/`, `movimenti/` e `scene/`. È segnato in [06](06_LIMITI_E_DEBITI.md), L07.

## Come passa un corto

```
 testo di una persona
      │   il suo Claude, guidato dal server MCP (mcp/)
      ▼
 copione JSON ──► controllo (copione/formato.ts, nuovi/insieme.ts) ──► errori in italiano
      │ buono
      ▼
 composizione (copione/componi.ts): tempi, sguardi, inquadrature, rumori
      ▼
 Corto = pezzi in fila: un'apertura dall'alto, poi le scene (tipo `Scena` del palco)
      ├──► suono (officina/suono.ts), chiesto un tratto alla volta
      ▼
 regista (copione/regista.ts): secondo → disegno
      ▼
 palco (scene/palco.ts): una Maglia per le cose ferme, una per quelle vive
      ▼
 pittore (motore/solido/pittore.ts): ombre, punti, finitura
      │
      ├──► browser: officina/pellicola.ts ──► mp4 scaricato dalla persona
      └──► terminale: scene/gira.ts (Playwright e ffmpeg) ──► out/<nome>/corto.mp4
```

Le due uscite usano la stessa composizione e lo stesso pittore. Cambia chi scrive il video: gli encoder del browser in un caso, ffmpeg nell'altro. I due mp4 quindi non sono uguali byte per byte.

## Che cosa sa ognuno

- **Il tempo è un argomento.** Nessun componente ha un orologio: `dipinge(t, …)` dà il disegno di quel secondo, in qualunque ordine lo si chieda. È quello che permette di dividere il lavoro fra pittori e di riprendere un giro interrotto.
- **Il catalogo è l'unico elenco.** `copione/catalogo.ts` dice che cosa esiste; controllo, composizione, server e testi leggono da lì.
- **Le cose nuove restano nel loro copione.** `conNuovi` dà un catalogo allargato valido solo per quel corto; quello comune non cambia.
- **Il server non ricorda e non esegue.** Il copione viaggia dentro l'indirizzo della pagina, dopo il `#`: il browser non lo spedisce a nessuno.

## Motore e opera

| Strato | Che cosa contiene | Di chi è |
|---|---|---|
| motore ereditato | `motore/` | comune con Isola |
| motore di Monzoro | `scene/palco.ts`, `luoghi/luogo.ts`, `movimenti/`, `copione/` tranne il catalogo, `nuovi/`, `officina/`, `mcp/server.ts` | generale nell'idea, ma vedi sotto |
| opera | `persone/` (le schede), `bestie/`, `cose/`, `luoghi/` (i luoghi), `copione/catalogo.ts`, `mcp/testi.ts`, `grammatica.ts` | Monzoro |

**La separazione in basso è netta, in alto no.** `motore/` non nomina mai Monzoro. Lo strato di mezzo invece sì: `scene/palco.ts` parte dalla panchina se non gli si dice un luogo e contiene la lattina e gli occhi rossi; `copione/componi.ts` ha regole scritte per il gallo e per la ciclabile. Per usarlo in un'altra opera andrebbe prima aperto in quei punti. È descritto in [06](06_LIMITI_E_DEBITI.md) e [08](08_TRASFERIBILITA.md).

## Dove gira

| Che cosa | Dove | Stato |
|---|---|---|
| giro da terminale | Node 22, Playwright con Chromium, ffmpeg | usato per tutti i video fatti finora |
| pagina | un file HTML solo, 1,17 MB, col codice dentro | provata in Chromium senza scheda video |
| server MCP | una funzione senza memoria, 1,95 MB, costruita da `mcp/fai.ts` | provato in memoria e in locale; **non ancora pubblicato** |
