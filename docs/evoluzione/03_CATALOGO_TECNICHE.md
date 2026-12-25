# 03 — Catalogo tecniche

> Repository: `Gbc_monzoro` · fotografia al commit `af2a6cd` · 25 dicembre 2026 · i percorsi partono da `corti/`
>
> **Origine**: *Isola* vuol dire ricevuta col motore e non modificata; *Monzoro* vuol dire nata qui, con la scheda in [05](05_INNOVAZIONI.md) se è un'innovazione. Tutte le tecniche elencate sono nel codice.

## Disegno

| Tecnica | Come | Dove | Origine |
|---|---|---|---|
| Superfici rifatte a ogni fotogramma | niente pelle che si deforma: tubi, fogli e corpi tondi si ricostruiscono attorno ai giunti | `motore/solido/persona/corpo.ts` | Isola |
| Acquerello su volumi | due passate in WebGL2: colore, grana e luce; poi riga d'inchiostro, aria, nebbia, cielo | `motore/solido/pennelli.ts` | Isola |
| Riga d'inchiostro | passa dove cambia il numero del pezzo o la forma fa un gradino | `motore/solido/pennelli.ts` | Isola |
| Grana attaccata al punto a riposo | il pigmento segue il braccio che si muove | `motore/solido/maglia.ts` | Isola |
| Volto dipinto su una tela e steso sulla testa | tela 2D, poi proiezione | `motore/solido/persona/viso.ts` | Isola |
| Segni dell'età, segni strani, trucco del tempo sul viso | sopra la stessa tela | `persone/viso.ts` | Monzoro |
| Posizioni contate dall'occhio | tiene i decimali anche a due chilometri | `motore/solido/pennelli.ts` | Isola |
| Mucchi di triangoli scartati se fuori quadro | divisione sul lato più lungo, 5.000 triangoli per mucchio | `motore/solido/pittore.ts` | Isola |
| Lettere come geometria | ricami e insegne fatti di tratti di spessore variabile: non si specchiano e si leggono da vicino | `persone/lettere.ts`, `luoghi/insegne.ts`, `luoghi/bar_insegne.ts` | Monzoro |
| Un paese intero in scala 1:10 | così riga e ombre, tarate per pochi metri, restano visibili dal cielo | `luoghi/paese.ts` | Monzoro, `MONZORO-007` |
| Luce di decine di lampioni dipinta nei colori | il motore ne accetta quattro; gli altri si calcolano sui vertici, con l'ombra delle case | `luoghi/paese.ts` (`illumina`) | Monzoro, `MONZORO-007` |
| Notte che diventa giorno | due versioni dipinte dello stesso luogo che sfumano, poi sale la luce | `scene/palco.ts` (`SCHIARISCE`) | Monzoro, `MONZORO-013` |

## Movimento

| Tecnica | Come | Dove | Origine |
|---|---|---|---|
| Prima le orme, poi il corpo | il piede a terra non può scivolare | `motore/solido/persona/passo.ts` | Isola |
| Gesti con un nome | si dice dove finiscono polso, dita e gomito; rincorsa, arco e ritardo sono comuni | `motore/solido/persona/gesti.ts` | Isola |
| Aria seminata | tre modi di soffiare; gli stessi conti in TypeScript e sulla scheda video | `motore/solido/aria.ts` | Isola |
| Disegni a passo variabile | 24 al secondo mentre qualcuno si muove, 12 da fermi | `grammatica.ts` (`scatto`) | Monzoro, `MONZORO-002` |
| Pose tenute | rincorsa, arrivo appena oltre, la mano 9 centesimi dopo la testa | `grammatica.ts` (`pose`, `passaggio`) | Monzoro, `MONZORO-002` |
| Camminata svogliata | caratteri diversi sopra le stesse orme | `movimenti/cammina.ts` | Monzoro |
| Bici a passo d'uomo | la ruota dietro ondeggia, il manubrio la rincorre, le ruote girano dei metri fatti | `movimenti/pedala.ts` | Monzoro, `MONZORO-008` |
| Gallo che cammina | testa ferma nello spazio a ogni passo, poi scatta | `movimenti/zampetta.ts` | Monzoro |
| Becco che segue le parole | il tempo di ogni lettera dal testo, le vocali aprono | `bestie/gallo_recita.ts` | Monzoro, `MONZORO-006` |

## Cinema

| Tecnica | Come | Dove | Origine |
|---|---|---|---|
| Camera ferma e stacchi | regola dell'opera | `grammatica.ts`, regola 6 | Monzoro |
| Camera che accompagna | ripresa e ombre sono funzioni del tempo appoggiate alla stessa strada di chi va | `movimenti/strada.ts` (`accompagna`, `ombreCon`) | Monzoro, `MONZORO-008` |
| Discesa dal cielo | la distanza si dimezza a tempo costante | `scene/discesa.ts` | Monzoro, `MONZORO-007` |
| Inquadrature calcolate | da dove sono le teste, scansando chi entrerebbe a metà faccia | `copione/componi.ts` (`stringi`) | Monzoro, `MONZORO-010` |
| Ascolto automatico | chi ascolta segue chi parla con ritardo e misura suoi | `copione/componi.ts` | Monzoro, `MONZORO-010` |
| Sottotitoli su due righe | a capo vicino alla metà, meglio dopo una virgola | `scene/palco.ts` (`righe`) | Monzoro |

## Suono

| Tecnica | Come | Dove | Origine |
|---|---|---|---|
| Ambienti sintetici | rumore filtrato in un nastro di 11 secondi che gira, più grilli, passeri, ronzio | `officina/suono.ts` | Monzoro, `MONZORO-012` |
| Rumori dai movimenti | passi, unghie e pedali cadono dove il movimento tocca terra | `copione/cammino.ts` (`rumori`) | Monzoro, `MONZORO-012` |

Il suono dell'apertura dall'alto è un file già fatto (`officina/apertura.mp3`), non sintetizzato al momento.

## Calcolo

| Tecnica | Come | Dove | Origine |
|---|---|---|---|
| Fotogramma come funzione del tempo | nessuno stato: ordine e divisione del lavoro non contano | tutto | Rocco e Zara (`motore/tempo.ts`), Isola |
| Un browser per processore | quattro Chromium che pescano dalla stessa coda | `scene/gira.ts` | Isola (la misura), Monzoro (questo programma) |
| Si dipingono solo i disegni diversi | i doppi si copiano | `scene/gira.ts`, `officina/pellicola.ts` | Monzoro |
| Ripresa di un giro interrotto | si tengono i fotogrammi già sul disco | `scene/gira.ts` (`--riprendi`) | Monzoro |
| Film nel browser | lavoratori con tela fuori schermo, WebCodecs, mp4 in memoria | `officina/` | Monzoro, `MONZORO-011` |
| Colori del video calcolati in casa | I420, BT.709, da 16 a 235: ogni browser altrimenti farebbe a modo suo | `officina/tinte.ts` | Monzoro |
| Copione dentro l'indirizzo | deflate e base64url dopo il `#` | `mcp/server.ts` (`indirizzo`) | Monzoro, `MONZORO-014` |
| Nome più vicino negli errori | distanza fra parole | `nuovi/somiglia.ts` | Monzoro, `MONZORO-009` |
| Controllo geometrico dei movimenti | portata del braccio, mano dentro testa o busto, velocità, su tre corpi | `nuovi/movimenti.ts` (`prova`) | Monzoro, `MONZORO-015` |
