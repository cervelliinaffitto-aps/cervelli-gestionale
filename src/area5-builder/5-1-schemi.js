// src/area5-builder/5-1-schemi.js
// Sezione 5.1 - Form Builder · tipi di campo, schemi predefiniti e funzioni di pulizia
// Pacchetto R1: parte staccata da 5-1-form-builder.js, codice invariato. Le altre pagine continuano a importare da 5-1-form-builder.js.

const TIPI_CAMPO = {
  testo: 'Testo breve',
  email: 'Email',
  telefono: 'Telefono',
  data: 'Data',
  numero: 'Numero',
  testo_lungo: 'Testo lungo',
  scelta: 'Menu a tendina',
  scelta_singola: 'Scelta singola (pallini)',
  scelta_multipla: 'Scelta multipla (caselle)',
  conferma: 'Casella di conferma / consenso',
  info: 'Testo informativo (nessuna risposta)'
};

const VISIBILITA_SISTEMA = { sempre: 'Sempre', adulto: 'Solo socio maggiorenne', minore: 'Solo iscrizione di un minore' };
const VISIBILITA_LIBERA = { sempre: 'Sempre' };

export const STATI_MODULO = {
  bozza: { label: 'Bozza', colore: '#d97706' },
  pubblicato: { label: 'Pubblicato', colore: '#059669' },
  archiviato: { label: 'Archiviato', colore: '#71717a' }
};

// Moduli di sistema: codice fisso, pagina pubblica fissa, collegati a una sezione del gestionale
export const MODULI_SISTEMA = {
  iscrizione: { titolo: 'Domanda di ammissione a socio', pubblico: '/iscrizione', collegato: '1.1 Domande di Ammissione', cartella: 'soci' }
};

const CARTELLE_INIZIALI = [
  { codice: 'soci', nome: 'Soci & Tesseramento', icona: '🪪', colore: '#1E40AF', ordine: 1, sistema: 1 },
  { codice: 'corsi', nome: 'Corsi & Laboratori', icona: '🎓', colore: '#15803D', ordine: 2, sistema: 0 },
  { codice: 'eventi', nome: 'Eventi', icona: '🎟️', colore: '#881337', ordine: 3, sistema: 0 },
  { codice: 'cene', nome: 'Cene & Spettacoli', icona: '🍽️', colore: '#B45309', ordine: 4, sistema: 0 },
  { codice: 'modelli', nome: 'Modelli di partenza', icona: '📐', colore: '#6B21A8', ordine: 99, sistema: 1 }
];

const sys = (chiave, etichetta, tipo, extra = {}) => ({
  chiave, etichetta, tipo, obbligatorio: false, placeholder: '', aiuto: '', opzioni: [], visibile: 'sempre', larghezza: 'meta', sistema: true, ...extra
});
const lib = (chiave, etichetta, tipo, extra = {}) => ({
  chiave, etichetta, tipo, obbligatorio: false, placeholder: '', aiuto: '', opzioni: [], visibile: 'sempre', larghezza: 'meta', sistema: false, ...extra
});

const TESTO_PRIVACY = 'Ho letto l\'Informativa Privacy (Reg. UE 2016/679 - GDPR) e acconsento al trattamento dei miei dati da parte di {nome_aps} per la gestione di questa richiesta.';
const campoPrivacy = (etichetta) => ({ ...lib('consenso_privacy', etichetta || TESTO_PRIVACY, 'conferma', { larghezza: 'piena' }), sistema: true, obbligatorio: true, bloccaObbligatorio: true });

// Modello predefinito della domanda di ammissione: rispecchia le colonne del database

