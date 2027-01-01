// src/shared/notifiche-email.js
// MOTORE EMAIL del gestionale (Progetto tecnico 08/12/2026, Fase 1).
// - Nessun testo di email è scritto qui: oggetti e contenuti stanno nella tabella D1 `email_template` (gestiti da 5.2).
// - Quale template parte, per quale evento e verso chi, sta in `email_regole` (scheda "Email automatiche" di 5.1).
// - Ogni tentativo di invio viene scritto in `email_invii` (registro: nessuna cancellazione automatica).
// - Secret usati: RESEND_API_KEY e RESEND_FROM. Facoltativo: EMAIL_NOTIFICHE (indirizzo di riserva della segreteria).
// - Un errore di invio non blocca MAI il salvataggio della domanda o della risposta.

import { testoSu, leggibileSu } from "./aspetto-temi.js";
import { socialEmailHtml } from "./social.js";
import { rigaDati } from "./dati-extra.js";
import { meseInizio, annoSocialeDa, annoSocialeCorrente, etichettaAnno, scadenzaAnno } from "./anno-sociale.js";

const EMAIL_OK = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NOME_APS = (settings) => settings.nome_aps || 'Cervelli in Affitto APS';

/* ============================================================
   1. CATALOGHI (letti anche da 5.1 e 5.2: non duplicarli altrove)
   ============================================================ */

export const EVENTI_EMAIL = {
  invio_ricevuto:      { nome: 'Nuovo invio di un modulo',          ambito: 'modulo',  descrizione: 'Parte quando qualcuno invia un modulo pubblico.' },
  domanda_approvata:   { nome: 'Domanda di ammissione approvata',   ambito: 'sistema', descrizione: 'Parte dalla delibera in 1.1 quando la domanda è accolta.' },
  domanda_respinta:    { nome: 'Domanda di ammissione respinta',    ambito: 'sistema', descrizione: 'Parte dalla delibera in 1.1 quando la domanda non è accolta.' },
  tessera_rinnovata:   { nome: 'Tessera rinnovata',                 ambito: 'sistema', descrizione: 'Parte da 1.5 quando una tessera viene rinnovata.' },
  tessera_in_scadenza: { nome: 'Promemoria scadenza tessera',       ambito: 'sistema', descrizione: 'Parte da 1.5 per ricordare il rinnovo.' },
  reset_password:      { nome: 'Reimpostazione password',           ambito: 'sistema', descrizione: 'Parte dalla pagina di accesso. Non scollegabile.', bloccato: true },
  invito_operatore:    { nome: 'Invito nuovo utente del gestionale', ambito: 'sistema', descrizione: 'Parte da 6.1 quando inviti un utente. Non scollegabile.', bloccato: true },
  ruolo_modificato:    { nome: 'Ruolo o permessi cambiati',         ambito: 'sistema', descrizione: 'Parte da 6.1 quando cambi il ruolo di un utente. Non scollegabile.', bloccato: true },
  // Pacchetto I2a
  accesso_area_socio:  { nome: 'Link per l\'Area socio',            ambito: 'sistema', descrizione: 'Parte dopo la domanda online e, per chi non ha ancora la password, da «Primo accesso o password dimenticata?». Non scollegabile.', bloccato: true },
  reset_area_socio:    { nome: 'Nuova password per l\'Area socio',  ambito: 'sistema', descrizione: 'Parte da «Primo accesso o password dimenticata?» quando l\'account ha già una password (I2a-bis). Non scollegabile.', bloccato: true },
  scadenza_registro:   { nome: 'Registro pubblico in scadenza',     ambito: 'sistema', descrizione: 'Avviso all\'Email Ufficiale 30 e 7 giorni prima della cancellazione. Non scollegabile.', bloccato: true }
};

export const DESTINATARI_EMAIL = {
  compilante: 'Chi ha compilato',
  tutore:     'Genitore / tutore',
  segreteria: 'Segreteria (indirizzi del modulo o email dell\'APS)',
  indirizzi:  'Indirizzi specifici'
};

export const VARIABILI_EMAIL = [
  ['nome_aps', 'Nome dell\'associazione'], ['nome', 'Nome'], ['cognome', 'Cognome'], ['nominativo', 'Nome e cognome'],
  ['email', 'Email di chi ha compilato'], ['titolo_modulo', 'Titolo del modulo'], ['data_invio', 'Data e ora dell\'invio'],
  ['riepilogo', 'Tabella con le risposte'], ['messaggio_conferma', 'Messaggio di ringraziamento scritto in 5.1'],
  ['link_gestionale', 'Link al gestionale (solo verso la segreteria)'], ['numero_tessera', 'Numero tessera'],
  ['quota', 'Importo quota'], ['metodo_pagamento', 'Metodo di pagamento'], ['data_delibera', 'Data della delibera'],
  ['scadenza_tessera', 'Scadenza tessera'], ['link', 'Link dell\'azione (es. reimpostazione password)'],
  ['motivazione', 'Motivazione della delibera di non accoglimento'], ['anno_sociale', 'Anno sociale della quota'],
  ['ruolo', 'Ruolo dell\'utente (solo email di 6.1)'], ['mansioni', 'Descrizione delle mansioni del ruolo (solo email di 6.1)'],
  ['permessi', 'Elenco delle sezioni e azioni permesse (solo email di 6.1)'],
  ['quante', 'Numero di righe (solo avviso del registro pubblico)'], ['giorni', 'Giorni alla scadenza (solo avviso del registro pubblico)'],
  ['campo:CHIAVE', 'Qualsiasi campo del modulo (sostituisci CHIAVE)']
];

