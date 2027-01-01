// src/area1-soci/1-1-azioni.js
// PACCHETTO I1 (28/12/2026) — Operazioni sulle domande e sui soci (pagine 1.1 e 1.2).
// - Spostate da index.js senza modifiche di logica: delibera di ammissione e di non accoglimento, regole di tessere
//   e quote, modifica dei dati del candidato, annullamento della delibera, eliminazione definitiva.
//   Novità: con l'eliminazione definitiva si cancellano anche i documenti riservati del socio (shared/allegati.js).
// - NUOVA: domanda cartacea (/admin/domanda-cartacea). La segreteria registra una domanda arrivata su carta,
//   con le stesse regole della domanda online, la casella obbligatoria «modulo originale firmato acquisito agli atti»
//   e, se c'è, la scansione firmata (documento riservato su R2, tipo «domanda_firmata»).
// - loadDomandeView: lettura dei dati della pagina 1.1 (prima era dentro index.js).
// I permessi (6.1) e il Registro attività (6.4) restano nel punto unico di controllo di index.js.

import { registraQuotaDaDelibera } from './1-5-tessere-quote.js';
import { ensureConsensiTable } from './1-4-registro-minori.js';
import { renderDomandeView } from './1-1-domande.js';
import { avvisoDomandeNuove } from './1-1-avviso-nuove.js'; // Pacchetto I2a-bis
import { emailEventoSocio } from '../shared/notifiche-email.js';
import { caricaImpostazioni } from '../shared/impostazioni.js';
import { getAdminUserFromSession } from '../shared/accesso-admin.js';
import { puo } from '../shared/sicurezza-accessi.js';
import { inserisciAdattivo, assicuraColonneSoci, etaDa } from '../shared/soci-db.js';
import { salvaAllegato, eliminaAllegatiSocio, contaAllegati, riconosciFormato, MAX_BYTE } from '../shared/allegati.js';
import { caricaSchemaModulo, SCHEMA_ISCRIZIONE_DEFAULT, etichetteCampi, valoreLeggibile } from '../area5-builder/5-1-form-builder.js';
import { conDocumenti, registraConsensi } from '../area6-sistema/6-6-dati-legali.js';
// Pacchetto I1-ter: domande aggiunte in 5.1 anche sul cartaceo, modulo vuoto da stampare
import { campiExtraIscrizione, paginaModuloVuoto, sezioniIscrizione } from './1-1-cartacea.js';
// Pacchetto I1-quater: descrizioni delle opzioni («Altro») anche sul cartaceo
import { leggiDettagli, chiaveBase } from '../shared/opzioni-dettaglio.js';
import { leggiRisposte, riassuntoRisposte } from '../public-forms/modulo-pubblico.js';

// Campi di consenso del modulo «iscrizione» (5.1 + documenti in vigore di 6.6): gli stessi della domanda online
export async function consensiIscrizione(env) {
  let schema = null;
  try { schema = await conDocumenti(env, (await caricaSchemaModulo(env, 'iscrizione')).schema, 'iscrizione'); } catch (e) { console.error('Modulo iscrizione non leggibile:', e); }
  const campi = [];
  ((schema && schema.passi) || []).forEach(p => (p.campi || []).forEach(c => {
    if (!c || !c.chiave) return;
    if (!(c.documento || /^consenso_|^doc_/.test(c.chiave))) return;
    if (c.tipo !== 'conferma' && c.tipo !== 'scelta_singola') return;
    campi.push({
      chiave: c.chiave, etichetta: c.etichetta || c.chiave, etichettaMinore: c.etichettaMinore || '', tipo: c.tipo,
      obbligatorio: !!c.obbligatorio, visibile: c.visibile || 'sempre',
      opzioni: (c.opzioni || []).map(o => ({ valore: o.valore, etichetta: o.etichetta })),
      documento: c.documento ? `${c.documento.titolo} v${c.documento.versione}` : ''
    });
  }));
  // Pacchetto I1-ter: anche le domande aggiunte in 5.1 (non di sistema), per il cartaceo e il modulo vuoto
  // Pacchetto I1-quater: le sezioni nell'ordine del modulo online, per la finestra cartacea e il foglio stampato
  return { schema, campi, extra: campiExtraIscrizione(schema, campi.map(c => c.chiave)), sezioni: sezioniIscrizione(schema || SCHEMA_ISCRIZIONE_DEFAULT, campi) };
}