export const SCHEMA_ISCRIZIONE_DEFAULT = {
  versioneSchema: 1,
  passi: [
    {
      id: 'percorso', sistema: true, visibile: 'sempre',
      titolo: 'Chi presenta la domanda?',
      descrizione: 'La domanda di ammissione a socio di {nome_aps} viene esaminata dal Consiglio Direttivo. Per un minorenne la domanda è presentata da chi esercita la responsabilità genitoriale.',
      campi: [
        sys('percorso', 'Chi si iscrive', 'scelta_singola', {
          obbligatorio: true, bloccaObbligatorio: true, opzioniBloccate: true, larghezza: 'piena',
          opzioni: [
            { valore: 'maggiorenne', etichetta: '🎭 Mi iscrivo io', descrizione: 'Ho compiuto 18 anni e chiedo l\'ammissione a socio.' },
            { valore: 'minorenne', etichetta: '🧒 Iscrivo un minorenne', descrizione: 'Sono il genitore o il tutore legale e presento la domanda per lui o per lei.' }
          ]
        })
      ]
    },
    {
      id: 'socio', sistema: true, visibile: 'sempre',
      titolo: 'Dati del Socio',
      descrizione: 'Dati anagrafici di chi chiede l\'ammissione.',
      titoloMinore: 'Dati del Minore',
      descrizioneMinore: 'Dati anagrafici del minore che parteciperà alle attività.',
      campi: [
        sys('nome_minore', 'Nome', 'testo', { obbligatorio: true, bloccaObbligatorio: true, placeholder: 'es. Marco' }),
        sys('cognome_minore', 'Cognome', 'testo', { obbligatorio: true, bloccaObbligatorio: true, placeholder: 'es. Rossi' }),
        sys('cf_minore', 'Codice Fiscale', 'testo', { obbligatorio: true, bloccaObbligatorio: true, placeholder: '16 caratteri' }),
        sys('data_nascita_minore', 'Data di Nascita', 'data', { obbligatorio: true, bloccaObbligatorio: true }),
        sys('luogo_nascita_minore', 'Luogo di Nascita', 'testo', { obbligatorio: true, placeholder: 'Comune o Stato estero', larghezza: 'piena' }),
        sys('telefono_socio', 'Cellulare', 'telefono', { obbligatorio: true, visibile: 'adulto', placeholder: 'es. 3331234567' }),
        sys('email_socio', 'Email', 'email', { obbligatorio: true, bloccaObbligatorio: true, visibile: 'adulto', placeholder: 'indirizzo@email.it' }),
        sys('indirizzo_socio', 'Indirizzo di Residenza Completo', 'testo', { obbligatorio: true, visibile: 'adulto', placeholder: 'Via, Civico, CAP, Città', larghezza: 'piena' })
      ]
    },
    {
      id: 'tutore', sistema: true, visibile: 'minore',
      titolo: 'Dati del Genitore / Tutore Legale',
      descrizione: 'Chi esercita la responsabilità genitoriale firma la domanda, l\'informativa privacy e la liberatoria immagini per il minore.',
      campi: [
        sys('nome_tutore', 'Nome Genitore', 'testo', { obbligatorio: true, bloccaObbligatorio: true }),
        sys('cognome_tutore', 'Cognome Genitore', 'testo', { obbligatorio: true, bloccaObbligatorio: true }),
        sys('cf_tutore', 'Codice Fiscale Genitore', 'testo', { obbligatorio: true, bloccaObbligatorio: true }),
        sys('telefono_tutore', 'Cellulare per Comunicazioni', 'telefono', { obbligatorio: true, placeholder: 'es. 3331234567' }),
        sys('email_tutore', 'Email per Conferma e Ricevute', 'email', { obbligatorio: true, bloccaObbligatorio: true, placeholder: 'indirizzo@email.it', larghezza: 'piena' }),
        sys('indirizzo_tutore', 'Indirizzo di Residenza Completo', 'testo', { obbligatorio: true, placeholder: 'Via, Civico, CAP, Città', larghezza: 'piena' })
      ]
    },
    {
      id: 'note', sistema: true, rimovibile: true, visibile: 'sempre',
      titolo: 'Note',
      descrizione: 'Eventuali informazioni utili per la segreteria.',
      campi: [
        sys('note', 'Note Utili (allergie o necessità particolari)', 'testo_lungo', { rimovibile: true, placeholder: 'Nessuna nota', larghezza: 'piena' })
      ]
    },
    {
      id: 'consensi', sistema: true, visibile: 'sempre',
      titolo: 'Consensi & Invio Domanda',
      descrizione: 'Conferma i consensi obbligatori per il tesseramento.',
      descrizioneMinore: 'I consensi sono espressi dal genitore / tutore legale per conto del minore.',
      campi: [
        sys('consenso_statuto', 'Dichiaro di aver preso visione dello Statuto Sociale dell\'APS e chiedo l\'ammissione a socio.', 'conferma', { obbligatorio: true, bloccaObbligatorio: true, larghezza: 'piena', etichettaMinore: 'In qualità di genitore / tutore legale dichiaro di aver preso visione dello Statuto Sociale dell\'APS e chiedo l\'ammissione del minore a socio.' }),
        sys('consenso_privacy', 'Ho letto l\'Informativa Privacy (Reg. UE 2016/679 - GDPR) e acconsento al trattamento dei dati per la gestione associativa e il tesseramento UILT.', 'conferma', { obbligatorio: true, bloccaObbligatorio: true, larghezza: 'piena' }),
        sys('consenso_foto', 'Liberatoria per foto e riprese video', 'scelta_singola', {
          obbligatorio: true, bloccaObbligatorio: true, opzioniBloccate: true, larghezza: 'piena',
          aiuto: 'La risposta è obbligatoria: scegli Sì oppure No. Il consenso è facoltativo e revocabile in qualsiasi momento.',
          opzioni: [
            { valore: 'si', etichetta: '✅ Sì, autorizzo', descrizione: 'Uso di foto e riprese video durante saggi, laboratori e spettacoli, a scopi esclusivamente istituzionali e promozionali dell\'APS.' },
            { valore: 'no', etichetta: '🚫 No, non autorizzo', descrizione: 'Le immagini non verranno pubblicate né utilizzate.' }
          ]
        })
      ]
    }
  ]
};


