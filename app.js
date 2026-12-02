/*
  ALLENAMENTO - logica dell'app
  ------------------------------------------------------------
  Come è organizzato questo file:
   1. Dati e salvataggio      (tutto sta nel telefono, in localStorage)
   2. Funzioni di supporto     (date, testo, numeri)
   3. Programma 8 settimane    (check-in, semaforo, settimana corrente)
   4. Schermate                (una funzione "vista..." per ogni schermata)
   5. Azioni                   (cosa succede quando tocchi un pulsante)
  Per aggiungere una schermata: scrivi una funzione vistaNome() e aggiungila in VISTE.
*/
"use strict";

/* =========================================================
   1. DATI E SALVATAGGIO
   ========================================================= */
var CHIAVE = "allenamento-dati-v1";
var VERSIONE_APP = "1.3";

function datiVuoti() {
  return {
    versione: 1,
    avviato: false,          // false finché non si sceglie come usare l'app la prima volta
    schede: [],              // modelli di allenamento: { id, nome, nota, programma, esercizi: [...] }
    sedute: [],              // allenamenti fatti: { id, data, nome, schedaId, programma, colore, settimana, durezza, nota, esercizi: [{ nome, unita, serie: [{kg, rip}] }] }
    programma: { attivo: false, inizio: null, settimanaManuale: 0, checkin: [] },
    misure: [],              // peso e misure: { id, data, peso, vita, fianchi, petto, braccio, coscia }
    impostazioni: { testoGrande: false },
    ultimoBackup: 0,         // quando è stato salvato l'ultimo backup (millisecondi)
    backupRimandato: 0,      // "più tardi": fino a quando non mostrare il promemoria
    bozza: null              // allenamento in corso, salvato a ogni tocco per non perderlo
  };
}

var D = datiVuoti();

var caricamentoFallito = false; // se i dati salvati non si leggono, l'app NON li sovrascrive
var salvataggioFallito = false;

function carica() {
  var raw = null;
  try { raw = localStorage.getItem(CHIAVE); }
  catch (e) { return; } // memoria non disponibile: si lavora senza salvare
  if (!raw) return;
  try {
    D = normalizza(JSON.parse(raw), true);
    caricamentoFallito = false;
  } catch (e) {
    caricamentoFallito = true;
    D = datiVuoti();
    try { localStorage.setItem(CHIAVE + "-copia-illeggibile-" + Date.now(), raw); } catch (e2) { /* niente spazio */ }
  }
}

function salva() {
  if (stato.ospite) return;        // guardando i dati di un'altra persona non si salva mai nulla
  if (caricamentoFallito) return;  // dati vecchi illeggibili: prima si ripristina un backup
  try {
    D.salvatoIl = Date.now();
    localStorage.setItem(CHIAVE, JSON.stringify(D));
    salvataggioFallito = false;
  } catch (e) {
    salvataggioFallito = true;
    avviso("Attenzione: non riesco a salvare sul telefono.");
  }
}

// app aperta due volte (app installata + Chrome): se l'altra finestra salva, questa si aggiorna
window.addEventListener("storage", function (e) {
  if (e.key !== CHIAVE || stato.ospite) return;
  carica();
  disegna();
});

/*
  Rende sicuri dati vecchi o importati da un backup.
  Ogni campo viene ricostruito con il tipo giusto (testo, numero, data, scelta da un elenco):
  così un file rovinato non blocca l'app, e un file scritto apposta non può inserire codice nella pagina.
*/
var RE_DATA = /^\d{4}-\d{2}-\d{2}$/;
function testo(v, def) { return typeof v === "string" ? v : typeof v === "number" && isFinite(v) ? String(v) : (def || ""); }
function num(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
function numONull(v) { var n = parseFloat(v); return isFinite(n) && n > 0 ? n : null; }
function idSicuro(v) { var s = String(v || "").replace(/[^A-Za-z0-9_-]/g, ""); return s || uid(); }
function tra(v, ammessi, def) { return ammessi.indexOf(v) > -1 ? v : def; }
function eOggetto(x) { return x && typeof x === "object"; }
var UNITA = ["kg", "corpo", "sec", "min"];

function normalizza(p, conBozza) {
  var d = datiVuoti();
  if (!eOggetto(p)) return d;
  d.avviato = !!p.avviato;

  d.schede = (Array.isArray(p.schede) ? p.schede : []).filter(function (s) {
    return eOggetto(s) && Array.isArray(s.esercizi);
  }).map(function (s) {
    return {
      id: idSicuro(s.id), nome: testo(s.nome, "Scheda"), nota: testo(s.nota),
      programma: tra(s.programma, ["A", "B", "C", "D"], null),
      esercizi: s.esercizi.filter(eOggetto).map(function (e) {
        return { nome: testo(e.nome), serie: Math.max(1, Math.round(num(e.serie)) || 1), rip: testo(e.rip), recupero: testo(e.recupero),
          unita: tra(e.unita, UNITA, "kg"), nota: testo(e.nota), core: !!e.core,
          fig: (typeof PROGRAMMA !== "undefined" && PROGRAMMA.figure.hasOwnProperty(e.fig)) ? e.fig : null };
      })
    };
  });

  d.sedute = (Array.isArray(p.sedute) ? p.sedute : []).filter(function (s) {
    return eOggetto(s) && RE_DATA.test(s.data) && Array.isArray(s.esercizi);
  }).map(function (s) {
    return {
      id: idSicuro(s.id), creata: num(s.creata), data: s.data, nome: testo(s.nome, "Allenamento"),
      schedaId: s.schedaId ? idSicuro(s.schedaId) : null,
      programma: tra(s.programma, ["A", "B", "C", "D", "RED"], null),
      colore: tra(s.colore, ["green", "amber", "red", "red-day"], null),
      settimana: s.settimana ? Math.min(8, Math.max(1, Math.round(num(s.settimana)))) : null,
      durezza: Math.min(10, Math.max(0, Math.round(num(s.durezza)))), nota: testo(s.nota),
      durata: Math.min(300, Math.max(0, Math.round(num(s.durata)))) || null,
      record: (Array.isArray(s.record) ? s.record : []).map(function (r) { return testo(r); }),
      esercizi: s.esercizi.filter(function (e) { return eOggetto(e) && Array.isArray(e.serie); }).map(function (e) {
        return { nome: testo(e.nome), unita: tra(e.unita, UNITA, "kg"),
          serie: e.serie.filter(eOggetto).map(function (x) { return { kg: num(x.kg), rip: num(x.rip) }; }) };
      })
    };
  });

  // id doppi (da file modificati a mano): si rendono unici, così eliminare o modificare tocca un solo elemento
  [d.schede, d.sedute].forEach(function (lista) {
    var visti = {};
    lista.forEach(function (x) { while (visti[x.id]) x.id = uid(); visti[x.id] = 1; });
  });

  if (eOggetto(p.programma)) {
    d.programma.attivo = !!p.programma.attivo;
    d.programma.inizio = RE_DATA.test(p.programma.inizio) ? p.programma.inizio : null;
    d.programma.settimanaManuale = Math.min(8, Math.max(0, Math.round(num(p.programma.settimanaManuale))));
    d.programma.checkin = (Array.isArray(p.programma.checkin) ? p.programma.checkin : []).filter(function (c) {
      return eOggetto(c) && RE_DATA.test(c.data);
    }).map(function (c) { return { data: c.data, dolore: num(c.dolore), energia: num(c.energia), sonno: num(c.sonno) }; });
  }

  d.misure = (Array.isArray(p.misure) ? p.misure : []).filter(function (m) {
    return eOggetto(m) && RE_DATA.test(m.data);
  }).map(function (m) {
    var r = { id: idSicuro(m.id), data: m.data };
    ["peso", "vita", "fianchi", "petto", "braccio", "coscia"].forEach(function (k) { var v = numONull(m[k]); if (v) r[k] = v; });
    return r;
  });

  d.impostazioni.testoGrande = !!(eOggetto(p.impostazioni) && p.impostazioni.testoGrande);
  d.ultimoBackup = num(p.ultimoBackup);
  d.backupRimandato = num(p.backupRimandato);

  // l'allenamento in corso si tiene solo dai propri dati, mai da un file esterno
  d.bozza = conBozza && eOggetto(p.bozza) && Array.isArray(p.bozza.esercizi) ? p.bozza : null;
  return d;
}

/* =========================================================
   2. FUNZIONI DI SUPPORTO
   ========================================================= */
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function due(n) { return (n < 10 ? "0" : "") + n; }
function isoDi(d) { return d.getFullYear() + "-" + due(d.getMonth() + 1) + "-" + due(d.getDate()); }
function oggi() { return isoDi(new Date()); }
function dataDa(iso) { return new Date(iso + "T12:00:00"); }
function giorniTra(a, b) { return Math.round((dataDa(b) - dataDa(a)) / 86400000); }

var MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
var MESI_LUNGHI = ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"];
var GIORNI = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];

function dataBreve(iso) {
  if (!iso) return "—";
  var d = dataDa(iso);
  return d.getDate() + " " + MESI[d.getMonth()];
}
function dataLunga(iso) {
  var d = dataDa(iso);
  return GIORNI[d.getDay()] + " " + d.getDate() + " " + MESI[d.getMonth()] + " " + d.getFullYear();
}
function inizioSettimana(iso) { // lunedì della settimana
  var d = dataDa(iso), g = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - g);
  return isoDi(d);
}

function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
// accetta "12,5" e "12.5"
function numero(v) {
  if (v === "" || v == null) return null;
  var n = parseFloat(String(v).replace(",", "."));
  return isNaN(n) ? null : n;
}
function chiaveNome(nome) { return String(nome || "").trim().toLowerCase(); }
function copia(o) { return JSON.parse(JSON.stringify(o)); }

var ETICHETTA_UNITA = { kg: "peso", corpo: "corpo libero", sec: "secondi", min: "minuti" };

// "90 s" -> 90, "2 min" -> 120, "1:30" -> 90, "2-3 min" -> 120 (si usa il primo numero), testo vuoto -> 90
function secondiRecupero(t) {
  var s = String(t || "").toLowerCase();
  var mmss = s.match(/(\d+):(\d{2})/);
  if (mmss) return Math.max(5, +mmss[1] * 60 + +mmss[2]);
  var m = s.match(/\d+(?:[.,]\d+)?/);
  if (!m) return 90;
  var n = parseFloat(m[0].replace(",", "."));
  var minuti = /min|'|\d\s*m\b/.test(s);
  return Math.max(5, Math.round(minuti ? n * 60 : n));
}
function mmss(sec) { return Math.floor(sec / 60) + ":" + due(sec % 60); }

/* =========================================================
   3. PROGRAMMA 8 SETTIMANE
   ========================================================= */
var COLORE_NOME = { green: "Verde", amber: "Gialla", red: "Rossa" };
var COLORE_CLASSE = { green: "p-green", amber: "p-amber", red: "p-red" };

