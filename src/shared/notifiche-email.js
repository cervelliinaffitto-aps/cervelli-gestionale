// src/shared/notifiche-email.js
// MOTORE EMAIL del gestionale (Progetto tecnico 08/12/2026, Fase 1).
// - Nessun testo di email è scritto qui: oggetti e contenuti stanno nella tabella D1 `email_template` (gestiti da 5.2).
// - Quale template parte, per quale evento e verso chi, sta in `email_regole` (scheda "Email automatiche" di 5.1).
// - Ogni tentativo di invio viene scritto in `email_invii` (registro: nessuna cancellazione automatica).
// - Secret usati: RESEND_API_KEY e RESEND_FROM. Facoltativo: EMAIL_NOTIFICHE (indirizzo di riserva della segreteria).
// - Un errore di invio non blocca MAI il salvataggio della domanda o della risposta.

// PACCHETTO R2 (01/01/2027): diviso in tre file. Qui restano tabelle, invio, regole ed eventi.
//   notifiche-email-cataloghi.js (eventi, variabili, testi di sistema) · notifiche-email-impagina.js (impaginazione).
//   Tutti gli altri file continuano a importare SOLO da qui: i nomi delle due parti sono ripubblicati sotto.

import { meseInizio, annoSocialeDa, annoSocialeCorrente, etichettaAnno, scadenzaAnno } from "./anno-sociale.js";
import { DESTINATARI_EMAIL, TEMPLATE_SISTEMA } from "./notifiche-email-cataloghi.js";
import { impaginaEmail, sostituisciVariabili, EMAIL_OK, NOME_APS } from "./notifiche-email-impagina.js";

// Ripubblicati: chi importa da notifiche-email.js trova gli stessi nomi di prima
export {
  EVENTI_EMAIL, DESTINATARI_EMAIL, VARIABILI_EMAIL, PER_CHI, perChiDi,
  EVENTI_DA_MODULO, EVENTI_VITA_ASSOCIATIVA, BLOCCHI_EMAIL, TEMPLATE_SISTEMA
} from "./notifiche-email-cataloghi.js";
export { sostituisciVariabili, impaginaEmail } from "./notifiche-email-impagina.js";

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