// Pacchetto I1-quinquies: le risposte alle domande aggiunte in 5.1 (con «Altro: …» e descrizioni) entrano nel fascicolo.
// Si leggono da moduli_risposte (socio_id); per le domande più vecchie, dal riepilogo scritto nelle note interne.
async function aggiungiRisposteModulo(env, lista, schema, nomeAps) {
  if (!lista.length) return;
  const perSocio = new Map();
  try {
    const ids = lista.map(s => Number(s.id)).filter(n => Number.isInteger(n) && n > 0);
    for (let i = 0; i < ids.length; i += 90) { // D1: massimo 100 parametri per query
      const blocco = ids.slice(i, i + 90);
      const r = await env.DB.prepare(`SELECT socio_id, dati_json FROM moduli_risposte WHERE slug = 'iscrizione' AND socio_id IN (${blocco.map(() => '?').join(',')}) ORDER BY id ASC`).bind(...blocco).all();
      (r.results || []).forEach(x => { let d = {}; try { d = JSON.parse(x.dati_json) || {}; } catch (_) {} perSocio.set(String(x.socio_id), d); }); // vale l'ultima risposta
    }
  } catch (e) { console.warn('Risposte del modulo non leggibili:', e); }
  const campiSchema = schema ? etichetteCampi(schema) : [];
  lista.forEach(s => {
    const d = perSocio.get(String(s.id));
    if (d) {
      s._risposte = campiSchema.filter(c => d[c.chiave] !== undefined && d[c.chiave] !== '')
        .map(c => [String(c.etichetta || c.chiave).replace(/\{nome_aps\}/g, nomeAps).slice(0, 120), valoreLeggibile(c, d[c.chiave], d)]);
      // risposte a domande poi tolte da 5.1: si mostrano comunque, con la chiave
      const note = new Set(campiSchema.map(c => c.chiave));
      // Pacchetto R1-bis: chiave resa leggibile («extra_come_ci_hai_conosciuto» → «Come ci hai conosciuto»)
      const leggibile = (k) => { const t = String(k).replace(/^extra_/, '').replace(/_+/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1); };
      const valore = (v) => String(v).replace(/_\d+$/, '').replace(/_+/g, ' ');
      Object.keys(d).forEach(k => { if (!note.has(k) && !note.has(chiaveBase(k)) && k !== 'socio_id') s._risposte.push([`${leggibile(k)} (domanda non più nel modulo 5.1)`, Array.isArray(d[k]) ? d[k].map(valore).join(', ') : valore(d[k])]); });
    } else {
      const m = String(s.note_interne || '').match(/Risposte aggiuntive: (.+)$/);
      if (m) s._risposte = [['Risposte aggiuntive', m[1]]];
    }
  });
}

const extraCampi = (schema, campi) => campiExtraIscrizione(schema, campi.map(c => c.chiave));
const visibilePer = (v, percorso) => !v || v === 'sempre' || (percorso === 'minorenne' ? v === 'minore' : v === 'adulto');

export async function loadDomandeView(env, settings, url, user) {
  await assicuraColonneSoci(env);
  let listaDomande = [];
    try {
      const res = await env.DB.prepare(`
        SELECT s.*, 
               t.nome as tutore_nome, 
               t.cognome as tutore_cognome, 
               t.telefono as tutore_telefono,
               t.email as tutore_email,
               t.codice_fiscale as tutore_codice_fiscale
        FROM soci s 
        LEFT JOIN tutori t ON s.tutore_id = t.id 
        WHERE s.stato_richiesta = 'in_attesa' OR s.stato_richiesta IS NULL
        ORDER BY s.id DESC
      `).all();
      listaDomande = res.results || [];
    } catch (errQuery) {
      console.warn("Query con JOIN tutori non riuscita, fallback a query semplice:", errQuery);
      try {
        const resSemplice = await env.DB.prepare("SELECT * FROM soci ORDER BY id DESC").all();
        listaDomande = (resSemplice.results || []).filter(s => s.stato_richiesta !== 'approvato' && s.stato_richiesta !== 'respinto');
      } catch (errFallback) {
        console.error("Errore lettura soci da D1:", errFallback);
        listaDomande = [];
      }
    }
    // Domande non accolte: restano visibili in 1.1 (ricorso all'Assemblea entro 60 giorni) e si possono riaprire
    let nonAccolte = [];
    try {
      const rr = await env.DB.prepare("SELECT * FROM soci WHERE stato_richiesta = 'respinto' ORDER BY data_delibera DESC, id DESC").all();
      nonAccolte = rr.results || [];
    } catch (_) {}
  const conteggi = await contaAllegati(env, ['domanda_firmata']);
  const { schema, campi, extra, sezioni } = await consensiIscrizione(env);
  await aggiungiRisposteModulo(env, listaDomande, schema, (settings && settings.nome_aps) || 'APS');
  return renderDomandeView(listaDomande, settings, url.searchParams.get('msg') || '', nonAccolte, {
    conteggi, consensi: campi, extra, sezioni, errore: url.searchParams.get('error') || '',
    puoModificare: puo(user, '1-1', 'm'), puoEliminare: puo(user, '1-1', 'e')
  }) + avvisoDomandeNuove(listaDomande.map(s => s.id), settings); // Pacchetto I2a-bis: avviso delle domande nuove
}