function contaAllenamenti() { return D.sedute.filter(function (s) { return s.colore !== "red-day"; }).length; }
function allenamentiSettimana() { // da lunedì a domenica di questa settimana
  var lun = inizioSettimana(oggi()), d = dataDa(lun); d.setDate(d.getDate() + 7);
  var fine = isoDi(d);
  return D.sedute.filter(function (s) { return s.data >= lun && s.data < fine && s.colore !== "red-day"; }).length;
}
function settimanaAutomatica() {
  if (!D.programma.inizio) return 1;
  return Math.max(1, Math.min(8, Math.floor(giorniTra(D.programma.inizio, oggi()) / 7) + 1));
}
function settimanaCorrente() {
  var P = D.programma;
  if (P.settimanaManuale) return P.settimanaManuale;
  if (!P.inizio) return 1;
  var w = Math.floor(giorniTra(P.inizio, oggi()) / 7) + 1;
  return Math.max(1, Math.min(8, w));
}
function checkinDiOggi() {
  var t = oggi(), c = D.programma.checkin;
  for (var i = c.length - 1; i >= 0; i--) if (c[i].data === t) return c[i];
  return null;
}
function coloreDi(c) {
  if (!c) return null;
  if (c.dolore >= 7) return "red";
  if (c.dolore >= 4 || c.sonno <= 4 || c.energia < 5) return "amber";
  return "green";
}
function consiglioColore(col) {
  if (col === "green") return "Seduta completa come è scritta. È il giorno in cui si prova a progredire.";
  if (col === "amber") return "Una serie in meno su ogni esercizio, carichi giù del 20%, niente esercizio di core. Riscaldamento e cardio restano.";
  return "Niente pesi. Cyclette leggera e mobilità. Non si salta la palestra: si cambia la seduta.";
}
function prossimaLettera() {
  var ordine = ["A", "B", "C"], lista = seduteRecenti();
  for (var i = 0; i < lista.length; i++) {
    var k = ordine.indexOf(lista[i].programma);
    if (k > -1) return ordine[(k + 1) % 3];
  }
  return "A";
}
function schedaProgramma(lettera) {
  for (var i = 0; i < D.schede.length; i++) if (D.schede[i].programma === lettera) return D.schede[i];
  return null;
}
// serie previste secondo settimana e colore del giorno
function seriePreviste(ex, indice, settimana, colore) {
  var n = +ex.serie || 1;
  if (settimana === 1 && indice < 3) n = Math.max(1, n - 1);
  if (settimana === 4 || settimana === 8) n = Math.ceil(n / 2);
  if (settimana === 7 && indice === 0) n = n + 1;
  if (colore === "amber") n = Math.max(1, n - 1);
  return n;
}
function attivaProgramma() {
  D.programma.attivo = true;
  if (!D.programma.inizio) D.programma.inizio = oggi();
  PROGRAMMA.schede.forEach(function (s) {
    if (!schedaProgramma(s.programma)) {
      var nuova = copia(s);
      nuova.id = uid();
      D.schede.push(nuova);
    }
  });
}

/* =========================================================
   STORICO: cercare i dati passati di un esercizio
   ========================================================= */
// sedute dalla più recente alla più vecchia, secondo la data (non l'ordine di inserimento)
function seduteRecenti() { return D.sedute.slice().sort(ordinaSedute); }

// l'ultima volta che si è fatto un esercizio; "primaDi" limita alle sedute fino a quella data
function ultimaVolta(nome, escludiId, primaDi, saltaGialle) {
  var k = chiaveNome(nome), lista = seduteRecenti();
  for (var i = 0; i < lista.length; i++) {
    var s = lista[i];
    if (s.id === escludiId || (primaDi && s.data > primaDi) || (saltaGialle && s.colore === "amber")) continue;
    for (var j = 0; j < s.esercizi.length; j++) {
      if (chiaveNome(s.esercizi[j].nome) === k && s.esercizi[j].serie.length) return { data: s.data, ex: s.esercizi[j] };
    }
  }
  return null;
}
function testoSerie(ex) {
  return ex.serie.map(function (x) { return testoUnaSerie(x, ex.unita); }).join(" · ");
}
function testoUnaSerie(x, unita) {
  if (unita === "sec") return (x.rip || 0) + " s";
  if (unita === "min") return (x.rip || 0) + " min";
  if (x.kg) return x.kg + " kg × " + (x.rip || 0);
  return (x.rip || 0) + " rip.";
}
function tuttiGliEsercizi() { // nomi conosciuti (schede + storico), per i suggerimenti
  var visti = {}, out = [];
  function add(n) { var k = chiaveNome(n); if (k && !visti[k]) { visti[k] = 1; out.push(n.trim()); } }
  D.schede.forEach(function (s) { s.esercizi.forEach(function (e) { add(e.nome); }); });
  D.sedute.forEach(function (s) { s.esercizi.forEach(function (e) { add(e.nome); }); });
  return out.sort(function (a, b) { return a.localeCompare(b, "it"); });
}
function recuperoConosciuto(nome) {
  var k = chiaveNome(nome);
  for (var i = 0; i < D.schede.length; i++)
    for (var j = 0; j < D.schede[i].esercizi.length; j++)
      if (chiaveNome(D.schede[i].esercizi[j].nome) === k) return secondiRecupero(D.schede[i].esercizi[j].recupero);
  return 90;
}
function unitaConosciuta(nome) {
  var k = chiaveNome(nome);
  for (var i = 0; i < D.schede.length; i++)
    for (var j = 0; j < D.schede[i].esercizi.length; j++)
      if (chiaveNome(D.schede[i].esercizi[j].nome) === k) return D.schede[i].esercizi[j].unita || "kg";
  var u = ultimaVolta(nome);
  return u ? (u.ex.unita || "kg") : null; // null = esercizio nuovo, si lascia la scelta fatta
}

/* =========================================================
   4. SCHERMATE
   ========================================================= */
var stato = { vista: "oggi", param: null, modifica: null, ospite: null, storicoModo: "elenco", mese: null, giorno: null, misuraGrafico: "peso" };
var app = document.getElementById("app");
var titoloEl = document.getElementById("titolo");
var badgeEl = document.getElementById("badge");

var VISTE = {
  oggi: vistaOggi, checkin: vistaCheckin, allena: vistaAllena,
  storico: vistaStorico, seduta: vistaSeduta, riepilogo: vistaRiepilogo,
  progressi: vistaProgressi, esercizio: vistaEsercizio,
  schede: vistaSchede, scheda: vistaScheda, programmi: vistaProgrammi,
  misure: vistaMisure,
  altro: vistaAltro, regole: vistaRegole
};
// a quale pulsante della barra appartiene ogni schermata
var SEZIONE = { checkin: "oggi", allena: "oggi", riepilogo: "oggi", seduta: "storico", esercizio: "progressi", misure: "progressi", scheda: "schede", programmi: "schede", regole: "altro" };

function vai(vista, param) {
  stato.vista = vista;
  stato.param = param == null ? null : param;
  disegna();
  window.scrollTo(0, 0);
}

function disegna() {
  var imp = (stato.ospite && datiVeri ? datiVeri : D).impostazioni || {};
  document.body.classList.toggle("grande", !!imp.testoGrande);
  var sez = SEZIONE[stato.vista] || stato.vista;
  document.querySelectorAll("nav button").forEach(function (b) {
    b.className = b.getAttribute("data-go") === sez ? "on" : "";
  });
  if (D.programma.attivo) { badgeEl.hidden = false; badgeEl.textContent = "Settimana " + settimanaCorrente() + " / 8"; }
  else badgeEl.hidden = true;
  var banner = document.getElementById("ospite");
  if (stato.ospite) {
    banner.hidden = false;
    banner.innerHTML = '<span>Dati di ' + esc(stato.ospite.nome) + ' · sola lettura</span><button data-act="ospite-esci">Esci</button>';
  } else banner.hidden = true;
  (VISTE[stato.vista] || vistaOggi)();
}

function titolo(t) { titoloEl.textContent = t; }

/* ---------- OGGI ---------- */
function vistaOggi() {
  titolo("Oggi");
  var h = "";

  if (stato.ospite) {
    var lunO = inizioSettimana(oggi());
    app.innerHTML = '<div class="card"><h3>Stai guardando i dati di ' + esc(stato.ospite.nome) + '</h3>'
      + '<p class="sub" style="margin:6px 0 12px">Puoi vedere Storico, calendario e Progressi. Non puoi modificare nulla, e i tuoi dati restano intatti.</p>'
      + '<div class="kv"><span>Allenamenti questa settimana</span><span>' + allenamentiSettimana() + '</span></div>'
      + '<div class="kv"><span>Allenamenti in totale</span><span>' + contaAllenamenti() + '</span></div>'
      + (D.programma.attivo ? '<div class="kv"><span>Programma 8 settimane</span><span>settimana ' + settimanaCorrente() + '</span></div>' : '')
      + '<div class="mt"></div><button class="btn" data-go="storico">Vedi lo storico</button></div>';
    return;
  }

  if (caricamentoFallito) {
    app.innerHTML = '<div class="card" style="border-color:var(--red)"><h3>⚠️ Non riesco a leggere i dati salvati</h3>'
      + '<p class="sub" style="margin:6px 0 12px">I tuoi dati non sono stati cancellati: ne ho tenuto una copia. '
      + 'Per continuare ripristina il tuo ultimo backup. Se non ce l\'hai, scrivi a chi ti ha installato l\'app prima di fare altro.</p>'
      + '<button class="btn" data-act="importa">Ripristina da un backup</button>'
      + '<input type="file" id="file-backup" accept="application/json,.json" hidden>'
      + '<button class="btn danger" data-act="ricomincia-comunque">Ricomincia da zero</button></div>';
    return;
  }
  if (salvataggioFallito) {
    h += '<div class="card" style="border-color:var(--red)"><h3>⚠️ L\'ultimo salvataggio non è riuscito</h3>'
      + '<p class="sub" style="margin-top:6px">Il telefono potrebbe essere pieno. Salva subito un backup da "Altro".</p></div>';
  }

  if (!D.avviato) {
    h += '<div class="card"><h3>Benvenuto</h3>'
      + '<p class="sub" style="margin:6px 0 14px">Come userai l\'app su questo telefono? Potrai cambiare idea in "Altro".</p>'
      + '<button class="btn" data-act="avvio-programma">Seguo il programma di 8 settimane</button>'
      + '<button class="btn ghost" data-act="avvio-libero">Creo i miei allenamenti</button></div>';
    app.innerHTML = h;
    return;
  }

  if (D.bozza) {
    h += '<div class="card"><h3>Allenamento in corso</h3>'
      + '<p class="sub" style="margin:4px 0 12px">' + esc(D.bozza.nome) + ' · iniziato ' + dataBreve(D.bozza.data) + '</p>'
      + '<button class="btn" data-go="allena">Riprendi</button></div>';
  }

  if (serveBackup()) {
    var giorni = D.ultimoBackup ? Math.floor((Date.now() - D.ultimoBackup) / 86400000) : null;
    h += '<div class="card" style="border-color:var(--amber)"><h3>💾 È ora di un backup</h3>'
      + '<p class="sub" style="margin:6px 0 12px">Ultimo backup: ' + (giorni === null ? "mai" : giorni + " giorni fa") + '. '
      + 'Salvalo e mandalo su WhatsApp o Drive: se il telefono si rompe, non perdi i tuoi allenamenti.</p>'
      + '<button class="btn" data-act="esporta">Salva backup</button>'
      + '<button class="btn ghost" data-act="backup-dopo">Più tardi</button></div>';
  }

  if (D.programma.attivo) h += bloccoProgramma();

  // altri allenamenti
  var libere = D.schede.filter(function (s) { return !(D.programma.attivo && s.programma); });
  h += '<h2>' + (D.programma.attivo ? "Altro allenamento" : "Inizia un allenamento") + '</h2><div class="card tight">';
  libere.forEach(function (s) {
    h += '<button class="item" data-act="inizia-scheda" data-id="' + s.id + '"><span><b>' + esc(s.nome) + '</b>'
      + (s.nota ? '<br><span class="sub">' + esc(s.nota) + '</span>' : '') + '</span>'
      + '<span class="r chev">' + s.esercizi.length + ' esercizi</span></button>';
  });
  h += '<button class="item" data-act="inizia-vuoto"><span><b>Allenamento libero</b><br><span class="sub">aggiungi gli esercizi mentre ti alleni</span></span><span class="r chev"></span></button>';
  h += '</div>';
  if (!libere.length && !D.programma.attivo) {
    h += '<p class="sub">Consiglio: in "Schede" crea le tue schede (per esempio "Petto e tricipiti") così ritrovi gli esercizi già pronti.</p>';
  }

  // riepilogo
  var lun = inizioSettimana(oggi());
  var sett = allenamentiSettimana();
  h += '<h2>Riepilogo</h2><div class="card tight">'
    + '<div class="kv"><span>Allenamenti questa settimana</span><span>' + sett + '</span></div>'
    + '<div class="kv"><span>Allenamenti in totale</span><span>' + contaAllenamenti() + '</span></div>';
  var ultime = D.sedute.slice().sort(ordinaSedute).slice(0, 3);
  ultime.forEach(function (s) {
    h += '<button class="item" data-act="apri-seduta" data-id="' + s.id + '"><span>' + esc(s.nome) + '</span><span class="r chev">' + dataBreve(s.data) + '</span></button>';
  });
  h += '</div>';

  app.innerHTML = h;
}

// promemoria: dopo almeno 3 allenamenti, se sono passati 14 giorni dall'ultimo backup
function serveBackup() {
  if (D.sedute.filter(function (s) { return s.esercizi.length; }).length < 3) return false;
  var ora = Date.now();
  if (D.backupRimandato && ora < D.backupRimandato) return false;
  return !D.ultimoBackup || ora - D.ultimoBackup > 14 * 86400000;
}

