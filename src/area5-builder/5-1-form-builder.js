// src/area5-builder/5-1-form-builder.js
// Sezione 5.1 - Form Builder Dinamico
// Modulo isolato: crea da solo le tabelle D1 se mancano. Gestisce struttura, testi e campi dei moduli pubblici
// (per ora: Domanda di ammissione a socio). I campi "di sistema" sono collegati al database: si possono rinominare
// e descrivere, ma non eliminare né cambiare di tipo. I campi aggiunti sono liberi.

export const MODULI_GESTITI = [
  { slug: 'iscrizione', titolo: 'Domanda di ammissione a socio', pubblico: '/iscrizione' }
];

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

const VISIBILITA = { sempre: 'Sempre', adulto: 'Solo socio maggiorenne', minore: 'Solo iscrizione di un minore' };

// Modello predefinito: rispecchia esattamente il wizard attuale (stesse chiavi dei campi del database)
const sys = (chiave, etichetta, tipo, extra = {}) => ({
  chiave, etichetta, tipo, obbligatorio: false, placeholder: '', aiuto: '', opzioni: [], visibile: 'sempre', larghezza: 'meta', sistema: true, ...extra
});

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
      id: 'quota', sistema: true, visibile: 'sempre',
      titolo: 'Laboratorio e Quota Sociale',
      descrizione: 'La quota associativa si versa dopo l\'accettazione della domanda da parte del Consiglio Direttivo.',
      campi: [
        sys('iscrizione_corso', 'Cosa desideri?', 'scelta', {
          opzioniBloccate: true, larghezza: 'piena',
          opzioni: [
            { valore: 'si', etichetta: 'Ammissione a socio + iscrizione al laboratorio' },
            { valore: 'no', etichetta: 'Solo ammissione a socio' }
          ]
        }),
        sys('metodo_pagamento', 'Modalità di Pagamento Preferita', 'scelta', {
          opzioni: [
            { valore: 'bonifico', etichetta: 'Bonifico Bancario' },
            { valore: 'satispay', etichetta: 'Satispay' },
            { valore: 'contanti', etichetta: 'Contanti in Sede' }
          ]
        })
      ]
    },
    {
      id: 'note', sistema: true, visibile: 'sempre',
      titolo: 'Deleghe Ritiro & Note',
      descrizione: 'Eventuale persona maggiorenne autorizzata a ritirare il minore al termine della lezione.',
      campi: [
        sys('delegato_nome', 'Nome e Cognome Delegato', 'testo', { visibile: 'minore', placeholder: 'es. Maria Bianchi' }),
        sys('delegato_tel', 'Telefono Delegato', 'telefono', { visibile: 'minore', placeholder: 'Cellulare delegato' }),
        sys('note', 'Note Utili (allergie o necessità particolari)', 'testo_lungo', { placeholder: 'Nessuna nota', larghezza: 'piena' })
      ]
    },
    {
      id: 'consensi', sistema: true, visibile: 'sempre',
      titolo: 'Consensi & Invio Domanda',
      descrizione: 'Conferma i consensi obbligatori per il tesseramento.',
      campi: [
        sys('consenso_statuto', 'Dichiaro di aver preso visione dello Statuto Sociale dell\'APS e chiedo l\'ammissione a socio.', 'conferma', { obbligatorio: true, bloccaObbligatorio: true, larghezza: 'piena' }),
        sys('consenso_privacy', 'Ho letto l\'Informativa Privacy (Reg. UE 2016/679 - GDPR) e acconsento al trattamento dei dati per la gestione associativa e il tesseramento UILT.', 'conferma', { obbligatorio: true, bloccaObbligatorio: true, larghezza: 'piena' }),
        sys('consenso_foto', 'Autorizzo l\'uso di foto e riprese video durante saggi e laboratori, a scopi esclusivamente istituzionali e promozionali dell\'APS (facoltativo).', 'conferma', { larghezza: 'piena' })
      ]
    }
  ]
};

const DEFAULTS = { iscrizione: SCHEMA_ISCRIZIONE_DEFAULT };

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const clone = (o) => JSON.parse(JSON.stringify(o));
const txt = (v, max = 500) => String(v ?? '').replace(/\s+$/g, '').slice(0, max);

async function assicuraTabelle(env) {
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS moduli_form (slug TEXT PRIMARY KEY, titolo TEXT, schema_json TEXT NOT NULL, versione INTEGER NOT NULL DEFAULT 1, aggiornato_il TEXT DEFAULT (datetime('now')), aggiornato_da TEXT)"
  ).run();
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS moduli_form_storico (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL, versione INTEGER NOT NULL, schema_json TEXT NOT NULL, salvato_il TEXT DEFAULT (datetime('now')), salvato_da TEXT)"
  ).run();
}

