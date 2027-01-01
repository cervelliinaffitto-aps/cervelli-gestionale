// src/shared/registro-pubblico.js
// PACCHETTO I2a (01/01/2027) — Registro degli invii dal sito pubblico e dall'Area socio (debito D14).
// Regole decise dal Presidente (01/01/2027):
//   1. Solo l'evento (e nessun indirizzo IP), mai il contenuto: nel Registro si scrive «Domanda ricevuta · pratica n. 42», non nomi né risposte.
//   2. Le righe del pubblico hanno area = 'pubblico': in 6.4 si filtrano a parte da quelle degli operatori.
//   3. Invii bloccati dall'antispam: una sola riga per rete e per finestra di tempo, con il numero dei tentativi.
//   4. Le righe del pubblico si cancellano dopo 12 mesi: avvisi 30 e 7 giorni prima (Registro + Email Ufficiale),
//      cancellazione dopo il download del CSV, oppure al massimo 30 giorni dopo la scadenza.
// Le righe degli operatori e gli errori imprevisti non si cancellano mai.
// Il controllo delle scadenze parte al massimo una volta al giorno, quando un operatore apre il gestionale.

import { registraAttivita } from './sicurezza-accessi.js';
import { inviaTemplate } from './notifiche-email.js';

export const AREA_PUBBLICO = 'pubblico';
export const MESI_PUBBLICO = 12;
const GIORNI_TOLLERANZA = 30;

// Filtro SQL «chi»: pubblico = righe del sito pubblico e dell'Area socio + errori imprevisti delle pagine pubbliche
export const SQL_PUBBLICO = "(area = 'pubblico' OR (area = 'sistema' AND COALESCE(pagina, '') NOT LIKE '/admin%'))";
export const SQL_OPERATORI = `NOT ${SQL_PUBBLICO}`;

// Nessun indirizzo IP per le righe del pubblico (stessa regola dell'antispam, art. 5 GDPR): request resta nella firma
// per usi futuri ma non viene passato al Registro.
// La tabella di solito esiste già (la crea il gestionale); qui si assicura anche quando il primo a scrivere è il pubblico
let tabellaPronta = false;
async function assicuraTabella(env) {
  if (tabellaPronta) return;
  try {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS registro_attivita (id INTEGER PRIMARY KEY AUTOINCREMENT, data_ora TEXT NOT NULL DEFAULT (datetime('now')), utente_id INTEGER, operatore TEXT, ruolo TEXT, ip TEXT, area TEXT, pagina TEXT, azione TEXT, dettaglio TEXT, esito TEXT DEFAULT 'ok')").run();
    tabellaPronta = true;
  } catch (e) { console.error('Tabella del registro non pronta:', e); }
}

export async function registraPubblico(env, request, { pagina = '', azione = '', dettaglio = '', esito = 'ok', operatore = 'Sito pubblico' } = {}) {
  await assicuraTabella(env);
  await registraAttivita(env, { operatore, request: null, area: AREA_PUBBLICO, pagina, azione, dettaglio, esito });
}

// Regola 3: una riga per rete (impronta anonima) e per finestra; i tentativi successivi aggiornano il conteggio
export async function registraBloccoAntispam(env, request, ambito, impronta, minuti) {
  try {
    const rete = 'Antispam · rete ' + String(impronta || '').slice(0, 8);
    const r = await env.DB.prepare("SELECT id, dettaglio FROM registro_attivita WHERE area = 'pubblico' AND pagina = ? AND data_ora > datetime('now', ?) ORDER BY id DESC LIMIT 1")
      .bind(rete, `-${Number(minuti) || 10} minutes`).first();
    if (r) {
      const n = (parseInt(String(r.dettaglio || '').replace(/\D+/g, ' ').trim().split(' ')[0], 10) || 1) + 1;
      await env.DB.prepare('UPDATE registro_attivita SET dettaglio = ? WHERE id = ?').bind(`${n} tentativi bloccati (${ambito})`, r.id).run();
    } else {
      await registraPubblico(env, request, { pagina: rete, azione: 'Invii bloccati dall\'antispam', dettaglio: `1 tentativi bloccati (${ambito})`, esito: 'errore' });
    }
  } catch (e) { console.error('Blocco antispam non registrato:', e); }
}

async function leggi(env, chiave) {
  try { const r = await env.DB.prepare('SELECT valore FROM impostazioni_gestionale WHERE chiave = ?').bind(chiave).first(); return r ? String(r.valore || '') : ''; } catch (_) { return ''; }
}
async function scrivi(env, chiave, valore) {
  await env.DB.prepare('INSERT INTO impostazioni_gestionale (chiave, valore) VALUES (?, ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore').bind(chiave, String(valore)).run();
}
const piuVecchiDi = (giorni) => `datetime('now', '-${MESI_PUBBLICO} months', '${giorni >= 0 ? '+' : ''}${giorni} days')`;

