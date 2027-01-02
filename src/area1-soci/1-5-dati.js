// src/area1-soci/1-5-dati.js
// Sezione 1.5 - Tessere APS, Quote Sociali & UILT · dati (Pacchetto R3, 02/01/2027: parte del vecchio 1-5-tessere-quote.js, codice invariato)
// Funzioni di base, tabelle quote_sociali e promemoria_quote, anno sociale, numero di ricevuta, quota della delibera.
import { meseInizio, annoSocialeDa, annoSocialeCorrente, etichettaAnno, oggiItalia } from '../shared/anno-sociale.js';
// Modulo isolato: crea da solo la tabella quote_sociali (una quota per socio per anno sociale) e registra anche la quota incassata in delibera.
// Pacchetto H: la colonna «anno» è l'anno sociale APS (1° novembre - 31 ottobre) indicato con l'anno d'inizio (2026 = 2026/27);
// la tessera UILT è dell'anno solare successivo (2027), salvo eccezione scritta per il singolo socio (colonna anno_uilt).

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

export function oggiIso() {
  return new Date().toISOString().slice(0, 10);
}

export function euro(n) {
  return Number(n || 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
}

export function leggiQuote(settings) {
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
export async function destinatarioPromemoria(env, socioId, canale) {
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
export async function prossimaRicevuta(env, anno, mese) {
  const pref = etichettaAnno(anno, mese) + '-';
  const r = await env.DB.prepare('SELECT numero_ricevuta AS n FROM quote_sociali WHERE numero_ricevuta LIKE ?').bind(pref + '%').all();
  let max = 0;
  (r.results || []).forEach(x => { const k = parseInt(String(x.n).slice(pref.length), 10); if (k > max) max = k; });
  return pref + String(max + 1).padStart(3, '0');
}

export async function salvaQuota(env, v) {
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