// Ricompone uno schema ricevuto garantendo che nessun campo/passo di sistema vada perso o venga snaturato
export function normalizzaSchema(slug, input) {
  const base = clone(DEFAULTS[slug] || SCHEMA_ISCRIZIONE_DEFAULT);
  const passiIn = Array.isArray(input && input.passi) ? input.passi.slice(0, 20) : [];
  const chiaviUsate = new Set();
  base.passi.forEach(p => p.campi.forEach(c => chiaviUsate.add(c.chiave)));

  const pulisciCampoLibero = (c) => {
    const tipo = TIPI_CAMPO[c.tipo] ? c.tipo : 'testo';
    let chiave = String(c.chiave || '').toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/^_+|_+$/g, '');
    if (!chiave.startsWith('extra_')) chiave = 'extra_' + (chiave || 'campo');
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
      visibile: VISIBILITA[c.visibile] ? c.visibile : 'sempre',
      larghezza: c.larghezza === 'piena' ? 'piena' : 'meta',
      opzioni: conOpzioni ? (Array.isArray(c.opzioni) ? c.opzioni : []).slice(0, 50)
        .map((o, n) => ({ valore: String(o.valore || ('opzione_' + (n + 1))).toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 40), etichetta: txt(o.etichetta, 300) }))
        .filter(o => o.etichetta) : []
    };
  };

  const passiFinali = [];
  // Passi di sistema e personalizzati nell'ordine scelto dall'utente
  passiIn.forEach(pIn => {
    const pBase = base.passi.find(b => b.id === pIn.id && b.sistema);
    if (pBase) {
      const passo = clone(pBase);
      passo.titolo = txt(pIn.titolo, 200) || pBase.titolo;
      passo.descrizione = txt(pIn.descrizione, 2000);
      const campiIn = Array.isArray(pIn.campi) ? pIn.campi.slice(0, 60) : [];
      const campi = [];
      campiIn.forEach(cIn => {
        const cBase = pBase.campi.find(b => b.chiave === cIn.chiave);
        if (cBase) {
          const c = clone(cBase);
          c.etichetta = txt(cIn.etichetta, 1000) || cBase.etichetta;
          c.placeholder = txt(cIn.placeholder, 200);
          c.aiuto = txt(cIn.aiuto, 1000);
          c.larghezza = cIn.larghezza === 'piena' ? 'piena' : 'meta';
          if (!cBase.bloccaObbligatorio) c.obbligatorio = !!cIn.obbligatorio;
          if (Array.isArray(cIn.opzioni)) {
            if (cBase.opzioniBloccate) {
              c.opzioni = cBase.opzioni.map(o => {
                const t = cIn.opzioni.find(x => x.valore === o.valore) || {};
                return { ...o, etichetta: txt(t.etichetta, 300) || o.etichetta, descrizione: o.descrizione !== undefined ? (txt(t.descrizione, 500) || '') : undefined };
              });
            } else {
              const op = cIn.opzioni.slice(0, 50).map((o, n) => ({ valore: String(o.valore || ('opzione_' + (n + 1))).toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 40), etichetta: txt(o.etichetta, 300) })).filter(o => o.etichetta);
              c.opzioni = op.length ? op : cBase.opzioni;
            }
          }
          campi.push(c);
        } else if (!cIn.sistema) {
          campi.push(pulisciCampoLibero(cIn));
        }
      });
      // Campi di sistema mancanti: reinseriti in coda
      pBase.campi.forEach(cb => { if (!campi.find(c => c.chiave === cb.chiave)) campi.push(clone(cb)); });
      passo.campi = campi;
      if (!passiFinali.find(p => p.id === passo.id)) passiFinali.push(passo);
    } else if (!pIn.sistema) {
      let id = 'extra_' + String(pIn.id || '').replace(/^extra_/, '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 30);
      if (id === 'extra_' || passiFinali.find(p => p.id === id)) id = 'extra_' + Math.random().toString(36).slice(2, 8);
      passiFinali.push({
        id, sistema: false,
        visibile: VISIBILITA[pIn.visibile] ? pIn.visibile : 'sempre',
        titolo: txt(pIn.titolo, 200) || 'Nuova sezione',
        descrizione: txt(pIn.descrizione, 2000),
        campi: (Array.isArray(pIn.campi) ? pIn.campi.slice(0, 60) : []).map(pulisciCampoLibero)
      });
    }
  });
  // Passi di sistema mancanti: reinseriti nella posizione originale
  base.passi.forEach((pb, idx) => {
    if (!passiFinali.find(p => p.id === pb.id)) passiFinali.splice(Math.min(idx, passiFinali.length), 0, clone(pb));
  });
  // "Chi presenta la domanda" sempre primo, "Consensi" sempre ultimo
  const primo = passiFinali.findIndex(p => p.id === 'percorso');
  if (primo > 0) passiFinali.unshift(passiFinali.splice(primo, 1)[0]);
  const ultimo = passiFinali.findIndex(p => p.id === 'consensi');
  if (ultimo > -1 && ultimo !== passiFinali.length - 1) passiFinali.push(passiFinali.splice(ultimo, 1)[0]);

  return { versioneSchema: 1, passi: passiFinali };
}

// Da usare anche nel wizard pubblico: restituisce sempre uno schema valido
export async function caricaSchemaModulo(env, slug = 'iscrizione') {
  try {
    await assicuraTabelle(env);
    const r = await env.DB.prepare('SELECT schema_json, versione, aggiornato_il, aggiornato_da FROM moduli_form WHERE slug = ?').bind(slug).first();
    if (r && r.schema_json) {
      return { schema: normalizzaSchema(slug, JSON.parse(r.schema_json)), versione: r.versione, aggiornato_il: r.aggiornato_il, aggiornato_da: r.aggiornato_da, personalizzato: true };
    }
  } catch (err) {
    console.error('Errore lettura schema modulo:', err);
  }
  return { schema: clone(DEFAULTS[slug] || SCHEMA_ISCRIZIONE_DEFAULT), versione: 0, personalizzato: false };
}

