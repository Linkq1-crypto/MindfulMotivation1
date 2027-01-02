# MotivaMe

App web di motivazione e mindfulness: citazione del giorno, audio, preferiti, diario degli obiettivi e preferenze.

Questa versione gira in locale **senza Replit**. I dati utente (obiettivi, preferiti, preferenze, citazione del giorno) vengono salvati in un file locale `data/store.json`. Non serve un database per avviare l'app.

## Requisiti

- Node.js 20 o successivo
- npm

## Avvio rapido

```bash
npm install
npm run check
npm run dev
```

Poi apri [http://localhost:5000](http://localhost:5000).

La porta predefinita è `5000`. Puoi cambiarla con la variabile `PORT`:

```bash
PORT=3000 npm run dev
```

## Script disponibili

| Comando | Cosa fa |
| --- | --- |
| `npm install` | Installa le dipendenze |
| `npm run check` | Controlla i tipi TypeScript |
| `npm run dev` | Avvia server e frontend in sviluppo |
| `npm run build` | Compila frontend e server in `dist/` |
| `npm start` | Avvia la build di produzione (`npm run build` prima) |
| `npm run generate:audio` | Rigenera i file audio WAV in `client/public/audios/` |

## Produzione in locale

```bash
npm run build
npm start
```

Poi apri di nuovo [http://localhost:5000](http://localhost:5000).

## Dati e database

All'avvio l'app usa uno storage locale su file:

- citazioni e tracce audio di esempio in memoria
- obiettivi, preferiti e preferenze persistiti in `data/store.json`

Lo schema Drizzle in `shared/schema.ts` e `drizzle.config.ts` è predisposto per Postgres/Neon, ma **non è collegato al runtime attuale**. `npm run db:push` richiede `DATABASE_URL` e non è necessario per usare l'app in locale.

Per ripartire da zero, ferma il server e cancella la cartella `data/`.

## Funzioni principali

- **Home**: citazione del giorno (stabile per la data corrente), aggiornamento manuale, audio in evidenza, citazioni popolari
- **Audio**: elenco, ricerca, riproduzione, traccia precedente/successiva
- **Preferiti**: citazioni e audio salvati
- **Obiettivi**: un obiettivo al giorno, completamento ed eliminazione
- **Profilo**: preferenze, auto-play audio, sincronizzazione offline in `localStorage`

L'app è pensata per un uso locale a utente singolo. Login e account multipli non sono implementati.

## Note

- I file `.replit` e `replit.nix` restano nel repository per compatibilità con Replit, ma non servono in locale.
- Le notifiche push non sono attive: l'orario salvato nel profilo è solo una preferenza.
- Gli audio inclusi sono tracce dimostrative generate in locale.
