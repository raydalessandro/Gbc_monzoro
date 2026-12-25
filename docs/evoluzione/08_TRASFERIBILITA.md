# 08 — Trasferibilità

> Repository: `Gbc_monzoro` · fotografia al commit `af2a6cd` · 25 dicembre 2026 · i percorsi partono da `corti/`
>
> Valutazioni fatte leggendo il codice. **Nessun trasferimento verso un altro motore è stato provato**: l'unico spostamento avvenuto è quello da Isola a qui, con lo stesso motore sotto.

## Universali: non sanno né di Monzoro né di questo disegno

| Componente | Perché |
|---|---|
| `officina/pellicola.ts`, `officina/tinte.ts` | vogliono solo una funzione dal tempo ai punti |
| `nuovi/dati.ts`, `nuovi/somiglia.ts` | un lettore che raccoglie errori col nome più vicino |
| `motore/tempo.ts`, `motore/numeri.ts` | numeri, curve, caso seminato. Vengono da Rocco e Zara |
| L'idea di `mcp/`: comandi e non esecuzione, dati nell'indirizzo | non dipende da che cosa si disegna |
| Suono chiesto a tratti (`officina/suono.ts`, il meccanismo) | non dipende dall'immagine |

## Trasferibili a chi ha lo stesso motore in volume (oggi: Isola)

| Componente | Che cosa serve |
|---|---|
| corpo adulto (`persone/corpo.ts`, `persone/testa.ts`, `persone/viso.ts`) | lo stesso scheletro |
| `luoghi/luogo.ts` | la stessa luce e la stessa maglia |
| `movimenti/strada.ts`, `movimenti/gruppo.ts` | la camminata sulle orme |
| controllo geometrico dei movimenti (`nuovi/movimenti.ts`) | scheletro con misure per persona |
| illuminazione dipinta sui vertici (`luoghi/paese.ts`) | accesso alla maglia prima di caricarla |

## Generalizzabili, ma non così come sono

| Componente | Che cosa andrebbe aperto prima |
|---|---|
| `scene/palco.ts` | luogo di riserva, lattina, occhi rossi, colori delle parole |
| `copione/componi.ts`, `copione/formato.ts` | le regole del gallo e della ciclabile; il catalogo passato da fuori dappertutto (oggi in parte già lo è, come `K`) |
| `copione/catalogo.ts` | è un file di codice: per leggerlo da un altro linguaggio servirebbe come dati |
| `mcp/testi.ts` | i testi dell'opera separati dalla forma |
| `scene/gira.ts` | cartelle e misure fissate dentro |

## Di Monzoro e basta

Le schede delle persone, il gallo, la bici, i luoghi veri, la pianta, il tono raccontato dal server, i valori della grammatica (palpebre a mezz'asta, camera ferma, silenzio prima della frase grossa).

## Incompatibili o da verificare

- **Con il disegno a inchiostro di Rocco e Zara**: `Luogo`, corpo e camera presumono superfici in metri. Copione, composizione dei tempi, officina e suono no: sono il punto d'incontro più probabile.
- **Con storie narrate**: il copione di Monzoro non ha una voce narrante. Isola e Rocco e Zara ne hanno bisogno.
- **Con la camera che si muove**: il contratto la permette; il copione la usa solo per accompagnare chi va sulla ciclabile e per la discesa iniziale.
- **Con NVLL CLICK**: non si può dire niente, non è stato letto.

## Che cosa Monzoro non ha e altri sì

Visto in Isola e in Rocco e Zara, non portato qui: musica e partitura, narratrice, montaggio a episodi con dissolvenze, una grammatica delle emozioni nelle inquadrature, le prove del motore, reparti di agenti permanenti.

## Come si riconosce un trasferimento riuscito

Ogni scheda di [05](05_INNOVAZIONI.md) ha la sua prova. Il minimo comune: lo stesso ingresso dà gli stessi numeri prima e dopo; una persona guarda il risultato nella nuova opera; chi riceve non ha dovuto leggere il codice di Monzoro.
