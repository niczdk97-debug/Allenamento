/*
  PROGRAMMI PRONTI
  Solo dati. Ogni programma è un gruppo di schede che si aggiunge alle "Schede" con un tocco.
  Per aggiungere un programma copia un blocco { ... } e cambia i testi.
  Campi degli esercizi: come in programma.js (nome, serie, rip, recupero, unita, nota).
*/
var PROGRAMMI_PRONTI = [
  {
    id: "fullbody3",
    nome: "Full body 3 giorni",
    livello: "principiante",
    descrizione: "Tutto il corpo in ogni seduta. Alterna A e B, tre volte a settimana (es. lun A, mer B, ven A, poi la settimana dopo si parte da B).",
    schede: [
      { nome: "Full body A", esercizi: [
        { nome: "Goblet squat", serie: 3, rip: "8-10", recupero: "2 min", unita: "kg", nota: "Talloni a terra, ginocchia in linea con le punte." },
        { nome: "Panca piana con manubri", serie: 3, rip: "8-10", recupero: "2 min", unita: "kg", nota: "" },
        { nome: "Pulley basso", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg", nota: "" },
        { nome: "Affondi indietro", serie: 2, rip: "10 per gamba", recupero: "90 s", unita: "kg", nota: "" },
        { nome: "Plank", serie: 3, rip: "30 s", recupero: "45 s", unita: "sec", nota: "" }
      ]},
      { nome: "Full body B", esercizi: [
        { nome: "Stacco rumeno con manubri", serie: 3, rip: "8-10", recupero: "2 min", unita: "kg", nota: "Schiena dritta, bacino indietro." },
        { nome: "Lento avanti con manubri", serie: 3, rip: "8-10", recupero: "2 min", unita: "kg", nota: "" },
        { nome: "Lat machine", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg", nota: "" },
        { nome: "Leg press", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg", nota: "" },
        { nome: "Crunch ai cavi", serie: 3, rip: "12-15", recupero: "60 s", unita: "kg", nota: "" }
      ]}
    ]
  },
  {
    id: "upperlower4",
    nome: "Upper / Lower 4 giorni",
    livello: "intermedio",
    descrizione: "Due sedute per la parte alta e due per le gambe. Es. lun Upper 1, mar Lower 1, gio Upper 2, ven Lower 2.",
    schede: [
      { nome: "Upper 1", esercizi: [
        { nome: "Panca piana con bilanciere", serie: 4, rip: "6-8", recupero: "2 min", unita: "kg", nota: "" },
        { nome: "Rematore con bilanciere", serie: 4, rip: "6-8", recupero: "2 min", unita: "kg", nota: "" },
        { nome: "Lento avanti con manubri", serie: 3, rip: "8-10", recupero: "90 s", unita: "kg", nota: "" },
        { nome: "Lat machine", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg", nota: "" },
        { nome: "Curl con manubri", serie: 2, rip: "10-12", recupero: "60 s", unita: "kg", nota: "" },
        { nome: "Push down ai cavi", serie: 2, rip: "10-12", recupero: "60 s", unita: "kg", nota: "" }
      ]},
      { nome: "Lower 1", esercizi: [
        { nome: "Squat con bilanciere", serie: 4, rip: "6-8", recupero: "3 min", unita: "kg", nota: "" },
        { nome: "Stacco rumeno con bilanciere", serie: 3, rip: "8-10", recupero: "2 min", unita: "kg", nota: "" },
        { nome: "Leg extension", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg", nota: "" },
        { nome: "Leg curl", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg", nota: "" },
        { nome: "Calf in piedi", serie: 3, rip: "12-15", recupero: "60 s", unita: "kg", nota: "" }
      ]},
      { nome: "Upper 2", esercizi: [
        { nome: "Panca inclinata con manubri", serie: 4, rip: "8-10", recupero: "2 min", unita: "kg", nota: "" },
        { nome: "Trazioni o lat machine presa stretta", serie: 4, rip: "6-10", recupero: "2 min", unita: "kg", nota: "" },
        { nome: "Rematore con manubrio", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg", nota: "" },
        { nome: "Alzate laterali", serie: 3, rip: "12-15", recupero: "60 s", unita: "kg", nota: "" },
        { nome: "Curl a martello", serie: 2, rip: "10-12", recupero: "60 s", unita: "kg", nota: "" },
        { nome: "French press", serie: 2, rip: "10-12", recupero: "60 s", unita: "kg", nota: "" }
      ]},
      { nome: "Lower 2", esercizi: [
        { nome: "Stacco da terra", serie: 3, rip: "5", recupero: "3 min", unita: "kg", nota: "" },
        { nome: "Leg press", serie: 3, rip: "10-12", recupero: "2 min", unita: "kg", nota: "" },
        { nome: "Affondi camminati", serie: 3, rip: "10 per gamba", recupero: "90 s", unita: "kg", nota: "" },
        { nome: "Hip thrust", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg", nota: "" },
        { nome: "Plank", serie: 3, rip: "45 s", recupero: "45 s", unita: "sec", nota: "" }
      ]}
    ]
  },
  {
    id: "ppl",
    nome: "Spinta / Tirata / Gambe",
    livello: "intermedio",
    descrizione: "Tre sedute a rotazione: spinta (petto, spalle, tricipiti), tirata (schiena, bicipiti), gambe. 3 o 6 volte a settimana.",
    schede: [
      { nome: "Spinta", esercizi: [
        { nome: "Panca piana con bilanciere", serie: 4, rip: "6-8", recupero: "2 min", unita: "kg", nota: "" },
        { nome: "Lento avanti con manubri", serie: 3, rip: "8-10", recupero: "2 min", unita: "kg", nota: "" },
        { nome: "Panca inclinata con manubri", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg", nota: "" },
        { nome: "Alzate laterali", serie: 3, rip: "12-15", recupero: "60 s", unita: "kg", nota: "" },
        { nome: "Push down ai cavi", serie: 3, rip: "10-12", recupero: "60 s", unita: "kg", nota: "" }
      ]},
      { nome: "Tirata", esercizi: [
        { nome: "Trazioni o lat machine", serie: 4, rip: "6-10", recupero: "2 min", unita: "kg", nota: "" },
        { nome: "Rematore con bilanciere", serie: 3, rip: "8-10", recupero: "2 min", unita: "kg", nota: "" },
        { nome: "Pulley basso", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg", nota: "" },
        { nome: "Face pull", serie: 3, rip: "15", recupero: "60 s", unita: "kg", nota: "" },
        { nome: "Curl con bilanciere", serie: 3, rip: "10-12", recupero: "60 s", unita: "kg", nota: "" }
      ]},
      { nome: "Gambe", esercizi: [
        { nome: "Squat con bilanciere", serie: 4, rip: "6-8", recupero: "3 min", unita: "kg", nota: "" },
        { nome: "Stacco rumeno con bilanciere", serie: 3, rip: "8-10", recupero: "2 min", unita: "kg", nota: "" },
        { nome: "Leg press", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg", nota: "" },
        { nome: "Leg curl", serie: 3, rip: "10-12", recupero: "90 s", unita: "kg", nota: "" },
        { nome: "Calf in piedi", serie: 4, rip: "12-15", recupero: "60 s", unita: "kg", nota: "" }
      ]}
    ]
  },
  {
    id: "casa",
    nome: "Corpo libero a casa",
    livello: "tutti",
    descrizione: "Nessun attrezzo. Una sola seduta da ripetere 3 volte a settimana. Quando le ripetizioni diventano facili, rallenta la discesa.",
    schede: [
      { nome: "Casa: corpo libero", esercizi: [
        { nome: "Squat a corpo libero", serie: 3, rip: "15-20", recupero: "60 s", unita: "corpo", nota: "" },
        { nome: "Piegamenti", serie: 3, rip: "max", recupero: "90 s", unita: "corpo", nota: "Se sono troppo difficili, mani su un tavolo o sulle ginocchia." },
        { nome: "Affondi indietro a corpo libero", serie: 3, rip: "10 per gamba", recupero: "60 s", unita: "corpo", nota: "" },
        { nome: "Ponte glutei", serie: 3, rip: "15", recupero: "60 s", unita: "corpo", nota: "" },
        { nome: "Superman", serie: 3, rip: "12", recupero: "45 s", unita: "corpo", nota: "Sdraiato a pancia in giù, alza braccia e gambe insieme." },
        { nome: "Plank", serie: 3, rip: "30-45 s", recupero: "45 s", unita: "sec", nota: "" }
      ]}
    ]
  }
];