// A chi è pensato un template (5.2): decide l'anteprima, l'invio di prova e quali template propone 5.1
export const PER_CHI = { pubblico: 'Chi compila / il socio', segreteria: 'Segreteria' };
export const perChiDi = (destinatario) => (destinatario === 'segreteria' || destinatario === 'indirizzi') ? 'segreteria' : 'pubblico';

// Eventi collegabili dalla scheda «Email automatiche» di 5.1.
// invio_ricevuto vale per ogni modulo; gli eventi della vita associativa compaiono nel modulo di sistema «iscrizione»
// e si salvano con ambito 'sistema' (li generano 1.1 e 1.5, non il modulo).
export const EVENTI_DA_MODULO = {
  invio_ricevuto: { destinatari: ['segreteria', 'compilante', 'indirizzi'] }
};
export const EVENTI_VITA_ASSOCIATIVA = {
  domanda_approvata:   { destinatari: ['compilante'], template: 'ammissione-approvata' },
  domanda_respinta:    { destinatari: ['compilante'], template: 'ammissione-respinta' },
  tessera_rinnovata:   { destinatari: ['compilante'], template: 'tessera-rinnovata' },
  tessera_in_scadenza: { destinatari: ['compilante'], template: 'promemoria-scadenza' }
};

// Tipi di blocco dell'editor 5.2
export const BLOCCHI_EMAIL = {
  titolo: 'Titolo', paragrafo: 'Paragrafo', riepilogo: 'Riepilogo risposte',
  pulsante: 'Pulsante', riquadro: 'Riquadro informativo', separatore: 'Separatore'
};

