# 00 — Identità e genealogia

> Repository: `Gbc_monzoro` · prefisso delle schede: `MONZORO` · fotografia al commit `af2a6cd` (ramo `claude/project-thread-5qsid6`, non ancora su `main`) · 25 dicembre 2026

## Che cos'è questo motore

Serve a girare corti animati di 5, 10, 15 minuti ambientati a Monzoro. La sua finalità, diversa da quella degli altri tre: **chi scrive il corto non è chi ha fatto il motore**. Un amico porta il testo, da solo o col suo Claude, e monta personaggi, luoghi e gesti che esistono già, o ne aggiunge di nuovi scrivendo solo dati.

Da qui vengono quasi tutte le scelte che lo distinguono: il copione è un file di dati, gli errori parlano italiano, il video si fa nel browser di chi lo guarda, il server MCP dà comandi e non ne esegue.

Il tono è ironico e grottesco, di sera, fra adulti. L'aspetto è realistico ma con una grammatica propria (`corti/grammatica.ts`).

Nella stessa repo c'è un gioco in pixel art (`index.html`, `modules/`), nato prima e fatto in un altro modo. Non condivide niente col motore dei corti e questa documentazione non lo riguarda.

## Da dove viene

| Quando (UTC) | Dove | Che cosa succede |
|---|---|---|
| 23-25 dicembre 2026 | `Rocco-Zara`, `cartoni/` | nasce il motore dei cartoni a inchiostro, per animali. Stato di riferimento: `main` a `a5c028e` |
| 25 dic, 02:43 | `isola_i3v_visual`, `eea2cde` | Isola fa la sua copia di quel motore in `animazione/`, e ci aggiunge il **disegno in volume** (`cartoni/cel/solido/`): superfici in metri dipinte in WebGL2 |
| 25 dic, 02:50-10:29 | `isola_i3v_visual`, da `75e8c88` a `161d094` | Isola aggiunge l'aria, la camminata sulle orme, le persone vive, i gesti delle mani, i tratti diversi per ogni viso |
| 25 dic, 10:29 | `isola_i3v_visual`, **`161d094`** | **punto di derivazione di Monzoro** |
| 25 dic, 11:29-17:26 | `isola_i3v_visual`, da `07d85da` a `66c558c` | Monzoro cresce in una cartella sua (`animazione/monzoro/`), sopra il motore di Isola e senza modificarlo |
| 25 dic, 17:33 | `Gbc_monzoro`, **`79c425c`** | Monzoro si stacca: la cartella diventa `corti/`, con dentro la sua copia del motore |

Due avvertenze per chi confronterà le storie git:

- **Le tre repo non hanno commit in comune.** Ogni passaggio è una copia di file, non un ramo: `git merge-base` non aiuta. I legami sono scritti nei messaggi di commit e, per Isola, nel suo `animazione/README.md`.
- **Le prime sei ore di sviluppo di Monzoro stanno nella storia di Isola**, non qui. In questa repo compaiono tutte insieme in `79c425c`. Dove una scheda cita un commit di Isola, lo dice.

### Che cosa è diventato che cosa

| In Isola, `animazione/` | Qui, `corti/` |
|---|---|
| `cartoni/cel/solido/` | `motore/solido/` |
| `cartoni/cel/motore/numeri.ts` | `motore/numeri.ts` |
| `cartoni/motore/tempo.ts` | `motore/tempo.ts` |
| `monzoro/<tutto il resto>` | la stessa cartella, un livello più su |

Il resto del motore di Rocco e Zara (pupazzi a inchiostro, set, musica, narratrice, montaggio a episodi) **non è stato portato**: Monzoro non lo usava.

### Un'altra parentela

L'idea del server che consegna i comandi invece di eseguirli viene da un quarto progetto dello stesso autore, `Isola_motion`, che già faceva così per i suoi video brevi. È stata ripresa l'idea; il server di `corti/mcp/` è scritto da capo.

## Che cosa è cambiato rispetto all'origine

**Nel motore di disegno, niente.** I file di `corti/motore/` sono stati confrontati uno per uno con quelli di Isola a `66c558c`: cambiano solo il percorso in cima, gli import e due commenti. Anche in Isola quei file erano fermi da `161d094`.

**Tutto quello che Monzoro ha di suo sta sopra il motore**:

- il corpo e la testa di adulti e ragazzi, vestiti come oggi (Isola aveva solo bambini);
- una grammatica del movimento e dell'inquadratura, scritta come codice;
- un palco comune, in cui una scena è solo dati;
- luoghi veri di paese dietro un contratto unico, più la veduta del paese dall'alto;
- un gallo che parla e una bici;
- gruppi che vanno insieme a piedi, in bici e su due zampe;
- il copione, il suo controllo, la composizione automatica;
- la pagina che gira il corto nel browser, coi suoni;
- il server MCP e le cose nuove fatte dagli amici.

Le schede sono in [05](05_INNOVAZIONI.md).

## Che cosa manca a questa ricostruzione

- Le ragioni di alcune scelte ereditate da Isola e da Rocco e Zara si conoscono solo dai loro documenti: le racconteranno i loro custodi.
- Il quarto motore, NVLL CLICK, non è stato letto: non si sa che cosa abbia in comune con questo.
