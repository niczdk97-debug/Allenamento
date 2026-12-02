# Allenamento

App per registrare gli allenamenti e vedere i progressi. Funziona offline, si installa sul telefono come una normale app, e i dati restano sul telefono di chi la usa.

## Installarla su Android
1. Apri l'indirizzo dell'app con **Chrome**.
2. Menu ⋮ → **Installa app** (o "Aggiungi a schermata Home").
3. Da qui in poi si apre dall'icona, anche senza internet.

Ogni telefono ha i suoi dati. Per non perderli: **Altro → Salva backup** ogni tanto.

## Come è fatta (per quando vorrai modificarla)
Niente da installare o compilare: sono file di testo.

| File | Cosa contiene |
|---|---|
| `index.html` | lo scheletro della pagina e la barra in basso |
| `style.css` | colori e aspetto (i colori sono tutti in cima) |
| `app.js` | tutta la logica, divisa in sezioni commentate |
| `programma.js` | solo dati: il programma di 8 settimane, regole, schemi |
| `programmi.js` | solo dati: i programmi pronti (full body, upper/lower...) |
| `sw.js` | fa funzionare l'app offline |
| `manifest.webmanifest` | nome e icona dell'app installata |

**Regola importante:** dopo ogni modifica, apri `sw.js` e aumenta il numero in `VERSIONE` (es. `allenamento-v1` → `allenamento-v2`), altrimenti i telefoni continuano a usare la versione vecchia.

Per provarla sul computer: apri un terminale nella cartella e scrivi `python3 -m http.server`, poi vai su http://localhost:8000.

### Dove mettere le mani
- Cambiare un esercizio del programma → `programma.js`
- Aggiungere una schermata → `app.js`, scrivi una funzione `vistaQualcosa()` e aggiungila all'elenco `VISTE`
- Aggiungere un pulsante → nell'HTML metti `data-act="nome-azione"` e in `app.js` aggiungi `"nome-azione": function () { ... }` dentro `AZIONI`

I dati salvati hanno questa forma (vedi `datiVuoti()` in `app.js`): `schede`, `sedute`, `programma`, `bozza`.