export async function handleFormBuilderPost(request, env, url, user = {}) {
  const f = await request.formData();
  const slug = MODULI_GESTITI.find(m => m.slug === (f.get('slug') || '').toString()) ? f.get('slug').toString() : 'iscrizione';
  const back = (m) => Response.redirect(`${url.origin}/admin?view=5-1&modulo=${slug}&msg=${m}`, 302);
  try {
    await assicuraTabelle(env);
    const chi = (user && user.email) || '';
    const attuale = await env.DB.prepare('SELECT schema_json, versione FROM moduli_form WHERE slug = ?').bind(slug).first();
    const versione = attuale ? Number(attuale.versione || 1) + 1 : 1;

    let nuovo;
    if (url.pathname === '/admin/form-builder/salva') {
      let dati;
      try { dati = JSON.parse((f.get('schema_json') || '').toString()); } catch (_) { return back('json_non_valido'); }
      nuovo = normalizzaSchema(slug, dati);
    } else if (url.pathname === '/admin/form-builder/ripristina-predefinito') {
      nuovo = clone(DEFAULTS[slug] || SCHEMA_ISCRIZIONE_DEFAULT);
    } else if (url.pathname === '/admin/form-builder/ripristina-versione') {
      const v = parseInt((f.get('versione') || '').toString(), 10);
      const r = await env.DB.prepare('SELECT schema_json FROM moduli_form_storico WHERE slug = ? AND versione = ?').bind(slug, v).first();
      if (!r) return back('versione_non_trovata');
      nuovo = normalizzaSchema(slug, JSON.parse(r.schema_json));
    } else {
      return back('azione_sconosciuta');
    }

    const json = JSON.stringify(nuovo);
    const titolo = (MODULI_GESTITI.find(m => m.slug === slug) || {}).titolo || slug;
    const istruzioni = [];
    if (attuale) {
      istruzioni.push(env.DB.prepare('INSERT INTO moduli_form_storico (slug, versione, schema_json, salvato_da) VALUES (?, ?, ?, ?)').bind(slug, Number(attuale.versione || 1), attuale.schema_json, chi));
    }
    istruzioni.push(env.DB.prepare(
      "INSERT INTO moduli_form (slug, titolo, schema_json, versione, aggiornato_il, aggiornato_da) VALUES (?, ?, ?, ?, datetime('now'), ?) ON CONFLICT(slug) DO UPDATE SET schema_json = excluded.schema_json, versione = excluded.versione, aggiornato_il = excluded.aggiornato_il, aggiornato_da = excluded.aggiornato_da"
    ).bind(slug, titolo, json, versione, chi));
    // Storico limitato alle ultime 20 versioni
    istruzioni.push(env.DB.prepare('DELETE FROM moduli_form_storico WHERE slug = ? AND id NOT IN (SELECT id FROM moduli_form_storico WHERE slug = ? ORDER BY id DESC LIMIT 20)').bind(slug, slug));
    await env.DB.batch(istruzioni);
    return back(url.pathname.endsWith('salva') ? 'salvato' : 'ripristinato');
  } catch (err) {
    console.error('Errore Form Builder:', err);
    return back('errore_db');
  }
}

export async function loadFormBuilderView(env, settings = {}, url) {
  const slug = MODULI_GESTITI.find(m => m.slug === url.searchParams.get('modulo')) ? url.searchParams.get('modulo') : 'iscrizione';
  const msg = url.searchParams.get('msg') || '';
  const dati = await caricaSchemaModulo(env, slug);
  let storico = [];
  try {
    const r = await env.DB.prepare('SELECT versione, salvato_il, salvato_da FROM moduli_form_storico WHERE slug = ? ORDER BY id DESC LIMIT 20').bind(slug).all();
    storico = r.results || [];
  } catch (_) { /* tabella appena creata */ }
  return renderFormBuilderView(slug, dati, storico, settings, msg);
}

