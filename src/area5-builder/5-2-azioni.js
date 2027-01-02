// src/area5-builder/5-2-azioni.js
// Sezione 5.2 · AZIONI: salvataggi dei template (POST) e svuotamento del registro invii.
// PACCHETTO R2 (01/01/2027): diviso da 5-2-template-email.js senza cambiare il comportamento.

import { impaginaEmail, sostituisciVariabili, inviaEmailDettagliato, TEMPLATE_SISTEMA } from '../shared/notifiche-email.js';
import { CATEGORIE, NON_DISATTIVABILI, assicuraTutto, caricaTemplate, codiceLibero, dataValida, esc, esportaCsv, normalizzaBlocchi, oggiIso, perChiValido, salvaVersione, variabiliEsempio } from './5-2-dati.js';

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