function bloccoProgramma() {
  var c = checkinDiOggi(), col = coloreDi(c), w = settimanaCorrente(), h = "";
  if (!c) {
    h += '<div class="card"><h3>Prima di tutto: come stai oggi?</h3>'
      + '<p class="sub" style="margin:6px 0 14px">Tre numeri da 0 a 10. Decidono la versione della seduta.</p>'
      + '<button class="btn" data-go="checkin">Fai il check-in</button></div>';
  } else {
    h += '<div class="card"><div class="exhead"><div><h3>Giornata <span class="pill ' + COLORE_CLASSE[col] + '">' + COLORE_NOME[col] + '</span></h3>'
      + '<div class="last">dolore ' + c.dolore + ' · energia ' + c.energia + ' · sonno ' + c.sonno + '</div></div>'
      + '<button class="btn ghost sm" data-go="checkin">Rifai check-in</button></div>'
      + '<div class="note">' + consiglioColore(col) + '</div></div>';
  }
  h += '<div class="card"><h3>Settimana ' + w + '</h3><p class="sub" style="margin-top:6px">' + esc(PROGRAMMA.settimane[w]) + '</p></div>';

  var rossaSegnata = D.sedute.some(function (s) { return s.data === oggi() && s.colore === "red-day"; });
  if (col === "red" && rossaSegnata) {
    h += '<div class="card"><h3>Giornata rossa segnata</h3><p class="sub" style="margin-top:6px">Oggi riposo attivo: cyclette leggera e mobilità. Si riprende con il prossimo check-in.</p></div>';
  } else if (col === "red") {
    h += '<div class="card"><h3>Oggi: versione rossa</h3>'
      + '<ul><li>Niente pesi.</li><li>15-20 minuti di cyclette leggera.</li><li>Blocco di mobilità, lento.</li>'
      + '<li>Se un\'articolazione è gonfia, calda o arrossata: niente nemmeno la cyclette. Riposo e telefonata al medico.</li></ul>'
      + '<div class="mt"></div><button class="btn ghost" data-act="segna-rossa">Segna giornata rossa</button></div>';
  } else {
    var L = prossimaLettera(), s = schedaProgramma(L);
    if (s) {
      h += '<div class="card"><h3>Prossima: ' + esc(s.nome) + '</h3>'
        + '<p class="sub" style="margin:6px 0 14px">' + esc(s.nota) + ' · riscaldamento, pesi, poi 10 min cardio</p>'
        + '<button class="btn" data-act="inizia-scheda" data-id="' + s.id + '">Inizia ' + esc(s.nome) + '</button>'
        + '<div class="row mt">';
      ["A", "B", "C", "D"].forEach(function (x) {
        var sx = schedaProgramma(x);
        if (x !== L && sx) h += '<button class="btn ghost sm" style="flex:1" data-act="inizia-scheda" data-id="' + sx.id + '">' + x + '</button>';
      });
      h += '</div></div>';
    }
  }
  return h;
}

/* ---------- CHECK-IN ---------- */
function vistaCheckin() {
  titolo("Check-in");
  var c = checkinDiOggi() || { dolore: 2, energia: 7, sonno: 7 };
  app.innerHTML = '<div class="card"><p class="sub" style="margin-bottom:16px">Da 0 a 10, come stai adesso.</p>'
    + cursore("dolore", "Dolore", "0 nessuno · 10 fortissimo", c.dolore)
    + cursore("energia", "Energia", "0 a terra · 10 piena", c.energia)
    + cursore("sonno", "Sonno", "0 pessimo · 10 ottimo", c.sonno)
    + '<div id="verdetto" style="margin:18px 0 14px"></div>'
    + '<button class="btn" data-act="salva-checkin">Salva</button>'
    + '<button class="btn ghost" data-go="oggi">Annulla</button></div>';
  aggiornaVerdetto();
}
function cursore(k, nome, aiuto, v) {
  return '<div style="margin-bottom:16px"><div class="sliderrow"><span>' + nome + '</span><b id="val-' + k + '">' + v + '</b></div>'
    + '<input class="slider" type="range" min="0" max="10" step="1" value="' + v + '" id="sl-' + k + '" data-cursore="' + k + '">'
    + '<div class="sub">' + aiuto + '</div></div>';
}
function leggiCursori() {
  return { dolore: +document.getElementById("sl-dolore").value, energia: +document.getElementById("sl-energia").value, sonno: +document.getElementById("sl-sonno").value };
}
function aggiornaVerdetto() {
  var col = coloreDi(leggiCursori());
  document.getElementById("verdetto").innerHTML = '<span class="pill ' + COLORE_CLASSE[col] + '">Giornata ' + COLORE_NOME[col] + '</span>'
    + '<div class="note">' + consiglioColore(col) + '</div>';
}

/* ---------- ALLENAMENTO IN CORSO ---------- */
function nuovaBozza(scheda) {
  var b = { id: uid(), inizio: Date.now(), data: oggi(), nome: "Allenamento libero", schedaId: null, programma: null, colore: null, settimana: null, durezza: 6, nota: "", esercizi: [] };
  if (scheda) {
    b.nome = scheda.nome; b.schedaId = scheda.id;
    var prog = D.programma.attivo && scheda.programma;
    if (prog) {
      b.programma = scheda.programma;
      b.colore = coloreDi(checkinDiOggi()) || "green";
      b.settimana = settimanaCorrente();
    }
    scheda.esercizi.forEach(function (ex, i) {
      if (prog && b.colore === "amber" && ex.core) return;
      var n = prog ? seriePreviste(ex, i, b.settimana, b.colore) : (+ex.serie || 1);
      var righe = [];
      for (var k = 0; k < n; k++) righe.push({ kg: "", rip: "" });
      b.esercizi.push({ nome: ex.nome, unita: ex.unita || "kg", rip: ex.rip || "", recupero: secondiRecupero(ex.recupero), obiettivo: n + " × " + (ex.rip || "?") + (ex.recupero ? " · recupero " + ex.recupero : ""), nota: ex.nota || "", fig: ex.fig || null, serie: righe });
    });
  }
  return b;
}

function vistaAllena() {
  var b = D.bozza;
  if (!b) { vai("oggi"); return; }
  titolo(b.nome);
  var h = '<div class="card"><div class="exhead"><div style="flex:1"><label class="lab" style="margin-top:0">Data</label>'
    + '<input type="date" value="' + esc(b.data) + '" data-bozza="data"></div>'
    + (b.colore ? '<span class="pill ' + COLORE_CLASSE[b.colore] + '" style="margin-top:28px">' + COLORE_NOME[b.colore] + '</span>' : '')
    + '</div>' + (b.modificaId ? '<p class="sub mt">Stai modificando un allenamento già salvato.</p>' : '') + '</div>';

  if (b.programma && b.programma !== "D") {
    h += '<div class="card"><h3>Riscaldamento, 8 minuti</h3><ul>'
      + PROGRAMMA.riscaldamento.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + '</ul></div>';
  }

  h += '<div class="card">';
  if (!b.esercizi.length) h += '<div class="empty">Nessun esercizio. Aggiungine uno qui sotto.</div>';
  else if (!b.modificaId) h += '<p class="sub">Il peso in grigio vale come già scritto: se va bene, scrivi solo le ripetizioni.</p>';
  b.esercizi.forEach(function (ex, i) {
    var prec = ultimaVolta(ex.nome, b.modificaId, b.data);
    // nel programma il suggerimento parte dall'ultima seduta NON gialla (quella col carico pieno)
    var base = b.programma ? ultimaVolta(ex.nome, b.modificaId, b.data, true) : prec;
    var sg = b.modificaId ? null : suggerimento(ex, base, b, i);
    h += '<div class="ex"><div class="exhead"><div><h3>' + esc(ex.nome) + '</h3>'
      + (ex.obiettivo ? '<div class="last">' + esc(ex.obiettivo) + '</div>' : '')
      + (prec ? '<div class="last">ultima volta (' + dataBreve(prec.data) + '): ' + esc(testoSerie(prec.ex)) + '</div>' : '')
      + (sg ? '<div class="sugg">💡 ' + esc(sg.testo) + '</div>' : '')
      + '</div><button class="x" data-act="togli-esercizio" data-i="' + i + '" aria-label="Togli esercizio">×</button></div>';
    ex.kgGrigio = [];
    ex.serie.forEach(function (s, k) {
      var pr = prec && prec.ex.serie[k];
      ex.kgGrigio[k] = b.modificaId ? null : ((sg && sg.kg) || (pr && pr.kg) || null);
      h += '<div class="setline"><span class="n">' + (k + 1) + '</span>' + campiSerie(ex.unita, i, k, s, pr, sg && sg.kg) + '</div>';
    });
    var rec = ex.recupero || recuperoConosciuto(ex.nome);
    h += '<div class="row mt" style="align-items:center"><button class="linkbtn" data-act="aggiungi-serie" data-i="' + i + '">+ serie</button>'
      + (ex.serie.length > 1 ? '<button class="linkbtn" style="color:var(--muted)" data-act="togli-serie" data-i="' + i + '">− serie</button>' : '')
      + (ex.unita !== "min" ? '<button class="btn ghost sm" style="margin-left:auto" data-act="timer-avvia" data-sec="' + rec + '">⏱ Recupero ' + mmss(rec) + '</button>' : '')
      + '</div>';
    if (ex.nota) h += '<div class="note">' + esc(ex.nota) + '</div>';
    if (ex.fig && PROGRAMMA.figure[ex.fig]) h += figura(ex.fig, "Vedi lo schema");
    h += '</div>';
  });
  h += '</div>';

  // aggiungi esercizio
  h += '<div class="card"><h3>Aggiungi esercizio</h3>'
    + '<input type="text" id="nuovo-ex" list="lista-ex" placeholder="Nome esercizio" autocomplete="off" style="margin-top:8px">'
    + '<datalist id="lista-ex">' + tuttiGliEsercizi().map(function (n) { return '<option value="' + esc(n) + '">'; }).join("") + '</datalist>'
    + '<select id="nuovo-unita" class="mt"><option value="kg">Peso e ripetizioni</option><option value="corpo">Solo ripetizioni</option><option value="sec">Durata in secondi</option><option value="min">Durata in minuti</option></select>'
    + '<button class="btn ghost mt" data-act="aggiungi-esercizio">Aggiungi</button></div>';

  if (b.programma && b.programma !== "D") {
    h += '<div class="card"><h3>Chiusura</h3><p class="sub" style="margin-top:6px">' + esc(PROGRAMMA.chiusura) + '</p></div>';
  }

  h += '<div class="card"><h3>Com\'è andata?</h3>'
    + '<div class="sliderrow" style="margin-top:10px"><span>Fatica (1 facile · 10 al limite)</span><b id="val-durezza">' + b.durezza + '</b></div>'
    + '<input class="slider" type="range" min="1" max="10" step="1" value="' + b.durezza + '" data-bozza="durezza">'
    + '<label class="lab">Note</label><textarea data-bozza="nota" placeholder="Facoltative">' + esc(b.nota) + '</textarea>'
    + '<div class="mt"></div><button class="btn" data-act="salva-allenamento">Salva allenamento</button>'
    + '<button class="btn danger" data-act="annulla-allenamento">' + (b.modificaId ? "Annulla modifiche" : "Scarta") + '</button></div>';

  app.innerHTML = h;
}

function campiSerie(unita, i, k, s, prec, kgSuggerito) {
  var att = ' inputmode="decimal" type="text" data-i="' + i + '" data-s="' + k + '"';
  function ph(v, suf) { return v ? ' placeholder="' + esc(v) + (suf || "") + '"' : ''; }
  if (unita === "sec" || unita === "min") {
    return '<input' + att + ' data-f="rip" value="' + esc(s.rip) + '"' + (ph(prec && prec.rip) || ' placeholder="' + unita + '"') + '><span class="u">' + unita + '</span>';
  }
  var h = "";
  if (unita !== "corpo") {
    h += '<input' + att + ' data-f="kg" value="' + esc(s.kg) + '"' + (ph(kgSuggerito || (prec && prec.kg)) || ' placeholder="kg"') + '><span class="u">kg</span>';
  }
  h += '<input' + att.replace("decimal", "numeric") + ' data-f="rip" value="' + esc(s.rip) + '"' + (ph(prec && prec.rip) || ' placeholder="rip."') + '><span class="u">rip.</span>';
  return h;
}

