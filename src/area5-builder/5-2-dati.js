// src/area5-builder/5-2-dati.js
// Sezione 5.2 · DATI: costanti, piccole funzioni comuni, tabelle, dati di esempio, lettura e versioni dei template, CSV del registro.
// PACCHETTO R2 (01/01/2027): diviso da 5-2-template-email.js senza cambiare il comportamento.

import { meseInizio, annoSocialeCorrente, etichettaAnno, scadenzaAnno } from '../shared/anno-sociale.js';
import { assicuraTabelleEmail, BLOCCHI_EMAIL, EVENTI_EMAIL, PER_CHI } from '../shared/notifiche-email.js';

// Etichetta "a chi arriva" mostrata su ogni template (elenco ed editor)
export const perChiValido = (v) => (PER_CHI[v] ? v : 'pubblico');
export const badgePerChi = (v) => perChiValido(v) === 'segreteria'
  ? '<span class="et-badge" title="Email interna: arriva alla segreteria">🗂 Alla segreteria</span>'
  : '<span class="et-badge" title="Email esterna: arriva a chi ha compilato il modulo o al socio">📨 A chi compila / al socio</span>';

export const MAX_VERSIONI = 20;
const MAX_BLOCCHI = 40;
export const CATEGORIE = { soci: 'Soci & Tesseramento', corsi: 'Corsi & Laboratori', eventi: 'Eventi & Spettacoli', generale: 'Generale', sistema: 'Sistema' };
export const TONI = { info: 'Informativo (azzurro)', ok: 'Positivo (verde)', attenzione: 'Attenzione (giallo)' };
export const NON_DISATTIVABILI = new Set(['reset-password', 'invito-operatore', 'ruolo-modificato', 'accesso-area-socio', 'scadenza-registro-pubblico', 'reset-area-socio']); // I2a: accesso e registro; I2a-bis: nuova password
export const ESITI = { inviata: 'Inviata', errore: 'Errore', saltata: 'Saltata', prova: 'Prova' };

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const jsonSicuro = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
export const dataIt = (s) => { if (!s) return ''; const d = new Date(String(s).replace(' ', 'T') + (String(s).includes('Z') ? '' : 'Z')); return isNaN(d) ? String(s) : d.toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
export const dataValida = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') ? s : '';
export const oggiIso = () => new Date().toISOString().slice(0, 10);

/* ------------------------------ TABELLE ------------------------------ */
let archivioPronto = false;
export async function assicuraTutto(env) {
  await assicuraTabelleEmail(env);
  if (archivioPronto) return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS email_registro_archivio (id INTEGER PRIMARY KEY AUTOINCREMENT, operazione TEXT NOT NULL, dal TEXT NOT NULL, al TEXT NOT NULL, righe INTEGER DEFAULT 0, eseguito_da TEXT, eseguito_il TEXT DEFAULT (datetime('now')))").run();
  archivioPronto = true;
}

/* ------------------------------ DATI DI ESEMPIO (anteprima e prova) ------------------------------ */
export function variabiliEsempio(settings, perSegreteria = true) {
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
export function normalizzaBlocchi(input) {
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
export async function codiceLibero(env, nome) {
  const base = codiceDaNome(nome);
  for (let i = 0; i < 100; i++) {
    const c = i ? `${base}-${i + 1}` : base;
    const r = await env.DB.prepare('SELECT 1 AS x FROM email_template WHERE codice = ?').bind(c).first();
    if (!r) return c;
  }
  return base + '-' + Date.now();
}

export async function caricaTemplate(env, codice) {
  const r = await env.DB.prepare('SELECT * FROM email_template WHERE codice = ?').bind(codice).first();
  if (!r) return null;
  let blocchi = []; try { blocchi = JSON.parse(r.blocchi_json); } catch (_) {}
  return { ...r, blocchi };
}

// Salva una nuova versione: la precedente va nello storico (ultime 20)
export async function salvaVersione(env, tpl, oggetto, blocchi, chi, extra = {}) {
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
export function filtriRegistro(url) {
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

export async function esportaCsv(env, url, chi) {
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
