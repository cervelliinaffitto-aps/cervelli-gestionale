// src/area6-sistema/6-6-dati-legali.js
// SEZIONE 6.6 — DATI LEGALI & INFORMATIVE (Messa a norma, parte 2 — 15/12/2026; Bibbia v2.2 ex pagina 5.4).
//  - Documenti versionati: informativa privacy, cookie policy, liberatoria foto/video, statuto + documenti liberi.
//    Si modifica una BOZZA; «Pubblica» crea una nuova versione che NON si può più modificare né cancellare.
//  - Ogni consenso raccolto online registra QUALE versione è stata accettata (tabella consensi_registro).
//  - Pagine pubbliche: /privacy, /cookie, /documenti/<codice>, /documenti/<codice>/v/<n>.
//  - I documenti si agganciano ai moduli di 5.1 senza toccarli: per chiave del campo (consenso_privacy,
//    consenso_statuto, consenso_foto) oppure aggiungendo una casella ai moduli scelti (documenti liberi).
import { paginaSemplice, leggibileSu } from '../shared/aspetto-temi.js';
import { attrPredefinito } from '../shared/campi-predefiniti.js';
import { TESTO_PRIVACY, TESTO_COOKIE, TESTO_FOTO, TESTO_STATUTO, TESTO_ACCESSIBILITA } from './6-6-testi-legali.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const oggi = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const dataIt = (s) => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
const dataOraIt = (s) => { if (!s) return ''; const d = new Date(String(s).replace(' ', 'T') + (/Z|\+/.test(String(s)) ? '' : 'Z')); return isNaN(d) ? String(s) : d.toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const codiceOk = (c) => /^[a-z0-9][a-z0-9-]{1,48}$/.test(String(c || ''));
const slug = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

export const DOC_SISTEMA = [
  { codice: 'informativa-privacy', titolo: 'Informativa privacy', descrizione: 'Soci, minori, genitori/tutori e moduli online (artt. 13-14 GDPR).', campo: 'consenso_privacy', ordine: 1, testo: TESTO_PRIVACY },
  { codice: 'cookie-policy', titolo: 'Cookie policy', descrizione: 'Cookie tecnici e memoria del browser usati dal sito e dai moduli.', campo: '', ordine: 2, testo: TESTO_COOKIE },
  { codice: 'liberatoria-foto', titolo: 'Liberatoria foto e video', descrizione: 'Uso di immagini e riprese di soci e minori (facoltativa e revocabile).', campo: 'consenso_foto', ordine: 3, testo: TESTO_FOTO },
  { codice: 'statuto', titolo: 'Statuto sociale', descrizione: 'Statuto dell\'associazione: allega il PDF ufficiale.', campo: 'consenso_statuto', ordine: 4, testo: TESTO_STATUTO },
  // Pacchetto F: la dichiarazione di accessibilità si gestisce qui come gli altri documenti (pagina /accessibilita)
  { codice: 'dichiarazione-accessibilita', titolo: 'Dichiarazione di accessibilità', descrizione: 'Impegno volontario WCAG 2.1 AA, limiti noti e come segnalare un ostacolo.', campo: '', ordine: 5, testo: TESTO_ACCESSIBILITA }
];
export const CHIAVI_TITOLARE = ['aps_codice_fiscale', 'aps_sede_legale', 'email_privacy', 'aps_pec'];
const VARIABILI = {
  nome_aps: (s) => s.nome_aps, codice_fiscale_aps: (s) => s.aps_codice_fiscale, sede_legale: (s) => s.aps_sede_legale,
  email_privacy: (s) => s.email_privacy || s.email_contatto, pec: (s) => s.aps_pec, dominio: (s) => s.dominio_ufficiale, email_contatto: (s) => s.email_contatto
};

/* ------------------------------ TABELLE ------------------------------ */
let pronto = false;
export async function assicuraTabelleLegali(env) {
  if (pronto) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS documenti_legali (codice TEXT PRIMARY KEY, titolo TEXT NOT NULL, descrizione TEXT, campo_consenso TEXT, sistema INTEGER DEFAULT 0, attivo INTEGER DEFAULT 1, moduli_json TEXT DEFAULT '[]', obbligatorio INTEGER DEFAULT 1, testo_casella TEXT, bozza_testo TEXT, bozza_pdf TEXT, bozza_il TEXT, bozza_da TEXT, ordine INTEGER DEFAULT 50, creato_il TEXT DEFAULT (datetime('now')))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS documenti_legali_versioni (id INTEGER PRIMARY KEY AUTOINCREMENT, codice TEXT NOT NULL, versione INTEGER NOT NULL, titolo TEXT, testo TEXT, testo_pubblicato TEXT, pdf_url TEXT, nota TEXT, valida_dal TEXT, pubblicata_il TEXT DEFAULT (datetime('now')), pubblicata_da TEXT, UNIQUE(codice, versione))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS consensi_registro (id INTEGER PRIMARY KEY AUTOINCREMENT, registrato_il TEXT DEFAULT (datetime('now')), modulo TEXT, socio_id TEXT, risposta_id INTEGER, nominativo TEXT, email TEXT, documento TEXT, versione INTEGER, campo TEXT, esito TEXT, modalita TEXT DEFAULT 'online')"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_consensi_registro_doc ON consensi_registro (documento, registrato_il)"),
    ...DOC_SISTEMA.map(d => env.DB.prepare("INSERT OR IGNORE INTO documenti_legali (codice, titolo, descrizione, campo_consenso, sistema, bozza_testo, ordine) VALUES (?, ?, ?, ?, 1, ?, ?)").bind(d.codice, d.titolo, d.descrizione, d.campo, d.testo, d.ordine))
  ]);
  pronto = true;
}

async function documentiConUltima(env) {
  await assicuraTabelleLegali(env);
  const r = await env.DB.prepare(`SELECT d.*, v.versione AS v_num, v.valida_dal AS v_dal, v.testo AS v_testo, v.pdf_url AS v_pdf, v.pubblicata_il AS v_il
    FROM documenti_legali d LEFT JOIN documenti_legali_versioni v ON v.codice = d.codice AND v.versione = (SELECT MAX(versione) FROM documenti_legali_versioni WHERE codice = d.codice)
    ORDER BY d.ordine, d.titolo COLLATE NOCASE`).all();
  return (r.results || []).map(d => { let m = []; try { m = JSON.parse(d.moduli_json || '[]'); } catch (_) {} return { ...d, moduli: Array.isArray(m) ? m : [] }; });
}