/* ---------- SUGGERIMENTO DEL CARICO ----------
   Guarda l'ultima volta: se hai fatto tutte le ripetizioni al carico più alto, propone di salire.
   Nel programma 8 settimane segue le sue regole: +1 kg al massimo, niente aumenti nelle
   settimane di scarico (4 e 8), -20% nei giorni gialli. */
function rangeRip(t) {
  var s = String(t || ""), m = s.match(/(\d+)\s*(?:-|–|a)\s*(\d+)/);
  if (m) return { min: +m[1], max: +m[2] };
  var n = s.match(/^\s*(\d+)/);
  return n ? { min: +n[1], max: +n[1] } : null;
}
function ripConosciute(nome) {
  var k = chiaveNome(nome);
  for (var i = 0; i < D.schede.length; i++)
    for (var j = 0; j < D.schede[i].esercizi.length; j++)
      if (chiaveNome(D.schede[i].esercizi[j].nome) === k) return D.schede[i].esercizi[j].rip;
  return "";
}
function mezzoKg(x) { return Math.round(x * 2) / 2; }

function suggerimento(ex, prec, b, indice) {
  if (ex.unita !== "kg" || !prec) return null;
  var r = rangeRip(ex.rip || ripConosciute(ex.nome));
  if (!r) return null;
  var serie = prec.ex.serie.filter(function (x) { return x.kg > 0; });
  if (!serie.length) return null;
  var kg = Math.max.apply(null, serie.map(function (x) { return x.kg; }));
  var alTop = serie.filter(function (x) { return x.kg === kg; });
  var prog = !!b.programma;

  if (prog && b.colore === "red") return null; // giorno rosso: niente pesi
  if (prog && b.colore === "amber") {
    var giu = mezzoKg(kg * 0.8);
    return { kg: giu, testo: "Giornata gialla: carico −20%, circa " + giu + " kg." };
  }
  if (prog && (b.settimana === 4 || b.settimana === 8)) return { kg: kg, testo: "Settimana di scarico: resta a " + kg + " kg." };
  if (prog && (b.settimana === 2 || b.settimana === 3 || b.settimana === 6))
    return { kg: kg, testo: "Settimana " + b.settimana + ": carichi fermi a " + kg + " kg, prova a fare più ripetizioni." };
  if (prog && b.settimana === 5 && indice < 3)
    return { kg: mezzoKg(kg + 1), testo: "Settimana 5: si aumenta il carico. Prova " + mezzoKg(kg + 1) + " kg (+1) e torna in basso nelle ripetizioni." };
  if (alTop.every(function (x) { return x.rip >= r.max; })) {
    var passo = prog ? 1 : (kg < 20 ? 1 : 2.5), su = mezzoKg(kg + passo), diff = Math.round((su - kg) * 100) / 100;
    return { kg: su, testo: "Ultima volta hai fatto tutte le ripetizioni: prova " + su + " kg (+" + diff + ")." };
  }
  if (alTop.some(function (x) { return x.rip < r.min; })) return { kg: kg, testo: "Qualche serie sotto le " + r.min + " ripetizioni: resta a " + kg + " kg." };
  return { kg: kg, testo: "Stesso carico (" + kg + " kg): prova a fare qualche ripetizione in più." };
}

function figura(chiave, etichetta) {
  var f = PROGRAMMA.figure[chiave];
  return '<details class="schema"><summary>' + esc(etichetta || f.titolo) + '</summary>' + f.svg + '<div class="cap">' + esc(f.testo) + '</div></details>';
}

/* ---------- STORICO ---------- */
function ordinaSedute(a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : (b.creata || 0) - (a.creata || 0); }

function vistaStorico() {
  titolo("Storico");
  var h = '<div class="seg"><button data-act="storico-modo" data-m="elenco" class="' + (stato.storicoModo === "elenco" ? "on" : "") + '">Elenco</button>'
    + '<button data-act="storico-modo" data-m="calendario" class="' + (stato.storicoModo === "calendario" ? "on" : "") + '">Calendario</button></div>';
  if (stato.storicoModo === "calendario") { app.innerHTML = h + calendario(); return; }
  if (!D.sedute.length) { app.innerHTML = h + '<div class="card"><div class="empty">Ancora nessun allenamento salvato.</div></div>'; return; }
  var mese = "";
  D.sedute.slice().sort(ordinaSedute).forEach(function (s) {
    var d = dataDa(s.data), m = MESI_LUNGHI[d.getMonth()] + " " + d.getFullYear();
    if (m !== mese) { if (mese) h += '</div>'; h += '<h2>' + m + '</h2><div class="card tight">'; mese = m; }
    var info = s.colore === "red-day" ? "giornata rossa" : s.esercizi.length + (s.esercizi.length === 1 ? " esercizio" : " esercizi");
    h += '<button class="item" data-act="apri-seduta" data-id="' + s.id + '"><span><b>' + esc(s.nome) + '</b><br><span class="sub">' + dataLunga(s.data) + ' · ' + info + '</span></span>'
      + '<span class="r chev">' + (s.colore && COLORE_CLASSE[s.colore] ? '<span class="pill ' + COLORE_CLASSE[s.colore] + '">' + COLORE_NOME[s.colore] + '</span>' : '') + '</span></button>';
  });
  h += '</div>';
  app.innerHTML = h;
}

function rigaSeduta(s) {
  var info = s.colore === "red-day" ? "giornata rossa" : s.esercizi.length + (s.esercizi.length === 1 ? " esercizio" : " esercizi");
  return '<button class="item" data-act="apri-seduta" data-id="' + s.id + '"><span><b>' + esc(s.nome) + '</b><br><span class="sub">' + info + '</span></span><span class="r chev"></span></button>';
}

function calendario() {
  var mese = stato.mese || oggi().slice(0, 7);
  var anno = +mese.slice(0, 4), m = +mese.slice(5, 7) - 1;
  var primo = new Date(anno, m, 1, 12), giorniMese = new Date(anno, m + 1, 0, 12).getDate();
  var vuoti = (primo.getDay() + 6) % 7; // lunedì = 0

  var perGiorno = {};
  D.sedute.forEach(function (s) { (perGiorno[s.data] = perGiorno[s.data] || []).push(s); });
  var nelMese = D.sedute.filter(function (s) { return s.data.slice(0, 7) === mese && s.colore !== "red-day"; }).length;

  var h = '<div class="card"><div class="calhead"><button class="x" data-act="cal-mese" data-dir="-1" aria-label="Mese prima">‹</button>'
    + '<div style="text-align:center"><b>' + MESI_LUNGHI[m] + ' ' + anno + '</b><div class="sub">' + nelMese + (nelMese === 1 ? " allenamento" : " allenamenti") + '</div></div>'
    + '<button class="x" data-act="cal-mese" data-dir="1" aria-label="Mese dopo">›</button></div><div class="cal">';
  ["L", "M", "M", "G", "V", "S", "D"].forEach(function (g) { h += '<div class="gs">' + g + '</div>'; });
  for (var v = 0; v < vuoti; v++) h += '<button class="vuoto" tabindex="-1"></button>';
  for (var g = 1; g <= giorniMese; g++) {
    var iso = mese + "-" + due(g), lista = perGiorno[iso] || [];
    var soloRosse = lista.length && lista.every(function (s) { return s.colore === "red-day"; });
    var cls = (lista.length ? "ha " : "") + (iso === oggi() ? "oggi " : "") + (iso === stato.giorno ? "sel" : "");
    h += '<button class="' + cls + '" data-act="cal-giorno" data-d="' + iso + '">' + g + '<i' + (soloRosse ? ' class="rossa"' : '') + '></i></button>';
  }
  h += '</div></div>';

  if (stato.giorno && stato.giorno.slice(0, 7) === mese) {
    var sel = perGiorno[stato.giorno] || [];
    h += '<h2>' + dataLunga(stato.giorno) + '</h2><div class="card tight">';
    h += sel.length ? sel.map(rigaSeduta).join("") : '<div class="empty">Nessun allenamento in questo giorno.</div>';
    h += '</div>';
  } else {
    h += '<p class="sub">Tocca un giorno con il pallino per vedere gli allenamenti.</p>';
  }
  return h;
}

function trovaSeduta(id) { for (var i = 0; i < D.sedute.length; i++) if (D.sedute[i].id === id) return D.sedute[i]; return null; }

/* ---------- RECORD E RIEPILOGO ---------- */
// il valore che conta per un esercizio: peso massimo, oppure ripetizioni/durata massime
function migliore(ex) {
  var kg = Math.max.apply(null, ex.serie.map(function (x) { return x.kg || 0; }).concat([0]));
  if (ex.unita === "kg" && kg > 0) return { v: kg, tipo: "kg", suf: " kg" };
  var rip = Math.max.apply(null, ex.serie.map(function (x) { return x.rip || 0; }).concat([0]));
  return { v: rip, tipo: ex.unita === "sec" ? "sec" : ex.unita === "min" ? "min" : "rip", suf: ex.unita === "sec" ? " s" : ex.unita === "min" ? " min" : " rip." };
}
// record = meglio di tutte le volte precedenti (la prima volta non conta come record)
// a viene prima di b? (per data; a parità di data, chi è stato salvato prima)
function precede(a, b) { return a.data < b.data || (a.data === b.data && (a.creata || 0) < (b.creata || 0)); }
// ricalcola i trofei di tutti gli allenamenti (dopo una modifica o un'eliminazione)
function ricalcolaRecord() {
  D.sedute.forEach(function (s) { s.record = calcolaRecord(s).map(function (r) { return r.nome; }); });
}
function calcolaRecord(s) {
  var out = [];
  s.esercizi.forEach(function (ex) {
    var ora = migliore(ex), prima = null, k = chiaveNome(ex.nome);
    if (!ora.v) return;
    D.sedute.forEach(function (altra) {
      if (altra.id === s.id || !precede(altra, s)) return;
      altra.esercizi.forEach(function (e) {
        if (chiaveNome(e.nome) !== k) return;
        var m = migliore(e);
        if (m.tipo === ora.tipo && (prima === null || m.v > prima)) prima = m.v;
      });
    });
    if (prima !== null && ora.v > prima) {
      var gia = out.filter(function (r) { return chiaveNome(r.nome) === k; })[0];
      if (!gia) out.push({ nome: ex.nome, ora: ora.v, prima: prima, suf: ora.suf });
      else if (ora.v > gia.ora) gia.ora = ora.v;
    }
  });
  return out;
}

function vistaRiepilogo() {
  var p = stato.param || {}, s = trovaSeduta(p.id);
  if (!s) { vai("oggi"); return; }
  titolo("Allenamento salvato");
  var serie = 0, volume = 0;
  s.esercizi.forEach(function (ex) { ex.serie.forEach(function (x) { serie++; volume += (x.kg || 0) * (x.rip || 0); }); });
  var rec = p.record || [];
  var h = '<div class="card" style="text-align:center"><div style="font-size:40px">' + (rec.length ? "🏆" : "💪") + '</div>'
    + '<h3 style="font-size:18px">' + (rec.length ? (rec.length === 1 ? "Nuovo record!" : rec.length + " nuovi record!") : "Fatto, ottimo lavoro") + '</h3>'
    + '<p class="sub">' + esc(s.nome) + ' · ' + dataLunga(s.data) + '</p></div>';
  h += '<div class="card tight">'
    + (s.durata ? '<div class="kv"><span>Durata</span><span>' + s.durata + ' min</span></div>' : '')
    + '<div class="kv"><span>Esercizi</span><span>' + s.esercizi.length + '</span></div>'
    + '<div class="kv"><span>Serie</span><span>' + serie + '</span></div>'
    + (volume ? '<div class="kv"><span>Kg sollevati in totale</span><span>' + Math.round(volume).toLocaleString("it-IT") + ' kg</span></div>' : '')
    + (s.durezza ? '<div class="kv"><span>Fatica</span><span>' + s.durezza + ' / 10</span></div>' : '')
    + '</div>';
  if (rec.length) {
    h += '<h2>Record battuti</h2><div class="card tight">' + rec.map(function (r) {
      return '<div class="kv"><span>🏆 ' + esc(r.nome) + '</span><span><b style="color:var(--green)">' + esc(r.ora + r.suf) + '</b> (prima ' + esc(r.prima + r.suf) + ')</span></div>';
    }).join("") + '</div>';
  } else {
    h += '<p class="sub" style="margin-bottom:12px">Nessun record oggi: è normale. La costanza conta più dei record.</p>';
  }
  h += '<button class="btn" data-go="oggi">Torna a Oggi</button>'
    + '<button class="btn ghost" data-act="apri-seduta" data-id="' + s.id + '">Vedi il dettaglio</button>';
  app.innerHTML = h;
}

