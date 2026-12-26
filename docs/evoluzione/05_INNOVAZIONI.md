# 05 — Innovazioni

> Repository: `Gbc_monzoro` · fotografia al commit `af2a6cd`, voci al `6163ab1` · 25 dicembre 2026

Qui ci sono solo le capacità **nate in Monzoro**. Quelle ricevute da Isola e da Rocco e Zara sono in [03](03_CATALOGO_TECNICHE.md) con la loro origine: le schede le scrivono i loro custodi.

I commit segnati «Isola» stanno in `isola_i3v_visual`, dove Monzoro è cresciuto prima di avere la sua repo. Che cosa vuol dire ogni stato è scritto in [custode-evoluzione.md](../../.claude/agents/custode-evoluzione.md).

**Nessuna scheda è `IN_PRODUZIONE`**: al 26 dicembre 2026 il primo corto, «Ancora ieri», è girato ma Ray non l'ha ancora visto, e il server è online da oggi ma nessuno ci ha ancora fatto un corto.

| Identificativo | Innovazione | Stato |
|---|---|---|
| [MONZORO-001](#monzoro-001) | Adulti di oggi sullo scheletro comune | `VALIDATA` |
| [MONZORO-002](#monzoro-002) | Una grammatica del movimento scritta come codice | `VALIDATA` |
| [MONZORO-003](#monzoro-003) | Stile a biro su tovaglietta | `SUPERATA` |
| [MONZORO-004](#monzoro-004) | Il palco: una scena è solo dati | `VALIDATA` |
| [MONZORO-005](#monzoro-005) | Il contratto del luogo, che permette di farne tanti insieme | `VALIDATA` |
| [MONZORO-006](#monzoro-006) | Un becco che segue le parole scritte | `VALIDATA` |
| [MONZORO-007](#monzoro-007) | Un paese dal cielo con un motore fatto per i primi piani | `VALIDATA` |
| [MONZORO-008](#monzoro-008) | Una strada sola per chi cammina, chi pedala e la camera | `SPERIMENTALE` |
| [MONZORO-009](#monzoro-009) | Il copione: un corto in un file di dati, con errori che si capiscono | `VALIDATA` |
| [MONZORO-010](#monzoro-010) | Regia di riserva: quello che chi scrive non dice, lo mette la composizione | `SPERIMENTALE` |
| [MONZORO-011](#monzoro-011) | Il corto si gira nel browser di chi lo apre | `SPERIMENTALE` |
| [MONZORO-012](#monzoro-012) | Il suono fatto di calcoli, chiesto a pezzi | `SPERIMENTALE` |
| [MONZORO-013](#monzoro-013) | Dalla notte al giorno in un'inquadratura | `SPERIMENTALE` |
| [MONZORO-014](#monzoro-014) | Un server che dà i comandi e non esegue, col copione nell'indirizzo | `SPERIMENTALE` |
| [MONZORO-015](#monzoro-015) | Personaggi, movimenti e luoghi nuovi scritti a dati | `SPERIMENTALE` |
| [MONZORO-016](#monzoro-016) | Le labbra seguono una voce registrata, con una riga di cifre | `SPERIMENTALE` |
| [MONZORO-017](#monzoro-017) | Personaggi che parlano da soli nel browser | `SPERIMENTALE` |
| [MONZORO-018](#monzoro-018) | Una sola stranezza nella fisica | `SPERIMENTALE` |

## MONZORO-001

**Adulti di oggi sullo scheletro comune**

- **Identificativo univoco:** MONZORO-001
- **Data e commit di riferimento:** 25 dicembre 2026, `07d85da` (Isola); qui da `79c425c`
- **Problema originario:** Il motore di Isola disegnava solo bambini in vestiti da fiaba. Servivano adulti e ragazzi, vestiti come oggi, riconoscibili fra loro.
- **Soluzione implementata:** Scheletro, pose, gesti e camminata restano quelli del motore. Cambiano solo le superfici: un corpo, una testa e un viso di Monzoro, agganciati ai punti `Persona.disegna` e `Persona.dipinge`. Una persona è una scheda di dati (`Paesano`).
- **File e componenti coinvolti:** `corti/persone/scheda.ts`, `corti/persone/corpo.ts`, `corti/persone/testa.ts`, `corti/persone/viso.ts`, `corti/persone/prime_due.ts`, `corti/persone/illpolli.ts`
- **Dipendenze:** Contratti `Persona`, `PosaPersona`, `Viso` di `corti/motore/solido/persona/posa.ts`.
- **Risultati osservati:** Tre persone molto diverse coperte dallo stesso corpo; il motore non è stato modificato. La terza ha chiesto campi nuovi nella scheda, non un corpo nuovo.
- **Evidenza sperimentale:** Fogli di fotogrammi guardati a grandezza piena; aspetto approvato da Ray (dal thread). Nessuna prova automatica dell'immagine.
- **Limiti e compromessi:** Pieghe dei vestiti semplici, soprattutto sui calzoni. Al massimo quattro persone in un quadro, per la spartizione dei numeri dei pezzi. Il corpo non prevede gonne, cappotti lunghi o corporature estreme.
- **Specificità rispetto all'opera:** Le schede e i segni strani sono di Monzoro. Il corpo adulto no.
- **Potenziale di generalizzazione:** Alto: serve a ogni motore che usa lo stesso scheletro e ha bisogno di adulti.
- **Prerequisiti per il trasferimento:** Lo scheletro e la maglia di Isola; i pennelli stoffa, liscio, capelli e viso.
- **Test necessari per verificare il trasferimento:** Disegnare le schede esistenti nel motore di arrivo e confrontare i vertici della maglia; una persona nuova con proporzioni lontane, camminata compresa.
- **Stato di maturità:** `VALIDATA`

## MONZORO-002

**Una grammatica del movimento scritta come codice**

- **Identificativo univoco:** MONZORO-002
- **Data e commit di riferimento:** 25 dicembre 2026, `b0da0c0` (scatti), `da900d7` (morbido), `6dde289` (versione approvata), tutti in Isola
- **Problema originario:** Inseguire il realismo portava a un risultato che sembrava un realismo mancato. Il primo tentativo, otto disegni al secondo, era riconoscibile ma troppo a scatti.
- **Soluzione implementata:** Si sta fermi e si muove solo chi parla, un gesto per frase. Ogni passaggio ha rincorsa, arrivo appena oltre e assestamento; la mano parte 9 centesimi dopo la testa. I disegni sono 24 al secondo mentre qualcosa si muove, 12 da fermi.
- **File e componenti coinvolti:** `corti/grammatica.ts` (`scatto`, `pose`, `passaggio`), usata da `corti/scene/palco.ts` e `corti/copione/stare.ts`
- **Dipendenze:** Solo `corti/motore/numeri.ts`.
- **Risultati osservati:** Tutte le scene si muovono allo stesso modo senza che chi le scrive ci pensi. Da fermi si dipinge la metà dei disegni.
- **Evidenza sperimentale:** Movimento approvato da Ray sul video (dal thread). Nel corto di misura di oggi 213 disegni diversi su 249 fotogrammi, con molto movimento.
- **Limiti e compromessi:** Il numero di disegni è uno solo per tutto il quadro: basta che uno si muova e si ridisegna tutto a 24. Gli agenti non vedono il video scorrere: la fluidità l'ha giudicata solo Ray.
- **Specificità rispetto all'opera:** La quasi immobilità è una scelta comica di Monzoro. Le funzioni no.
- **Potenziale di generalizzazione:** Medio: il meccanismo è generale, i valori sono gusto.
- **Prerequisiti per il trasferimento:** Pose come dizionari di numeri; l'elenco degli inizi dei gesti.
- **Test necessari per verificare il trasferimento:** Con le stesse pose, stessi valori a ogni istante; poi un video guardato da una persona nel nuovo contesto.
- **Stato di maturità:** `VALIDATA`

## MONZORO-003

**Stile a biro su tovaglietta**

- **Identificativo univoco:** MONZORO-003
- **Data e commit di riferimento:** 25 dicembre 2026, introdotto in `da900d7`, tolto in `6dde289` (Isola). In questa repo non c'è mai stato.
- **Problema originario:** L'immagine sembrava un render tridimensionale come tanti.
- **Soluzione implementata:** Un pittore e dei pennelli diversi: la luce è carta bianca, il buio righe di penna blu, il colore evidenziatore solo su personaggi e luci.
- **File e componenti coinvolti:** In Isola, `animazione/monzoro/stile/pittore.ts` e `animazione/monzoro/stile/pennelli.ts`, presenti solo in `da900d7`
- **Dipendenze:** Il pittore del motore, esteso.
- **Risultati osservati:** Funzionava su ogni personaggio e luogo senza ritoccarli.
- **Evidenza sperimentale:** Un video di 19 secondi e un confronto fra tre direzioni. **Rifiutata da Ray**: «meglio prima, non intendevo di rompere il realismo in quel modo».
- **Limiti e compromessi:** Rompeva il realismo che era già stato approvato.
- **Specificità rispetto all'opera:** Era nata come identità di Monzoro.
- **Potenziale di generalizzazione:** Resta un fatto utile agli altri motori: cambiando solo pittore e pennelli si cambia tutto l'aspetto senza toccare scene e personaggi.
- **Prerequisiti per il trasferimento:** Recuperare i due file dal commit di Isola.
- **Test necessari per verificare il trasferimento:** Una scena già approvata resa nei due modi, guardata da una persona.
- **Stato di maturità:** `SUPERATA`

## MONZORO-004

**Il palco: una scena è solo dati**

- **Identificativo univoco:** MONZORO-004
- **Data e commit di riferimento:** 25 dicembre 2026, `6dde289`, poi `6090bd6`, `587b6ca`, `36d4d4e` (Isola)
- **Problema originario:** Ogni scena era un programma che ripeteva luce, sottotitoli, ombre, visi.
- **Soluzione implementata:** Un tipo `Scena` con attori, comparse, battute, stacchi e luci; `allestisci` ne fa due funzioni del tempo. Il palco carica una volta le cose ferme e rifà a ogni disegno solo quelle vive.
- **File e componenti coinvolti:** `corti/scene/palco.ts`, `corti/scene/gira.ts`
- **Dipendenze:** `corti/motore/solido/pittore.ts`, `corti/motore/solido/persona/vivo.ts`, `corti/grammatica.ts`, il contratto `Luogo`
- **Risultati osservati:** Tutte le scene venute dopo sono dati. Su questa base è stato possibile costruire il copione.
- **Evidenza sperimentale:** Quando il palco è stato esteso, le scene di prima sono uscite identiche (messaggio di `587b6ca`). Quando sono arrivate le cose nuove (`1e6d8ee`), nove fotogrammi di tre scene confrontati con `79c425c`: identici byte per byte.
- **Limiti e compromessi:** Contiene casi particolari dell'opera: la panchina come luogo di riserva, la lattina, gli occhi rossi al buio, i colori delle parole.
- **Specificità rispetto all'opera:** L'idea è generale; il file, com'è oggi, è mezzo di Monzoro.
- **Potenziale di generalizzazione:** Alto, dopo aver tolto i casi particolari.
- **Prerequisiti per il trasferimento:** Un pittore che accetti una maglia ferma e una viva.
- **Test necessari per verificare il trasferimento:** Gli stessi fotogrammi, byte per byte, prima e dopo il trasferimento.
- **Stato di maturità:** `VALIDATA`

## MONZORO-005

**Il contratto del luogo, che permette di farne tanti insieme**

- **Identificativo univoco:** MONZORO-005
- **Data e commit di riferimento:** 25 dicembre 2026, `6090bd6` e `da372cb` (Isola)
- **Problema originario:** Ray ha chiesto cinque luoghi divisi fra più agenti. Con la panchina scritta dentro al palco non si poteva.
- **Soluzione implementata:** Un'interfaccia `Luogo` con un solo obbligo, disegnare le cose ferme e dire la luce, e tutto il resto facoltativo; posti con un nome; numeri dei pezzi riservati; ombre che si possono stringere per ogni inquadratura.
- **File e componenti coinvolti:** `corti/luoghi/luogo.ts` e i luoghi in `corti/luoghi/`
- **Dipendenze:** `Maglia`, `Ora`, `Lume`, `Nebbia` del motore.
- **Risultati osservati:** Quattro luoghi e il paese dall'alto fatti in parallelo in meno di un'ora, uniti alle 14:40 senza correzioni a mano. Il contratto è poi cresciuto solo con campi facoltativi.
- **Evidenza sperimentale:** I commit di unione in Isola (`f2b9f36`, `504e498`, `191bc2a`, `0e1a8ac`, `3627edd`). Prove sui numeri dei pezzi per campetto, osteria e ciclabile, e sul numero dei lumi per le ultime due. Luoghi approvati da Ray (dal thread).
- **Limiti e compromessi:** La spartizione dei numeri dei pezzi è una convenzione: il compilatore non la fa rispettare, e solo tre luoghi hanno la prova. Quattro lumi al massimo.
- **Specificità rispetto all'opera:** Il contratto è neutro. I luoghi sono di Monzoro.
- **Potenziale di generalizzazione:** Alto.
- **Prerequisiti per il trasferimento:** Gli stessi tipi di luce e la stessa maglia.
- **Test necessari per verificare il trasferimento:** Portare un luogo solo e confrontare un fotogramma; poi farne uno nuovo da chi non ha scritto il contratto.
- **Stato di maturità:** `VALIDATA`

## MONZORO-006

**Un becco che segue le parole scritte**

- **Identificativo univoco:** MONZORO-006
- **Data e commit di riferimento:** 25 dicembre 2026, `de32d8d`, `0fc3958` (Isola)
- **Problema originario:** Il gallo parla tantissimo e non ci sono ancora voci: una bocca a caso su un becco non si legge come parlato.
- **Soluzione implementata:** Dal testo si stima quando cade ogni lettera; le vocali aprono, le consonanti chiudono, la punteggiatura fa pausa. Anche i colpi di testa cadono sulle parole. Sulla frase finale si ferma di colpo.
- **File e componenti coinvolti:** `corti/bestie/gallo_recita.ts`, `corti/bestie/gallo.ts`
- **Dipendenze:** `Battuta` di `corti/grammatica.ts`.
- **Risultati osservati:** Un discorso lungo non si ripete mai uguale, e chi scrive non deve animare niente.
- **Evidenza sperimentale:** Una scena di 30 secondi guardata fotogramma per fotogramma; approvata da Ray (dal thread).
- **Limiti e compromessi:** I tempi sono stimati: con una voce vera non coinciderebbero. Vale solo per il gallo; le persone hanno una bocca più semplice, a sette forme al secondo.
- **Specificità rispetto all'opera:** Il carattere del gallo è di Monzoro. La dizione dal testo no.
- **Potenziale di generalizzazione:** Medio-alto: serve a ogni personaggio che parla senza una registrazione. È tarata sull'italiano.
- **Prerequisiti per il trasferimento:** Un testo e la durata della battuta.
- **Test necessari per verificare il trasferimento:** La curva del becco su un testo dato è sempre la stessa; un video con sottotitoli guardato da una persona.
- **Stato di maturità:** `VALIDATA`

## MONZORO-007

**Un paese dal cielo con un motore fatto per i primi piani**

- **Identificativo univoco:** MONZORO-007
- **Data e commit di riferimento:** 25 dicembre 2026, `e862794`, `f66628f`, `0a35b71` (Isola)
- **Problema originario:** I corti dovevano aprirsi dall'alto. Alle distanze vere riga d'inchiostro, ombre negli angoli e grana sparivano, e i lampioni erano decine contro i quattro che il motore accetta.
- **Soluzione implementata:** Il paese si costruisce in metri e si rimpicciolisce dieci volte. La luce dei lampioni si calcola sui vertici e si scrive nei colori, con l'ombra delle case. La camera dimezza la distanza a tempo costante e arriva su un luogo scelto con un dato solo.
- **File e componenti coinvolti:** `corti/luoghi/paese.ts`, `corti/luoghi/pianta.ts`, `corti/scene/discesa.ts`, `corti/scene/apertura.ts`
- **Dipendenze:** Motore di Isola. La pianta è un file di dati ricalcato a mano.
- **Risultati osservati:** Un'apertura di 15 secondi che vale per tutti i corti cambiando arrivo e titolo.
- **Evidenza sperimentale:** `corti/test/paese.test.ts`: parte uguale, arriva dove si chiede, si avvicina sempre, i lampioni non stanno dentro le case. Approvata da Ray come introduzione (dal thread).
- **Limiti e compromessi:** L'illuminazione dipinta è ferma: una luce che si sposta non la usa. Colori e altezze delle case sono inventati, e così le strade fuori dalla pianta. Osteria e ciclabile non hanno un punto d'arrivo.
- **Specificità rispetto all'opera:** La pianta è di Monzoro. Scala, luce dipinta e discesa no.
- **Potenziale di generalizzazione:** Alto per la discesa e la luce dipinta. La scala è un rimedio ai pennelli attuali: con una riga tarata sulla distanza non servirebbe.
- **Prerequisiti per il trasferimento:** Una pianta in metri; accesso ai vertici prima di caricarli.
- **Test necessari per verificare il trasferimento:** Le stesse prove sulla discesa con una pianta diversa; un fotogramma dall'alto e uno all'arrivo guardati da una persona.
- **Stato di maturità:** `VALIDATA`

## MONZORO-008

**Una strada sola per chi cammina, chi pedala e la camera**

- **Identificativo univoco:** MONZORO-008
- **Data e commit di riferimento:** 25 dicembre 2026, `587b6ca`, `36d4d4e`, `e461be5`, `efd7146`, `5086016` (Isola)
- **Problema originario:** Nelle scene in movimento a piedi, in bici e su due zampe ognuno ha un passo suo: si sfaldavano, e la camera non li teneva.
- **Soluzione implementata:** Tutti leggono la stessa funzione: dove si è a ogni istante lungo un tragitto a velocità costante. Ognuno ci mette sopra la sua andatura. Camera e ombre ci si appoggiano. La ciclabile si ripete identica ogni 120 metri, così una scena lunga ricomincia a uno stacco.
- **File e componenti coinvolti:** `corti/movimenti/strada.ts`, `corti/movimenti/gruppo.ts`, `corti/movimenti/cammina.ts`, `corti/movimenti/pedala.ts`, `corti/movimenti/zampetta.ts`, `corti/luoghi/ciclabile.ts`
- **Dipendenze:** `corti/motore/solido/persona/passo.ts`; ripresa e ombre come funzioni del tempo nel palco; luce che cambia da un punto all'altro.
- **Risultati osservati:** Un gruppo si descrive con pochi dati e resta insieme; piedi e zampe non scivolano.
- **Evidenza sperimentale:** `corti/test/ciclabile.test.ts`: piede piantato per tre persone, zampa piantata, ruote che girano dei metri fatti, luogo che si ripete identico, lumi che non saltano.
- **Limiti e compromessi:** Solo velocità costante e tratti dritti. Nel copione si cammina solo sulla ciclabile. Il video è stato consegnato a Ray, ma una sua approvazione esplicita non risulta.
- **Specificità rispetto all'opera:** La camminata svogliata e il gallo sono di Monzoro.
- **Potenziale di generalizzazione:** Alto per la strada comune e per il luogo che si ripete.
- **Prerequisiti per il trasferimento:** La camminata sulle orme di Isola.
- **Test necessari per verificare il trasferimento:** Le stesse prove sullo scivolamento con un personaggio del motore di arrivo; un video di almeno venti secondi.
- **Stato di maturità:** `SPERIMENTALE`

## MONZORO-009

**Il copione: un corto in un file di dati, con errori che si capiscono**

- **Identificativo univoco:** MONZORO-009
- **Data e commit di riferimento:** 25 dicembre 2026, `14af6cc` (Isola), esteso in `cfdb90f` e `1e6d8ee`
- **Problema originario:** Chi scrive un corto, o il Claude che lo aiuta, non deve programmare e non deve poter inventare cose che non esistono.
- **Soluzione implementata:** Un JSON che nomina solo voci del catalogo. Il controllo raccoglie tutti gli errori in una volta, dice dove sono e propone il nome più vicino. Non lancia mai eccezioni.
- **File e componenti coinvolti:** `corti/copione/catalogo.ts`, `corti/copione/formato.ts`, `corti/nuovi/somiglia.ts`, `corti/copione/esempi/il-pullman.json`
- **Dipendenze:** Il palco (`MONZORO-004`).
- **Risultati osservati:** Un altro agente ha scritto una sceneggiatura di 351 secondi, cinque scene, che ha passato il controllo senza errori (dal thread).
- **Evidenza sperimentale:** `corti/test/copione.test.ts`: l'esempio è buono, gli errori dicono dove, ogni luogo, posto e inquadratura del catalogo si compone.
- **Limiti e compromessi:** Nessun numero di versione: se il formato cambia, i copioni vecchi possono rompersi. Il catalogo è un file TypeScript, non dati separati. Nessuna persona fuori dal progetto l'ha ancora usato.
- **Specificità rispetto all'opera:** Il catalogo è di Monzoro. Formato e controllo quasi per niente.
- **Potenziale di generalizzazione:** Alto: è il candidato più naturale a diventare il linguaggio comune fra motori, se gli altri accettano scene fatte di momenti.
- **Prerequisiti per il trasferimento:** Un catalogo dell'opera di arrivo; la composizione automatica o una equivalente.
- **Test necessari per verificare il trasferimento:** Un copione dell'altra opera scritto da chi non conosce il codice; la lista degli errori incontrati.
- **Stato di maturità:** `VALIDATA`

## MONZORO-010

**Regia di riserva: quello che chi scrive non dice, lo mette la composizione**

- **Identificativo univoco:** MONZORO-010
- **Data e commit di riferimento:** 25 dicembre 2026, `14af6cc`, `cfdb90f` (Isola)
- **Problema originario:** Un copione con ogni sguardo e ogni pausa è lungo e nessuno lo scrive. Senza, i personaggi stanno come statue.
- **Soluzione implementata:** Dal testo si stimano le durate. Chi parla si volta verso chi ha parlato prima; chi ascolta lo segue con occhi e testa, con ritardo e misura suoi. Le inquadrature strette si calcolano dalle teste ed evitano mezze facce. Quello che è scritto vince sempre.
- **File e componenti coinvolti:** `corti/copione/componi.ts`, `corti/copione/stare.ts`, `corti/copione/cammino.ts`, `corti/copione/tempi.ts`
- **Dipendenze:** Catalogo e palco.
- **Risultati osservati:** Poche righe bastano per una scena viva.
- **Evidenza sperimentale:** `corti/test/copione.test.ts`: battute che non si accavallano, pezzi in fila. Fogli di prova guardati.
- **Limiti e compromessi:** Le velocità di parola sono stime prese da poche scene e non da voci vere. Le regole per gallo e ciclabile stanno in mezzo a quelle generali. Nessuno ha ancora guardato per intero un corto lungo composto così.
- **Specificità rispetto all'opera:** I ritardi e i caratteri sono di Monzoro. L'ascolto automatico no.
- **Potenziale di generalizzazione:** Alto.
- **Prerequisiti per il trasferimento:** Sapere dov'è la testa di ognuno e chi parla quando.
- **Test necessari per verificare il trasferimento:** Una scena a tre dell'altra opera, senza sguardi scritti, guardata da una persona; lo stesso copione dà sempre la stessa scena.
- **Stato di maturità:** `SPERIMENTALE`

## MONZORO-011

**Il corto si gira nel browser di chi lo apre**

- **Identificativo univoco:** MONZORO-011
- **Data e commit di riferimento:** 25 dicembre 2026, `9676c8e` (Isola); qui da `79c425c`
- **Problema originario:** Gli amici non hanno Node né ffmpeg, e far girare i video su un server costa e vuole macchine con scheda video.
- **Soluzione implementata:** Una pagina sola, 1,17 MB, col motore dentro. Più lavoratori dipingono fuori schermo; i colori si convertono in casa; WebCodecs e un muxer fanno l'mp4 in memoria. Non parte niente verso internet.
- **File e componenti coinvolti:** `corti/officina/pagina.ts`, `corti/officina/pittori.ts`, `corti/officina/lavoratore.ts`, `corti/officina/pellicola.ts`, `corti/officina/tinte.ts`, `corti/officina/fai.ts`
- **Dipendenze:** WebGL2 dentro un Worker, WebCodecs, `mp4-muxer`. Lo stesso pittore e lo stesso palco del giro da terminale.
- **Risultati osservati:** Un corto intero esce da un browser senza installare niente.
- **Evidenza sperimentale:** Provato in Chromium senza scheda video, a 720p: circa mezzo minuto per ogni secondo di corto.
- **Limiti e compromessi:** **Non verificato**: con una scheda video, su telefono, in Safari, in Firefox. Il video sta tutto in memoria fino alla fine. Se si chiude la pagina si ricomincia.
- **Specificità rispetto all'opera:** Nessuna: il meccanismo non sa di Monzoro.
- **Potenziale di generalizzazione:** Alto: qualsiasi motore che dipinge su tela in funzione del tempo.
- **Prerequisiti per il trasferimento:** Disegno come funzione pura del tempo, senza file esterni a tempo di disegno.
- **Test necessari per verificare il trasferimento:** Lo stesso corto su tre browser e un telefono; durata, memoria, colori confrontati col giro da terminale.
- **Stato di maturità:** `SPERIMENTALE`

## MONZORO-012

**Il suono fatto di calcoli, chiesto a pezzi**

- **Identificativo univoco:** MONZORO-012
- **Data e commit di riferimento:** 25 dicembre 2026, `cfdb90f` (Isola)
- **Problema originario:** Servivano ambienti e rumori nel browser, per corti di dieci minuti, senza scaricare campioni e senza tenere tutto in memoria.
- **Soluzione implementata:** Una funzione che dà i campioni da qui a lì. Ambienti da rumore filtrato in un nastro che gira; passi, unghie e pedali messi dove li mette il movimento.
- **File e componenti coinvolti:** `corti/officina/suono.ts`, `corti/copione/cammino.ts` (`rumori`)
- **Dipendenze:** I movimenti, per sapere quando un piede tocca terra.
- **Risultati osservati:** Se cambia un passo cambia anche il suo rumore, da solo.
- **Evidenza sperimentale:** `corti/test/copione.test.ts`: a pezzi o tutto insieme è lo stesso suono, e non satura; chi cammina fa rumore, chi sta fermo no.
- **Limiti e compromessi:** **Nessun agente l'ha sentito**: solo misure. L'apertura usa un file già pronto. Non c'è musica e non c'è missaggio con una voce.
- **Specificità rispetto all'opera:** I volumi dei luoghi sono di Monzoro.
- **Potenziale di generalizzazione:** Alto per la richiesta a tratti e per i rumori ricavati dal movimento.
- **Prerequisiti per il trasferimento:** I tempi dei contatti a terra.
- **Test necessari per verificare il trasferimento:** Uguaglianza fra suono a pezzi e intero; ascolto di una persona.
- **Stato di maturità:** `SPERIMENTALE`

## MONZORO-013

**Dalla notte al giorno in un'inquadratura**

- **Identificativo univoco:** MONZORO-013
- **Data e commit di riferimento:** 25 dicembre 2026, `cfdb90f` (Isola)
- **Problema originario:** Il primo corto chiede un'alba di circa otto secondi, in un quadro fermo. La luce della notte è dipinta: alzarla e basta dava un giorno finto.
- **Soluzione implementata:** Il luogo ha due versioni dipinte. Nella prima parte dell'alba si sfuma dall'una all'altra, poi sale la luce del giorno.
- **File e componenti coinvolti:** `corti/scene/palco.ts` (`alba`, `SCHIARISCE`), `corti/luoghi/luogo.ts` (`giorno`), `corti/luoghi/tettoia.ts`
- **Dipendenze:** Un luogo che sappia fare giorno.
- **Risultati osservati:** Un passaggio continuo, senza salti fra i fotogrammi guardati.
- **Evidenza sperimentale:** Fogli di fotogrammi; `corti/test/copione.test.ts` controlla che l'alba cominci nel suo momento.
- **Limiti e compromessi:** Durante la sfumatura si dipinge due volte, quindi costa il doppio. Oggi solo la tettoia fa giorno.
- **Specificità rispetto all'opera:** Nasce da una scena precisa.
- **Potenziale di generalizzazione:** Medio.
- **Prerequisiti per il trasferimento:** Due versioni dello stesso luogo con la stessa geometria.
- **Test necessari per verificare il trasferimento:** Una fila di fotogrammi lungo il passaggio, guardata intera.
- **Stato di maturità:** `SPERIMENTALE`

## MONZORO-014

**Un server che dà i comandi e non esegue, col copione nell'indirizzo**

- **Identificativo univoco:** MONZORO-014
- **Data e commit di riferimento:** 25 dicembre 2026, `cfdb90f`, `66c558c` (Isola), `1e6d8ee`
- **Problema originario:** Ray vuole che un amico colleghi il suo Claude e monti un corto. Un server che esegue avrebbe costi, code e testi altrui da custodire.
- **Soluzione implementata:** Nove strumenti MCP in sola lettura: raccontano il catalogo e le regole, controllano, consegnano un collegamento e dei comandi. Il copione sta nel collegamento, dopo il `#`: non viene salvato né spedito.
- **File e componenti coinvolti:** `corti/mcp/server.ts`, `corti/mcp/testi.ts`, `corti/mcp/creare.ts`, `corti/mcp/api.ts`, `corti/mcp/gira.mjs`, `corti/mcp/fai.ts`
- **Dipendenze:** `@modelcontextprotocol/sdk`, `zod`; la pagina di `MONZORO-011`.
- **Risultati osservati:** Gli elenchi escono dal catalogo: il server non può nominare una cosa che non c'è.
- **Evidenza sperimentale:** `corti/test/copione.test.ts` e `corti/test/nuovi.test.ts` parlano col server in memoria; i collegamenti dati dal server sono stati aperti in Chromium.
- **Limiti e compromessi:** **Mai pubblicato e mai collegato a un Claude vero.** Collegamenti da 543 a 839 caratteri per le anteprime; un corto lungo ne fa uno molto più lungo, e per quel caso c'è l'incolla a mano. Il testo passa comunque dal server quando si chiede il controllo, che però non lo conserva.
- **Specificità rispetto all'opera:** I testi sono di Monzoro. L'idea viene da `Isola_motion`.
- **Potenziale di generalizzazione:** Alto: riduce costi e responsabilità in qualsiasi strumento da dare ad altri.
- **Prerequisiti per il trasferimento:** Un formato a dati, un controllo puro, una pagina che esegue.
- **Test necessari per verificare il trasferimento:** Un Claude che non conosce il progetto arriva da zero a un corto; lunghezza massima del collegamento nei browser e nelle chat.
- **Stato di maturità:** `SPERIMENTALE`

## MONZORO-015

**Personaggi, movimenti e luoghi nuovi scritti a dati**

- **Identificativo univoco:** MONZORO-015
- **Data e commit di riferimento:** 25 dicembre 2026, `1e6d8ee`, `b8fdcd3`
- **Problema originario:** Col solo catalogo gli amici sarebbero rimasti fermi a quello che c'è. Far scrivere loro del codice vorrebbe dire eseguirlo.
- **Soluzione implementata:** Un campo `nuovi` nel copione, letto valore per valore da elenchi e limiti. I movimenti si provano su tre corpi: la mano ci arriva? entra nella testa o nel busto? corre troppo? L'errore dice in quale posa e di quanti centimetri. Ogni pezzo ha un'anteprima.
- **File e componenti coinvolti:** `corti/nuovi/dati.ts`, `corti/nuovi/persone.ts`, `corti/nuovi/movimenti.ts`, `corti/nuovi/luoghi.ts`, `corti/nuovi/pezzi.ts`, `corti/nuovi/insieme.ts`, `corti/nuovi/anteprima.ts`
- **Dipendenze:** Scheletro e punti del corpo, catalogo, copione.
- **Risultati osservati:** Un personaggio nuovo cammina e fa un gesto nuovo in un posto nuovo, tutti e tre scritti a dati.
- **Evidenza sperimentale:** `corti/test/nuovi.test.ts`: esempi buoni, errori col posto giusto, dati malformati che non rompono niente, ogni voce degli elenchi che si disegna. Una prova ha trovato un punto della mano che entrava nel corpo di 3 cm, poi corretto.
- **Limiti e compromessi:** Limiti: 8 personaggi, 16 movimenti, 6 luoghi per corto; niente animali né oggetti in mano nuovi. I controlli sanno se una posa è possibile, non se è bella. Nessun amico l'ha ancora usato.
- **Specificità rispetto all'opera:** Tavolozza spenta, soli adulti e segni strani sono di Monzoro.
- **Potenziale di generalizzazione:** Alto per il controllo geometrico dei movimenti e per la lettura che raccoglie gli errori.
- **Prerequisiti per il trasferimento:** Uno scheletro con misure per persona; punti del corpo con un nome.
- **Test necessari per verificare il trasferimento:** Gli stessi movimenti sui corpi dell'altra opera (i bambini hanno braccia corte); dati storti passati apposta.
- **Stato di maturità:** `SPERIMENTALE`

## MONZORO-016

**Le labbra seguono una voce registrata, con una riga di cifre**

- **Identificativo univoco:** MONZORO-016
- **Data e commit di riferimento:** 25 dicembre 2026, `1e6d8ee`
- **Problema originario:** Con le voci vere la bocca a caso non basta, e un copione deve restare un testo che viaggia in un collegamento.
- **Soluzione implementata:** L'apertura della bocca è una cifra da 0 a 9 ogni 40 millesimi, dentro la battuta. Il palco la legge e sfuma fra una cifra e l'altra.
- **File e componenti coinvolti:** `corti/grammatica.ts` (`daVoce`), `corti/copione/formato.ts` (`bocca`), `corti/bestie/gallo_recita.ts`
- **Dipendenze:** Una voce, registrata o fatta nella pagina: `corti/voci/ascolta.ts` ne ricava la riga di cifre.
- **Risultati osservati:** Venticinque caratteri al secondo bastano; senza il campo tutto resta come prima.
- **Evidenza sperimentale:** `corti/test/voci.test.ts` controlla come nasce la riga di cifre, non come si vede sul viso. Il campo è nato da una modifica del thread del primo corto, che l'ha usato su tutte le 103 battute di «Ancora ieri» con le voci registrate (dal thread).
- **Limiti e compromessi:** Dice quanto la bocca è aperta, non che forma ha. La sincronia sul viso non è stata misurata.
- **Specificità rispetto all'opera:** Nessuna.
- **Potenziale di generalizzazione:** Alto: è un formato piccolo e indipendente dal motore.
- **Prerequisiti per il trasferimento:** Una misura del volume ogni 40 millesimi.
- **Test necessari per verificare il trasferimento:** La stessa registrazione su due motori; sincronia guardata da una persona.
- **Stato di maturità:** `SPERIMENTALE`

## MONZORO-017

**Personaggi che parlano da soli nel browser**

- **Identificativo univoco:** MONZORO-017
- **Data e commit di riferimento:** 25 dicembre 2026, `d6ec6af`, `6163ab1`
- **Problema originario:** Gli amici non hanno registrazioni; i corti avevano solo sottotitoli.
- **Soluzione implementata:** Un modello di sintesi ridotto gira nella pagina, in un lavoratore a parte. Le voci si preparano prima della composizione, così durata e bocca vengono dal suono vero. Una voce è una riga di dati: una miscela delle dieci di partenza, più semitoni e passo. Se il modello manca o non parte, il corto resta muto coi sottotitoli.
- **File e componenti coinvolti:** `corti/voci/`, `corti/officina/pagina.ts`, `corti/officina/suono.ts`, `corti/copione/catalogo.ts`, `corti/nuovi/persone.ts` (`parla_con`)
- **Dipendenze:** Supertonic 3 (Supertone, OpenRAIL-M: licenza e avviso viaggiano coi file) e `onnxruntime-web` (MIT).
- **Risultati osservati:** Pesi in 8 bit con una scala per riga: da 398 MB a 102, più 15 del motore di calcolo. Rifatto da zero su un'altra macchina, il modello esce con la stessa impronta. Due battute pronte in circa 12 secondi, modello compreso, su 4 processori.
- **Evidenza sperimentale:** `corti/test/voci.test.ts`, col motore finto. Col motore vero: corti di pochi secondi girati dalla pagina in Chromium; parole riconosciute da una trascrizione automatica (dal thread delle voci).
- **Limiti e compromessi:** 117 MB da scaricare la prima volta. Risate, versi e grida non vengono bene. Telefoni, Safari e Firefox non provati. Le voci del primo corto sono altre, registrate con un modello più pesante.
- **Specificità rispetto all'opera:** Le miscele delle quattro voci del cast; il resto no.
- **Potenziale di generalizzazione:** Alto: `corti/voci/` prende un testo e una voce e torna suono, durata e bocca.
- **Prerequisiti per il trasferimento:** Un posto dove mettere i file del modello; una composizione che accetti durate decise da fuori.
- **Test necessari per verificare il trasferimento:** Trascrizione di ogni voce nella lingua dell'opera; ascolto di una persona; tempi su un telefono.
- **Stato di maturità:** `SPERIMENTALE`

## MONZORO-018

**Una sola stranezza nella fisica**

- **Identificativo univoco:** MONZORO-018
- **Data e commit di riferimento:** 25 dicembre 2026, `6dde289` (Isola)
- **Problema originario:** Cercare un segno di Monzoro nella fisica invece che nel disegno, come diceva Ray.
- **Soluzione implementata:** Una lattina che, lasciata, resta per aria e cade dopo, senza che nessuno ci faccia caso.
- **File e componenti coinvolti:** `corti/scene/palco.ts` (`sospesa`), gesti `lascia_lattina` e `lattina_cade` in `corti/copione/catalogo.ts`
- **Dipendenze:** Il palco.
- **Risultati osservati:** Funziona, ed è rimasta fra i gesti che un copione può usare.
- **Evidenza sperimentale:** Un video con e uno senza, consegnati a Ray. Una sua scelta esplicita sulla stranezza non risulta.
- **Limiti e compromessi:** È un caso scritto a mano per un oggetto solo: non è una fisica alterata in generale.
- **Specificità rispetto all'opera:** Tutta: è un gioco comico di Monzoro.
- **Potenziale di generalizzazione:** Basso, com'è ora.
- **Prerequisiti per il trasferimento:** Oggetti in mano agganciati allo scheletro.
- **Test necessari per verificare il trasferimento:** Non serve finché non c'è un secondo caso.
- **Stato di maturità:** `SPERIMENTALE`