function renderFormBuilderView(slug, dati, storico, settings, msg) {
  const colore = settings.colore_area_5 || '#6B21A8';
  const accento = settings.colore_primario || '#D98295';
  const modulo = MODULI_GESTITI.find(m => m.slug === slug);
  const messaggi = {
    salvato: ['ok', 'Modulo salvato. La nuova versione è pronta per il form pubblico.'],
    ripristinato: ['ok', 'Versione ripristinata correttamente.'],
    json_non_valido: ['err', 'Dati del modulo non leggibili: nessuna modifica salvata.'],
    versione_non_trovata: ['err', 'Versione non trovata nello storico.'],
    errore_db: ['err', 'Errore di salvataggio su D1: nessuna modifica applicata.']
  };
  const m = messaggi[msg];
  const datiJson = JSON.stringify({ schema: dati.schema, tipi: TIPI_CAMPO, visibilita: VISIBILITA, nomeAps: settings.nome_aps || 'la nostra APS' }).replace(/</g, '\\u003c');
  const dataIt = (v) => { const s = String(v || ''); return s.length >= 16 ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)} ${s.slice(11, 16)}` : s; };

  return `
  <style>
    .fb-wrap { max-width: 1400px; margin: 0 auto; }
    .fb-btn { background:#181922; border:1px solid #272a37; color:#e4e4e7; padding:0.5rem 0.9rem; border-radius:6px; font-size:0.82rem; cursor:pointer; font-family:inherit; display:inline-flex; align-items:center; gap:0.35rem; }
    .fb-btn:hover { border-color:${colore}; }
    .fb-btn-primary { background:${colore}; border-color:${colore}; color:#fff; font-weight:600; }
    .fb-btn-danger:hover { border-color:#ef4444; color:#fca5a5; }
    .fb-btn-mini { padding:0.25rem 0.5rem; font-size:0.75rem; }
    .fb-btn[disabled] { opacity:0.35; cursor:not-allowed; }
    .fb-grid { display:grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap:1.25rem; align-items:start; }
    @media (max-width: 1100px) { .fb-grid { grid-template-columns: 1fr; } }
    .fb-card { background:#13141b; border:1px solid #272a37; border-radius:12px; padding:1rem 1.1rem; margin-bottom:0.9rem; }
    .fb-card-head { display:flex; justify-content:space-between; align-items:flex-start; gap:0.75rem; }
    .fb-passo-num { font-size:0.72rem; font-weight:700; color:${colore}; text-transform:uppercase; letter-spacing:0.05em; }
    .fb-passo-titolo { font-family:'Outfit',sans-serif; font-size:1.05rem; color:#f4f4f5; margin:0.15rem 0 0.25rem; }
    .fb-passo-desc { font-size:0.8rem; color:#a1a1aa; margin:0; }
    .fb-campo { display:flex; align-items:center; gap:0.6rem; padding:0.55rem 0.65rem; border:1px solid #1e2029; border-radius:8px; margin-top:0.45rem; background:#0d0e13; }
    .fb-campo-main { flex:1; min-width:0; }
    .fb-campo-label { font-size:0.86rem; color:#f4f4f5; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .fb-campo-meta { font-size:0.72rem; color:#71717a; margin-top:0.1rem; }
    .fb-badge { font-size:0.66rem; padding:1px 7px; border-radius:999px; border:1px solid #333645; color:#a1a1aa; margin-left:0.3rem; }
    .fb-badge-sys { border-color:${colore}88; color:${colore}; }
    .fb-badge-req { border-color:#ef444466; color:#fca5a5; }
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
    .fb-schermo .pv-aiuto { font-size:0.7rem; color:#71717a; margin-top:0.2rem; }
    .fb-schermo .pv-chk { display:flex; gap:0.5rem; align-items:flex-start; font-size:0.78rem; color:#d4d4d8; background:#13141b; border:1px solid #272a37; border-radius:7px; padding:0.55rem; }
    .fb-schermo .pv-scelta { border:1px solid #272a37; border-radius:8px; padding:0.6rem; margin-bottom:0.4rem; font-size:0.8rem; color:#f4f4f5; background:#13141b; }
    .fb-schermo .pv-scelta small { display:block; color:#a1a1aa; margin-top:0.15rem; }
    .fb-schermo .pv-sep { border:0; border-top:1px dashed #272a37; margin:1.1rem 0; }
    .fb-modal { display:none; position:fixed; inset:0; background:rgba(0,0,0,0.7); z-index:1000; align-items:flex-start; justify-content:center; padding:2rem 1rem; overflow-y:auto; }
    .fb-modal.aperto { display:flex; }
    .fb-box { background:#13141b; border:1px solid #272a37; border-radius:12px; width:100%; max-width:620px; padding:1.4rem; }
    .fb-lab { display:flex; flex-direction:column; gap:0.3rem; font-size:0.78rem; color:#a1a1aa; margin-bottom:0.75rem; }
    .fb-input { background:#0d0e13; border:1px solid #272a37; color:#f4f4f5; padding:0.55rem 0.65rem; border-radius:6px; font-size:0.86rem; font-family:inherit; width:100%; box-sizing:border-box; }
    .fb-input:focus { outline:none; border-color:${colore}; }
    .fb-input[disabled] { opacity:0.5; }
    .fb-2col { display:grid; grid-template-columns:1fr 1fr; gap:0.75rem; }
    .fb-opz { display:flex; gap:0.4rem; margin-bottom:0.4rem; }
    .fb-avviso { padding:0.75rem 1rem; border-radius:8px; font-size:0.85rem; margin-bottom:1rem; }
    .fb-avviso.ok { background:rgba(16,185,129,0.12); border:1px solid #10b981; color:#6ee7b7; }
    .fb-avviso.err { background:rgba(239,68,68,0.12); border:1px solid #ef4444; color:#fca5a5; }
    .fb-modifiche { display:none; color:#f59e0b; font-size:0.8rem; align-self:center; }
    .fb-modifiche.visibile { display:inline; }
    body.light-theme .fb-card, body.light-theme .fb-box, body.light-theme .fb-schermo { background:#ffffff; border-color:#e4e4e7; }
    body.light-theme .fb-campo, body.light-theme .fb-input, body.light-theme .fb-schermo .pv-in, body.light-theme .fb-schermo .pv-chk, body.light-theme .fb-schermo .pv-scelta { background:#f8f8fa; border-color:#e4e4e7; }
    body.light-theme .fb-btn { background:#f4f4f5; border-color:#d4d4d8; color:#27272a; }
    body.light-theme .fb-btn-primary { background:${colore}; border-color:${colore}; color:#fff; }
    body.light-theme .fb-passo-titolo, body.light-theme .fb-campo-label, body.light-theme .fb-schermo h3, body.light-theme .fb-input, body.light-theme .fb-schermo .pv-scelta, body.light-theme .fb-schermo label.pv-l, body.light-theme .fb-schermo .pv-chk, body.light-theme .fb-titolo { color:#18181b; }
    body.light-theme .fb-tab { border-color:#d4d4d8; color:#52525b; }
    body.light-theme .fb-tab.attivo { color:#18181b; }
  </style>

  <div class="fb-wrap">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;flex-wrap:wrap;margin-bottom:1.25rem;">
      <div>
        <h1 class="fb-titolo" style="font-family:'Outfit',sans-serif;color:#f4f4f5;font-size:1.5rem;margin:0 0 0.3rem;">5.1 Form Builder Dinamico</h1>
        <p style="color:#71717a;font-size:0.88rem;margin:0;max-width:720px;">Qui decidi titoli, testi, campi e consensi dei moduli pubblici senza toccare il codice. I campi con il bollino <b style="color:${colore};">sistema</b> sono collegati all'anagrafica: puoi rinominarli e spiegarli, ma non eliminarli.</p>
      </div>
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;">
        <span class="fb-modifiche" id="fb-modifiche">● Modifiche non salvate</span>
        <button type="button" class="fb-btn" id="fb-apri-storico">🕘 Versioni (${storico.length})</button>
        <button type="button" class="fb-btn" id="fb-nuovo-passo">＋ Nuova sezione</button>
        <button type="button" class="fb-btn fb-btn-primary" id="fb-salva">💾 Salva modulo</button>
      </div>
    </div>

    ${m ? `<div class="fb-avviso ${m[0]}">${esc(m[1])}</div>` : ''}

    <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;margin-bottom:1rem;">
      ${MODULI_GESTITI.map(x => `<a href="/admin?view=5-1&modulo=${esc(x.slug)}" class="fb-tab ${x.slug === slug ? 'attivo' : ''}" style="text-decoration:none;">📝 ${esc(x.titolo)}</a>`).join('')}
      <span style="font-size:0.78rem;color:#71717a;margin-left:auto;">${dati.personalizzato ? `Versione ${esc(dati.versione)} · salvata il ${esc(dataIt(dati.aggiornato_il))}${dati.aggiornato_da ? ' da ' + esc(dati.aggiornato_da) : ''}` : 'Modello predefinito (mai salvato)'} · pagina pubblica <a href="${esc(modulo.pubblico)}" target="_blank" style="color:${accento};">${esc(modulo.pubblico)}</a></span>
    </div>

    <div class="fb-avviso" style="background:${colore}14;border:1px solid ${colore}55;color:#d4d4d8;">
      ℹ️ Gli importi delle quote non si scrivono qui: arrivano dalle <b>Regole Tessere &amp; Quote Predefinite</b> della sezione 1.1. Nei testi puoi scrivere <code>{nome_aps}</code> per inserire automaticamente il nome dell'associazione.
    </div>

    <div class="fb-grid">
      <div id="fb-editor"></div>
      <div class="fb-anteprima">
        <div class="fb-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.6rem;">
            <b style="color:#f4f4f5;font-size:0.9rem;" class="fb-passo-titolo">👁️ Anteprima</b>
            <div class="fb-device">
              <button type="button" class="fb-tab attivo" data-device="desktop">🖥️ Desktop</button>
              <button type="button" class="fb-tab" data-device="tablet">📱 Tablet</button>
              <button type="button" class="fb-tab" data-device="mobile">📲 Cellulare</button>
            </div>
          </div>
          <div class="fb-device">
            <button type="button" class="fb-tab attivo" data-percorso="adulto">🎭 Socio maggiorenne</button>
            <button type="button" class="fb-tab" data-percorso="minore">🧒 Iscrizione minore</button>
          </div>
          <div class="fb-schermo" id="fb-schermo"></div>
        </div>
      </div>
    </div>
  </div>

  <form id="fb-form-salva" method="POST" action="/admin/form-builder/salva" style="display:none;">
    <input type="hidden" name="slug" value="${esc(slug)}">
    <input type="hidden" name="schema_json" id="fb-schema-json">
  </form>

  <!-- Modale campo -->
  <div class="fb-modal" id="fb-modal-campo">
    <div class="fb-box">
      <h3 id="fb-mc-titolo" style="font-family:'Outfit',sans-serif;color:#f4f4f5;margin:0 0 1rem;" class="fb-passo-titolo">Campo</h3>
      <div id="fb-mc-sys" class="fb-avviso" style="display:none;background:${colore}14;border:1px solid ${colore}55;color:#d4d4d8;font-size:0.78rem;">Campo di sistema collegato all'anagrafica: tipo e codice non si possono cambiare.</div>
      <label class="fb-lab">Testo della domanda / etichetta *<textarea class="fb-input" id="fb-mc-etichetta" rows="2"></textarea></label>
      <div class="fb-2col">
        <label class="fb-lab">Tipo di campo<select class="fb-input" id="fb-mc-tipo"></select></label>
        <label class="fb-lab">Quando compare<select class="fb-input" id="fb-mc-visibile"></select></label>
      </div>
      <div class="fb-2col">
        <label class="fb-lab">Testo segnaposto<input class="fb-input" id="fb-mc-placeholder" placeholder="es. Mario Rossi"></label>
        <label class="fb-lab">Larghezza<select class="fb-input" id="fb-mc-larghezza"><option value="meta">Mezza riga</option><option value="piena">Riga intera</option></select></label>
      </div>
      <label class="fb-lab">Testo di aiuto sotto il campo<input class="fb-input" id="fb-mc-aiuto" placeholder="Facoltativo"></label>
      <label style="display:flex;gap:0.5rem;align-items:center;font-size:0.85rem;color:#e4e4e7;margin-bottom:0.9rem;"><input type="checkbox" id="fb-mc-obbligatorio"> Risposta obbligatoria <span id="fb-mc-obb-nota" style="font-size:0.72rem;color:#71717a;"></span></label>
      <div id="fb-mc-opzioni-box" style="display:none;">
        <div style="font-size:0.78rem;color:#a1a1aa;margin-bottom:0.4rem;">Opzioni di risposta</div>
        <div id="fb-mc-opzioni"></div>
        <button type="button" class="fb-btn fb-btn-mini" id="fb-mc-add-opz">＋ Aggiungi opzione</button>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:0.5rem;margin-top:1.2rem;">
        <button type="button" class="fb-btn" data-chiudi="fb-modal-campo">Annulla</button>
        <button type="button" class="fb-btn fb-btn-primary" id="fb-mc-ok">Applica</button>
      </div>
    </div>
  </div>

  <!-- Modale sezione -->
  <div class="fb-modal" id="fb-modal-passo">
    <div class="fb-box">
      <h3 style="font-family:'Outfit',sans-serif;color:#f4f4f5;margin:0 0 1rem;" class="fb-passo-titolo">Sezione del modulo</h3>
      <label class="fb-lab">Titolo *<input class="fb-input" id="fb-mp-titolo"></label>
      <label class="fb-lab">Descrizione sotto il titolo<textarea class="fb-input" id="fb-mp-desc" rows="3"></textarea></label>
      <label class="fb-lab">Quando compare<select class="fb-input" id="fb-mp-visibile"></select></label>
      <div style="display:flex;justify-content:flex-end;gap:0.5rem;margin-top:1rem;">
        <button type="button" class="fb-btn" data-chiudi="fb-modal-passo">Annulla</button>
        <button type="button" class="fb-btn fb-btn-primary" id="fb-mp-ok">Applica</button>
      </div>
    </div>
  </div>

  <!-- Modale versioni -->
  <div class="fb-modal" id="fb-modal-storico">
    <div class="fb-box">
      <h3 style="font-family:'Outfit',sans-serif;color:#f4f4f5;margin:0 0 0.4rem;" class="fb-passo-titolo">🕘 Versioni salvate</h3>
      <p style="font-size:0.8rem;color:#a1a1aa;margin:0 0 1rem;">Ogni salvataggio conserva la versione precedente (ultime 20). Ripristinare crea una nuova versione: non si perde nulla.</p>
      ${storico.length ? storico.map(s => `
        <form method="POST" action="/admin/form-builder/ripristina-versione" class="fb-campo" style="justify-content:space-between;" onsubmit="return confirm('Ripristinare la versione ${esc(s.versione)}? Le modifiche non salvate andranno perse.');">
          <input type="hidden" name="slug" value="${esc(slug)}"><input type="hidden" name="versione" value="${esc(s.versione)}">
          <span class="fb-campo-label">Versione ${esc(s.versione)} <span class="fb-campo-meta">· ${esc(dataIt(s.salvato_il))}${s.salvato_da ? ' · ' + esc(s.salvato_da) : ''}</span></span>
          <button type="submit" class="fb-btn fb-btn-mini">↩️ Ripristina</button>
        </form>`).join('') : '<p style="font-size:0.85rem;color:#71717a;">Nessuna versione precedente.</p>'}
      <form method="POST" action="/admin/form-builder/ripristina-predefinito" style="margin-top:1rem;" onsubmit="return confirm('Ripristinare il modello predefinito? I campi aggiunti verranno tolti (la versione attuale resta nello storico).');">
        <input type="hidden" name="slug" value="${esc(slug)}">
        <button type="submit" class="fb-btn fb-btn-danger">♻️ Torna al modello predefinito</button>
      </form>
      <div style="display:flex;justify-content:flex-end;margin-top:1rem;"><button type="button" class="fb-btn" data-chiudi="fb-modal-storico">Chiudi</button></div>
    </div>
  </div>

  <script type="application/json" id="fb-dati">${datiJson}</script>
  <script>
  (function () {
    var D = JSON.parse(document.getElementById('fb-dati').textContent);
    var S = D.schema, TIPI = D.tipi, VIS = D.visibilita;
    var device = 'desktop', percorso = 'adulto', sporco = false, edit = null;
    var CON_OPZIONI = ['scelta', 'scelta_singola', 'scelta_multipla'];
    function $(id) { return document.getElementById(id); }
    function e(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function nomeAps(t) { return String(t || '').split('{nome_aps}').join(D.nomeAps); }
    function segnaSporco() { sporco = true; $('fb-modifiche').classList.add('visibile'); }
    function opzioniSelect(sel, mappa, val) { sel.innerHTML = Object.keys(mappa).map(function (k) { return '<option value="' + k + '"' + (k === val ? ' selected' : '') + '>' + e(mappa[k]) + '</option>'; }).join(''); }
    function puoSpostarePasso(i, d) { var j = i + d; if (j < 0 || j >= S.passi.length) return false; var a = S.passi[i].id, b = S.passi[j].id; return a !== 'percorso' && a !== 'consensi' && b !== 'percorso' && b !== 'consensi'; }

    function renderEditor() {
      $('fb-editor').innerHTML = S.passi.map(function (p, i) {
        var campi = p.campi.map(function (c, k) {
          return '<div class="fb-campo">' +
            '<div class="fb-campo-main"><div class="fb-campo-label">' + e(c.etichetta) + '</div>' +
            '<div class="fb-campo-meta">' + e(TIPI[c.tipo] || c.tipo) + ' · ' + e(VIS[c.visibile] || 'Sempre') +
            (c.sistema ? '<span class="fb-badge fb-badge-sys">sistema</span>' : '<span class="fb-badge">aggiunto</span>') +
            (c.obbligatorio ? '<span class="fb-badge fb-badge-req">obbligatorio</span>' : '') + '</div></div>' +
            '<div class="fb-tools">' +
            '<button type="button" class="fb-btn fb-btn-mini" data-az="c-su" data-p="' + i + '" data-c="' + k + '"' + (k === 0 ? ' disabled' : '') + ' title="Sposta su">↑</button>' +
            '<button type="button" class="fb-btn fb-btn-mini" data-az="c-giu" data-p="' + i + '" data-c="' + k + '"' + (k === p.campi.length - 1 ? ' disabled' : '') + ' title="Sposta giù">↓</button>' +
            '<button type="button" class="fb-btn fb-btn-mini" data-az="c-mod" data-p="' + i + '" data-c="' + k + '">✏️</button>' +
            (c.sistema ? '' : '<button type="button" class="fb-btn fb-btn-mini fb-btn-danger" data-az="c-del" data-p="' + i + '" data-c="' + k + '" title="Elimina">🗑️</button>') +
            '</div></div>';
        }).join('');
        return '<div class="fb-card">' +
          '<div class="fb-card-head"><div style="min-width:0;">' +
          '<div class="fb-passo-num">Passo ' + (i + 1) + ' · ' + e(VIS[p.visibile] || 'Sempre') + (p.sistema ? '' : ' · sezione aggiunta') + '</div>' +
          '<div class="fb-passo-titolo">' + e(p.titolo) + '</div>' +
          '<p class="fb-passo-desc">' + e(nomeAps(p.descrizione)) + '</p></div>' +
          '<div class="fb-tools">' +
          '<button type="button" class="fb-btn fb-btn-mini" data-az="p-su" data-p="' + i + '"' + (puoSpostarePasso(i, -1) ? '' : ' disabled') + '>↑</button>' +
          '<button type="button" class="fb-btn fb-btn-mini" data-az="p-giu" data-p="' + i + '"' + (puoSpostarePasso(i, 1) ? '' : ' disabled') + '>↓</button>' +
          '<button type="button" class="fb-btn fb-btn-mini" data-az="p-mod" data-p="' + i + '">✏️</button>' +
          (p.sistema ? '' : '<button type="button" class="fb-btn fb-btn-mini fb-btn-danger" data-az="p-del" data-p="' + i + '">🗑️</button>') +
          '</div></div>' + campi +
          '<button type="button" class="fb-btn fb-btn-mini" style="margin-top:0.6rem;" data-az="c-add" data-p="' + i + '">＋ Aggiungi campo</button>' +
          '</div>';
      }).join('');
      renderAnteprima();
    }

    function visibilePer(v) { return !v || v === 'sempre' || v === percorso; }

    function renderCampoPv(c) {
      var req = c.obbligatorio ? ' *' : '';
      var cls = c.larghezza === 'piena' || c.tipo === 'conferma' || c.tipo === 'info' || c.tipo === 'scelta_singola' || c.tipo === 'scelta_multipla' || c.tipo === 'testo_lungo' ? ' pv-full' : '';
      var aiuto = c.aiuto ? '<div class="pv-aiuto">' + e(nomeAps(c.aiuto)) + '</div>' : '';
      var corpo;
      if (c.tipo === 'conferma') corpo = '<div class="pv-chk"><input type="checkbox" disabled><span>' + e(nomeAps(c.etichetta)) + req + '</span></div>' + aiuto;
      else if (c.tipo === 'info') corpo = '<div class="pv-desc" style="margin:0;">' + e(nomeAps(c.etichetta)) + '</div>';
      else if (c.tipo === 'scelta_singola' || c.tipo === 'scelta_multipla') corpo = '<label class="pv-l">' + e(c.etichetta) + req + '</label>' + (c.opzioni || []).map(function (o) { return '<div class="pv-scelta">' + (c.tipo === 'scelta_singola' ? '○ ' : '☐ ') + e(o.etichetta) + (o.descrizione ? '<small>' + e(o.descrizione) + '</small>' : '') + '</div>'; }).join('') + aiuto;
      else if (c.tipo === 'scelta') corpo = '<label class="pv-l">' + e(c.etichetta) + req + '</label><select class="pv-in" disabled>' + (c.opzioni || []).map(function (o) { return '<option>' + e(o.etichetta) + '</option>'; }).join('') + '</select>' + aiuto;
      else if (c.tipo === 'testo_lungo') corpo = '<label class="pv-l">' + e(c.etichetta) + req + '</label><textarea class="pv-in" rows="2" disabled placeholder="' + e(c.placeholder) + '"></textarea>' + aiuto;
      else corpo = '<label class="pv-l">' + e(c.etichetta) + req + '</label><input class="pv-in" disabled placeholder="' + e(c.tipo === 'data' ? 'gg/mm/aaaa' : c.placeholder) + '">' + aiuto;
      return '<div class="' + cls + '">' + corpo + '</div>';
    }

    function renderAnteprima() {
      var n = 0;
      var html = S.passi.filter(function (p) { return visibilePer(p.visibile); }).map(function (p) {
        n++;
        var campi = p.campi.filter(function (c) { return visibilePer(c.visibile); }).map(renderCampoPv).join('');
        return '<div class="pv-step">Passo ' + n + '</div><h3>' + e(p.titolo) + '</h3>' + (p.descrizione ? '<p class="pv-desc">' + e(nomeAps(p.descrizione)) + '</p>' : '') + '<div class="pv-grid">' + (campi || '<div class="pv-full pv-aiuto">Nessun campo visibile per questo percorso.</div>') + '</div>';
      }).join('<hr class="pv-sep">');
      var sch = $('fb-schermo');
      sch.innerHTML = html;
      sch.style.maxWidth = device === 'mobile' ? '380px' : (device === 'tablet' ? '700px' : '100%');
      sch.classList.toggle('mobile', device === 'mobile');
    }

    // ---- Modale campo ----
    function righeOpzioni(op, bloccate, conDesc) {
      $('fb-mc-opzioni').innerHTML = op.map(function (o, i) {
        return '<div class="fb-opz"><input class="fb-input" data-opz="' + i + '" value="' + e(o.etichetta) + '" placeholder="Testo opzione">' +
          (conDesc ? '<input class="fb-input" data-opzdesc="' + i + '" value="' + e(o.descrizione || '') + '" placeholder="Descrizione">' : '') +
          (bloccate ? '' : '<button type="button" class="fb-btn fb-btn-mini fb-btn-danger" data-delopz="' + i + '">✕</button>') + '</div>';
      }).join('');
      $('fb-mc-add-opz').style.display = bloccate ? 'none' : '';
    }
    function leggiOpzioni() {
      return Array.prototype.map.call($('fb-mc-opzioni').querySelectorAll('[data-opz]'), function (inp) {
        var i = inp.getAttribute('data-opz');
        var base = edit.opzioniTmp[i] || {};
        var d = $('fb-mc-opzioni').querySelector('[data-opzdesc="' + i + '"]');
        var o = { valore: base.valore || '', etichetta: inp.value.trim() };
        if (d) o.descrizione = d.value.trim();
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
      opzioniSelect($('fb-mc-tipo'), TIPI, c.tipo); $('fb-mc-tipo').disabled = !!c.sistema;
      opzioniSelect($('fb-mc-visibile'), VIS, c.visibile || 'sempre'); $('fb-mc-visibile').disabled = !!c.sistema;
      $('fb-mc-placeholder').value = c.placeholder || '';
      $('fb-mc-larghezza').value = c.larghezza === 'piena' ? 'piena' : 'meta';
      $('fb-mc-aiuto').value = c.aiuto || '';
      $('fb-mc-obbligatorio').checked = !!c.obbligatorio;
      $('fb-mc-obb-nota').textContent = c.bloccaObbligatorio ? '(sempre obbligatorio: serve per legge o per l\\'anagrafica)' : '';
      var conDesc = (c.opzioni || []).some(function (o) { return o.descrizione !== undefined; });
      righeOpzioni(edit.opzioniTmp, !!c.opzioniBloccate, conDesc);
      aggiornaBoxOpzioni();
      $('fb-modal-campo').classList.add('aperto');
    }
    $('fb-mc-tipo').addEventListener('change', aggiornaBoxOpzioni);
    $('fb-mc-add-opz').addEventListener('click', function () {
      edit.opzioniTmp = leggiOpzioni(); edit.opzioniTmp.push({ valore: '', etichetta: '' });
      righeOpzioni(edit.opzioniTmp, false, false);
    });
    $('fb-mc-opzioni').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-delopz]'); if (!b) return;
      edit.opzioniTmp = leggiOpzioni(); edit.opzioniTmp.splice(+b.getAttribute('data-delopz'), 1);
      righeOpzioni(edit.opzioniTmp, false, false);
    });
    $('fb-mc-ok').addEventListener('click', function () {
      var et = $('fb-mc-etichetta').value.trim();
      if (!et) { alert('Scrivi il testo della domanda.'); return; }
      var c = edit.campo;
      c.etichetta = et;
      if (!c.sistema) { c.tipo = $('fb-mc-tipo').value; c.visibile = $('fb-mc-visibile').value; }
      c.placeholder = $('fb-mc-placeholder').value.trim();
      c.larghezza = $('fb-mc-larghezza').value;
      c.aiuto = $('fb-mc-aiuto').value.trim();
      if (!c.bloccaObbligatorio) c.obbligatorio = c.tipo === 'info' ? false : $('fb-mc-obbligatorio').checked;
      if (CON_OPZIONI.indexOf(c.tipo) > -1) {
        var op = leggiOpzioni().filter(function (o) { return o.etichetta; });
        if (!op.length) { alert('Aggiungi almeno un\\'opzione di risposta.'); return; }
        op.forEach(function (o, i) { if (!o.valore) o.valore = (o.etichetta.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'opzione') + '_' + (i + 1); });
        c.opzioni = op;
      } else if (!c.sistema) { c.opzioni = []; }
      if (edit.ci === null) {
        c.chiave = 'extra_' + (et.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 28) || 'campo');
        S.passi[edit.pi].campi.push(c);
      }
      $('fb-modal-campo').classList.remove('aperto');
      segnaSporco(); renderEditor();
    });

    // ---- Modale sezione ----
    var editPasso = null;
    function apriPasso(pi) {
      var nuovo = pi === null;
      var p = nuovo ? { id: 'extra_' + Date.now().toString(36), sistema: false, visibile: 'sempre', titolo: '', descrizione: '', campi: [] } : S.passi[pi];
      editPasso = { pi: pi, passo: p };
      $('fb-mp-titolo').value = p.titolo;
      $('fb-mp-desc').value = p.descrizione || '';
      opzioniSelect($('fb-mp-visibile'), VIS, p.visibile || 'sempre');
      $('fb-mp-visibile').disabled = !!p.sistema;
      $('fb-modal-passo').classList.add('aperto');
    }
    $('fb-mp-ok').addEventListener('click', function () {
      var t = $('fb-mp-titolo').value.trim();
      if (!t) { alert('Scrivi il titolo della sezione.'); return; }
      var p = editPasso.passo;
      p.titolo = t; p.descrizione = $('fb-mp-desc').value.trim();
      if (!p.sistema) p.visibile = $('fb-mp-visibile').value;
      if (editPasso.pi === null) {
        var ult = S.passi.findIndex(function (x) { return x.id === 'consensi'; });
        S.passi.splice(ult > -1 ? ult : S.passi.length, 0, p);
      }
      $('fb-modal-passo').classList.remove('aperto');
      segnaSporco(); renderEditor();
    });

    // ---- Azioni editor (delegazione: nessun ID dentro onclick) ----
    $('fb-editor').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-az]'); if (!b || b.disabled) return;
      var az = b.getAttribute('data-az'), pi = +b.getAttribute('data-p'), ci = b.hasAttribute('data-c') ? +b.getAttribute('data-c') : null;
      var campi = S.passi[pi].campi, t;
      if (az === 'c-su' && ci > 0) { t = campi[ci - 1]; campi[ci - 1] = campi[ci]; campi[ci] = t; }
      else if (az === 'c-giu' && ci < campi.length - 1) { t = campi[ci + 1]; campi[ci + 1] = campi[ci]; campi[ci] = t; }
      else if (az === 'c-mod') { apriCampo(pi, ci); return; }
      else if (az === 'c-add') { apriCampo(pi, null); return; }
      else if (az === 'c-del') { if (!confirm('Eliminare il campo "' + campi[ci].etichetta + '"? Le risposte già raccolte restano nelle domande arrivate.')) return; campi.splice(ci, 1); }
      else if (az === 'p-su' && puoSpostarePasso(pi, -1)) { t = S.passi[pi - 1]; S.passi[pi - 1] = S.passi[pi]; S.passi[pi] = t; }
      else if (az === 'p-giu' && puoSpostarePasso(pi, 1)) { t = S.passi[pi + 1]; S.passi[pi + 1] = S.passi[pi]; S.passi[pi] = t; }
      else if (az === 'p-mod') { apriPasso(pi); return; }
      else if (az === 'p-del') { if (!confirm('Eliminare la sezione "' + S.passi[pi].titolo + '" con tutti i suoi campi?')) return; S.passi.splice(pi, 1); }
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
    $('fb-nuovo-passo').addEventListener('click', function () { apriPasso(null); });
    $('fb-apri-storico').addEventListener('click', function () { $('fb-modal-storico').classList.add('aperto'); });
    $('fb-salva').addEventListener('click', function () {
      sporco = false;
      $('fb-schema-json').value = JSON.stringify(S);
      $('fb-form-salva').submit();
    });
    window.addEventListener('beforeunload', function (ev) { if (sporco) { ev.preventDefault(); ev.returnValue = ''; } });

    renderEditor();
  })();
  </script>`;
}