function vistaSeduta() {
  var s = trovaSeduta(stato.param);
  if (!s) { vai("storico"); return; }
  titolo(s.nome);
  var h = '<div class="card tight"><div class="kv"><span>Data</span><span>' + dataLunga(s.data) + '</span></div>';
  if (s.colore && COLORE_CLASSE[s.colore]) h += '<div class="kv"><span>Giornata</span><span><span class="pill ' + COLORE_CLASSE[s.colore] + '">' + COLORE_NOME[s.colore] + '</span></span></div>';
  if (s.settimana) h += '<div class="kv"><span>Settimana del programma</span><span>' + s.settimana + '</span></div>';
  if (s.durata) h += '<div class="kv"><span>Durata</span><span>' + s.durata + ' min</span></div>';
  if (s.durezza) h += '<div class="kv"><span>Fatica</span><span>' + s.durezza + ' / 10</span></div>';
  h += '</div>';
  if (s.nota) h += '<div class="card"><h3>Note</h3><p class="sub" style="white-space:pre-wrap">' + esc(s.nota) + '</p></div>';
  if (s.colore === "red-day") h += '<div class="card"><p class="sub">Giornata rossa: niente pesi, cyclette leggera e mobilità.</p></div>';
  if (s.esercizi.length) {
    h += '<div class="card tight">';
    s.esercizi.forEach(function (ex) {
      var eRec = (s.record || []).some(function (r) { return chiaveNome(r) === chiaveNome(ex.nome); });
      h += '<div class="kv" style="display:block"><b>' + esc(ex.nome) + (eRec ? ' 🏆' : '') + '</b><div class="sub">' + esc(testoSerie(ex)) + '</div></div>';
    });
    h += '</div>';
  }
  if (stato.ospite) { app.innerHTML = h; return; } // sola lettura: niente pulsanti
  if (s.colore !== "red-day") {
    h += '<button class="btn" data-act="rifai-seduta" data-id="' + s.id + '">Rifai questo allenamento oggi</button>'
      + '<button class="btn ghost" data-act="modifica-seduta" data-id="' + s.id + '">Modifica</button>';
  }
  h += '<button class="btn danger" data-act="elimina-seduta" data-id="' + s.id + '">Elimina</button>';
  app.innerHTML = h;
}

/* ---------- PROGRESSI ---------- */
// per ogni allenamento: la serie migliore di quell'esercizio
function serieStorica(nome) {
  var k = chiaveNome(nome), out = [];
  D.sedute.slice().sort(function (a, b) { return -ordinaSedute(a, b); }).forEach(function (s) {
    s.esercizi.forEach(function (ex) {
      if (chiaveNome(ex.nome) !== k || !ex.serie.length) return;
      var top = null, volume = 0;
      ex.serie.forEach(function (x) {
        volume += (x.kg || 0) * (x.rip || 0);
        if (!top || (x.kg || 0) > (top.kg || 0) || ((x.kg || 0) === (top.kg || 0) && (x.rip || 0) > (top.rip || 0))) top = x;
      });
      out.push({ data: s.data, id: s.id, top: top, volume: volume, unita: ex.unita, serie: ex.serie.length, gialla: s.colore === "amber" });
    });
  });
  return out;
}

function vistaProgressi() {
  titolo("Progressi");

  // peso e misure
  var ms = misureOrdinate().filter(function (m) { return m.peso; });
  var hm = '<div class="card tight"><button class="item" data-act="apri-misure"><span><b>Peso e misure</b><br><span class="sub">';
  if (ms.length) {
    var ult = ms[ms.length - 1], dif = Math.round((ult.peso - ms[0].peso) * 10) / 10;
    hm += 'ultimo: ' + esc(ult.peso) + ' kg (' + dataBreve(ult.data) + ')' + (ms.length > 1 ? ' · ' + (dif > 0 ? "+" : "") + dif + ' kg dall\'inizio' : '');
  } else hm += D.misure.length ? D.misure.length + ' rilevazioni' : 'segna il peso e le misure nel tempo';
  hm += '</span></span><span class="r chev"></span></button></div>';

  if (!D.sedute.length) { app.innerHTML = hm + '<div class="card"><div class="empty">I progressi degli esercizi compaiono dopo il primo allenamento salvato.</div></div>'; return; }

  // allenamenti nelle ultime 8 settimane
  var lun = inizioSettimana(oggi()), conteggi = [];
  for (var w = 7; w >= 0; w--) {
    var d = dataDa(lun); d.setDate(d.getDate() - 7 * w);
    var da = isoDi(d), a = new Date(d); a.setDate(a.getDate() + 7);
    var aIso = isoDi(a);
    conteggi.push({ etichetta: dataBreve(da), n: D.sedute.filter(function (s) { return s.data >= da && s.data < aIso && s.colore !== "red-day"; }).length });
  }
  var h = hm + '<div class="card"><h3>Allenamenti a settimana</h3><p class="sub">ultime 8 settimane</p>' + barre(conteggi) + '</div>';

  // elenco esercizi
  var mappa = {};
  D.sedute.forEach(function (s) {
    s.esercizi.forEach(function (ex) {
      var k = chiaveNome(ex.nome);
      if (!mappa[k]) mappa[k] = { nome: ex.nome.trim(), volte: 0, ultima: "" };
      mappa[k].volte++;
      if (s.data > mappa[k].ultima) mappa[k].ultima = s.data;
    });
  });
  var lista = Object.keys(mappa).map(function (k) { return mappa[k]; }).sort(function (a, b) { return a.ultima < b.ultima ? 1 : -1; });
  h += '<h2>Esercizi</h2><div class="card tight">';
  if (!lista.length) h += '<div class="empty">Nessun esercizio registrato.</div>';
  lista.forEach(function (e) {
    h += '<button class="item" data-act="apri-esercizio" data-nome="' + esc(e.nome) + '"><span><b>' + esc(e.nome) + '</b><br><span class="sub">' + e.volte + (e.volte === 1 ? " volta" : " volte") + ' · ultima ' + dataBreve(e.ultima) + '</span></span><span class="r chev"></span></button>';
  });
  h += '</div>';
  app.innerHTML = h;
}

function barre(dati) {
  var W = 320, H = 120, max = Math.max(1, Math.max.apply(null, dati.map(function (d) { return d.n; })));
  var bw = W / dati.length, s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + (H + 18) + '" role="img" aria-label="Allenamenti per settimana">';
  s += '<line class="ax" x1="0" y1="' + H + '" x2="' + W + '" y2="' + H + '"/>';
  dati.forEach(function (d, i) {
    var bh = d.n / max * (H - 18), x = i * bw + bw * 0.2;
    if (d.n) s += '<rect class="pt" x="' + x + '" y="' + (H - bh) + '" width="' + (bw * 0.6) + '" height="' + bh + '" rx="3"/>';
    s += '<text x="' + (x + bw * 0.3) + '" y="' + (H - bh - 4) + '" text-anchor="middle">' + d.n + '</text>';
    if (i % 2 === 1 || dati.length <= 4) s += '<text x="' + (x + bw * 0.3) + '" y="' + (H + 14) + '" text-anchor="middle">' + d.etichetta + '</text>';
  });
  return s + '</svg>';
}

function linea(punti, suffisso) {
  var W = 320, H = 140, pad = 26;
  var vals = punti.map(function (p) { return p.v; });
  var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
  if (min === max) { min = min - 1; max = max + 1; }
  function X(i) { return punti.length === 1 ? W / 2 : pad + i * (W - 2 * pad) / (punti.length - 1); }
  function Y(v) { return 26 + (1 - (v - min) / (max - min)) * (H - 38); }
  var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + (H + 18) + '" role="img" aria-label="Andamento">';
  s += '<line class="ax" x1="0" y1="' + H + '" x2="' + W + '" y2="' + H + '"/>';
  s += '<polyline class="ln" points="' + punti.map(function (p, i) { return X(i) + "," + Y(p.v); }).join(" ") + '"/>';
  punti.forEach(function (p, i) { s += '<circle class="pt' + (p.gialla ? ' gialla' : '') + '" cx="' + X(i) + '" cy="' + Y(p.v) + '" r="' + (p.gialla ? 5 : 3.5) + '"/>'; });
  var ultimo = punti.length - 1;
  s += '<text x="' + X(0) + '" y="' + (H + 14) + '" text-anchor="start">' + dataBreve(punti[0].data) + '</text>';
  if (ultimo > 0) s += '<text x="' + X(ultimo) + '" y="' + (H + 14) + '" text-anchor="end">' + dataBreve(punti[ultimo].data) + '</text>';
  s += '<text x="' + X(ultimo) + '" y="' + (Y(punti[ultimo].v) - 8) + '" text-anchor="end">' + esc(punti[ultimo].v + suffisso) + '</text>';
  return s + '</svg>';
}

function vistaEsercizio() {
  var nome = stato.param;
  titolo(nome);
  var st = serieStorica(nome);
  if (!st.length) { vai("progressi"); return; }
  var conPeso = st.some(function (x) { return x.top.kg; });
  var unita = st[st.length - 1].unita;
  var suf = conPeso ? " kg" : unita === "sec" ? " s" : unita === "min" ? " min" : " rip";
  var punti = st.map(function (x) { return { data: x.data, v: conPeso ? (x.top.kg || 0) : (x.top.rip || 0), gialla: x.gialla }; });

  var h = '<div class="card"><h3>' + (conPeso ? "Peso migliore" : unita === "sec" || unita === "min" ? "Durata migliore" : "Ripetizioni migliori") + '</h3>'
    + '<p class="sub">per ogni allenamento</p>' + linea(punti, suf)
    + (punti.some(function (x) { return x.gialla; }) ? '<p class="sub"><span style="color:var(--amber)">●</span> pallino giallo = giornata gialla, carico ridotto apposta.</p>' : '')
    + '</div>';

  var primo = punti[0].v, ultimo = punti[punti.length - 1].v, diff = Math.round((ultimo - primo) * 10) / 10;
  var record = Math.max.apply(null, punti.map(function (p) { return p.v; }));
  h += '<div class="card tight"><div class="kv"><span>Record</span><span>' + record + suf + '</span></div>'
    + '<div class="kv"><span>Dalla prima volta</span><span style="color:' + (diff > 0 ? "var(--green)" : "var(--muted)") + '">' + (diff > 0 ? "+" : "") + diff + suf + '</span></div>'
    + '<div class="kv"><span>Volte registrato</span><span>' + st.length + '</span></div></div>';

  h += '<h2>Storico</h2><div class="card tight"><table><thead><tr><th>Data</th><th>Serie migliore</th><th class="num">Serie</th>' + (conPeso ? '<th class="num">Volume</th>' : '') + '</tr></thead><tbody>';
  st.slice().reverse().forEach(function (x) {
    h += '<tr><td>' + dataBreve(x.data) + '</td><td>' + esc(testoUnaSerie(x.top, x.unita)) + '</td><td class="num">' + x.serie + '</td>'
      + (conPeso ? '<td class="num">' + Math.round(x.volume) + '</td>' : '') + '</tr>';
  });
  h += '</tbody></table></div>';
  if (conPeso) h += '<p class="sub">Volume = somma di kg × ripetizioni di tutte le serie.</p>';
  app.innerHTML = h;
}

/* ---------- PESO E MISURE ---------- */
var CAMPI_MISURE = [
  { k: "peso", nome: "Peso", u: "kg" }, { k: "vita", nome: "Vita", u: "cm" }, { k: "fianchi", nome: "Fianchi", u: "cm" },
  { k: "petto", nome: "Petto", u: "cm" }, { k: "braccio", nome: "Braccio", u: "cm" }, { k: "coscia", nome: "Coscia", u: "cm" }
];
function misureOrdinate() { return D.misure.slice().sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; }); }