// Template di sistema: precaricati una volta sola (INSERT OR IGNORE), poi modificabili da 5.2 e mai sovrascritti.
// Regola GDPR: nessun nominativo nell'oggetto (potrebbe essere un minore).
export const TEMPLATE_SISTEMA = {
  'avviso-segreteria-generico': {
    nome: 'Avviso alla segreteria (generico)', categoria: 'sistema',
    oggetto: '📥 Nuovo invio – {{titolo_modulo}}',
    blocchi: [
      { t: 'titolo', testo: '📥 Nuovo invio: {{titolo_modulo}}' },
      { t: 'paragrafo', testo: 'Ricevuto il {{data_invio}}.' },
      { t: 'riepilogo' },
      { t: 'pulsante', testo: 'Apri nel gestionale', url: '{{link_gestionale}}' }
    ]
  },
  'ricevuta-generica': {
    nome: 'Ricevuta a chi compila (generica)', categoria: 'sistema',
    oggetto: 'Abbiamo ricevuto la tua richiesta – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '✓ {{titolo_modulo}}' },
      { t: 'paragrafo', testo: '{{messaggio_conferma}}' },
      { t: 'paragrafo', testo: 'Riepilogo di quanto ci hai inviato:' },
      { t: 'riepilogo' }
    ]
  },
  'ricevuta-domanda-socio': {
    nome: 'Ricevuta domanda di ammissione', categoria: 'soci',
    oggetto: 'Domanda di ammissione ricevuta – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '✓ Domanda di ammissione ricevuta' },
      { t: 'paragrafo', testo: 'La domanda di ammissione è stata ricevuta e sarà esaminata dal Consiglio Direttivo di {{nome_aps}}. Dopo la delibera ti contatteremo ai recapiti indicati.' },
      { t: 'paragrafo', testo: 'Riepilogo di quanto ci hai inviato:' },
      { t: 'riepilogo' }
    ]
  },
  'ammissione-approvata': {
    nome: 'Ammissione approvata', categoria: 'soci',
    oggetto: 'Benvenuto in {{nome_aps}}!',
    blocchi: [
      { t: 'titolo', testo: '🎭 Benvenuto in {{nome_aps}}!' },
      { t: 'paragrafo', testo: 'Il Consiglio Direttivo ha accolto la domanda di ammissione di {{nominativo}} con delibera del {{data_delibera}}.' },
      { t: 'riquadro', tono: 'ok', testo: 'Numero tessera: {{numero_tessera}} · Quota: {{quota}} ({{metodo_pagamento}}) · Valida fino al {{scadenza_tessera}}' }
    ]
  },
  'ammissione-respinta': {
    nome: 'Ammissione non accolta', categoria: 'soci',
    oggetto: 'Esito della domanda di ammissione – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: 'Esito della domanda di ammissione' },
      { t: 'paragrafo', testo: 'Ti informiamo che il Consiglio Direttivo, nella seduta del {{data_delibera}}, non ha accolto la domanda di ammissione di {{nominativo}}.' },
      { t: 'riquadro', tono: 'attenzione', testo: 'Motivazione: {{motivazione}}' },
      { t: 'paragrafo', testo: 'Ai sensi dello Statuto e dell\'art. 23 del D.Lgs. 117/2017 puoi chiedere che sull\'istanza si pronunci l\'Assemblea, entro 60 giorni da questa comunicazione.' }
    ]
  },
  'tessera-rinnovata': {
    nome: 'Tessera rinnovata', categoria: 'soci',
    oggetto: 'Tessera rinnovata – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '🪪 Tessera rinnovata' },
      { t: 'paragrafo', testo: 'Grazie! La tessera di {{nominativo}} è stata rinnovata.' },
      { t: 'riquadro', tono: 'ok', testo: 'Numero tessera: {{numero_tessera}} · Quota: {{quota}} ({{metodo_pagamento}}) · Valida fino al {{scadenza_tessera}}' }
    ]
  },
  'promemoria-scadenza': {
    nome: 'Promemoria rinnovo tessera', categoria: 'soci',
    oggetto: 'Promemoria quota associativa {{anno_sociale}} – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '⏳ Promemoria rinnovo tessera {{anno_sociale}}' },
      { t: 'paragrafo', testo: 'Ti ricordiamo che la quota associativa {{anno_sociale}} di {{nominativo}} (tessera n. {{numero_tessera}}) risulta ancora da versare.' },
      { t: 'paragrafo', testo: 'Puoi versarla in contanti al prossimo incontro oppure con bonifico. Se hai già provveduto, ignora pure questo messaggio. Grazie!' }
    ]
  },
  'invito-operatore': {
    nome: 'Invito nuovo utente del gestionale', categoria: 'sistema',
    oggetto: 'Il tuo accesso al gestionale – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '🎭 Benvenuto nel gestionale di {{nome_aps}}' },
      { t: 'paragrafo', testo: 'Ciao {{nome}}, ti è stato creato un account con il ruolo «{{ruolo}}».' },
      { t: 'paragrafo', testo: 'Le tue mansioni: {{mansioni}}' },
      { t: 'riquadro', tono: 'info', testo: 'Cosa puoi fare nel gestionale:\n{{permessi}}' },
      { t: 'paragrafo', testo: 'Il tuo nome utente è questo indirizzo email: {{email}}. Per entrare scegli ora la tua password personale.' },
      { t: 'pulsante', testo: 'Scegli la tua password', url: '{{link}}' },
      { t: 'riquadro', tono: 'attenzione', testo: 'Il link vale 48 ore e si può usare una sola volta. Se è scaduto, chiedi un nuovo invito alla segreteria.' },
      // Pacchetto I1-ter (decisione del Presidente 29/12/2026): una sola riga, la legenda completa è nel gestionale
      { t: 'paragrafo', testo: 'Nel gestionale i colori di contatori ed etichette hanno sempre lo stesso significato: in ogni pagina l\'icona 🎨 in alto a destra ne mostra la legenda.' }
    ]
  },
  'ruolo-modificato': {
    nome: 'Ruolo o permessi cambiati', categoria: 'sistema',
    oggetto: 'I tuoi permessi nel gestionale sono cambiati – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '🔐 I tuoi permessi sono cambiati' },
      { t: 'paragrafo', testo: 'Ciao {{nome}}, il tuo ruolo nel gestionale di {{nome_aps}} ora è «{{ruolo}}».' },
      { t: 'paragrafo', testo: 'Le tue mansioni: {{mansioni}}' },
      { t: 'riquadro', tono: 'info', testo: 'Cosa puoi fare da adesso:\n{{permessi}}' },
      { t: 'pulsante', testo: 'Apri il gestionale', url: '{{link}}' }
    ]
  },
  'reset-password': {
    nome: 'Reimpostazione password', categoria: 'sistema',
    oggetto: 'Reimposta la password – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '🔑 Reimposta la password' },
      { t: 'paragrafo', testo: 'Ciao {{nome}}, abbiamo ricevuto una richiesta di reimpostazione della password del gestionale.' },
      { t: 'pulsante', testo: 'Scegli una nuova password', url: '{{link}}' },
      { t: 'riquadro', tono: 'attenzione', testo: 'Il link vale 30 minuti e si può usare una sola volta. Se non sei stato tu, ignora questa email: la password resta invariata.' }
    ]
  },
  // Pacchetto I2a: Area socio e registro pubblico
  'accesso-area-socio': {
    nome: 'Link per l\'Area socio', categoria: 'soci',
    oggetto: 'La tua Area socio – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '🎭 La tua Area socio' },
      { t: 'paragrafo', testo: 'Nell\'Area socio di {{nome_aps}} puoi seguire lo stato della domanda di ammissione e, dopo la delibera, la tessera.' },
      { t: 'pulsante', testo: 'Apri l\'Area socio', url: '{{link}}' },
      { t: 'riquadro', tono: 'info', testo: 'Il tuo nome utente è questo indirizzo email: {{email}}. Al primo accesso il pulsante ti chiede di scegliere una password: il link vale 7 giorni e si usa una volta sola. Se hai già la password, ti porta alla pagina di accesso.' },
      { t: 'paragrafo', testo: 'Se non hai fatto tu questa richiesta, ignora questa email.' }
    ]
  },
  // Pacchetto I2a-bis: email propria per il cambio password (prima partiva «La tua Area socio» anche per il reset)
  'reset-area-socio': { nome: 'Nuova password per l\'Area socio', categoria: 'soci', oggetto: 'Nuova password per l\'Area socio – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '🔑 Nuova password per l\'Area socio' },
      { t: 'paragrafo', testo: 'Abbiamo ricevuto una richiesta di nuova password per l\'Area socio di {{nome_aps}}, per l\'account {{email}}.' },
      { t: 'pulsante', testo: 'Scegli una nuova password', url: '{{link}}' },
      { t: 'riquadro', tono: 'attenzione', testo: 'Il link vale 30 minuti e si può usare una sola volta. Se non l\'hai chiesto tu, ignora questa email: la password attuale resta valida.' }
    ] },
  'scadenza-registro-pubblico': {
    nome: 'Registro pubblico in scadenza', categoria: 'sistema',
    oggetto: '🧾 Registro pubblico: righe in scadenza – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '🧾 Registro pubblico in scadenza' },
      { t: 'paragrafo', testo: 'Nel Registro 6.4 ci sono {{quante}} righe del sito pubblico e dell\'Area socio che compiono 12 mesi entro {{giorni}} giorni e non sono ancora state scaricate.' },
      { t: 'paragrafo', testo: 'Scarica il CSV del registro pubblico: dopo il download, alla scadenza, le righe si cancellano. Senza download si cancellano comunque 30 giorni dopo la scadenza.' },
      { t: 'pulsante', testo: 'Apri il Registro 6.4', url: '{{link}}' }
    ]
  }
};

