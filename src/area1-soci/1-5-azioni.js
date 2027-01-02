// src/area1-soci/1-5-azioni.js
// Sezione 1.5 · pulsanti della pagina: quota, tessera, promemoria, elimina (Pacchetto R3, 02/01/2027: parte del vecchio 1-5-tessere-quote.js, codice invariato)
import { emailEventoSocio, eventoSistemaAttivo } from '../shared/notifiche-email.js';
import { annoSocialeCorrente, annoUilt, sqlAnnoSociale } from '../shared/anno-sociale.js';
import { oggiIso, ensurePromemoriaTable, destinatarioPromemoria, leggiMese, ensureQuoteTable, prossimaRicevuta, salvaQuota } from './1-5-dati.js';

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