function vistaMisure() {
  titolo("Peso e misure");
  var h = "";
  if (!stato.ospite) {
    h += '<div class="card"><h3>Nuova rilevazione</h3><p class="sub">Compila solo quello che vuoi. Meglio sempre alla stessa ora, per esempio al mattino.</p>'
      + '<label class="lab">Data</label><input type="date" id="m-data" value="' + oggi() + '"><div class="row">';
    CAMPI_MISURE.forEach(function (c) {
      h += '<div style="flex:1 1 30%;min-width:90px"><label class="lab">' + c.nome + ' (' + c.u + ')</label><input type="text" inputmode="decimal" id="m-' + c.k + '"></div>';
    });
    h += '</div><div class="mt"></div><button class="btn" data-act="misura-salva">Salva</button></div>';
  }

  var lista = misureOrdinate();
  if (!lista.length) { app.innerHTML = h + '<div class="card"><div class="empty">Nessuna rilevazione ancora.</div></div>'; return; }

  var campo = CAMPI_MISURE.filter(function (c) { return c.k === stato.misuraGrafico; })[0] || CAMPI_MISURE[0];
  var punti = lista.filter(function (m) { return m[campo.k]; }).map(function (m) { return { data: m.data, v: m[campo.k] }; });
  h += '<div class="card"><select id="m-grafico">' + CAMPI_MISURE.map(function (c) {
    return '<option value="' + c.k + '"' + (c.k === campo.k ? " selected" : "") + '>' + c.nome + '</option>';
  }).join("") + '</select><div class="mt"></div>'
    + (punti.length ? linea(punti, " " + campo.u) : '<div class="empty">Nessun valore di ' + campo.nome.toLowerCase() + ' registrato.</div>') + '</div>';

  h += '<h2>Rilevazioni</h2><div class="card tight">';
  lista.slice().reverse().forEach(function (m) {
    var parti = CAMPI_MISURE.filter(function (c) { return m[c.k]; }).map(function (c) { return c.nome.toLowerCase() + " " + m[c.k] + " " + c.u; });
    h += '<div class="kv"><span><b>' + dataBreve(m.data) + '</b><br><span class="sub">' + esc(parti.join(" · ")) + '</span></span>'
      + (stato.ospite ? '' : '<span><button class="x" data-act="misura-elimina" data-id="' + m.id + '" aria-label="Elimina">×</button></span>') + '</div>';
  });
  h += '</div>';
  app.innerHTML = h;
}

/* ---------- PROGRAMMI PRONTI ---------- */
function vistaProgrammi() {
  titolo("Programmi pronti");
  var h = '<p class="sub" style="margin-bottom:12px">Aggiungili alle tue schede con un tocco. Poi puoi modificarli come vuoi.</p>';
  PROGRAMMI_PRONTI.forEach(function (p) {
    h += '<div class="card"><h3>' + esc(p.nome) + ' <span class="pill p-green">' + esc(p.livello) + '</span></h3>'
      + '<p class="sub" style="margin-top:6px">' + esc(p.descrizione) + '</p>'
      + '<details class="schema"><summary>Vedi gli esercizi</summary><div class="cap">'
      + p.schede.map(function (s) {
          return '<b style="color:var(--ink)">' + esc(s.nome) + '</b><ul>' + s.esercizi.map(function (e) {
            return '<li>' + esc(e.nome) + ' — ' + e.serie + ' × ' + esc(e.rip) + '</li>';
          }).join("") + '</ul>';
        }).join("")
      + '</div></details><div class="mt"></div>'
      + '<button class="btn ghost" data-act="aggiungi-programma" data-id="' + p.id + '">Aggiungi ' + p.schede.length + (p.schede.length === 1 ? " scheda" : " schede") + '</button></div>';
  });
  app.innerHTML = h;
}

/* ---------- SCHEDE ---------- */
function trovaScheda(id) { for (var i = 0; i < D.schede.length; i++) if (D.schede[i].id === id) return D.schede[i]; return null; }

function vistaSchede() {
  titolo("Schede");
  var h = '<p class="sub" style="margin-bottom:12px">Una scheda è un allenamento già pronto: lo apri e trovi gli esercizi da compilare.</p>';
  h += '<div class="card tight">';
  if (!D.schede.length) h += '<div class="empty">Nessuna scheda.</div>';
  D.schede.forEach(function (s) {
    h += '<button class="item" data-act="apri-scheda" data-id="' + s.id + '"><span><b>' + esc(s.nome) + '</b>' + (s.programma ? ' <span class="pill p-green">programma</span>' : '')
      + '<br><span class="sub">' + s.esercizi.length + ' esercizi' + (s.nota ? ' · ' + esc(s.nota) : '') + '</span></span><span class="r chev"></span></button>';
  });
  h += '</div>';
  if (!stato.ospite) h += '<button class="btn" data-act="nuova-scheda">Nuova scheda</button><button class="btn ghost" data-go="programmi">Programmi pronti</button>';
  app.innerHTML = h;
}

function vistaScheda() {
  var s = stato.modifica;
  if (!s) { vai("schede"); return; }
  titolo(s.id ? "Modifica scheda" : "Nuova scheda");
  var h = '<div class="card"><label class="lab" style="margin-top:0">Nome</label><input type="text" data-sc="nome" value="' + esc(s.nome) + '" placeholder="Es. Petto e tricipiti">'
    + '<label class="lab">Descrizione</label><input type="text" data-sc="nota" value="' + esc(s.nota) + '" placeholder="Facoltativa"></div>';
  h += '<h2>Esercizi</h2>';
  s.esercizi.forEach(function (ex, i) {
    h += '<div class="card"><div class="exhead"><b>' + (i + 1) + '.</b><span>'
      + (i > 0 ? '<button class="x" data-act="sc-su" data-i="' + i + '" aria-label="Sposta su">↑</button>' : '')
      + (i < s.esercizi.length - 1 ? '<button class="x" data-act="sc-giu" data-i="' + i + '" aria-label="Sposta giù">↓</button>' : '')
      + '<button class="x" data-act="sc-togli" data-i="' + i + '" aria-label="Togli">×</button></span></div>'
      + '<input type="text" list="lista-ex" data-sce="nome" data-i="' + i + '" value="' + esc(ex.nome) + '" placeholder="Nome esercizio">'
      + '<div class="row mt"><div style="flex:1"><label class="lab" style="margin-top:0">Serie</label><input type="text" inputmode="numeric" data-sce="serie" data-i="' + i + '" value="' + esc(ex.serie) + '"></div>'
      + '<div style="flex:2"><label class="lab" style="margin-top:0">Ripetizioni / durata</label><input type="text" data-sce="rip" data-i="' + i + '" value="' + esc(ex.rip) + '" placeholder="es. 8-10"></div></div>'
      + '<div class="row"><div style="flex:1"><label class="lab">Recupero</label><input type="text" data-sce="recupero" data-i="' + i + '" value="' + esc(ex.recupero || "") + '" placeholder="es. 90 s"></div>'
      + '<div style="flex:1"><label class="lab">Tipo</label><select data-sce="unita" data-i="' + i + '">'
      + ["kg", "corpo", "sec", "min"].map(function (u) { return '<option value="' + u + '"' + ((ex.unita || "kg") === u ? " selected" : "") + '>' + ETICHETTA_UNITA[u] + '</option>'; }).join("")
      + '</select></div></div>'
      + '<label class="lab">Nota</label><input type="text" data-sce="nota" data-i="' + i + '" value="' + esc(ex.nota || "") + '" placeholder="Facoltativa"></div>';
  });
  h += '<datalist id="lista-ex">' + tuttiGliEsercizi().map(function (n) { return '<option value="' + esc(n) + '">'; }).join("") + '</datalist>';
  h += '<button class="btn ghost" data-act="sc-aggiungi">+ Aggiungi esercizio</button>'
    + '<div class="mt"></div><button class="btn" data-act="sc-salva">Salva scheda</button>'
    + '<button class="btn ghost" data-act="sc-annulla">Annulla</button>'
    + (s.id ? '<button class="btn danger" data-act="sc-elimina">Elimina scheda</button>' : '');
  app.innerHTML = h;
}

/* ---------- ALTRO ---------- */
function vistaAltro() {
  titolo("Altro");
  var P = D.programma, h = "";
  if (stato.ospite) {
    app.innerHTML = '<div class="card"><h3>Sola lettura</h3><p class="sub" style="margin:6px 0 12px">Stai guardando i dati di ' + esc(stato.ospite.nome) + '. Esci per tornare ai tuoi.</p>'
      + '<button class="btn" data-act="ospite-esci">Torna ai miei dati</button></div>';
    return;
  }

  h += '<div class="card"><h3>Programma 8 settimane</h3>';
  if (P.attivo) {
    var opz = '<option value="0">Automatica (ora ' + settimanaAutomatica() + ')</option>';
    for (var i = 1; i <= 8; i++) opz += '<option value="' + i + '"' + (P.settimanaManuale === i ? " selected" : "") + '>Settimana ' + i + '</option>';
    h += '<p class="sub" style="margin:6px 0 4px">Attivo. Le sedute A, B, C, D sono nelle schede.</p>'
      + '<label class="lab">Data di inizio</label><input type="date" id="prog-inizio" value="' + esc(P.inizio || oggi()) + '">'
      + '<label class="lab">Settimana</label><select id="prog-settimana">' + opz + '</select>'
      + '<div class="mt"></div><button class="btn ghost" data-go="regole">Regole e schemi degli esercizi</button>'
      + '<button class="btn ghost" data-act="disattiva-programma">Disattiva il programma</button>';
  } else {
    h += '<p class="sub" style="margin:6px 0 12px">Sedute A/B/C/D con check-in giornaliero a semaforo (dolore, energia, sonno) che adatta le serie.</p>'
      + '<button class="btn ghost" data-act="attiva-programma">Attiva il programma</button>';
  }
  h += '</div>';

  h += '<div class="card"><h3>Aspetto</h3><div class="kv"><span>Testo più grande</span>'
    + '<span><button class="btn ' + (D.impostazioni.testoGrande ? "" : "ghost ") + 'sm" data-act="testo-grande">' + (D.impostazioni.testoGrande ? "Sì" : "No") + '</button></span></div></div>';

  h += '<div class="card"><h3>Backup</h3>'
    + '<p class="sub" style="margin:6px 0 12px">I dati stanno solo su questo telefono. Se disinstalli l\'app o cancelli i dati di Chrome si perdono. '
    + 'Ogni tanto salva un backup: è un file che finisce nei Download. Puoi mandarlo su WhatsApp o Drive per tenerlo al sicuro.</p>'
    + '<p class="sub" style="margin-bottom:12px"><b>Ultimo backup:</b> ' + (D.ultimoBackup ? dataLunga(isoDi(new Date(D.ultimoBackup))) : "mai") + '</p>'
    + '<button class="btn" data-act="esporta">Salva backup</button>'
    + '<button class="btn ghost" data-act="importa">Ripristina da un backup</button>'
    + '<input type="file" id="file-backup" accept="application/json,.json" hidden></div>';

  h += '<div class="card"><h3>Guarda i dati di un\'altra persona</h3>'
    + '<p class="sub" style="margin:6px 0 12px">Apri il file di backup che ti ha mandato (per esempio su WhatsApp) per vedere i suoi allenamenti e progressi. '
    + 'È solo in lettura: i tuoi dati non vengono toccati.</p>'
    + '<button class="btn ghost" data-act="ospite-apri">Apri un backup da guardare</button>'
    + '<input type="file" id="file-ospite" accept="application/json,.json" hidden></div>';

  h += '<div class="card tight"><div class="kv"><span>Allenamenti salvati</span><span>' + contaAllenamenti() + '</span></div>'
    + '<div class="kv"><span>Schede</span><span>' + D.schede.length + '</span></div>'
    + '<div class="kv"><span>Versione app</span><span>' + VERSIONE_APP + '</span></div></div>';

  h += '<div class="card"><h3>Ricomincia da zero</h3><p class="sub" style="margin:6px 0 12px">Cancella tutto ciò che è salvato su questo telefono. Non si torna indietro.</p>'
    + '<button class="btn danger" data-act="reset">Cancella tutto</button></div>';
  app.innerHTML = h;
}