/* ============================================================
   2. TABELLE D1 (create alla prima necessità, una volta per istanza)
   ============================================================ */

let tabellePronte = false;

export async function assicuraTabelleEmail(env) {
  if (tabellePronte) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS email_template (id INTEGER PRIMARY KEY AUTOINCREMENT, codice TEXT UNIQUE NOT NULL, nome TEXT NOT NULL, categoria TEXT DEFAULT 'generale', oggetto TEXT NOT NULL, blocchi_json TEXT NOT NULL, tipo TEXT DEFAULT 'libero', stato TEXT DEFAULT 'attivo', versione INTEGER DEFAULT 1, aggiornato_il TEXT DEFAULT (datetime('now')), aggiornato_da TEXT)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS email_template_storico (id INTEGER PRIMARY KEY AUTOINCREMENT, codice TEXT NOT NULL, versione INTEGER NOT NULL, oggetto TEXT NOT NULL, blocchi_json TEXT NOT NULL, salvato_il TEXT DEFAULT (datetime('now')), salvato_da TEXT)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS email_regole (id INTEGER PRIMARY KEY AUTOINCREMENT, ambito TEXT NOT NULL, evento TEXT NOT NULL, destinatario TEXT NOT NULL, indirizzi TEXT DEFAULT '', template_codice TEXT NOT NULL, attiva INTEGER DEFAULT 1, UNIQUE (ambito, evento, destinatario))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS email_invii (id INTEGER PRIMARY KEY AUTOINCREMENT, evento TEXT, ambito TEXT, template_codice TEXT, risposta_id INTEGER, socio_id INTEGER, destinatario TEXT, oggetto TEXT, esito TEXT, resend_id TEXT, errore TEXT, inviato_il TEXT DEFAULT (datetime('now')))"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_email_invii_data ON email_invii (inviato_il)"),
    ...Object.entries(TEMPLATE_SISTEMA).map(([codice, t]) =>
      env.DB.prepare("INSERT OR IGNORE INTO email_template (codice, nome, categoria, oggetto, blocchi_json, tipo, stato, versione, aggiornato_da) VALUES (?, ?, ?, ?, ?, 'sistema', 'attivo', 1, 'sistema')")
        .bind(codice, t.nome, t.categoria, t.oggetto, JSON.stringify(t.blocchi)))
  ]);
  // Colonna per_chi (aggiunta dopo la Fase 1): una sola volta, poi l'ALTER fallisce in silenzio perché la colonna esiste già
  try {
    await env.DB.prepare("ALTER TABLE email_template ADD COLUMN per_chi TEXT DEFAULT 'pubblico'").run();
    await env.DB.prepare("UPDATE email_template SET per_chi = 'segreteria' WHERE codice = 'avviso-segreteria-generico'").run();
  } catch (_) { /* colonna già presente */ }
  // Pacchetto I2a: l'avviso del registro pubblico è per la segreteria
  try { await env.DB.prepare("UPDATE email_template SET per_chi = 'segreteria' WHERE codice = 'scadenza-registro-pubblico' AND COALESCE(per_chi, '') != 'segreteria'").run(); } catch (_) {}
  // Testi di sistema aggiornati (motivazione del rigetto, promemoria quota): solo se il template non è mai stato modificato in 5.2
  try {
    await env.DB.batch(['ammissione-respinta', 'promemoria-scadenza', 'accesso-area-socio'].map(codice => { // I2a-bis: testo del primo accesso senza la riga sul reset
      const t = TEMPLATE_SISTEMA[codice];
      return env.DB.prepare("UPDATE email_template SET nome = ?, oggetto = ?, blocchi_json = ? WHERE codice = ? AND versione = 1 AND aggiornato_da = 'sistema'")
        .bind(t.nome, t.oggetto, JSON.stringify(t.blocchi), codice);
    }));
  } catch (err) { console.error('Aggiornamento testi di sistema non riuscito:', err); }
  tabellePronte = true;
}

/* ============================================================
   3. INVIO RESEND
   ============================================================ */

function elencoIndirizzi(...fonti) {
  for (const fonte of fonti) {
    const lista = String(fonte || '').split(/[,;\s]+/).map(x => x.trim().toLowerCase()).filter(x => EMAIL_OK.test(x));
    if (lista.length) return [...new Set(lista)].slice(0, 5);
  }
  return [];
}

// Invio con esito dettagliato: { ok, id, errore }
export async function inviaEmailDettagliato(env, { a, oggetto, html, rispondiA }) {
  if (!env.RESEND_API_KEY) return { ok: false, errore: 'RESEND_API_KEY mancante' };
  if (!a || !a.length) return { ok: false, errore: 'Nessun destinatario valido' };
  try {
    const corpo = { from: env.RESEND_FROM || 'Gestionale Cervelli in Affitto <onboarding@resend.dev>', to: a, subject: String(oggetto).slice(0, 180), html };
    if (rispondiA && EMAIL_OK.test(rispondiA)) corpo.reply_to = rispondiA;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo)
    });
    const testo = await res.text();
    if (!res.ok) { console.error('Resend: invio non riuscito', res.status, testo); return { ok: false, errore: `Resend ${res.status}: ${testo.slice(0, 300)}` }; }
    let id = null; try { id = JSON.parse(testo).id || null; } catch (_) {}
    return { ok: true, id };
  } catch (err) {
    console.error('Resend: errore di rete', err);
    return { ok: false, errore: 'Errore di rete: ' + String(err && err.message || err).slice(0, 200) };
  }
}