// Restituisce null se la richiesta non riguarda queste operazioni
export async function gestisciAzioniSoci(request, env, ctx, url) {
    if (url.pathname === '/admin/domanda-cartacea' && request.method === 'POST') return domandaCartacea(request, env, url);
    // Pacchetto I1-ter: modulo cartaceo vuoto, generato dallo schema 5.1 e dai documenti di 6.6 (permesso: vedere 1.1)
    if (url.pathname === '/admin/modulo-cartaceo-vuoto' && request.method === 'GET') {
      const settings = await caricaImpostazioni(env);
      const { campi, extra, sezioni } = await consensiIscrizione(env);
      return new Response(paginaModuloVuoto({ settings, consensi: campi, extra, sezioni }), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
    }

    // Gestione Delibera e Approvazione Socio POST (Sezione 1.1)
    if (url.pathname === '/admin/approva-socio' && request.method === 'POST') {
      const user = await getAdminUserFromSession(request, env);
      if (!user) {
        return Response.redirect(`${url.origin}/admin/login`, 302);
      }

      try {
        const formData = await request.formData();
        const socioId = (formData.get('socio_id') || '').toString().trim();
        const dataDelibera = (formData.get('data_delibera') || '').toString().trim();
        const numeroVerbale = (formData.get('numero_verbale') || '').toString().trim();
        let numeroTessera = (formData.get('numero_tessera') || '').toString().trim();

        if (!socioId || !dataDelibera || !numeroVerbale) {
          return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent('Dati delibera incompleti: Verbale e Data sono obbligatori.'), 302);
        }

        if (!numeroTessera) {
          const anno = new Date(dataDelibera).getFullYear() || new Date().getFullYear();
          numeroTessera = `APS-${anno}-${String(socioId).slice(-4).padStart(4, '0')}`;
        }

        await env.DB.prepare(`
          UPDATE soci 
          SET 
            stato_richiesta = 'approvato',
            data_delibera = ?,
            numero_verbale = ?,
            numero_tessera_aps = ?,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).bind(dataDelibera, numeroVerbale, numeroTessera, socioId).run();
        // Registrazione quota incassata in delibera (Sezione 1.5)
        await registraQuotaDaDelibera(env, socioId, formData);
        // Incremento automatico del prossimo numero tessera salvato in D1
        try {
          const sCurr = await caricaImpostazioni(env);
          const pNum = parseInt(sCurr.tessera_prossimo_num || "1", 10);
          await env.DB.prepare(
            "INSERT INTO impostazioni_gestionale (chiave, valore) VALUES ('tessera_prossimo_num', ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore"
          ).bind(String(pNum + 1)).run();
        } catch (eInc) {
          console.warn("Avviso incremento progressivo tessera:", eInc);
        }

        // Email «Ammissione approvata» (solo se attivata in 5.1 → Email automatiche); non blocca mai la delibera
        await emailEventoSocio(env, await caricaImpostazioni(env), 'domanda_approvata', socioId, {
          numero_tessera: numeroTessera, data_delibera: dataDelibera,
          quota: formData.get('quota_versata'), metodo: formData.get('metodo_pagamento')
        });

        return Response.redirect(`${url.origin}/admin?view=1-1&msg=approvazione_ok`, 302);
      } catch (err) {
        console.error("Errore approvazione delibera socio:", err);
        return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent('Errore delibera: ' + err.message), 302);
      }
    }
    // Delibera di NON accoglimento (Sezione 1.1, art. 23 c. 2 D.Lgs. 117/2017: delibera motivata e comunicata)
    if (url.pathname === '/admin/respingi-socio' && request.method === 'POST') {
      const user = await getAdminUserFromSession(request, env);
      if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
      try {
        const formData = await request.formData();
        const g = (k) => (formData.get(k) || '').toString().trim();
        const socioId = g('socio_id'), dataDelibera = g('data_delibera'), numeroVerbale = g('numero_verbale'), motivazione = g('motivazione').slice(0, 1000);
        if (!socioId || !dataDelibera || !numeroVerbale || !motivazione) {
          return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent('Per non accogliere una domanda servono data, numero verbale e motivazione.'), 302);
        }
        // Colonna aggiunta alla prima necessità: se esiste già l'ALTER fallisce in silenzio
        try { await env.DB.prepare("ALTER TABLE soci ADD COLUMN motivazione_rigetto TEXT").run(); } catch (_) {}
        await env.DB.prepare(`
          UPDATE soci SET stato_richiesta = 'respinto', data_delibera = ?, numero_verbale = ?, motivazione_rigetto = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).bind(dataDelibera, numeroVerbale, motivazione, socioId).run();
        // Email «Ammissione non accolta» (solo se attivata in 5.1 → Email automatiche); non blocca mai la delibera
        await emailEventoSocio(env, await caricaImpostazioni(env), 'domanda_respinta', socioId, { data_delibera: dataDelibera, motivazione });
        return Response.redirect(`${url.origin}/admin?view=1-1&msg=respinta_ok`, 302);
      } catch (err) {
        console.error("Errore delibera di non accoglimento:", err);
        return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent('Errore delibera: ' + err.message), 302);
      }
    }

    // Gestione Regole Tessere e Quote POST (Sezione 1.1)
    if (url.pathname === '/admin/salva-regole-soci' && request.method === 'POST') {
      const user = await getAdminUserFromSession(request, env);
      if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);

      try {
        const formData = await request.formData();
        const chiavi = ['tessera_prefisso', 'tessera_cifre', 'tessera_prossimo_num', 'quota_ordinaria', 'quota_ridotta', 'quota_sostenitore', 'quote_predefinite_json'];
        for (const k of chiavi) {
          if (formData.has(k)) {
            const val = formData.get(k).toString().trim();
            await env.DB.prepare(
              "INSERT INTO impostazioni_gestionale (chiave, valore) VALUES (?, ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore"
            ).bind(k, val).run();
          }
        }
        return Response.redirect(`${url.origin}/admin?view=1-1&msg=regole_ok`, 302);
      } catch (err) {
        console.error("Errore salvataggio regole tessere e quote:", err);
        return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent(err.message), 302);
      }
    }

    // Gestione Modifica Dati Candidato Socio POST (Sezione 1.1)
    if (url.pathname === '/admin/modifica-candidato' && request.method === 'POST') {
      const user = await getAdminUserFromSession(request, env);
      if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);

      try {
        const formData = await request.formData();
        const socioId = (formData.get('socio_id') || '').toString().trim();
        if (!socioId) return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent('ID socio mancante'), 302);

        const nome = (formData.get('nome') || '').toString().trim();
        const cognome = (formData.get('cognome') || '').toString().trim();
        const codiceFiscale = (formData.get('codice_fiscale') || '').toString().trim().toUpperCase();
        const dataNascita = (formData.get('data_nascita') || '').toString().trim();
        const luogoNascita = (formData.get('luogo_nascita') || '').toString().trim();
        const residenzaIndirizzo = (formData.get('residenza_indirizzo') || '').toString().trim();
        const email = (formData.get('email') || '').toString().trim();
        const telefono = (formData.get('telefono') || '').toString().trim();

        await env.DB.prepare(`
          UPDATE soci 
          SET nome = ?, cognome = ?, codice_fiscale = ?, data_nascita = ?, 
              luogo_nascita = ?, residenza_indirizzo = ?, email = ?, telefono = ?,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).bind(nome, cognome, codiceFiscale, dataNascita, luogoNascita, residenzaIndirizzo, email, telefono, socioId).run();

        const tutoreId = (formData.get('tutore_id') || '').toString().trim();
        if (tutoreId) {
          const tNome = (formData.get('tutore_nome') || '').toString().trim();
          const tCognome = (formData.get('tutore_cognome') || '').toString().trim();
          const tCf = (formData.get('tutore_codice_fiscale') || '').toString().trim().toUpperCase();
          const tTel = (formData.get('tutore_telefono') || '').toString().trim();
          const tEmail = (formData.get('tutore_email') || '').toString().trim();
          const tParentela = (formData.get('tutore_grado_parentela') || '').toString().trim();

          await env.DB.prepare(`
            UPDATE tutori 
            SET nome = ?, cognome = ?, codice_fiscale = ?, telefono = ?, email = ?, grado_parentela = ?
            WHERE id = ?
          `).bind(tNome, tCognome, tCf, tTel, tEmail, tParentela, tutoreId).run();
        }

        return Response.redirect(`${url.origin}/admin?view=1-1&msg=modifica_ok`, 302);
      } catch (err) {
        console.error("Errore modifica dati candidato:", err);
        return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent('Errore aggiornamento dati: ' + err.message), 302);
      }
    }
    // Gestione Annulla Delibera Socio POST (Sezione 1.2 Libro Soci)
    if (url.pathname === '/admin/annulla-delibera-socio' && request.method === 'POST') {
      const user = await getAdminUserFromSession(request, env);
      if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);

      try {
        const formData = await request.formData();
        const socioId = (formData.get('socio_id') || '').toString().trim();
        if (!socioId) return Response.redirect(`${url.origin}/admin?view=1-2&msg=errore_azione`, 302);
        // Riapertura di una domanda non accolta (da 1.1): torna in attesa e la motivazione si azzera
        if ((formData.get('ritorno') || '').toString() === '1-1') {
          try { await env.DB.prepare("UPDATE soci SET motivazione_rigetto = NULL WHERE id = ?").bind(socioId).run(); } catch (_) {}
          await env.DB.prepare("UPDATE soci SET stato_richiesta = 'in_attesa', data_delibera = NULL, numero_verbale = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(socioId).run();
          return Response.redirect(`${url.origin}/admin?view=1-1&msg=riaperta_ok`, 302);
        }

        await env.DB.prepare(`
          UPDATE soci 
          SET stato_richiesta = 'in_attesa',
              data_delibera = NULL,
              numero_verbale = NULL,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).bind(socioId).run();

        return Response.redirect(`${url.origin}/admin?view=1-2&msg=annullato_ok`, 302);
      } catch (err) {
        console.error("Errore annullamento delibera socio:", err);
        return Response.redirect(`${url.origin}/admin?view=1-2&msg=errore_azione`, 302);
      }
    }

    // Gestione Elimina Socio Definitivo POST (Sezione 1.2 Libro Soci)
    if (url.pathname === '/admin/elimina-socio' && request.method === 'POST') {
      const user = await getAdminUserFromSession(request, env);
      if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);

      try {
        const formData = await request.formData();
        const socioId = (formData.get('socio_id') || '').toString().trim();
        if (!socioId) return Response.redirect(`${url.origin}/admin?view=1-2&msg=errore_azione`, 302);

        try { await env.DB.prepare("DELETE FROM iscrizioni_corsi WHERE socio_id = ?").bind(socioId).run(); } catch (_) {}
        try { await env.DB.prepare("DELETE FROM deleghe_ritiro WHERE socio_id = ?").bind(socioId).run(); } catch (_) {}
        await env.DB.prepare("DELETE FROM soci WHERE id = ?").bind(socioId).run();
        // Pacchetto I1: con il socio si cancellano anche i suoi documenti riservati (file su R2 e righe in D1)
        await eliminaAllegatiSocio(env, socioId);
        // Pacchetto I1-bis: e i consensi registrati (dati personali che non servono più)
        await eliminaConsensiSocio(env, socioId);

        return Response.redirect(`${url.origin}/admin?view=1-2&msg=eliminato_ok`, 302);
      } catch (err) {
        console.error("Errore eliminazione definitiva socio:", err);
        return Response.redirect(`${url.origin}/admin?view=1-2&msg=errore_azione`, 302);
      }
    }

    // Pacchetto I1-bis: eliminazione di una domanda IN ATTESA (prove, doppioni, domanda ritirata) — permesso «Eliminare» di 1.1.
    // Le domande non accolte NON si eliminano da qui: la delibera motivata va conservata (art. 23 D.Lgs 117/2017).
    if (url.pathname === '/admin/elimina-domanda' && request.method === 'POST') {
      const f = await request.formData();
      const socioId = (f.get('socio_id') || '').toString().trim();
      if (!socioId) return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent('Domanda non indicata.'), 302);
      try {
        const s = await env.DB.prepare('SELECT id, stato_richiesta FROM soci WHERE id = ?').bind(socioId).first();
        if (!s) return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent('Domanda non trovata: forse è già stata eliminata.'), 302);
        const st = String(s.stato_richiesta || '').toLowerCase();
        if (st && st !== 'in_attesa') return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent('Si possono eliminare solo le domande in attesa di delibera.'), 302);
        try { await env.DB.prepare("DELETE FROM deleghe_ritiro WHERE socio_id = ?").bind(socioId).run(); } catch (_) {}
        await env.DB.prepare("DELETE FROM soci WHERE id = ?").bind(socioId).run();
        await eliminaAllegatiSocio(env, socioId);
        await eliminaConsensiSocio(env, socioId);
        return Response.redirect(`${url.origin}/admin?view=1-1&msg=domanda_eliminata`, 302);
      } catch (err) {
        console.error('Errore eliminazione domanda:', err);
        return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent('Domanda non eliminata per un problema tecnico. Riprova.'), 302);
      }
    }

    // Pacchetto I1-bis: modifica dell'anagrafica dal Libro Soci (1.2) — permesso «Modificare» di 1.2.
    // Numero di tessera, data di delibera e verbale NON si toccano da qui: sono la prova dell'iscrizione nel Libro Soci.
    if (url.pathname === '/admin/modifica-socio' && request.method === 'POST') {
      const torna = (q) => Response.redirect(`${url.origin}/admin?view=1-2&${q}`, 302);
      try {
        const f = await request.formData();
        const g = (k) => (f.get(k) || '').toString().trim();
        const socioId = g('socio_id');
        if (!socioId) return torna('msg=errore_azione');
        const s = await env.DB.prepare('SELECT * FROM soci WHERE id = ?').bind(socioId).first();
        if (!s) return torna('msg=non_trovato');
        const cf = g('codice_fiscale').toUpperCase();
        if (!g('nome') || !g('cognome')) return torna('errore=' + encodeURIComponent('Nome e cognome sono obbligatori.'));
        if (cf && !/^[A-Z0-9]{16}$/.test(cf)) return torna('errore=' + encodeURIComponent('Il codice fiscale deve avere 16 caratteri (lettere e numeri).'));
        if (g('email') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(g('email'))) return torna('errore=' + encodeURIComponent('Indirizzo email non valido.'));
        if (cf && cf !== String(s.codice_fiscale || '').toUpperCase()) {
          const altro = await env.DB.prepare('SELECT id FROM soci WHERE codice_fiscale = ? AND id <> ?').bind(cf, socioId).first();
          if (altro) return torna('errore=' + encodeURIComponent(`Codice fiscale già usato dalla scheda n. ${altro.id}: modifica non salvata.`));
        }
        await env.DB.prepare(`UPDATE soci SET nome = ?, cognome = ?, codice_fiscale = ?, data_nascita = ?, luogo_nascita = ?, residenza_indirizzo = ?,
            email = ?, telefono = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
          .bind(g('nome'), g('cognome'), cf, g('data_nascita'), g('luogo_nascita'), g('residenza_indirizzo'), g('email').toLowerCase(), g('telefono'), socioId).run();
        if (s.tutore_id && f.has('tutore_nome')) {
          const cfT = g('tutore_codice_fiscale').toUpperCase();
          if (cfT && !/^[A-Z0-9]{16}$/.test(cfT)) return torna('errore=' + encodeURIComponent('Dati del socio salvati, ma il codice fiscale del tutore deve avere 16 caratteri: tutore non aggiornato.'));
          await env.DB.prepare('UPDATE tutori SET nome = ?, cognome = ?, codice_fiscale = ?, telefono = ?, email = ?, grado_parentela = ? WHERE id = ?')
            .bind(g('tutore_nome'), g('tutore_cognome'), cfT, g('tutore_telefono'), g('tutore_email').toLowerCase(), g('tutore_grado_parentela'), s.tutore_id).run();
        }
        return torna('msg=modifica_ok&apri=' + encodeURIComponent(socioId));
      } catch (err) {
        console.error('Errore modifica socio (1.2):', err);
        return torna('msg=errore_azione');
      }
    }

    return null;
}

// Consensi di una persona eliminata (registro 1.4 e registro consensi 6.6): non servono più e sono dati personali
async function eliminaConsensiSocio(env, socioId) {
  try { await env.DB.prepare('DELETE FROM consensi_minori WHERE socio_id = ?').bind(String(socioId)).run(); } catch (_) {}
  try { await env.DB.prepare('DELETE FROM consensi_registro WHERE socio_id = ?').bind(String(socioId)).run(); } catch (_) {}
}

/* ------------------------------ DOMANDA CARTACEA ------------------------------ */
async function domandaCartacea(request, env, url) {
  // Pacchetto I1-bis: il modulo si invia senza ricaricare la pagina (Accept: application/json).
  // In caso di errore la finestra resta aperta con i dati scritti e il motivo in evidenza;
  // senza JavaScript resta il vecchio comportamento (ritorno a 1.1 con il messaggio).
  const vuoleJson = (request.headers.get('Accept') || '').includes('application/json');
  const torna = (q) => vuoleJson
    ? new Response(JSON.stringify({ ok: true, vai: `/admin?view=1-1&${q}` }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } })
    : Response.redirect(`${url.origin}/admin?view=1-1&${q}`, 302);
  const errore = (t, extra = {}) => vuoleJson
    ? new Response(JSON.stringify({ ok: false, errore: t, ...extra }), { status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Motivo': encodeURIComponent(t.slice(0, 300)) } })
    : Response.redirect(`${url.origin}/admin?view=1-1&error=${encodeURIComponent(t)}`, 302);
  const user = await getAdminUserFromSession(request, env);
  if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
  try {
    await assicuraColonneSoci(env);
    const f = await request.formData();
    const g = (k) => (f.get(k) || '').toString().trim();
    const minorenne = g('percorso') === 'minorenne';
    const percorso = minorenne ? 'minorenne' : 'maggiorenne';
    const nome = g('nome'), cognome = g('cognome'), cf = g('codice_fiscale').toUpperCase();
    const dataNascita = g('data_nascita'), luogoNascita = g('luogo_nascita'), dataDomanda = g('data_domanda');
    const nomeT = g('nome_tutore'), cognomeT = g('cognome_tutore'), cfT = g('cf_tutore').toUpperCase();
    const emailT = g('email_tutore').toLowerCase(), telT = g('telefono_tutore'), indT = g('indirizzo_tutore'), gradoT = g('grado_parentela');
    const email = minorenne ? emailT : g('email').toLowerCase();
    const telefono = minorenne ? telT : g('telefono');
    const indirizzo = minorenne ? indT : g('indirizzo');
    const scansione = f.get('scansione');
    const conScansione = scansione && typeof scansione !== 'string' && scansione.size > 0;

    // Controlli (gli stessi della domanda online, più quelli propri del cartaceo)
    const errori = [];
    if (!nome || !cognome) errori.push('nome e cognome del candidato');
    if (!/^[A-Z0-9]{16}$/.test(cf)) errori.push('codice fiscale del candidato (16 caratteri)');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dataNascita)) errori.push('data di nascita');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dataDomanda)) errori.push('data della domanda scritta sul modulo');
    else if (dataDomanda > new Date().toISOString().slice(0, 10)) errori.push('la data della domanda non può essere futura');
    if (minorenne && (!nomeT || !cognomeT)) errori.push('nome e cognome del genitore / tutore');
    if (minorenne && !/^[A-Z0-9]{16}$/.test(cfT)) errori.push('codice fiscale del genitore / tutore (16 caratteri)');
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errori.push('indirizzo email non valido');
    const eta = etaDa(dataNascita);
    if (eta !== null && minorenne && eta >= 18) errori.push('la data di nascita indica una persona maggiorenne');
    if (eta !== null && !minorenne && eta < 18) errori.push('per un minorenne serve il percorso «Minorenne» con i dati del tutore');
    if (!g('originale_acquisito')) errori.push('conferma che il modulo originale firmato è acquisito agli atti');
    const { schema, campi } = await consensiIscrizione(env);
    campi.filter(c => visibilePer(c.visibile, percorso) && c.obbligatorio).forEach(c => {
      if (!g(c.chiave)) errori.push(`consenso «${c.etichetta.slice(0, 60)}»: indica cosa risulta firmato sul modulo`);
    });
    // Pacchetto I1-ter: domande aggiunte in 5.1, con le stesse regole del modulo online
    const chiaviExtra = new Set(extraCampi(schema, campi).map(c => c.chiave));
    const risposteExtra = { dati: {}, errori: [] };
    if (schema && chiaviExtra.size) {
      const r = leggiRisposte(schema, f, percorso, true);
      Object.keys(r.dati).forEach(k => { if (chiaviExtra.has(chiaveBase(k))) risposteExtra.dati[k] = r.dati[k]; });
      // «Altro» e descrizioni obbligatorie delle opzioni scelte (Pacchetto I1-quater)
      extraCampi(schema, campi).filter(c => visibilePer(c.visibile, percorso)).forEach(c => leggiDettagli(c, f, risposteExtra.dati[c.chiave], {}, errori));
      extraCampi(schema, campi).filter(c => c.obbligatorio && visibilePer(c.visibile, percorso) && risposteExtra.dati[c.chiave] === undefined)
        .forEach(c => errori.push(`manca la risposta a «${String(c.etichetta).replace(/\{nome_aps\}/g, 'l’associazione').slice(0, 60)}»`));
    }
    if (conScansione) {
      if (scansione.size > MAX_BYTE) errori.push('la scansione supera i 10 MB');
      else if (!(await riconosciFormato(scansione))) errori.push('la scansione deve essere un PDF, un JPG o un PNG');
    }
    if (errori.length) return errore('Domanda cartacea non registrata. Controlla: ' + errori.join('; ') + '.');

    const doppio = await env.DB.prepare('SELECT * FROM soci WHERE codice_fiscale = ?').bind(cf).first();
    if (doppio) {
      const st = String(doppio.stato_richiesta || '').toLowerCase();
      const dove = st === 'approvato' || st === 'attivo' ? { pagina: '1-2', testo: 'nel Libro Soci (1.2)' }
        : st === 'respinto' ? { pagina: '1-1', testo: 'tra le domande non accolte (1.1)' }
        : { pagina: '1-1', testo: 'tra le domande in attesa (1.1)' };
      return errore(`Domanda cartacea non registrata: il codice fiscale ${cf} è già presente ${dove.testo}, scheda n. ${doppio.id} (${`${doppio.cognome || ''} ${doppio.nome || ''}`.trim()}).`,
        { scheda: String(doppio.id), pagina: dove.pagina, campo: 'cart_cf', tessera: String(doppio.numero_tessera_aps || doppio.numero_tessera || '') });
    }

    // 1. Tutore (solo minorenni): si riusa se già registrato con lo stesso codice fiscale
    let tutoreId = null;
    if (minorenne) {
      const t = await env.DB.prepare('SELECT id FROM tutori WHERE codice_fiscale = ?').bind(cfT).first();
      if (t) tutoreId = t.id;
      else tutoreId = (await inserisciAdattivo(env, 'tutori', { nome: nomeT, cognome: cognomeT, codice_fiscale: cfT, email: emailT, telefono: telT, residenza_indirizzo: indT, indirizzo_residenza: indT, grado_parentela: gradoT || undefined })).idNuovo;
    }

    // 2. Socio in attesa di delibera, con canale «cartaceo»
    const tipo = minorenne ? 'minore' : 'ordinario';
    const testoExtra = schema ? riassuntoRisposte(schema, risposteExtra.dati) : '';
    const note = [g('note'), g('note_candidato') ? `Note del candidato: ${g('note_candidato').slice(0, 1000)}` : '', minorenne && indirizzo ? `Residenza indicata dal genitore/tutore: ${indirizzo}` : '', testoExtra ? `Risposte aggiuntive: ${testoExtra}` : ''].filter(Boolean).join(' · ');
    const r = await inserisciAdattivo(env, 'soci', {
      tipo_socio: tipo, tipologia_socio: tipo, is_minore: minorenne ? 1 : 0, stato_richiesta: 'in_attesa', stato_ammissione: 'in_attesa',
      canale_domanda: 'cartaceo', originale_acquisito: 1, data_domanda: dataDomanda,
      nome, cognome, codice_fiscale: cf, data_nascita: dataNascita, luogo_nascita: luogoNascita, email, telefono,
      tutore_id: tutoreId, note_interne: note, residenza_indirizzo: indirizzo
    });
    const socioId = r.idNuovo;

    // 3. Consensi come risultano firmati sul modulo (modalità «cartaceo»)
    try {
      await ensureConsensiTable(env);
      const vf = g('consenso_foto').toLowerCase();
      await env.DB.prepare(`INSERT INTO consensi_minori (socio_id, consenso_statuto, consenso_privacy, consenso_foto, modalita_raccolta, data_raccolta)
        VALUES (?, ?, ?, ?, 'cartaceo', ?)
        ON CONFLICT(socio_id) DO UPDATE SET consenso_statuto = excluded.consenso_statuto, consenso_privacy = excluded.consenso_privacy,
          consenso_foto = excluded.consenso_foto, modalita_raccolta = 'cartaceo', data_raccolta = excluded.data_raccolta, updated_at = CURRENT_TIMESTAMP`)
        .bind(socioId, g('consenso_statuto') ? 1 : 0, g('consenso_privacy') ? 1 : 0, vf === 'no' ? 0 : (vf ? 1 : -1), dataDomanda).run();
    } catch (e) { console.error('Consensi della domanda cartacea non salvati:', e); }
    if (schema) await registraConsensi(env, schema, f, { modulo: 'iscrizione', percorso, socioId, nominativo: `${nome} ${cognome}`, email, modalita: 'cartaceo' });

    // 3-bis. Risposte alle domande aggiunte in 5.1 (come la domanda online: tabella moduli_risposte)
    if (Object.keys(risposteExtra.dati).length) {
      try {
        await env.DB.prepare("INSERT INTO moduli_risposte (slug, versione, dati_json, nominativo, email, stato, socio_id) VALUES ('iscrizione', NULL, ?, ?, ?, 'nuova', ?)")
          .bind(JSON.stringify(risposteExtra.dati), `${nome} ${cognome}`, email, socioId).run();
      } catch (e) { console.error('Risposte aggiuntive della domanda cartacea non salvate:', e); }
    }

    // 4. Scansione firmata (facoltativa): documento riservato su R2
    let avviso = '';
    if (conScansione) {
      const esito = await salvaAllegato(env, { tipo: 'domanda_firmata', socioId, file: scansione, user, request });
      if (!esito.ok) avviso = esito.errore;
    }
    return torna('msg=' + (avviso ? 'cartacea_senza_scansione' : (conScansione ? 'cartacea_ok' : 'cartacea_ok_senza_file')));
  } catch (err) {
    console.error('Errore domanda cartacea:', err);
    return errore('Domanda cartacea non registrata per un problema tecnico. Riprova; se succede ancora, guarda il Registro attività (6.4).');
  }
}