function vistaRegole() {
  titolo("Regole");
  var h = '<div class="card"><h3>Le sei regole</h3><ul>' + PROGRAMMA.regole.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + '</ul></div>';
  h += '<div class="card"><h3>Il semaforo</h3>'
    + '<div class="kv"><span><span class="pill p-green">Verde</span> dolore 0-3, energia 5+</span><span>seduta completa</span></div>'
    + '<div class="kv"><span><span class="pill p-amber">Giallo</span> dolore 4-6, energia sotto 5 o sonno 4 o meno</span><span>una serie in meno, -20%</span></div>'
    + '<div class="kv"><span><span class="pill p-red">Rosso</span> dolore 7+</span><span>niente pesi</span></div>'
    + '<div class="note">Non si salta la seduta: si cambia la seduta.</div></div>';
  h += '<div class="card"><h3>Ci si ferma subito se</h3><ul>' + PROGRAMMA.stop.map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + '</ul>'
    + '<div class="note">Il muscolo che fa male al tatto ma si muove bene è normale. L\'articolazione che fa male a riposo e si muove peggio non lo è: chiama il medico.</div></div>';
  h += '<div class="card"><h3>Gli schemi</h3><p class="sub">I movimenti in cui la posizione sbagliata fa danno.</p>'
    + Object.keys(PROGRAMMA.figure).map(function (k) { return figura(k); }).join("") + '</div>';
  h += '<div class="card tight">' + Object.keys(PROGRAMMA.settimane).map(function (k) {
    return '<div class="kv"><span><b>' + k + '</b></span><span style="text-align:left;flex:1;margin-left:10px">' + esc(PROGRAMMA.settimane[k]) + '</span></div>';
  }).join("") + '</div>';
  app.innerHTML = h;
}

/* =========================================================
   5. AZIONI
   ========================================================= */
var AZIONI = {
  "avvio-programma": function () { D.avviato = true; attivaProgramma(); salva(); vai("oggi"); },
  "avvio-libero": function () { D.avviato = true; salva(); vai("oggi"); },

  "salva-checkin": function () {
    var c = leggiCursori(); c.data = oggi();
    D.programma.checkin = D.programma.checkin.filter(function (x) { return x.data !== c.data; });
    D.programma.checkin.push(c);
    salva(); vai("oggi");
  },
  "segna-rossa": function () {
    D.sedute.push({ id: uid(), creata: Date.now(), data: oggi(), nome: "Giornata rossa", schedaId: null, programma: "RED", colore: "red-day", settimana: settimanaCorrente(), durezza: 0, nota: "", esercizi: [] });
    salva(); avviso("Giornata rossa segnata."); vai("oggi");
  },

  "inizia-scheda": function (el) {
    var sch = trovaScheda(el.getAttribute("data-id"));
    if (!sch) return;
    if (!okGiornoRosso(sch)) return;
    if (D.bozza && !confirm("C'è già un allenamento in corso. Vuoi scartarlo e iniziarne un altro?")) return;
    D.bozza = nuovaBozza(sch);
    salva(); vai("allena");
  },
  "inizia-vuoto": function () {
    if (D.bozza && !confirm("C'è già un allenamento in corso. Vuoi scartarlo e iniziarne un altro?")) return;
    D.bozza = nuovaBozza(null); salva(); vai("allena");
  },
  "aggiungi-serie": function (el) {
    var ex = D.bozza.esercizi[+el.getAttribute("data-i")];
    var ult = ex.serie[ex.serie.length - 1];
    ex.serie.push({ kg: ult ? ult.kg : "", rip: "" });
    salva(); disegna();
  },
  "togli-serie": function (el) {
    var ex = D.bozza.esercizi[+el.getAttribute("data-i")];
    if (ex.serie.length > 1) ex.serie.pop();
    salva(); disegna();
  },
  "togli-esercizio": function (el) {
    var i = +el.getAttribute("data-i");
    if (!confirm("Togliere \"" + D.bozza.esercizi[i].nome + "\" da questo allenamento?")) return;
    D.bozza.esercizi.splice(i, 1); salva(); disegna();
  },
  "aggiungi-esercizio": function () {
    var nome = document.getElementById("nuovo-ex").value.trim();
    if (!nome) { avviso("Scrivi il nome dell'esercizio."); return; }
    var scelta = document.getElementById("nuovo-unita").value;
    D.bozza.esercizi.push({ nome: nome, unita: scelta, recupero: recuperoConosciuto(nome), obiettivo: "", nota: "", fig: null, serie: [{ kg: "", rip: "" }] });
    salva(); disegna();
    window.scrollTo(0, document.body.scrollHeight);
  },
  "salva-allenamento": function () {
    var b = D.bozza, esercizi = [];
    if (b.data && !RE_DATA.test(b.data)) { avviso("La data non è valida: controllala in alto."); window.scrollTo(0, 0); return; }
    b.esercizi.forEach(function (ex) {
      var serie = [];
      ex.serie.forEach(function (x, k) {
        var kg = numero(x.kg), rip = numero(x.rip);
        // peso lasciato in grigio ma ripetizioni scritte: vale il peso in grigio
        if (kg === null && rip !== null && ex.unita === "kg" && ex.kgGrigio && ex.kgGrigio[k]) kg = numero(ex.kgGrigio[k]);
        if (kg !== null || rip !== null) serie.push({ kg: kg || 0, rip: rip || 0 });
      });
      if (serie.length) esercizi.push({ nome: ex.nome.trim(), unita: ex.unita, serie: serie });
    });
    if (!esercizi.length && !confirm("Non hai scritto nessuna serie. Salvare lo stesso?")) return;
    var s = { id: b.modificaId || b.id, creata: b.creata || Date.now(), data: b.data || oggi(), nome: b.nome, schedaId: b.schedaId, programma: b.programma,
      colore: b.colore, settimana: b.settimana, durezza: b.durezza, nota: b.nota, esercizi: esercizi, durata: b.durata || null, record: [] };
    if (!b.modificaId && b.inizio && s.data === oggi()) { // durata solo se l'allenamento è di oggi
      var min = Math.round((Date.now() - b.inizio) / 60000);
      if (min >= 1 && min <= 300) s.durata = min;
    }
    var nuoviRecord = calcolaRecord(s);
    var esiste = D.sedute.some(function (x) { return x.id === s.id; });
    if (esiste) D.sedute = D.sedute.map(function (x) { return x.id === s.id ? s : x; });
    else D.sedute.push(s); // anche se l'originale era stato eliminato nel frattempo
    ricalcolaRecord();
    if (D.programma.attivo && b.programma && !D.programma.inizio) D.programma.inizio = s.data;
    D.bozza = null;
    salva();
    if (b.modificaId) { avviso("Modifiche salvate."); vai("seduta", s.id); }
    else vai("riepilogo", { id: s.id, record: nuoviRecord });
  },
  "annulla-allenamento": function () {
    var b = D.bozza;
    if (!b.modificaId && !confirm("Scartare questo allenamento? Quello che hai scritto andrà perso.")) return;
    D.bozza = null; salva();
    if (b.modificaId) vai("seduta", b.modificaId); else vai("oggi");
  },

  "apri-seduta": function (el) { vai("seduta", el.getAttribute("data-id")); },
  "rifai-seduta": function (el) {
    if (D.bozza && !confirm("C'è già un allenamento in corso. Vuoi scartarlo?")) return;
    var s = trovaSeduta(el.getAttribute("data-id"));
    if (!s) { vai("storico"); return; }
    // se viene da una scheda che esiste ancora, si riparte dalla scheda (programma incluso)
    var sch = s.schedaId && trovaScheda(s.schedaId);
    if (sch && !okGiornoRosso(sch)) return;
    if (sch) { D.bozza = nuovaBozza(sch); salva(); vai("allena"); return; }
    var b = nuovaBozza(null);
    b.nome = s.nome;
    b.esercizi = s.esercizi.map(function (ex) {
      return { nome: ex.nome, unita: ex.unita, obiettivo: "", nota: "", fig: null, serie: ex.serie.map(function () { return { kg: "", rip: "" }; }) };
    });
    D.bozza = b; salva(); vai("allena");
  },
  "modifica-seduta": function (el) {
    if (D.bozza && !confirm("C'è già un allenamento in corso. Vuoi scartarlo?")) return;
    var orig = trovaSeduta(el.getAttribute("data-id"));
    if (!orig) { vai("storico"); return; }
    var s = copia(orig);
    s.modificaId = s.id;
    s.esercizi = s.esercizi.map(function (ex) {
      return { nome: ex.nome, unita: ex.unita, obiettivo: "", nota: "", fig: null, serie: ex.serie.map(function (x) { return { kg: x.kg ? String(x.kg) : "", rip: String(x.rip || 0) }; }) };
    });
    D.bozza = s; salva(); vai("allena");
  },
  "elimina-seduta": function (el) {
    if (!confirm("Eliminare questo allenamento?")) return;
    var id = el.getAttribute("data-id");
    D.sedute = D.sedute.filter(function (s) { return s.id !== id; });
    ricalcolaRecord();
    salva(); vai("storico");
  },

  "apri-esercizio": function (el) { vai("esercizio", el.getAttribute("data-nome")); },

  "apri-scheda": function (el) { stato.modifica = copia(trovaScheda(el.getAttribute("data-id"))); vai("scheda"); },
  "nuova-scheda": function () {
    stato.modifica = { id: null, nome: "", nota: "", programma: null, esercizi: [{ nome: "", serie: 3, rip: "8-12", recupero: "", unita: "kg", nota: "" }] };
    vai("scheda");
  },
  "sc-aggiungi": function () { stato.modifica.esercizi.push({ nome: "", serie: 3, rip: "8-12", recupero: "", unita: "kg", nota: "" }); disegna(); },
  "sc-togli": function (el) { stato.modifica.esercizi.splice(+el.getAttribute("data-i"), 1); disegna(); },
  "sc-su": function (el) { sposta(stato.modifica.esercizi, +el.getAttribute("data-i"), -1); disegna(); },
  "sc-giu": function (el) { sposta(stato.modifica.esercizi, +el.getAttribute("data-i"), 1); disegna(); },
  "sc-salva": function () {
    var s = stato.modifica;
    s.nome = s.nome.trim();
    if (!s.nome) { avviso("Dai un nome alla scheda."); return; }
    s.esercizi = s.esercizi.filter(function (e) { return e.nome.trim(); }).map(function (e) {
      e.nome = e.nome.trim(); e.serie = Math.max(1, Math.round(numero(e.serie) || 1)); return e;
    });
    if (s.id) D.schede = D.schede.map(function (x) { return x.id === s.id ? s : x; });
    else { s.id = uid(); D.schede.push(s); }
    stato.modifica = null; salva(); avviso("Scheda salvata."); vai("schede");
  },
  "sc-annulla": function () { stato.modifica = null; vai("schede"); },
  "sc-elimina": function () {
    if (!confirm("Eliminare la scheda \"" + stato.modifica.nome + "\"? Gli allenamenti già fatti restano nello storico.")) return;
    var id = stato.modifica.id;
    D.schede = D.schede.filter(function (x) { return x.id !== id; });
    stato.modifica = null; salva(); vai("schede");
  },

  "attiva-programma": function () { D.avviato = true; attivaProgramma(); salva(); avviso("Programma attivato."); vai("oggi"); },
  "disattiva-programma": function () {
    if (!confirm("Disattivare il programma? Le schede A-D e lo storico restano.")) return;
    D.programma.attivo = false; salva(); disegna();
  },
  /* timer di recupero */
  "timer-avvia": function (el) { avviaTimer(+el.getAttribute("data-sec") || 90); },
  "timer-piu": function () { timer.fine += 15000; tickTimer(); },
  "timer-stop": function () { fermaTimer(); },

  /* calendario */
  "storico-modo": function (el) { stato.storicoModo = el.getAttribute("data-m"); disegna(); },
  "cal-mese": function (el) {
    var mese = stato.mese || oggi().slice(0, 7);
    var d = new Date(+mese.slice(0, 4), +mese.slice(5, 7) - 1 + (+el.getAttribute("data-dir")), 1, 12);
    stato.mese = isoDi(d).slice(0, 7); disegna();
  },
  "cal-giorno": function (el) { var d = el.getAttribute("data-d"); stato.giorno = stato.giorno === d ? null : d; disegna(); },

  /* peso e misure */
  "apri-misure": function () { vai("misure"); },
  "misura-salva": function () {
    var data = document.getElementById("m-data").value || oggi(), nuova = { data: data }, qualcosa = false;
    if (!RE_DATA.test(data)) { avviso("La data non è valida."); return; }
    CAMPI_MISURE.forEach(function (c) {
      var v = numero(document.getElementById("m-" + c.k).value);
      if (v !== null && v > 0) { nuova[c.k] = v; qualcosa = true; }
    });
    if (!qualcosa) { avviso("Scrivi almeno un valore."); return; }
    var stessa = D.misure.filter(function (m) { return m.data === data; })[0];
    if (stessa) { for (var k in nuova) stessa[k] = nuova[k]; } // stesso giorno: si aggiorna
    else { nuova.id = uid(); D.misure.push(nuova); }
    salva(); avviso("Misure salvate."); disegna();
  },
  "misura-elimina": function (el) {
    if (!confirm("Eliminare questa rilevazione?")) return;
    var id = el.getAttribute("data-id");
    D.misure = D.misure.filter(function (m) { return m.id !== id; });
    salva(); disegna();
  },

  /* programmi pronti */
  "aggiungi-programma": function (el) {
    var p = PROGRAMMI_PRONTI.filter(function (x) { return x.id === el.getAttribute("data-id"); })[0];
    if (!p) return;
    var esistenti = D.schede.map(function (s) { return chiaveNome(s.nome); });
    var doppie = p.schede.filter(function (s) { return esistenti.indexOf(chiaveNome(s.nome)) > -1; });
    if (doppie.length && !confirm("Hai già una scheda con lo stesso nome (" + doppie[0].nome + "). Aggiungere lo stesso?")) return;
    p.schede.forEach(function (s) {
      var n = copia(s); n.id = uid(); n.nota = p.nome; n.programma = null; D.schede.push(n);
    });
    salva(); avviso("Aggiunto: " + p.nome + "."); vai("schede");
  },

  /* dati di un'altra persona, sola lettura */
  "ospite-apri": function () { document.getElementById("file-ospite").click(); },
  "ospite-esci": function () {
    D = datiVeri; datiVeri = null; stato.ospite = null; stato.giorno = null;
    avviso("Sei tornato ai tuoi dati."); vai("oggi");
  },

  "esporta": esporta,
  "backup-dopo": function () { D.backupRimandato = Date.now() + 3 * 86400000; salva(); disegna(); },
  "testo-grande": function () { D.impostazioni.testoGrande = !D.impostazioni.testoGrande; salva(); disegna(); },
  "importa": function () { document.getElementById("file-backup").click(); },
  "ricomincia-comunque": function () {
    if (!confirm("Ricominciare da zero? I vecchi dati restano solo nella copia di sicurezza interna.")) return;
    caricamentoFallito = false; D = datiVuoti(); salva(); vai("oggi");
  },
  "reset": function () {
    if (!confirm("Cancellare davvero tutti i dati su questo telefono?")) return;
    if (!confirm("Sicuro? Non si potrà recuperare nulla se non hai un backup.")) return;
    caricamentoFallito = false; D = datiVuoti(); salva(); vai("oggi");
  }
};