// Compatibilità con il codice esistente: restituisce true/false
export async function inviaEmail(env, dati) {
  return (await inviaEmailDettagliato(env, dati)).ok;
}

// Invio diretto di un template a un destinatario preciso (email personali: invito, cambio ruolo, reset password).
// Non passa dalle regole di 5.1; scrive comunque nel registro invii. Restituisce { ok, errore }.
export async function inviaTemplate(env, settings = {}, codice, destinatario, variabili = {}, evento = codice) {
  try {
    await assicuraTabelleEmail(env);
    const a = elencoIndirizzi(destinatario);
    const voce = { evento, ambito: 'sistema', template: codice, destinatario: a.join(', ') };
    const tpl = await caricaTemplate(env, codice);
    if (!tpl) { await registra(env, { ...voce, esito: 'errore', errore: 'Template inesistente: ' + codice }); return { ok: false, errore: 'Template inesistente: ' + codice }; }
    if (!a.length) { await registra(env, { ...voce, esito: 'saltata', errore: 'Nessun indirizzo email valido' }); return { ok: false, errore: 'Indirizzo email non valido' }; }
    const v = { nome_aps: NOME_APS(settings), campi: {}, righe: [], ...variabili };
    const oggetto = sostituisciVariabili(tpl.oggetto, v);
    const esito = await inviaEmailDettagliato(env, { a, oggetto, html: impaginaEmail(settings, tpl.blocchi, v), rispondiA: elencoIndirizzi(env.EMAIL_NOTIFICHE, settings.email_contatto)[0] });
    await registra(env, { ...voce, oggetto, esito: esito.ok ? 'inviata' : 'errore', resend_id: esito.id, errore: esito.errore });
    return esito;
  } catch (err) {
    console.error('Invio template non riuscito:', codice, err);
    return { ok: false, errore: String(err && err.message || err) };
  }
}

/* ============================================================
   4. IMPAGINAZIONE A BLOCCHI (usata anche dall'anteprima di 5.2)
   ============================================================ */

