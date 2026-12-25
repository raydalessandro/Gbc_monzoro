# 02 — Contratti e interfacce

> Repository: `Gbc_monzoro` · fotografia al commit `af2a6cd` · 25 dicembre 2026 · i percorsi partono da `corti/`
>
> Qui c'è la forma dei contratti e che cosa promettono. I campi completi, coi commenti, sono nei file citati, che fanno fede.

## Spazio, unità, tempo

- Il mondo è in **metri**: x verso est, y in su, z verso chi guarda. Angoli in radianti nel motore, in **gradi** nei dati che scrivono le persone. Un giro di 0 guarda verso +z.
- La testa si misura in mezze larghezze del viso, con lo zero in mezzo agli occhi.
- Il tempo è in **secondi**, e arriva sempre come argomento. Il film va a 24 fotogrammi al secondo (`FOTOGRAMMI` in `grammatica.ts`); `scatto(t, mosse)` dice quale disegno si vede: 24 diversi al secondo mentre qualcosa si muove, 12 da fermi.
- Il caso è seminato: `dado(seme)` in `motore/numeri.ts`.

## Le superfici: `Maglia`

`motore/solido/maglia.ts`. Una lista di vertici di 14 numeri (`PASSO`) e di triangoli. Ogni punto porta colore, posizione a riposo (a cui è attaccata la grana), pennello e **numero del pezzo**: dove si toccano due numeri diversi passa la riga d'inchiostro.

I numeri dei pezzi sono spartiti per convenzione, scritta in `luoghi/luogo.ts`:

| Numeri | Di chi |
|---|---|
| 0 | niente riga |
| 1-139 | le persone, 34 a testa (da qui il limite di quattro) |
| 140-149 | le cose in mano |
| 150-189 | il luogo |
| 190-209, 210-229 | la bici, il gallo |
| 240-243 | i visi |

Le prove controllano che campetto, osteria e ciclabile restino nei loro numeri. Gli altri luoghi non hanno questa prova.

## I personaggi

| Contratto | File | Che cosa descrive |
|---|---|---|
| `Persona`, `Misure`, `Tratti`, `Tinte` | `motore/solido/persona/posa.ts` | proporzioni, forma del viso, colori. Ereditato da Isola |
| `Paesano` | `persone/scheda.ts` | estende `Persona` per adulti e ragazzi: capelli, barba, occhiali, cappellino, età sul viso, vestiti, modo di stare |
| `PosaPersona` | `motore/solido/persona/posa.ts` | bacino, busto, testa, braccia, piedi, viso. Una mano si dà come angoli **oppure** come punto dove deve arrivare |
| `Viso` | stesso file | sguardo, palpebre, bocca, sorriso, sopracciglia |

`Persona.disegna` e `Persona.dipinge` sono i due punti da cui un'opera mette un corpo e una faccia suoi sullo stesso scheletro: Monzoro li usa, il motore non è stato toccato. Il gallo sta fuori da questo contratto: ha la sua posa (`PosaGallo`, `bestie/gallo.ts`) ed entra in scena come `Comparsa`.

## Gli ambienti: `Luogo`

`luoghi/luogo.ts`. Un luogo è un oggetto con:

- `disegna(maglia, acceso)`: le cose ferme, dipinte al massimo due volte, a luce accesa e spenta;
- `acceso`, `spento`: la luce nei due casi (tipo `Ora` del motore);
- facoltativi: `giorno`, `vivo` (quello che si muove, da tenere leggero), `ora(qui, acceso)` e `lumi(t, acceso, qui)` per la luce che cambia da un punto all'altro, `nebbia`, `ombre`, `quota(x, z)` del terreno, `posti` con un nome.

Al massimo quattro lumi vicini alla volta: è un limite dei pennelli del motore.

## Le camere

- `Ripresa` (`motore/solido/quadro.ts`): da dove, verso dove, quanto mondo entra, ed eventualmente il fuoco. Ereditata.
- `Ombre` (`luoghi/luogo.ts`): attorno a che punto e per quanti metri si calcolano. Vanno strette nei primi piani, perché la risoluzione è fissa.
- In una scena le inquadrature sono una lista di stacchi `[secondo, ripresa, ombre]`. Ripresa e ombre possono essere **funzioni del tempo**, per accompagnare chi cammina. Fuori da quel caso la camera è ferma: è una regola di Monzoro, non un limite del contratto.
- Nel copione si nominano: una delle inquadrature del luogo, oppure `mezzo:<chi>`, `primo:<chi>`, `insieme:<chi>+<chi>` (due o tre), calcolate da dove sono le teste (`stringi` in `copione/componi.ts`).

