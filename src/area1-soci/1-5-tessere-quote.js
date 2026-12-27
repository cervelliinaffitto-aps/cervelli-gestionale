import { emailEventoSocio, eventoSistemaAttivo } from '../shared/notifiche-email.js';
import { leggibileSu } from '../shared/aspetto-temi.js';
import { datiPer, NOTA_RICEVUTA_PREDEFINITA } from '../shared/dati-extra.js';
import { meseInizio, annoSocialeDa, annoSocialeCorrente, etichettaAnno, annoUilt, scadenzaAnno, inizioAnno, sqlAnnoSociale, oggiItalia } from '../shared/anno-sociale.js';
// src/area1-soci/1-5-tessere-quote.js
// Sezione 1.5 - Tessere APS, Quote Sociali & UILT
// Modulo isolato: crea da solo la tabella quote_sociali (una quota per socio per anno sociale) e registra anche la quota incassata in delibera.
// Pacchetto H: la colonna «anno» è l'anno sociale APS (1° novembre - 31 ottobre) indicato con l'anno d'inizio (2026 = 2026/27);
// la tessera UILT è dell'anno solare successivo (2027), salvo eccezione scritta per il singolo socio (colonna anno_uilt).

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

// Icone disegnate con il colore del testo del pulsante: leggibili in tema chiaro e scuro
const ICONA_EMAIL = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>';
const ICONA_WHATSAPP = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.5 11.6a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.5-4.3A8.5 8.5 0 1 1 20.5 11.6z"/><path d="M9 8.8c0 3.3 2.9 6.2 6.2 6.2l1.3-1.5-2-1-1 .9c-1-.4-2.5-1.9-2.9-2.9l.9-1-1-2z"/></svg>';

function oggiIso() {
  return new Date().toISOString().slice(0, 10);
}