function coloreValido(c, riserva) { return /^#[0-9a-f]{6}$/i.test(c || '') ? c : riserva; }

function tabellaRiepilogo(righe) {
  const valide = (righe || []).filter(r => r && r[1] !== undefined && r[1] !== null && String(r[1]).trim() !== '').slice(0, 60);
  if (!valide.length) return '';
  return `<table style="width:100%;border-collapse:collapse;margin:8px 0 16px;">${valide.map(([k, v]) =>
    `<tr><td style="padding:6px 8px;border-bottom:1px solid #f0f0f2;color:#71717a;width:40%;vertical-align:top;">${esc(k)}</td><td style="padding:6px 8px;border-bottom:1px solid #f0f0f2;font-weight:bold;">${esc(v)}</td></tr>`).join('')}</table>`;
}

// Sostituisce {{variabile}} e {{campo:chiave}}; le variabili sconosciute diventano vuote
export function sostituisciVariabili(testo, variabili) {
  return String(testo ?? '').replace(/\{\{\s*([a-z_]+(?::[a-zA-Z0-9_\-]+)?)\s*\}\}/g, (_, nome) => {
    if (nome.startsWith('campo:')) { const v = (variabili.campi || {})[nome.slice(6)]; return v == null ? '' : String(v); }
    const v = variabili[nome];
    return v == null || typeof v === 'object' ? '' : String(v);
  });
}

function paragrafoHtml(testo, variabili) {
  // {{riepilogo}} dentro un paragrafo diventa la tabella; il resto è testo protetto
  return String(testo ?? '').split(/\{\{\s*riepilogo\s*\}\}/).map(p => {
    const t = esc(sostituisciVariabili(p, variabili)).replace(/\n/g, '<br>');
    return t.trim() ? `<p style="margin:0 0 12px;">${t}</p>` : '';
  }).join(tabellaRiepilogo(variabili.righe));
}

export function impaginaEmail(settingsTema, blocchi, variabili) {
  // Le email non dipendono dal tema di chi lavora: valori salvati in 6.2, tavolozza del tema chiaro (sfondo bianco).
  // Pacchetto H: impaginazione a tabelle (la reggono anche Outlook e le app di posta del cellulare), logo centrato
  // su una fascia nel colore del brand, titoli nel colore del brand, piè di pagina con social, contatti e privacy.
  const settings = (settingsTema && settingsTema._base) || settingsTema || {};
  const colore = coloreValido(settings.chiaro_colore_primario, coloreValido(settings.colore_primario, '#6B21A8'));
  const suColore = testoSu(colore), coloreTesto = leggibileSu(colore, '#ffffff');
  const nomeAps = esc(NOME_APS(settings));
  const payoff = esc(settings.payoff_aps || '');
  const toni = { info: ['#eff6ff', '#1e40af', '#bfdbfe'], ok: ['#f0fdf4', '#166534', '#bbf7d0'], attenzione: ['#fffbeb', '#92400e', '#fde68a'] };
  const font = "Arial,Helvetica,sans-serif";
  let anteprima = '';
  const corpo = (Array.isArray(blocchi) ? blocchi : []).map(b => {
    switch (b && b.t) {
      case 'titolo': { const t = esc(sostituisciVariabili(b.testo, variabili)); return t.trim() ? `<h1 style="margin:0 0 14px;font-family:${font};font-size:21px;line-height:1.3;color:${coloreTesto};">${t}</h1>` : ''; }
      case 'paragrafo': {
        if (!anteprima) anteprima = sostituisciVariabili(String(b.testo || '').replace(/\{\{\s*riepilogo\s*\}\}/g, ''), variabili).trim();
        return paragrafoHtml(b.testo, variabili);
      }
      case 'riepilogo': return tabellaRiepilogo(variabili.righe);
      case 'pulsante': {
        const url = sostituisciVariabili(b.url, variabili).trim();
        if (!/^https?:\/\//i.test(url)) return ''; // senza link valido il pulsante non compare
        return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 18px;"><tr><td style="border-radius:8px;background:${colore};">
          <a href="${esc(url)}" style="display:inline-block;padding:12px 22px;font-family:${font};font-size:15px;font-weight:bold;color:${suColore};text-decoration:none;border-radius:8px;">${esc(sostituisciVariabili(b.testo, variabili) || 'Apri')}</a></td></tr></table>`;
      }
      case 'riquadro': {
        const [sf, tx, bd] = toni[b.tono] || toni.info;
        const t = esc(sostituisciVariabili(b.testo, variabili)).replace(/\n/g, '<br>');
        return t.trim() ? `<div style="background:${sf};color:${tx};border:1px solid ${bd};border-left:4px solid ${tx};border-radius:8px;padding:12px 14px;margin:0 0 16px;">${t}</div>` : '';
      }
      case 'separatore': return '<hr style="border:none;border-top:1px solid #e4e4e7;margin:18px 0;">';
      default: return '';
    }
  }).join('\n');
  const logo = /^https:\/\//i.test(settings.logo_url || '')
    ? `<img src="${esc(settings.logo_url)}" alt="${nomeAps}" height="64" style="display:block;margin:0 auto 8px;height:64px;width:auto;max-width:240px;border:0;outline:none;">`
    : '';
  const dominio = String(settings.dominio_ufficiale || '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  const sito = /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(dominio) ? 'https://' + dominio : '';
  const email = EMAIL_OK.test(settings.email_contatto || '') ? settings.email_contatto : '';
  const contatti = [
    email ? `<a href="mailto:${esc(email)}" style="color:#3f3f46;text-decoration:underline;">${esc(email)}</a>` : '',
    sito ? `<a href="${sito}" style="color:#3f3f46;text-decoration:underline;">${esc(dominio)}</a>` : ''
  ].filter(Boolean).join(' &nbsp;·&nbsp; ');
  // Pacchetto H-bis: l'informativa sta sul gestionale (le pagine pubbliche sono lì), non sul sito principale
  const gestionale = String(settings.indirizzo_gestionale || '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  const basePubblica = /^[a-z0-9.-]+\.[a-z]{2,}(:\d+)?$/i.test(gestionale) ? 'https://' + gestionale : sito;
  const privacy = basePubblica ? `<a href="${basePubblica}/privacy" style="color:#52525b;text-decoration:underline;">Informativa privacy</a>` : 'Informativa privacy';
  const altriDati = rigaDati(settings, 'email', ' &nbsp;·&nbsp; ');
  // Testo di anteprima (quello che la casella mostra accanto all'oggetto): primo paragrafo, nascosto nel corpo
  const pre = esc(anteprima.replace(/\s+/g, ' ').slice(0, 140));
  return `<!DOCTYPE html><html lang="it"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${nomeAps}</title></head>
<body style="margin:0;padding:0;background:#f4f4f5;">
  ${pre ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f4f4f5;font-size:1px;line-height:1px;">${pre}</div>` : ''}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f4f5;">
    <tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;background:#ffffff;border:1px solid #e4e4e7;border-radius:14px;overflow:hidden;">
        <tr><td style="height:6px;line-height:6px;font-size:0;background:${colore};">&nbsp;</td></tr>
        <tr><td align="center" style="padding:22px 24px 16px;border-bottom:1px solid #f0f0f2;font-family:${font};">
          ${logo}
          <div style="font-size:18px;font-weight:bold;color:${coloreTesto};letter-spacing:0.2px;">${nomeAps}</div>
          ${payoff ? `<div style="font-size:12px;color:#71717a;margin-top:3px;text-transform:uppercase;letter-spacing:1.2px;">${payoff}</div>` : ''}
        </td></tr>
        <tr><td style="padding:26px 28px 14px;font-family:${font};font-size:15px;line-height:1.65;color:#18181b;">${corpo}</td></tr>
        <tr><td align="center" style="padding:18px 24px 22px;background:#fafafa;border-top:1px solid #f0f0f2;font-family:${font};font-size:12px;line-height:1.6;color:#52525b;">
          ${socialEmailHtml(settings, coloreTesto)}
          ${contatti ? `<div style="margin:0 0 8px;">${contatti}</div>` : ''}
          ${altriDati ? `<div style="margin:0 0 8px;">${altriDati}</div>` : ''}
          <div>Messaggio automatico inviato dal gestionale di ${nomeAps}. I dati sono trattati secondo l'${privacy} (Reg. UE 2016/679).</div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

/* ============================================================
   5. EVENTI
   ============================================================ */

async function caricaTemplate(env, codice) {
  const r = await env.DB.prepare("SELECT codice, oggetto, blocchi_json, stato FROM email_template WHERE codice = ?").bind(codice).first();
  if (!r) return null;
  let blocchi = []; try { blocchi = JSON.parse(r.blocchi_json); } catch (_) {}
  return { codice: r.codice, oggetto: r.oggetto, blocchi, attivo: r.stato === 'attivo' };
}

async function registra(env, voce) {
  try {
    await env.DB.prepare("INSERT INTO email_invii (evento, ambito, template_codice, risposta_id, socio_id, destinatario, oggetto, esito, resend_id, errore) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(voce.evento || null, voce.ambito || null, voce.template || null, voce.risposta_id || null, voce.socio_id || null,
        (voce.destinatario || '').slice(0, 500), (voce.oggetto || '').slice(0, 200), voce.esito, voce.resend_id || null, (voce.errore || '').slice(0, 500) || null).run();
  } catch (err) { console.error('Registro invii non scritto:', err); }
}

export function regoleDiRiserva(evento, ambito, imp) {
  // Usate solo se per quell'ambito/evento non è configurata nessuna regola: nessun avviso va perso.
  if (evento !== 'invio_ricevuto') return [];
  const regole = [{ destinatario: 'segreteria', template_codice: 'avviso-segreteria-generico', indirizzi: '' }];
  if (imp.ricevuta === true) regole.push({ destinatario: 'compilante', template_codice: ambito === 'iscrizione' ? 'ricevuta-domanda-socio' : 'ricevuta-generica', indirizzi: '' });
  return regole;
}

// Regole salvate per un ambito/evento (usate da 5.1). Restituisce null se non ne è mai stata salvata nessuna.
export async function leggiRegole(env, ambito, evento) {
  await assicuraTabelleEmail(env);
  const r = await env.DB.prepare("SELECT destinatario, indirizzi, template_codice, attiva FROM email_regole WHERE ambito = ? AND evento = ?").bind(ambito, evento).all();
  return (r.results || []).length ? r.results : null;
}

// Sostituisce tutte le regole di un ambito/evento (anche quelle spente restano scritte: così la scelta fatta in 5.1 è rispettata)
export async function salvaRegole(env, ambito, evento, righe) {
  await assicuraTabelleEmail(env);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM email_regole WHERE ambito = ? AND evento = ?").bind(ambito, evento),
    ...righe.filter(r => DESTINATARI_EMAIL[r.destinatario] && r.template_codice).map(r =>
      env.DB.prepare("INSERT INTO email_regole (ambito, evento, destinatario, indirizzi, template_codice, attiva) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(ambito, evento, r.destinatario, String(r.indirizzi || '').slice(0, 300), String(r.template_codice).slice(0, 60), r.attiva ? 1 : 0))
  ]);
}

/**
 * Punto unico di invio per tutte le aree.
 * opz = {
 *   evento: chiave di EVENTI_EMAIL, ambito: slug del modulo oppure 'sistema',
 *   imp: impostazioni del modulo (emailNotifica, ricevuta, messaggioConferma),
 *   contesto: { nome, cognome, nominativo, email, email_tutore, titolo_modulo, link_gestionale, numero_tessera, quota,
 *               metodo_pagamento, data_delibera, scadenza_tessera, link, campi: {chiave: valore} },
 *   righe: [[etichetta, valore, riservato?]]  (riservato=true → solo verso la segreteria),
 *   risposta_id, socio_id
 * }
 * Restituisce il numero di email inviate. Non lancia mai errori.
 */
export async function inviaEvento(env, settings = {}, opz = {}) {
  let inviate = 0;
  try {
    await assicuraTabelleEmail(env);
    const evento = opz.evento, ambito = opz.ambito || 'sistema', imp = opz.imp || {}, ctx = opz.contesto || {};
    const res = await env.DB.prepare("SELECT destinatario, indirizzi, template_codice FROM email_regole WHERE ambito = ? AND evento = ? AND attiva = 1").bind(ambito, evento).all();
    const configurate = await env.DB.prepare("SELECT COUNT(*) AS n FROM email_regole WHERE ambito = ? AND evento = ?").bind(ambito, evento).first();
    // Se esistono regole (anche tutte spente) si rispetta la scelta fatta in 5.1; altrimenti si usano quelle di riserva
    const regole = (configurate && configurate.n > 0) ? (res.results || []) : regoleDiRiserva(evento, ambito, imp);

    const segreteria = elencoIndirizzi(imp.emailNotifica, env.EMAIL_NOTIFICHE, settings.email_contatto);
    const nominativo = ctx.nominativo || [ctx.nome, ctx.cognome].filter(Boolean).join(' ');
    const base = {
      nome_aps: NOME_APS(settings), nome: ctx.nome || '', cognome: ctx.cognome || '', nominativo, email: ctx.email || '',
      titolo_modulo: ctx.titolo_modulo || '', data_invio: new Date().toLocaleString('it-IT', { timeZone: 'Europe/Rome' }),
      messaggio_conferma: String(imp.messaggioConferma || 'Grazie! La tua richiesta è stata ricevuta da {nome_aps}: ti contatteremo ai recapiti indicati.').replace(/\{nome_aps\}/g, NOME_APS(settings)),
      numero_tessera: ctx.numero_tessera || '', quota: ctx.quota || '', metodo_pagamento: ctx.metodo_pagamento || '',
      data_delibera: ctx.data_delibera || '', scadenza_tessera: ctx.scadenza_tessera || '', link: ctx.link || '', campi: ctx.campi || {},
      motivazione: ctx.motivazione || '', anno_sociale: ctx.anno_sociale || ''
    };

    for (const regola of regole) {
      const versoSegreteria = regola.destinatario === 'segreteria' || regola.destinatario === 'indirizzi';
      const a = regola.destinatario === 'segreteria' ? segreteria
        : regola.destinatario === 'indirizzi' ? elencoIndirizzi(regola.indirizzi)
        : regola.destinatario === 'tutore' ? elencoIndirizzi(ctx.email_tutore || ctx.email)
        : elencoIndirizzi(ctx.email);
      const voce = { evento, ambito, template: regola.template_codice, risposta_id: opz.risposta_id, socio_id: opz.socio_id, destinatario: a.join(', ') };
      const tpl = await caricaTemplate(env, regola.template_codice);
      if (!tpl) { await registra(env, { ...voce, esito: 'errore', errore: 'Template inesistente: ' + regola.template_codice }); continue; }
      if (!tpl.attivo) { await registra(env, { ...voce, esito: 'saltata', errore: 'Template disattivato' }); continue; }
      if (!a.length) { await registra(env, { ...voce, esito: 'saltata', errore: 'Nessun indirizzo email valido' }); continue; }
      const variabili = {
        ...base,
        link_gestionale: versoSegreteria ? (ctx.link_gestionale || '') : '',
        righe: (opz.righe || []).filter(r => versoSegreteria || !r[2])
      };
      const oggetto = sostituisciVariabili(tpl.oggetto, variabili);
      const esito = await inviaEmailDettagliato(env, {
        a, oggetto, html: impaginaEmail(settings, tpl.blocchi, variabili),
        rispondiA: versoSegreteria ? ctx.email : segreteria[0]
      });
      await registra(env, { ...voce, oggetto, esito: esito.ok ? 'inviata' : 'errore', resend_id: esito.id, errore: esito.errore });
      if (esito.ok) inviate++;
    }
  } catch (err) {
    console.error('Motore email: evento non gestito', opz && opz.evento, err);
  }
  return inviate;
}

/* ============================================================
   5b. EVENTI DELLA VITA ASSOCIATIVA (1.1 delibera, 1.5 rinnovo)
   Partono solo se attivati in 5.1 → «Domanda di ammissione a socio» → Email automatiche.
   Per i minori l'email va al genitore/tutore. Mai bloccanti: un errore finisce nel registro invii.
   ============================================================ */
const dataItBreve = (iso) => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || ''); };
const euro = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(n) ? '' : n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' }); };
const METODI = { contanti: 'Contanti', bonifico: 'Bonifico', pos: 'POS' };

// Vero se in 5.1 c'è almeno una regola accesa per questo evento di sistema (serve a 1.5 per avvisare prima di inviare)
export async function eventoSistemaAttivo(env, evento) {
  try {
    await assicuraTabelleEmail(env);
    const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM email_regole WHERE ambito = 'sistema' AND evento = ? AND attiva = 1").bind(evento).first();
    return !!(r && r.n > 0);
  } catch (_) { return false; }
}

export async function emailEventoSocio(env, settings = {}, evento, socioId, dati = {}) {
  try {
    const s = await env.DB.prepare('SELECT * FROM soci WHERE id = ?').bind(socioId).first();
    if (!s) return 0;
    let emailTutore = '';
    if (Number(s.is_minore) === 1 && s.tutore_id) {
      const t = await env.DB.prepare('SELECT email FROM tutori WHERE id = ?').bind(s.tutore_id).first().catch(() => null);
      emailTutore = (t && t.email) || '';
    }
    // Pacchetto H: anno sociale APS (2026 = 2026/27, scade il 31/10/2027). 1.5 passa già l'anno sociale; dalla delibera si calcola.
    const mese = meseInizio(settings._base || settings);
    const anno = parseInt(dati.anno, 10) || annoSocialeDa(String(dati.data_delibera || s.data_delibera || '').slice(0, 10), mese) || annoSocialeCorrente(mese);
    return await inviaEvento(env, settings, {
      evento, ambito: 'sistema', socio_id: String(socioId),
      contesto: {
        nome: s.nome || '', cognome: s.cognome || '', email: emailTutore || s.email || '', email_tutore: emailTutore,
        numero_tessera: dati.numero_tessera || s.numero_tessera_aps || '',
        quota: euro(dati.quota), metodo_pagamento: METODI[String(dati.metodo || '').toLowerCase()] || dati.metodo || '',
        data_delibera: dataItBreve(dati.data_delibera || s.data_delibera), scadenza_tessera: scadenzaAnno(anno, mese),
        motivazione: dati.motivazione || '', anno_sociale: etichettaAnno(anno, mese)
      }
    });
  } catch (err) {
    console.error('Email evento socio non inviata:', evento, err);
    return 0;
  }
}

/* ============================================================
   6. COMPATIBILITÀ (chiamata oggi da modulo-pubblico.js e wizard-iscrizione.js)
   ============================================================ */

function ambitoDaLink(link) {
  const s = String(link || '');
  const m = s.match(/[?&]risposte=([^&#]+)/);
  if (m) return decodeURIComponent(m[1]);
  if (/view=1-1\b/.test(s)) return 'iscrizione';
  return 'sistema';
}

/**
 * dati: { titolo, imp, nominativo, emailMittente, righe, link, ambito?, testoRicevuta? (non più usato: il testo sta nel template) }
 */
export async function notificaInvio(env, settings = {}, dati = {}) {
  const nominativo = dati.nominativo || '';
  const [nome, ...resto] = nominativo.split(' ');
  return inviaEvento(env, settings, {
    evento: 'invio_ricevuto',
    ambito: dati.ambito || ambitoDaLink(dati.link),
    imp: dati.imp || {},
    contesto: { nome, cognome: resto.join(' '), nominativo, email: String(dati.emailMittente || '').trim(), titolo_modulo: dati.titolo || 'Modulo', link_gestionale: dati.link || '' },
    righe: dati.righe || []
  });
}