/* ------------------------------ TESTO: variabili e impaginazione ------------------------------ */
export function variabiliMancanti(testo, s) {
  const out = new Set();
  String(testo || '').replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (m, k) => { if (VARIABILI[k] && !String(VARIABILI[k](s) || '').trim()) out.add(k); return m; });
  return [...out];
}
function sostituisci(testo, s) {
  return String(testo || '').replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (m, k) => VARIABILI[k] ? String(VARIABILI[k](s) || '').trim() : m);
}
// Usata sia dal server sia (copiata così com'è) dall'anteprima nel browser: niente dipendenze esterne.
function formattaTesto(t) {
  var e = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var inl = function (s) {
    s = e(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    s = s.replace(/(^|[\s(])((?:https?:\/\/|www\.)[^\s<)]*[^\s<).,;:])/g, function (m, a, u) { return a + '<a href="' + (u.indexOf('http') === 0 ? u : 'https://' + u) + '" target="_blank" rel="noopener">' + u + '</a>'; });
    s = s.replace(/(^|[\s(])(\/(?:privacy|cookie|accessibilita|documenti\/[a-z0-9-]+))(?=[\s).,;:]|$)/g, '$1<a href="$2">$2</a>');
    return s.replace(/(^|[\s(:])([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g, '$1<a href="mailto:$2">$2</a>');
  };
  var out = [], par = [], lista = [];
  var chiudi = function () {
    if (par.length) { out.push('<p>' + par.map(inl).join('<br>') + '</p>'); par = []; }
    if (lista.length) { out.push('<ul>' + lista.map(function (x) { return '<li>' + inl(x) + '</li>'; }).join('') + '</ul>'); lista = []; }
  };
  String(t || '').replace(/\r/g, '').split('\n').forEach(function (r) {
    var x = r.trim();
    if (!x) { chiudi(); return; }
    if (/^##\s+/.test(x)) { chiudi(); out.push('<h3>' + inl(x.replace(/^##\s+/, '')) + '</h3>'); return; }
    if (/^#\s+/.test(x)) { chiudi(); out.push('<h2>' + inl(x.replace(/^#\s+/, '')) + '</h2>'); return; }
    if (/^[-•]\s+/.test(x)) { if (par.length) chiudi(); lista.push(x.replace(/^[-•]\s+/, '')); return; }
    if (lista.length) chiudi();
    par.push(x);
  });
  chiudi();
  return out.join('\n');
}

/* ------------------------------ AGGANCIO AI MODULI PUBBLICI ------------------------------ */
// Restituisce una copia dello schema in cui i campi di consenso puntano alla versione in vigore del documento
// e (per i documenti liberi) con la casella di accettazione aggiunta all'ultimo passo del modulo.
export async function conDocumenti(env, schema, slugModulo) {
  let docs;
  try { docs = (await documentiConUltima(env)).filter(d => d.attivo && d.v_num); } catch (e) { console.error('Documenti legali non leggibili:', e); return schema; }
  if (!docs.length || !schema) return schema;
  const s = JSON.parse(JSON.stringify(schema));
  const rif = (d) => ({ codice: d.codice, titolo: d.titolo, versione: d.v_num, dal: d.v_dal || '' });
  const perCampo = new Map(docs.filter(d => d.campo_consenso).map(d => [d.campo_consenso, d]));
  (s.passi || []).forEach(p => (p.campi || []).forEach(c => { const d = perCampo.get(c.chiave); if (d) c.documento = rif(d); }));
  const extra = docs.filter(d => !d.campo_consenso && d.moduli.includes(slugModulo));
  if (extra.length && (s.passi || []).length) {
    const ultimo = s.passi[s.passi.length - 1];
    ultimo.campi = ultimo.campi || [];
    extra.forEach(d => ultimo.campi.push({
      chiave: 'doc_' + d.codice.replace(/-/g, '_'), etichetta: d.testo_casella || `Dichiaro di aver letto e accettato il documento «${d.titolo}».`,
      tipo: 'conferma', obbligatorio: !!d.obbligatorio, sistema: true, larghezza: 'piena', visibile: 'sempre', placeholder: '', aiuto: '', opzioni: [], documento: rif(d)
    }));
  }
  return s;
}

// Link «Leggi il documento» sotto la casella di consenso (usato da modulo-pubblico.js)
export function linkDocumento(c) {
  const d = c && c.documento;
  if (!d) return '';
  return `<div class="aiuto"><a href="/documenti/${esc(d.codice)}" target="_blank" rel="noopener">📄 Leggi «${esc(d.titolo)}» (versione ${esc(d.versione)}${d.dal ? ' del ' + esc(dataIt(d.dal)) : ''})<span class="sr-only"> – si apre in una nuova scheda</span></a></div>`;
}

// Registra nel registro consensi la versione di ogni documento accettato/rifiutato. Non blocca mai l'invio.
// PACCHETTO I1: info.modalita = 'cartaceo' per le domande su carta registrate in 1.1 (predefinito 'online')
export async function registraConsensi(env, schema, formData, info = {}) {
  try {
    const visibile = (v) => !v || v === 'sempre' || (info.percorso === 'minorenne' ? v === 'minore' : (info.percorso ? v === 'adulto' : true));
    const righe = [];
    (schema.passi || []).forEach(p => { if (!visibile(p.visibile)) return; (p.campi || []).forEach(c => {
      if (!c.documento || !visibile(c.visibile)) return;
      const v = String(formData.get(c.chiave) || '').toLowerCase();
      const esito = c.tipo === 'conferma' ? (v ? 'accettato' : 'non accettato') : (v === 'si' ? 'sì' : v === 'no' ? 'no' : (v || 'non indicato'));
      righe.push([c.chiave, c.documento.codice, c.documento.versione, esito]);
    }); });
    if (!righe.length) return;
    await assicuraTabelleLegali(env);
    await env.DB.batch(righe.map(([campo, doc, ver, esito]) => env.DB.prepare(
      "INSERT INTO consensi_registro (modulo, socio_id, risposta_id, nominativo, email, documento, versione, campo, esito, modalita) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(info.modulo || null, info.socioId != null ? String(info.socioId) : null, info.rispostaId || null, (info.nominativo || '').slice(0, 120) || null, (info.email || '').toLowerCase().slice(0, 200) || null, doc, ver, campo, esito, info.modalita === 'cartaceo' ? 'cartaceo' : 'online')));
  } catch (err) { console.error('Registro consensi non aggiornato:', err); }
}

/* ------------------------------ PAGINE PUBBLICHE ------------------------------ */
export async function gestisciPagineLegali(request, env, url, caricaSettings) {
  const p = url.pathname.replace(/\/+$/, '') || '/';
  let codice = null, versione = null;
  if (p === '/privacy') codice = 'informativa-privacy';
  else if (p === '/cookie') codice = 'cookie-policy';
  else if (p === '/accessibilita') codice = 'dichiarazione-accessibilita';
  else if (p === '/documenti') codice = '';
  else { const m = p.match(/^\/documenti\/([a-z0-9-]+)(?:\/v\/(\d{1,4}))?$/); if (!m) return null; codice = m[1]; versione = m[2] ? Number(m[2]) : null; }
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  const settings = await caricaSettings();
  const pagina = (titolo, corpo, status = 200) => new Response(paginaSemplice({ settings, titolo, corpo: STILE_DOC + corpo, largo: true }), { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  let docs = [];
  try { docs = await documentiConUltima(env); } catch (e) { console.error(e); }
  const pubblicati = docs.filter(d => d.attivo && d.v_num);
  if (codice === '') {
    return pagina('Documenti', `<h1>Documenti dell'associazione</h1><p class="sotto">Informative e regolamenti in vigore</p>${pubblicati.length ? `<ul class="doc-elenco">${pubblicati.map(d => `<li><a href="/documenti/${esc(d.codice)}">${esc(d.titolo)}</a> <span class="doc-muto">· versione ${d.v_num} del ${esc(dataIt(d.v_dal))}</span></li>`).join('')}</ul>` : '<p>Nessun documento pubblicato.</p>'}`);
  }
  const d = docs.find(x => x.codice === codice && x.attivo);
  // Accessibilità non ancora pubblicata da 6.6: resta la pagina di partenza (index.js)
  if (codice === 'dichiarazione-accessibilita' && (!d || !d.v_num)) return null;
  if (!d || !d.v_num) return pagina('Documento in preparazione', `<h1>${esc(d ? d.titolo : 'Documento')}</h1><p class="sotto">Documento in preparazione</p><p>Questo documento non è ancora stato pubblicato. Per informazioni scrivi a ${settings.email_contatto ? `<a href="mailto:${esc(settings.email_contatto)}">${esc(settings.email_contatto)}</a>` : "all'associazione"}.</p>`, 404);
  const tutte = (await env.DB.prepare("SELECT versione, valida_dal, nota FROM documenti_legali_versioni WHERE codice = ? ORDER BY versione DESC").bind(codice).all()).results || [];
  const n = versione || d.v_num;
  const v = await env.DB.prepare("SELECT * FROM documenti_legali_versioni WHERE codice = ? AND versione = ?").bind(codice, n).first();
  if (!v) return pagina('Versione non trovata', `<h1>${esc(d.titolo)}</h1><p>La versione richiesta non esiste. <a href="/documenti/${esc(codice)}">Vai alla versione in vigore</a>.</p>`, 404);
  const vecchia = n !== d.v_num;
  return pagina(d.titolo, `
    <h1>${esc(v.titolo || d.titolo)}</h1>
    <p class="sotto">Versione ${v.versione} · ${vecchia ? 'era in vigore' : 'in vigore'} dal ${esc(dataIt(v.valida_dal))}</p>
    ${vecchia ? `<p class="doc-avviso">Stai leggendo una versione precedente. <a href="/documenti/${esc(codice)}">Leggi la versione in vigore (v${d.v_num})</a>.</p>` : ''}
    <div class="doc-testo">${formattaTesto(v.testo_pubblicato)}</div>
    ${v.pdf_url ? `<p class="doc-pdf"><a href="${esc(v.pdf_url)}" target="_blank" rel="noopener">📄 Apri il documento PDF<span class="sr-only"> – si apre in una nuova scheda</span></a></p>` : ''}
    ${tutte.length > 1 ? `<h2>Versioni</h2><ul class="doc-elenco">${tutte.map(x => `<li>${x.versione === n ? `<b>Versione ${x.versione}</b>` : `<a href="/documenti/${esc(codice)}/v/${x.versione}">Versione ${x.versione}</a>`} <span class="doc-muto">· dal ${esc(dataIt(x.valida_dal))}${x.nota ? ' · ' + esc(x.nota) : ''}</span></li>`).join('')}</ul>` : ''}`);
}
const STILE_DOC = `<style>
  .doc-testo h2 { font-size:1.12rem; margin:1.5rem 0 0.45rem; } .doc-testo h3 { font-size:1rem; margin:1.1rem 0 0.35rem; }
  .doc-testo p { margin:0.55rem 0; line-height:1.6; } .doc-testo ul { margin:0.45rem 0 0.7rem; }
  .doc-muto { color:var(--muted); font-size:0.88rem; } .doc-elenco { list-style:none; padding:0; } .doc-elenco li { padding:0.4rem 0; border-bottom:1px solid var(--border); }
  .doc-avviso { border:1px solid #f59e0b; border-radius:8px; padding:0.7rem 0.9rem; margin:0.5rem 0 1rem; }
  .doc-pdf { margin-top:1.4rem; font-weight:600; }
</style>`;

/* ------------------------------ ADMIN: AZIONI (POST e CSV) ------------------------------ */
export async function handleLegalePost(request, env, url, user) {
  await assicuraTabelleLegali(env);
  const azione = url.pathname.slice('/admin/legale/'.length);
  const vai = (q) => Response.redirect(`${url.origin}/admin?view=6-6&${q}`, 302);
  const chi = user ? [user.nome, user.cognome].filter(Boolean).join(' ') || user.email : '';

  if (azione === 'consensi.csv' && request.method === 'GET') {
    const righe = await leggiConsensi(env, url.searchParams, 50000);
    const cella = (x) => { let s = String(x ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const csv = '\uFEFF' + [['Data e ora', 'Documento', 'Versione', 'Esito', 'Nominativo', 'Email', 'Modulo', 'ID socio', 'ID risposta', 'Modalità'].join(';'),
      ...righe.map(r => [dataOraIt(r.registrato_il), r.documento, r.versione, r.esito, r.nominativo, r.email, r.modulo, r.socio_id, r.risposta_id, r.modalita].map(cella).join(';'))].join('\r\n');
    return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="registro-consensi-${oggi()}.csv"`, 'Cache-Control': 'no-store' } });
  }
  if (request.method !== 'POST') return new Response('Metodo non consentito', { status: 405 });
  const f = await request.formData();
  const g = (k, max = 300) => (f.get(k) || '').toString().trim().slice(0, max);

  if (azione === 'titolare') {
    await env.DB.batch(CHIAVI_TITOLARE.map(k => env.DB.prepare("INSERT INTO impostazioni_gestionale (chiave, valore) VALUES (?, ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore").bind(k, g(k, 300))));
    return vai('tab=titolare&msg=titolare_ok');
  }
  if (azione === 'nuovo') {
    const titolo = g('titolo', 120);
    if (!titolo) return vai('msg=titolo_mancante');
    let codice = slug(titolo) || 'documento';
    if (codice.length < 2) codice += '-doc';
    for (let i = 2; await env.DB.prepare("SELECT 1 FROM documenti_legali WHERE codice = ?").bind(codice).first(); i++) codice = slug(titolo).slice(0, 36) + '-' + i;
    await env.DB.prepare("INSERT INTO documenti_legali (codice, titolo, descrizione, sistema, bozza_testo, bozza_il, bozza_da) VALUES (?, ?, '', 0, '', datetime('now'), ?)").bind(codice, titolo, chi).run();
    return vai(`doc=${encodeURIComponent(codice)}&msg=creato`);
  }
  const codice = g('codice', 60);
  const d = codiceOk(codice) ? await env.DB.prepare("SELECT * FROM documenti_legali WHERE codice = ?").bind(codice).first() : null;
  if (!d) return vai('msg=non_trovato');
  const torna = (msg, extra = '') => vai(`doc=${encodeURIComponent(codice)}&msg=${msg}${extra}`);

  if (azione === 'salva' || azione === 'pubblica') {
    const testo = (f.get('bozza_testo') || '').toString().replace(/\r/g, '').slice(0, 60000);
    const pdf = g('bozza_pdf', 300);
    const pdfOk = !pdf || /^\/media\/doc\/[a-z0-9][a-z0-9._-]+\.pdf$/.test(pdf) ? pdf : '';
    const titolo = g('titolo', 120) || d.titolo;
    const moduli = f.getAll('moduli').map(x => String(x).slice(0, 60)).filter(x => /^[a-z0-9_-]+$/.test(x));
    await env.DB.prepare(`UPDATE documenti_legali SET titolo = ?, descrizione = ?, bozza_testo = ?, bozza_pdf = ?, bozza_il = datetime('now'), bozza_da = ?, attivo = ?,
        moduli_json = ?, obbligatorio = ?, testo_casella = ? WHERE codice = ?`)
      .bind(titolo, g('descrizione', 300), testo, pdfOk, chi, d.sistema ? 1 : (f.get('attivo') ? 1 : 0), JSON.stringify(d.campo_consenso ? [] : moduli), f.get('obbligatorio') ? 1 : 0, g('testo_casella', 500) || null, codice).run();
    if (azione === 'salva') return torna('salvato');
    // Pubblicazione: nuova versione immutabile
    const settings = await leggiImpostazioni(env);
    const mancano = variabiliMancanti(testo, settings);
    if (mancano.length) return torna('mancano', '&campi=' + encodeURIComponent(mancano.join(',')));
    if (!testo.trim() && !pdfOk) return torna('vuoto');
    const ultima = await env.DB.prepare("SELECT COALESCE(MAX(versione), 0) AS n FROM documenti_legali_versioni WHERE codice = ?").bind(codice).first();
    const nota = g('nota', 300) || (Number(ultima.n) === 0 ? 'Prima pubblicazione' : '');
    if (!nota) return torna('nota_mancante');
    const dal = /^\d{4}-\d{2}-\d{2}$/.test(g('valida_dal', 10)) ? g('valida_dal', 10) : oggi();
    await env.DB.prepare("INSERT INTO documenti_legali_versioni (codice, versione, titolo, testo, testo_pubblicato, pdf_url, nota, valida_dal, pubblicata_da) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(codice, Number(ultima.n) + 1, titolo, testo, sostituisci(testo, settings), pdfOk || null, nota, dal, chi).run();
    return torna('pubblicato');
  }
  if (azione === 'ripristina') {
    const v = await env.DB.prepare("SELECT testo, pdf_url FROM documenti_legali_versioni WHERE codice = ? AND versione = ?").bind(codice, Number(g('versione', 5))).first();
    if (!v) return torna('non_trovato');
    await env.DB.prepare("UPDATE documenti_legali SET bozza_testo = ?, bozza_pdf = ?, bozza_il = datetime('now'), bozza_da = ? WHERE codice = ?").bind(v.testo, v.pdf_url, chi, codice).run();
    return torna('ripristinato');
  }
  return vai('msg=non_trovato');
}

async function leggiImpostazioni(env) {
  const r = await env.DB.prepare("SELECT chiave, valore FROM impostazioni_gestionale").all();
  const s = { nome_aps: 'Cervelli in Affitto APS', email_contatto: 'info@cervelliinaffitto-aps.it', dominio_ufficiale: 'cervelliinaffitto-aps.it' };
  (r.results || []).forEach(x => { s[x.chiave] = x.valore; });
  return s;
}

async function leggiConsensi(env, q, limite = 300) {
  const w = [], b = [];
  if (codiceOk(q.get('documento'))) { w.push('documento = ?'); b.push(q.get('documento')); }
  const cerca = (q.get('cerca') || '').trim().slice(0, 80);
  if (cerca) { w.push('(nominativo LIKE ? OR email LIKE ?)'); b.push('%' + cerca + '%', '%' + cerca + '%'); }
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.get('dal') || '')) { w.push("registrato_il >= ?"); b.push(q.get('dal')); }
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.get('al') || '')) { w.push("registrato_il < date(?, '+1 day')"); b.push(q.get('al')); }
  const r = await env.DB.prepare(`SELECT * FROM consensi_registro ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY id DESC LIMIT ${Number(limite) || 300}`).bind(...b).all();
  return r.results || [];
}

/* ------------------------------ ADMIN: PAGINA 6.6 ------------------------------ */
const MESSAGGI = {
  salvato: ['ok', 'Bozza salvata. Non è ancora pubblica: quando è pronta premi «Pubblica nuova versione».'],
  pubblicato: ['ok', 'Nuova versione pubblicata. Da ora i moduli registrano l\'accettazione di questa versione.'],
  ripristinato: ['ok', 'Il testo della versione scelta è stato copiato nella bozza: controllalo e pubblicalo se va bene.'],
  creato: ['ok', 'Documento creato: scrivi il testo, scegli in quali moduli chiederne l\'accettazione e pubblicalo.'],
  titolare_ok: ['ok', 'Dati del titolare salvati. Verranno inseriti nei documenti alla prossima pubblicazione.'],
  nota_mancante: ['err', 'Per pubblicare scrivi in breve cosa è cambiato (campo «Cosa cambia in questa versione»). La bozza è stata salvata.'],
  vuoto: ['err', 'Il documento è vuoto: scrivi il testo o allega un PDF prima di pubblicarlo.'],
  titolo_mancante: ['err', 'Scrivi il titolo del nuovo documento.'],
  non_trovato: ['err', 'Documento non trovato.']
};

export async function loadDatiLegaliView(env, settings, url) {
  const docs = await documentiConUltima(env);
  const tab = url.searchParams.get('tab') || 'documenti';
  const codice = url.searchParams.get('doc');
  const c = settings.colore_area_6 || '#334155';
  const acc = leggibileSu(c, '#13141b');
  const msgK = url.searchParams.get('msg') || '';
  let avviso = '';
  if (msgK === 'mancano') {
    const campi = (url.searchParams.get('campi') || '').split(',').filter(Boolean).map(k => '{{' + k + '}}');
    avviso = `<div class="dl-msg err" role="alert">Non pubblicato: nel testo ci sono dati del titolare ancora vuoti (${esc(campi.join(', '))}). Compilali nella scheda <a href="/admin?view=6-6&tab=titolare">Dati del titolare</a> e riprova. La bozza è stata salvata.</div>`;
  } else if (MESSAGGI[msgK]) avviso = `<div class="dl-msg ${MESSAGGI[msgK][0]}" role="${MESSAGGI[msgK][0] === 'err' ? 'alert' : 'status'}">${esc(MESSAGGI[msgK][1])}</div>`;

  let corpo;
  const d = codice && docs.find(x => x.codice === codice);
  if (d) corpo = await vistaEditor(env, d, settings);
  else if (tab === 'titolare') corpo = vistaTitolare(settings);
  else if (tab === 'consensi') corpo = await vistaConsensi(env, docs, url);
  else corpo = vistaElenco(docs);
  const scheda = (id, t) => `<a class="dl-tab${!d && tab === id ? ' attiva' : ''}" href="/admin?view=6-6&tab=${id}"${!d && tab === id ? ' aria-current="page"' : ''}>${t}</a>`;
  return `${stile(c, acc)}
  <div class="dl-wrap">
    <div class="dl-testa"><div><h2 class="dl-titolo">⚖️ 6.6 Dati legali & Informative</h2>
      <p class="dl-sotto">Documenti versionati: ogni pubblicazione crea una versione non modificabile e ogni consenso raccolto online ricorda quale versione è stata accettata.</p></div></div>
    <nav class="dl-tabs" aria-label="Schede">${scheda('documenti', '📄 Documenti')}${scheda('titolare', '🏛️ Dati del titolare')}${scheda('consensi', '✅ Registro consensi')}</nav>
    ${avviso}${corpo}
  </div>`;
}

function statoDoc(d) {
  if (!d.v_num) return '<span class="dl-badge warn">Mai pubblicato</span>';
  const mod = (d.bozza_testo || '') !== (d.v_testo || '') || (d.bozza_pdf || '') !== (d.v_pdf || '');
  return `<span class="dl-badge ok">Versione ${d.v_num} · dal ${esc(dataIt(d.v_dal))}</span>${mod ? ' <span class="dl-badge">Bozza con modifiche non pubblicate</span>' : ''}`;
}
function collegamento(d) {
  if (d.campo_consenso) return `Casella <code>${esc(d.campo_consenso)}</code> in tutti i moduli che la contengono`;
  if (d.codice === 'cookie-policy') return 'Pagina /cookie e piè di pagina di tutte le pagine pubbliche';
  return d.moduli.length ? `Casella aggiunta ai moduli: ${d.moduli.map(esc).join(', ')}` : 'Solo pagina pubblica (nessun modulo)';
}

function vistaElenco(docs) {
  const mai = docs.filter(d => d.sistema && !d.v_num && d.codice !== 'statuto');
  return `
    ${mai.length ? `<div class="dl-msg warn" role="status"><b>Prima di andare online</b> rileggi e pubblica: ${mai.map(d => `<a href="/admin?view=6-6&doc=${esc(d.codice)}">${esc(d.titolo)}</a>`).join(', ')}. Le bozze iniziali vanno completate e fatte verificare da un consulente privacy.</div>` : ''}
    <div class="dl-griglia">${docs.map(d => `
      <article class="dl-card${d.attivo ? '' : ' spento'}">
        <h3>${esc(d.titolo)} ${d.sistema ? '<span class="dl-badge">Di sistema</span>' : ''}${d.attivo ? '' : ' <span class="dl-badge">Disattivato</span>'}</h3>
        <p class="dl-muto">${esc(d.descrizione || '')}</p>
        <p>${statoDoc(d)}</p>
        <p class="dl-muto">🔗 ${collegamento(d)}</p>
        <div class="dl-azioni"><a class="dl-btn dl-btn-primary" href="/admin?view=6-6&doc=${esc(d.codice)}">✏️ Modifica</a>${d.v_num ? `<a class="dl-btn" href="/documenti/${esc(d.codice)}" target="_blank" rel="noopener">👁️ Pagina pubblica</a>` : ''}</div>
      </article>`).join('')}
    </div>
    <form method="POST" action="/admin/legale/nuovo" class="dl-card dl-nuovo">
      <h3>➕ Nuovo documento</h3>
      <p class="dl-muto">Per esempio: Regolamento del laboratorio, Patto di corresponsabilità educativa, Condizioni di biglietteria.</p>
      <div class="dl-riga"><label class="dl-lab" for="dl_nuovo">Titolo</label><input class="dl-input" id="dl_nuovo" name="titolo" maxlength="120" required><button class="dl-btn dl-btn-primary" type="submit">Crea</button></div>
    </form>`;
}

function vistaTitolare(s) {
  const campo = (k, et, aiuto, tipo = 'text') => `<div class="dl-campo"><label class="dl-lab" for="t_${k}">${et}</label><input class="dl-input" type="${tipo}" id="t_${k}" name="${k}" value="${esc(s[k] || '')}" maxlength="300"><div class="dl-muto">${aiuto}</div></div>`;
  return `<form method="POST" action="/admin/legale/titolare" class="dl-card">
    <h3>🏛️ Dati del titolare del trattamento</h3>
    <p class="dl-muto">Vengono scritti automaticamente nei documenti al momento della pubblicazione (variabili tra doppie graffe). Nome associazione ed email di contatto si modificano in 6.2.</p>
    <div class="dl-griglia2">
      ${campo('aps_sede_legale', 'Sede legale', 'Via, numero civico, CAP, città e provincia. Variabile <code>{{sede_legale}}</code>')}
      ${campo('aps_codice_fiscale', 'Codice fiscale dell\'associazione', 'Variabile <code>{{codice_fiscale_aps}}</code>')}
      ${campo('email_privacy', 'Email per la privacy', `Se vuota si usa ${esc(s.email_contatto || 'l\'email di contatto')}. Variabile <code>{{email_privacy}}</code>`, 'email')}
      ${campo('aps_pec', 'PEC', 'Domicilio digitale dell\'associazione (richiesto per il RUNTS). Variabile <code>{{pec}}</code>')}
    </div>
    <button class="dl-btn dl-btn-primary" type="submit">💾 Salva dati del titolare</button>
  </form>`;
}

async function vistaConsensi(env, docs, url) {
  const q = url.searchParams;
  const righe = await leggiConsensi(env, q, 300);
  const nomeDoc = (k) => (docs.find(d => d.codice === k) || {}).titolo || k;
  const qs = new URLSearchParams([...q.entries()].filter(([k]) => ['documento', 'cerca', 'dal', 'al'].includes(k))).toString();
  return `<form method="GET" action="/admin" class="dl-card dl-filtri">
      <input type="hidden" name="view" value="6-6"><input type="hidden" name="tab" value="consensi">
      <div class="dl-campo"><label class="dl-lab" for="c_doc">Documento</label><select class="dl-input" id="c_doc" name="documento"><option value="">Tutti</option>${docs.map(d => `<option value="${esc(d.codice)}"${q.get('documento') === d.codice ? ' selected' : ''}>${esc(d.titolo)}</option>`).join('')}</select></div>
      <div class="dl-campo"><label class="dl-lab" for="c_cerca">Nome o email</label><input class="dl-input" id="c_cerca" name="cerca" value="${esc(q.get('cerca') || '')}"></div>
      <div class="dl-campo"><label class="dl-lab" for="c_dal">Dal</label><input class="dl-input" type="date" id="c_dal" name="dal" value="${esc(q.get('dal') || '')}"></div>
      <div class="dl-campo"><label class="dl-lab" for="c_al">Al</label><input class="dl-input" type="date" id="c_al" name="al" value="${esc(q.get('al') || '')}"></div>
      <div class="dl-azioni"><button class="dl-btn dl-btn-primary" type="submit">🔍 Filtra</button><a class="dl-btn" href="/admin/legale/consensi.csv${qs ? '?' + qs : ''}">⬇️ Esporta CSV</a></div>
    </form>
    <p class="dl-muto">Ultime ${righe.length} registrazioni${righe.length >= 300 ? ' (per vederle tutte usa i filtri o l\'esportazione CSV)' : ''}. Le domande arrivate prima dell'attivazione di questa sezione hanno i consensi solo nel registro di 1.4, senza versione.</p>
    <div class="dl-tab-wrap"><table class="dl-tabella"><thead><tr><th scope="col">Data e ora</th><th scope="col">Documento</th><th scope="col">Esito</th><th scope="col">Nominativo</th><th scope="col">Email</th><th scope="col">Modulo</th></tr></thead><tbody>
      ${righe.length ? righe.map(r => `<tr><td>${esc(dataOraIt(r.registrato_il))}</td><td>${esc(nomeDoc(r.documento))} <span class="dl-muto">v${esc(r.versione)}</span></td><td><span class="dl-esito ${/^(accettato|sì)$/.test(r.esito) ? 'si' : 'no'}">${esc(r.esito)}</span></td><td>${esc(r.nominativo || '')}</td><td>${esc(r.email || '')}</td><td>${esc(r.modulo || '')}</td></tr>`).join('') : '<tr><td colspan="6" class="dl-muto">Nessuna registrazione.</td></tr>'}
    </tbody></table></div>`;
}

async function vistaEditor(env, d, settings) {
  const versioni = (await env.DB.prepare("SELECT versione, valida_dal, nota, pubblicata_il, pubblicata_da, pdf_url FROM documenti_legali_versioni WHERE codice = ? ORDER BY versione DESC").bind(d.codice).all()).results || [];
  let moduli = [];
  if (!d.campo_consenso && d.codice !== 'cookie-policy') {
    try { moduli = (await env.DB.prepare("SELECT slug, titolo FROM moduli_form ORDER BY titolo COLLATE NOCASE").all()).results || []; } catch (_) {}
  }
  const mancano = variabiliMancanti(d.bozza_testo, settings);
  const valori = Object.fromEntries(Object.keys(VARIABILI).map(k => [k, String(VARIABILI[k](settings) || '').trim()]));
  return `
  <p><a class="dl-btn" href="/admin?view=6-6">← Tutti i documenti</a></p>
  <form method="POST" action="/admin/legale/salva" class="dl-card" id="dl-form">
    <input type="hidden" name="codice" value="${esc(d.codice)}">
    <input type="hidden" name="bozza_pdf" id="dl_pdf" value="${esc(d.bozza_pdf || '')}">
    <div class="dl-riga-testa"><h3>✏️ ${esc(d.titolo)}</h3><div>${statoDoc(d)}</div></div>
    <div class="dl-griglia2">
      <div class="dl-campo"><label class="dl-lab" for="dl_titolo">Titolo</label><input class="dl-input" id="dl_titolo" name="titolo" value="${esc(d.titolo)}" maxlength="120" required></div>
      <div class="dl-campo"><label class="dl-lab" for="dl_desc">Descrizione (solo per il gestionale)</label><input class="dl-input" id="dl_desc" name="descrizione" value="${esc(d.descrizione || '')}" maxlength="300"></div>
    </div>
    ${d.sistema ? '' : `
    <fieldset class="dl-box"><legend>Dove chiederne l'accettazione</legend>
      ${moduli.length ? `<div class="dl-moduli">${moduli.map(m => `<label class="dl-chk"><input type="checkbox" name="moduli" value="${esc(m.slug)}"${d.moduli.includes(m.slug) ? ' checked' : ''}> ${esc(m.titolo || m.slug)}</label>`).join('')}</div>` : '<p class="dl-muto">Nessun modulo trovato in 5.1.</p>'}
      <div class="dl-campo"><label class="dl-lab" for="dl_casella">Testo della casella</label><input class="dl-input" id="dl_casella" name="testo_casella" value="${esc(d.testo_casella || '')}" maxlength="500"${attrPredefinito(`Dichiaro di aver letto e accettato il documento «${d.titolo}».`)}></div>
      <label class="dl-chk"><input type="checkbox" name="obbligatorio" value="1"${d.obbligatorio ? ' checked' : ''}> Accettazione obbligatoria per inviare il modulo</label>
      <label class="dl-chk"><input type="checkbox" name="attivo" value="1"${d.attivo ? ' checked' : ''}> Documento attivo (se lo disattivi sparisce da moduli e pagine pubbliche; le versioni restano in archivio)</label>
      <p class="dl-muto">La casella compare nell'ultimo passo dei moduli scelti solo dopo la prima pubblicazione.</p>
    </fieldset>`}
    ${d.sistema ? '<input type="hidden" name="obbligatorio" value="1">' : ''}
    <div class="dl-editor">
      <div class="dl-campo"><label class="dl-lab" for="dl_testo">Testo (bozza)</label>
        <textarea class="dl-input dl-area" id="dl_testo" name="bozza_testo" rows="26" maxlength="60000">${esc(d.bozza_testo || '')}</textarea>
        <details class="dl-guida"><summary>Come si scrive</summary><ul>
          <li>Riga vuota = nuovo paragrafo · <code># Titolo</code> · <code>## Sottotitolo</code> · <code>- voce di elenco</code> · <code>**grassetto**</code></li>
          <li>Email, indirizzi web e <code>/privacy</code> <code>/cookie</code> diventano link da soli.</li>
          <li>Variabili (dalla scheda Dati del titolare): ${Object.keys(VARIABILI).map(k => `<code>{{${k}}}</code>`).join(' ')}</li>
        </ul></details>
      </div>
      <div class="dl-campo"><span class="dl-lab" id="dl_ant_lab">Anteprima</span><div class="dl-anteprima" id="dl_anteprima" aria-labelledby="dl_ant_lab"></div></div>
    </div>
    <fieldset class="dl-box"><legend>📎 PDF allegato (facoltativo)</legend>
      <p id="dl_pdf_stato">${d.bozza_pdf ? `<a href="${esc(d.bozza_pdf)}" target="_blank" rel="noopener">📄 PDF allegato</a>` : '<span class="dl-muto">Nessun PDF allegato.</span>'}</p>
      <div class="dl-azioni"><label class="dl-btn" style="cursor:pointer;">📤 Carica PDF<input type="file" accept="application/pdf,.pdf" id="dl_pdf_file" class="sr-only"></label>
      <button type="button" class="dl-btn" id="dl_pdf_togli"${d.bozza_pdf ? '' : ' hidden'}>✖ Togli il PDF</button></div>
      <p class="dl-muto" aria-live="polite" id="dl_pdf_esito">Massimo 10 MB. Viene salvato nel nostro archivio (Cloudflare R2, UE).</p>
    </fieldset>
    <div class="dl-azioni"><button class="dl-btn" type="submit">💾 Salva bozza</button></div>
    <fieldset class="dl-box dl-pubblica"><legend>🚀 Pubblica nuova versione</legend>
      ${mancano.length ? `<p class="dl-msg warn">Per pubblicare compila prima nella scheda <a href="/admin?view=6-6&tab=titolare">Dati del titolare</a>: ${mancano.map(k => `<code>{{${esc(k)}}}</code>`).join(', ')}.</p>` : ''}
      <div class="dl-griglia2">
        <div class="dl-campo"><label class="dl-lab" for="dl_nota">Cosa cambia in questa versione</label><input class="dl-input" id="dl_nota" name="nota" maxlength="300" placeholder="${versioni.length ? 'es. tempi di conservazione' : 'Prima pubblicazione'}"></div>
        <div class="dl-campo"><label class="dl-lab" for="dl_dal">In vigore dal</label><input class="dl-input" type="date" id="dl_dal" name="valida_dal" value="${oggi()}"></div>
      </div>
      <p class="dl-muto">La versione pubblicata non si potrà più modificare né cancellare: per correggerla si pubblica una versione successiva. Le persone che hanno già accettato restano collegate alla versione che hanno letto.</p>
      <button class="dl-btn dl-btn-primary" type="submit" formaction="/admin/legale/pubblica" onclick="return confirm('Pubblicare la versione ${versioni.length + 1} di «' + document.getElementById('dl_titolo').value + '»? Non sarà più modificabile.');">🚀 Pubblica versione ${versioni.length + 1}</button>
    </fieldset>
  </form>
  <div class="dl-card"><h3>🗂️ Versioni pubblicate</h3>
    ${versioni.length ? `<div class="dl-tab-wrap"><table class="dl-tabella"><thead><tr><th scope="col">Versione</th><th scope="col">In vigore dal</th><th scope="col">Cosa cambia</th><th scope="col">Pubblicata</th><th scope="col">Azioni</th></tr></thead><tbody>
      ${versioni.map(v => `<tr><td>v${v.versione}</td><td>${esc(dataIt(v.valida_dal))}</td><td>${esc(v.nota || '')}</td><td>${esc(dataOraIt(v.pubblicata_il))}${v.pubblicata_da ? ' · ' + esc(v.pubblicata_da) : ''}</td>
        <td class="dl-azioni"><a class="dl-btn dl-btn-mini" href="/documenti/${esc(d.codice)}/v/${v.versione}" target="_blank" rel="noopener">Apri</a>
        <form method="POST" action="/admin/legale/ripristina" style="display:inline"><input type="hidden" name="codice" value="${esc(d.codice)}"><input type="hidden" name="versione" value="${v.versione}"><button class="dl-btn dl-btn-mini" type="submit" onclick="return confirm('Copiare il testo della versione ${v.versione} nella bozza? La bozza attuale verrà sostituita.');">Copia nella bozza</button></form></td></tr>`).join('')}
    </tbody></table></div>` : '<p class="dl-muto">Nessuna versione pubblicata.</p>'}
  </div>
  <script>
  (function () {
    var __name = function (f) { return f; };
    var formatta = ${formattaTesto.toString()};
    var V = ${JSON.stringify(valori).replace(/</g, '\\u003c')};
    var ta = document.getElementById('dl_testo'), ant = document.getElementById('dl_anteprima');
    function sost(t) { return t.replace(/\\{\\{\\s*([a-z_]+)\\s*\\}\\}/g, function (m, k) { return k in V ? (V[k] || '⟦' + k + ' da compilare⟧') : m; }); }
    function agg() { ant.innerHTML = formatta(sost(ta.value)); }
    ta.addEventListener('input', agg); agg();
    var form = document.getElementById('dl-form'), sporco = false;
    form.addEventListener('input', function () { sporco = true; });
    form.addEventListener('submit', function () { sporco = false; });
    window.addEventListener('beforeunload', function (e) { if (sporco) { e.preventDefault(); e.returnValue = ''; } });
    var pdf = document.getElementById('dl_pdf'), file = document.getElementById('dl_pdf_file'), es = document.getElementById('dl_pdf_esito'), st = document.getElementById('dl_pdf_stato'), togli = document.getElementById('dl_pdf_togli');
    file.addEventListener('change', function () {
      if (!file.files[0]) return;
      var dati = new FormData(); dati.append('tipo', 'documento'); dati.append('nome', ${JSON.stringify(d.codice)}); dati.append('file', file.files[0]);
      es.textContent = 'Caricamento in corso…';
      fetch('/admin/media/carica', { method: 'POST', body: dati, credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok) { es.textContent = '✗ ' + ((j && j.errore) || 'Caricamento non riuscito.'); return; }
        pdf.value = j.url; sporco = true; togli.hidden = false;
        st.innerHTML = '<a href="' + j.url + '" target="_blank" rel="noopener">📄 PDF allegato (nuovo)</a>';
        es.textContent = '✓ PDF caricato. Premi «Salva bozza» o pubblica per applicarlo.';
      }).catch(function () { es.textContent = '✗ Connessione non riuscita: riprova.'; }).then(function () { file.value = ''; });
    });
    togli.addEventListener('click', function () { pdf.value = ''; sporco = true; togli.hidden = true; st.innerHTML = '<span class="dl-muto">Nessun PDF allegato (salva per confermare).</span>'; });
  })();
  </script>`;
}

export function stile(c, acc) {
  return `<style>
  .dl-wrap{max-width:1300px;margin:0 auto}
  .dl-titolo{font-family:'Outfit',sans-serif;color:#f4f4f5;font-size:1.5rem;margin:0 0 .3rem}
  .dl-sotto,.dl-muto{color:#a1a1aa;font-size:.88rem;line-height:1.5;margin:.25rem 0}
  .dl-testa{margin-bottom:1rem}
  .dl-tabs{display:flex;gap:.4rem;flex-wrap:wrap;margin-bottom:1rem;border-bottom:1px solid #272a37;padding-bottom:.5rem}
  .dl-tab{padding:.5rem .9rem;border-radius:8px;color:#d4d4d8;text-decoration:none;font-size:.9rem;font-weight:600;border:1px solid transparent}
  .dl-tab:hover{border-color:${c}} .dl-tab.attiva{background:${c};color:${leggibileSu('#ffffff', c)};}
  .dl-card{background:#13141b;border:1px solid #272a37;border-radius:12px;padding:1.1rem 1.2rem;margin-bottom:1rem;color:#e4e4e7}
  .dl-card h3{font-family:'Outfit',sans-serif;font-size:1.08rem;margin:0 0 .4rem;color:#f4f4f5}
  .dl-card.spento{opacity:.65}
  .dl-griglia{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:1rem}
  .dl-griglia2{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:.4rem 1rem}
  .dl-editor{display:grid;grid-template-columns:1fr 1fr;gap:1rem} @media (max-width:1000px){.dl-editor{grid-template-columns:1fr}}
  .dl-campo{margin:.5rem 0}
  .dl-lab{display:block;font-size:.85rem;font-weight:600;color:#d4d4d8;margin-bottom:.3rem}
  .dl-input{width:100%;background:#181922;border:1px solid #3f3f46;color:#f4f4f5;border-radius:8px;padding:.6rem .75rem;font-size:.95rem;font-family:inherit}
  .dl-input:focus,.dl-btn:focus-visible,.dl-tab:focus-visible{outline:3px solid #60A5FA;outline-offset:2px}
  .dl-area{font-family:ui-monospace,Consolas,monospace;font-size:.88rem;line-height:1.5;min-height:420px;resize:vertical}
  .dl-anteprima{background:#0e0f15;border:1px dashed #3f3f46;border-radius:8px;padding:1rem 1.2rem;max-height:620px;overflow:auto;line-height:1.6;font-size:.95rem}
  .dl-anteprima h2{font-size:1.08rem;margin:1.1rem 0 .35rem} .dl-anteprima h3{font-size:1rem;margin:.9rem 0 .3rem} .dl-anteprima p{margin:.5rem 0} .dl-anteprima ul{padding-left:1.2rem}
  .dl-anteprima a{color:${acc}}
  .dl-btn{display:inline-flex;align-items:center;gap:.35rem;background:#181922;border:1px solid #3f3f46;color:#e4e4e7;padding:.5rem .9rem;border-radius:8px;font-size:.88rem;font-weight:600;cursor:pointer;font-family:inherit;text-decoration:none}
  .dl-btn:hover{border-color:${acc}} .dl-btn-primary{background:${c};border-color:${c};color:${leggibileSu('#ffffff', c)}} .dl-btn-mini{padding:.28rem .6rem;font-size:.78rem}
  .dl-azioni{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin-top:.6rem}
  .dl-riga{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap} .dl-riga .dl-input{flex:1 1 260px}
  .dl-riga-testa{display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap;align-items:center}
  .dl-badge{display:inline-block;font-size:.75rem;font-weight:700;padding:.15rem .5rem;border-radius:999px;border:1px solid #52525b;color:#d4d4d8}
  .dl-badge.ok{border-color:#10b981;color:#6ee7b7} .dl-badge.warn{border-color:#f59e0b;color:#fcd34d}
  .dl-msg{padding:.75rem 1rem;border-radius:8px;margin:0 0 1rem;border:1px solid;font-size:.92rem;line-height:1.5}
  .dl-msg.ok{background:rgba(16,185,129,.12);border-color:#10b981;color:#a7f3d0} .dl-msg.err{background:rgba(239,68,68,.12);border-color:#ef4444;color:#fecaca} .dl-msg.warn{background:rgba(245,158,11,.12);border-color:#f59e0b;color:#fde68a}
  .dl-msg a{color:inherit;font-weight:700}
  .dl-box{border:1px solid #3f3f46;border-radius:10px;padding:.8rem 1rem;margin:.9rem 0} .dl-box legend{padding:0 .4rem;font-weight:700;color:#f4f4f5}
  .dl-pubblica{border-color:${acc}}
  .dl-moduli{display:flex;flex-wrap:wrap;gap:.4rem 1.2rem;margin:.3rem 0 .6rem}
  .dl-chk{display:flex;gap:.45rem;align-items:flex-start;font-size:.9rem;margin:.35rem 0;color:#e4e4e7} .dl-chk input{margin-top:.2rem;width:1.05rem;height:1.05rem}
  .dl-guida{font-size:.85rem;color:#a1a1aa;margin-top:.4rem} .dl-guida summary{cursor:pointer;font-weight:600;color:#d4d4d8} .dl-guida li{margin:.25rem 0}
  .dl-filtri{display:flex;gap:.2rem 1rem;flex-wrap:wrap;align-items:flex-end} .dl-filtri .dl-campo{flex:1 1 180px}
  .dl-tab-wrap{overflow-x:auto} .dl-tabella{width:100%;border-collapse:collapse;font-size:.88rem} .dl-tabella th,.dl-tabella td{text-align:left;padding:.55rem .6rem;border-bottom:1px solid #272a37;vertical-align:top}
  .dl-tabella th{color:#a1a1aa;font-weight:600}
  .dl-esito{font-weight:700} .dl-esito.si{color:#6ee7b7} .dl-esito.no{color:#fca5a5}
  .dl-card code,.dl-guida code{background:#272a37;padding:.05rem .35rem;border-radius:4px;font-size:.82em}
  body.light-theme .dl-titolo,body.light-theme .dl-card h3,body.light-theme .dl-box legend{color:#0f172a}
  body.light-theme .dl-sotto,body.light-theme .dl-muto,body.light-theme .dl-guida,body.light-theme .dl-tabella th{color:#475569}
  body.light-theme .dl-tab{color:#334155} body.light-theme .dl-tab.attiva{color:${leggibileSu('#ffffff', c)}}
  body.light-theme .dl-card{background:#fff;border-color:#cbd5e1;color:#0f172a}
  body.light-theme .dl-lab,body.light-theme .dl-chk,body.light-theme .dl-guida summary{color:#1e293b}
  body.light-theme .dl-input{background:#f8fafc;border-color:#94a3b8;color:#0f172a}
  body.light-theme .dl-anteprima{background:#f8fafc;border-color:#94a3b8;color:#0f172a} body.light-theme .dl-anteprima a{color:${leggibileSu(c, '#f8fafc')}}
  body.light-theme .dl-btn{background:#f1f5f9;border-color:#94a3b8;color:#0f172a} body.light-theme .dl-btn-primary{background:${c};border-color:${c};color:${leggibileSu('#ffffff', c)}}
  body.light-theme .dl-box{border-color:#94a3b8} body.light-theme .dl-tabella td,body.light-theme .dl-tabella th{border-color:#e2e8f0}
  body.light-theme .dl-badge{color:#334155;border-color:#94a3b8} body.light-theme .dl-badge.ok{color:#065f46;border-color:#059669} body.light-theme .dl-badge.warn{color:#92400e;border-color:#d97706}
  body.light-theme .dl-msg.ok{color:#065f46;background:#d1fae5} body.light-theme .dl-msg.err{color:#991b1b;background:#fee2e2} body.light-theme .dl-msg.warn{color:#92400e;background:#fef3c7}
  body.light-theme .dl-esito.si{color:#047857} body.light-theme .dl-esito.no{color:#b91c1c}
  body.light-theme .dl-card code,body.light-theme .dl-guida code{background:#e2e8f0}
  </style>`;
}