/* ---------- timer di recupero ----------
   Si basa sull'orario di fine, non su un conto alla rovescia: così resta preciso
   anche se il telefono mette l'app in pausa per qualche secondo. */
var timer = { fine: 0, id: null, audio: null };

function avviaTimer(sec) {
  timer.fine = Date.now() + sec * 1000;
  try { // l'audio va preparato durante un tocco, altrimenti Chrome lo blocca
    if (!timer.audio) timer.audio = new (window.AudioContext || window.webkitAudioContext)();
    if (timer.audio.state === "suspended") timer.audio.resume();
  } catch (e) { timer.audio = null; }
  if (!timer.id) timer.id = setInterval(tickTimer, 250);
  document.body.classList.add("con-timer");
  tickTimer();
}
function tickTimer() {
  var resto = Math.ceil((timer.fine - Date.now()) / 1000);
  if (resto <= 0) { fermaTimer(); fineRecupero(); return; }
  document.getElementById("timer").hidden = false;
  document.getElementById("timer-testo").textContent = "Recupero " + mmss(resto);
}
function fermaTimer() {
  clearInterval(timer.id); timer.id = null;
  document.getElementById("timer").hidden = true;
  document.body.classList.remove("con-timer");
}
function fineRecupero() {
  if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 300]);
  try {
    var a = timer.audio;
    if (a) [0, 0.35].forEach(function (t) {
      var o = a.createOscillator(), g = a.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(a.destination);
      g.gain.setValueAtTime(0.25, a.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + t + 0.25);
      o.start(a.currentTime + t); o.stop(a.currentTime + t + 0.26);
    });
  } catch (e) { /* niente suono: resta la vibrazione */ }
  avviso("Recupero finito: prossima serie!");
}
document.addEventListener("visibilitychange", function () { if (!document.hidden && timer.id) tickTimer(); });

/* ---------- dati di un'altra persona ---------- */
var datiVeri = null; // i tuoi dati, messi da parte mentre guardi quelli di un altro

function apriOspite(file) {
  var r = new FileReader();
  r.onload = function () {
    try {
      var p = JSON.parse(r.result);
      if (!p || !Array.isArray(p.sedute)) throw new Error("formato");
      var altri = normalizza(p);
      var nome = (prompt("Di chi sono questi dati?", "Mamma") || "").trim() || "un'altra persona";
      datiVeri = D; D = altri; D.bozza = null;
      stato.ospite = { nome: nome }; stato.modifica = null; stato.giorno = null;
      fermaTimer();
      vai("oggi");
    } catch (e) { avviso("Questo file non è un backup valido."); }
  };
  r.readAsText(file);
}

// cosa si può toccare in sola lettura
var PERMESSI_OSPITE = ["apri-seduta", "apri-esercizio", "apri-misure", "storico-modo", "cal-mese", "cal-giorno", "ospite-esci", "timer-stop"];

// nel programma, nei giorni rossi la regola è "niente pesi": si chiede conferma
function okGiornoRosso(scheda) {
  if (!D.programma.attivo || !scheda || !scheda.programma || scheda.programma === "D") return true;
  if (coloreDi(checkinDiOggi()) !== "red") return true;
  return confirm("Oggi è una giornata rossa: la regola è niente pesi. Vuoi iniziare lo stesso?");
}

function sposta(arr, i, dir) {
  var j = i + dir; if (j < 0 || j >= arr.length) return;
  var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
}

function esporta() {
  var dati = copia(D); dati.ultimoBackup = Date.now(); dati.backupRimandato = 0;
  var testo = JSON.stringify(dati, null, 1);
  var nome = "allenamento-backup-" + oggi() + ".json";
  var blob = new Blob([testo], { type: "application/json" });
  // sui telefoni Android prova prima la condivisione (WhatsApp, Drive, email...)
  try {
    var file = new File([blob], nome, { type: "application/json" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: nome }).then(backupFatto).catch(function () { scarica(blob, nome); });
      return;
    }
  } catch (e) { /* si passa al download */ }
  scarica(blob, nome);
}
function scarica(blob, nome) {
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  avviso("Backup salvato nei Download: mandalo su WhatsApp o Drive.");
  backupFatto();
}
function backupFatto() {
  if (stato.ospite) return;
  D.ultimoBackup = Date.now(); D.backupRimandato = 0; salva();
  if (stato.vista === "oggi" || stato.vista === "altro") disegna();
}
function importa(file) {
  var r = new FileReader();
  r.onload = function () {
    try {
      var p = JSON.parse(r.result);
      if (!p || !Array.isArray(p.sedute) || !Array.isArray(p.schede)) throw new Error("formato");
      var nuovi = normalizza(p); // controllato PRIMA di toccare i dati attuali
      if (!nuovi.sedute.length && !nuovi.schede.length && !nuovi.misure.length) throw new Error("vuoto");
      var scartate = p.sedute.length - nuovi.sedute.length;
      if (!confirm("Il backup contiene " + nuovi.sedute.length + " allenamenti" + (scartate > 0 ? " (" + scartate + " illeggibili verranno saltati)" : "") + ". Sostituire i dati attuali?")) return;
      if (D.bozza && !caricamentoFallito) nuovi.bozza = D.bozza; // l'allenamento in corso non si perde
      caricamentoFallito = false;
      D = nuovi; D.avviato = true; salva(); avviso("Backup ripristinato."); vai("oggi");
    } catch (e) { avviso("Questo file non è un backup valido."); }
  };
  r.readAsText(file);
}

var timerAvviso = null;
function avviso(testo) {
  var t = document.querySelector(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
  t.textContent = testo; t.hidden = false;
  clearTimeout(timerAvviso);
  timerAvviso = setTimeout(function () { t.hidden = true; }, 2600);
}

/* --- un solo ascoltatore per tutti i tocchi --- */
document.addEventListener("click", function (ev) {
  var el = ev.target.closest("[data-act],[data-go]");
  if (!el) return;
  var go = el.getAttribute("data-go");
  if (go) {
    if (stato.ospite && (go === "checkin" || go === "allena" || go === "programmi")) { avviso("Sola lettura: esci per tornare ai tuoi dati."); return; }
    if (go === "schede") stato.modifica = null;
    vai(go); return;
  }
  var nomeAzione = el.getAttribute("data-act");
  if (stato.ospite && PERMESSI_OSPITE.indexOf(nomeAzione) < 0) { avviso("Sola lettura: esci per tornare ai tuoi dati."); return; }
  var f = AZIONI[nomeAzione];
  if (f) f(el);
});

/* --- quando si scrive in un campo --- */
document.addEventListener("input", function (ev) {
  var el = ev.target;
  if (el.hasAttribute("data-cursore")) {
    document.getElementById("val-" + el.getAttribute("data-cursore")).textContent = el.value;
    aggiornaVerdetto(); return;
  }
  if (el.hasAttribute("data-f") && D.bozza) { // kg o ripetizioni
    D.bozza.esercizi[+el.getAttribute("data-i")].serie[+el.getAttribute("data-s")][el.getAttribute("data-f")] = el.value;
    salva(); return;
  }
  if (el.hasAttribute("data-bozza") && D.bozza) {
    var campo = el.getAttribute("data-bozza");
    D.bozza[campo] = campo === "durezza" ? +el.value : el.value;
    if (campo === "durezza") document.getElementById("val-durezza").textContent = el.value;
    salva(); return;
  }
  if (el.hasAttribute("data-sc") && stato.modifica) { stato.modifica[el.getAttribute("data-sc")] = el.value; return; }
  if (el.hasAttribute("data-sce") && stato.modifica) {
    stato.modifica.esercizi[+el.getAttribute("data-i")][el.getAttribute("data-sce")] = el.value; return;
  }
});

document.addEventListener("change", function (ev) {
  var el = ev.target;
  if (el.id === "prog-inizio" && RE_DATA.test(el.value)) { D.programma.inizio = el.value; salva(); disegna(); }
  if (el.id === "prog-settimana") { D.programma.settimanaManuale = +el.value; salva(); disegna(); }
  if (el.id === "file-backup" && el.files[0]) { importa(el.files[0]); el.value = ""; }
  if (el.id === "file-ospite" && el.files[0]) { apriOspite(el.files[0]); el.value = ""; }
  if (el.id === "m-grafico") { stato.misuraGrafico = el.value; disegna(); }
  if (el.id === "nuovo-ex" && el.value) {
    var u = unitaConosciuta(el.value);
    if (u) document.getElementById("nuovo-unita").value = u;
  }
});

/* =========================================================
   AVVIO
   ========================================================= */
carica();
if (D.bozza) stato.vista = "oggi";
disegna();

// chiede a Chrome di non cancellare i dati quando il telefono è pieno
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});

// funzionamento offline
if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
  var cera = !!navigator.serviceWorker.controller, ricaricata = false;
  // all'apertura e ogni volta che l'app torna in primo piano, controlla se c'è una versione nuova
  navigator.serviceWorker.register("sw.js").then(function (reg) {
    reg.update().catch(function () {});
    setTimeout(function () { reg.update().catch(function () {}); }, 5000); // secondo controllo, se la rete era lenta
    document.addEventListener("visibilitychange", function () { if (!document.hidden) reg.update().catch(function () {}); });
  }).catch(function () {});
  navigator.serviceWorker.addEventListener("controllerchange", function () {
    if (cera && !ricaricata) { ricaricata = true; location.reload(); } // versione nuova installata
  });
}
