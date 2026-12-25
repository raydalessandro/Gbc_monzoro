# Le voci

Ogni personaggio dice le sue battute con una voce sua, fatta dal computer di chi apre la pagina: niente server, niente costi, e le parole non escono da lì.

| File | Che cosa fa |
|---|---|
| `voci.ts` | l'elenco delle voci pronte: come suonano e di che cosa sono fatte |
| `copione.ts` | quali battute vanno dette, e il copione coi tempi e le bocche delle voci |
| `parole.ts` | dal testo ai numeri che il motore legge |
| `motore.ts` | dal testo al suono |
| `ascolta.ts` | silenzi tagliati, volume pari, bocca: vale anche per una voce registrata |
| `parla.ts`, `lavoratore.ts` | le voci viste dalla pagina, e chi fa i conti fuori dalla pagina |
| `confeziona.py` | prende il motore com'è pubblicato e lo alleggerisce per la pagina |

## Una voce in più

Una riga in `VOCI`, in `voci.ts`: è una miscela delle dieci voci di partenza, più i semitoni e il passo. Da lì arriva da sola nel catalogo del server, nella guida dei personaggi nuovi (`parla_con`) e nelle prove. Va ascoltata prima di tenerla.

## Il motore

È [Supertonic 3](https://huggingface.co/Supertone/supertonic-3), licenza OpenRAIL-M: si può ridistribuire portandosi dietro la licenza, l'avviso di che cosa è cambiato e le restrizioni d'uso. Le due che contano qui: non si imita la voce di nessuno senza il suo consenso, e chi pubblica dice che le voci sono fatte dal computer.

`voci/modello/` pesa 117 MB e non sta nella repo. Si fa così:

```bash
npm ci
pip install onnx numpy huggingface_hub
python voci/confeziona.py
```

`npm run sito-con-voci` fa tutto da solo, anche su una macchina vuota: è il comando della pubblicazione. Se il modello non si scarica, il sito esce lo stesso senza voci.

`npm run sito` la mette accanto alla pagina. Se sta in un'altra cartella: `CORTI_VOCI=/percorso npm run sito`. Se manca, il sito va lo stesso, coi sottotitoli e senza il tasto delle voci.

La pagina scarica i file quando si preme il tasto, e il browser se li tiene: la volta dopo partono da sole. Con `elenco.json` nuovo si scaricano di nuovo.

## Quello che non fa

- Le risate, i versi e le parole strillate non vengono bene.
- L'intonazione la decide il motore: si guida con la punteggiatura, non con le istruzioni.
- Le voci di «Ancora ieri» sono altre, registrate una volta con un motore troppo pesante per un browser: queste gli somigliano, non sono le stesse.

`npm run check` prova tutto tranne il motore vero; quello si prova con `npm run prova-sito`, aprendo la pagina.
