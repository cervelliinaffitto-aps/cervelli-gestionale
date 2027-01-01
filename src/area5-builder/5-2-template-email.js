import { leggibileSu } from '../shared/aspetto-temi.js';
import { meseInizio, annoSocialeCorrente, etichettaAnno, scadenzaAnno } from '../shared/anno-sociale.js';
// src/area5-builder/5-2-template-email.js
// Sezione 5.2 - Template Email (Progetto tecnico 08/12/2026, Fase 2).
// - Elenco dei template per categoria, creazione, duplicazione, attivazione/disattivazione, eliminazione protetta.
// - Editor a blocchi (titolo, paragrafo, riepilogo, pulsante, riquadro, separatore) con variabili cliccabili:
//   l'email non si "rompe" mai e prende sempre logo e colore da 6.2 (impaginazione unica in notifiche-email.js).
// - Anteprima dal vivo, invio di prova all'indirizzo dell'amministratore collegato.
// - Storico delle ultime 20 versioni con ripristino; ripristino del testo originale per i template di sistema.
// - Registro invii: filtri, esportazione CSV per periodo, svuotamento SOLO manuale, solo di periodi passati
//   e solo dopo averne scaricato il CSV. Ogni esportazione/svuotamento resta tracciato in `email_registro_archivio`.
// Nessuna logica di invio qui: tutto passa da src/shared/notifiche-email.js.

import {
  assicuraTabelleEmail, impaginaEmail, sostituisciVariabili, inviaEmailDettagliato,
  TEMPLATE_SISTEMA, VARIABILI_EMAIL, BLOCCHI_EMAIL, EVENTI_EMAIL, DESTINATARI_EMAIL, PER_CHI
} from '../shared/notifiche-email.js';

// Etichetta "a chi arriva" mostrata su ogni template (elenco ed editor)
const perChiValido = (v) => (PER_CHI[v] ? v : 'pubblico');
const badgePerChi = (v) => perChiValido(v) === 'segreteria'
  ? '<span class="et-badge" title="Email interna: arriva alla segreteria">🗂 Alla segreteria</span>'
  : '<span class="et-badge" title="Email esterna: arriva a chi ha compilato il modulo o al socio">📨 A chi compila / al socio</span>';

const MAX_VERSIONI = 20;
const MAX_BLOCCHI = 40;
const CATEGORIE = { soci: 'Soci & Tesseramento', corsi: 'Corsi & Laboratori', eventi: 'Eventi & Spettacoli', generale: 'Generale', sistema: 'Sistema' };
const TONI = { info: 'Informativo (azzurro)', ok: 'Positivo (verde)', attenzione: 'Attenzione (giallo)' };
const NON_DISATTIVABILI = new Set(['reset-password', 'invito-operatore', 'ruolo-modificato', 'accesso-area-socio', 'scadenza-registro-pubblico', 'reset-area-socio']); // I2a: accesso e registro; I2a-bis: nuova password
const ESITI = { inviata: 'Inviata', errore: 'Errore', saltata: 'Saltata', prova: 'Prova' };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const jsonSicuro = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const dataIt = (s) => { if (!s) return ''; const d = new Date(String(s).replace(' ', 'T') + (String(s).includes('Z') ? '' : 'Z')); return isNaN(d) ? String(s) : d.toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const dataValida = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? s : '';
const oggiIso = () => new Date().toISOString().slice(0, 10);

/* ------------------------------ TABELLE ------------------------------ */
let archivioPronto = false;
async function assicuraTutto(env) {
  await assicuraTabelleEmail(env);
  if (archivioPronto) return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS email_registro_archivio (id INTEGER PRIMARY KEY AUTOINCREMENT, operazione TEXT NOT NULL, dal TEXT NOT NULL, al TEXT NOT NULL, righe INTEGER DEFAULT 0, eseguito_da TEXT, eseguito_il TEXT DEFAULT (datetime('now')))").run();
  archivioPronto = true;
}

/* ------------------------------ DATI DI ESEMPIO (anteprima e prova) ------------------------------ */
function variabiliEsempio(settings, perSegreteria = true) {
  const mese = meseInizio(settings), annoSoc = annoSocialeCorrente(mese);
  return {
    nome_aps: settings.nome_aps || 'Cervelli in Affitto APS', nome: 'Mario', cognome: 'Rossi', nominativo: 'Mario Rossi',
    email: 'mario.rossi@esempio.it', titolo_modulo: 'Domanda di ammissione a socio',
    data_invio: new Date().toLocaleString('it-IT', { timeZone: 'Europe/Rome' }),
    messaggio_conferma: 'Grazie! La tua richiesta è stata ricevuta: ti contatteremo ai recapiti indicati.',
    link_gestionale: perSegreteria ? 'https://esempio.it/admin' : '', numero_tessera: 'CIA-2026-0042', quota: '10,00 €',
    metodo_pagamento: 'Contanti', data_delibera: new Date().toLocaleDateString('it-IT'), scadenza_tessera: scadenzaAnno(annoSoc, mese), anno_sociale: etichettaAnno(annoSoc, mese),
    link: 'https://esempio.it/azione', campi: {},
    ruolo: 'Segreteria', mansioni: 'Domande di ammissione, Libro Soci, tessere e quote.',
    permessi: '1 · Vita Associativa & Soci\n   – 1.1 Domande Ammissione: Visualizza, Crea/Modifica',
    righe: [['Nominativo', 'Mario Rossi'], ['Email di contatto', 'mario.rossi@esempio.it'], ['Telefono', '333 1234567'], ['Liberatoria foto/video', 'Sì']]
  };
}

/* ------------------------------ NORMALIZZAZIONE BLOCCHI ------------------------------ */
function normalizzaBlocchi(input) {
  if (!Array.isArray(input)) return [];
  return input.slice(0, MAX_BLOCCHI).map(b => {
    const t = b && BLOCCHI_EMAIL[b.t] ? b.t : null;
    if (!t) return null;
    const out = { t };
    if (t === 'titolo') out.testo = String(b.testo || '').slice(0, 200);
    if (t === 'paragrafo') out.testo = String(b.testo || '').slice(0, 4000);
    if (t === 'pulsante') { out.testo = String(b.testo || '').slice(0, 80); out.url = String(b.url || '').slice(0, 500); }
    if (t === 'riquadro') { out.testo = String(b.testo || '').slice(0, 1500); out.tono = TONI[b.tono] ? b.tono : 'info'; }
    return out;
  }).filter(Boolean);
}

function codiceDaNome(nome) {
  return String(nome || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'template';
}
async function codiceLibero(env, nome) {
  const base = codiceDaNome(nome);
  for (let i = 0; i < 100; i++) {
    const c = i ? `${base}-${i + 1}` : base;
    const r = await env.DB.prepare('SELECT 1 AS x FROM email_template WHERE codice = ?').bind(c).first();
    if (!r) return c;
  }
  return base + '-' + Date.now();
}

async function caricaTemplate(env, codice) {
  const r = await env.DB.prepare('SELECT * FROM email_template WHERE codice = ?').bind(codice).first();
  if (!r) return null;
  let blocchi = []; try { blocchi = JSON.parse(r.blocchi_json); } catch (_) {}
  return { ...r, blocchi };
}

// Salva una nuova versione: la precedente va nello storico (ultime 20)
async function salvaVersione(env, tpl, oggetto, blocchi, chi, extra = {}) {
  const nuovaVersione = (tpl.versione || 1) + 1;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO email_template_storico (codice, versione, oggetto, blocchi_json, salvato_da) VALUES (?, ?, ?, ?, ?)')
      .bind(tpl.codice, tpl.versione || 1, tpl.oggetto, tpl.blocchi_json, tpl.aggiornato_da || ''),
    env.DB.prepare("UPDATE email_template SET oggetto = ?, blocchi_json = ?, nome = ?, categoria = ?, versione = ?, aggiornato_il = datetime('now'), aggiornato_da = ? WHERE codice = ?")
      .bind(oggetto, JSON.stringify(blocchi), extra.nome || tpl.nome, extra.categoria || tpl.categoria, nuovaVersione, chi, tpl.codice),
    env.DB.prepare('DELETE FROM email_template_storico WHERE codice = ? AND id NOT IN (SELECT id FROM email_template_storico WHERE codice = ? ORDER BY versione DESC LIMIT ?)')
      .bind(tpl.codice, tpl.codice, MAX_VERSIONI)
  ]);
}