// Modello di partenza per tutti i moduli liberi
export const SCHEMA_MODELLO_BASE = {
  versioneSchema: 1,
  impostazioni: { messaggioConferma: 'Grazie! La tua richiesta è stata ricevuta da {nome_aps}: ti contatteremo ai recapiti indicati.', testoInvio: 'Invia richiesta' },
  passi: [
    {
      id: 'dati', sistema: false, visibile: 'sempre',
      titolo: 'I tuoi dati',
      descrizione: 'Ci servono per gestire la tua richiesta e ricontattarti.',
      campi: [
        lib('nome', 'Nome', 'testo', { obbligatorio: true, placeholder: 'es. Maria' }),
        lib('cognome', 'Cognome', 'testo', { obbligatorio: true, placeholder: 'es. Rossi' }),
        lib('email', 'Email', 'email', { obbligatorio: true, placeholder: 'indirizzo@email.it' }),
        lib('telefono', 'Cellulare', 'telefono', { obbligatorio: true, placeholder: 'es. 3331234567' })
      ]
    },
    {
      id: 'privacy', sistema: false, visibile: 'sempre',
      titolo: 'Privacy & Invio',
      descrizione: 'Il consenso privacy è sempre obbligatorio nei moduli pubblici.',
      campi: [
        campoPrivacy(),
        lib('consenso_foto', 'Autorizzo l\'uso di foto e riprese video a scopi istituzionali e promozionali dell\'associazione (facoltativo).', 'conferma', { larghezza: 'piena' })
      ]
    }
  ]
};
const SCHEMA_VUOTO = { versioneSchema: 1, impostazioni: {}, passi: [{ id: 'privacy', sistema: false, visibile: 'sempre', titolo: 'Privacy & Invio', descrizione: '', campi: [campoPrivacy()] }] };

const DEFAULTS_SISTEMA = { iscrizione: SCHEMA_ISCRIZIONE_DEFAULT };

// Nomi leggibili degli elementi di sistema che l'utente può togliere e rimettere dal Form Builder
function mappaRimovibili(slug) {
  const m = {};
  ((DEFAULTS_SISTEMA[slug] || {}).passi || []).forEach(p => {
    if (p.rimovibile) m['passo:' + p.id] = 'Sezione “' + p.titolo + '”';
    p.campi.forEach(c => { if (c.rimovibile) m[c.chiave] = 'Campo “' + c.etichetta.slice(0, 50) + '”'; });
  });
  return m;
}

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const clone = (o) => JSON.parse(JSON.stringify(o));
const txt = (v, max = 500) => String(v ?? '').replace(/\s+$/g, '').slice(0, max);
const dataOra = (v) => { const x = String(v || '').trim(); return /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(x) ? x : ''; };

// Impostazioni comuni a tutti i moduli: testi della pagina pubblica (scheda «Pagina pubblica») e indirizzi della segreteria
function pulisciImpostazioni(impS = {}) {
  const pg = impS.pagina || {};
  return {
    messaggioConferma: txt(impS.messaggioConferma, 1500), testoInvio: txt(impS.testoInvio, 60),
    emailNotifica: txt(impS.emailNotifica, 300), ricevuta: impS.ricevuta === true,
    pagina: {
      titolo: txt(pg.titolo, 120), introduzione: txt(pg.introduzione, 3000), notaPiede: txt(pg.notaPiede, 1000),
      apertura: dataOra(pg.apertura), chiusura: dataOra(pg.chiusura), testoChiuso: txt(pg.testoChiuso, 1000),
      mostraLogo: pg.mostraLogo !== false
    }
  };
}
const pulisciChiave = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
const pulisciValore = (v, n) => String(v || ('opzione_' + (n + 1))).toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 40);
const dataIt = (v) => { const s = String(v || ''); return s.length >= 16 ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)} ${s.slice(11, 16)}` : (s.length >= 10 ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : s); };

export function codiceDaNome(nome) {
  return String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'modulo';
}


// Pacchetto R1: nomi usati dalle altre parti di questa sezione
export { TIPI_CAMPO, VISIBILITA_SISTEMA, VISIBILITA_LIBERA, CARTELLE_INIZIALI, sys, campoPrivacy, SCHEMA_VUOTO, DEFAULTS_SISTEMA, mappaRimovibili, esc, clone, txt, pulisciImpostazioni, pulisciChiave, pulisciValore, dataIt };