function euro(n) {
  return Number(n || 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

function leggiQuote(settings) {
  let lista = [
    { nome: 'Ordinaria', importo: settings.quota_ordinaria || '10.00' },
    { nome: 'Minori / Lab', importo: settings.quota_ridotta || '5.00' },
    { nome: 'Sostenitore', importo: settings.quota_sostenitore || '25.00' }
  ];
  try {
    const p = typeof settings.quote_predefinite_json === 'string' ? JSON.parse(settings.quote_predefinite_json) : settings.quote_predefinite_json;
    if (Array.isArray(p) && p.length) lista = p;
  } catch (_) {}
  return lista;
}

// Registro dei promemoria quota (email e WhatsApp) per anno sociale: mostra in 1.5 chi è già stato avvisato
let colonnePromemoriaOk = false;
export async function ensurePromemoriaTable(env) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS promemoria_quote (id INTEGER PRIMARY KEY AUTOINCREMENT, socio_id TEXT NOT NULL, anno INTEGER NOT NULL, canale TEXT NOT NULL, inviato_il TEXT DEFAULT (datetime('now')))").run();
  // Pacchetto E: chi ha inviato e a quale indirizzo/numero (colonne aggiunte una sola volta, i dati esistenti restano)
  if (!colonnePromemoriaOk) {
    const col = await env.DB.prepare('PRAGMA table_info(promemoria_quote)').all();
    const nomi = new Set((col.results || []).map(c => c.name));
    for (const c of ['operatore', 'destinatario']) if (!nomi.has(c)) await env.DB.prepare(`ALTER TABLE promemoria_quote ADD COLUMN ${c} TEXT`).run();
    colonnePromemoriaOk = true;
  }
}

// Destinatario reale del promemoria: per i minori l'email del genitore/tutore (come fa il motore email)
async function destinatarioPromemoria(env, socioId, canale) {
  const s = await env.DB.prepare('SELECT email, telefono, is_minore, tutore_id FROM soci WHERE id = ?').bind(String(socioId)).first().catch(() => null);
  if (!s) return '';
  if (canale === 'whatsapp') return s.telefono || '';
  if (Number(s.is_minore) === 1 && s.tutore_id) {
    const t = await env.DB.prepare('SELECT email FROM tutori WHERE id = ?').bind(s.tutore_id).first().catch(() => null);
    if (t && t.email) return `${t.email} (genitore/tutore)`;
  }
  return s.email || '';
}

// Pacchetto F: la tabella quote_sociali esisteva in D1 con uno schema più vecchio (anno_sociale, quota_aps_importo…)
// e «CREATE TABLE IF NOT EXISTS» non la aggiorna. Se lo schema non è quello attuale, la tabella vecchia viene
// rinominata (non cancellata: resta come archivio), si crea quella nuova e vi si copiano le quote riconoscibili.
const COLONNE_QUOTE = ['socio_id', 'anno', 'categoria', 'importo', 'metodo', 'data_versamento', 'numero_ricevuta', 'tessera_uilt', 'note'];
const SQL_QUOTE = `CREATE TABLE IF NOT EXISTS quote_sociali (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      socio_id INTEGER NOT NULL,
      anno INTEGER NOT NULL,
      categoria TEXT,
      importo REAL NOT NULL DEFAULT 0,
      metodo TEXT,
      data_versamento TEXT,
      numero_ricevuta TEXT,
      tessera_uilt TEXT,
      note TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(socio_id, anno)
    )`;
let quoteOk = false;
let meseCache = null;
// Mese d'inizio dell'anno sociale (impostazione anno_sociale_mese_inizio, predefinito novembre)
export async function leggiMese(env) {
  if (meseCache) return meseCache;
  try {
    const r = await env.DB.prepare("SELECT valore FROM impostazioni_gestionale WHERE chiave = 'anno_sociale_mese_inizio'").first();
    meseCache = meseInizio({ anno_sociale_mese_inizio: r && r.valore });
  } catch (_) { meseCache = meseInizio({}); }
  return meseCache;
}

// Pacchetto H: fino a oggi «anno» era l'anno solare del versamento. Una sola volta, le quote versate da gennaio a ottobre
// passano all'anno sociale iniziato l'autunno prima (es. versata a marzo 2026 → 2025/26). Quelle di novembre e dicembre
// restano dove sono (dicembre 2026 → 2026/27). Se per quel socio esiste già una quota nell'anno corretto, la riga non si tocca.
async function riallineaAnnoSociale(env) {
  const flag = await env.DB.prepare("SELECT valore FROM impostazioni_gestionale WHERE chiave = 'quote_anno_sociale_allineate'").first().catch(() => null);
  if (flag) return;
  const mese = await leggiMese(env);
  let quote = 0, promemoria = 0, daControllare = 0;
  if (mese > 1) {
    const r = await env.DB.prepare(`UPDATE OR IGNORE quote_sociali SET anno = anno - 1, updated_at = CURRENT_TIMESTAMP,
        note = TRIM(COALESCE(note, '') || ' [Anno sociale riallineato dal Pacchetto H]')
      WHERE data_versamento GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]*' AND CAST(SUBSTR(data_versamento, 1, 4) AS INTEGER) = anno
        AND CAST(SUBSTR(data_versamento, 6, 2) AS INTEGER) < ?`).bind(mese).run();
    quote = (r.meta && r.meta.changes) || 0;
    // Quote non spostate perché il socio ha già una quota nell'anno corretto: da controllare a mano in 1.5
    const c = await env.DB.prepare(`SELECT COUNT(*) AS n FROM quote_sociali WHERE data_versamento GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]*'
        AND CAST(SUBSTR(data_versamento, 1, 4) AS INTEGER) = anno AND CAST(SUBSTR(data_versamento, 6, 2) AS INTEGER) < ?`).bind(mese).first();
    daControllare = Number(c && c.n) || 0;
    try {
      await ensurePromemoriaTable(env);
      const p = await env.DB.prepare(`UPDATE promemoria_quote SET anno = anno - 1
        WHERE CAST(SUBSTR(inviato_il, 1, 4) AS INTEGER) = anno AND CAST(SUBSTR(inviato_il, 6, 2) AS INTEGER) < ?`).bind(mese).run();
      promemoria = (p.meta && p.meta.changes) || 0;
    } catch (e) { console.error('Riallineamento promemoria non riuscito:', e); }
  }
  await env.DB.prepare("INSERT INTO impostazioni_gestionale (chiave, valore) VALUES ('quote_anno_sociale_allineate', ?) ON CONFLICT(chiave) DO NOTHING")
    .bind(`${oggiItalia()}: ${quote} quote e ${promemoria} promemoria spostati all'anno sociale corretto` + (daControllare ? `; ${daControllare} quote da controllare a mano (il socio aveva già una quota nell'anno corretto)` : '')).run();
  console.log(`Pacchetto H: riallineate ${quote} quote e ${promemoria} promemoria all'anno sociale`);
}

export async function ensureQuoteTable(env) {
  if (quoteOk) return;
  const info = await env.DB.prepare('PRAGMA table_info(quote_sociali)').all();
  const nomi = new Set((info.results || []).map(c => c.name));
  if (nomi.size && !COLONNE_QUOTE.every(c => nomi.has(c))) {
    const archivio = 'quote_sociali_schema_vecchio_' + new Date().toISOString().slice(0, 10).replace(/-/g, '');
    await env.DB.prepare(`ALTER TABLE quote_sociali RENAME TO ${archivio}`).run();
    await env.DB.prepare(SQL_QUOTE).run();
    // Recupero delle quote dallo schema vecchio, quando le colonne lo permettono
    const anno = nomi.has('anno') ? 'anno' : nomi.has('anno_sociale') ? "CAST(substr(anno_sociale, 1, 4) AS INTEGER)" : nomi.has('stagione') ? "CAST(substr(stagione, 1, 4) AS INTEGER)" : null;
    const importo = nomi.has('importo') ? 'importo' : nomi.has('quota_aps_importo') ? 'quota_aps_importo' : null;
    if (nomi.has('socio_id') && anno && importo) {
      try {
        await env.DB.prepare(`INSERT OR IGNORE INTO quote_sociali (socio_id, anno, importo, note)
          SELECT socio_id, ${anno}, COALESCE(${importo}, 0), 'Recuperata dallo schema precedente' FROM ${archivio} WHERE socio_id IS NOT NULL AND ${anno} IS NOT NULL`).run();
      } catch (e) { console.error('Recupero quote dallo schema vecchio non riuscito (restano nella tabella ' + archivio + '):', e); }
    }
    console.log('quote_sociali aggiornata: la tabella precedente è conservata come ' + archivio);
  } else {
    await env.DB.prepare(SQL_QUOTE).run();
  }
  // «ON CONFLICT(socio_id, anno)» richiede questo indice univoco
  try { await env.DB.prepare('CREATE UNIQUE INDEX IF NOT EXISTS idx_quote_socio_anno ON quote_sociali (socio_id, anno)').run(); }
  catch (e) { console.error('Indice univoco quote non creato (quote doppie per lo stesso anno?):', e); }
  // Pacchetto H: anno della tessera UILT del singolo socio (vuoto = regola generale, anno sociale + 1).
  // Aggiunta a parte, NON in COLONNE_QUOTE: così il controllo dello schema non archivia di nuovo la tabella.
  const dopo = await env.DB.prepare('PRAGMA table_info(quote_sociali)').all();
  if (!(dopo.results || []).some(c => c.name === 'anno_uilt')) await env.DB.prepare('ALTER TABLE quote_sociali ADD COLUMN anno_uilt INTEGER').run();
  try { await riallineaAnnoSociale(env); } catch (e) { console.error('Riallineamento anno sociale non riuscito (si riprova al prossimo accesso):', e); }
  quoteOk = true;
}

// Pacchetto H-bis: numero di ricevuta progressivo per anno sociale, «2026/27-001», se l'operatore non ne scrive uno
async function prossimaRicevuta(env, anno, mese) {
  const pref = etichettaAnno(anno, mese) + '-';
  const r = await env.DB.prepare('SELECT numero_ricevuta AS n FROM quote_sociali WHERE numero_ricevuta LIKE ?').bind(pref + '%').all();
  let max = 0;
  (r.results || []).forEach(x => { const k = parseInt(String(x.n).slice(pref.length), 10); if (k > max) max = k; });
  return pref + String(max + 1).padStart(3, '0');
}

async function salvaQuota(env, v) {
  await env.DB.prepare(`
    INSERT INTO quote_sociali (socio_id, anno, categoria, importo, metodo, data_versamento, numero_ricevuta, tessera_uilt, anno_uilt, note)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(socio_id, anno) DO UPDATE SET categoria = excluded.categoria, importo = excluded.importo, metodo = excluded.metodo,
      data_versamento = excluded.data_versamento, numero_ricevuta = excluded.numero_ricevuta, tessera_uilt = excluded.tessera_uilt,
      anno_uilt = excluded.anno_uilt, note = excluded.note, updated_at = CURRENT_TIMESTAMP
  `).bind(v.socio_id, v.anno, v.categoria, v.importo, v.metodo, v.data_versamento, v.numero_ricevuta, v.tessera_uilt, v.anno_uilt || null, v.note).run();
}

// Chiamata dalla rotta di delibera (Sezione 1.1): la quota incassata all'ammissione diventa la quota dell'anno sociale della delibera
// (delibera del 15/11/2026 → 2026/27; delibera del 10/03/2027 → sempre 2026/27).
export async function registraQuotaDaDelibera(env, socioId, formData) {
  try {
    await ensureQuoteTable(env);
    const g = (k) => (formData.get(k) || '').toString().trim();
    const data = g('data_delibera') || oggiIso();
    const importo = parseFloat(g('quota_versata').replace(',', '.'));
    if (!socioId || isNaN(importo)) return;
    const mese = await leggiMese(env);
    const annoQ = annoSocialeDa(data, mese) ?? annoSocialeCorrente(mese);
    await salvaQuota(env, {
      socio_id: socioId, anno: annoQ, categoria: g('categoria_quota') || null,
      importo, metodo: g('metodo_pagamento') || null, data_versamento: data, numero_ricevuta: await prossimaRicevuta(env, annoQ, mese), tessera_uilt: null, anno_uilt: null,
      note: g('note_delibera') || 'Quota versata in sede di ammissione'
    });
  } catch (err) {
    console.error('Quota della delibera non registrata:', err);
  }
}

export async function loadTessereQuoteView(env, settings = {}, url) {
  const annoCorrente = annoSocialeCorrente(meseInizio(settings));
  const anno = parseInt(url.searchParams.get('anno') || annoCorrente, 10) || annoCorrente;
  const msg = url.searchParams.get('msg') || '';
  let soci = [];
  let quote = [];
  let errore = '';
  try { await ensureQuoteTable(env); } catch (e) { console.error(e); }
  try {
    const filtro = `LOWER(COALESCE(s.stato_richiesta, '')) IN ('approvato', 'attivo') ORDER BY s.cognome COLLATE NOCASE, s.nome COLLATE NOCASE`;
    let r;
    // Con l'email del genitore/tutore (per i minori il promemoria va a lui); se il JOIN non riesce si usa la lettura semplice
    try { r = await env.DB.prepare(`SELECT s.*, t.email AS tutore_email FROM soci s LEFT JOIN tutori t ON s.tutore_id = t.id WHERE ${filtro}`).all(); }
    catch (_) { r = await env.DB.prepare(`SELECT s.* FROM soci s WHERE ${filtro}`).all(); }
    soci = r.results || [];
  } catch (err) {
    console.error('Lettura soci per 1.5 non riuscita:', err);
    errore = 'errore_db';
  }
  try {
    const r = await env.DB.prepare('SELECT * FROM quote_sociali WHERE anno = ?').bind(anno).all();
    quote = r.results || [];
  } catch (err) {
    console.error('Lettura quote_sociali non riuscita:', err);
  }
  let promemoria = [];
  try {
    await ensurePromemoriaTable(env);
    const r = await env.DB.prepare('SELECT * FROM promemoria_quote WHERE anno = ? ORDER BY inviato_il').bind(anno).all();
    promemoria = r.results || [];
  } catch (err) {
    console.error('Lettura promemoria_quote non riuscita:', err);
  }
  return renderTessereQuoteView(soci, quote, settings, anno, errore || msg, promemoria);
}

export async function handleTessereQuotePost(request, env, url, leggiImpostazioni = async () => ({}), operatore = null) {
  const chi = operatore ? `${operatore.nome || ''} ${operatore.cognome || ''}`.trim() || operatore.email || '' : '';
  const f = await request.formData();
  const g = (k) => (f.get(k) || '').toString().trim();
  const mese = await leggiMese(env);
  const anno = parseInt(g('anno'), 10) || annoSocialeCorrente(mese);
  const back = (m) => Response.redirect(`${url.origin}/admin?view=1-5&anno=${anno}&msg=${m}`, 302);
  try {
    await ensureQuoteTable(env);

    // Promemoria quota via email (Resend, template «Promemoria rinnovo tessera» di 5.2, attivazione in 5.1)
    if (url.pathname === '/admin/quote/promemoria') {
      await ensurePromemoriaTable(env);
      // WhatsApp: il messaggio lo invia l'operatore; qui si registra solo che è stato inviato
      if (g('canale') === 'whatsapp') {
        if (!g('socio_id')) return back('errore_azione');
        await env.DB.prepare("INSERT INTO promemoria_quote (socio_id, anno, canale, operatore, destinatario) VALUES (?, ?, 'whatsapp', ?, ?)").bind(g('socio_id'), anno, chi, await destinatarioPromemoria(env, g('socio_id'), 'whatsapp')).run();
        return back('promemoria_wa_ok');
      }
      if (!(await eventoSistemaAttivo(env, 'tessera_in_scadenza'))) return back('promemoria_non_attivo');
      const settings = await leggiImpostazioni();
      let ids = [];
      let saltati = 0;
      if (g('tutti') === '1') {
        const r = await env.DB.prepare(`
          SELECT s.id FROM soci s
          WHERE LOWER(COALESCE(s.stato_richiesta, '')) IN ('approvato', 'attivo')
            AND (s.data_delibera IS NULL OR s.data_delibera = '' OR ${sqlAnnoSociale('s.data_delibera', mese)} <= ?)
            AND NOT EXISTS (SELECT 1 FROM quote_sociali q WHERE q.socio_id = s.id AND q.anno = ?)
            AND (COALESCE(s.email, '') <> '' OR COALESCE(s.tutore_id, '') <> '')
          ORDER BY s.cognome COLLATE NOCASE`).bind(anno, anno).all();
        // Niente doppioni: salta chi ha già ricevuto un promemoria negli ultimi 7 giorni
        const recenti = await env.DB.prepare("SELECT DISTINCT CAST(socio_id AS TEXT) AS id FROM email_invii WHERE evento = 'tessera_in_scadenza' AND esito = 'inviata' AND inviato_il >= datetime('now', '-7 days')").all();
        const giaAvvisati = new Set((recenti.results || []).map(x => String(x.id)));
        ids = (r.results || []).map(x => String(x.id)).filter(id => { if (giaAvvisati.has(id)) { saltati++; return false; } return true; });
      } else if (g('socio_id')) {
        ids = [g('socio_id')];
      }
      if (!ids.length) return back(saltati ? 'promemoria_gia_inviati' : 'promemoria_nessuno');
      const lotto = ids.slice(0, 40); // limite prudente per singola richiesta del Worker
      let inviati = 0;
      for (let i = 0; i < lotto.length; i++) {
        if (i) await new Promise(res => setTimeout(res, 600)); // Resend: massimo 2 invii al secondo
        const ok = (await emailEventoSocio(env, settings, 'tessera_in_scadenza', lotto[i], { anno })) > 0;
        if (ok) {
          inviati++;
          try { await env.DB.prepare("INSERT INTO promemoria_quote (socio_id, anno, canale, operatore, destinatario) VALUES (?, ?, 'email', ?, ?)").bind(String(lotto[i]), anno, chi, await destinatarioPromemoria(env, lotto[i], 'email')).run(); } catch (e) { console.error(e); }
        }
      }
      return back(`promemoria_ok_${inviati}_${lotto.length - inviati}_${ids.length - lotto.length}`);
    }

    const socioId = g('socio_id');
    if (!socioId) return back('errore_azione');

    if (url.pathname === '/admin/quote/salva') {
      const importo = parseFloat(g('importo').replace(',', '.'));
      if (isNaN(importo)) return back('importo_mancante');
            // Rinnovo = quota nuova per quell'anno; correggere una quota già registrata non rimanda l'email
      const giaRegistrata = await env.DB.prepare('SELECT 1 AS x FROM quote_sociali WHERE socio_id = ? AND anno = ?').bind(socioId, anno).first();
      await salvaQuota(env, {
        socio_id: socioId, anno, categoria: g('categoria') || null, importo, metodo: g('metodo') || null,
        data_versamento: g('data_versamento') || oggiIso(), numero_ricevuta: g('numero_ricevuta') || await prossimaRicevuta(env, anno, mese),
        tessera_uilt: g('tessera_uilt') || null, note: g('note') || null,
        // Vuoto o uguale alla regola generale → null: così, se un giorno la regola cambia, il socio la segue
        anno_uilt: (() => { const a = parseInt(g('anno_uilt'), 10); return a && a !== annoUilt(anno, mese) ? a : null; })()
      });
            if (!giaRegistrata) await emailEventoSocio(env, await leggiImpostazioni(), 'tessera_rinnovata', socioId, { anno, quota: importo, metodo: g('metodo') });
      // Dopo il salvataggio la conferma offre subito «Stampa la ricevuta» per questo socio
      return Response.redirect(`${url.origin}/admin?view=1-5&anno=${anno}&msg=salvato_ok&ricevuta=${encodeURIComponent(socioId)}`, 302);
    }

    if (url.pathname === '/admin/quote/tessera') {
      const azione = g('azione');
      if (azione === 'annulla') {
        const vecchio = g('numero_attuale');
        const motivo = g('motivo') || 'non indicato';
        await env.DB.prepare('UPDATE soci SET numero_tessera_aps = NULL WHERE id = ?').bind(socioId).run();
        // Traccia dell'annullamento nelle note interne del socio (il numero annullato non va riassegnato ad altri)
        try {
          await env.DB.prepare("UPDATE soci SET note_interne = TRIM(COALESCE(note_interne, '') || ' ' || ?) WHERE id = ?")
            .bind(`[${oggiIso()}] Tessera ${vecchio || 'n.d.'} annullata. Motivo: ${motivo}.`, socioId).run();
        } catch (_) {}
        return back('tessera_annullata');
      }
      const numero = g('numero_tessera');
      if (!numero) return back('tessera_vuota');
      const doppia = await env.DB.prepare('SELECT id FROM soci WHERE numero_tessera_aps = ? AND id <> ?').bind(numero, socioId).first();
      if (doppia) return back('tessera_doppia');
      await env.DB.prepare('UPDATE soci SET numero_tessera_aps = ? WHERE id = ?').bind(numero, socioId).run();
      if (g('usa_prossimo') === '1') {
        const r = await env.DB.prepare("SELECT valore FROM impostazioni_gestionale WHERE chiave = 'tessera_prossimo_num'").first();
        const prossimo = (parseInt(r && r.valore, 10) || 1) + 1;
        await env.DB.prepare("INSERT INTO impostazioni_gestionale (chiave, valore) VALUES ('tessera_prossimo_num', ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore")
          .bind(String(prossimo)).run();
      }
      return back('tessera_ok');
    }

    if (url.pathname === '/admin/quote/elimina') {
      await env.DB.prepare('DELETE FROM quote_sociali WHERE socio_id = ? AND anno = ?').bind(socioId, anno).run();
      return back('eliminato_ok');
    }

    return back('errore_azione');
  } catch (err) {
    console.error('Errore azione Tessere & Quote:', err);
    // Il motivo tecnico arriva al Registro attività (6.4) tramite il parametro «causa»
    const causa = encodeURIComponent(String((err && err.message) || err).slice(0, 160));
    return Response.redirect(`${url.origin}/admin?view=1-5&anno=${anno}&msg=errore_azione&causa=${causa}`, 302);
  }
}

export function renderTessereQuoteView(soci = [], quote = [], settings = {}, anno = annoSocialeCorrente(meseInizio(settings)), msg = '', promemoria = []) {
  const mese = meseInizio(settings);
  const etichetta = etichettaAnno(anno, mese);          // «2026/27»
  const uiltAnno = annoUilt(anno, mese);                 // 2027
  const periodo = `dal ${inizioAnno(anno, mese)} al ${scadenzaAnno(anno, mese)}`;
  const colore = settings.colore_area_1 || '#1E40AF';
  const coloreTesto = settings.testo_area_1 || leggibileSu(colore, '#1a1b24'); // stesso colore, leggibile come testo nel tema attivo
  const nomeAps = settings.nome_aps || 'Cervelli in Affitto APS';
  const listaQuote = leggiQuote(settings);
  const prefisso = settings.tessera_prefisso !== undefined ? settings.tessera_prefisso : '';
  const cifre = parseInt(settings.tessera_cifre || '3', 10);
  const prossimo = parseInt(settings.tessera_prossimo_num || '1', 10);
  const annoCorrente = annoSocialeCorrente(mese);

  const quotaDi = (id) => quote.find(q => String(q.socio_id) === String(id));
  // Promemoria già inviati nell'anno sociale: quanti e l'ultimo (data e canale)
  const avvisi = {};
  promemoria.forEach(p => {
    const k = String(p.socio_id);
    const a = avvisi[k] || (avvisi[k] = { n: 0, ultimo: null });
    a.n++; a.ultimo = p;
  });
  // D1 salva l'ora in UTC: la mostriamo in ora italiana
  const dataRoma = (d) => { const t = new Date(String(d || '').replace(' ', 'T') + 'Z'); return isNaN(t) ? String(d || '') : t.toLocaleString('sv-SE', { timeZone: 'Europe/Rome' }); };
  const dataBreve = (d) => { const t = String(d || ''); return t.length >= 10 ? `${t.slice(8, 10)}/${t.slice(5, 7)}/${t.slice(0, 4)}` : ''; };
  const badgeAvviso = (id) => {
    const a = avvisi[String(id)];
    if (!a) return `<div style="font-size:0.72rem;color:#a1a1aa;margin-top:0.3rem;">Non ancora avvisato</div>`;
    const canale = a.ultimo.canale === 'whatsapp' ? 'WhatsApp' : 'email';
    return `<div><button type="button" class="tq-avvisato" aria-haspopup="dialog" aria-label="Promemoria inviato: apri la cronologia degli invii" onclick="event.stopPropagation(); tqStorico('${esc(String(id))}')">🔔 Promemoria inviato${a.n > 1 ? ` · ${a.n}` : ''}</button><div style="font-size:0.7rem;color:#a1a1aa;margin-top:0.2rem;">ultimo ${dataBreve(dataRoma(a.ultimo.inviato_il))} via ${canale}</div></div>`;
  };
  // Conta solo i soci già ammessi entro l'anno sociale visualizzato (delibera di novembre 2026 → dal 2026/27)
  const sociAnno = soci.filter(s => {
    const a = annoSocialeDa(String(s.data_delibera || '').slice(0, 10), mese);
    return a === null || a <= anno;
  });
  const versate = sociAnno.filter(s => quotaDi(s.id));
  const daVersare = sociAnno.length - versate.length;
  const totale = versate.reduce((t, s) => t + Number(quotaDi(s.id).importo || 0), 0);
  const perMetodo = {};
  versate.forEach(s => { const q = quotaDi(s.id); const m = q.metodo || 'Non indicato'; perMetodo[m] = (perMetodo[m] || 0) + Number(q.importo || 0); });
  const dettaglioMetodi = Object.keys(perMetodo).map(m => `${esc(m)} ${euro(perMetodo[m])}`).join(' · ') || 'Nessun incasso';

  const messaggi = {
    salvato_ok: ['Quota registrata.', '#10b981'],
    eliminato_ok: ['Quota registrata eliminata.', '#f59e0b'],
    tessera_ok: ['Numero tessera APS aggiornato.', '#10b981'],
    tessera_annullata: ['Tessera annullata. Il numero resta tracciato nelle note interne del socio.', '#f59e0b'],
    tessera_vuota: ['Indica il numero di tessera da assegnare.', '#ef4444'],
    tessera_doppia: ['Numero tessera già assegnato a un altro socio.', '#ef4444'],
    importo_mancante: ["Indica l'importo versato.", '#ef4444'],
    errore_azione: ['Operazione non riuscita. Il motivo tecnico è scritto nel Registro attività (6.4): se si ripete, mandamelo.', '#ef4444'],
    errore_db: ['Impossibile leggere i soci da D1.', '#ef4444'],
    promemoria_non_attivo: ["L'email di promemoria non è attiva: accendila in 5.1 → «Domanda di ammissione a socio» → Email automatiche → «Promemoria scadenza tessera».", '#f59e0b'],
    promemoria_nessuno: ['Nessun socio da avvisare: tutti in regola oppure senza email in anagrafica.', '#f59e0b'],
    promemoria_gia_inviati: ['Tutti i soci da avvisare hanno già ricevuto un promemoria negli ultimi 7 giorni.', '#f59e0b'],
    promemoria_wa_ok: ['Promemoria WhatsApp registrato: il socio risulta avvisato.', '#10b981']
  };
  // Esito dei promemoria email: promemoria_ok_<inviati>_<non inviati>_<rimasti per il prossimo giro>
  const pm = String(msg).match(/^promemoria_ok_(\d+)_(\d+)_(\d+)$/);
  if (pm) {
    const [, ok, ko, resto] = pm.map(Number);
    messaggi[msg] = [`✉️ Promemoria inviati: ${ok}.` + (ko ? ` Non inviati: ${ko} (indirizzo mancante o errore: dettagli in 5.2 → Registro invii).` : '') + (resto ? ` Ne restano ${resto}: premi di nuovo «Promemoria a chi deve versare».` : ''), ko ? '#f59e0b' : '#10b981'];
  }
  const avviso = messaggi[msg]
    ? `<div id="tq-avviso" data-temporaneo="${messaggi[msg][1] === '#10b981' ? '1' : ''}" role="status" style="transition:opacity .5s ease;background:${messaggi[msg][1]}1f;border:1px solid ${messaggi[msg][1]}66;color:#f4f4f5;padding:0.75rem 1rem;border-radius:8px;margin-bottom:1.25rem;font-size:0.88rem;">${messaggi[msg][0]}</div>`
    : '';

  const righe = sociAnno.map(s => {
    const q = quotaDi(s.id);
    const nome = `${s.cognome || ''} ${s.nome || ''}`.trim();
    const cerca = `${nome} ${s.codice_fiscale || ''} ${s.numero_tessera_aps || ''} ${q && q.tessera_uilt ? q.tessera_uilt : ''}`.toLowerCase();
    const stato = q
      ? `<span style="font-size:0.72rem;font-weight:600;color:#10b981;background:#10b9811f;border:1px solid #10b98155;padding:2px 8px;border-radius:999px;">Versata ${euro(q.importo)}</span>`
      : `<span style="font-size:0.72rem;font-weight:600;color:#ef4444;background:#ef44441f;border:1px solid #ef444455;padding:2px 8px;border-radius:999px;">Da versare</span>${badgeAvviso(s.id)}`;
    return `
      <tr class="tq-row" data-stato="${q ? 'versate' : 'daversare'}" data-avvisato="${avvisi[String(s.id)] ? '1' : '0'}" data-cerca="${esc(cerca)}" onclick="tqApri('${s.id}')" style="border-bottom:1px solid #1e2029;cursor:pointer;">
        <td style="padding:0.7rem;font-weight:700;color:${s.numero_tessera_aps ? coloreTesto : '#ef4444'};">${esc(s.numero_tessera_aps || 'Senza tessera')}</td>
        <td style="padding:0.7rem;"><div style="font-weight:600;color:#f4f4f5;">${esc(nome)}</div><div style="font-size:0.75rem;color:#71717a;">${esc(s.codice_fiscale || '')}</div></td>
        <td style="padding:0.7rem;">${stato}</td>
        <td style="padding:0.7rem;font-size:0.82rem;color:#d4d4d8;">${q ? esc(q.metodo || '—') : '—'}</td>
        <td style="padding:0.7rem;font-size:0.82rem;color:#d4d4d8;">${q && q.data_versamento ? esc(String(q.data_versamento).slice(8, 10) + '/' + String(q.data_versamento).slice(5, 7) + '/' + String(q.data_versamento).slice(0, 4)) : '—'}</td>
        <td style="padding:0.7rem;font-size:0.82rem;color:#d4d4d8;">${q && q.tessera_uilt ? `${esc(q.tessera_uilt)}<div style="font-size:0.7rem;color:#a1a1aa;">UILT ${esc(q.anno_uilt || uiltAnno)}${q.anno_uilt && Number(q.anno_uilt) !== uiltAnno ? ' (eccezione)' : ''}</div>` : '<span style="color:#71717a;">—</span>'}</td>
        <td style="padding:0.7rem;white-space:nowrap;text-align:right;" onclick="event.stopPropagation()">
          <button type="button" class="tq-btn ${q ? '' : 'tq-btn-primary'}" onclick="tqApri('${s.id}')">${q ? '✏️ Modifica' : '💶 Registra pagamento'}</button>
          ${q ? `<button type="button" class="tq-btn" title="Stampa la ricevuta" aria-label="Stampa la ricevuta di ${esc(nome)}" onclick="event.stopPropagation(); tqRicevuta('${s.id}')">🖨️ Ricevuta</button>` : ''}
          ${!q && (s.email || s.tutore_id) ? `<button type="button" class="tq-btn" title="Promemoria via email" aria-label="Promemoria via email a ${esc(`${s.nome || ''} ${s.cognome || ''}`.trim())}" onclick="event.stopPropagation(); tqPromemoria('${s.id}', 'email')">${ICONA_EMAIL} Email</button>` : ''}
          ${!q && s.telefono ? `<button type="button" class="tq-btn" title="Promemoria via WhatsApp" aria-label="Promemoria via WhatsApp a ${esc(`${s.nome || ''} ${s.cognome || ''}`.trim())}" onclick="event.stopPropagation(); tqPromemoria('${s.id}', 'whatsapp')">${ICONA_WHATSAPP} WhatsApp</button>` : ''}
        </td>
      </tr>`;
  }).join('');

  const chipQuote = listaQuote.map(q => `<button type="button" class="tq-chip tq-chip-quota" data-nome="${esc(q.nome)}" data-importo="${esc(q.importo)}" onclick="tqScegliQuota(this)">${esc(q.nome)} · ${euro(String(q.importo).replace(',', '.'))}</button>`).join('');
  const chipMetodi = ['Contanti', 'Bonifico', 'POS'].map(m => `<button type="button" class="tq-chip tq-chip-metodo" data-metodo="${m}" onclick="tqScegliMetodo(this)">${m}</button>`).join('');
  const anni = [annoCorrente - 1, annoCorrente, annoCorrente + 1];
  const storico = {};
  promemoria.forEach(p => { (storico[String(p.socio_id)] = storico[String(p.socio_id)] || []).push({ quando: dataRoma(p.inviato_il), canale: p.canale, operatore: p.operatore || '', destinatario: p.destinatario || '' }); });
  const base = settings._base || settings;
  const ente = {
    nome: nomeAps, cf: base.aps_codice_fiscale || '', sede: base.aps_sede_legale || '', email: base.email_contatto || '',
    logo: /^https:\/\//i.test(base.logo_url || '') ? base.logo_url : '',
    nota: String(base.nota_ricevuta || '').trim() || NOTA_RICEVUTA_PREDEFINITA,
    extra: datiPer(base, 'ricevuta').map(x => [x.etichetta, x.valore])
  };
  const datiJson = JSON.stringify({ soci: sociAnno, quote, anno, etichetta, uiltAnno, periodo, nomeAps, storico, ente }).replace(/</g, '\\u003c');

  return `
  <style>
    .tq-btn { background:#181922; border:1px solid #272a37; color:#e4e4e7; padding:0.45rem 0.85rem; border-radius:6px; font-size:0.8rem; cursor:pointer; text-decoration:none; display:inline-flex; align-items:center; gap:0.35rem; }
    .tq-btn:hover { border-color:${colore}; }
    .tq-btn-primary { background:${colore}; border-color:${colore}; color:#fff; }
    .tq-btn-danger:hover { border-color:#ef4444; color:#fca5a5; }
    .tq-input { background:#0d0e13; border:1px solid #272a37; color:#f4f4f5; padding:0.55rem 0.65rem; border-radius:6px; font-size:0.86rem; font-family:inherit; width:100%; box-sizing:border-box; }
    .tq-input:focus { outline:none; border-color:${colore}; }
    .tq-tab { background:transparent; border:1px solid #272a37; color:#a1a1aa; padding:0.45rem 0.9rem; border-radius:999px; font-size:0.8rem; cursor:pointer; text-decoration:none; }
    .tq-tab.attivo { background:${colore}22; border-color:${colore}; color:#f4f4f5; }
    .tq-chip { background:#0d0e13; border:1px solid #272a37; color:#d4d4d8; padding:0.45rem 0.8rem; border-radius:999px; font-size:0.8rem; cursor:pointer; }
    .tq-chip.attivo { background:${colore}; border-color:${colore}; color:#fff; }
    .tq-row:hover { background:#15161d; }
    .tq-lab { display:flex; flex-direction:column; gap:0.3rem; font-size:0.78rem; color:#a1a1aa; }
    .tq-modal { display:none; position:fixed; inset:0; background:rgba(0,0,0,0.7); z-index:1000; align-items:flex-start; justify-content:center; padding:2rem 1rem; overflow-y:auto; }
    .tq-modal.aperto { display:flex; }
    .tq-avvisato { margin-top:0.35rem; font-size:0.74rem; font-weight:700; color:#fcd34d; background:#f59e0b1f; border:1px solid #f59e0b88; padding:3px 10px; border-radius:999px; cursor:pointer; font-family:inherit; }
    .tq-avvisato:hover, .tq-avvisato:focus-visible { background:#f59e0b33; outline:2px solid #f59e0b; outline-offset:1px; }
    body.light-theme .tq-avvisato { color:#92400e; background:#fef3c7; border-color:#d97706; }
    #tq-storico.aperto { align-items:center; }
    .tq-st-riga { display:grid; grid-template-columns:auto 1fr; gap:0.2rem 0.9rem; padding:0.7rem 0.85rem; border:1px solid #272a37; border-radius:8px; margin-bottom:0.5rem; font-size:0.84rem; color:#d4d4d8; }
    .tq-st-riga b { color:#a1a1aa; font-weight:600; }
    body.light-theme .tq-st-riga { border-color:#cbd5e1; color:#1e293b; } body.light-theme .tq-st-riga b { color:#475569; }
    .tq-box { background:#13141b; border:1px solid #272a37; border-radius:12px; width:100%; max-width:640px; padding:1.5rem; }
    .tq-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:0.75rem; }
    .tq-card { background:#13141b; border:1px solid #272a37; border-radius:10px; padding:1rem; }
    @media print {
      body * { visibility:hidden !important; }
      #tq-stampa, #tq-stampa * { visibility:visible !important; }
      #tq-stampa { position:absolute; left:0; top:0; width:100%; color:#000; background:#fff; padding:0; }
      @page { size: A4; margin: 1cm; }
    }
  </style>

  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;flex-wrap:wrap;margin-bottom:1.5rem;">
    <div>
      <h1 style="font-family:'Outfit',sans-serif;color:#f4f4f5;font-size:1.5rem;margin:0 0 0.3rem;">1.5 Tessere APS, Quote Sociali &amp; UILT</h1>
      <p style="color:#71717a;font-size:0.88rem;margin:0;">Quota associativa per anno sociale, metodo di pagamento, ricevuta e numero tessera UILT di ogni socio.</p>
      <p style="color:#a1a1aa;font-size:0.82rem;margin:0.35rem 0 0;">Anno sociale <b style="color:#e4e4e7;">${esc(etichetta)}</b> ${esc(periodo)} · tessera UILT dell'anno solare <b style="color:#e4e4e7;">${uiltAnno}</b>.</p>
    </div>
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
      <button type="button" class="tq-btn" onclick="tqPromemoriaTutti()" ${daVersare ? '' : 'disabled style="opacity:0.5;cursor:not-allowed;"'}>${ICONA_EMAIL} Promemoria a chi deve versare (${daVersare})</button>
      <button type="button" class="tq-btn" onclick="tqCopiaTesto()">📋 Copia testo promemoria</button>
      <button type="button" class="tq-btn" onclick="tqCsv()">⬇️ Esporta CSV</button>
      <a class="tq-btn" href="/admin?view=1-1">⚙️ Regole Tessere &amp; Quote Predefinite</a>
    </div>
  </div>

  ${avviso}

  <div style="display:flex;gap:0.5rem;align-items:center;margin-bottom:1rem;flex-wrap:wrap;">
    <span style="font-size:0.8rem;color:#71717a;margin-right:0.25rem;">Anno sociale</span>
    ${anni.map(a => `<a class="tq-tab ${a === anno ? 'attivo' : ''}" href="/admin?view=1-5&anno=${a}"${a === anno ? ' aria-current="page"' : ''}>${etichettaAnno(a, mese)}${a === annoCorrente ? ' · in corso' : ''}</a>`).join('')}
  </div>

  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:0.75rem;margin-bottom:1rem;">
    <div class="tq-card"><div style="font-size:0.75rem;color:#71717a;">Soci attivi ${esc(etichetta)}</div><div style="font-size:1.6rem;font-weight:700;color:#f4f4f5;">${sociAnno.length}</div></div>
    <div class="tq-card"><div style="font-size:0.75rem;color:#71717a;">Quote versate</div><div style="font-size:1.6rem;font-weight:700;color:#10b981;">${versate.length}</div></div>
    <div class="tq-card"><div style="font-size:0.75rem;color:#71717a;">Da versare</div><div style="font-size:1.6rem;font-weight:700;color:${daVersare ? '#ef4444' : '#10b981'};">${daVersare}</div></div>
    <div class="tq-card"><div style="font-size:0.75rem;color:#71717a;">Incassato</div><div style="font-size:1.6rem;font-weight:700;color:#f4f4f5;">${euro(totale)}</div><div style="font-size:0.72rem;color:#71717a;margin-top:0.2rem;">${dettaglioMetodi}</div></div>
  </div>

  <div class="tq-card" style="margin-bottom:1rem;display:flex;gap:1rem;flex-wrap:wrap;align-items:center;font-size:0.82rem;color:#a1a1aa;">
    <span>Prossima tessera: <b style="color:${coloreTesto};">${esc(prefisso + String(prossimo).padStart(cifre, '0'))}</b></span>
    <span>Quote predefinite: ${listaQuote.map(q => `<b style="color:#e4e4e7;">${esc(q.nome)}</b> ${euro(String(q.importo).replace(',', '.'))}`).join(' · ')}</span>
  </div>

  <p style="font-size:0.8rem;color:#71717a;margin:0 0 0.75rem;">💡 Clicca su un socio o su <b>💶 Registra pagamento</b> per incassare la quota (anche in contanti), modificare o annullare la tessera e stampare la ricevuta. <b>Email</b> invia subito il promemoria dall'indirizzo dell'associazione (prima ti mostra a quale indirizzo); <b>WhatsApp</b> apre il messaggio già scritto da inviare tu.</p>
  <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;margin-bottom:1rem;">
    <button type="button" class="tq-tab attivo" onclick="tqFiltra('tutti', this)">Tutti</button>
    <button type="button" class="tq-tab" onclick="tqFiltra('daversare', this)">Da versare</button>
    <button type="button" class="tq-tab" onclick="tqFiltra('nonavvisati', this)">Da versare, non ancora avvisati</button>
    <button type="button" class="tq-tab" onclick="tqFiltra('versate', this)">Versate</button>
    <input type="search" id="tq-cerca" class="tq-input" placeholder="Cerca socio, codice fiscale o tessera…" oninput="tqApplica()" style="max-width:290px;margin-left:auto;">
  </div>

  <div style="background:#13141b;border:1px solid #272a37;border-radius:10px;overflow-x:auto;">
    <table style="width:100%;border-collapse:collapse;min-width:900px;">
      <thead><tr style="text-align:left;font-size:0.72rem;text-transform:uppercase;letter-spacing:0.04em;color:#71717a;border-bottom:1px solid #272a37;">
        <th style="padding:0.7rem;">Tessera APS</th><th style="padding:0.7rem;">Socio</th><th style="padding:0.7rem;">Quota ${esc(etichetta)}</th><th style="padding:0.7rem;">Metodo</th><th style="padding:0.7rem;">Data</th><th style="padding:0.7rem;">Tessera UILT ${uiltAnno}</th><th style="padding:0.7rem;text-align:right;">Azioni</th>
      </tr></thead>
      <tbody>${righe}</tbody>
    </table>
    <div id="tq-vuoto" style="display:${sociAnno.length ? 'none' : 'block'};padding:2rem;text-align:center;color:#71717a;font-size:0.88rem;">${sociAnno.length ? 'Nessun socio corrisponde al filtro.' : 'Nessun socio attivo per questo anno.'}</div>
  </div>

  <div class="tq-modal" id="tq-modal" onclick="if(event.target===this)tqChiudi()">
    <div class="tq-box">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;margin-bottom:1rem;">
        <div>
          <h2 id="tq-titolo" style="font-family:'Outfit',sans-serif;color:#f4f4f5;font-size:1.2rem;margin:0;"></h2>
          <div id="tq-sotto" style="font-size:0.8rem;color:#71717a;margin-top:0.25rem;"></div>
        </div>
        <button type="button" class="tq-btn" onclick="tqChiudi()">✕</button>
      </div>
      <form method="POST" action="/admin/quote/salva" id="tq-form">
        <input type="hidden" name="socio_id" id="tq-socio">
        <input type="hidden" name="anno" value="${anno}">
        <input type="hidden" name="categoria" id="tq-categoria">
        <input type="hidden" name="metodo" id="tq-metodo">
        <div class="tq-lab" style="margin-bottom:0.75rem;">Quota<div style="display:flex;gap:0.4rem;flex-wrap:wrap;">${chipQuote}</div></div>
        <div class="tq-grid">
          <label class="tq-lab">Importo versato (€)<input class="tq-input" name="importo" id="tq-importo" inputmode="decimal" required></label>
          <label class="tq-lab">Data versamento<input class="tq-input" type="date" name="data_versamento" id="tq-data"></label>
        </div>
        <div class="tq-lab" style="margin:0.75rem 0;">Metodo di pagamento<div style="display:flex;gap:0.4rem;flex-wrap:wrap;">${chipMetodi}</div></div>
        <div class="tq-grid">
          <label class="tq-lab">N. ricevuta<input class="tq-input" name="numero_ricevuta" id="tq-ricevuta" placeholder="Vuoto = automatico (${esc(etichetta)}-001)"></label>
          <label class="tq-lab">N. tessera UILT<input class="tq-input" name="tessera_uilt" id="tq-uilt" placeholder="Dal blocchetto UILT"></label>
          <label class="tq-lab">Anno tessera UILT<input class="tq-input" type="number" name="anno_uilt" id="tq-uilt-anno" min="2000" max="2100" step="1" value="${uiltAnno}" aria-describedby="tq-uilt-aiuto"></label>
        </div>
        <div id="tq-uilt-aiuto" style="font-size:0.74rem;color:#a1a1aa;margin-top:0.35rem;">Regola generale: quota ${esc(etichetta)} → tessera UILT ${uiltAnno}. Cambia l'anno solo per un'eccezione di questo socio.</div>
        <label class="tq-lab" style="margin-top:0.75rem;">Note<textarea class="tq-input" name="note" id="tq-note" rows="2"></textarea></label>
        <div style="display:flex;justify-content:space-between;gap:0.5rem;margin-top:1rem;flex-wrap:wrap;">
          <div style="display:flex;gap:0.5rem;">
            <button type="button" class="tq-btn tq-btn-danger" id="tq-elimina" onclick="tqElimina()">🗑️ Elimina quota registrata</button>
            <button type="button" class="tq-btn" id="tq-stampa-btn" onclick="tqRicevuta()">🖨️ Ricevuta</button>
          </div>
          <button type="submit" class="tq-btn tq-btn-primary">Registra quota ${esc(etichetta)}</button>
        </div>
      </form>

      <div id="tq-promemoria-box" style="margin-top:1.25rem;padding-top:1rem;border-top:1px solid #272a37;">
        <div class="tq-lab" style="margin-bottom:0.5rem;">Promemoria di pagamento</div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="button" class="tq-btn" id="tq-p-email" onclick="tqPromemoria(null, 'email')">${ICONA_EMAIL} Email</button>
          <button type="button" class="tq-btn" id="tq-p-wa" onclick="tqPromemoria(null, 'whatsapp')">${ICONA_WHATSAPP} WhatsApp</button>
          <span id="tq-p-nessuno" style="font-size:0.78rem;color:#71717a;align-self:center;">Nessuna email o telefono in anagrafica.</span>
        </div>
        <div id="tq-p-indirizzo" style="font-size:0.78rem;color:#a1a1aa;margin-top:0.45rem;"></div>
      </div>

      <form method="POST" action="/admin/quote/tessera" id="tq-form-tessera" style="margin-top:1.25rem;padding-top:1rem;border-top:1px solid #272a37;">
        <input type="hidden" name="socio_id" id="tq-t-socio">
        <input type="hidden" name="anno" value="${anno}">
        <input type="hidden" name="azione" id="tq-t-azione" value="salva">
        <input type="hidden" name="usa_prossimo" id="tq-t-prossimo" value="0">
        <input type="hidden" name="numero_attuale" id="tq-t-attuale">
        <input type="hidden" name="motivo" id="tq-t-motivo">
        <div class="tq-lab" style="margin-bottom:0.5rem;">Tessera APS</div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;">
          <input class="tq-input" name="numero_tessera" id="tq-t-numero" style="max-width:200px;" placeholder="Numero tessera" oninput="document.getElementById('tq-t-prossimo').value='0'">
          <button type="button" class="tq-btn" onclick="tqUsaProssimo()">Usa prossimo: ${esc(prefisso + String(prossimo).padStart(cifre, '0'))}</button>
          <button type="submit" class="tq-btn">💾 Salva numero</button>
          <button type="button" class="tq-btn tq-btn-danger" id="tq-t-annulla" onclick="tqAnnullaTessera()">⛔ Annulla tessera</button>
        </div>
        <div style="font-size:0.75rem;color:#71717a;margin-top:0.5rem;">Annulla la tessera se smarrita o emessa per errore: il numero annullato resta scritto nelle note interne e non va riassegnato. Per cancellare del tutto un socio inserito per errore usa <a href="/admin?view=1-2" style="color:${colore};">1.2 Libro Soci</a>.</div>
      </form>
    </div>
  </div>

  <form method="POST" action="/admin/quote/promemoria" id="tq-form-promemoria" style="display:none;">
    <input type="hidden" name="anno" value="${anno}">
    <input type="hidden" name="socio_id" value="">
    <input type="hidden" name="tutti" value="">
    <input type="hidden" name="canale" value="">
  </form>
  <div class="tq-modal" id="tq-storico" role="dialog" aria-modal="true" aria-labelledby="tq-st-titolo" onclick="if(event.target===this)tqChiudiStorico()">
    <div class="tq-box" style="max-width:560px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;margin-bottom:1rem;">
        <div><h2 id="tq-st-titolo" style="font-family:'Outfit',sans-serif;color:#f4f4f5;font-size:1.15rem;margin:0;"></h2>
          <div style="font-size:0.8rem;color:#a1a1aa;margin-top:0.25rem;">Promemoria quota ${esc(etichetta)}: dal più recente</div></div>
        <button type="button" class="tq-btn" onclick="tqChiudiStorico()" aria-label="Chiudi">✕</button>
      </div>
      <div id="tq-st-elenco" style="max-height:50vh;overflow-y:auto;"></div>
      <div class="tq-lab" style="margin:1rem 0 0.5rem;">Invia un altro promemoria</div>
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
        <button type="button" class="tq-btn" id="tq-st-email">${ICONA_EMAIL} Email</button>
        <button type="button" class="tq-btn" id="tq-st-wa">${ICONA_WHATSAPP} WhatsApp</button>
      </div>
    </div>
  </div>
  <form method="POST" action="/admin/quote/elimina" id="tq-form-elimina" style="display:none;">
    <input type="hidden" name="socio_id" id="tq-e-socio"><input type="hidden" name="anno" value="${anno}">
  </form>
  <div id="tq-stampa" style="display:none;"></div>

  <script>
    (function () {
      var D = ${datiJson};
      var filtro = 'tutti';
      var corrente = null;
      function e(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
      function eur(n) { return Number(n || 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' }); }
      function quota(id) { return D.quote.find(function (q) { return String(q.socio_id) === String(id); }); }
      function attiva(sel, attr, val) {
        document.querySelectorAll(sel).forEach(function (b) { b.classList.toggle('attivo', b.getAttribute(attr) === val); });
      }

      // Conferme verdi: spariscono da sole dopo 6 secondi e non ricompaiono ricaricando la pagina
      (function () {
        var av = document.getElementById('tq-avviso');
        if (!av) return;
        try { var u = new URL(location.href); u.searchParams.delete('msg'); history.replaceState(null, '', u.toString()); } catch (e) {}
        if (av.getAttribute('data-temporaneo') !== '1' || u.searchParams.get('ricevuta')) return;
        setTimeout(function () { av.style.opacity = '0'; setTimeout(function () { av.remove(); }, 500); }, 6000);
      })();
      window.tqFiltra = function (f, btn) {
        filtro = f;
        btn.parentNode.querySelectorAll('.tq-tab').forEach(function (b) { b.classList.remove('attivo'); });
        btn.classList.add('attivo');
        tqApplica();
      };
      window.tqApplica = function () {
        var q = (document.getElementById('tq-cerca').value || '').toLowerCase();
        var n = 0;
        document.querySelectorAll('.tq-row').forEach(function (r) {
          var passa = filtro === 'tutti' || r.dataset.stato === filtro || (filtro === 'nonavvisati' && r.dataset.stato === 'daversare' && r.dataset.avvisato === '0');
          var ok = passa && r.dataset.cerca.indexOf(q) !== -1;
          r.style.display = ok ? '' : 'none';
          if (ok) n++;
        });
        if (D.soci.length) document.getElementById('tq-vuoto').style.display = n ? 'none' : 'block';
      };
      window.tqScegliQuota = function (b) {
        attiva('.tq-chip-quota', 'data-nome', b.getAttribute('data-nome'));
        document.getElementById('tq-categoria').value = b.getAttribute('data-nome');
        document.getElementById('tq-importo').value = String(b.getAttribute('data-importo')).replace(',', '.');
      };
      window.tqScegliMetodo = function (b) {
        attiva('.tq-chip-metodo', 'data-metodo', b.getAttribute('data-metodo'));
        document.getElementById('tq-metodo').value = b.getAttribute('data-metodo');
      };
      window.tqApri = function (id) {
        var s = D.soci.find(function (x) { return String(x.id) === String(id); });
        if (!s) return;
        corrente = s;
        var q = quota(id) || {};
        document.getElementById('tq-titolo').textContent = (s.cognome || '') + ' ' + (s.nome || '');
        document.getElementById('tq-sotto').textContent = 'Tessera ' + (s.numero_tessera_aps || 'n.d.') + ' · Anno sociale ' + D.etichetta;
        document.getElementById('tq-socio').value = s.id;
        document.getElementById('tq-e-socio').value = s.id;
        document.getElementById('tq-importo').value = q.importo != null ? q.importo : '';
        document.getElementById('tq-data').value = q.data_versamento ? String(q.data_versamento).slice(0, 10) : new Date().toISOString().slice(0, 10);
        document.getElementById('tq-ricevuta').value = q.numero_ricevuta || '';
        document.getElementById('tq-uilt').value = q.tessera_uilt || '';
        document.getElementById('tq-uilt-anno').value = q.anno_uilt || D.uiltAnno;
        document.getElementById('tq-note').value = q.note || '';
        document.getElementById('tq-categoria').value = q.categoria || '';
        document.getElementById('tq-metodo').value = q.metodo || '';
        attiva('.tq-chip-quota', 'data-nome', q.categoria || '');
        attiva('.tq-chip-metodo', 'data-metodo', q.metodo || '');
        document.getElementById('tq-elimina').style.display = q.socio_id ? '' : 'none';
        document.getElementById('tq-stampa-btn').style.display = q.socio_id ? '' : 'none';
        if (!q.socio_id) { document.getElementById('tq-metodo').value = 'Contanti'; attiva('.tq-chip-metodo', 'data-metodo', 'Contanti'); }
        document.getElementById('tq-t-socio').value = s.id;
        document.getElementById('tq-t-numero').value = s.numero_tessera_aps || '';
        document.getElementById('tq-t-attuale').value = s.numero_tessera_aps || '';
        document.getElementById('tq-t-azione').value = 'salva';
        document.getElementById('tq-t-prossimo').value = '0';
        document.getElementById('tq-t-annulla').style.display = s.numero_tessera_aps ? '' : 'none';
        document.getElementById('tq-promemoria-box').style.display = q.socio_id ? 'none' : '';
        var dest = destinatarioEmail(s);
        document.getElementById('tq-p-email').style.display = dest.indirizzo ? '' : 'none';
        document.getElementById('tq-p-wa').style.display = s.telefono ? '' : 'none';
        document.getElementById('tq-p-nessuno').style.display = (dest.indirizzo || s.telefono) ? 'none' : '';
        document.getElementById('tq-p-indirizzo').textContent = dest.indirizzo ? 'Email a: ' + dest.indirizzo + (dest.tutore ? ' (genitore/tutore)' : '') : '';
        document.getElementById('tq-modal').classList.add('aperto');
      };
      var PROSSIMO = ${JSON.stringify(prefisso + String(prossimo).padStart(cifre, '0'))};
      // Stesso indirizzo usato dal server: per i minori quello del genitore/tutore, se presente
      function destinatarioEmail(s) {
        var minore = Number(s.is_minore) === 1 && s.tutore_id;
        if (minore && s.tutore_email) return { indirizzo: s.tutore_email, tutore: true };
        return { indirizzo: s.email || '', tutore: false };
      }
      function testoPromemoria(s) {
        var nome = s ? ((s.nome || '') + ' ' + (s.cognome || '')).trim() : '';
        return 'Gentile ' + (nome || 'socia/socio') + ',\\n' +
          'ti ricordiamo che la quota associativa per l\\'anno sociale ' + D.etichetta + ' di ' + D.nomeAps + ' risulta ancora da versare.\\n' +
          'Puoi versarla in contanti al prossimo incontro oppure con bonifico.\\n' +
          'Se hai già provveduto, ignora pure questo messaggio.\\nGrazie!\\n' + D.nomeAps;
      }
      function telWa(t) {
        var n = String(t || '').replace(/[^0-9]/g, '');
        if (n.indexOf('00') === 0) n = n.slice(2);
        if (n.length === 10 && n.charAt(0) === '3') n = '39' + n;
        return n;
      }
      window.tqPromemoria = function (id, canale) {
        var s = id ? D.soci.find(function (x) { return String(x.id) === String(id); }) : corrente;
        if (!s) return;
        var oggetto = 'Promemoria quota associativa ' + D.etichetta + ' - ' + D.nomeAps;
        if (canale === 'email') {
          var dest = destinatarioEmail(s);
          var nome = ((s.nome || '') + ' ' + (s.cognome || '')).trim();
          if (!dest.indirizzo) return alert('Nessuna email in anagrafica per ' + nome + '. Aggiungila dall\\'anagrafica del socio in 1.2 Libro Soci.');
          if (!confirm('Inviare ora il promemoria via email a ' + nome + '?\\n\\nIndirizzo: ' + dest.indirizzo + (dest.tutore ? ' (genitore/tutore)' : '') + '\\n\\nSe l\\'indirizzo non è corretto premi Annulla e correggilo nell\\'anagrafica del socio (1.2 Libro Soci).')) return;
          var f = document.getElementById('tq-form-promemoria');
          f.socio_id.value = s.id; f.tutti.value = ''; f.canale.value = '';
          f.submit();
        } else {
          if (!s.telefono) return alert('Nessun telefono in anagrafica per questo socio.');
          window.open('https://wa.me/' + telWa(s.telefono) + '?text=' + encodeURIComponent(testoPromemoria(s)), '_blank');
          // Al ritorno sulla pagina: chiede se il messaggio è partito, per segnare il socio come avvisato
          setTimeout(function () {
            var nomeWa = ((s.nome || '') + ' ' + (s.cognome || '')).trim();
            if (!confirm('Hai inviato il messaggio WhatsApp a ' + nomeWa + '?\\n\\nPremi OK per segnarlo come avvisato (la data comparirà accanto al pagamento). Premi Annulla se non l\\'hai inviato.')) return;
            var fw = document.getElementById('tq-form-promemoria');
            fw.socio_id.value = s.id; fw.tutti.value = ''; fw.canale.value = 'whatsapp';
            fw.submit();
          }, 1500);
        }
      };
      // Cronologia dei promemoria di un socio (pulsante «Promemoria inviato»)
      window.tqStorico = function (id) {
        var s = D.soci.find(function (x) { return String(x.id) === String(id); });
        if (!s) return;
        var el = (D.storico[String(id)] || []).slice().reverse();
        document.getElementById('tq-st-titolo').textContent = ((s.nome || '') + ' ' + (s.cognome || '')).trim();
        document.getElementById('tq-st-elenco').innerHTML = el.map(function (p) {
          var q = String(p.quando || ''); var data = q.slice(8, 10) + '/' + q.slice(5, 7) + '/' + q.slice(0, 4) + ' alle ' + q.slice(11, 16);
          return '<div class="tq-st-riga"><b>Quando</b><span>' + e(data) + '</span>' +
            '<b>Canale</b><span>' + (p.canale === 'whatsapp' ? 'WhatsApp' : 'Email') + '</span>' +
            '<b>' + (p.canale === 'whatsapp' ? 'Numero' : 'Indirizzo') + '</b><span>' + (p.destinatario ? e(p.destinatario) : '<i>non registrato</i>') + '</span>' +
            '<b>Operatore</b><span>' + (p.operatore ? e(p.operatore) : '<i>non registrato</i>') + '</span></div>';
        }).join('');
        var be = document.getElementById('tq-st-email'), bw = document.getElementById('tq-st-wa');
        be.hidden = !(s.email || s.tutore_id); bw.hidden = !s.telefono;
        be.onclick = function () { tqChiudiStorico(); tqPromemoria(s.id, 'email'); };
        bw.onclick = function () { tqChiudiStorico(); tqPromemoria(s.id, 'whatsapp'); };
        var m = document.getElementById('tq-storico'); m.classList.add('aperto');
        document.querySelector('#tq-storico .tq-btn').focus();
      };
      window.tqChiudiStorico = function () { document.getElementById('tq-storico').classList.remove('aperto'); };
      document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') tqChiudiStorico(); });
      window.tqPromemoriaTutti = function () {
        // Un'email separata per ogni socio (nessuno vede gli indirizzi degli altri), dal mittente dell'associazione
        if (!confirm('Inviare il promemoria via email a tutti i soci che devono ancora versare la quota ' + D.etichetta + '?\\nChi lo ha già ricevuto negli ultimi 7 giorni viene saltato.')) return;
        var f = document.getElementById('tq-form-promemoria');
        f.socio_id.value = ''; f.tutti.value = '1'; f.canale.value = '';
        f.submit();
      };
      window.tqCopiaTesto = function () {
        var t = testoPromemoria(null);
        if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { alert('Testo del promemoria copiato.'); });
        else prompt('Copia il testo:', t);
      };
      window.tqUsaProssimo = function () {
        document.getElementById('tq-t-numero').value = PROSSIMO;
        document.getElementById('tq-t-prossimo').value = '1';
      };
      window.tqAnnullaTessera = function () {
        if (!corrente || !corrente.numero_tessera_aps) return alert('Questo socio non ha una tessera da annullare.');
        var motivo = prompt('Motivo dell\\'annullamento della tessera ' + corrente.numero_tessera_aps + ' (es. smarrita, emessa per errore):');
        if (motivo === null) return;
        document.getElementById('tq-t-azione').value = 'annulla';
        document.getElementById('tq-t-motivo').value = motivo;
        document.getElementById('tq-form-tessera').submit();
      };
      window.tqChiudi = function () { document.getElementById('tq-modal').classList.remove('aperto'); };
      window.tqElimina = function () {
        if (!confirm('Annullare la quota registrata per questo socio?')) return;
        document.getElementById('tq-form-elimina').submit();
      };
      // Pacchetto H-bis: ricevuta su A4 in due copie (socio + associazione) con i dati dell'ente da 6.6 e 6.2.
      // Si apre dalla riga del socio, dalla scheda «Modifica» o dalla conferma subito dopo il salvataggio.
      window.tqRicevuta = function (id) {
        var s = id ? D.soci.find(function (x) { return String(x.id) === String(id); }) : corrente;
        var q = s ? quota(s.id) : null;
        if (!s || !q) { alert("Per questo socio non risulta ancora una quota versata nell'anno " + D.etichetta + "."); return; }
        var E = D.ente || {};
        var dataIt = String(q.data_versamento || "").split("-").reverse().join("/");
        var intest = "";
        if (E.cf) intest += "C.F. " + e(E.cf);
        if (E.sede) intest += (intest ? " · " : "") + e(E.sede);
        if (E.email) intest += (intest ? " · " : "") + e(E.email);
        var extra = (E.extra || []).map(function (r) { return e(r[0]) + ": " + e(r[1]); }).join(" · ");
        function copia(chi) {
          return '<div style="font-family:Arial,sans-serif;color:#000;border:1px solid #000;padding:0.8cm 1cm;height:12.5cm;box-sizing:border-box;position:relative;page-break-inside:avoid;">' +
            '<div style="display:flex;gap:0.5cm;align-items:center;border-bottom:1px solid #000;padding-bottom:0.3cm;margin-bottom:0.4cm;">' +
              (E.logo ? '<img src="' + e(E.logo) + '" alt="" style="max-height:1.6cm;max-width:3cm;object-fit:contain;">' : '') +
              '<div><div style="font-size:16px;font-weight:bold;">' + e(E.nome || D.nomeAps) + '</div>' +
              (intest ? '<div style="font-size:10.5px;margin-top:2px;">' + intest + '</div>' : '') +
              (extra ? '<div style="font-size:10.5px;margin-top:2px;">' + extra + '</div>' : '') + '</div>' +
              '<div style="margin-left:auto;font-size:10px;text-transform:uppercase;letter-spacing:1px;border:1px solid #000;padding:3px 7px;white-space:nowrap;">' + chi + '</div>' +
            '</div>' +
            '<div style="font-size:14px;font-weight:bold;margin-bottom:0.3cm;">Ricevuta n. ' + e(q.numero_ricevuta || "______") + ' del ' + e(dataIt) + '</div>' +
            '<p style="font-size:12.5px;line-height:1.6;margin:0 0 0.3cm;">Si dichiara di aver ricevuto da <b>' + e((s.cognome || "") + " " + (s.nome || "")) + '</b>' + (s.codice_fiscale ? " (C.F. " + e(s.codice_fiscale) + ")" : "") +
            " la somma di <b>" + eur(q.importo) + "</b> a titolo di quota associativa per l&#39;anno sociale <b>" + e(D.etichetta) + "</b> (" + e(D.periodo) + ")" + (q.categoria ? ", categoria " + e(q.categoria) : "") + ", versata tramite " + e(q.metodo || "________") + ".</p>" +
            '<p style="font-size:11.5px;margin:0 0 0.3cm;">Tessera APS n. ' + e(s.numero_tessera_aps || "—") + (q.tessera_uilt ? " · Tessera UILT n. " + e(q.tessera_uilt) + " (anno " + e(q.anno_uilt || D.uiltAnno) + ")" : "") + '</p>' +
            (E.nota ? '<p style="font-size:10px;line-height:1.45;margin:0;color:#222;">' + e(E.nota) + '</p>' : '') +
            '<div style="position:absolute;right:1cm;bottom:0.8cm;font-size:11.5px;text-align:center;">Il Tesoriere<br><br>______________________</div>' +
          '</div>';
        }
        var st = document.getElementById("tq-stampa");
        st.innerHTML = copia("Copia per il socio") +
          '<div style="border-top:1px dashed #000;margin:0.5cm 0;text-align:center;font-size:9px;font-family:Arial,sans-serif;">✂ ritagliare qui</div>' +
          copia("Copia per l&#39;associazione");
        st.style.display = "block";
        window.print();
        st.style.display = "none";
      };

      // Subito dopo il salvataggio di una quota, la conferma offre la stampa della ricevuta
      (function () {
        var u; try { u = new URL(location.href); } catch (er) { return; }
        var id = u.searchParams.get("ricevuta");
        if (!id) return;
        u.searchParams.delete("ricevuta");
        try { history.replaceState(null, "", u.toString()); } catch (er) {}
        var av = document.getElementById("tq-avviso");
        if (!av || !quota(id)) return;
        av.setAttribute("data-temporaneo", "");
        av.style.display = "flex"; av.style.alignItems = "center"; av.style.gap = "1rem"; av.style.flexWrap = "wrap";
        var b = document.createElement("button");
        b.type = "button"; b.className = "tq-btn tq-btn-primary"; b.textContent = "🖨️ Stampa la ricevuta";
        b.addEventListener("click", function () { tqRicevuta(id); });
        av.appendChild(b);
      })();
      window.tqCsv = function () {
        var cell = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
        var righe = [['Tessera APS', 'Cognome', 'Nome', 'Codice fiscale', 'Anno sociale', 'Categoria', 'Importo', 'Metodo', 'Data versamento', 'N. ricevuta', 'Tessera UILT', 'Anno UILT', 'Note']];
        D.soci.forEach(function (s) {
          var q = quota(s.id) || {};
          righe.push([s.numero_tessera_aps, s.cognome, s.nome, s.codice_fiscale, D.etichetta, q.categoria, q.importo != null ? String(q.importo).replace('.', ',') : '', q.metodo, q.data_versamento, q.numero_ricevuta, q.tessera_uilt, q.tessera_uilt ? (q.anno_uilt || D.uiltAnno) : '', q.note]);
        });
        var csv = righe.map(function (r) { return r.map(cell).join(';'); }).join(String.fromCharCode(13, 10));
        var blob = new Blob([String.fromCharCode(65279) + csv], { type: 'text/csv;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'quote-sociali-' + String(D.etichetta).replace('/', '-') + '.csv';
        a.click();
      };
    })();
  </script>`;
}