/* ------------------------------ REGISTRO: filtri e CSV ------------------------------ */
function filtriRegistro(url) {
  const dal = dataValida(url.searchParams.get('dal'));
  const al = dataValida(url.searchParams.get('al'));
  const esito = ESITI[url.searchParams.get('esito')] ? url.searchParams.get('esito') : '';
  const where = [], bind = [];
  if (dal) { where.push('date(inviato_il) >= ?'); bind.push(dal); }
  if (al) { where.push('date(inviato_il) <= ?'); bind.push(al); }
  if (esito) { where.push('esito = ?'); bind.push(esito); }
  return { dal, al, esito, sql: where.length ? ' WHERE ' + where.join(' AND ') : '', bind };
}
const csvCella = (v) => { const s = String(v ?? ''); return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

async function esportaCsv(env, url, chi) {
  const dal = dataValida(url.searchParams.get('dal')), al = dataValida(url.searchParams.get('al'));
  if (!dal || !al || dal > al) return new Response('Indica un periodo valido (dal / al).', { status: 400 });
  const r = await env.DB.prepare('SELECT * FROM email_invii WHERE date(inviato_il) BETWEEN ? AND ? ORDER BY id').bind(dal, al).all();
  const righe = r.results || [];
  const testa = ['ID', 'Data e ora', 'Evento', 'Modulo / ambito', 'Template', 'Destinatario', 'Oggetto', 'Esito', 'Errore', 'ID Resend', 'ID risposta', 'ID socio'];
  const corpo = righe.map(x => [x.id, dataIt(x.inviato_il), (EVENTI_EMAIL[x.evento] || {}).nome || x.evento || '', x.ambito, x.template_codice, x.destinatario, x.oggetto, ESITI[x.esito] || x.esito, x.errore, x.resend_id, x.risposta_id, x.socio_id].map(csvCella).join(';'));
  await env.DB.prepare("INSERT INTO email_registro_archivio (operazione, dal, al, righe, eseguito_da) VALUES ('esportazione', ?, ?, ?, ?)").bind(dal, al, righe.length, chi).run();
  return new Response('\uFEFF' + [testa.join(';')].concat(corpo).join('\r\n'), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="registro-email-${dal}_${al}.csv"` }
  });
}

/* ------------------------------ POST / GET azioni ------------------------------ */
export async function handleTemplateEmailPost(request, env, url, user = {}, settings = {}) {
  const vai = (p) => Response.redirect(`${url.origin}${p}`, 302);
  const vaiElenco = (m) => vai(`/admin?view=5-2&msg=${m}`);
  const vaiEditor = (c, m) => vai(`/admin?view=5-2&template=${encodeURIComponent(c)}&msg=${m}`);
  const vaiRegistro = (m, q = '') => vai(`/admin?view=5-2&scheda=registro&msg=${m}${q}`);
  const chi = (user && user.email) || '';
  try {
    await assicuraTutto(env);
    const azione = url.pathname.replace('/admin/email-template/', '').replace(/\/+$/, '');
    if (request.method === 'GET' && azione === 'csv') return await esportaCsv(env, url, chi);
    if (request.method !== 'POST') return vaiElenco('');
    if (azione === 'svuota') return await handleSvuotaRegistro(request, env, url, user);

    // Anteprima dal vivo: riceve JSON, restituisce l'HTML dell'email
    if (azione === 'anteprima') {
      let d = {}; try { d = await request.json(); } catch (_) {}
      const v = variabiliEsempio(settings, d.perSegreteria !== false);
      const html = impaginaEmail(settings, normalizzaBlocchi(d.blocchi), v);
      const oggetto = esc(sostituisciVariabili(String(d.oggetto || ''), v));
      return new Response(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0}</style></head><body><div style="font-family:Arial,sans-serif;font-size:12px;color:#52525b;background:#fff;padding:8px 24px;border-bottom:1px solid #e4e4e7;"><b>Oggetto:</b> ${oggetto}</div>${html}</body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }

    const f = await request.formData();
    const g = (k) => (f.get(k) || '').toString().trim();
    const codice = g('codice');
    const tpl = codice ? await caricaTemplate(env, codice) : null;

    if (azione === 'nuovo') {
      const nome = g('nome').slice(0, 100);
      if (!nome) return vaiElenco('nome_mancante');
      const categoria = CATEGORIE[g('categoria')] && g('categoria') !== 'sistema' ? g('categoria') : 'generale';
      const base = g('base') ? await caricaTemplate(env, g('base')) : null;
      const perChi = perChiValido(g('per_chi'));
      const nuovo = await codiceLibero(env, nome);
      const oggetto = base ? base.oggetto : nome + ' – {{nome_aps}}';
      const blocchi = base ? base.blocchi : [{ t: 'titolo', testo: nome }, { t: 'paragrafo', testo: 'Ciao {{nome}},\n' }];
      await env.DB.prepare("INSERT INTO email_template (codice, nome, categoria, oggetto, blocchi_json, tipo, stato, versione, aggiornato_da, per_chi) VALUES (?, ?, ?, ?, ?, 'libero', 'attivo', 1, ?, ?)")
        .bind(nuovo, nome, categoria, oggetto, JSON.stringify(blocchi), chi, perChi).run();
      return vaiEditor(nuovo, 'creato');
    }

    if (!tpl) return vaiElenco('non_trovato');

    if (azione === 'salva') {
      let blocchi; try { blocchi = normalizzaBlocchi(JSON.parse(g('blocchi_json'))); } catch (_) { return vaiEditor(codice, 'json_non_valido'); }
      const oggetto = g('oggetto').slice(0, 180);
      if (!oggetto) return vaiEditor(codice, 'oggetto_mancante');
      if (!blocchi.length) return vaiEditor(codice, 'blocchi_mancanti');
      const nome = tpl.tipo === 'sistema' ? tpl.nome : (g('nome').slice(0, 100) || tpl.nome);
      const categoria = tpl.tipo === 'sistema' ? tpl.categoria : (CATEGORIE[g('categoria')] && g('categoria') !== 'sistema' ? g('categoria') : tpl.categoria);
      const perChi = tpl.tipo === 'sistema' ? perChiValido(tpl.per_chi) : perChiValido(g('per_chi'));
      if (perChi !== perChiValido(tpl.per_chi)) await env.DB.prepare('UPDATE email_template SET per_chi = ? WHERE codice = ?').bind(perChi, codice).run();
      if (oggetto === tpl.oggetto && JSON.stringify(blocchi) === tpl.blocchi_json && nome === tpl.nome && categoria === tpl.categoria) return vaiEditor(codice, perChi !== perChiValido(tpl.per_chi) ? 'salvato' : 'nessuna_modifica');
      await salvaVersione(env, tpl, oggetto, blocchi, chi, { nome, categoria });
      return vaiEditor(codice, 'salvato');
    }

    if (azione === 'ripristina-versione') {
      const r = await env.DB.prepare('SELECT oggetto, blocchi_json FROM email_template_storico WHERE codice = ? AND versione = ?').bind(codice, parseInt(g('versione'), 10) || 0).first();
      if (!r) return vaiEditor(codice, 'versione_non_trovata');
      let blocchi = []; try { blocchi = JSON.parse(r.blocchi_json); } catch (_) {}
      await salvaVersione(env, tpl, r.oggetto, normalizzaBlocchi(blocchi), chi);
      return vaiEditor(codice, 'ripristinato');
    }

    if (azione === 'ripristina-originale') {
      const orig = TEMPLATE_SISTEMA[codice];
      if (tpl.tipo !== 'sistema' || !orig) return vaiEditor(codice, 'azione_non_permessa');
      await salvaVersione(env, tpl, orig.oggetto, orig.blocchi, chi);
      return vaiEditor(codice, 'ripristinato');
    }

    if (azione === 'prova') {
      const a = String(chi).toLowerCase();
      if (!a) return vaiEditor(codice, 'prova_senza_email');
      const v = variabiliEsempio(settings, perChiValido(tpl.per_chi) === 'segreteria');
      const oggetto = '[PROVA] ' + sostituisciVariabili(tpl.oggetto, v);
      const esito = await inviaEmailDettagliato(env, { a: [a], oggetto, html: impaginaEmail(settings, tpl.blocchi, v) });
      try {
        await env.DB.prepare("INSERT INTO email_invii (evento, ambito, template_codice, destinatario, oggetto, esito, resend_id, errore) VALUES ('prova', 'sistema', ?, ?, ?, ?, ?, ?)")
          .bind(codice, a, oggetto.slice(0, 200), esito.ok ? 'prova' : 'errore', esito.id || null, (esito.errore || '').slice(0, 500) || null).run();
      } catch (_) {}
      return vaiEditor(codice, esito.ok ? 'prova_inviata' : 'prova_errore');
    }

    if (azione === 'duplica') {
      const nuovo = await codiceLibero(env, tpl.nome + ' copia');
      await env.DB.prepare("INSERT INTO email_template (codice, nome, categoria, oggetto, blocchi_json, tipo, stato, versione, aggiornato_da, per_chi) VALUES (?, ?, ?, ?, ?, 'libero', 'attivo', 1, ?, ?)")
        .bind(nuovo, (tpl.nome + ' (copia)').slice(0, 100), tpl.categoria === 'sistema' ? 'generale' : tpl.categoria, tpl.oggetto, tpl.blocchi_json, chi, perChiValido(tpl.per_chi)).run();
      return vaiEditor(nuovo, 'duplicato');
    }

    if (azione === 'stato') {
      if (NON_DISATTIVABILI.has(codice)) return vaiElenco('azione_non_permessa');
      const nuovo = tpl.stato === 'attivo' ? 'disattivo' : 'attivo';
      await env.DB.prepare('UPDATE email_template SET stato = ? WHERE codice = ?').bind(nuovo, codice).run();
      return vaiElenco(nuovo === 'attivo' ? 'attivato' : 'disattivato');
    }

    if (azione === 'elimina') {
      if (tpl.tipo === 'sistema') return vaiElenco('azione_non_permessa');
      const uso = await env.DB.prepare('SELECT COUNT(*) AS n FROM email_regole WHERE template_codice = ?').bind(codice).first();
      if (uso && uso.n > 0) return vaiElenco('in_uso');
      await env.DB.batch([
        env.DB.prepare('DELETE FROM email_template WHERE codice = ?').bind(codice),
        env.DB.prepare('DELETE FROM email_template_storico WHERE codice = ?').bind(codice)
      ]);
      return vaiElenco('eliminato');
    }

    return vaiElenco('azione_sconosciuta');
  } catch (err) {
    console.error('Errore 5.2 Template Email:', err);
    return vai('/admin?view=5-2&msg=errore_db');
  }
}

// Svuotamento registro: azione separata (non legata a un template)
async function handleSvuotaRegistro(request, env, url, user = {}) {
  const vai = (m, q = '') => Response.redirect(`${url.origin}/admin?view=5-2&scheda=registro&msg=${m}${q}`, 302);
  try {
    await assicuraTutto(env);
    const f = await request.formData();
    const g = (k) => (f.get(k) || '').toString().trim();
    const dal = dataValida(g('dal')), al = dataValida(g('al'));
    const q = `&dal=${dal}&al=${al}`;
    if (!dal || !al || dal > al) return vai('periodo_non_valido', q);
    if (al >= oggiIso()) return vai('periodo_non_passato', q);
    if (g('conferma') !== 'SVUOTA') return vai('conferma_mancante', q);
    const exp = await env.DB.prepare("SELECT id FROM email_registro_archivio WHERE operazione = 'esportazione' AND dal = ? AND al = ? LIMIT 1").bind(dal, al).first();
    if (!exp) return vai('esporta_prima', q);
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM email_invii WHERE date(inviato_il) BETWEEN ? AND ?').bind(dal, al).first();
    await env.DB.batch([
      env.DB.prepare('DELETE FROM email_invii WHERE date(inviato_il) BETWEEN ? AND ?').bind(dal, al),
      env.DB.prepare("INSERT INTO email_registro_archivio (operazione, dal, al, righe, eseguito_da) VALUES ('svuotamento', ?, ?, ?, ?)").bind(dal, al, (n && n.n) || 0, (user && user.email) || '')
    ]);
    return vai('svuotato');
  } catch (err) {
    console.error('Errore svuotamento registro email:', err);
    return vai('errore_db');
  }
}

/* ------------------------------ MESSAGGI ------------------------------ */
const MESSAGGI = {
  creato: ['ok', 'Template creato: scrivi il contenuto e salva.'],
  salvato: ['ok', 'Template salvato. La versione precedente è nello storico.'],
  nessuna_modifica: ['ok', 'Nessuna modifica da salvare.'],
  ripristinato: ['ok', 'Versione ripristinata (la precedente resta nello storico).'],
  duplicato: ['ok', 'Copia creata: ora puoi modificarla.'],
  attivato: ['ok', 'Template attivato.'],
  disattivato: ['ok', 'Template disattivato: le regole che lo usano non invieranno nulla (lo vedrai come "saltata" nel registro).'],
  eliminato: ['ok', 'Template eliminato.'],
  prova_inviata: ['ok', 'Email di prova inviata al tuo indirizzo: controlla la casella (anche lo spam).'],
  svuotato: ['ok', 'Periodo svuotato. L\'operazione è annotata nello storico delle esportazioni.'],
  prova_errore: ['err', 'Invio di prova non riuscito: trovi il motivo esatto nella scheda Registro invii.'],
  prova_senza_email: ['err', 'Il tuo account non ha un indirizzo email: impossibile inviare la prova.'],
  nome_mancante: ['err', 'Indica un nome per il template.'],
  oggetto_mancante: ['err', 'L\'oggetto dell\'email non può essere vuoto: nessuna modifica salvata.'],
  blocchi_mancanti: ['err', 'L\'email deve contenere almeno un blocco: nessuna modifica salvata.'],
  json_non_valido: ['err', 'Contenuto non leggibile: nessuna modifica salvata.'],
  versione_non_trovata: ['err', 'Versione non trovata nello storico.'],
  non_trovato: ['err', 'Template non trovato.'],
  in_uso: ['err', 'Template collegato a una o più email automatiche in 5.1: scollegalo prima di eliminarlo, oppure disattivalo.'],
  azione_non_permessa: ['err', 'Azione non permessa su questo template.'],
  periodo_non_valido: ['err', 'Periodo non valido: indica le date "dal" e "al".'],
  periodo_non_passato: ['err', 'Si possono svuotare solo periodi conclusi (data "al" precedente a oggi).'],
  conferma_mancante: ['err', 'Per confermare scrivi SVUOTA in maiuscolo.'],
  esporta_prima: ['err', 'Prima scarica il CSV di esattamente questo periodo, poi potrai svuotarlo.'],
  errore_db: ['err', 'Errore del database: nessuna modifica applicata.'],
  azione_sconosciuta: ['err', 'Azione non riconosciuta.']
};
function avviso(msg) { const m = MESSAGGI[msg]; return m ? `<div class="et-avviso ${m[0]}" role="status">${esc(m[1])}</div>` : ''; }

/* ------------------------------ STILI (stessa famiglia di 5.1) ------------------------------ */
function stili(c) {
  return `<style>
  .et-wrap{max-width:1400px;margin:0 auto}
  .et-titolo{font-family:'Outfit',sans-serif;color:#f4f4f5;font-size:1.5rem;margin:0 0 .3rem}
  .et-sotto{color:#a1a1aa;font-size:.88rem;margin:0;max-width:780px;line-height:1.45}
  .et-testa{display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;flex-wrap:wrap;margin-bottom:1.1rem}
  .et-azioni{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}
  .et-btn{background:#181922;border:1px solid #272a37;color:#e4e4e7;padding:.5rem .9rem;border-radius:6px;font-size:.82rem;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:.35rem;text-decoration:none;line-height:1.2}
  .et-btn:hover{border-color:${c}}
  .et-btn-primary{background:${c};border-color:${c};color:#fff;font-weight:600}
  .et-btn-danger:hover{border-color:#ef4444;color:#fca5a5}
  .et-btn-mini{padding:.28rem .55rem;font-size:.75rem}
  .et-btn[disabled]{opacity:.35;cursor:not-allowed}
  .et-card{background:#13141b;border:1px solid #272a37;border-radius:12px;padding:1rem 1.1rem;margin-bottom:.9rem}
  .et-avviso{padding:.8rem 1rem;border-radius:8px;font-size:.88rem;margin-bottom:1rem;font-weight:600}
  .et-avviso.ok{background:rgba(16,185,129,.18);border:1px solid #10b981;color:#a7f3d0;animation:etSv .6s ease 8s forwards;overflow:hidden}
  @keyframes etSv{to{opacity:0;max-height:0;padding-top:0;padding-bottom:0;margin-bottom:0;border-width:0}}
  .et-avviso.err{background:rgba(239,68,68,.16);border:1px solid #ef4444;color:#fecaca}
  .et-schede{display:flex;gap:.4rem;margin-bottom:1rem;border-bottom:1px solid #272a37}
  .et-scheda{padding:.55rem 1rem;color:#a1a1aa;text-decoration:none;font-size:.86rem;border-bottom:2px solid transparent;margin-bottom:-1px}
  .et-scheda.attiva{color:#f4f4f5;border-color:${c};font-weight:600}
  .et-cat{font-family:'Outfit',sans-serif;color:#e4e4e7;font-size:1rem;margin:1.2rem 0 .6rem}
  .et-griglia{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:.8rem}
  .et-tpl{background:#13141b;border:1px solid #272a37;border-left:4px solid ${c};border-radius:10px;padding:.9rem 1rem;display:flex;flex-direction:column;gap:.45rem}
  .et-tpl.spento{opacity:.55;border-left-color:#71717a}
  .et-tpl-nome{color:#f4f4f5;font-weight:600;font-size:.95rem}
  .et-tpl-ogg{color:#a1a1aa;font-size:.8rem;line-height:1.35}
  .et-badge{font-size:.66rem;padding:1px 7px;border-radius:999px;border:1px solid #333645;color:#a1a1aa;margin-right:.25rem;white-space:nowrap;display:inline-block}
  .et-badge-sys{border-color:${c}aa;color:${leggibileSu(c, '#1a1b24')};font-weight:600}
  body.light-theme .et-badge-sys{color:${leggibileSu(c, '#f1f5f9')} !important}
  .et-badge-ok{border-color:#10b98188;color:#34d399}
  .et-badge-off{border-color:#71717a;color:#a1a1aa}
  .et-lab{display:flex;flex-direction:column;gap:.3rem;font-size:.78rem;color:#a1a1aa;margin-bottom:.75rem}
  .et-input{background:#0d0e13;border:1px solid #272a37;color:#f4f4f5;padding:.55rem .65rem;border-radius:6px;font-size:.86rem;font-family:inherit;width:100%;box-sizing:border-box}
  .et-input:focus{outline:none;border-color:${c}}
  textarea.et-input{min-height:80px;resize:vertical;line-height:1.45}
  .et-2col{display:grid;grid-template-columns:1fr 1fr;gap:.75rem}
  .et-editor{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1rem;align-items:start}
  @media(max-width:1000px){.et-editor{grid-template-columns:1fr}}
  @media(max-width:640px){.et-2col{grid-template-columns:1fr}}
  .et-blocco{background:#0f1016;border:1px solid #272a37;border-radius:10px;padding:.7rem .8rem;margin-bottom:.6rem}
  .et-blocco-testa{display:flex;justify-content:space-between;align-items:center;gap:.5rem;margin-bottom:.5rem}
  body.light-theme .et-blocco-tipo{color:${leggibileSu(c, '#f1f5f9')}}
  .et-blocco-tipo{font-size:.78rem;font-weight:700;color:${leggibileSu(c, '#1a1b24')};text-transform:uppercase;letter-spacing:.04em}
  .et-var{display:flex;flex-wrap:wrap;gap:.35rem}
  .et-var button{background:#181922;border:1px dashed #3a3d4d;color:#d4d4d8;border-radius:999px;padding:.2rem .6rem;font-size:.72rem;cursor:pointer;font-family:inherit}
  .et-var button:hover{border-color:${c};color:#fff}
  .et-anteprima{position:sticky;top:1rem}
  .et-anteprima iframe{width:100%;height:680px;border:1px solid #272a37;border-radius:10px;background:#f4f4f5}
  .et-dispositivi{display:flex;gap:.35rem;margin-bottom:.5rem}
  .et-muted{color:#a1a1aa;font-size:.78rem}
  .et-sporco{display:none;background:#fef3c7;color:#78350f;border:1px solid #d97706;padding:.35rem .7rem;border-radius:6px;font-size:.78rem;font-weight:700}
  .et-sporco.on{display:inline-block}
  .et-tab{width:100%;border-collapse:collapse;font-size:.8rem}
  .et-tab th{text-align:left;color:#a1a1aa;font-weight:600;padding:.5rem;border-bottom:1px solid #272a37;white-space:nowrap}
  .et-tab td{padding:.5rem;border-bottom:1px solid #1d1f29;color:#e4e4e7;vertical-align:top}
  .et-scroll{overflow-x:auto}
  .et-esito{font-weight:700;font-size:.72rem;padding:1px 8px;border-radius:999px;border:1px solid currentColor;white-space:nowrap}
  .et-modal{display:none;position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:1000;align-items:flex-start;justify-content:center;padding:2rem 1rem;overflow-y:auto}
  .et-modal.aperto{display:flex}
  .et-box{background:#13141b;border:1px solid #272a37;border-radius:12px;width:100%;max-width:560px;padding:1.4rem}
  .et-box h3{font-family:'Outfit',sans-serif;color:#f4f4f5;margin:0 0 1rem}
  .et-chiudi-riga{display:flex;justify-content:flex-end;gap:.5rem;margin-top:1rem;flex-wrap:wrap}
  details.et-tips{border:1px solid ${c}55;background:${c}12;border-radius:8px;padding:.6rem .9rem;margin-bottom:1rem;font-size:.83rem;color:#d4d4d8}
  details.et-tips summary{cursor:pointer;font-weight:600;color:#e4e4e7}
  details.et-tips ul{margin:.5rem 0 .2rem 1.1rem;padding:0;line-height:1.5}
  body.light-theme .et-titolo,body.light-theme .et-box h3,body.light-theme .et-cat,body.light-theme .et-tpl-nome,body.light-theme .et-scheda.attiva{color:#18181b}
  body.light-theme .et-sotto,body.light-theme .et-muted,body.light-theme .et-lab,body.light-theme .et-tpl-ogg,body.light-theme .et-scheda,body.light-theme .et-tab th{color:#52525b}
  body.light-theme .et-card,body.light-theme .et-box,body.light-theme .et-tpl{background:#fff;border-color:#e4e4e7}
  body.light-theme .et-tpl{border-left-color:${c}}
  body.light-theme .et-blocco{background:#fafafa;border-color:#e4e4e7}
  body.light-theme .et-input{background:#f8f8fa;border-color:#d4d4d8;color:#18181b}
  body.light-theme .et-btn,body.light-theme .et-var button{background:#f4f4f5;border-color:#d4d4d8;color:#27272a}
  body.light-theme .et-btn-primary{background:${c};border-color:${c};color:#fff}
  body.light-theme .et-avviso.ok{background:#dcfce7;border-color:#16a34a;color:#14532d}
  body.light-theme .et-avviso.err{background:#fee2e2;border-color:#dc2626;color:#7f1d1d}
  body.light-theme .et-tab td{color:#27272a;border-color:#f0f0f2}
  body.light-theme .et-schede{border-color:#e4e4e7}
  body.light-theme details.et-tips{color:#3f3f46;background:${c}0f}
  body.light-theme details.et-tips summary{color:#18181b}
  </style>`;
}

function schede(attiva) {
  return `<nav class="et-schede"><a class="et-scheda ${attiva === 'template' ? 'attiva' : ''}" href="/admin?view=5-2">✉️ Template</a><a class="et-scheda ${attiva === 'registro' ? 'attiva' : ''}" href="/admin?view=5-2&scheda=registro">📒 Registro invii</a></nav>`;
}

/* ------------------------------ VISTA ELENCO ------------------------------ */
async function vistaElenco(env, settings, url) {
  const c = settings.colore_area_5 || '#6B21A8';
  const [rt, rr] = await Promise.all([
    env.DB.prepare('SELECT codice, nome, categoria, oggetto, tipo, stato, versione, aggiornato_il, per_chi FROM email_template ORDER BY nome COLLATE NOCASE').all(),
    env.DB.prepare('SELECT template_codice, ambito, evento, attiva FROM email_regole').all()
  ]);
  const regole = rr.results || [];
  const tpl = rt.results || [];
  const ordine = ['soci', 'corsi', 'eventi', 'generale', 'sistema'];
  const gruppi = ordine.map(cat => [cat, tpl.filter(t => (CATEGORIE[t.categoria] ? t.categoria : 'generale') === cat)]).filter(([, l]) => l.length);
  const carta = (t) => {
    const uso = regole.filter(r => r.template_codice === t.codice);
    const usoTesto = uso.length ? `Collegato a ${uso.length} email automatic${uso.length === 1 ? 'a' : 'he'}` : 'Non ancora collegato in 5.1';
    const attivo = t.stato === 'attivo';
    return `<div class="et-tpl ${attivo ? '' : 'spento'}">
      <div class="et-tpl-nome">${esc(t.nome)}</div>
      <div>${t.tipo === 'sistema' ? '<span class="et-badge et-badge-sys">Sistema</span>' : '<span class="et-badge">Libero</span>'}<span class="et-badge ${attivo ? 'et-badge-ok' : 'et-badge-off'}">${attivo ? '● Attivo' : '○ Disattivato'}</span><span class="et-badge">v${t.versione || 1}</span>${badgePerChi(t.per_chi)}</div>
      <div class="et-tpl-ogg"><b>Oggetto:</b> ${esc(t.oggetto)}</div>
      <div class="et-muted">${esc(usoTesto)} · agg. ${esc(dataIt(t.aggiornato_il))}</div>
      <div class="et-azioni">
        <a class="et-btn et-btn-mini et-btn-primary" href="/admin?view=5-2&template=${encodeURIComponent(t.codice)}">✏️ Modifica</a>
        <form method="POST" action="/admin/email-template/duplica" style="margin:0"><input type="hidden" name="codice" value="${esc(t.codice)}"><button class="et-btn et-btn-mini">⧉ Duplica</button></form>
        ${NON_DISATTIVABILI.has(t.codice) ? '' : `<form method="POST" action="/admin/email-template/stato" style="margin:0"><input type="hidden" name="codice" value="${esc(t.codice)}"><button class="et-btn et-btn-mini">${attivo ? '⏸ Disattiva' : '▶ Attiva'}</button></form>`}
        ${t.tipo === 'sistema' ? '' : `<form method="POST" action="/admin/email-template/elimina" style="margin:0" data-conferma="Eliminare definitivamente il template «${esc(t.nome)}» e il suo storico?"><input type="hidden" name="codice" value="${esc(t.codice)}"><button class="et-btn et-btn-mini et-btn-danger" ${uso.length ? 'disabled title="In uso in 5.1: scollegalo prima"' : ''}>🗑 Elimina</button></form>`}
      </div></div>`;
  };
  const opzioniBase = tpl.map(t => `<option value="${esc(t.codice)}">${esc(t.nome)}</option>`).join('');
  return `${stili(c)}<div class="et-wrap">
    <div class="et-testa"><div><h1 class="et-titolo">✉️ 5.2 Template Email</h1><p class="et-sotto">Qui scrivi i testi di tutte le email che il gestionale invia. Quale template parte, per quale modulo e verso chi si decide in 5.1, scheda «Email automatiche». Logo e colori arrivano da 6.2.</p></div>
    <div class="et-azioni"><button type="button" class="et-btn et-btn-primary" data-apri="nuovo">＋ Nuovo template</button></div></div>
    ${avviso(url.searchParams.get('msg'))}
    ${schede('template')}
    <details class="et-tips"><summary>Come funziona</summary><ul>
      <li><b>Sistema</b>: template già pronti (ricevute, ammissione, tessere, password). Puoi cambiarne i testi e tornare all'originale in qualsiasi momento; non si eliminano.</li>
      <li><b>Liberi</b>: creati da te (es. conferma iscrizione a un laboratorio, invito a una cena). Si eliminano solo se non sono collegati a nessun modulo.</li>
      <li>Ogni template dice <b>a chi arriva</b>: 📨 a chi compila / al socio, oppure 🗂 alla segreteria. In 5.1 ti vengono proposti solo i template adatti a quel destinatario.</li>
      <li>Un template <b>disattivato</b> non parte: nel registro l'invio compare come «saltata».</li>
      <li>Regola privacy: non mettere nome e cognome nell'oggetto (potrebbe trattarsi di un minore).</li></ul></details>
    ${gruppi.map(([cat, lista]) => `<h2 class="et-cat">${esc(CATEGORIE[cat])}</h2><div class="et-griglia">${lista.map(carta).join('')}</div>`).join('') || '<div class="et-card et-muted">Nessun template.</div>'}
  </div>
  <div class="et-modal" id="m-nuovo" role="dialog" aria-modal="true"><div class="et-box"><h3>＋ Nuovo template</h3>
    <form method="POST" action="/admin/email-template/nuovo">
      <label class="et-lab">Nome (solo per te, non compare nell'email)<input class="et-input" name="nome" maxlength="100" required placeholder="es. Conferma iscrizione"></label>
      <div class="et-2col">
        <label class="et-lab">Categoria<select class="et-input" name="categoria">${Object.entries(CATEGORIE).filter(([k]) => k !== 'sistema').map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
        <label class="et-lab">Parti da<select class="et-input" name="base"><option value="">Template vuoto</option>${opzioniBase}</select></label>
      </div>
      <label class="et-lab">A chi arriva questa email<select class="et-input" name="per_chi">${Object.entries(PER_CHI).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
      <div class="et-chiudi-riga"><button type="button" class="et-btn" data-chiudi>Annulla</button><button class="et-btn et-btn-primary">Crea e apri</button></div>
    </form></div></div>
  <script>var __name = function (f) { return f; };(${clientElenco.toString()})();</script>`;
}

function clientElenco() {
  document.querySelectorAll('[data-apri]').forEach(function (b) { b.addEventListener('click', function () { document.getElementById('m-' + b.getAttribute('data-apri')).classList.add('aperto'); }); });
  document.querySelectorAll('[data-chiudi]').forEach(function (b) { b.addEventListener('click', function () { b.closest('.et-modal').classList.remove('aperto'); }); });
  document.querySelectorAll('.et-modal').forEach(function (m) { m.addEventListener('click', function (e) { if (e.target === m) m.classList.remove('aperto'); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.querySelectorAll('.et-modal.aperto').forEach(function (m) { m.classList.remove('aperto'); }); });
  document.querySelectorAll('form[data-conferma]').forEach(function (f) { f.addEventListener('submit', function (e) { if (!confirm(f.getAttribute('data-conferma'))) e.preventDefault(); }); });
}

/* ------------------------------ VISTA EDITOR ------------------------------ */
async function vistaEditor(env, settings, url, tpl) {
  const c = settings.colore_area_5 || '#6B21A8';
  const [rs, rr] = await Promise.all([
    env.DB.prepare('SELECT versione, oggetto, salvato_il, salvato_da FROM email_template_storico WHERE codice = ? ORDER BY versione DESC LIMIT ?').bind(tpl.codice, MAX_VERSIONI).all(),
    env.DB.prepare('SELECT ambito, evento, destinatario, attiva FROM email_regole WHERE template_codice = ?').bind(tpl.codice).all()
  ]);
  const storico = rs.results || [];
  const uso = rr.results || [];
  const sistema = tpl.tipo === 'sistema';
  const perChi = perChiValido(tpl.per_chi);
  const dati = { oggetto: tpl.oggetto, blocchi: tpl.blocchi, tipi: BLOCCHI_EMAIL, toni: TONI, variabili: VARIABILI_EMAIL, perChi };
  return `${stili(c)}<div class="et-wrap">
    <div class="et-testa"><div>
      <a href="/admin?view=5-2" class="et-muted" style="text-decoration:none;">← Tutti i template</a>
      <h1 class="et-titolo" style="margin-top:.3rem;">✏️ ${esc(tpl.nome)}</h1>
      <p class="et-sotto">${sistema ? '<span class="et-badge et-badge-sys">Sistema</span>' : '<span class="et-badge">Libero</span>'}<span class="et-badge">v${tpl.versione || 1}</span><span class="et-badge">${tpl.stato === 'attivo' ? '● Attivo' : '○ Disattivato'}</span>${badgePerChi(perChi)} Ultima modifica ${esc(dataIt(tpl.aggiornato_il))}${tpl.aggiornato_da ? ' · ' + esc(tpl.aggiornato_da) : ''}</p>
    </div>
    <div class="et-azioni">
      <span class="et-sporco" id="et-sporco">● Modifiche non salvate</span>
      <form method="POST" action="/admin/email-template/prova" style="margin:0" data-prova><input type="hidden" name="codice" value="${esc(tpl.codice)}"><button class="et-btn" title="Invia la versione salvata al tuo indirizzo, con dati di esempio">📨 Invia prova a me</button></form>
      <button type="submit" form="et-form" class="et-btn et-btn-primary">💾 Salva</button>
    </div></div>
    ${avviso(url.searchParams.get('msg'))}
    <div class="et-editor">
      <div>
        <form method="POST" action="/admin/email-template/salva" id="et-form">
          <input type="hidden" name="codice" value="${esc(tpl.codice)}">
          <input type="hidden" name="blocchi_json" id="et-blocchi-json">
          <div class="et-card">
            ${sistema ? '' : `<div class="et-2col"><label class="et-lab">Nome (solo per te)<input class="et-input" name="nome" maxlength="100" value="${esc(tpl.nome)}"></label>
            <label class="et-lab">Categoria<select class="et-input" name="categoria">${Object.entries(CATEGORIE).filter(([k]) => k !== 'sistema').map(([k, v]) => `<option value="${k}" ${tpl.categoria === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label></div>
            <label class="et-lab">A chi arriva questa email<select class="et-input" name="per_chi">${Object.entries(PER_CHI).map(([k, v]) => `<option value="${k}" ${perChi === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>`}
            <label class="et-lab">Oggetto dell'email<input class="et-input" name="oggetto" id="et-oggetto" maxlength="180" required></label>
            <div class="et-muted" style="margin-bottom:.4rem;">Variabili: clicca per inserirle nel punto in cui si trova il cursore (oggetto o testo).</div>
            <div class="et-var" id="et-variabili"></div>
          </div>
          <div id="et-blocchi"></div>
          <div class="et-card"><div class="et-muted" style="margin-bottom:.5rem;">Aggiungi un blocco:</div><div class="et-azioni" id="et-aggiungi"></div></div>
        </form>
        <div class="et-card">
          <h3 class="et-cat" style="margin-top:0;">🔗 Dove viene usato</h3>
          ${uso.length ? `<ul class="et-muted" style="margin:0;padding-left:1.1rem;line-height:1.6;">${uso.map(u => `<li>${esc(u.ambito === 'sistema' ? 'Gestionale' : 'Modulo «' + u.ambito + '»')} · ${esc((EVENTI_EMAIL[u.evento] || {}).nome || u.evento)} → ${esc(DESTINATARI_EMAIL[u.destinatario] || u.destinatario)}${u.attiva ? '' : ' (spenta)'}</li>`).join('')}</ul>` : '<p class="et-muted" style="margin:0;">Non ancora collegato. Il collegamento ai moduli si fa in 5.1 → scheda «Email automatiche».</p>'}
        </div>
        <div class="et-card">
          <h3 class="et-cat" style="margin-top:0;">🕘 Storico versioni</h3>
          ${sistema && TEMPLATE_SISTEMA[tpl.codice] ? `<form method="POST" action="/admin/email-template/ripristina-originale" data-conferma="Ripristinare il testo originale? La versione attuale resterà nello storico." style="margin:0 0 .7rem;"><input type="hidden" name="codice" value="${esc(tpl.codice)}"><button class="et-btn et-btn-mini">↺ Ripristina testo originale</button></form>` : ''}
          ${storico.length ? `<div class="et-scroll"><table class="et-tab"><thead><tr><th>Versione</th><th>Salvata</th><th>Oggetto</th><th></th></tr></thead><tbody>${storico.map(s => `<tr><td>v${s.versione}</td><td>${esc(dataIt(s.salvato_il))}${s.salvato_da ? '<br><span class="et-muted">' + esc(s.salvato_da) + '</span>' : ''}</td><td>${esc(s.oggetto)}</td><td><form method="POST" action="/admin/email-template/ripristina-versione" style="margin:0" data-conferma="Ripristinare la versione ${s.versione}? Quella attuale resterà nello storico."><input type="hidden" name="codice" value="${esc(tpl.codice)}"><input type="hidden" name="versione" value="${s.versione}"><button class="et-btn et-btn-mini">↺ Ripristina</button></form></td></tr>`).join('')}</tbody></table></div>` : '<p class="et-muted" style="margin:0;">Nessuna versione precedente.</p>'}
        </div>
      </div>
      <div class="et-anteprima">
        <div class="et-dispositivi"><button type="button" class="et-btn et-btn-mini" data-larg="100%">🖥 Desktop</button><button type="button" class="et-btn et-btn-mini" data-larg="390px">📱 Mobile</button>
        <span class="et-muted" id="et-vista" style="margin-left:auto;align-self:center;"></span></div>
        <iframe id="et-frame" title="Anteprima email"></iframe>
        <p class="et-muted">Anteprima con dati di esempio (Mario Rossi), come la riceve il destinatario di questo template. Le email a chi compila non mostrano mai il link al gestionale né i campi riservati.</p>
      </div>
    </div>
  </div>
  <script type="application/json" id="et-dati">${jsonSicuro(dati)}</script>
  <script>var __name = function (f) { return f; };(${clientEditor.toString()})();</script>`;
}

function clientEditor() {
  var dati = JSON.parse(document.getElementById('et-dati').textContent);
  var blocchi = dati.blocchi || [];
  var oggetto = document.getElementById('et-oggetto');
  var cont = document.getElementById('et-blocchi');
  var frame = document.getElementById('et-frame');
  var sporco = document.getElementById('et-sporco');
  var form = document.getElementById('et-form');
  var ultimoCampo = oggetto, timer = null, modificato = false;
  oggetto.value = dati.oggetto || '';

  function segnaSporco() { modificato = true; sporco.classList.add('on'); aggiornaAnteprima(); }
  function el(tag, attr, testo) { var e = document.createElement(tag); for (var k in (attr || {})) e.setAttribute(k, attr[k]); if (testo != null) e.textContent = testo; return e; }

  function campo(b, chiave, etichetta, multi) {
    var lab = el('label', { 'class': 'et-lab' }, etichetta);
    var i = el(multi ? 'textarea' : 'input', { 'class': 'et-input' });
    i.value = b[chiave] || '';
    i.addEventListener('input', function () { b[chiave] = i.value; segnaSporco(); });
    i.addEventListener('focus', function () { ultimoCampo = i; });
    lab.appendChild(i); return lab;
  }

  function disegna() {
    cont.innerHTML = '';
    blocchi.forEach(function (b, i) {
      var box = el('div', { 'class': 'et-blocco' });
      var testa = el('div', { 'class': 'et-blocco-testa' });
      testa.appendChild(el('span', { 'class': 'et-blocco-tipo' }, (i + 1) + '. ' + (dati.tipi[b.t] || b.t)));
      var az = el('div', { 'class': 'et-azioni' });
      [['↑', 'Sposta su', -1], ['↓', 'Sposta giù', 1]].forEach(function (x) {
        var btn = el('button', { type: 'button', 'class': 'et-btn et-btn-mini', title: x[1], 'aria-label': x[1] }, x[0]);
        if ((x[2] < 0 && i === 0) || (x[2] > 0 && i === blocchi.length - 1)) btn.disabled = true;
        btn.addEventListener('click', function () { var j = i + x[2]; var t = blocchi[i]; blocchi[i] = blocchi[j]; blocchi[j] = t; disegna(); segnaSporco(); });
        az.appendChild(btn);
      });
      var del = el('button', { type: 'button', 'class': 'et-btn et-btn-mini et-btn-danger', title: 'Elimina blocco', 'aria-label': 'Elimina blocco' }, '✕');
      del.addEventListener('click', function () { if (confirm('Eliminare questo blocco?')) { blocchi.splice(i, 1); disegna(); segnaSporco(); } });
      az.appendChild(del); testa.appendChild(az); box.appendChild(testa);
      if (b.t === 'titolo') box.appendChild(campo(b, 'testo', 'Testo del titolo', false));
      if (b.t === 'paragrafo') box.appendChild(campo(b, 'testo', 'Testo (vai a capo con Invio)', true));
      if (b.t === 'pulsante') { box.appendChild(campo(b, 'testo', 'Scritta sul pulsante', false)); box.appendChild(campo(b, 'url', 'Link (https://… oppure una variabile come {{link}})', false)); }
      if (b.t === 'riquadro') {
        box.appendChild(campo(b, 'testo', 'Testo del riquadro', true));
        var lab = el('label', { 'class': 'et-lab' }, 'Colore'); var s = el('select', { 'class': 'et-input' });
        Object.keys(dati.toni).forEach(function (k) { var o = el('option', { value: k }, dati.toni[k]); if ((b.tono || 'info') === k) o.selected = true; s.appendChild(o); });
        s.addEventListener('change', function () { b.tono = s.value; segnaSporco(); }); lab.appendChild(s); box.appendChild(lab);
      }
      if (b.t === 'riepilogo') box.appendChild(el('div', { 'class': 'et-muted' }, 'Tabella con le risposte del modulo. I campi riservati compaiono solo nelle email verso la segreteria.'));
      if (b.t === 'separatore') box.appendChild(el('div', { 'class': 'et-muted' }, 'Linea orizzontale di separazione.'));
      cont.appendChild(box);
    });
    if (!blocchi.length) cont.appendChild(el('div', { 'class': 'et-card et-muted' }, 'Nessun blocco: aggiungine almeno uno qui sotto.'));
  }

  var agg = document.getElementById('et-aggiungi');
  Object.keys(dati.tipi).forEach(function (t) {
    var b = el('button', { type: 'button', 'class': 'et-btn et-btn-mini' }, '＋ ' + dati.tipi[t]);
    b.addEventListener('click', function () {
      if (blocchi.length >= 40) { alert('Massimo 40 blocchi.'); return; }
      var nuovo = { t: t };
      if (t === 'titolo' || t === 'paragrafo' || t === 'riquadro') nuovo.testo = '';
      if (t === 'pulsante') { nuovo.testo = 'Apri'; nuovo.url = ''; }
      if (t === 'riquadro') nuovo.tono = 'info';
      blocchi.push(nuovo); disegna(); segnaSporco();
    });
    agg.appendChild(b);
  });

  var vars = document.getElementById('et-variabili');
  dati.variabili.forEach(function (v) {
    var b = el('button', { type: 'button', title: v[1] }, '{{' + v[0] + '}}');
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });
    b.addEventListener('click', function () {
      var c = ultimoCampo || oggetto, ins = '{{' + v[0] + '}}';
      var s = c.selectionStart != null ? c.selectionStart : c.value.length, f = c.selectionEnd != null ? c.selectionEnd : s;
      c.value = c.value.slice(0, s) + ins + c.value.slice(f);
      c.focus(); c.setSelectionRange(s + ins.length, s + ins.length);
      c.dispatchEvent(new Event('input'));
    });
    vars.appendChild(b);
  });
  oggetto.addEventListener('focus', function () { ultimoCampo = oggetto; });
  oggetto.addEventListener('input', segnaSporco);
  form.querySelectorAll('input[name="nome"], select[name="categoria"]').forEach(function (x) { x.addEventListener('input', function () { modificato = true; sporco.classList.add('on'); }); });

  function aggiornaAnteprima() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      fetch('/admin/email-template/anteprima', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ oggetto: oggetto.value, blocchi: blocchi, perSegreteria: perSegreteria() }) })
        .then(function (r) { return r.text(); }).then(function (h) { frame.srcdoc = h; })
        .catch(function () { frame.srcdoc = '<p style="font-family:sans-serif;padding:1rem;color:#b91c1c">Anteprima non disponibile.</p>'; });
    }, 350);
  }
  var selPerChi = form.querySelector('select[name="per_chi"]');
  function perSegreteria() { return (selPerChi ? selPerChi.value : dati.perChi) === 'segreteria'; }
  function scriviVista() { document.getElementById('et-vista').textContent = perSegreteria() ? '🗂 Come la vede la segreteria' : '📨 Come la vede chi compila'; }
  scriviVista();
  if (selPerChi) selPerChi.addEventListener('change', function () { modificato = true; sporco.classList.add('on'); scriviVista(); aggiornaAnteprima(); });
  document.querySelectorAll('[data-larg]').forEach(function (b) { b.addEventListener('click', function () { frame.style.width = b.getAttribute('data-larg'); }); });

  form.addEventListener('submit', function (e) {
    if (!blocchi.length) { e.preventDefault(); alert('Aggiungi almeno un blocco.'); return; }
    document.getElementById('et-blocchi-json').value = JSON.stringify(blocchi);
    modificato = false;
  });
  document.querySelectorAll('form[data-conferma]').forEach(function (f) { f.addEventListener('submit', function (e) { if (!confirm(f.getAttribute('data-conferma'))) e.preventDefault(); else modificato = false; }); });
  var prova = document.querySelector('form[data-prova]');
  if (prova) prova.addEventListener('submit', function (e) { if (modificato && !confirm('La prova invia la versione SALVATA. Hai modifiche non salvate: inviare comunque?')) e.preventDefault(); else modificato = false; });
  window.addEventListener('beforeunload', function (e) { if (modificato) { e.preventDefault(); e.returnValue = ''; } });

  disegna(); aggiornaAnteprima();
}

/* ------------------------------ VISTA REGISTRO ------------------------------ */
async function vistaRegistro(env, settings, url) {
  const c = settings.colore_area_5 || '#6B21A8';
  const fl = filtriRegistro(url);
  const [ri, rn, ra] = await Promise.all([
    env.DB.prepare(`SELECT * FROM email_invii${fl.sql} ORDER BY id DESC LIMIT 200`).bind(...fl.bind).all(),
    env.DB.prepare(`SELECT esito, COUNT(*) AS n FROM email_invii${fl.sql} GROUP BY esito`).bind(...fl.bind).all(),
    env.DB.prepare('SELECT * FROM email_registro_archivio ORDER BY id DESC LIMIT 20').all()
  ]);
  const righe = ri.results || [];
  const conti = {}; (rn.results || []).forEach(x => { conti[x.esito] = x.n; });
  const totale = Object.values(conti).reduce((a, b) => a + b, 0);
  const coloriEsito = { inviata: '#10b981', errore: '#ef4444', saltata: '#d97706', prova: '#3b82f6' };
  const q = `dal=${fl.dal}&al=${fl.al}`;
  return `${stili(c)}<div class="et-wrap">
    <div class="et-testa"><div><h1 class="et-titolo">✉️ 5.2 Template Email</h1><p class="et-sotto">Registro di ogni tentativo di invio: chi, quando, quale template, esito. Contiene solo i dati dell'invio, non il testo delle email. Non si cancella mai da solo.</p></div></div>
    ${avviso(url.searchParams.get('msg'))}
    ${schede('registro')}
    <form method="GET" action="/admin" class="et-card" style="display:flex;gap:.75rem;flex-wrap:wrap;align-items:flex-end;">
      <input type="hidden" name="view" value="5-2"><input type="hidden" name="scheda" value="registro">
      <label class="et-lab" style="margin:0;">Dal<input class="et-input" type="date" name="dal" value="${fl.dal}"></label>
      <label class="et-lab" style="margin:0;">Al<input class="et-input" type="date" name="al" value="${fl.al}"></label>
      <label class="et-lab" style="margin:0;">Esito<select class="et-input" name="esito"><option value="">Tutti</option>${Object.entries(ESITI).map(([k, v]) => `<option value="${k}" ${fl.esito === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <button class="et-btn et-btn-primary">Filtra</button>
      ${fl.dal || fl.al || fl.esito ? '<a class="et-btn" href="/admin?view=5-2&scheda=registro">Azzera</a>' : ''}
      ${fl.dal && fl.al ? `<a class="et-btn" href="/admin/email-template/csv?${q}">⬇ Scarica CSV del periodo</a>` : '<span class="et-muted">Per scaricare il CSV indica «dal» e «al».</span>'}
    </form>
    <p class="et-muted">${totale} invii nel filtro${Object.entries(conti).map(([k, n]) => ` · ${esc(ESITI[k] || k)}: ${n}`).join('')}${righe.length < totale ? ` · mostrati gli ultimi ${righe.length}` : ''}</p>
    <div class="et-card et-scroll">${righe.length ? `<table class="et-tab"><thead><tr><th>Data</th><th>Evento</th><th>Modulo</th><th>Template</th><th>Destinatario</th><th>Oggetto</th><th>Esito</th></tr></thead><tbody>${righe.map(x => `<tr>
      <td style="white-space:nowrap;">${esc(dataIt(x.inviato_il))}</td><td>${esc(x.evento === 'prova' ? 'Invio di prova' : ((EVENTI_EMAIL[x.evento] || {}).nome || x.evento || ''))}</td><td>${esc(x.ambito || '')}</td>
      <td>${x.template_codice ? `<a href="/admin?view=5-2&template=${encodeURIComponent(x.template_codice)}" style="color:inherit;">${esc(x.template_codice)}</a>` : ''}</td><td>${esc(x.destinatario || '—')}</td><td>${esc(x.oggetto || '')}</td>
      <td><span class="et-esito" style="color:${coloriEsito[x.esito] || '#a1a1aa'};">${esc(ESITI[x.esito] || x.esito || '')}</span>${x.errore ? `<div class="et-muted" style="margin-top:.25rem;max-width:280px;word-break:break-word;">${esc(x.errore)}</div>` : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="et-muted" style="margin:0;">Nessun invio nel periodo scelto.</p>'}</div>
    <div class="et-card">
      <h3 class="et-cat" style="margin-top:0;">🗄 Archiviazione e svuotamento manuale</h3>
      <p class="et-muted" style="margin-top:0;">Facoltativo. Si possono svuotare solo periodi già conclusi, e solo dopo aver scaricato il CSV di esattamente quel periodo. Ogni esportazione e ogni svuotamento restano annotati qui sotto in modo permanente.</p>
      <form method="POST" action="/admin/email-template/svuota" data-conferma="Eliminare definitivamente dal registro gli invii del periodo indicato? Assicurati di aver conservato il CSV." style="display:flex;gap:.75rem;flex-wrap:wrap;align-items:flex-end;">
        <label class="et-lab" style="margin:0;">Dal<input class="et-input" type="date" name="dal" value="${fl.dal}" required></label>
        <label class="et-lab" style="margin:0;">Al<input class="et-input" type="date" name="al" value="${fl.al}" required></label>
        <label class="et-lab" style="margin:0;">Scrivi SVUOTA per confermare<input class="et-input" name="conferma" autocomplete="off" required></label>
        <button class="et-btn et-btn-danger">🗑 Svuota periodo</button>
      </form>
      ${(ra.results || []).length ? `<div class="et-scroll" style="margin-top:1rem;"><table class="et-tab"><thead><tr><th>Quando</th><th>Operazione</th><th>Periodo</th><th>Righe</th><th>Da</th></tr></thead><tbody>${(ra.results || []).map(a => `<tr><td>${esc(dataIt(a.eseguito_il))}</td><td>${a.operazione === 'svuotamento' ? '🗑 Svuotamento' : '⬇ Esportazione CSV'}</td><td>${esc(a.dal)} → ${esc(a.al)}</td><td>${a.righe}</td><td>${esc(a.eseguito_da || '')}</td></tr>`).join('')}</tbody></table></div>` : ''}
    </div>
  </div>
  <script>var __name = function (f) { return f; };document.querySelectorAll('form[data-conferma]').forEach(function (f) { f.addEventListener('submit', function (e) { if (!confirm(f.getAttribute('data-conferma'))) e.preventDefault(); }); });</script>`;
}

/* ------------------------------ INGRESSO VISTA ------------------------------ */
export async function loadTemplateEmailView(env, settings = {}, url) {
  try {
    await assicuraTutto(env);
    if (url.searchParams.get('scheda') === 'registro') return await vistaRegistro(env, settings, url);
    const codice = url.searchParams.get('template');
    if (codice) { const t = await caricaTemplate(env, codice); if (t) return await vistaEditor(env, settings, url, t); }
    return await vistaElenco(env, settings, url);
  } catch (err) {
    console.error('Errore vista 5.2 Template Email:', err);
    return `<div style="max-width:700px;margin:2rem auto;padding:1.5rem;border:1px solid #ef4444;border-radius:10px;color:#fca5a5;background:rgba(239,68,68,0.1);"><b>Impossibile aprire 5.2 Template Email.</b><br><span style="font-size:0.85rem;">${esc(err.message || err)}</span></div>`;
  }
}
