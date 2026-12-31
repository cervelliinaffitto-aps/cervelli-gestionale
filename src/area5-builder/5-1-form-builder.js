import { leggibileSu } from '../shared/aspetto-temi.js';
import { attrPredefinito } from '../shared/campi-predefiniti.js';
// Pacchetto I1-quater: opzione «Altro» e descrizione delle risposte
import { pulisciDettaglio, etichettaConDettaglio, chiaveBase, AVVISO_DETTAGLIO, ETICHETTA_DETTAGLIO } from '../shared/opzioni-dettaglio.js';
import { EVENTI_EMAIL, DESTINATARI_EMAIL, EVENTI_DA_MODULO, EVENTI_VITA_ASSOCIATIVA, perChiDi, leggiRegole, salvaRegole, regoleDiRiserva, assicuraTabelleEmail } from '../shared/notifiche-email.js';
// src/area5-builder/5-1-form-builder.js
// Sezione 5.1 - Form Builder Dinamico: la "fabbrica dei moduli"
// - Cartelle stile HUB (icona, colore, nome) create e gestite dalla pagina; ogni cartella si apre in un popup.
// - Moduli "di sistema" (Domanda di ammissione a socio): scrivono nella 1.1, campi collegati al database protetti.
// - Moduli "liberi" (laboratori, eventi, cene...): pagina pubblica /modulo/<codice> e registro risposte proprio.
// - "Modelli" di partenza (es. Dati personali & Privacy GDPR): non pubblicabili, servono come base.
// - Stati: bozza / pubblicato / archiviato. Storico ultime 20 versioni per ogni modulo.
// Modulo isolato: crea e aggiorna da solo le tabelle D1 se mancano (nessuna migrazione manuale).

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

// ---------------------------------------------------------------------------
// Tabelle D1 (create/aggiornate una sola volta per istanza del Worker)
// ---------------------------------------------------------------------------
let tabellePronte = false;
export async function assicuraTabelle(env) {
  if (tabellePronte) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS moduli_form (slug TEXT PRIMARY KEY, titolo TEXT, schema_json TEXT NOT NULL, versione INTEGER NOT NULL DEFAULT 1, aggiornato_il TEXT DEFAULT (datetime('now')), aggiornato_da TEXT)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS moduli_form_storico (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL, versione INTEGER NOT NULL, schema_json TEXT NOT NULL, salvato_il TEXT DEFAULT (datetime('now')), salvato_da TEXT)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS moduli_cartelle (id INTEGER PRIMARY KEY AUTOINCREMENT, codice TEXT UNIQUE, nome TEXT NOT NULL, icona TEXT, colore TEXT, ordine INTEGER DEFAULT 50, sistema INTEGER DEFAULT 0, creato_il TEXT DEFAULT (datetime('now')))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS moduli_risposte (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL, versione INTEGER, dati_json TEXT NOT NULL, nominativo TEXT, email TEXT, stato TEXT DEFAULT 'nuova', socio_id INTEGER, ricevuto_il TEXT DEFAULT (datetime('now')))"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_moduli_risposte_slug ON moduli_risposte (slug, ricevuto_il)")
  ]);
  // Colonne aggiunte alla tabella creata nella prima versione della 5.1
  const info = await env.DB.prepare('PRAGMA table_info(moduli_form)').all();
  const colonne = new Set((info.results || []).map(c => c.name));
  const nuove = [
    ['cartella_id', 'INTEGER'], ['stato', "TEXT DEFAULT 'bozza'"], ['tipo', "TEXT DEFAULT 'libero'"],
    ['descrizione', "TEXT DEFAULT ''"], ['creato_il', 'TEXT']
  ].filter(([n]) => !colonne.has(n));
  for (const [n, def] of nuove) {
    await env.DB.prepare(`ALTER TABLE moduli_form ADD COLUMN ${n} ${def}`).run();
  }
  // Pacchetto I1-quinquies: nei database creati prima della colonna socio_id le risposte della domanda non si salvavano
  const infoR = await env.DB.prepare('PRAGMA table_info(moduli_risposte)').all();
  if (!(infoR.results || []).some(c => c.name === 'socio_id')) await env.DB.prepare('ALTER TABLE moduli_risposte ADD COLUMN socio_id INTEGER').run();
  const istr = CARTELLE_INIZIALI.map(c => env.DB.prepare('INSERT OR IGNORE INTO moduli_cartelle (codice, nome, icona, colore, ordine, sistema) VALUES (?, ?, ?, ?, ?, ?)').bind(c.codice, c.nome, c.icona, c.colore, c.ordine, c.sistema));
  for (const [slug, m] of Object.entries(MODULI_SISTEMA)) {
    istr.push(env.DB.prepare("INSERT OR IGNORE INTO moduli_form (slug, titolo, schema_json, versione, aggiornato_il, creato_il) VALUES (?, ?, ?, 1, datetime('now'), datetime('now'))").bind(slug, m.titolo, JSON.stringify(DEFAULTS_SISTEMA[slug])));
    istr.push(env.DB.prepare("UPDATE moduli_form SET tipo = 'sistema', stato = 'pubblicato', cartella_id = COALESCE(cartella_id, (SELECT id FROM moduli_cartelle WHERE codice = ?)) WHERE slug = ?").bind(m.cartella, slug));
  }
  istr.push(env.DB.prepare("INSERT OR IGNORE INTO moduli_form (slug, titolo, schema_json, versione, tipo, stato, descrizione, cartella_id, aggiornato_il, creato_il) VALUES ('modello-base', 'Modello base: Dati personali & Privacy GDPR', ?, 1, 'modello', 'bozza', 'Punto di partenza di ogni nuovo modulo: dati anagrafici essenziali e consenso privacy.', (SELECT id FROM moduli_cartelle WHERE codice = 'modelli'), datetime('now'), datetime('now'))").bind(JSON.stringify(SCHEMA_MODELLO_BASE)));
  await env.DB.batch(istr);
  tabellePronte = true;
}

// ---------------------------------------------------------------------------
// Normalizzazione schemi: niente campi di sistema persi, chiavi pulite, privacy sempre presente
// ---------------------------------------------------------------------------
function pulisciCampoLibero(c, chiaviUsate, prefissoExtra) {
  const tipo = TIPI_CAMPO[c.tipo] ? c.tipo : 'testo';
  let chiave = pulisciChiave(c.chiave);
  if (prefissoExtra && !chiave.startsWith('extra_')) chiave = 'extra_' + (chiave || 'campo');
  if (!chiave) chiave = 'campo';
  chiave = chiave.slice(0, 40);
  let k = chiave, i = 2;
  while (chiaviUsate.has(k)) k = chiave + '_' + (i++);
  chiaviUsate.add(k);
  const conOpzioni = ['scelta', 'scelta_singola', 'scelta_multipla'].includes(tipo);
  return {
    chiave: k, tipo, sistema: false,
    etichetta: txt(c.etichetta, 1000) || 'Nuovo campo',
    obbligatorio: tipo === 'info' ? false : !!c.obbligatorio,
    placeholder: txt(c.placeholder, 200),
    aiuto: txt(c.aiuto, 1000),
    visibile: 'sempre',
    larghezza: c.larghezza === 'piena' ? 'piena' : 'meta',
    opzioni: conOpzioni ? (Array.isArray(c.opzioni) ? c.opzioni : []).slice(0, 50)
      .map((o, n) => ({ valore: pulisciValore(o.valore, n), etichetta: txt(o.etichetta, 300), ...pulisciDettaglio(o) }))
      .filter(o => o.etichetta) : [],
    ...(conOpzioni && txt(c.avvisoDettaglio, 300) ? { avvisoDettaglio: txt(c.avvisoDettaglio, 300) } : {})
  };
}

function normalizzaSistema(slug, input) {
  const base = clone(DEFAULTS_SISTEMA[slug]);
  const passiIn = Array.isArray(input && input.passi) ? input.passi.slice(0, 20) : [];
  const chiaviUsate = new Set();
  base.passi.forEach(p => p.campi.forEach(c => chiaviUsate.add(c.chiave)));
  const visLibera = (v) => (VISIBILITA_SISTEMA[v] ? v : 'sempre');
  // Elementi di sistema "rimovibili" tolti dall'utente (campo: chiave; sezione: 'passo:<id>')
  const ammessiRimozione = new Set();
  base.passi.forEach(p => { if (p.rimovibile) ammessiRimozione.add('passo:' + p.id); p.campi.forEach(c => { if (c.rimovibile) ammessiRimozione.add(c.chiave); }); });
  const rimossi = [...new Set((Array.isArray(input && input.rimossi) ? input.rimossi : []).map(String).filter(k => ammessiRimozione.has(k)))];
  const tolto = (k) => rimossi.includes(k);
  const passiFinali = [];
  passiIn.forEach(pIn => {
    const pBase = base.passi.find(b => b.id === pIn.id && b.sistema);
    if (pBase && tolto('passo:' + pBase.id)) return;
    if (pBase) {
      const passo = clone(pBase);
      passo.titolo = txt(pIn.titolo, 200) || pBase.titolo;
      passo.descrizione = txt(pIn.descrizione, 2000);
      if (pBase.titoloMinore !== undefined) passo.titoloMinore = txt(pIn.titoloMinore, 200) || pBase.titoloMinore;
      if (pBase.descrizioneMinore !== undefined) passo.descrizioneMinore = txt(pIn.descrizioneMinore, 2000);
      const campi = [];
      (Array.isArray(pIn.campi) ? pIn.campi.slice(0, 60) : []).forEach(cIn => {
        const cBase = pBase.campi.find(b => b.chiave === cIn.chiave);
        if (cBase && tolto(cBase.chiave)) return;
        if (cBase) {
          const c = clone(cBase);
          c.etichetta = txt(cIn.etichetta, 1000) || cBase.etichetta;
          if (cBase.etichettaMinore !== undefined) c.etichettaMinore = txt(cIn.etichettaMinore, 1000) || cBase.etichettaMinore;
          c.placeholder = txt(cIn.placeholder, 200);
          c.aiuto = txt(cIn.aiuto, 1000);
          c.larghezza = cIn.larghezza === 'piena' ? 'piena' : 'meta';
          if (!cBase.bloccaObbligatorio) c.obbligatorio = !!cIn.obbligatorio;
          if (Array.isArray(cIn.opzioni)) {
            if (cBase.opzioniBloccate) {
              c.opzioni = cBase.opzioni.map(o => {
                const t = cIn.opzioni.find(x => x.valore === o.valore) || {};
                const r = { ...o, etichetta: txt(t.etichetta, 300) || o.etichetta };
                if (o.descrizione !== undefined) r.descrizione = txt(t.descrizione, 500);
                return r;
              });
            } else {
              const op = cIn.opzioni.slice(0, 50).map((o, n) => ({ valore: pulisciValore(o.valore, n), etichetta: txt(o.etichetta, 300), ...pulisciDettaglio(o) })).filter(o => o.etichetta);
              c.opzioni = op.length ? op : cBase.opzioni;
              if (txt(cIn.avvisoDettaglio, 300)) c.avvisoDettaglio = txt(cIn.avvisoDettaglio, 300);
            }
          }
          campi.push(c);
        } else if (!cIn.sistema) {
          const c = pulisciCampoLibero(cIn, chiaviUsate, true);
          c.visibile = visLibera(cIn.visibile);
          campi.push(c);
        }
      });
      pBase.campi.forEach(cb => { if (!tolto(cb.chiave) && !campi.find(c => c.chiave === cb.chiave)) campi.push(clone(cb)); });
      passo.campi = campi;
      if (!passiFinali.find(p => p.id === passo.id)) passiFinali.push(passo);
    } else if (!pIn.sistema) {
      let id = 'extra_' + String(pIn.id || '').replace(/^extra_/, '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 30);
      if (id === 'extra_' || passiFinali.find(p => p.id === id)) id = 'extra_' + Math.random().toString(36).slice(2, 8);
      passiFinali.push({
        id, sistema: false, visibile: visLibera(pIn.visibile),
        titolo: txt(pIn.titolo, 200) || 'Nuova sezione',
        descrizione: txt(pIn.descrizione, 2000),
        campi: (Array.isArray(pIn.campi) ? pIn.campi.slice(0, 60) : []).filter(c => !c.sistema).map(c => {
          const n = pulisciCampoLibero(c, chiaviUsate, true); n.visibile = visLibera(c.visibile); return n;
        })
      });
    }
  });
  base.passi.forEach((pb, idx) => {
    if (tolto('passo:' + pb.id) || passiFinali.find(p => p.id === pb.id)) return;
    const nuovo = clone(pb);
    nuovo.campi = nuovo.campi.filter(c => !tolto(c.chiave));
    passiFinali.splice(Math.min(idx, passiFinali.length), 0, nuovo);
  });
  const primo = passiFinali.findIndex(p => p.id === 'percorso');
  if (primo > 0) passiFinali.unshift(passiFinali.splice(primo, 1)[0]);
  const ultimo = passiFinali.findIndex(p => p.id === 'consensi');
  if (ultimo > -1 && ultimo !== passiFinali.length - 1) passiFinali.push(passiFinali.splice(ultimo, 1)[0]);
  return { versioneSchema: 1, impostazioni: pulisciImpostazioni((input && input.impostazioni) || {}), rimossi, passi: passiFinali };
}

function normalizzaLibero(input) {
  const passiIn = Array.isArray(input && input.passi) ? input.passi.slice(0, 20) : [];
  const chiaviUsate = new Set(['consenso_privacy']);
  let privacy = null;
  const idUsati = new Set();
  const passi = passiIn.map(pIn => {
    let id = String(pIn.id || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 30) || 'sezione';
    while (idUsati.has(id)) id = id + '_' + Math.random().toString(36).slice(2, 5);
    idUsati.add(id);
    const campi = [];
    (Array.isArray(pIn.campi) ? pIn.campi.slice(0, 60) : []).forEach(cIn => {
      if (cIn && cIn.chiave === 'consenso_privacy') {
        if (!privacy) { privacy = campoPrivacy(txt(cIn.etichetta, 1000)); privacy.aiuto = txt(cIn.aiuto, 1000); campi.push(privacy); }
      } else if (cIn) {
        campi.push(pulisciCampoLibero(cIn, chiaviUsate, false));
      }
    });
    return { id, sistema: false, visibile: 'sempre', titolo: txt(pIn.titolo, 200) || 'Nuova sezione', descrizione: txt(pIn.descrizione, 2000), campi };
  });
  // GDPR: il consenso privacy non può mancare in un modulo pubblico che raccoglie dati personali
  if (!privacy) {
    if (!passi.length) passi.push({ id: 'privacy', sistema: false, visibile: 'sempre', titolo: 'Privacy & Invio', descrizione: '', campi: [] });
    passi[passi.length - 1].campi.push(campoPrivacy());
  }
  return { versioneSchema: 1, impostazioni: pulisciImpostazioni((input && input.impostazioni) || {}), passi };
}

export function normalizzaSchema(slug, input, tipo) {
  if ((tipo === 'sistema' || tipo === undefined) && DEFAULTS_SISTEMA[slug]) return normalizzaSistema(slug, input);
  return normalizzaLibero(input);
}

// ---------------------------------------------------------------------------
// Lettura moduli (usata anche dalle pagine pubbliche)
// ---------------------------------------------------------------------------
export async function caricaModulo(env, slug) {
  await assicuraTabelle(env);
  const r = await env.DB.prepare('SELECT f.*, c.nome AS cartella_nome, c.icona AS cartella_icona, c.colore AS cartella_colore FROM moduli_form f LEFT JOIN moduli_cartelle c ON c.id = f.cartella_id WHERE f.slug = ?').bind(slug).first();
  if (!r) return null;
  let grezzo = {};
  try { grezzo = JSON.parse(r.schema_json); } catch (_) { grezzo = {}; }
  const tipo = r.tipo || (DEFAULTS_SISTEMA[slug] ? 'sistema' : 'libero');
  return { ...r, tipo, stato: r.stato || 'bozza', schema: normalizzaSchema(slug, grezzo, tipo) };
}

// Compatibilità con il wizard pubblico: restituisce sempre uno schema valido
export async function caricaSchemaModulo(env, slug = 'iscrizione') {
  try {
    const m = await caricaModulo(env, slug);
    if (m) return { schema: m.schema, versione: m.versione, aggiornato_il: m.aggiornato_il, aggiornato_da: m.aggiornato_da, personalizzato: true, modulo: m };
  } catch (err) {
    console.error('Errore lettura schema modulo:', err);
  }
  return { schema: clone(DEFAULTS_SISTEMA[slug] || SCHEMA_MODELLO_BASE), versione: 0, personalizzato: false };
}

// Riepilogo leggibile delle risposte (CSV, registro, note interne)
export function etichetteCampi(schema) {
  const out = [];
  (schema.passi || []).forEach(p => (p.campi || []).forEach(c => { if (c.tipo !== 'info') out.push({ chiave: c.chiave, etichetta: c.etichetta, tipo: c.tipo, opzioni: c.opzioni || [] }); }));
  return out;
}
// dati (facoltativo): tutte le risposte, per aggiungere la descrizione dell'opzione scelta («Altro: …», Pacchetto I1-quater)
export function valoreLeggibile(campo, v, dati) {
  if (v === undefined || v === null || v === '') return '';
  if (campo.tipo === 'conferma') return v ? 'Sì' : '';
  if (campo.opzioni && campo.opzioni.length) {
    const lista = Array.isArray(v) ? v : [v];
    return lista.map(x => etichettaConDettaglio({ chiave: campo.chiave, opzioni: campo.opzioni }, x, dati)).join(', ');
  }
  return Array.isArray(v) ? v.join(', ') : String(v);
}

// ---------------------------------------------------------------------------
// Azioni (POST) e download CSV (GET)
// ---------------------------------------------------------------------------
async function salvaVersione(env, modulo, nuovoSchema, chi) {
  const versione = Number(modulo.versione || 1) + 1;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO moduli_form_storico (slug, versione, schema_json, salvato_da) VALUES (?, ?, ?, ?)').bind(modulo.slug, Number(modulo.versione || 1), modulo.schema_json, chi),
    env.DB.prepare("UPDATE moduli_form SET schema_json = ?, versione = ?, aggiornato_il = datetime('now'), aggiornato_da = ? WHERE slug = ?").bind(JSON.stringify(nuovoSchema), versione, chi, modulo.slug),
    env.DB.prepare('DELETE FROM moduli_form_storico WHERE slug = ? AND id NOT IN (SELECT id FROM moduli_form_storico WHERE slug = ? ORDER BY id DESC LIMIT 20)').bind(modulo.slug, modulo.slug)
  ]);
}