// Righe non ancora scaricate che scadono entro «giorni» (0 = già scadute)
async function inScadenza(env, giorni, ultimoCsv) {
  const r = await env.DB.prepare(`SELECT COUNT(*) AS n, MIN(data_ora) AS prima FROM registro_attivita WHERE area = 'pubblico' AND data_ora < ${piuVecchiDi(giorni)} AND (? = '' OR data_ora > ?)`)
    .bind(ultimoCsv, ultimoCsv).first();
  return { n: Number(r && r.n) || 0, prima: (r && r.prima) || '' };
}

// Per il riquadro di 6.4
export async function statoScadenzaPubblico(env) {
  try {
    const ultimoCsv = await leggi(env, 'registro_pubblico_ultimo_csv');
    const s = await inScadenza(env, GIORNI_TOLLERANZA, ultimoCsv);
    if (!s.n) return null;
    const d = new Date(String(s.prima).replace(' ', 'T') + 'Z');
    d.setUTCMonth(d.getUTCMonth() + MESI_PUBBLICO);
    return { righe: s.n, scadenza: d.toLocaleDateString('it-IT', { timeZone: 'Europe/Rome' }), ultimoCsv };
  } catch (_) { return null; }
}

// Dopo il download del CSV completo del registro pubblico: le righe scaricate si possono cancellare alla scadenza
export async function segnaCsvPubblico(env, ultimaRiga) {
  if (ultimaRiga) await scrivi(env, 'registro_pubblico_ultimo_csv', ultimaRiga);
}

// Avvisi e cancellazione: al massimo una volta al giorno
let giornoControllato = '';
export const controlloGiaFatto = () => giornoControllato === new Date().toISOString().slice(0, 10);
export async function controllaScadenzePubblico(env, settings = {}, origine = '') {
  try {
    const oggi = new Date().toISOString().slice(0, 10);
    if (giornoControllato === oggi) return;
    giornoControllato = oggi;
    if ((await leggi(env, 'registro_pubblico_controllo')) === oggi) return;
    await scrivi(env, 'registro_pubblico_controllo', oggi);
    await assicuraTabella(env);
    const ultimoCsv = await leggi(env, 'registro_pubblico_ultimo_csv');
    // Cancellazione: scadute e già scaricate, oppure scadute da più di 30 giorni
    const canc = await env.DB.prepare(`DELETE FROM registro_attivita WHERE area = 'pubblico' AND data_ora < ${piuVecchiDi(0)} AND ((? != '' AND data_ora <= ?) OR data_ora < ${piuVecchiDi(-GIORNI_TOLLERANZA)})`)
      .bind(ultimoCsv, ultimoCsv).run();
    const tolte = Number(canc && canc.meta && canc.meta.changes) || 0;
    if (tolte) await registraAttivita(env, { operatore: 'sistema', area: 'sistema', pagina: '/admin registro pubblico', azione: 'Righe del registro pubblico cancellate alla scadenza dei 12 mesi', dettaglio: `${tolte} righe` });
    // Avvisi a 30 e a 7 giorni, ciascuno al massimo una volta ogni 30 giorni
    for (const giorni of [GIORNI_TOLLERANZA, 7]) {
      const s = await inScadenza(env, giorni, ultimoCsv);
      if (!s.n) continue;
      const chiave = `registro_pubblico_avviso_${giorni}`;
      const ultimo = await leggi(env, chiave);
      if (ultimo && (Date.now() - new Date(ultimo).getTime()) < GIORNI_TOLLERANZA * 86400000) continue;
      await scrivi(env, chiave, new Date().toISOString());
      const link = origine ? `${origine}/admin?view=6-4&chi=pubblico` : '';
      await registraAttivita(env, { operatore: 'sistema', area: 'sistema', pagina: '/admin registro pubblico', azione: `Avviso: righe del registro pubblico in scadenza entro ${giorni} giorni`, dettaglio: `${s.n} righe da scaricare in CSV` });
      const a = settings.email_contatto || env.EMAIL_NOTIFICHE || '';
      if (a) await inviaTemplate(env, settings, 'scadenza-registro-pubblico', a, { link, quante: String(s.n), giorni: String(giorni) }, 'scadenza_registro');
    }
  } catch (e) { console.error('Controllo scadenze del registro pubblico non riuscito:', e); }
}