## Il movimento

- `Cammino` e `Andatura` (`motore/solido/persona/passo.ts`): prima le orme, poi il corpo ci passa sopra. Ereditato.
- `Strada` (`movimenti/strada.ts`): dove si è a ogni istante lungo un tragitto a velocità costante. Vi si appoggiano chi cammina, chi pedala, il gallo e la camera.
- `gruppo(luogo, { da, a, chi: [{ chi, fa, avanti, lato }], … })` (`movimenti/gruppo.ts`): un gruppo detto per nome. `fa` è `cammina`, `pedala` o `zampetta`.
- `pose(P, t, dopo)` (`grammatica.ts`): pose tenute, col passaggio e il ritardo delle mani uguali per tutti.

## La scena: `Scena`

`scene/palco.ts`. Solo dati e funzioni del tempo: `luogo`, `attori` (fino a quattro persone), `comparse` (gallo, bici), `battute`, `mosse` (quando comincia un gesto), `inquadra`, `corre`, `acceso`, `buio`, `alba`. `allestisci(scena)` dà due funzioni: `dipinge(t, larga, alta, misura)` e `quale(t)`, il secondo del disegno che si vede in quel momento.

## Il copione

`copione/formato.ts`. È il contratto verso l'esterno, in JSON:

```
Copione { titolo, apertura?, nuovi?, scene[] }
Scena   { luogo, ora?, parte_da?, in_scena[], inquadra?, momenti[] }
Momento { chi, dice, gesto, guarda, faccia, voce, pausa, dura, bocca, inquadra, luce, mentre[] }
```

- Ogni nome deve stare nel catalogo. `controlla(x)` non lancia mai eccezioni: torna `{ errori, avvisi, copione, K }`, e ogni errore dice **dove** e **che cosa**, col nome più vicino.
- I tempi non si scrivono: li calcola la composizione. `dura` e `bocca` servono quando c'è una voce registrata: se ci sono, vincono su quelle fatte nella pagina.
- Il copione **non ha un numero di versione**.

Le cose nuove (`nuovi/insieme.ts`) stanno nel campo `nuovi`: al massimo 8 personaggi, 16 movimenti, 6 luoghi per corto. Sono dati con limiti numerici, mai codice.

## L'audio

- `suona(corto, apertura)` (`officina/suono.ts`) torna una funzione `(da, quanti) → [sinistra, destra]` a 48 kHz: si chiede un tratto qualsiasi e a pezzi o tutto insieme viene lo stesso suono (c'è una prova).
- I rumori legati al movimento (passi, unghie, pedali) arrivano dalla composizione in `Pezzo.rumori`.
- `Battuta.bocca` è l'apertura della bocca in una voce registrata: una cifra da 0 a 9 ogni 40 millesimi. La riempie `voci/ascolta.ts`, da una voce fatta nella pagina o registrata.
- Una voce in `voci/voci.ts` è `{ fatta: miscela, tono, passo }`. `di(…)` in `voci/motore.ts` torna `{ suono, dura, bocca }`: stesso testo e stessa voce, stesso seme.

## Gli effetti

Non c'è un contratto degli effetti. Aria, nebbia, fuoco e alone sono campi del quadro del motore; la lattina sospesa, gli occhi rossi al buio e l'alba sono casi scritti dentro `scene/palco.ts`.

## Fra pagina e pittori

`officina/pittori.ts` e `officina/lavoratore.ts`: a ogni lavoratore si manda il copione una volta, poi ordini `{ i, t, larga, alta, misura, film? }`; torna un disegno, o i punti già nei colori del video (`officina/tinte.ts`).

## Verso l'esterno: il server MCP

`mcp/server.ts`, nove strumenti, tutti in sola lettura: `inizia`, `catalogo`, `come_si_scrive`, `controlla`, `gira`, `come_si_crea`, `prova_un_pezzo`, `proponi`, `manca`. `gira` risponde con un collegamento e coi comandi da copiare. Il collegamento contiene il copione compresso: `<pagina>/#c=<deflate, base64url>`.
