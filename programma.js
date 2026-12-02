/*
  PROGRAMMA 8 SETTIMANE
  Questo file contiene solo dati: le sedute A/B/C/D, cosa cambia ogni settimana,
  le regole e gli schemi disegnati. Per cambiare un esercizio basta modificare il testo qui.

  Campi di ogni esercizio:
    nome     - come appare nell'app (serve anche per lo storico: non cambiarlo a metà programma)
    serie    - numero di serie base
    rip      - ripetizioni o durata, solo testo
    recupero - solo testo
    unita    - "kg" (peso + ripetizioni), "corpo" (solo ripetizioni), "sec" o "min" (durata)
    core     - true se è l'esercizio di core (saltato nei giorni gialli)
    fig      - chiave di uno schema in PROGRAMMA.figure (facoltativo)
*/
var PROGRAMMA = {
  nome: "Programma 8 settimane",

  schede: [
    { programma: "A", nome: "Seduta A", nota: "gambe e spinta", esercizi: [
      { nome: "Pressa orizzontale", serie: 3, rip: "10-12", recupero: "120 s", unita: "kg",
        nota: "Se il ginocchio protesta, non scendere oltre i 90°." },
      { nome: "Chest press o panca inclinata 30°", serie: 3, rip: "8-12", recupero: "90 s", unita: "kg", fig: "panca",
        nota: "Manubri paralleli, gomiti a 45°. I gomiti non vanno oltre la linea del busto." },
      { nome: "Leg curl", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg",
        nota: "Alternativa: ponte per i glutei a terra, 3 × 12." },
      { nome: "Alzate laterali", serie: 2, rip: "12-15", recupero: "60 s", unita: "kg", fig: "alzate",
        nota: "Stop all'altezza della spalla, mai sopra. Carico leggero." },
      { nome: "Abduzione anca", serie: 2, rip: "15", recupero: "60 s", unita: "kg",
        nota: "Mai oltre il punto in cui l'anca destra tira." },
      { nome: "Plank sugli avambracci", serie: 3, rip: "20-30 s", recupero: "45 s", unita: "sec", core: true,
        nota: "Alternativa: dead bug, 3 × 8 per lato." }
    ]},
    { programma: "B", nome: "Seduta B", nota: "gambe e tirata", esercizi: [
      { nome: "Goblet squat su box", serie: 3, rip: "8-12", recupero: "120 s", unita: "kg", fig: "squat",
        nota: "Sfiora la panca e risale. Non si siede." },
      { nome: "Lat machine presa neutra", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg",
        nota: "Alternativa: pulley basso presa neutra." },
      { nome: "Hip thrust", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg",
        nota: "Alternativa: ponte a terra una gamba alla volta." },
      { nome: "Rematore con un manubrio", serie: 3, rip: "10-12 per braccio", recupero: "90 s", unita: "kg", fig: "rematore",
        nota: "Comincia dal destro. Il destro decide le ripetizioni anche per il sinistro." },
      { nome: "Face pull o pull-apart", serie: 2, rip: "15", recupero: "60 s", unita: "kg",
        nota: "Non si salta mai: protegge la spalla destra." },
      { nome: "Pallof press", serie: 2, rip: "10 per lato", recupero: "45 s", unita: "kg", core: true,
        nota: "Alternativa: bird dog, 2 × 8 per lato." }
    ]},
    { programma: "C", nome: "Seduta C", nota: "catena posteriore e braccia", esercizi: [
      { nome: "Stacco rumeno con manubri", serie: 3, rip: "8-10", recupero: "120 s", unita: "kg", fig: "stacco",
        nota: "Scende fino a metà tibia. Schiena in linea, bacino indietro." },
      { nome: "Croci ai cavi o chest press", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg",
        nota: "Gomiti morbidi, mai bloccati." },
      { nome: "Step-up su gradino basso", serie: 2, rip: "8 per gamba", recupero: "90 s", unita: "kg",
        nota: "20-25 cm. Se l'anca destra protesta: pressa a una gamba, leggera." },
      { nome: "Pulley basso presa neutra", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg", nota: "" },
      { nome: "Curl manubri a martello", serie: 2, rip: "12", recupero: "60 s", unita: "kg",
        nota: "I polsi non devono piegarsi sotto il peso." },
      { nome: "Estensioni tricipiti al cavo", serie: 2, rip: "12", recupero: "60 s", unita: "kg", nota: "" },
      { nome: "Bird dog", serie: 2, rip: "8 per lato", recupero: "45 s", unita: "corpo", core: true, nota: "" }
    ]},
    { programma: "D", nome: "Seduta D", nota: "opzionale, senza pesi", esercizi: [
      { nome: "Cardio continuo facile", serie: 1, rip: "25-30 min", recupero: "—", unita: "min",
        nota: "Deve poter parlare per tutto il tempo." },
      { nome: "Mobilità spalla e anca", serie: 1, rip: "10 min", recupero: "—", unita: "min",
        nota: "Lo stesso blocco del riscaldamento, più lento." }
    ]}
  ],

  settimane: {
    1: "Carichi leggeri, 2 serie invece di 3 sui primi tre esercizi. Si impara e si scrivono i carichi.",
    2: "Serie piene. Carichi uguali alla settimana 1.",
    3: "Stessi carichi, sale di ripetizioni dentro il range.",
    4: "Scarico. Metà delle serie, carichi invariati.",
    5: "Aumenta il carico sui primi tre esercizi e torna in basso nel range.",
    6: "Carichi fermi, sale di ripetizioni.",
    7: "Una serie in più sul primo esercizio della seduta.",
    8: "Scarico e bilancio. Metà serie, poi si confrontano i numeri con la settimana 1."
  },

  riscaldamento: [
    "4 min cyclette o ellittica, leggera",
    "Mobilità spalla, 10 per lato",
    "Mobilità anca, 10 per lato",
    "Pull-apart 15 e ponte glutei 10"
  ],
  chiusura: "10 minuti di cardio facile. Mai correndo.",

  regole: [
    "Mai a cedimento: finisce con 3-4 ripetizioni ancora in riserva.",
    "Ripetizioni tra 8 e 15.",
    "Recupero 90-120 secondi sui primi esercizi, 60 sugli ultimi.",
    "Prima sale di ripetizioni, poi di carico. 1-2 kg per volta, mai di più.",
    "Pesi prima, cardio dopo.",
    "Fastidio muscolare sì, dolore articolare no."
  ],
  stop: [
    "un'articolazione è gonfia, calda o arrossata",
    "dolore acuto e improvviso dentro un'articolazione",
    "dolore al petto, affanno sproporzionato, capogiro",
    "un dolore nuovo che non assomiglia alla fatica muscolare"
  ],

  figure: {
    stacco: { titolo: "Stacco rumeno",
      testo: "Bacino indietro, petto che scende, schiena in linea retta: scende fino a metà tibia e non oltre. In rosso l'errore da evitare, la schiena che si curva.",
      svg: '<svg class="fig" viewBox="0 0 760 312" role="img" aria-label="Stacco rumeno">'
        + '<rect class="box" x="24" y="20" width="344" height="272" rx="10"/><rect class="box" x="392" y="20" width="344" height="272" rx="10"/>'
        + '<line class="g" x1="40" y1="268" x2="352" y2="268"/><line class="g" x1="408" y1="268" x2="720" y2="268"/>'
        + '<g class="e"><line x1="150" y1="158" x2="142" y2="213"/><line x1="142" y1="213" x2="152" y2="268"/><line x1="146" y1="268" x2="178" y2="268"/>'
        + '<line x1="215" y1="118" x2="215" y2="212"/><circle cx="233" cy="106" r="12"/></g>'
        + '<rect class="solid" x="204" y="208" width="22" height="9" rx="3"/>'
        + '<line class="good" x1="150" y1="158" x2="215" y2="118"/>'
        + '<g class="e"><line x1="518" y1="158" x2="514" y2="213"/><line x1="514" y1="213" x2="518" y2="268"/><line x1="512" y1="268" x2="544" y2="268"/>'
        + '<line x1="583" y1="118" x2="583" y2="212"/><circle cx="601" cy="106" r="12"/></g>'
        + '<rect class="solid" x="572" y="208" width="22" height="9" rx="3"/>'
        + '<path class="bad" d="M518 158Q540 112 583 118"/>'
        + '<text x="44" y="50">Corretto</text><text x="412" y="50">Da evitare</text></svg>' },

    squat: { titolo: "Goblet squat su box",
      testo: "Sfiora la panca e risale subito, talloni sempre a terra. Di fronte: le ginocchia seguono la punta dei piedi. In rosso cadono verso l'interno.",
      svg: '<svg class="fig" viewBox="0 0 760 300" role="img" aria-label="Goblet squat su box">'
        + '<rect class="box" x="24" y="20" width="440" height="260" rx="10"/><rect class="box" x="488" y="20" width="248" height="260" rx="10"/>'
        + '<line class="g" x1="40" y1="258" x2="448" y2="258"/><line class="g" x1="504" y1="258" x2="720" y2="258"/>'
        + '<rect class="box" x="130" y="212" width="100" height="46" rx="4"/>'
        + '<g class="e"><line x1="270" y1="258" x2="280" y2="210"/><line x1="280" y1="210" x2="232" y2="204"/><line x1="232" y1="204" x2="248" y2="122"/>'
        + '<circle cx="252" cy="108" r="12"/><line x1="248" y1="122" x2="262" y2="154"/><line x1="264" y1="258" x2="296" y2="258"/></g>'
        + '<rect class="solid" x="256" y="150" width="16" height="28" rx="3"/>'
        + '<g class="e"><circle cx="560" cy="100" r="11"/><line x1="560" y1="111" x2="560" y2="170"/><line x1="546" y1="170" x2="574" y2="170"/>'
        + '<line x1="530" y1="250" x2="550" y2="250"/><line x1="570" y1="250" x2="590" y2="250"/>'
        + '<circle cx="672" cy="100" r="11"/><line x1="672" y1="111" x2="672" y2="170"/><line x1="658" y1="170" x2="686" y2="170"/>'
        + '<line x1="642" y1="250" x2="662" y2="250"/><line x1="682" y1="250" x2="702" y2="250"/></g>'
        + '<g class="good"><line x1="546" y1="170" x2="542" y2="212"/><line x1="542" y1="212" x2="540" y2="250"/>'
        + '<line x1="574" y1="170" x2="578" y2="212"/><line x1="578" y1="212" x2="580" y2="250"/></g>'
        + '<g class="bad"><line x1="658" y1="170" x2="666" y2="212"/><line x1="666" y1="212" x2="652" y2="250"/>'
        + '<line x1="686" y1="170" x2="678" y2="212"/><line x1="678" y1="212" x2="692" y2="250"/></g>'
        + '<text x="44" y="50">Vista laterale</text><text x="508" y="50">Di fronte</text>'
        + '<text class="s" x="560" y="276" text-anchor="middle">in linea</text><text class="s" x="672" y="276" text-anchor="middle">dentro</text></svg>' },

    panca: { titolo: "Panca inclinata con manubri",
      testo: "Vista dall'alto. Gomiti a 45° dal busto e manubri paralleli al corpo, palmi che si guardano. In rosso: gomiti spalancati a 90° e manubri di traverso, la posizione che la spalla destra non deve assumere.",
      svg: '<svg class="fig" viewBox="0 0 760 300" role="img" aria-label="Panca inclinata vista dall alto">'
        + '<rect class="box" x="24" y="20" width="344" height="260" rx="10"/><rect class="box" x="392" y="20" width="344" height="260" rx="10"/>'
        + '<rect class="g" x="160" y="62" width="72" height="200" rx="8"/><rect class="g" x="528" y="62" width="72" height="200" rx="8"/>'
        + '<g class="e"><circle cx="196" cy="82" r="14"/><rect x="170" y="98" width="52" height="124" rx="10"/>'
        + '<circle cx="564" cy="82" r="14"/><rect x="538" y="98" width="52" height="124" rx="10"/></g>'
        + '<g class="g" stroke-dasharray="5 5"><line x1="174" y1="106" x2="174" y2="184"/><line x1="218" y1="106" x2="218" y2="184"/>'
        + '<line x1="542" y1="106" x2="542" y2="184"/><line x1="586" y1="106" x2="586" y2="184"/></g>'
        + '<g class="good"><line x1="174" y1="106" x2="134" y2="146"/><line x1="218" y1="106" x2="258" y2="146"/></g>'
        + '<g class="e" stroke-width="2.6"><line x1="134" y1="130" x2="134" y2="162"/><line x1="125" y1="130" x2="143" y2="130"/><line x1="125" y1="162" x2="143" y2="162"/>'
        + '<line x1="258" y1="130" x2="258" y2="162"/><line x1="249" y1="130" x2="267" y2="130"/><line x1="249" y1="162" x2="267" y2="162"/></g>'
        + '<g class="bad"><line x1="542" y1="106" x2="490" y2="106"/><line x1="586" y1="106" x2="638" y2="106"/></g>'
        + '<g class="e" stroke-width="2.6"><line x1="474" y1="106" x2="504" y2="106"/><line x1="474" y1="97" x2="474" y2="115"/><line x1="504" y1="97" x2="504" y2="115"/>'
        + '<line x1="624" y1="106" x2="654" y2="106"/><line x1="624" y1="97" x2="624" y2="115"/><line x1="654" y1="97" x2="654" y2="115"/></g>'
        + '<text x="44" y="50">Corretto</text><text x="412" y="50">Da evitare</text>'
        + '<text class="s" x="152" y="166" text-anchor="middle">45°</text><text class="s" x="522" y="138" text-anchor="middle">90°</text></svg>' },

    alzate: { titolo: "Alzate laterali",
      testo: "Il braccio sale di lato fino all'altezza della spalla e si ferma lì, con il gomito appena piegato. In rosso: sopra la spalla, dove il tendine viene compresso.",
      svg: '<svg class="fig" viewBox="0 0 760 250" role="img" aria-label="Alzate laterali">'
        + '<rect class="box" x="24" y="20" width="712" height="210" rx="10"/>'
        + '<line class="g" x1="60" y1="110" x2="700" y2="110" stroke-dasharray="6 6"/>'
        + '<line class="g" x1="40" y1="218" x2="720" y2="218"/>'
        + '<g class="e"><circle cx="380" cy="84" r="16"/><line x1="380" y1="100" x2="380" y2="182"/><line x1="344" y1="110" x2="416" y2="110"/>'
        + '<line x1="354" y1="182" x2="406" y2="182"/><line x1="354" y1="182" x2="348" y2="218"/><line x1="406" y1="182" x2="412" y2="218"/></g>'
        + '<line class="good" x1="344" y1="110" x2="236" y2="110"/>'
        + '<line class="bad" x1="416" y1="110" x2="512" y2="56"/>'
        + '<g class="e" stroke-width="2.6"><line x1="236" y1="94" x2="236" y2="126"/><line x1="227" y1="94" x2="245" y2="94"/><line x1="227" y1="126" x2="245" y2="126"/>'
        + '<line x1="512" y1="40" x2="512" y2="72"/><line x1="503" y1="40" x2="521" y2="40"/><line x1="503" y1="72" x2="521" y2="72"/></g>'
        + '<text class="s" x="236" y="76" text-anchor="middle">stop qui</text>'
        + '<text class="s" x="544" y="52">troppo in alto</text>'
        + '<text class="s" x="60" y="100">linea delle spalle</text></svg>' },

    rematore: { titolo: "Rematore con un manubrio",
      testo: "Mano e ginocchio sulla panca, busto quasi parallelo al pavimento, schiena neutra (in verde). Il manubrio sale verso l'anca; la freccia rossa tratteggiata è la direzione sbagliata, verso la spalla.",
      svg: '<svg class="fig" viewBox="0 0 760 300" role="img" aria-label="Rematore con un manubrio">'
        + '<defs><marker id="mk-ok" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--green)"/></marker>'
        + '<marker id="mk-no" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--red)"/></marker></defs>'
        + '<rect class="box" x="24" y="20" width="712" height="260" rx="10"/>'
        + '<line class="g" x1="40" y1="268" x2="720" y2="268"/>'
        + '<g class="g"><rect x="240" y="192" width="250" height="14" rx="3"/><line x1="268" y1="206" x2="268" y2="268"/><line x1="462" y1="206" x2="462" y2="268"/></g>'
        + '<g class="e"><circle cx="278" cy="134" r="16"/><line x1="308" y1="140" x2="296" y2="192"/><line x1="500" y1="153" x2="462" y2="192"/>'
        + '<line x1="500" y1="153" x2="518" y2="226"/><line x1="518" y1="226" x2="510" y2="268"/><line x1="502" y1="268" x2="538" y2="268"/>'
        + '<line x1="308" y1="140" x2="316" y2="226"/></g>'
        + '<line class="good" x1="308" y1="140" x2="500" y2="153"/>'
        + '<g class="e" stroke-width="2.6"><line x1="298" y1="234" x2="334" y2="234"/><line x1="298" y1="224" x2="298" y2="244"/><line x1="334" y1="224" x2="334" y2="244"/></g>'
        + '<path class="good" stroke-width="3" d="M344 222L450 175" marker-end="url(#mk-ok)"/>'
        + '<path class="bad" stroke-width="3" stroke-dasharray="7 5" d="M318 216L318 166" marker-end="url(#mk-no)"/>'
        + '<text class="s" x="346" y="258">verso l’anca</text>'
        + '<text class="s" x="400" y="118" text-anchor="middle">schiena neutra</text></svg>' }
  }
};