async function codiceLibero(env, nome) {
  const base = codiceDaNome(nome);
  let k = base, i = 2;
  while (MODULI_SISTEMA[k] || k === 'modello-base' || await env.DB.prepare('SELECT 1 AS x FROM moduli_form WHERE slug = ?').bind(k).first()) {
    k = `${base.slice(0, 46)}-${i++}`;
  }
  return k;
}

async function cartellaValida(env, id) {
  const n = parseInt(id, 10);
  if (!n) return null;
  return await env.DB.prepare('SELECT * FROM moduli_cartelle WHERE id = ?').bind(n).first();
}

function csvCella(v) {
  const s = String(v ?? '');
  return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

async function esportaCsv(env, url) {
  const slug = url.searchParams.get('slug') || '';
  const modulo = await caricaModulo(env, slug);
  if (!modulo) return new Response('Modulo non trovato', { status: 404 });
  const r = await env.DB.prepare('SELECT * FROM moduli_risposte WHERE slug = ? ORDER BY ricevuto_il DESC, id DESC').bind(slug).all();
  const righe = r.results || [];
  const campi = etichetteCampi(modulo.schema);
  const chiaviNote = new Set(campi.map(c => c.chiave));
  const extra = [];
  righe.forEach(x => { let d = {}; try { d = JSON.parse(x.dati_json); } catch (_) {} Object.keys(d).forEach(k => { if (!chiaviNote.has(k) && !chiaviNote.has(chiaveBase(k)) && k !== 'socio_id') { chiaviNote.add(k); extra.push({ chiave: k, etichetta: k, tipo: 'testo', opzioni: [] }); } }); });
  const tutti = campi.concat(extra);
  const testa = ['Ricevuta il', 'Stato'].concat(tutti.map(c => c.etichetta.slice(0, 80)));
  const corpo = righe.map(x => {
    let d = {}; try { d = JSON.parse(x.dati_json); } catch (_) {}
    return [dataIt(x.ricevuto_il), x.stato || ''].concat(tutti.map(c => valoreLeggibile(c, d[c.chiave], d))).map(csvCella).join(';');
  });
  const oggi = new Date().toISOString().slice(0, 10);
  return new Response('\uFEFF' + [testa.map(csvCella).join(';')].concat(corpo).join('\r\n'), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="risposte-${slug}-${oggi}.csv"` }
  });
}

export async function handleFormBuilderPost(request, env, url, user = {}) {
  const vai = (p) => Response.redirect(`${url.origin}${p}`, 302);
  const vaiElenco = (m, cartella) => vai(`/admin?view=5-1&msg=${m}${cartella ? '&cartella=' + encodeURIComponent(cartella) : ''}`);
  const vaiEditor = (s, m) => vai(`/admin?view=5-1&modulo=${encodeURIComponent(s)}&msg=${m}`);
  const vaiRisposte = (s, m) => vai(`/admin?view=5-1&risposte=${encodeURIComponent(s)}&msg=${m}`);
  try {
    await assicuraTabelle(env);
    const azione = url.pathname.replace('/admin/form-builder/', '');
    if (request.method === 'GET' && azione === 'csv') return await esportaCsv(env, url);
    if (request.method !== 'POST') return vai('/admin?view=5-1');

    const f = await request.formData();
    const g = (k) => (f.get(k) || '').toString().trim();
    const chi = (user && user.email) || '';
    const slug = g('slug');
    const modulo = slug ? await caricaModulo(env, slug) : null;

    if (azione === 'salva' || azione === 'ripristina-versione' || azione === 'ripristina-predefinito') {
      if (!modulo) return vaiElenco('non_trovato');
      let nuovo;
      if (azione === 'salva') {
        let dati;
        try { dati = JSON.parse(g('schema_json')); } catch (_) { return vaiEditor(slug, 'json_non_valido'); }
        nuovo = normalizzaSchema(slug, dati, modulo.tipo);
      } else if (azione === 'ripristina-versione') {
        const r = await env.DB.prepare('SELECT schema_json FROM moduli_form_storico WHERE slug = ? AND versione = ?').bind(slug, parseInt(g('versione'), 10) || 0).first();
        if (!r) return vaiEditor(slug, 'versione_non_trovata');
        nuovo = normalizzaSchema(slug, JSON.parse(r.schema_json), modulo.tipo);
      } else {
        if (modulo.tipo !== 'sistema') return vaiEditor(slug, 'azione_non_permessa');
        nuovo = clone(DEFAULTS_SISTEMA[slug]);
      }
      await salvaVersione(env, modulo, nuovo, chi);
      return vaiEditor(slug, azione === 'salva' ? 'salvato' : 'ripristinato');
    }

    if (azione === 'dettagli') {
      if (!modulo) return vaiElenco('non_trovato');
      const titolo = g('titolo').slice(0, 120) || modulo.titolo;
      const descrizione = g('descrizione').slice(0, 500);
      const cart = await cartellaValida(env, g('cartella_id'));
      let cartellaId = modulo.cartella_id, tipo = modulo.tipo, stato = modulo.stato;
      if (cart && modulo.tipo !== 'sistema') {
        cartellaId = cart.id;
        tipo = cart.codice === 'modelli' ? 'modello' : 'libero';
        if (tipo === 'modello') stato = 'bozza';
      }
      await env.DB.prepare('UPDATE moduli_form SET titolo = ?, descrizione = ?, cartella_id = ?, tipo = ?, stato = ? WHERE slug = ?').bind(titolo, descrizione, cartellaId, tipo, stato, slug).run();
      return vaiEditor(slug, 'dettagli_salvati');
    }

    // Scheda «Pagina pubblica»: testi e apertura della pagina /modulo/<codice> (o /iscrizione)
    if (azione === 'pagina') {
      if (!modulo) return vaiElenco('non_trovato');
      const vecchie = pulisciImpostazioni(modulo.schema.impostazioni || {});
      const nuove = pulisciImpostazioni({
        ...vecchie, messaggioConferma: g('messaggio_conferma'), testoInvio: g('testo_invio'),
        pagina: { titolo: g('p_titolo'), introduzione: g('p_introduzione'), notaPiede: g('p_nota'), apertura: g('p_apertura'), chiusura: g('p_chiusura'), testoChiuso: g('p_chiuso'), mostraLogo: g('p_logo') === '1' }
      });
      if (nuove.pagina.apertura && nuove.pagina.chiusura && nuove.pagina.chiusura <= nuove.pagina.apertura) return vaiEditor(slug, 'date_non_valide');
      if (JSON.stringify(nuove) === JSON.stringify(vecchie)) return vaiEditor(slug, 'nessuna_modifica');
      await salvaVersione(env, modulo, normalizzaSchema(slug, { ...modulo.schema, impostazioni: nuove }, modulo.tipo), chi);
      return vaiEditor(slug, 'pagina_salvata');
    }

    // Scheda «Email automatiche»: quali template partono, per quale evento e verso chi (tabella email_regole)
    if (azione === 'email') {
      if (!modulo) return vaiElenco('non_trovato');
      await assicuraTabelleEmail(env);
      const rt = await env.DB.prepare('SELECT codice FROM email_template').all();
      const esistenti = new Set((rt.results || []).map(t => t.codice));
      let ricevuta = false;
      for (const [evento, ambito, def] of eventiDelModulo(modulo)) {
        const righe = def.destinatari.map(dest => {
          const k = `r_${evento}_${dest}_`;
          return { destinatario: dest, attiva: g(k + 'attiva') === '1', template_codice: esistenti.has(g(k + 'tpl')) ? g(k + 'tpl') : '', indirizzi: g(k + 'ind') };
        }).filter(r => r.template_codice);
        if (evento === 'invio_ricevuto') ricevuta = righe.some(r => r.destinatario === 'compilante' && r.attiva);
        await salvaRegole(env, ambito, evento, righe);
      }
      const vecchie = pulisciImpostazioni(modulo.schema.impostazioni || {});
      const nuove = { ...vecchie, emailNotifica: txt(g('email_notifica'), 300), ricevuta };
      if (JSON.stringify(nuove) !== JSON.stringify(vecchie)) {
        await salvaVersione(env, modulo, normalizzaSchema(slug, { ...modulo.schema, impostazioni: nuove }, modulo.tipo), chi);
      }
      return vaiEditor(slug, 'email_salvate');
    }

    if (azione === 'crea' || azione === 'duplica') {
      let nome, cart, schema, descrizione;
      if (azione === 'crea') {
        nome = g('titolo').slice(0, 120);
        if (!nome) return vaiElenco('nome_mancante');
        cart = await cartellaValida(env, g('cartella_id'));
        descrizione = g('descrizione').slice(0, 500);
        const base = g('base');
        if (base === 'vuoto') schema = clone(SCHEMA_VUOTO);
        else {
          const sorgente = await caricaModulo(env, base.replace(/^(modello|copia):/, ''));
          schema = sorgente && sorgente.tipo !== 'sistema' ? sorgente.schema : clone(SCHEMA_MODELLO_BASE);
        }
      } else {
        if (!modulo || modulo.tipo === 'sistema') return vaiElenco('azione_non_permessa');
        nome = `${modulo.titolo} (copia)`.slice(0, 120);
        cart = await cartellaValida(env, modulo.cartella_id);
        descrizione = modulo.descrizione || '';
        schema = modulo.schema;
      }
      const tipo = cart && cart.codice === 'modelli' ? 'modello' : 'libero';
      const nuovoSlug = await codiceLibero(env, nome);
      await env.DB.prepare("INSERT INTO moduli_form (slug, titolo, schema_json, versione, tipo, stato, descrizione, cartella_id, aggiornato_il, aggiornato_da, creato_il) VALUES (?, ?, ?, 1, ?, 'bozza', ?, ?, datetime('now'), ?, datetime('now'))")
        .bind(nuovoSlug, nome, JSON.stringify(normalizzaSchema(nuovoSlug, schema, tipo)), tipo, descrizione, cart ? cart.id : null, chi).run();
      return vaiEditor(nuovoSlug, azione === 'crea' ? 'creato' : 'duplicato');
    }

    if (azione === 'stato') {
      if (!modulo || modulo.tipo === 'sistema') return vaiElenco('azione_non_permessa');
      const valore = g('valore');
      if (!STATI_MODULO[valore] || (modulo.tipo === 'modello' && valore === 'pubblicato')) return vaiElenco('azione_non_permessa', modulo.cartella_id);
      await env.DB.prepare('UPDATE moduli_form SET stato = ? WHERE slug = ?').bind(valore, slug).run();
      return vaiElenco('stato_' + valore, modulo.cartella_id);
    }

    if (azione === 'sposta') {
      if (!modulo || modulo.tipo === 'sistema') return vaiElenco('azione_non_permessa');
      const cart = await cartellaValida(env, g('cartella_id'));
      if (!cart) return vaiElenco('cartella_non_trovata');
      const tipo = cart.codice === 'modelli' ? 'modello' : 'libero';
      const stato = tipo === 'modello' ? 'bozza' : modulo.stato;
      await env.DB.prepare('UPDATE moduli_form SET cartella_id = ?, tipo = ?, stato = ? WHERE slug = ?').bind(cart.id, tipo, stato, slug).run();
      return vaiElenco('spostato', cart.id);
    }

    if (azione === 'elimina') {
      if (!modulo || modulo.tipo === 'sistema' || slug === 'modello-base') return vaiElenco('azione_non_permessa');
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM moduli_risposte WHERE slug = ?').bind(slug).first();
      if (n && n.n > 0) return vaiElenco('ha_risposte', modulo.cartella_id);
      await env.DB.batch([
        env.DB.prepare('DELETE FROM moduli_form_storico WHERE slug = ?').bind(slug),
        env.DB.prepare('DELETE FROM moduli_form WHERE slug = ?').bind(slug)
      ]);
      return vaiElenco('eliminato', modulo.cartella_id);
    }

    if (azione === 'cartella-salva') {
      const nome = g('nome').slice(0, 60);
      if (!nome) return vaiElenco('nome_mancante');
      const icona = Array.from(g('icona')).slice(0, 4).join('') || '📁';
      const colore = /^#[0-9a-f]{6}$/i.test(g('colore')) ? g('colore') : '#6B21A8';
      const esistente = await cartellaValida(env, g('id'));
      if (esistente) {
        await env.DB.prepare('UPDATE moduli_cartelle SET nome = ?, icona = ?, colore = ? WHERE id = ?').bind(nome, icona, colore, esistente.id).run();
        return vaiElenco('cartella_salvata');
      }
      const codice = 'c-' + codiceDaNome(nome).slice(0, 30) + '-' + Date.now().toString(36);
      await env.DB.prepare('INSERT INTO moduli_cartelle (codice, nome, icona, colore, ordine, sistema) VALUES (?, ?, ?, ?, (SELECT COALESCE(MAX(ordine), 0) + 1 FROM moduli_cartelle WHERE ordine < 99), 0)').bind(codice, nome, icona, colore).run();
      return vaiElenco('cartella_creata');
    }

    if (azione === 'cartella-elimina') {
      const cart = await cartellaValida(env, g('id'));
      if (!cart || cart.sistema) return vaiElenco('azione_non_permessa');
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM moduli_form WHERE cartella_id = ?').bind(cart.id).first();
      if (n && n.n > 0) return vaiElenco('cartella_non_vuota');
      await env.DB.prepare('DELETE FROM moduli_cartelle WHERE id = ?').bind(cart.id).run();
      return vaiElenco('cartella_eliminata');
    }

    if (azione === 'risposta-stato' || azione === 'risposta-elimina') {
      const id = parseInt(g('id'), 10) || 0;
      if (azione === 'risposta-elimina') {
        await env.DB.prepare('DELETE FROM moduli_risposte WHERE id = ? AND slug = ?').bind(id, slug).run();
        return vaiRisposte(slug, 'risposta_eliminata');
      }
      const valore = ['nuova', 'letta', 'archiviata'].includes(g('valore')) ? g('valore') : 'letta';
      await env.DB.prepare('UPDATE moduli_risposte SET stato = ? WHERE id = ? AND slug = ?').bind(valore, id, slug).run();
      return vaiRisposte(slug, 'risposta_aggiornata');
    }

    return vaiElenco('azione_sconosciuta');
  } catch (err) {
    console.error('Errore Form Builder:', err);
    return vaiElenco('errore_db');
  }
}

// ---------------------------------------------------------------------------
// Viste
// ---------------------------------------------------------------------------
const MESSAGGI = {
  salvato: ['ok', '✓ Modulo salvato: la nuova versione è già attiva sulla pagina pubblica.'],
  ripristinato: ['ok', '✓ Versione ripristinata correttamente.'],
  dettagli_salvati: ['ok', '✓ Dettagli del modulo aggiornati.'],
  pagina_salvata: ['ok', '✓ Pagina pubblica aggiornata: i nuovi testi sono già online.'],
  email_salvate: ['ok', '✓ Email automatiche salvate: da ora partono con queste regole.'],
  nessuna_modifica: ['ok', 'Nessuna modifica da salvare.'],
  date_non_valide: ['err', 'La chiusura deve essere successiva all\'apertura: nessuna modifica salvata.'],
  creato: ['ok', '✓ Modulo creato in bozza: personalizzalo, salvalo e poi pubblicalo dalla sua cartella.'],
  duplicato: ['ok', '✓ Copia creata in bozza.'],
  stato_pubblicato: ['ok', '✓ Modulo pubblicato: ora è raggiungibile dal suo link.'],
  stato_bozza: ['ok', '✓ Modulo riportato in bozza: il link pubblico non è più attivo.'],
  stato_archiviato: ['ok', '✓ Modulo archiviato: il link pubblico non è più attivo, le risposte restano consultabili.'],
  spostato: ['ok', '✓ Modulo spostato.'],
  eliminato: ['ok', '✓ Modulo eliminato.'],
  cartella_creata: ['ok', '✓ Cartella creata.'],
  cartella_salvata: ['ok', '✓ Cartella aggiornata.'],
  cartella_eliminata: ['ok', '✓ Cartella eliminata.'],
  risposta_aggiornata: ['ok', '✓ Risposta aggiornata.'],
  risposta_eliminata: ['ok', '✓ Risposta eliminata definitivamente.'],
  nome_mancante: ['err', 'Scrivi un nome: nessuna modifica salvata.'],
  ha_risposte: ['err', 'Questo modulo ha già raccolto risposte: per non perderle puoi archiviarlo, non eliminarlo.'],
  cartella_non_vuota: ['err', 'La cartella contiene ancora dei moduli: spostali prima di eliminarla.'],
  cartella_non_trovata: ['err', 'Cartella non trovata.'],
  non_trovato: ['err', 'Modulo non trovato.'],
  azione_non_permessa: ['err', 'Azione non permessa per questo modulo.'],
  json_non_valido: ['err', 'Dati del modulo non leggibili: nessuna modifica salvata.'],
  versione_non_trovata: ['err', 'Versione non trovata nello storico.'],
  errore_db: ['err', 'Errore di salvataggio su D1: nessuna modifica applicata.'],
  azione_sconosciuta: ['err', 'Azione non riconosciuta.']
};

function avviso(msg) {
  const m = MESSAGGI[msg];
  return m ? `<div class="fb-avviso ${m[0]}" role="status">${esc(m[1])}</div>` : '';
}

function stili(colore) {
  return `
  <style>
    .fb-wrap { max-width: 1400px; margin: 0 auto; }
    .fb-titolo { font-family:'Outfit',sans-serif; color:#f4f4f5; font-size:1.5rem; margin:0 0 0.3rem; }
    .fb-sotto { color:#a1a1aa; font-size:0.88rem; margin:0; max-width:760px; line-height:1.45; }
    .fb-testa { display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; flex-wrap:wrap; margin-bottom:1.25rem; }
    .fb-azioni { display:flex; gap:0.5rem; flex-wrap:wrap; align-items:center; }
    .fb-btn { background:#181922; border:1px solid #272a37; color:#e4e4e7; padding:0.5rem 0.9rem; border-radius:6px; font-size:0.82rem; cursor:pointer; font-family:inherit; display:inline-flex; align-items:center; gap:0.35rem; text-decoration:none; line-height:1.2; }
    .fb-btn:hover { border-color:${colore}; }
    .fb-btn-primary { background:${colore}; border-color:${colore}; color:#fff; font-weight:600; }
    .fb-btn-danger:hover { border-color:#ef4444; color:#fca5a5; }
    .fb-btn-mini { padding:0.28rem 0.55rem; font-size:0.75rem; }
    .fb-btn[disabled] { opacity:0.35; cursor:not-allowed; }
    .fb-card { background:#13141b; border:1px solid #272a37; border-radius:12px; padding:1rem 1.1rem; margin-bottom:0.9rem; }
    .fb-avviso { padding:0.8rem 1rem; border-radius:8px; font-size:0.88rem; margin-bottom:1rem; font-weight:600; }
    .fb-avviso.ok { background:rgba(16,185,129,0.18); border:1px solid #10b981; color:#a7f3d0; animation:fbSvanisci 0.6s ease 10s forwards; overflow:hidden; }
    @keyframes fbSvanisci { to { opacity:0; max-height:0; padding-top:0; padding-bottom:0; margin-bottom:0; border-width:0; } }
    .fb-avviso.err { background:rgba(239,68,68,0.16); border:1px solid #ef4444; color:#fecaca; }
    .fb-stato { display:inline-flex; align-items:center; gap:0.3rem; font-size:0.7rem; font-weight:700; padding:2px 9px; border-radius:999px; border:1px solid currentColor; white-space:nowrap; }
    .fb-badge { font-size:0.66rem; padding:1px 7px; border-radius:999px; border:1px solid #333645; color:#a1a1aa; margin-left:0.3rem; white-space:nowrap; }
    .fb-badge-sys { border-color:${colore}aa; color:${colore}; font-weight:600; }
    .fb-badge-req { border-color:#ef444488; color:#f87171; }
    .fb-modal { display:none; position:fixed; inset:0; background:rgba(0,0,0,0.7); z-index:1000; align-items:flex-start; justify-content:center; padding:2rem 1rem; overflow-y:auto; }
    .fb-modal.aperto { display:flex; }
    .fb-box { background:#13141b; border:1px solid #272a37; border-radius:12px; width:100%; max-width:620px; padding:1.4rem; }
    .fb-box-largo { max-width:960px; }
    /* Popup cartella: al centro, tinto col colore della cartella, cresce con i moduli fino all'80% dello schermo */
    #fb-modal-cartella.aperto { align-items:center; }
    #fb-modal-cartella .fb-box { --tinta:${colore}; display:flex; flex-direction:column; max-height:80vh; border-top:4px solid var(--tinta); background:#16131f; background:color-mix(in srgb, var(--tinta) 14%, #13141b); border-color:color-mix(in srgb, var(--tinta) 45%, #272a37); }
    #fb-modal-cartella #fb-mc-lista { overflow-y:auto; min-height:0; margin-right:-0.5rem; padding-right:0.5rem; }
    body.light-theme #fb-modal-cartella .fb-box { background:#f6f2fb !important; background:color-mix(in srgb, var(--tinta) 9%, #ffffff) !important; border-color:color-mix(in srgb, var(--tinta) 40%, #cbd5e1) !important; }
    @media (max-width: 600px) { #fb-modal-cartella { padding:0.75rem; } #fb-modal-cartella .fb-box { max-height:90vh; } }
    .fb-box h3 { font-family:'Outfit',sans-serif; color:#f4f4f5; margin:0 0 1rem; }
    .fb-lab { display:flex; flex-direction:column; gap:0.3rem; font-size:0.78rem; color:#a1a1aa; margin-bottom:0.75rem; }
    .fb-input { background:#0d0e13; border:1px solid #272a37; color:#f4f4f5; padding:0.55rem 0.65rem; border-radius:6px; font-size:0.86rem; font-family:inherit; width:100%; box-sizing:border-box; }
    .fb-input:focus { outline:none; border-color:${colore}; }
    .fb-input[disabled] { opacity:0.5; }
    .fb-2col { display:grid; grid-template-columns:1fr 1fr; gap:0.75rem; }
    @media (max-width: 640px) { .fb-2col { grid-template-columns:1fr; } }
    .fb-chiudi-riga { display:flex; justify-content:flex-end; gap:0.5rem; margin-top:1.1rem; flex-wrap:wrap; }
    .fb-muted { color:#a1a1aa; font-size:0.78rem; }
    details.fb-tips { border:1px solid ${colore}55; background:${colore}12; border-radius:8px; padding:0.6rem 0.9rem; margin-bottom:1rem; font-size:0.83rem; color:#d4d4d8; }
    details.fb-tips summary { cursor:pointer; font-weight:600; color:#e4e4e7; }
    details.fb-tips ul { margin:0.5rem 0 0.2rem 1.1rem; padding:0; line-height:1.5; }
    body.light-theme .fb-titolo, body.light-theme .fb-box h3 { color:#18181b; }
    body.light-theme .fb-sotto, body.light-theme .fb-muted, body.light-theme .fb-lab { color:#52525b; }
    body.light-theme .fb-card, body.light-theme .fb-box { background:#ffffff; border-color:#e4e4e7; }
    body.light-theme .fb-input { background:#f8f8fa; border-color:#d4d4d8; color:#18181b; }
    body.light-theme .fb-btn { background:#f4f4f5; border-color:#d4d4d8; color:#27272a; }
    body.light-theme .fb-btn-primary { background:${colore}; border-color:${colore}; color:#fff; }
    body.light-theme .fb-avviso.ok { background:#dcfce7; border-color:#16a34a; color:#14532d; }
    body.light-theme .fb-avviso.err { background:#fee2e2; border-color:#dc2626; color:#7f1d1d; }
    body.light-theme .fb-badge { border-color:#d4d4d8; color:#52525b; }
    body.light-theme .fb-badge-req { border-color:#fca5a5; color:#b91c1c; }
    body.light-theme details.fb-tips { color:#3f3f46; background:${colore}0f; }
    body.light-theme details.fb-tips summary { color:#18181b; }
  </style>`;
}

function badgeStato(stato) {
  const s = STATI_MODULO[stato] || STATI_MODULO.bozza;
  return `<span class="fb-stato" style="color:${s.colore};">● ${esc(s.label)}</span>`;
}

function linkPubblico(m) {
  if (m.tipo === 'sistema') return (MODULI_SISTEMA[m.slug] || {}).pubblico || '';
  if (m.tipo === 'modello') return '';
  return '/modulo/' + m.slug;
}

const EMOJI_CARTELLE = ['🪪', '👥', '🎓', '🧒', '🎭', '🎟️', '🍽️', '🔪', '🕵️', '🎤', '🎬', '🎶', '💃', '📚', '🎨', '🏛️', '🤝', '❤️', '🌟', '📅', '📣', '🎄', '☀️', '🏕️', '🧩', '📐', '📁', '🗂️', '📝', '💶', '🏆', '🍷'];
const COLORI_CARTELLE = ['#1E40AF', '#15803D', '#881337', '#B45309', '#6B21A8', '#334155', '#0E7490', '#BE185D'];

// ------------------------------ ELENCO (cartelle) ------------------------------
async function vistaElenco(env, settings, url) {
  const colore = settings.colore_area_5 || '#6B21A8';
  const [rc, rm, rr] = await Promise.all([
    env.DB.prepare('SELECT * FROM moduli_cartelle ORDER BY ordine, nome').all(),
    env.DB.prepare('SELECT slug, titolo, tipo, stato, descrizione, cartella_id, versione, aggiornato_il FROM moduli_form ORDER BY titolo COLLATE NOCASE').all(),
    env.DB.prepare("SELECT slug, COUNT(*) AS n, SUM(CASE WHEN stato = 'nuova' THEN 1 ELSE 0 END) AS nuove FROM moduli_risposte GROUP BY slug").all()
  ]);
  const cartelle = rc.results || [];
  const conteggi = {};
  (rr.results || []).forEach(x => { conteggi[x.slug] = { n: x.n, nuove: x.nuove || 0 }; });
  const idCartelle = new Set(cartelle.map(c => c.id));
  const moduli = (rm.results || []).map(m => ({
    ...m, tipo: m.tipo || 'libero', stato: m.stato || 'bozza',
    cartella_id: idCartelle.has(m.cartella_id) ? m.cartella_id : 0,
    link: linkPubblico({ ...m, tipo: m.tipo || 'libero' }),
    collegato: (MODULI_SISTEMA[m.slug] || {}).collegato || '',
    // I1-sexies: i moduli di sistema (es. iscrizione) si leggono nel fascicolo di 1.1, non qui:
    // in 5.1 non mostrano alcun numero di risposte, così il bollino della cartella non resta acceso per sempre.
    risposte: (m.tipo || 'libero') === 'libero' ? (conteggi[m.slug] || { n: 0, nuove: 0 }) : { n: 0, nuove: 0 },
    data: dataIt(m.aggiornato_il)
  }));
  if (moduli.some(m => !m.cartella_id)) cartelle.push({ id: 0, nome: 'Senza cartella', icona: '🗃️', colore: '#71717a', sistema: 1, virtuale: true });

  const tessere = cartelle.map(c => {
    const dentro = moduli.filter(m => m.cartella_id === c.id);
    const pub = dentro.filter(m => m.stato === 'pubblicato').length;
    const boz = dentro.filter(m => m.stato === 'bozza').length;
    const nuove = dentro.reduce((s, m) => s + (m.risposte.nuove || 0), 0);
    return `
      <div class="fb-cartella-cella" style="--cc:${esc(c.colore || colore)};--cct:${leggibileSu(c.colore || colore, '#1a1b24')};--cctl:${leggibileSu(c.colore || colore, '#f1f5f9')};">
      <div class="fb-cartella" data-apri-cartella="${c.id}" tabindex="0" role="button">
        <div class="fb-cartella-icona">${esc(c.icona || '📁')}</div>
        <div class="fb-cartella-nome">${esc(c.nome)}</div>
        <div class="fb-cartella-info">${dentro.length} ${dentro.length === 1 ? 'modulo' : 'moduli'}${pub ? ` · ${pub} pubblicat${pub === 1 ? 'o' : 'i'}` : ''}${boz ? ` · ${boz} bozz${boz === 1 ? 'a' : 'e'}` : ''}</div>
        ${nuove ? `<span class="fb-cartella-nuove">${nuove} nuov${nuove === 1 ? 'a risposta' : 'e risposte'}</span>` : ''}
        <div class="fb-cartella-apri">Apri cartella →</div>
      </div>
      ${c.virtuale ? '' : `<button type="button" class="fb-cartella-mod" data-mod-cartella="${c.id}" title="Modifica cartella" aria-label="Modifica la cartella ${esc(c.nome)}">✏️</button>`}
      </div>`;
  }).join('');

  const opzCartelle = cartelle.filter(c => !c.virtuale).map(c => `<option value="${c.id}">${esc(c.icona || '📁')} ${esc(c.nome)}</option>`).join('');
  const basi = moduli.filter(m => m.tipo === 'modello').map(m => `<option value="modello:${esc(m.slug)}"${m.slug === 'modello-base' ? ' selected' : ''}>📐 ${esc(m.titolo)}</option>`).join('')
    + moduli.filter(m => m.tipo === 'libero').map(m => `<option value="copia:${esc(m.slug)}">⧉ Copia di: ${esc(m.titolo)}</option>`).join('')
    + '<option value="vuoto">▫️ Modulo vuoto (solo consenso privacy)</option>';

  const dati = JSON.stringify({ cartelle, moduli, stati: STATI_MODULO, apri: url.searchParams.get('cartella') || '' }).replace(/</g, '\\u003c');

  return `${stili(colore)}
  <style>
    .fb-cerca { position:relative; margin-bottom:1.1rem; max-width:520px; }
    .fb-risultati { margin-top:0.5rem; }
    .fb-griglia { display:grid; grid-template-columns:repeat(auto-fill, minmax(240px, 1fr)); gap:1.1rem; }
    .fb-cartella { position:relative; background:#111218; border:1px solid #1e2029; border-top:3px solid var(--cc); border-radius:10px; padding:1.2rem 1.2rem 1rem; cursor:pointer; transition:transform .15s ease, border-color .15s ease; display:flex; flex-direction:column; gap:0.35rem; min-height:150px; }
    .fb-cartella:hover, .fb-cartella:focus-visible { transform:translateY(-2px); border-color:var(--cc); outline:none; }
    .fb-cartella-icona { width:46px; height:46px; border-radius:12px; display:flex; align-items:center; justify-content:center; font-size:1.55rem; background:color-mix(in srgb, var(--cc) 22%, transparent); }
    .fb-cartella-nome { font-family:'Outfit',sans-serif; font-weight:600; color:#fff; font-size:1.05rem; margin-top:0.35rem; }
    .fb-cartella-info { color:#a1a1aa; font-size:0.8rem; }
    .fb-cartella-cella { position:relative; display:flex; }
    .fb-cartella-cella > .fb-cartella { flex:1; }
    .fb-cartella-apri { margin-top:auto; padding-top:0.5rem; font-size:0.8rem; font-weight:600; color:var(--cct); }
    .fb-cartella-mod { position:absolute; top:0.7rem; right:0.7rem; background:transparent; border:1px solid transparent; border-radius:6px; cursor:pointer; padding:0.2rem 0.35rem; font-size:0.8rem; opacity:0.55; }
    .fb-cartella-mod:hover { opacity:1; border-color:#333645; }
    .fb-cartella-nuove { align-self:flex-start; font-size:0.7rem; font-weight:700; color:#fff; background:#dc2626; border-radius:999px; padding:1px 8px; }
    .fb-riga { display:flex; align-items:center; gap:0.75rem; padding:0.75rem 0.85rem; border:1px solid #1e2029; border-radius:9px; background:#0d0e13; margin-top:0.5rem; flex-wrap:wrap; }
    .fb-riga-main { flex:1; min-width:220px; }
    .fb-riga-nome { color:#f4f4f5; font-weight:600; font-size:0.92rem; }
    .fb-riga-meta { color:#a1a1aa; font-size:0.75rem; margin-top:0.2rem; line-height:1.45; }
    .fb-riga-meta a { color:inherit; }
    .fb-riga-az { display:flex; gap:0.35rem; align-items:center; flex-wrap:wrap; }
    .fb-sel-az { width:auto; padding:0.3rem 0.5rem; font-size:0.75rem; }
    .fb-emoji { display:flex; flex-wrap:wrap; gap:0.3rem; margin-bottom:0.5rem; }
    .fb-emoji button, .fb-colori button { width:34px; height:34px; border-radius:8px; border:1px solid #272a37; background:#0d0e13; cursor:pointer; font-size:1.1rem; }
    .fb-emoji button.attivo, .fb-colori button.attivo { outline:2px solid ${colore}; outline-offset:1px; }
    .fb-colori { display:flex; flex-wrap:wrap; gap:0.3rem; align-items:center; }
    body.light-theme .fb-cartella { background:#fff; border-color:#e4e4e7; border-top-color:var(--cc); }
    body.light-theme .fb-cartella-nome, body.light-theme .fb-riga-nome { color:#18181b; }
    body.light-theme .fb-cartella-info, body.light-theme .fb-riga-meta { color:#52525b; }
    body.light-theme .fb-cartella-apri { color:var(--cctl); }
    body.light-theme .fb-riga { background:#f8f8fa; border-color:#e4e4e7; }
    body.light-theme .fb-emoji button, body.light-theme .fb-colori button { background:#f4f4f5; border-color:#d4d4d8; }
  </style>
  <div class="fb-wrap">
    <div class="fb-testa">
      <div>
        <h1 class="fb-titolo">5.1 Form Builder Dinamico</h1>
        <p class="fb-sotto">La fabbrica dei moduli: crea, salva e pubblica moduli online senza toccare il codice. Apri una cartella per gestirne i moduli.</p>
      </div>
      <div class="fb-azioni">
        <button type="button" class="fb-btn" id="fb-nuova-cartella">＋ Nuova cartella</button>
        <button type="button" class="fb-btn fb-btn-primary" id="fb-nuovo-modulo">＋ Crea nuovo modulo</button>
      </div>
    </div>
    ${avviso(url.searchParams.get('msg'))}
    <div class="fb-cerca">
      <input type="search" class="fb-input" id="fb-cerca" placeholder="🔎 Cerca un modulo…" autocomplete="off">
      <div class="fb-risultati" id="fb-risultati"></div>
    </div>
    <div class="fb-griglia">${tessere}</div>
  </div>

  <!-- Popup cartella -->
  <div class="fb-modal" id="fb-modal-cartella" role="dialog" aria-modal="true" aria-labelledby="fb-mc-titolo">
    <div class="fb-box fb-box-largo">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;">
        <h3 id="fb-mc-titolo" style="margin:0;"></h3>
        <div class="fb-azioni">
          <button type="button" class="fb-btn fb-btn-primary fb-btn-mini" id="fb-mc-nuovo">＋ Nuovo modulo qui</button>
          <button type="button" class="fb-btn fb-btn-mini" data-chiudi="fb-modal-cartella">✕ Chiudi</button>
        </div>
      </div>
      <div class="fb-azioni" style="margin-top:0.9rem;" id="fb-mc-filtri"></div>
      <div id="fb-mc-lista"></div>
    </div>
  </div>

  <!-- Nuovo modulo -->
  <div class="fb-modal" id="fb-modal-nuovo">
    <form class="fb-box" method="POST" action="/admin/form-builder/crea">
      <h3>＋ Crea nuovo modulo</h3>
      <label class="fb-lab">Nome del modulo *<input class="fb-input" name="titolo" required maxlength="120" placeholder="es. Laboratorio bambini"></label>
      <div class="fb-2col">
        <label class="fb-lab">Cartella<select class="fb-input" name="cartella_id" id="fb-nuovo-cartella">${opzCartelle}</select></label>
        <label class="fb-lab">Parti da<select class="fb-input" name="base" id="fb-nuovo-base">${basi}</select></label>
      </div>
      <label class="fb-lab">Descrizione interna (facoltativa)<input class="fb-input" name="descrizione" maxlength="500" placeholder="A cosa serve, per chi è"></label>
      <p class="fb-muted" style="margin:0;">Il modulo nasce in <b>bozza</b>: lo pubblichi quando è pronto. Il consenso privacy è sempre incluso. Se lo crei nella cartella "Modelli di partenza" diventa un modello riutilizzabile.</p>
      <div class="fb-chiudi-riga">
        <button type="button" class="fb-btn" data-chiudi="fb-modal-nuovo">Annulla</button>
        <button type="submit" class="fb-btn fb-btn-primary">Crea e apri il builder</button>
      </div>
    </form>
  </div>

  <!-- Cartella: crea / modifica -->
  <div class="fb-modal" id="fb-modal-edit-cartella">
    <div class="fb-box">
      <form method="POST" action="/admin/form-builder/cartella-salva" id="fb-form-cartella">
        <h3 id="fb-ec-titolo">Nuova cartella</h3>
        <input type="hidden" name="id" id="fb-ec-id">
        <label class="fb-lab">Nome *<input class="fb-input" name="nome" id="fb-ec-nome" required maxlength="60" placeholder="es. Cene con Delitto"></label>
        <div class="fb-lab">Icona
          <div class="fb-emoji" id="fb-ec-emoji">${EMOJI_CARTELLE.map(e => `<button type="button" data-emoji="${e}">${e}</button>`).join('')}</div>
          <input class="fb-input" name="icona" id="fb-ec-icona" maxlength="8" placeholder="o incolla un'emoji" style="max-width:260px;">
        </div>
        <div class="fb-lab">Colore
          <div class="fb-colori" id="fb-ec-colori">${COLORI_CARTELLE.map(c => `<button type="button" data-colore="${c}" style="background:${c};" aria-label="${c}"></button>`).join('')}
            <input type="color" name="colore" id="fb-ec-colore" value="${colore}" style="width:44px;height:34px;border:none;background:none;cursor:pointer;" title="Colore personalizzato">
          </div>
        </div>
      </form>
      <div class="fb-chiudi-riga" style="justify-content:space-between;">
        <form method="POST" action="/admin/form-builder/cartella-elimina" id="fb-ec-elimina" onsubmit="return confirm('Eliminare questa cartella vuota?');">
          <input type="hidden" name="id" id="fb-ec-elimina-id">
          <button type="submit" class="fb-btn fb-btn-danger">🗑️ Elimina cartella</button>
        </form>
        <div class="fb-azioni">
          <button type="button" class="fb-btn" data-chiudi="fb-modal-edit-cartella">Annulla</button>
          <button type="submit" form="fb-form-cartella" class="fb-btn fb-btn-primary">💾 Salva cartella</button>
        </div>
      </div>
    </div>
  </div>

  <form id="fb-form-azione" method="POST" style="display:none;">
    <input type="hidden" name="slug" id="fb-az-slug"><input type="hidden" name="valore" id="fb-az-valore"><input type="hidden" name="cartella_id" id="fb-az-cartella">
  </form>
  <script type="application/json" id="fb-dati-elenco">${dati}</script>
  <script>var __name = function (f) { return f; };(${clientElenco.toString()})();</script>`;
}

function clientElenco() {
  var D = JSON.parse(document.getElementById('fb-dati-elenco').textContent);
  var $ = function (id) { return document.getElementById(id); };
  var e = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cartellaAperta = null, filtro = 'attivi';

  function stato(m) { var s = D.stati[m.stato] || D.stati.bozza; return '<span class="fb-stato" style="color:' + s.colore + ';">● ' + e(s.label) + '</span>'; }
  function cartellaDi(id) { return D.cartelle.filter(function (c) { return c.id === id; })[0]; }

  function riga(m, conCartella) {
    var meta = [];
    if (m.tipo === 'sistema') meta.push('🔒 Modulo di sistema → ' + e(m.collegato));
    if (m.link) meta.push(m.stato === 'pubblicato' ? '<a href="' + e(m.link) + '" target="_blank" rel="noopener">' + e(m.link) + '</a>' : e(m.link) + ' (non attivo)');
    if (m.tipo === 'modello') meta.push('📐 Modello di partenza (non pubblicabile)');
    meta.push('v' + e(m.versione) + ' · ' + e(m.data));
    if (conCartella) { var c = cartellaDi(m.cartella_id); if (c) meta.push(e(c.icona) + ' ' + e(c.nome)); }
    if (m.descrizione) meta.push(e(m.descrizione));

    var az = '<a class="fb-btn fb-btn-mini" href="/admin?view=5-1&modulo=' + encodeURIComponent(m.slug) + '">✏️ Modifica</a>';
    if (m.tipo === 'libero') az += '<a class="fb-btn fb-btn-mini" href="/admin?view=5-1&risposte=' + encodeURIComponent(m.slug) + '">📥 Risposte ' + m.risposte.n + (m.risposte.nuove ? ' <b style="color:#ef4444;">(' + m.risposte.nuove + ' nuove)</b>' : '') + '</a>';
    if (m.tipo === 'sistema') az += '<a class="fb-btn fb-btn-mini" href="/admin?view=1-1">📥 Vai a 1.1</a>';
    if (m.link && m.stato === 'pubblicato') az += '<button type="button" class="fb-btn fb-btn-mini" data-copia="' + e(m.link) + '">🔗 Copia link</button>';
    if (m.tipo === 'modello') az += '<button type="button" class="fb-btn fb-btn-mini" data-usa-base="' + e(m.slug) + '">＋ Usa come base</button>';
    if (m.tipo !== 'sistema') {
      var o = '<option value="">Altre azioni…</option>';
      if (m.tipo === 'libero' && m.stato !== 'pubblicato') o += '<option value="stato:pubblicato">🟢 Pubblica</option>';
      if (m.stato !== 'bozza') o += '<option value="stato:bozza">🟠 Riporta in bozza</option>';
      if (m.stato !== 'archiviato') o += '<option value="stato:archiviato">🗄️ Archivia</option>';
      o += '<option value="duplica">⧉ Duplica</option>';
      D.cartelle.forEach(function (c) { if (!c.virtuale && c.id !== m.cartella_id) o += '<option value="sposta:' + c.id + '">↪ Sposta in ' + e(c.icona) + ' ' + e(c.nome) + '</option>'; });
      if (m.slug !== 'modello-base') o += '<option value="elimina">🗑️ Elimina</option>';
      az += '<select class="fb-input fb-sel-az" data-azioni="' + e(m.slug) + '" aria-label="Altre azioni">' + o + '</select>';
    }
    return '<div class="fb-riga"><div class="fb-riga-main"><div class="fb-riga-nome">' + e(m.titolo) + ' ' + stato(m) + '</div><div class="fb-riga-meta">' + meta.join(' · ') + '</div></div><div class="fb-riga-az">' + az + '</div></div>';
  }

  function disegnaCartella() {
    var c = cartellaDi(cartellaAperta); if (!c) return;
    var tutti = D.moduli.filter(function (m) { return m.cartella_id === c.id; });
    var arch = tutti.filter(function (m) { return m.stato === 'archiviato'; }).length;
    var lista = tutti.filter(function (m) { return filtro === 'tutti' ? true : (filtro === 'archiviati' ? m.stato === 'archiviato' : m.stato !== 'archiviato'); });
    $('fb-mc-titolo').innerHTML = '<span style="font-size:1.4rem;">' + e(c.icona) + '</span> ' + e(c.nome);
    if (/^#[0-9a-f]{6}$/i.test(c.colore || '')) document.querySelector('#fb-modal-cartella .fb-box').style.setProperty('--tinta', c.colore);
    else document.querySelector('#fb-modal-cartella .fb-box').style.removeProperty('--tinta');
    $('fb-mc-nuovo').style.display = c.virtuale ? 'none' : '';
    var f = [['attivi', 'Attivi (' + (tutti.length - arch) + ')'], ['archiviati', '🗄️ Archiviati (' + arch + ')'], ['tutti', 'Tutti (' + tutti.length + ')']];
    $('fb-mc-filtri').innerHTML = f.map(function (x) { return '<button type="button" class="fb-btn fb-btn-mini' + (filtro === x[0] ? ' fb-btn-primary' : '') + '" data-filtro="' + x[0] + '">' + x[1] + '</button>'; }).join('');
    $('fb-mc-lista').innerHTML = lista.length ? lista.map(function (m) { return riga(m, false); }).join('') : '<p class="fb-muted" style="margin-top:1rem;">Nessun modulo qui. Usa “＋ Nuovo modulo qui” per crearne uno.</p>';
  }
  function apriCartella(id) { cartellaAperta = +id; filtro = 'attivi'; disegnaCartella(); $('fb-modal-cartella').classList.add('aperto'); }

  function apriNuovo(cartellaId, base) {
    if (cartellaId) $('fb-nuovo-cartella').value = String(cartellaId);
    if (base) $('fb-nuovo-base').value = 'modello:' + base;
    $('fb-modal-cartella').classList.remove('aperto');
    $('fb-modal-nuovo').classList.add('aperto');
    setTimeout(function () { var i = document.querySelector('#fb-modal-nuovo [name="titolo"]'); if (i) i.focus(); }, 50);
  }

  function apriEditCartella(id) {
    var c = id ? cartellaDi(+id) : null;
    $('fb-ec-titolo').textContent = c ? 'Modifica cartella' : 'Nuova cartella';
    $('fb-ec-id').value = c ? c.id : '';
    $('fb-ec-nome').value = c ? c.nome : '';
    $('fb-ec-icona').value = c ? (c.icona || '') : '📁';
    $('fb-ec-colore').value = c && c.colore ? c.colore : $('fb-ec-colore').value;
    var vuota = c && !D.moduli.some(function (m) { return m.cartella_id === c.id; });
    $('fb-ec-elimina').style.visibility = c && !c.sistema && vuota ? 'visible' : 'hidden';
    $('fb-ec-elimina-id').value = c ? c.id : '';
    segnaScelte();
    $('fb-modal-edit-cartella').classList.add('aperto');
  }
  function segnaScelte() {
    document.querySelectorAll('[data-emoji]').forEach(function (b) { b.classList.toggle('attivo', b.getAttribute('data-emoji') === $('fb-ec-icona').value); });
    document.querySelectorAll('[data-colore]').forEach(function (b) { b.classList.toggle('attivo', b.getAttribute('data-colore').toLowerCase() === $('fb-ec-colore').value.toLowerCase()); });
  }

  function eseguiAzione(slug, valore) {
    var m = D.moduli.filter(function (x) { return x.slug === slug; })[0]; if (!m) return;
    var parti = valore.split(':'), az = parti[0], arg = parti[1] || '';
    var testi = {
      'stato:pubblicato': 'Pubblicare "' + m.titolo + '"? Il link diventerà raggiungibile da chiunque.',
      'stato:bozza': 'Riportare in bozza "' + m.titolo + '"? Il link pubblico smetterà di funzionare.',
      'stato:archiviato': 'Archiviare "' + m.titolo + '"? Il link pubblico smetterà di funzionare, le risposte restano.',
      'elimina': 'Eliminare definitivamente "' + m.titolo + '"? Possibile solo se non ha raccolto risposte.'
    };
    if (testi[valore] && !confirm(testi[valore])) return false;
    $('fb-az-slug').value = slug; $('fb-az-valore').value = arg; $('fb-az-cartella').value = az === 'sposta' ? arg : '';
    $('fb-form-azione').action = '/admin/form-builder/' + az;
    $('fb-form-azione').submit();
    return true;
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var ch = t.closest('[data-chiudi]'); if (ch) { $(ch.getAttribute('data-chiudi')).classList.remove('aperto'); return; }
    if (t.classList.contains('fb-modal')) { t.classList.remove('aperto'); return; }
    var mc = t.closest('[data-mod-cartella]'); if (mc) { ev.stopPropagation(); apriEditCartella(mc.getAttribute('data-mod-cartella')); return; }
    var ac = t.closest('[data-apri-cartella]'); if (ac) { apriCartella(ac.getAttribute('data-apri-cartella')); return; }
    var fl = t.closest('[data-filtro]'); if (fl) { filtro = fl.getAttribute('data-filtro'); disegnaCartella(); return; }
    var cp = t.closest('[data-copia]');
    if (cp) {
      var link = location.origin + cp.getAttribute('data-copia');
      (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { cp.textContent = '✓ Copiato'; setTimeout(function () { cp.textContent = '🔗 Copia link'; }, 1600); }, function () { prompt('Copia il link:', link); });
      return;
    }
    var ub = t.closest('[data-usa-base]'); if (ub) { apriNuovo(null, ub.getAttribute('data-usa-base')); return; }
    var em = t.closest('[data-emoji]'); if (em) { $('fb-ec-icona').value = em.getAttribute('data-emoji'); segnaScelte(); return; }
    var co = t.closest('[data-colore]'); if (co) { $('fb-ec-colore').value = co.getAttribute('data-colore'); segnaScelte(); return; }
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') document.querySelectorAll('.fb-modal.aperto').forEach(function (m) { m.classList.remove('aperto'); });
    var ac = ev.target.closest && ev.target.closest('[data-apri-cartella]');
    if (ac && (ev.key === 'Enter' || ev.key === ' ') && !ev.target.closest('[data-mod-cartella]')) { ev.preventDefault(); apriCartella(ac.getAttribute('data-apri-cartella')); }
  });
  document.addEventListener('change', function (ev) {
    var s = ev.target.closest('[data-azioni]'); if (!s || !s.value) return;
    if (eseguiAzione(s.getAttribute('data-azioni'), s.value) === false) s.value = '';
  });
  $('fb-ec-icona').addEventListener('input', segnaScelte);
  $('fb-ec-colore').addEventListener('input', segnaScelte);
  $('fb-nuova-cartella').addEventListener('click', function () { apriEditCartella(null); });
  $('fb-nuovo-modulo').addEventListener('click', function () { apriNuovo(null, null); });
  $('fb-mc-nuovo').addEventListener('click', function () { apriNuovo(cartellaAperta, null); });

  $('fb-cerca').addEventListener('input', function () {
    var q = this.value.trim().toLowerCase();
    if (q.length < 2) { $('fb-risultati').innerHTML = ''; return; }
    var trovati = D.moduli.filter(function (m) { return (m.titolo + ' ' + (m.descrizione || '') + ' ' + m.slug).toLowerCase().indexOf(q) > -1; }).slice(0, 12);
    $('fb-risultati').innerHTML = trovati.length ? trovati.map(function (m) { return riga(m, true); }).join('') : '<p class="fb-muted">Nessun modulo trovato.</p>';
  });

  if (D.apri !== '' && cartellaDi(+D.apri)) apriCartella(D.apri);
}

// ------------------------------ EDITOR (builder) ------------------------------
// Eventi mostrati nella scheda «Email automatiche»: [evento, ambito con cui si salvano le regole, definizione]
function eventiDelModulo(modulo) {
  const lista = Object.entries(EVENTI_DA_MODULO).map(([ev, d]) => [ev, modulo.slug, d]);
  if (modulo.slug === 'iscrizione') Object.entries(EVENTI_VITA_ASSOCIATIVA).forEach(([ev, d]) => lista.push([ev, 'sistema', d]));
  return lista;
}

// Regole attuali (o quelle che il motore userebbe in loro assenza) per disegnare la scheda
async function regoleScheda(env, modulo) {
  const imp = modulo.schema.impostazioni || {};
  const out = [];
  for (const [evento, ambito, def] of eventiDelModulo(modulo)) {
    const salvate = await leggiRegole(env, ambito, evento);
    const riserva = salvate ? [] : regoleDiRiserva(evento, ambito, imp);
    const righe = def.destinatari.map(dest => {
      const r = (salvate || riserva).find(x => x.destinatario === dest);
      const tplDef = def.template || (dest === 'compilante' ? (modulo.slug === 'iscrizione' ? 'ricevuta-domanda-socio' : 'ricevuta-generica') : 'avviso-segreteria-generico');
      return { destinatario: dest, attiva: r ? (salvate ? r.attiva === 1 : true) : false, template_codice: r ? r.template_codice : tplDef, indirizzi: r ? (r.indirizzi || '') : '' };
    });
    out.push({ evento, ambito, righe, salvate: !!salvate });
  }
  return out;
}

function htmlSchedaEmail(modulo, eventi, templates, imp, emailStandard = '') {
  const etichetta = (ev, dest) => dest === 'compilante' && ev !== 'invio_ricevuto' ? 'Il socio (per i minori: il genitore/tutore)' : DESTINATARI_EMAIL[dest];
  const opzioni = (dest, scelto) => templates
    .filter(t => (t.per_chi === 'segreteria' ? 'segreteria' : 'pubblico') === perChiDi(dest) || t.codice === scelto)
    .map(t => `<option value="${esc(t.codice)}"${t.codice === scelto ? ' selected' : ''}>${esc(t.nome)}${t.stato === 'attivo' ? '' : ' (disattivato)'}</option>`).join('');
  return eventi.map(e => `
    <fieldset class="fb-card" style="margin-bottom:0.8rem;">
      <legend class="fb-passo-titolo" style="padding:0 0.3rem;">${esc((EVENTI_EMAIL[e.evento] || {}).nome || e.evento)}</legend>
      <p class="fb-muted" style="margin:0 0 0.6rem;">${esc((EVENTI_EMAIL[e.evento] || {}).descrizione || '')}${e.salvate ? '' : ' <b>Non ancora configurato:</b> vedi le impostazioni che il gestionale usa adesso.'}</p>
      ${e.righe.map(r => {
        const k = `r_${e.evento}_${r.destinatario}_`;
        return `<div style="display:grid;grid-template-columns:minmax(150px,1fr) minmax(180px,1.4fr);gap:0.4rem 0.8rem;align-items:center;margin-bottom:0.6rem;">
          <label style="display:flex;gap:0.45rem;align-items:center;font-weight:600;"><input type="checkbox" name="${k}attiva" value="1"${r.attiva ? ' checked' : ''}> ${esc(etichetta(e.evento, r.destinatario))}</label>
          <label class="fb-lab" style="margin:0;"><span class="sr-only">Template per ${esc(etichetta(e.evento, r.destinatario))}</span><select class="fb-input" name="${k}tpl">${opzioni(r.destinatario, r.template_codice)}</select></label>
          ${r.destinatario === 'indirizzi' ? `<label class="fb-lab" style="grid-column:1 / -1;margin:0;">Indirizzi (separati da virgola)<input class="fb-input" name="${k}ind" maxlength="300" value="${esc(r.indirizzi)}" placeholder="presidente@…, tesoriere@…"></label>` : ''}
          ${r.destinatario === 'segreteria' ? `<label class="fb-lab" style="grid-column:1 / -1;margin:0;">Email della segreteria per questo modulo<input class="fb-input" name="email_notifica" maxlength="300" value="${esc(imp.emailNotifica || '')}"${emailStandard ? attrPredefinito(emailStandard) : ' placeholder="segreteria@…"'}></label>` : ''}
        </div>`;
      }).join('')}
    </fieldset>`).join('');
}

async function vistaEditor(env, settings, url, modulo) {
  const colore = settings.colore_area_5 || '#6B21A8';
  const accento = settings.colore_primario || '#D98295';
  const slug = modulo.slug;
  const sistema = modulo.tipo === 'sistema';
  let storico = [];
  try {
    const r = await env.DB.prepare('SELECT versione, salvato_il, salvato_da FROM moduli_form_storico WHERE slug = ? ORDER BY id DESC LIMIT 20').bind(slug).all();
    storico = r.results || [];
  } catch (_) { /* nessuno storico */ }
  const rc = await env.DB.prepare('SELECT * FROM moduli_cartelle ORDER BY ordine, nome').all();
  const cartelle = rc.results || [];
  const link = linkPubblico(modulo);
  const imp = modulo.schema.impostazioni || {};
  const pg = imp.pagina || {};
  let eventiEmail = [], templatesEmail = [];
  try {
    await assicuraTabelleEmail(env);
    eventiEmail = await regoleScheda(env, modulo);
    templatesEmail = (await env.DB.prepare('SELECT codice, nome, stato, per_chi FROM email_template ORDER BY nome COLLATE NOCASE').all()).results || [];
  } catch (err) { console.error('Scheda email automatiche non disponibile:', err); }
  const datiJson = JSON.stringify({
    schema: modulo.schema, tipi: TIPI_CAMPO, visibilita: sistema ? VISIBILITA_SISTEMA : VISIBILITA_LIBERA,
    sistema, nomeAps: settings.nome_aps || 'la nostra APS', testoInvio: imp.testoInvio || '',
    rimovibili: sistema ? mappaRimovibili(modulo.slug) : {},
    avvisoDettaglio: AVVISO_DETTAGLIO, etichettaDettaglio: ETICHETTA_DETTAGLIO
  }).replace(/</g, '\\u003c');

  return `${stili(colore)}
  <style>
    .fb-grid { display:grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap:1.25rem; align-items:start; }
    @media (max-width: 1100px) { .fb-grid { grid-template-columns: 1fr; } }
    .fb-card-head { display:flex; justify-content:space-between; align-items:flex-start; gap:0.75rem; }
    .fb-passo-num { font-size:0.72rem; font-weight:700; color:${colore}; text-transform:uppercase; letter-spacing:0.05em; filter:brightness(1.4); }
    .fb-passo-titolo { font-family:'Outfit',sans-serif; font-size:1.05rem; color:#f4f4f5; margin:0.15rem 0 0.25rem; }
    .fb-passo-desc { font-size:0.8rem; color:#a1a1aa; margin:0; }
    .fb-campo { display:flex; align-items:center; gap:0.6rem; padding:0.55rem 0.65rem; border:1px solid #1e2029; border-radius:8px; margin-top:0.45rem; background:#0d0e13; }
    .fb-campo-main { flex:1; min-width:0; }
    .fb-campo-label { font-size:0.86rem; color:#f4f4f5; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .fb-campo-meta { font-size:0.72rem; color:#a1a1aa; margin-top:0.1rem; }
    .fb-tools { display:flex; gap:0.3rem; flex-shrink:0; }
    .fb-anteprima { position:sticky; top:1rem; }
    .fb-device { display:flex; gap:0.4rem; flex-wrap:wrap; margin-bottom:0.75rem; }
    .fb-tab { background:transparent; border:1px solid #272a37; color:#a1a1aa; padding:0.4rem 0.85rem; border-radius:999px; font-size:0.78rem; cursor:pointer; font-family:inherit; }
    .fb-tab.attivo { background:${colore}22; border-color:${colore}; color:#f4f4f5; }
    .fb-schermo { margin:0 auto; background:#0b0c10; border:1px solid #272a37; border-radius:14px; padding:1.1rem; transition:max-width .25s ease; max-height:75vh; overflow-y:auto; }
    .fb-schermo .pv-step { font-size:0.7rem; color:${accento}; font-weight:700; text-transform:uppercase; }
    .fb-schermo h3 { font-family:'Outfit',sans-serif; color:#f4f4f5; font-size:1.05rem; margin:0.2rem 0 0.3rem; }
    .fb-schermo .pv-desc { color:#a1a1aa; font-size:0.8rem; margin:0 0 0.8rem; }
    .fb-schermo .pv-grid { display:grid; grid-template-columns:1fr 1fr; gap:0.6rem; }
    .fb-schermo.mobile .pv-grid { grid-template-columns:1fr; }
    .fb-schermo .pv-full { grid-column:1 / -1; }
    .fb-schermo label.pv-l { display:block; font-size:0.76rem; color:#e4e4e7; margin-bottom:0.25rem; }
    .fb-schermo .pv-in { width:100%; box-sizing:border-box; background:#13141b; border:1px solid #272a37; border-radius:7px; padding:0.5rem; color:#71717a; font-size:0.8rem; font-family:inherit; }
    .fb-schermo .pv-aiuto { font-size:0.7rem; color:#a1a1aa; margin-top:0.2rem; }
    .fb-schermo .pv-chk { display:flex; gap:0.5rem; align-items:flex-start; font-size:0.78rem; color:#d4d4d8; background:#13141b; border:1px solid #272a37; border-radius:7px; padding:0.55rem; }
    .fb-schermo .pv-scelta { border:1px solid #272a37; border-radius:8px; padding:0.6rem; margin-bottom:0.4rem; font-size:0.8rem; color:#f4f4f5; background:#13141b; }
    .fb-schermo .pv-scelta small { display:block; color:#a1a1aa; margin-top:0.15rem; }
    .fb-schermo .pv-sep { border:0; border-top:1px dashed #272a37; margin:1.1rem 0; }
    .fb-schermo .pv-invio { margin-top:1rem; text-align:right; }
    .fb-schermo .pv-invio span { display:inline-block; background:#22c55e; color:#fff; font-weight:600; font-size:0.8rem; padding:0.5rem 0.9rem; border-radius:6px; }
    .fb-opz { display:flex; gap:0.4rem; margin-bottom:0.4rem; }
    .fb-opz [data-suopz], .fb-opz [data-giuopz] { min-width:2rem; }
    .fb-opz [data-suopz]:disabled, .fb-opz [data-giuopz]:disabled { opacity:.35; cursor:default; }
    .fb-opz-blocco { border:1px solid #272a37; border-radius:8px; padding:0.45rem; margin-bottom:0.45rem; }
    .fb-opz-blocco .fb-opz { margin-bottom:0; }
    .fb-opz-dett { display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap; font-size:0.78rem; color:#a1a1aa; margin-top:0.4rem; }
    .fb-opz-dett label { display:inline-flex; gap:0.3rem; align-items:center; cursor:pointer; }
    .fb-opz-dett [hidden] { display:none !important; } /* I1-quinquies: «obbligatoria» si vede solo con la descrizione attiva */
    .fb-opz-dett .fb-input { flex:1; min-width:9rem; padding:0.35rem 0.5rem; font-size:0.8rem; }
    .fb-schermo .pv-dett { font-size:0.72rem; color:#a1a1aa; margin:-0.2rem 0 0.4rem 1rem; }
    body.light-theme .fb-opz-blocco { border-color:#e4e4e7; }
    body.light-theme .fb-opz-dett, body.light-theme .fb-schermo .pv-dett { color:#52525b; }
    .fb-modifiche { display:none; align-items:center; gap:0.35rem; background:#f59e0b; color:#1c1917; font-size:0.8rem; font-weight:700; padding:0.42rem 0.8rem; border-radius:999px; box-shadow:0 0 0 3px rgba(245,158,11,0.25); animation:fbPulsa 1.6s ease-in-out infinite; }
    .fb-modifiche.visibile { display:inline-flex; }
    @keyframes fbPulsa { 50% { box-shadow:0 0 0 6px rgba(245,158,11,0.08); } }
    .fb-info-modulo { display:flex; gap:0.6rem; flex-wrap:wrap; align-items:center; margin-bottom:1rem; font-size:0.8rem; color:#a1a1aa; }
    .fb-info-modulo a { color:${accento}; }
    body.light-theme .fb-passo-titolo, body.light-theme .fb-campo-label, body.light-theme .fb-schermo h3, body.light-theme .fb-schermo .pv-scelta, body.light-theme .fb-schermo label.pv-l, body.light-theme .fb-schermo .pv-chk { color:#18181b; }
    body.light-theme .fb-passo-num { filter:none; }
    body.light-theme .fb-passo-desc, body.light-theme .fb-campo-meta, body.light-theme .fb-schermo .pv-desc, body.light-theme .fb-schermo .pv-aiuto, body.light-theme .fb-schermo .pv-scelta small, body.light-theme .fb-info-modulo { color:#52525b; }
    body.light-theme .fb-campo, body.light-theme .fb-schermo .pv-in, body.light-theme .fb-schermo .pv-chk, body.light-theme .fb-schermo .pv-scelta { background:#f8f8fa; border-color:#e4e4e7; }
    body.light-theme .fb-schermo { background:#ffffff; border-color:#e4e4e7; }
    body.light-theme .fb-tab { border-color:#d4d4d8; color:#52525b; }
    body.light-theme .fb-tab.attivo { color:#18181b; }
  </style>

  <div class="fb-wrap">
    <a href="/admin?view=5-1${modulo.cartella_id ? '&cartella=' + modulo.cartella_id : ''}" class="fb-btn fb-btn-mini" style="margin-bottom:0.9rem;">← Torna ai moduli</a>
    <div class="fb-testa">
      <div>
        <h1 class="fb-titolo">${sistema ? '🔒 ' : ''}${esc(modulo.titolo)} ${badgeStato(modulo.stato)}</h1>
        <p class="fb-sotto">${sistema ? 'Modulo di sistema: i campi con il bollino <b style="color:' + colore + ';">sistema</b> sono collegati all\'anagrafica dei soci, puoi rinominarli e spiegarli ma non eliminarli.' : 'Modifica sezioni, domande e testi. Il consenso privacy è sempre presente per legge (GDPR).'}</p>
      </div>
      <div class="fb-azioni">
        <span class="fb-modifiche" id="fb-modifiche">⚠️ Modifiche non salvate</span>
        <button type="button" class="fb-btn" id="fb-apri-dettagli">⚙️ Dettagli</button>
        ${link ? '<button type="button" class="fb-btn" id="fb-apri-pagina">🌐 Pagina pubblica</button><button type="button" class="fb-btn" id="fb-apri-email">📧 Email automatiche</button>' : ''}
        <button type="button" class="fb-btn" id="fb-apri-storico">🕘 Versioni (${storico.length})</button>
        <button type="button" class="fb-btn" id="fb-nuovo-passo">＋ Nuova sezione</button>
        <button type="button" class="fb-btn fb-btn-primary" id="fb-salva">💾 Salva modulo</button>
      </div>
    </div>

    ${avviso(url.searchParams.get('msg'))}

    <div class="fb-info-modulo">
      <span>${modulo.cartella_icona ? esc(modulo.cartella_icona) + ' ' + esc(modulo.cartella_nome) + ' · ' : ''}Versione ${esc(modulo.versione)} · salvata il ${esc(dataIt(modulo.aggiornato_il))}${modulo.aggiornato_da ? ' da ' + esc(modulo.aggiornato_da) : ''}</span>
      ${link ? `<span>· pagina pubblica ${modulo.stato === 'pubblicato' ? `<a href="${esc(link)}" target="_blank" rel="noopener">${esc(link)}</a>` : `${esc(link)} <i>(attiva quando pubblichi il modulo)</i>`}</span>` : '<span>· 📐 modello di partenza, non pubblicabile</span>'}
    </div>

    <details class="fb-tips">
      <summary>ℹ️ Suggerimenti</summary>
      <ul>
        <li>Nei testi scrivi <code>{nome_aps}</code> per far comparire automaticamente il nome dell'associazione.</li>
        ${sistema ? '<li>Gli importi delle quote non si scrivono qui: arrivano dalle <b>Regole Tessere &amp; Quote Predefinite</b> della sezione 1.1.</li><li>Alcuni testi hanno una versione alternativa per l\'iscrizione di un minore: la trovi aprendo la ✏️ del passo o del campo.</li>' : '<li>Le risposte arrivano nel registro “📥 Risposte” del modulo, esportabile in CSV.</li><li>Il messaggio di ringraziamento e il testo del pulsante di invio si cambiano da “⚙️ Dettagli”.</li>'}
      </ul>
    </details>

    <div class="fb-grid">
      <div id="fb-editor"></div>
      <div class="fb-anteprima">
        <div class="fb-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.6rem;">
            <b class="fb-passo-titolo" style="font-size:0.9rem;">👁️ Anteprima</b>
            <div class="fb-device">
              <button type="button" class="fb-tab attivo" data-device="desktop">🖥️ Desktop</button>
              <button type="button" class="fb-tab" data-device="tablet">📱 Tablet</button>
              <button type="button" class="fb-tab" data-device="mobile">📲 Cellulare</button>
            </div>
          </div>
          ${sistema ? `<div class="fb-device">
            <button type="button" class="fb-tab attivo" data-percorso="adulto">🎭 Socio maggiorenne</button>
            <button type="button" class="fb-tab" data-percorso="minore">🧒 Iscrizione minore</button>
          </div>` : ''}
          <div class="fb-schermo" id="fb-schermo"></div>
        </div>
      </div>
    </div>
  </div>

  <form id="fb-form-salva" method="POST" action="/admin/form-builder/salva" style="display:none;">
    <input type="hidden" name="slug" value="${esc(slug)}">
    <input type="hidden" name="schema_json" id="fb-schema-json">
  </form>

  <!-- Dettagli modulo -->
  <div class="fb-modal" id="fb-modal-dettagli">
    <form class="fb-box" method="POST" action="/admin/form-builder/dettagli">
      <h3>⚙️ Dettagli del modulo</h3>
      <input type="hidden" name="slug" value="${esc(slug)}">
      <label class="fb-lab">Nome del modulo *<input class="fb-input" name="titolo" required maxlength="120" value="${esc(modulo.titolo)}"></label>
      <label class="fb-lab">Descrizione interna<input class="fb-input" name="descrizione" maxlength="500" value="${esc(modulo.descrizione || '')}"></label>
      ${sistema ? '' : `
      <label class="fb-lab">Cartella<select class="fb-input" name="cartella_id">${cartelle.map(c => `<option value="${c.id}"${c.id === modulo.cartella_id ? ' selected' : ''}>${esc(c.icona || '📁')} ${esc(c.nome)}</option>`).join('')}</select></label>
      <p class="fb-muted" style="margin:0;">Indirizzo pubblico: <b>${esc(link || '—')}</b> (non cambia rinominando il modulo, così i link già condivisi restano validi).</p>`}
      <p class="fb-muted" style="margin:0.6rem 0 0;">I testi della pagina pubblica e le email si impostano dai pulsanti 🌐 <b>Pagina pubblica</b> e 📧 <b>Email automatiche</b>.</p>
      <div class="fb-chiudi-riga">
        <button type="button" class="fb-btn" data-chiudi="fb-modal-dettagli">Annulla</button>
        <button type="submit" class="fb-btn fb-btn-primary">💾 Salva dettagli</button>
      </div>
    </form>
  </div>

  <!-- Pagina pubblica -->
  <div class="fb-modal" id="fb-modal-pagina">
    <form class="fb-box" method="POST" action="/admin/form-builder/pagina" style="max-width:720px;">
      <h3>🌐 Pagina pubblica</h3>
      <p class="fb-muted" style="margin-top:0;">Testi che vede chi apre ${esc(link || 'il modulo')}. Logo e colori arrivano da 6.2. Scrivi <code>{nome_aps}</code> per il nome dell'associazione.</p>
      <input type="hidden" name="slug" value="${esc(slug)}">
      <label class="fb-lab">Titolo sotto il nome dell'associazione<input class="fb-input" name="p_titolo" maxlength="120" value="${esc(pg.titolo || '')}"${attrPredefinito(sistema ? 'Domanda di ammissione a socio' : (modulo.titolo || ''))}></label>
      <label class="fb-lab">Introduzione (compare sopra il modulo; facoltativa)<textarea class="fb-input" name="p_introduzione" rows="3" maxlength="3000">${esc(pg.introduzione || '')}</textarea></label>
      <label class="fb-lab">Testo del pulsante di invio<input class="fb-input" name="testo_invio" maxlength="60" value="${esc(imp.testoInvio || '')}"${attrPredefinito(sistema ? 'Invia Domanda Ufficiale' : 'Invia richiesta')}></label>
      <label class="fb-lab">Messaggio dopo l'invio<textarea class="fb-input" name="messaggio_conferma" rows="3" maxlength="1500"${sistema ? ' placeholder="Messaggio automatico con nome ed email di chi compila"' : attrPredefinito('Grazie! La tua richiesta è stata ricevuta da {nome_aps}: ti contatteremo ai recapiti indicati.')}>${esc(imp.messaggioConferma || '')}</textarea></label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:0 0.8rem;">
        <label class="fb-lab">Aperto dal (facoltativo)<input class="fb-input" type="datetime-local" name="p_apertura" value="${esc(pg.apertura || '')}"></label>
        <label class="fb-lab">Chiuso dal (facoltativo)<input class="fb-input" type="datetime-local" name="p_chiusura" value="${esc(pg.chiusura || '')}"></label>
      </div>
      <label class="fb-lab">Messaggio quando il modulo è chiuso<textarea class="fb-input" name="p_chiuso" rows="2" maxlength="1000"${attrPredefinito('Questo modulo è chiuso e non accetta più risposte. Per informazioni contatta {nome_aps}.')}>${esc(pg.testoChiuso || '')}</textarea></label>
      <label class="fb-lab">Nota a piè di pagina (es. informativa breve; facoltativa)<textarea class="fb-input" name="p_nota" rows="2" maxlength="1000">${esc(pg.notaPiede || '')}</textarea></label>
      <label class="fb-lab" style="flex-direction:row;align-items:center;gap:0.5rem;"><input type="checkbox" name="p_logo" value="1"${pg.mostraLogo === false ? '' : ' checked'}> Mostra il logo dell'associazione</label>
      <p class="fb-muted" style="margin:0.4rem 0 0;">🛡️ Limite di invii dalla stessa rete e <b>Modalità evento</b> (open day, saggi): <a href="/admin?view=6-2#antispam" style="color:inherit;text-decoration:underline;">6.2 → Protezione dei moduli pubblici</a>. Vale per tutti i moduli.</p>
      <div class="fb-chiudi-riga">
        <button type="button" class="fb-btn" data-chiudi="fb-modal-pagina">Annulla</button>
        <button type="submit" class="fb-btn fb-btn-primary">💾 Salva pagina</button>
      </div>
    </form>
  </div>

  <!-- Email automatiche -->
  <div class="fb-modal" id="fb-modal-email">
    <form class="fb-box" method="POST" action="/admin/form-builder/email" style="max-width:760px;">
      <h3>📧 Email automatiche</h3>
      <p class="fb-muted" style="margin-top:0;">Scegli quali email partono e verso chi. Il testo di ogni email si scrive in <a href="/admin?view=5-2" style="color:inherit;">5.2 Template Email</a>: qui compaiono solo i template adatti al destinatario.</p>
      <input type="hidden" name="slug" value="${esc(slug)}">
      ${eventiEmail.length ? htmlSchedaEmail(modulo, eventiEmail, templatesEmail, imp, String(env.EMAIL_NOTIFICHE || settings.email_contatto || '').trim()) : '<div class="fb-avviso err">Impostazioni email non disponibili in questo momento.</div>'}
      <div class="fb-chiudi-riga">
        <button type="button" class="fb-btn" data-chiudi="fb-modal-email">Annulla</button>
        ${eventiEmail.length ? '<button type="submit" class="fb-btn fb-btn-primary">💾 Salva email</button>' : ''}
      </div>
    </form>
  </div>

  <!-- Modale campo -->
  <div class="fb-modal" id="fb-modal-campo">
    <div class="fb-box">
      <h3 id="fb-mc-titolo">Campo</h3>
      <div id="fb-mc-sys" class="fb-avviso" style="display:none;background:${colore}14;border:1px solid ${colore}55;font-weight:400;font-size:0.8rem;">Campo protetto: tipo e codice non si possono cambiare.</div>
      <label class="fb-lab">Testo della domanda / etichetta *<textarea class="fb-input" id="fb-mc-etichetta" rows="2"></textarea></label>
      <label class="fb-lab" id="fb-mc-etmin-box" style="display:none;">Testo se l'iscrizione è per un minore<textarea class="fb-input" id="fb-mc-etmin" rows="2"></textarea></label>
      <div class="fb-2col">
        <label class="fb-lab">Tipo di campo<select class="fb-input" id="fb-mc-tipo"></select></label>
        <label class="fb-lab" id="fb-mc-vis-box">Quando compare<select class="fb-input" id="fb-mc-visibile"></select></label>
      </div>
      <div class="fb-2col">
        <label class="fb-lab">Testo segnaposto<input class="fb-input" id="fb-mc-placeholder" placeholder="es. Mario Rossi"></label>
        <label class="fb-lab">Larghezza<select class="fb-input" id="fb-mc-larghezza"><option value="meta">Mezza riga</option><option value="piena">Riga intera</option></select></label>
      </div>
      <label class="fb-lab">Testo di aiuto sotto il campo<input class="fb-input" id="fb-mc-aiuto" placeholder="Facoltativo"></label>
      <label style="display:flex;gap:0.5rem;align-items:center;font-size:0.85rem;margin-bottom:0.9rem;" class="fb-lab"><span style="display:flex;gap:0.5rem;align-items:center;"><input type="checkbox" id="fb-mc-obbligatorio"> Risposta obbligatoria <span id="fb-mc-obb-nota" class="fb-muted"></span></span></label>
      <div id="fb-mc-opzioni-box" style="display:none;">
        <div class="fb-muted" style="margin-bottom:0.4rem;">Opzioni di risposta</div>
        <div id="fb-mc-opzioni"></div>
        <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
          <button type="button" class="fb-btn fb-btn-mini" id="fb-mc-add-opz">＋ Aggiungi opzione</button>
          <button type="button" class="fb-btn fb-btn-mini" id="fb-mc-add-altro" title="Aggiunge l'opzione «Altro» con il campo «Specifica» che compare quando viene scelta">＋ Aggiungi «Altro»</button>
        </div>
        <p class="fb-muted" style="font-size:0.74rem;margin:0.5rem 0 0.6rem;">✎ = quando la persona sceglie quell'opzione compare un campo di testo per descriverla (es. «Sì» → «Quali?»).</p>
        <label class="fb-lab" id="fb-mc-avviso-box" style="display:none;">Avviso sotto i campi di descrizione<input class="fb-input" id="fb-mc-avviso" maxlength="300" placeholder=""><span class="fb-muted" style="font-size:0.72rem;">Vuoto = testo predefinito. Scrivi «-» per non mostrare alcun avviso.</span></label>
      </div>
      <div class="fb-chiudi-riga">
        <button type="button" class="fb-btn" data-chiudi="fb-modal-campo">Annulla</button>
        <button type="button" class="fb-btn fb-btn-primary" id="fb-mc-ok">Applica</button>
      </div>
    </div>
  </div>

  <!-- Modale sezione -->
  <div class="fb-modal" id="fb-modal-passo">
    <div class="fb-box">
      <h3>Sezione del modulo</h3>
      <label class="fb-lab">Titolo *<input class="fb-input" id="fb-mp-titolo"></label>
      <label class="fb-lab">Descrizione sotto il titolo<textarea class="fb-input" id="fb-mp-desc" rows="3"></textarea></label>
      <div id="fb-mp-min-box" style="display:none;">
        <label class="fb-lab" id="fb-mp-titmin-lab">Titolo se l'iscrizione è per un minore<input class="fb-input" id="fb-mp-titmin"></label>
        <label class="fb-lab" id="fb-mp-descmin-lab">Descrizione se l'iscrizione è per un minore<textarea class="fb-input" id="fb-mp-descmin" rows="2"></textarea></label>
      </div>
      <label class="fb-lab" id="fb-mp-vis-box">Quando compare<select class="fb-input" id="fb-mp-visibile"></select></label>
      <div class="fb-chiudi-riga">
        <button type="button" class="fb-btn" data-chiudi="fb-modal-passo">Annulla</button>
        <button type="button" class="fb-btn fb-btn-primary" id="fb-mp-ok">Applica</button>
      </div>
    </div>
  </div>

  <!-- Modale versioni -->
  <div class="fb-modal" id="fb-modal-storico">
    <div class="fb-box">
      <h3 style="margin-bottom:0.4rem;">🕘 Versioni salvate</h3>
      <p class="fb-muted" style="margin:0 0 1rem;">Ogni salvataggio conserva la versione precedente (ultime 20). Ripristinare crea una nuova versione: non si perde nulla.</p>
      ${storico.length ? storico.map(s => `
        <form method="POST" action="/admin/form-builder/ripristina-versione" class="fb-campo" style="justify-content:space-between;" onsubmit="return confirm('Ripristinare la versione ${esc(s.versione)}? Le modifiche non salvate andranno perse.');">
          <input type="hidden" name="slug" value="${esc(slug)}"><input type="hidden" name="versione" value="${esc(s.versione)}">
          <span class="fb-campo-label">Versione ${esc(s.versione)} <span class="fb-campo-meta">· ${esc(dataIt(s.salvato_il))}${s.salvato_da ? ' · ' + esc(s.salvato_da) : ''}</span></span>
          <button type="submit" class="fb-btn fb-btn-mini">↩️ Ripristina</button>
        </form>`).join('') : '<p class="fb-muted">Nessuna versione precedente.</p>'}
      ${sistema ? `<form method="POST" action="/admin/form-builder/ripristina-predefinito" style="margin-top:1rem;" onsubmit="return confirm('Ripristinare il modello predefinito? I campi aggiunti verranno tolti (la versione attuale resta nello storico).');">
        <input type="hidden" name="slug" value="${esc(slug)}">
        <button type="submit" class="fb-btn fb-btn-danger">♻️ Torna al modello predefinito</button>
      </form>` : ''}
      <div class="fb-chiudi-riga"><button type="button" class="fb-btn" data-chiudi="fb-modal-storico">Chiudi</button></div>
    </div>
  </div>

  <script type="application/json" id="fb-dati">${datiJson}</script>
  <script>var __name = function (f) { return f; };(${clientEditor.toString()})();</script>`;
}

function clientEditor() {
  var D = JSON.parse(document.getElementById('fb-dati').textContent);
  var S = D.schema, TIPI = D.tipi, VIS = D.visibilita;
  var device = 'desktop', percorso = 'adulto', sporco = false, edit = null, editPasso = null;
  var CON_OPZIONI = ['scelta', 'scelta_singola', 'scelta_multipla'];
  function $(id) { return document.getElementById(id); }
  function e(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nomeAps(t) { return String(t || '').split('{nome_aps}').join(D.nomeAps); }
  function segnaSporco() { sporco = true; $('fb-modifiche').classList.add('visibile'); }
  function opzioniSelect(sel, mappa, val) { sel.innerHTML = Object.keys(mappa).map(function (k) { return '<option value="' + k + '"' + (k === val ? ' selected' : '') + '>' + e(mappa[k]) + '</option>'; }).join(''); }
  function bloccato(id) { return D.sistema && (id === 'percorso' || id === 'consensi'); }
  function puoSpostarePasso(i, d) { var j = i + d; if (j < 0 || j >= S.passi.length) return false; return !bloccato(S.passi[i].id) && !bloccato(S.passi[j].id); }
  function haProtetti(p) { return p.campi.some(function (c) { return c.sistema && !c.rimovibile; }); }
  function puoEliminarePasso(p) { return (!p.sistema || p.rimovibile) && !haProtetti(p); }
  function segnaRimosso(k) { if (!S.rimossi) S.rimossi = []; if (D.rimovibili[k] && S.rimossi.indexOf(k) < 0) S.rimossi.push(k); }
  function barraRimossi() {
    var r = (S.rimossi || []).filter(function (k) { return D.rimovibili[k]; });
    if (!D.sistema || !r.length) return '';
    return '<div class="fb-card" style="border-style:dashed;"><div class="fb-passo-num">Elementi di sistema tolti dal modulo</div>' +
      '<p class="fb-passo-desc">Non compaiono nella pagina pubblica. Puoi rimetterli quando vuoi: il modulo viene salvato e ricaricato.</p>' +
      r.map(function (k) { return '<button type="button" class="fb-btn fb-btn-mini" style="margin:0.3rem 0.4rem 0 0;" data-rimetti="' + e(k) + '">↩ Rimetti ' + e(D.rimovibili[k]) + '</button>'; }).join('') + '</div>';
  }

  function renderEditor() {
    $('fb-editor').innerHTML = barraRimossi() + S.passi.map(function (p, i) {
      var campi = p.campi.map(function (c, k) {
        return '<div class="fb-campo">' +
          '<div class="fb-campo-main"><div class="fb-campo-label">' + e(nomeAps(c.etichetta)) + '</div>' +
          '<div class="fb-campo-meta">' + e(TIPI[c.tipo] || c.tipo) + (D.sistema ? ' · ' + e(VIS[c.visibile] || 'Sempre') : '') +
          (c.sistema ? '<span class="fb-badge fb-badge-sys">' + (D.sistema ? (c.rimovibile ? 'sistema · rimovibile' : 'sistema') : 'protetto') + '</span>' : '') +
          (c.obbligatorio ? '<span class="fb-badge fb-badge-req">obbligatorio</span>' : '') + '</div></div>' +
          '<div class="fb-tools">' +
          '<button type="button" class="fb-btn fb-btn-mini" data-az="c-su" data-p="' + i + '" data-c="' + k + '"' + (k === 0 ? ' disabled' : '') + ' title="Sposta su">↑</button>' +
          '<button type="button" class="fb-btn fb-btn-mini" data-az="c-giu" data-p="' + i + '" data-c="' + k + '"' + (k === p.campi.length - 1 ? ' disabled' : '') + ' title="Sposta giù">↓</button>' +
          '<button type="button" class="fb-btn fb-btn-mini" data-az="c-mod" data-p="' + i + '" data-c="' + k + '" title="Modifica">✏️</button>' +
          (c.sistema && !c.rimovibile ? '' : '<button type="button" class="fb-btn fb-btn-mini fb-btn-danger" data-az="c-del" data-p="' + i + '" data-c="' + k + '" title="Elimina">🗑️</button>') +
          '</div></div>';
      }).join('');
      return '<div class="fb-card">' +
        '<div class="fb-card-head"><div style="min-width:0;">' +
        '<div class="fb-passo-num">Passo ' + (i + 1) + (D.sistema ? ' · ' + e(VIS[p.visibile] || 'Sempre') + (p.sistema ? '' : ' · sezione aggiunta') : '') + '</div>' +
        '<div class="fb-passo-titolo">' + e(p.titolo) + '</div>' +
        '<p class="fb-passo-desc">' + e(nomeAps(p.descrizione)) + '</p></div>' +
        '<div class="fb-tools">' +
        '<button type="button" class="fb-btn fb-btn-mini" data-az="p-su" data-p="' + i + '"' + (puoSpostarePasso(i, -1) ? '' : ' disabled') + ' title="Sposta su">↑</button>' +
        '<button type="button" class="fb-btn fb-btn-mini" data-az="p-giu" data-p="' + i + '"' + (puoSpostarePasso(i, 1) ? '' : ' disabled') + ' title="Sposta giù">↓</button>' +
        '<button type="button" class="fb-btn fb-btn-mini" data-az="p-mod" data-p="' + i + '" title="Modifica sezione">✏️</button>' +
        (puoEliminarePasso(p) ? '<button type="button" class="fb-btn fb-btn-mini fb-btn-danger" data-az="p-del" data-p="' + i + '" title="Elimina sezione">🗑️</button>' : '') +
        '</div></div>' + campi +
        '<button type="button" class="fb-btn fb-btn-mini" style="margin-top:0.6rem;" data-az="c-add" data-p="' + i + '">＋ Aggiungi campo</button>' +
        '</div>';
    }).join('');
    renderAnteprima();
  }

  function visibilePer(v) { return !v || v === 'sempre' || v === percorso; }
  function testo(o, chiave, chiaveMin) { return percorso === 'minore' && o[chiaveMin] ? o[chiaveMin] : o[chiave]; }

  function pvDett(o) { return o.dettaglio ? '<div class="pv-dett">✎ se «' + e(o.etichetta) + '»: ' + e(o.dettaglioEtichetta || D.etichettaDettaglio) + (o.dettaglioObbligatorio === false ? '' : ' *') + '</div>' : ''; }
  function renderCampoPv(c) {
    var req = c.obbligatorio ? ' *' : '';
    var et = testo(c, 'etichetta', 'etichettaMinore');
    var cls = c.larghezza === 'piena' || ['conferma', 'info', 'scelta_singola', 'scelta_multipla', 'testo_lungo'].indexOf(c.tipo) > -1 ? ' pv-full' : '';
    var aiuto = c.aiuto ? '<div class="pv-aiuto">' + e(nomeAps(c.aiuto)) + '</div>' : '';
    var corpo;
    if (c.tipo === 'conferma') corpo = '<div class="pv-chk"><input type="checkbox" disabled><span>' + e(nomeAps(et)) + req + '</span></div>' + aiuto;
    else if (c.tipo === 'info') corpo = '<div class="pv-desc" style="margin:0;">' + e(nomeAps(et)) + '</div>';
    else if (c.tipo === 'scelta_singola' || c.tipo === 'scelta_multipla') corpo = '<label class="pv-l">' + e(et) + req + '</label>' + (c.opzioni || []).map(function (o) { return '<div class="pv-scelta">' + (c.tipo === 'scelta_singola' ? '○ ' : '☐ ') + e(o.etichetta) + (o.descrizione ? '<small>' + e(o.descrizione) + '</small>' : '') + '</div>' + pvDett(o); }).join('') + aiuto;
    else if (c.tipo === 'scelta') corpo = '<label class="pv-l">' + e(et) + req + '</label><select class="pv-in" disabled>' + (c.obbligatorio ? '<option>— Seleziona —</option>' : '') + (c.opzioni || []).map(function (o) { return '<option>' + e(o.etichetta) + '</option>'; }).join('') + '</select>' + (c.opzioni || []).map(pvDett).join('') + aiuto;
    else if (c.tipo === 'testo_lungo') corpo = '<label class="pv-l">' + e(et) + req + '</label><textarea class="pv-in" rows="2" disabled placeholder="' + e(c.placeholder) + '"></textarea>' + aiuto;
    else corpo = '<label class="pv-l">' + e(et) + req + '</label><input class="pv-in" disabled placeholder="' + e(c.tipo === 'data' ? 'gg/mm/aaaa' : c.placeholder) + '">' + aiuto;
    return '<div class="' + cls + '">' + corpo + '</div>';
  }

  function renderAnteprima() {
    var n = 0;
    var html = S.passi.filter(function (p) { return visibilePer(p.visibile); }).map(function (p) {
      n++;
      var campi = p.campi.filter(function (c) { return visibilePer(c.visibile); }).map(renderCampoPv).join('');
      var desc = testo(p, 'descrizione', 'descrizioneMinore');
      return '<div class="pv-step">Passo ' + n + '</div><h3>' + e(testo(p, 'titolo', 'titoloMinore')) + '</h3>' + (desc ? '<p class="pv-desc">' + e(nomeAps(desc)) + '</p>' : '') + '<div class="pv-grid">' + (campi || '<div class="pv-full pv-aiuto">Nessun campo visibile per questo percorso.</div>') + '</div>';
    }).join('<hr class="pv-sep">');
    if (!D.sistema) html += '<div class="pv-invio"><span>' + e(D.testoInvio || 'Invia richiesta') + ' ✓</span></div>';
    var sch = $('fb-schermo');
    sch.innerHTML = html;
    sch.style.maxWidth = device === 'mobile' ? '380px' : (device === 'tablet' ? '700px' : '100%');
    sch.classList.toggle('mobile', device === 'mobile');
  }

  // ---- Modale campo ----
  // Pacchetto I1-quater: per ogni opzione si può chiedere una descrizione (✎); «Altro» ha la descrizione già attiva
  function righeOpzioni(op, bloccate, conDesc) {
    $('fb-mc-opzioni').innerHTML = op.map(function (o, i) {
      var riga = '<div class="fb-opz"><input class="fb-input" data-opz="' + i + '" value="' + e(o.etichetta) + '" placeholder="Testo opzione" aria-label="Testo dell\'opzione ' + (i + 1) + '">' +
        (conDesc ? '<input class="fb-input" data-opzdesc="' + i + '" value="' + e(o.descrizione || '') + '" placeholder="Descrizione">' : '') +
        // Pacchetto I1-quinquies: ↑ ↓ per cambiare l'ordine delle opzioni (vale per tutti i tipi a scelta)
        (bloccate ? '' : '<button type="button" class="fb-btn fb-btn-mini" data-suopz="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="Sposta su l\'opzione ' + (i + 1) + '" title="Sposta su">↑</button>' +
          '<button type="button" class="fb-btn fb-btn-mini" data-giuopz="' + i + '"' + (i === op.length - 1 ? ' disabled' : '') + ' aria-label="Sposta giù l\'opzione ' + (i + 1) + '" title="Sposta giù">↓</button>' +
          '<button type="button" class="fb-btn fb-btn-mini fb-btn-danger" data-delopz="' + i + '" aria-label="Togli l\'opzione ' + (i + 1) + '">✕</button>') + '</div>';
      if (bloccate) return riga;
      var on = !!o.dettaglio;
      return '<div class="fb-opz-blocco">' + riga + '<div class="fb-opz-dett">' +
        '<label><input type="checkbox" data-dett="' + i + '"' + (on ? ' checked' : '') + '> ✎ Chiedi una descrizione</label>' +
        '<input class="fb-input" data-dettet="' + i + '" value="' + e(o.dettaglioEtichetta || '') + '" placeholder="' + e(D.etichettaDettaglio) + '" aria-label="Testo del campo di descrizione"' + (on ? '' : ' hidden') + '>' +
        '<label' + (on ? '' : ' hidden') + ' data-dettobbbox="' + i + '"><input type="checkbox" data-dettobb="' + i + '"' + (o.dettaglioObbligatorio === false ? '' : ' checked') + '> obbligatoria</label>' +
        '</div></div>';
    }).join('');
    $('fb-mc-add-opz').style.display = bloccate ? 'none' : '';
    var haAltro = op.some(function (o) { return o.altro; });
    $('fb-mc-add-altro').style.display = bloccate || haAltro ? 'none' : '';
    $('fb-mc-avviso-box').style.display = !bloccate && op.some(function (o) { return o.dettaglio; }) ? '' : 'none';
  }
  function leggiOpzioni() {
    var box = $('fb-mc-opzioni');
    return Array.prototype.map.call(box.querySelectorAll('[data-opz]'), function (inp) {
      var i = inp.getAttribute('data-opz');
      var base = edit.opzioniTmp[i] || {};
      var d = box.querySelector('[data-opzdesc="' + i + '"]');
      var o = { valore: base.valore || '', etichetta: inp.value.trim() };
      if (d) o.descrizione = d.value.trim();
      if (base.altro) o.altro = true;
      var dt = box.querySelector('[data-dett="' + i + '"]');
      if (dt && dt.checked) {
        o.dettaglio = true;
        o.dettaglioEtichetta = (box.querySelector('[data-dettet="' + i + '"]').value || '').trim();
        o.dettaglioObbligatorio = box.querySelector('[data-dettobb="' + i + '"]').checked;
      } else if (o.altro) { delete o.altro; }
      return o;
    });
  }
  function aggiornaBoxOpzioni() {
    var tipo = $('fb-mc-tipo').value;
    $('fb-mc-opzioni-box').style.display = CON_OPZIONI.indexOf(tipo) > -1 ? '' : 'none';
    $('fb-mc-obbligatorio').disabled = tipo === 'info' || (edit && edit.campo.bloccaObbligatorio);
  }
  function apriCampo(pi, ci) {
    var nuovo = ci === null;
    var c = nuovo ? { chiave: '', etichetta: '', tipo: 'testo', obbligatorio: false, placeholder: '', aiuto: '', opzioni: [], visibile: 'sempre', larghezza: 'meta', sistema: false } : S.passi[pi].campi[ci];
    edit = { pi: pi, ci: ci, campo: c, opzioniTmp: JSON.parse(JSON.stringify(c.opzioni || [])) };
    $('fb-mc-titolo').textContent = nuovo ? 'Nuovo campo' : 'Modifica campo';
    $('fb-mc-sys').style.display = c.sistema ? '' : 'none';
    $('fb-mc-etichetta').value = c.etichetta;
    $('fb-mc-etmin-box').style.display = c.etichettaMinore !== undefined ? '' : 'none';
    $('fb-mc-etmin').value = c.etichettaMinore || '';
    opzioniSelect($('fb-mc-tipo'), TIPI, c.tipo); $('fb-mc-tipo').disabled = !!c.sistema;
    opzioniSelect($('fb-mc-visibile'), VIS, c.visibile || 'sempre'); $('fb-mc-visibile').disabled = !!c.sistema;
    $('fb-mc-vis-box').style.display = D.sistema ? '' : 'none';
    $('fb-mc-placeholder').value = c.placeholder || '';
    $('fb-mc-larghezza').value = c.larghezza === 'piena' ? 'piena' : 'meta';
    $('fb-mc-aiuto').value = c.aiuto || '';
    $('fb-mc-obbligatorio').checked = !!c.obbligatorio;
    $('fb-mc-obb-nota').textContent = c.bloccaObbligatorio ? '(sempre obbligatorio: serve per legge o per l\'anagrafica)' : '';
    var conDesc = (c.opzioni || []).some(function (o) { return o.descrizione !== undefined; });
    edit.conDesc = conDesc;
    righeOpzioni(edit.opzioniTmp, !!c.opzioniBloccate, conDesc);
    $('fb-mc-avviso').value = c.avvisoDettaglio || ''; $('fb-mc-avviso').placeholder = D.avvisoDettaglio;
    aggiornaBoxOpzioni();
    $('fb-modal-campo').classList.add('aperto');
    setTimeout(function () { $('fb-mc-etichetta').focus(); }, 50);
  }
  $('fb-mc-tipo').addEventListener('change', aggiornaBoxOpzioni);
  $('fb-mc-add-opz').addEventListener('click', function () {
    edit.opzioniTmp = leggiOpzioni(); edit.opzioniTmp.push({ valore: '', etichetta: '' });
    righeOpzioni(edit.opzioniTmp, false, !!edit.conDesc);
  });
  $('fb-mc-add-altro').addEventListener('click', function () {
    edit.opzioniTmp = leggiOpzioni(); edit.opzioniTmp.push({ valore: 'altro', etichetta: 'Altro', altro: true, dettaglio: true, dettaglioEtichetta: '', dettaglioObbligatorio: true });
    righeOpzioni(edit.opzioniTmp, false, !!edit.conDesc);
  });
  $('fb-mc-opzioni').addEventListener('change', function (ev) {
    var t = ev.target; if (!t.hasAttribute('data-dett')) return;
    var i = t.getAttribute('data-dett'), box = $('fb-mc-opzioni');
    box.querySelector('[data-dettet="' + i + '"]').hidden = !t.checked;
    box.querySelector('[data-dettobbbox="' + i + '"]').hidden = !t.checked;
    $('fb-mc-avviso-box').style.display = box.querySelector('[data-dett]:checked') ? '' : 'none';
  });
  $('fb-mc-opzioni').addEventListener('click', function (ev) {
    var su = ev.target.closest('[data-suopz]'), giu = ev.target.closest('[data-giuopz]');
    if (su || giu) {
      var i = +(su ? su.getAttribute('data-suopz') : giu.getAttribute('data-giuopz')), j = su ? i - 1 : i + 1;
      edit.opzioniTmp = leggiOpzioni();
      if (j < 0 || j >= edit.opzioniTmp.length) return;
      var tmp = edit.opzioniTmp[i]; edit.opzioniTmp[i] = edit.opzioniTmp[j]; edit.opzioniTmp[j] = tmp;
      righeOpzioni(edit.opzioniTmp, false, !!edit.conDesc);
      var f = $('fb-mc-opzioni').querySelector(su ? '[data-suopz="' + j + '"]' : '[data-giuopz="' + j + '"]');
      if (f && !f.disabled) f.focus(); else { f = $('fb-mc-opzioni').querySelector('[data-opz="' + j + '"]'); if (f) f.focus(); }
      return;
    }
    var b = ev.target.closest('[data-delopz]'); if (!b) return;
    edit.opzioniTmp = leggiOpzioni(); edit.opzioniTmp.splice(+b.getAttribute('data-delopz'), 1);
    righeOpzioni(edit.opzioniTmp, false, !!edit.conDesc);
  });
  $('fb-mc-ok').addEventListener('click', function () {
    var et = $('fb-mc-etichetta').value.trim();
    if (!et) { alert('Scrivi il testo della domanda.'); return; }
    var c = edit.campo;
    c.etichetta = et;
    if (c.etichettaMinore !== undefined) c.etichettaMinore = $('fb-mc-etmin').value.trim();
    if (!c.sistema) { c.tipo = $('fb-mc-tipo').value; c.visibile = D.sistema ? $('fb-mc-visibile').value : 'sempre'; }
    c.placeholder = $('fb-mc-placeholder').value.trim();
    c.larghezza = $('fb-mc-larghezza').value;
    c.aiuto = $('fb-mc-aiuto').value.trim();
    if (!c.bloccaObbligatorio) c.obbligatorio = c.tipo === 'info' ? false : $('fb-mc-obbligatorio').checked;
    if (CON_OPZIONI.indexOf(c.tipo) > -1) {
      var op = leggiOpzioni().filter(function (o) { return o.etichetta; });
      if (!op.length) { alert('Aggiungi almeno un\'opzione di risposta.'); return; }
      op.forEach(function (o, i) { if (!o.valore && o.altro) o.valore = 'altro'; if (!o.valore) o.valore = (o.etichetta.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30) || 'opzione') + '_' + (i + 1); });
      c.opzioni = op;
      var av = $('fb-mc-avviso').value.trim();
      if (av && op.some(function (o) { return o.dettaglio; })) c.avvisoDettaglio = av; else delete c.avvisoDettaglio;
    } else if (!c.sistema) { c.opzioni = []; }
    if (edit.ci === null) {
      c.chiave = (D.sistema ? 'extra_' : '') + (et.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 28) || 'campo');
      S.passi[edit.pi].campi.push(c);
    }
    $('fb-modal-campo').classList.remove('aperto');
    segnaSporco(); renderEditor();
  });

  // ---- Modale sezione ----
  function apriPasso(pi) {
    var nuovo = pi === null;
    var p = nuovo ? { id: 'extra_' + Date.now().toString(36), sistema: false, visibile: 'sempre', titolo: '', descrizione: '', campi: [] } : S.passi[pi];
    editPasso = { pi: pi, passo: p };
    $('fb-mp-titolo').value = p.titolo;
    $('fb-mp-desc').value = p.descrizione || '';
    var haMin = p.titoloMinore !== undefined || p.descrizioneMinore !== undefined;
    $('fb-mp-min-box').style.display = haMin ? '' : 'none';
    $('fb-mp-titmin-lab').style.display = p.titoloMinore !== undefined ? '' : 'none';
    $('fb-mp-descmin-lab').style.display = p.descrizioneMinore !== undefined ? '' : 'none';
    $('fb-mp-titmin').value = p.titoloMinore || '';
    $('fb-mp-descmin').value = p.descrizioneMinore || '';
    opzioniSelect($('fb-mp-visibile'), VIS, p.visibile || 'sempre');
    $('fb-mp-visibile').disabled = !!p.sistema;
    $('fb-mp-vis-box').style.display = D.sistema ? '' : 'none';
    $('fb-modal-passo').classList.add('aperto');
    setTimeout(function () { $('fb-mp-titolo').focus(); }, 50);
  }
  $('fb-mp-ok').addEventListener('click', function () {
    var t = $('fb-mp-titolo').value.trim();
    if (!t) { alert('Scrivi il titolo della sezione.'); return; }
    var p = editPasso.passo;
    p.titolo = t; p.descrizione = $('fb-mp-desc').value.trim();
    if (p.titoloMinore !== undefined) p.titoloMinore = $('fb-mp-titmin').value.trim();
    if (p.descrizioneMinore !== undefined) p.descrizioneMinore = $('fb-mp-descmin').value.trim();
    if (!p.sistema) p.visibile = D.sistema ? $('fb-mp-visibile').value : 'sempre';
    if (editPasso.pi === null) {
      var ult = D.sistema ? S.passi.findIndex(function (x) { return x.id === 'consensi'; }) : -1;
      S.passi.splice(ult > -1 ? ult : S.passi.length, 0, p);
    }
    $('fb-modal-passo').classList.remove('aperto');
    segnaSporco(); renderEditor();
  });

  // ---- Azioni editor (delegazione: nessun ID dentro onclick) ----
  $('fb-editor').addEventListener('click', function (ev) {
    var rb = ev.target.closest('[data-rimetti]');
    if (rb) {
      var k = rb.getAttribute('data-rimetti');
      if (!confirm('Rimettere ' + (D.rimovibili[k] || 'l\'elemento') + ' nel modulo? Le altre modifiche in corso vengono salvate insieme.')) return;
      S.rimossi = (S.rimossi || []).filter(function (x) { return x !== k && !(k.indexOf('passo:') === 0 && D.rimovibili[x] && x.indexOf('passo:') !== 0); });
      sporco = false; $('fb-schema-json').value = JSON.stringify(S); $('fb-form-salva').submit(); return;
    }
    var b = ev.target.closest('[data-az]'); if (!b || b.disabled) return;
    var az = b.getAttribute('data-az'), pi = +b.getAttribute('data-p'), ci = b.hasAttribute('data-c') ? +b.getAttribute('data-c') : null;
    var campi = S.passi[pi].campi, t;
    if (az === 'c-su' && ci > 0) { t = campi[ci - 1]; campi[ci - 1] = campi[ci]; campi[ci] = t; }
    else if (az === 'c-giu' && ci < campi.length - 1) { t = campi[ci + 1]; campi[ci + 1] = campi[ci]; campi[ci] = t; }
    else if (az === 'c-mod') { apriCampo(pi, ci); return; }
    else if (az === 'c-add') { apriCampo(pi, null); return; }
    else if (az === 'c-del') { if (!confirm('Eliminare il campo "' + campi[ci].etichetta + '"? Le risposte già raccolte restano nel registro.')) return; if (campi[ci].sistema) segnaRimosso(campi[ci].chiave); campi.splice(ci, 1); }
    else if (az === 'p-su' && puoSpostarePasso(pi, -1)) { t = S.passi[pi - 1]; S.passi[pi - 1] = S.passi[pi]; S.passi[pi] = t; }
    else if (az === 'p-giu' && puoSpostarePasso(pi, 1)) { t = S.passi[pi + 1]; S.passi[pi + 1] = S.passi[pi]; S.passi[pi] = t; }
    else if (az === 'p-mod') { apriPasso(pi); return; }
    else if (az === 'p-del') { if (!puoEliminarePasso(S.passi[pi]) || !confirm('Eliminare la sezione "' + S.passi[pi].titolo + '" con tutti i suoi campi?')) return; if (S.passi[pi].sistema) { segnaRimosso('passo:' + S.passi[pi].id); S.passi[pi].campi.forEach(function (c) { if (c.sistema) segnaRimosso(c.chiave); }); } S.passi.splice(pi, 1); }
    else return;
    segnaSporco(); renderEditor();
  });

  document.addEventListener('click', function (ev) {
    var ch = ev.target.closest('[data-chiudi]'); if (ch) $(ch.getAttribute('data-chiudi')).classList.remove('aperto');
    var dv = ev.target.closest('[data-device]');
    if (dv) { device = dv.getAttribute('data-device'); document.querySelectorAll('[data-device]').forEach(function (x) { x.classList.toggle('attivo', x === dv); }); renderAnteprima(); }
    var pc = ev.target.closest('[data-percorso]');
    if (pc) { percorso = pc.getAttribute('data-percorso'); document.querySelectorAll('[data-percorso]').forEach(function (x) { x.classList.toggle('attivo', x === pc); }); renderAnteprima(); }
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') document.querySelectorAll('.fb-modal.aperto').forEach(function (m) { m.classList.remove('aperto'); }); });
  $('fb-nuovo-passo').addEventListener('click', function () { apriPasso(null); });
  $('fb-apri-storico').addEventListener('click', function () { $('fb-modal-storico').classList.add('aperto'); });
  $('fb-apri-dettagli').addEventListener('click', function () {
    if (sporco && !confirm('Hai modifiche non salvate nel modulo: salvando i dettagli andranno perse. Continuare?')) return;
    $('fb-modal-dettagli').classList.add('aperto');
  });
  document.querySelector('#fb-modal-dettagli form').addEventListener('submit', function () { sporco = false; });
  ['pagina', 'email'].forEach(function (k) {
    var b = $('fb-apri-' + k); if (!b) return;
    b.addEventListener('click', function () {
      if (sporco && !confirm('Hai modifiche non salvate nel modulo: salvando questa scheda andranno perse. Continuare?')) return;
      $('fb-modal-' + k).classList.add('aperto');
    });
    document.querySelector('#fb-modal-' + k + ' form').addEventListener('submit', function () { sporco = false; });
  });
  $('fb-salva').addEventListener('click', function () {
    sporco = false;
    $('fb-schema-json').value = JSON.stringify(S);
    $('fb-form-salva').submit();
  });
  window.addEventListener('beforeunload', function (ev) { if (sporco) { ev.preventDefault(); ev.returnValue = ''; } });

  renderEditor();
}

// ------------------------------ RISPOSTE ------------------------------
async function vistaRisposte(env, settings, url, modulo) {
  const colore = settings.colore_area_5 || '#6B21A8';
  const filtro = ['nuova', 'letta', 'archiviata'].includes(url.searchParams.get('stato')) ? url.searchParams.get('stato') : '';
  const r = await env.DB.prepare('SELECT * FROM moduli_risposte WHERE slug = ? ORDER BY ricevuto_il DESC, id DESC LIMIT 500').bind(modulo.slug).all();
  const tutte = r.results || [];
  const righe = filtro ? tutte.filter(x => (x.stato || 'nuova') === filtro) : tutte;
  const campi = etichetteCampi(modulo.schema);
  const conta = (s) => tutte.filter(x => (x.stato || 'nuova') === s).length;
  const base = `/admin?view=5-1&risposte=${encodeURIComponent(modulo.slug)}`;
  const filtri = [['', `Tutte (${tutte.length})`], ['nuova', `🔴 Nuove (${conta('nuova')})`], ['letta', `✓ Lette (${conta('letta')})`], ['archiviata', `🗄️ Archiviate (${conta('archiviata')})`]];
  const formAz = (x, az, valore, etichetta, conferma, extraCls = '') => `<form method="POST" action="/admin/form-builder/${az}" style="display:inline;"${conferma ? ` onsubmit="return confirm('${conferma}');"` : ''}><input type="hidden" name="slug" value="${esc(modulo.slug)}"><input type="hidden" name="id" value="${esc(x.id)}">${valore ? `<input type="hidden" name="valore" value="${valore}">` : ''}<button type="submit" class="fb-btn fb-btn-mini ${extraCls}">${etichetta}</button></form>`;

  return `${stili(colore)}
  <style>
    .fb-risp { border:1px solid #1e2029; background:#0d0e13; border-radius:9px; margin-top:0.5rem; }
    .fb-risp summary { list-style:none; cursor:pointer; display:flex; gap:0.75rem; align-items:center; padding:0.7rem 0.85rem; flex-wrap:wrap; }
    .fb-risp summary::-webkit-details-marker { display:none; }
    .fb-risp-nome { color:#f4f4f5; font-weight:600; font-size:0.9rem; flex:1; min-width:180px; }
    .fb-risp-corpo { padding:0 0.85rem 0.85rem; display:grid; grid-template-columns:minmax(160px, 1fr) 2fr; gap:0.35rem 1rem; font-size:0.82rem; }
    .fb-risp-corpo dt { color:#a1a1aa; } .fb-risp-corpo dd { margin:0; color:#e4e4e7; white-space:pre-wrap; word-break:break-word; }
    @media (max-width: 640px) { .fb-risp-corpo { grid-template-columns:1fr; } }
    body.light-theme .fb-risp { background:#f8f8fa; border-color:#e4e4e7; }
    body.light-theme .fb-risp-nome, body.light-theme .fb-risp-corpo dd { color:#18181b; }
    body.light-theme .fb-risp-corpo dt { color:#52525b; }
  </style>
  <div class="fb-wrap">
    <a href="/admin?view=5-1${modulo.cartella_id ? '&cartella=' + modulo.cartella_id : ''}" class="fb-btn fb-btn-mini" style="margin-bottom:0.9rem;">← Torna ai moduli</a>
    <div class="fb-testa">
      <div>
        <h1 class="fb-titolo">📥 Risposte · ${esc(modulo.titolo)} ${badgeStato(modulo.stato)}</h1>
        <p class="fb-sotto">Registro delle richieste arrivate dal modulo pubblico. Apri una riga per leggerla tutta. Dati personali: conservali solo per il tempo necessario e cancellali quando non servono più (GDPR).</p>
      </div>
      <div class="fb-azioni">
        <a class="fb-btn" href="/admin?view=5-1&modulo=${encodeURIComponent(modulo.slug)}">✏️ Modifica modulo</a>
        <a class="fb-btn fb-btn-primary" href="/admin/form-builder/csv?slug=${encodeURIComponent(modulo.slug)}">⬇️ Esporta CSV (Excel)</a>
      </div>
    </div>
    ${avviso(url.searchParams.get('msg'))}
    <div class="fb-azioni" style="margin-bottom:0.6rem;">${filtri.map(([v, l]) => `<a class="fb-btn fb-btn-mini${filtro === v ? ' fb-btn-primary' : ''}" href="${base}${v ? '&stato=' + v : ''}">${l}</a>`).join('')}</div>
    ${righe.length ? righe.map(x => {
      let d = {}; try { d = JSON.parse(x.dati_json); } catch (_) {}
      const st = x.stato || 'nuova';
      return `<details class="fb-risp">
        <summary>
          <span class="fb-risp-nome">${st === 'nuova' ? '🔴 ' : ''}${esc(x.nominativo || 'Senza nome')}<span class="fb-muted" style="font-weight:400;"> · ${esc(x.email || '')}</span></span>
          <span class="fb-muted">${esc(dataIt(x.ricevuto_il))}</span>
        </summary>
        <dl class="fb-risp-corpo">${campi.map(c => `<dt>${esc(c.etichetta.slice(0, 90))}</dt><dd>${esc(valoreLeggibile(c, d[c.chiave], d)) || '—'}</dd>`).join('')}</dl>
        <div class="fb-azioni" style="padding:0 0.85rem 0.85rem;">
          ${st !== 'letta' ? formAz(x, 'risposta-stato', 'letta', '✓ Segna come letta') : formAz(x, 'risposta-stato', 'nuova', '🔴 Segna come nuova')}
          ${st !== 'archiviata' ? formAz(x, 'risposta-stato', 'archiviata', '🗄️ Archivia') : ''}
          ${formAz(x, 'risposta-elimina', '', '🗑️ Elimina', 'Eliminare definitivamente questa risposta?', 'fb-btn-danger')}
        </div>
      </details>`;
    }).join('') : `<div class="fb-card" style="text-align:center;padding:2rem;"><div style="font-size:2rem;">📭</div><p class="fb-muted">${tutte.length ? 'Nessuna risposta con questo filtro.' : (modulo.stato === 'pubblicato' ? 'Ancora nessuna risposta: condividi il link del modulo.' : 'Il modulo non è pubblicato: pubblicalo dalla sua cartella per iniziare a raccogliere risposte.')}</p></div>`}
  </div>`;
}

// ------------------------------ INGRESSO SEZIONE 5.1 ------------------------------
export async function loadFormBuilderView(env, settings = {}, url) {
  try {
    await assicuraTabelle(env);
    const slugEditor = url.searchParams.get('modulo');
    const slugRisposte = url.searchParams.get('risposte');
    if (slugEditor) {
      const m = await caricaModulo(env, slugEditor);
      if (m) return await vistaEditor(env, settings, url, m);
    }
    if (slugRisposte) {
      const m = await caricaModulo(env, slugRisposte);
      if (m && m.tipo === 'libero') return await vistaRisposte(env, settings, url, m);
    }
    return await vistaElenco(env, settings, url);
  } catch (err) {
    console.error('Errore vista Form Builder:', err);
    return `<div style="max-width:700px;margin:2rem auto;padding:1.5rem;border:1px solid #ef4444;border-radius:10px;color:#fca5a5;background:rgba(239,68,68,0.1);"><b>Impossibile aprire il Form Builder.</b><br><span style="font-size:0.85rem;">${esc(err.message || err)}</span></div>`;
  }
}