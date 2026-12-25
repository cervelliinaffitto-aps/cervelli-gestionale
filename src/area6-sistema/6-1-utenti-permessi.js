// src/area6-sistema/6-1-utenti-permessi.js
// SEZIONE 6.1 — Utenti & Permessi (Bibbia v2.2 §1.4 e pagina «Utenti Operatori & Gestione Ruoli Dinamica»)
// Schede: Utenti (invito via email, ruolo, stato, avatar, socio collegato) · Ruoli (matrice a 3 livelli).
// Rotte POST: /admin/utenti/<azione>. Il controllo dei permessi e il registro attività stanno in index.js (punto unico).

import { elencoMacroAree } from '../sidebar.js';
import { leggibileSu } from '../shared/aspetto-temi.js';
import { stile } from './6-6-dati-legali.js';
import { inviaTemplate } from '../shared/notifiche-email.js';
import { sha256Hex, nuovoToken } from '../shared/reset-password.js';
import {
  AZIONI, DURATA_INVITO_ORE, COLORI_AVATAR, eSuperAdmin, puo, nomeRuolo, alberoPermessi, avatarHtml, coloreAvatar,
  passwordInutilizzabile, assicuraSchemaAccessi, registraAttivita
} from '../shared/sicurezza-accessi.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EMAIL_OK = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/;
const dataOraIt = (s) => { if (!s) return '—'; const d = new Date(String(s).replace(' ', 'T') + 'Z'); return isNaN(d) ? String(s) : d.toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const pulisci = (v, max = 120) => String(v ?? '').trim().slice(0, max);

const MESSAGGI = {
  invitato: ['ok', 'Utente creato e invito inviato: avrà 48 ore per scegliere la password.'],
  invitato_noemail: ['warn', 'Utente creato, ma l\'email di invito non è partita. Controlla l\'indirizzo e premi «Reinvia invito».'],
  reinviato: ['ok', 'Nuovo invito inviato: il link precedente non vale più.'],
  modificato: ['ok', 'Dati dell\'utente salvati.'],
  modificato_email: ['ok', 'Dati salvati e email con i nuovi permessi inviata all\'utente.'],
  sospeso: ['ok', 'Utente sospeso: è stato scollegato e non può più entrare finché non lo riattivi.'],
  riattivato: ['ok', 'Utente riattivato.'],
  sbloccato: ['ok', 'Account sbloccato: l\'utente può riprovare subito ad accedere. Se non ricorda la password, usi «Password dimenticata?».'],
  non_bloccato: ['warn', 'L\'account non era bloccato (il blocco di 15 minuti era già scaduto).'],
  eliminato: ['ok', 'Utente eliminato. Le sue operazioni restano nel registro attività (6.4).'],
  ruolo_salvato: ['ok', 'Ruolo salvato. Vale subito per tutti gli utenti che lo hanno.'],
  ruolo_salvato_email: ['ok', 'Ruolo salvato e email con i nuovi permessi inviata agli utenti che lo hanno.'],
  ruolo_eliminato: ['ok', 'Ruolo eliminato.'],
  ruolo_duplicato: ['ok', 'Copia del ruolo creata: rinominala e adatta i permessi.'],
  email_esistente: ['err', 'Esiste già un utente con questa email.'],
  email_non_valida: ['err', 'L\'indirizzo email non è valido.'],
  dati_mancanti: ['err', 'Nome, cognome, email e ruolo sono obbligatori.'],
  solo_super: ['err', 'Solo un Super Admin può creare, modificare o togliere un Super Admin.'],
  ultimo_super: ['err', 'Operazione bloccata: deve restare almeno un Super Admin attivo, altrimenti nessuno potrebbe più gestire il gestionale.'],
  te_stesso: ['err', 'Non puoi sospendere, eliminare o cambiare il ruolo del tuo stesso account.'],
  ruolo_in_uso: ['err', 'Il ruolo è assegnato ad alcuni utenti: assegna loro un altro ruolo prima di eliminarlo.'],
  ruolo_nome: ['err', 'Scrivi il nome del ruolo (deve essere diverso da quello degli altri ruoli).'],
  non_trovato: ['err', 'Elemento non trovato.']
};

/* ------------------------------ DATI ------------------------------ */
async function leggiRuoli(env) {
  const r = await env.DB.prepare("SELECT r.*, (SELECT COUNT(*) FROM utenti_gestionale u WHERE u.ruolo_id = r.id AND u.ruolo != 'super_admin') AS n_utenti FROM ruoli_operatori r ORDER BY r.nome").all();
  return (r.results || []).map(x => { let p = {}; try { p = JSON.parse(x.permessi_json || '{}'); } catch (_) {} return { ...x, permessi: { aree: p.aree || {}, pagine: p.pagine || {} } }; });
}
async function leggiUtenti(env) {
  const r = await env.DB.prepare(`SELECT u.id, u.email, u.nome, u.cognome, u.ruolo, u.ruolo_id, u.attivo, u.ultimo_accesso, u.ultima_attivita, u.bloccato_fino, u.tentativi_falliti, u.avatar_colore, u.avatar_url, u.socio_id, u.invitato_il,
      r.nome AS ruolo_nome, s.nome AS socio_nome, s.cognome AS socio_cognome, s.numero_tessera_aps AS socio_tessera,
      (SELECT MAX(t.scadenza) FROM reset_password_token t WHERE t.utente_id = u.id AND t.tipo = 'invito' AND t.usato = 0) AS invito_scadenza
    FROM utenti_gestionale u LEFT JOIN ruoli_operatori r ON r.id = u.ruolo_id LEFT JOIN soci s ON s.id = u.socio_id
    ORDER BY u.attivo DESC, u.cognome, u.nome`).all();
  return r.results || [];
}
async function leggiSoci(env) {
  try { const r = await env.DB.prepare("SELECT id, nome, cognome, numero_tessera_aps FROM soci WHERE stato_richiesta = 'approvato' ORDER BY cognome, nome LIMIT 2000").all(); return r.results || []; }
  catch (_) { return []; }
}
async function contaSuperAttivi(env, escludiId = null) {
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM utenti_gestionale WHERE ruolo = 'super_admin' AND attivo = 1 AND id != ?").bind(escludiId ?? -1).first();
  return (r && r.n) || 0;
}

// Blocco temporaneo dopo 5 password sbagliate: true finché bloccato_fino è nel futuro
export const eBloccato = (u) => !!(u && u.bloccato_fino && Date.parse(String(u.bloccato_fino).replace(' ', 'T') + 'Z') > Date.now());
const oraIt = (s) => new Date(String(s).replace(' ', 'T') + 'Z').toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit' });

function statoUtente(u) {
  if (!Number(u.attivo)) return '<span class="dl-badge">⏸ Sospeso</span>';
  if (eBloccato(u)) return `<span class="dl-badge err">🔒 Bloccato fino alle ${oraIt(u.bloccato_fino)}</span>`;
  if (!u.ultimo_accesso && u.invitato_il) {
    const valido = u.invito_scadenza && Date.parse(String(u.invito_scadenza).replace(' ', 'T') + 'Z') > Date.now();
    return valido ? '<span class="dl-badge warn">✉️ Invito in attesa</span>' : '<span class="dl-badge warn">⌛ Invito scaduto</span>';
  }
  const online = u.ultima_attivita && Date.now() - Date.parse(String(u.ultima_attivita).replace(' ', 'T') + 'Z') < 5 * 60000;
  return `<span class="dl-badge ok">${online ? '🟢 Online' : 'Attivo'}</span>`;
}

/* ------------------------------ EMAIL ------------------------------ */
async function creaInvito(env, utenteId) {
  const token = nuovoToken();
  await env.DB.batch([
    env.DB.prepare("UPDATE reset_password_token SET usato = 1 WHERE utente_id = ? AND tipo = 'invito' AND usato = 0").bind(utenteId),
    env.DB.prepare("INSERT INTO reset_password_token (token_hash, utente_id, tipo, scadenza) VALUES (?, ?, 'invito', datetime('now', ?))").bind(await sha256Hex(token), utenteId, `+${DURATA_INVITO_ORE} hours`),
    env.DB.prepare("UPDATE utenti_gestionale SET invitato_il = datetime('now') WHERE id = ?").bind(utenteId)
  ]);
  return token;
}
async function variabiliRuolo(env, u, settings) {
  const sup = u.ruolo === 'super_admin';
  let ruolo = null;
  if (!sup && u.ruolo_id) { const r = (await leggiRuoli(env)).find(x => Number(x.id) === Number(u.ruolo_id)); ruolo = r || null; }
  return {
    nome: u.nome || '', cognome: u.cognome || '', nominativo: `${u.nome || ''} ${u.cognome || ''}`.trim(), email: u.email,
    ruolo: sup ? 'Super Admin' : (ruolo ? ruolo.nome : 'Nessun ruolo'),
    mansioni: sup ? 'amministrazione completa del gestionale.' : ((ruolo && ruolo.descrizione) || '—'),
    permessi: alberoPermessi(ruolo ? ruolo.permessi : null, settings, sup)
  };
}
async function mandaInvito(env, settings, origin, u) {
  const token = await creaInvito(env, u.id);
  const v = await variabiliRuolo(env, u, settings);
  return inviaTemplate(env, settings, 'invito-operatore', u.email, { ...v, link: `${origin}/admin/reset-password?token=${token}` }, 'invito_operatore');
}
async function mandaCambioRuolo(env, settings, origin, u) {
  const v = await variabiliRuolo(env, u, settings);
  return inviaTemplate(env, settings, 'ruolo-modificato', u.email, { ...v, link: `${origin}/admin/login` }, 'ruolo_modificato');
}

/* ------------------------------ VISTA ------------------------------ */
export async function loadUtentiPermessiView(env, settings, url, io) {
  await assicuraSchemaAccessi(env);
  const tab = url.searchParams.get('tab') || 'utenti';
  const c = settings.colore_area_6 || '#334155';
  const acc = leggibileSu(c, '#13141b');
  const k = url.searchParams.get('msg') || '';
  const dettaglio = url.searchParams.get('det') || '';
  const avviso = MESSAGGI[k] ? `<div class="dl-msg ${MESSAGGI[k][0]}" role="${MESSAGGI[k][0] === 'err' ? 'alert' : 'status'}" data-temporaneo="${MESSAGGI[k][0] === 'ok' ? '1' : ''}">${esc(MESSAGGI[k][1])}${dettaglio ? `<br><small>${esc(dettaglio)}</small>` : ''}</div>` : '';
  const ruoli = await leggiRuoli(env);
  const puoModificare = puo(io, '6-1', 'm'), puoEliminare = puo(io, '6-1', 'e');
  let corpo;
  if (tab === 'ruolo') corpo = vistaEditorRuolo(ruoli, url.searchParams.get('id'), settings, puoModificare);
  else if (tab === 'ruoli') corpo = vistaRuoli(ruoli, settings, puoModificare, puoEliminare);
  else corpo = vistaUtenti(await leggiUtenti(env), ruoli, await leggiSoci(env), io, puoModificare, puoEliminare);
  const scheda = (id, t) => { const on = tab === id || (id === 'ruoli' && tab === 'ruolo'); return `<a class="dl-tab${on ? ' attiva' : ''}" href="/admin?view=6-1&tab=${id}"${on ? ' aria-current="page"' : ''}>${t}</a>`; };
  return `${stile(c, acc)}${stileExtra(c)}
  <div class="dl-wrap">
    <div class="dl-testa"><h2 class="dl-titolo">👥 6.1 Utenti & Permessi</h2>
      <p class="dl-sotto">Chi può entrare nel gestionale e cosa può fare. Ogni utente vede nel menu solo le sezioni permesse dal suo ruolo; il Super Admin vede sempre tutto.</p></div>
    <nav class="dl-tabs" aria-label="Schede">${scheda('utenti', '👤 Utenti')}${scheda('ruoli', '🔐 Ruoli e permessi')}</nav>
    ${avviso}${corpo}
  </div>
  <script>(function(){ var m = document.querySelector('.dl-msg[data-temporaneo="1"]'); if (m) setTimeout(function(){ m.style.transition='opacity .6s'; m.style.opacity='0'; setTimeout(function(){ m.remove(); }, 700); }, 6000); })();</script>`;
}

function stileExtra(c) {
  return `<style>
  .ut-nome{display:flex;align-items:center;gap:.6rem}
  .ut-modifica summary{cursor:pointer;list-style:none} .ut-modifica summary::-webkit-details-marker{display:none}
  .ut-riga-modifica > td{padding:0 0 1rem;border-bottom:1px solid #272a37}
  .ut-pannello{margin:0;border-left:4px solid ${c}}
  .ut-pannello-testa{display:flex;justify-content:space-between;align-items:center;gap:.6rem;flex-wrap:wrap}
  .ut-pannello-testa h4{margin:0;font-size:1.05rem}
  .ut-form-largo{grid-template-columns:repeat(3,minmax(0,1fr))} .ut-form-largo .ut-avatar{grid-column:span 2}
  .ut-pannello [hidden],.ut-pannello .dl-btn[hidden]{display:none!important}
  @media (max-width:900px){.ut-form-largo{grid-template-columns:1fr} .ut-form-largo .ut-avatar{grid-column:auto}}
  .dl-btn[aria-expanded="true"]{outline:2px solid ${c};outline-offset:1px}
  .ut-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:.4rem 1rem;margin-top:.6rem}
  .ut-colori{display:flex;gap:.4rem;flex-wrap:wrap;align-items:center}
  .ut-colori label{position:relative;cursor:pointer} .ut-colori input{position:absolute;opacity:0;width:1px;height:1px}
  .ut-colori span{display:block;width:28px;height:28px;border-radius:50%;border:3px solid transparent}
  .dl-badge.err{border-color:#ef4444;color:#fca5a5} body.light-theme .dl-badge.err{color:#991b1b;border-color:#dc2626}
  .ut-colori input:checked + span{border-color:#f4f4f5;box-shadow:0 0 0 2px ${c}} .ut-colori input:focus-visible + span{outline:3px solid #60A5FA;outline-offset:2px}
  .ut-matrice th,.ut-matrice td{text-align:center} .ut-matrice th:first-child,.ut-matrice td:first-child{text-align:left}
  .ut-matrice input{width:1.15rem;height:1.15rem;cursor:pointer}
  .ut-area-testa{display:flex;justify-content:space-between;align-items:center;gap:.6rem;flex-wrap:wrap}
  .ut-area-testa label{font-weight:700;font-size:1rem;display:flex;gap:.5rem;align-items:center}
  .ut-area.spenta table{opacity:.45}
  .ut-albero{white-space:pre-line;font-size:.85rem;line-height:1.55;color:#d4d4d8;margin:.4rem 0 0}
  body.light-theme .ut-albero{color:#334155} body.light-theme .ut-colori input:checked + span{border-color:#0f172a}
  </style>`;
}

function opzioniRuolo(ruoli, sel, io) {
  return `${eSuperAdmin(io) ? `<option value="super_admin"${sel === 'super_admin' ? ' selected' : ''}>Super Admin (tutti i permessi)</option>` : ''}
    ${ruoli.map(r => `<option value="${r.id}"${String(sel) === String(r.id) ? ' selected' : ''}>${esc(r.nome)}</option>`).join('')}`;
}
function opzioniSoci(soci, sel) {
  return `<option value="">— Nessuno —</option>${soci.map(s => `<option value="${esc(s.id)}"${String(sel) === String(s.id) ? ' selected' : ''}>${esc(`${s.cognome || ''} ${s.nome || ''}`.trim())}${s.numero_tessera_aps ? ' · tessera ' + esc(s.numero_tessera_aps) : ''}</option>`).join('')}`;
}
function sceltaColore(nome, attuale) {
  return `<div class="ut-colori" role="radiogroup" aria-label="Colore dell'avatar">${COLORI_AVATAR.map((col, i) => `<label title="Colore ${i + 1}"><input type="radio" name="${nome}" value="${col}"${attuale === col ? ' checked' : ''}><span style="background:${col}"></span></label>`).join('')}</div>`;
}

function vistaUtenti(utenti, ruoli, soci, io, puoModificare, puoEliminare) {
  const mioId = io.utente_id;
  const righe = utenti.map(u => {
    const sup = u.ruolo === 'super_admin', me = Number(u.id) === Number(mioId);
    const bloccatoPerMe = sup && !eSuperAdmin(io);
    const socio = u.socio_id ? `${esc(`${u.socio_cognome || ''} ${u.socio_nome || ''}`.trim() || 'Scheda ' + u.socio_id)}${u.socio_tessera ? ' · n. ' + esc(u.socio_tessera) : ''}` : '<span class="dl-muto">—</span>';
    const inAttesa = Number(u.attivo) && !u.ultimo_accesso && u.invitato_il;
    const modificabile = puoModificare && !bloccatoPerMe;
    // Il modulo di modifica sta in una riga a tutta larghezza sotto l'utente (non più dentro la colonna Azioni)
    const pannello = !modificabile ? '' : `
      <tr class="ut-riga-modifica" id="um${u.id}" hidden><td colspan="6">
        <form method="POST" action="/admin/utenti/modifica" class="dl-card ut-pannello">
          <div class="ut-pannello-testa"><h4>✏️ Modifica ${esc(`${u.nome} ${u.cognome}`)}</h4>
            <button type="button" class="dl-btn dl-btn-mini" data-chiudi-modifica="${u.id}">✕ Chiudi</button></div>
          <input type="hidden" name="utente_id" value="${u.id}">
          <div class="ut-form ut-form-largo">
            <div class="dl-campo"><label class="dl-lab" for="n${u.id}">Nome</label><input class="dl-input" id="n${u.id}" name="nome" required value="${esc(u.nome)}"></div>
            <div class="dl-campo"><label class="dl-lab" for="c${u.id}">Cognome</label><input class="dl-input" id="c${u.id}" name="cognome" required value="${esc(u.cognome)}"></div>
            <div class="dl-campo"><label class="dl-lab" for="e${u.id}">Email (nome utente)</label><input class="dl-input" id="e${u.id}" name="email" type="email" required value="${esc(u.email)}"></div>
            <div class="dl-campo"><label class="dl-lab" for="r${u.id}">Ruolo</label><select class="dl-input" id="r${u.id}" name="ruolo"${me && !eSuperAdmin(io) ? ' disabled' : ''}>${opzioniRuolo(ruoli, sup ? 'super_admin' : u.ruolo_id, io)}</select></div>
            <div class="dl-campo"><label class="dl-lab" for="s${u.id}">Scheda socio collegata (facoltativa)</label><select class="dl-input" id="s${u.id}" name="socio_id">${opzioniSoci(soci, u.socio_id)}</select></div>
            <div class="dl-campo ut-avatar"><span class="dl-lab">Avatar</span>${sceltaColore('avatar_colore', coloreAvatar(u))}
              <div class="dl-azioni"><label class="dl-btn dl-btn-mini">📷 Carica foto<input type="file" accept="image/png,image/jpeg,image/webp" hidden data-avatar="${u.id}"></label>
              <button type="button" class="dl-btn dl-btn-mini" data-togli-avatar="${u.id}"${u.avatar_url ? '' : ' hidden'}>Usa le iniziali</button></div>
              <input type="hidden" name="avatar_url" id="av${u.id}" value="${esc(u.avatar_url || '')}"><div class="dl-muto" id="ave${u.id}" aria-live="polite"></div></div>
          </div>
          <label class="dl-chk"><input type="checkbox" name="avvisa" value="1" checked> Se cambi il ruolo, invia all'utente l'email con i nuovi permessi</label>
          <div class="dl-azioni"><button class="dl-btn dl-btn-primary" type="submit">💾 Salva</button><button type="button" class="dl-btn" data-chiudi-modifica="${u.id}">Annulla</button></div>
        </form>
      </td></tr>`;
    const azioni = `${!modificabile ? '' : `<button type="button" class="dl-btn dl-btn-mini" aria-expanded="false" aria-controls="um${u.id}" data-apri-modifica="${u.id}">✏️ Modifica</button>`}
      ${eBloccato(u) && puoModificare && !bloccatoPerMe ? `<form method="POST" action="/admin/utenti/sblocca" style="display:inline"><input type="hidden" name="utente_id" value="${u.id}"><button class="dl-btn dl-btn-mini dl-btn-primary" type="submit">🔓 Sblocca ora</button></form>` : ''}
      ${inAttesa ? `<form method="POST" action="/admin/utenti/reinvia" style="display:inline"><input type="hidden" name="utente_id" value="${u.id}"><button class="dl-btn dl-btn-mini" type="submit">✉️ Reinvia invito</button></form>` : ''}
      ${me ? '' : `<form method="POST" action="/admin/utenti/stato" style="display:inline"><input type="hidden" name="utente_id" value="${u.id}"><button class="dl-btn dl-btn-mini" type="submit" onclick="return confirm('${Number(u.attivo) ? 'Sospendere questo utente? Verrà scollegato subito.' : 'Riattivare questo utente?'}');">${Number(u.attivo) ? '⏸ Sospendi' : '▶ Riattiva'}</button></form>`}
      ${me || !puoEliminare ? '' : `<form method="POST" action="/admin/utenti/elimina" style="display:inline"><input type="hidden" name="utente_id" value="${u.id}"><button class="dl-btn dl-btn-mini" type="submit" onclick="return confirm('Eliminare definitivamente questo utente? Le sue operazioni resteranno nel registro attività. Se vuoi solo impedirgli di entrare, usa «Sospendi».');">🗑️ Elimina</button></form>`}`;
    return `<tr>
      <td><div class="ut-nome">${avatarHtml(u, 34)}<div><b>${esc(`${u.nome} ${u.cognome}`)}</b>${me ? ' <span class="dl-badge">Tu</span>' : ''}<div class="dl-muto">${esc(u.email)}</div></div></div></td>
      <td>${sup ? '<span class="dl-badge ok">Super Admin</span>' : esc(u.ruolo_nome || 'Nessun ruolo')}</td>
      <td>${statoUtente(u)}</td>
      <td>${esc(dataOraIt(u.ultimo_accesso))}</td>
      <td>${socio}</td>
      <td class="dl-azioni" style="margin:0">${azioni}</td></tr>${pannello}`;
  }).join('');

  const invito = !puoModificare ? '' : `
  <details class="dl-card"${utenti.length <= 1 ? ' open' : ''}><summary style="cursor:pointer"><h3 style="display:inline">➕ Invita un nuovo utente</h3></summary>
    <p class="dl-muto">Riceverà un'email con il ruolo, le mansioni, l'elenco di ciò che può fare e un link valido 48 ore per scegliere la sua password. Il testo dell'email si modifica in 5.2 (template «Invito nuovo utente del gestionale»).</p>
    <form method="POST" action="/admin/utenti/invita">
      <div class="ut-form">
        <div class="dl-campo"><label class="dl-lab" for="in_nome">Nome</label><input class="dl-input" id="in_nome" name="nome" required autocomplete="off"></div>
        <div class="dl-campo"><label class="dl-lab" for="in_cognome">Cognome</label><input class="dl-input" id="in_cognome" name="cognome" required autocomplete="off"></div>
        <div class="dl-campo"><label class="dl-lab" for="in_email">Email (sarà il nome utente)</label><input class="dl-input" id="in_email" name="email" type="email" required autocomplete="off"></div>
        <div class="dl-campo"><label class="dl-lab" for="in_ruolo">Ruolo</label><select class="dl-input" id="in_ruolo" name="ruolo" required><option value="">— Scegli —</option>${opzioniRuolo(ruoli, '', io)}</select></div>
        <div class="dl-campo"><label class="dl-lab" for="in_socio">Scheda socio collegata (facoltativa)</label><select class="dl-input" id="in_socio" name="socio_id">${opzioniSoci(soci, '')}</select>
          <div class="dl-guida">Se l'utente è anche socio, collegalo: quando arriverà l'Area riservata socio userà lo stesso account.</div></div>
        <div class="dl-campo"><span class="dl-lab">Colore dell'avatar</span>${sceltaColore('avatar_colore', COLORI_AVATAR[0])}</div>
      </div>
      <div class="dl-azioni"><button class="dl-btn dl-btn-primary" type="submit">✉️ Crea utente e invia invito</button></div>
    </form>
  </details>`;

  const bloccati = utenti.filter(eBloccato);
  const avvisoBlocchi = !bloccati.length ? '' : `<div class="dl-msg err" role="alert">🔒 <b>${bloccati.length === 1 ? 'Un account è bloccato' : bloccati.length + ' account sono bloccati'}</b> per troppe password sbagliate: ${bloccati.map(u => `${esc(`${u.nome} ${u.cognome}`)} (fino alle ${oraIt(u.bloccato_fino)})`).join(', ')}.${puoModificare ? ' Se sei sicuro che sia davvero la persona giusta, premi «🔓 Sblocca ora» nella sua riga.' : ''} Ogni tentativo è nel Registro attività (6.4).</div>`;
  return `${avvisoBlocchi}${invito}
  <div class="dl-card"><h3>Utenti del gestionale (${utenti.length})</h3>
    <div class="dl-tab-wrap"><table class="dl-tabella"><thead><tr><th scope="col">Utente</th><th scope="col">Ruolo</th><th scope="col">Stato</th><th scope="col">Ultimo accesso</th><th scope="col">Socio collegato</th><th scope="col">Azioni</th></tr></thead>
    <tbody>${righe}</tbody></table></div>
    <p class="dl-muto">🛡️ Dopo 5 password sbagliate di fila l'account si blocca per 15 minuti; chi gestisce gli utenti può sbloccarlo subito con «🔓 Sblocca ora». Per togliere a qualcuno l'accesso senza perdere la sua storia usa «Sospendi».</p>
  </div>
  <script>
  (function () {
    var __name = function (f) { return f; };
    function apriModifica(id, apri) {
      var riga = document.getElementById('um' + id), btn = document.querySelector('[data-apri-modifica="' + id + '"]');
      if (!riga) return;
      riga.hidden = !apri; if (btn) btn.setAttribute('aria-expanded', apri ? 'true' : 'false');
      if (apri) { var primo = riga.querySelector('input:not([type=hidden]),select'); if (primo) primo.focus(); riga.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      else if (btn) btn.focus();
    }
    document.querySelectorAll('[data-apri-modifica]').forEach(function (b) {
      b.addEventListener('click', function () { var id = b.getAttribute('data-apri-modifica'); apriModifica(id, document.getElementById('um' + id).hidden); });
    });
    document.querySelectorAll('[data-chiudi-modifica]').forEach(function (b) {
      b.addEventListener('click', function () { apriModifica(b.getAttribute('data-chiudi-modifica'), false); });
    });
    document.querySelectorAll('input[data-avatar]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var id = inp.getAttribute('data-avatar'), es = document.getElementById('ave' + id), campo = document.getElementById('av' + id);
        if (!inp.files[0]) return;
        if (inp.files[0].size > 2 * 1024 * 1024) { es.textContent = '✗ La foto supera 2 MB.'; inp.value = ''; return; }
        var d = new FormData(); d.append('tipo', 'logo'); d.append('tema', 'chiaro'); d.append('file', inp.files[0]);
        es.textContent = 'Caricamento in corso…';
        fetch('/admin/media/carica', { method: 'POST', body: d, credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
          if (!j || !j.ok) { es.textContent = '✗ ' + ((j && j.errore) || 'Caricamento non riuscito.'); return; }
          campo.value = j.url; es.textContent = '✓ Foto caricata: premi «Salva».';
          var t = document.querySelector('[data-togli-avatar="' + id + '"]'); if (t) t.hidden = false;
        }).catch(function () { es.textContent = '✗ Connessione non riuscita: riprova.'; }).then(function () { inp.value = ''; });
      });
    });
    document.querySelectorAll('[data-togli-avatar]').forEach(function (b) {
      b.addEventListener('click', function () { var id = b.getAttribute('data-togli-avatar'); document.getElementById('av' + id).value = ''; document.getElementById('ave' + id).textContent = 'Verranno usate le iniziali: premi «Salva».'; b.hidden = true; });
    });
  })();
  </script>`;
}

function vistaRuoli(ruoli, settings, puoModificare, puoEliminare) {
  return `
  <div class="dl-msg warn" role="note">La sezione <b>6.1</b> permette di cambiare i permessi di tutti: assegnala solo a persone di massima fiducia. Il Super Admin non è un ruolo modificabile: ha sempre tutti i permessi.</div>
  <div class="dl-griglia">
    <article class="dl-card"><h3>Super Admin <span class="dl-badge ok">Fisso</span></h3>
      <p class="dl-muto">Tutte le macroaree, tutte le pagine e tutte le azioni. Il gestionale impedisce di togliere l'ultimo Super Admin attivo.</p></article>
    ${ruoli.map(r => `
    <article class="dl-card"><h3>${esc(r.nome)}</h3>
      <p class="dl-muto">${esc(r.descrizione || 'Nessuna descrizione delle mansioni.')}</p>
      <p><span class="dl-badge">${r.n_utenti} utent${Number(r.n_utenti) === 1 ? 'e' : 'i'}</span></p>
      <details><summary class="dl-muto" style="cursor:pointer">Vedi cosa può fare</summary><p class="ut-albero">${esc(alberoPermessi(r.permessi, settings))}</p></details>
      <div class="dl-azioni">
        ${puoModificare ? `<a class="dl-btn dl-btn-primary" href="/admin?view=6-1&tab=ruolo&id=${r.id}">✏️ Modifica</a>
        <form method="POST" action="/admin/utenti/ruolo-duplica" style="display:inline"><input type="hidden" name="ruolo_id" value="${r.id}"><button class="dl-btn" type="submit">⧉ Duplica</button></form>` : ''}
        ${puoEliminare ? `<form method="POST" action="/admin/utenti/ruolo-elimina" style="display:inline"><input type="hidden" name="ruolo_id" value="${r.id}"><button class="dl-btn" type="submit"${Number(r.n_utenti) ? ' disabled title="Assegnato ad alcuni utenti"' : ''} onclick="return confirm('Eliminare il ruolo «${esc(r.nome).replace(/'/g, '&#39;')}»?');">🗑️ Elimina</button></form>` : ''}
      </div>
    </article>`).join('')}
  </div>
  ${puoModificare ? '<div class="dl-azioni"><a class="dl-btn dl-btn-primary" href="/admin?view=6-1&tab=ruolo&id=nuovo">➕ Nuovo ruolo</a></div>' : ''}`;
}

function vistaEditorRuolo(ruoli, id, settings, puoModificare) {
  const r = id === 'nuovo' ? { id: '', nome: '', descrizione: '', permessi: { aree: {}, pagine: {} }, n_utenti: 0 } : ruoli.find(x => String(x.id) === String(id));
  if (!r) return `<div class="dl-msg err">Ruolo non trovato. <a href="/admin?view=6-1&tab=ruoli">Torna ai ruoli</a></div>`;
  const az = Object.keys(AZIONI);
  const aree = elencoMacroAree(settings).map(a => {
    const on = !!r.permessi.aree[a.numero];
    return `<section class="dl-card ut-area${on ? '' : ' spenta'}" data-area="${a.numero}" style="border-left:4px solid ${esc(a.colore)}">
      <div class="ut-area-testa"><label><input type="checkbox" name="area_${a.numero}" value="1"${on ? ' checked' : ''} data-interruttore> ${a.numero} · ${esc(a.titolo)}</label>
        <div class="dl-azioni" style="margin:0"><button type="button" class="dl-btn dl-btn-mini" data-rapido="tutto">Tutto</button><button type="button" class="dl-btn dl-btn-mini" data-rapido="vedere">Solo visualizzare</button><button type="button" class="dl-btn dl-btn-mini" data-rapido="niente">Niente</button></div></div>
      <div class="dl-tab-wrap"><table class="dl-tabella ut-matrice"><thead><tr><th scope="col">Pagina</th>${az.map(k => `<th scope="col">${AZIONI[k]}</th>`).join('')}</tr></thead><tbody>
      ${a.voci.map(v => { const sel = r.permessi.pagine[v.id] || []; return `<tr><th scope="row" style="font-weight:600">${esc(v.label)}</th>${az.map(k => `<td><input type="checkbox" name="p_${v.id}" value="${k}"${sel.includes(k) ? ' checked' : ''} aria-label="${esc(v.label)}: ${AZIONI[k]}" data-az="${k}"></td>`).join('')}</tr>`; }).join('')}
      </tbody></table></div></section>`;
  }).join('');
  return `<p><a class="dl-btn dl-btn-mini" href="/admin?view=6-1&tab=ruoli">← Tutti i ruoli</a></p>
  <form method="POST" action="/admin/utenti/ruolo-salva" id="ut-ruolo">
    <input type="hidden" name="ruolo_id" value="${esc(r.id)}">
    <div class="dl-card"><h3>${r.id ? 'Modifica ruolo' : 'Nuovo ruolo'}</h3>
      <div class="ut-form">
        <div class="dl-campo"><label class="dl-lab" for="rn">Nome del ruolo</label><input class="dl-input" id="rn" name="nome" required maxlength="60" value="${esc(r.nome)}"></div>
        <div class="dl-campo" style="grid-column:1/-1"><label class="dl-lab" for="rd">Descrizione delle mansioni (compare nell'email di invito)</label><textarea class="dl-input" id="rd" name="descrizione" rows="2" maxlength="500">${esc(r.descrizione || '')}</textarea></div>
      </div>
      <p class="dl-muto">Livello 1: accendi la macroarea. Livello 2: spunta «Visualizza» sulle pagine che deve vedere. Livello 3: aggiungi le azioni. La Dashboard è sempre visibile a tutti.</p>
    </div>
    ${aree}
    <div class="dl-card">
      ${r.id && Number(r.n_utenti) ? `<label class="dl-chk"><input type="checkbox" name="avvisa" value="1"> Invia ai ${r.n_utenti} utenti con questo ruolo l'email con i nuovi permessi</label>` : ''}
      <div class="dl-azioni">${puoModificare ? '<button class="dl-btn dl-btn-primary" type="submit">💾 Salva ruolo</button>' : ''}<a class="dl-btn" href="/admin?view=6-1&tab=ruoli">Annulla</a></div>
    </div>
  </form>
  <script>
  (function () {
    var __name = function (f) { return f; };
    function aggiorna(sez) { var on = sez.querySelector('[data-interruttore]').checked; sez.classList.toggle('spenta', !on); sez.querySelectorAll('[data-az]').forEach(function (c) { c.disabled = !on; }); }
    document.querySelectorAll('.ut-area').forEach(function (sez) {
      sez.querySelector('[data-interruttore]').addEventListener('change', function () { aggiorna(sez); });
      sez.querySelectorAll('[data-az]').forEach(function (c) {
        c.addEventListener('change', function () {
          var riga = c.closest('tr');
          if (c.dataset.az !== 'v' && c.checked) riga.querySelector('[data-az="v"]').checked = true;
          if (c.dataset.az === 'v' && !c.checked) riga.querySelectorAll('[data-az]').forEach(function (x) { x.checked = false; });
        });
      });
      sez.querySelectorAll('[data-rapido]').forEach(function (b) {
        b.addEventListener('click', function () {
          var m = b.dataset.rapido; sez.querySelector('[data-interruttore]').checked = m !== 'niente';
          sez.querySelectorAll('[data-az]').forEach(function (c) { c.checked = m === 'tutto' || (m === 'vedere' && c.dataset.az === 'v'); });
          aggiorna(sez);
        });
      });
      aggiorna(sez);
    });
    // Le caselle disattivate non vengono inviate: prima di salvare si riattivano (una macroarea spenta non salva permessi)
    document.getElementById('ut-ruolo').addEventListener('submit', function () {
      document.querySelectorAll('.ut-area').forEach(function (sez) { var on = sez.querySelector('[data-interruttore]').checked; sez.querySelectorAll('[data-az]').forEach(function (c) { if (!on) c.checked = false; c.disabled = false; }); });
    });
  })();
  </script>`;
}

/* ------------------------------ AZIONI (POST /admin/utenti/...) ------------------------------ */
export async function handleUtentiPost(request, env, url, io, settings) {
  await assicuraSchemaAccessi(env);
  const azione = url.pathname.replace('/admin/utenti/', '').replace(/\/+$/, '');
  const vai = (msg, tab = 'utenti', extra = '') => Response.redirect(`${url.origin}/admin?view=6-1&tab=${tab}&msg=${msg}${extra}`, 302);
  if (request.method !== 'POST') return vai('non_trovato');
  const f = await request.formData();
  const g = (k, max) => pulisci(f.get(k), max);
  const mioId = Number(io.utente_id);
  const chi = `${io.nome || ''} ${io.cognome || ''}`.trim();

  // ---- RUOLI ----
  if (azione === 'ruolo-salva') {
    const id = g('ruolo_id', 12), nome = g('nome', 60), descrizione = g('descrizione', 500);
    if (!nome) return vai('ruolo_nome', 'ruoli');
    const permessi = { aree: {}, pagine: {} };
    for (const a of elencoMacroAree(settings)) {
      if (f.get('area_' + a.numero) !== '1') continue;
      permessi.aree[a.numero] = true;
      for (const v of a.voci) {
        const sel = f.getAll('p_' + v.id).map(String).filter(k => AZIONI[k]);
        if (sel.length && !sel.includes('v')) sel.unshift('v');
        if (sel.length) permessi.pagine[v.id] = [...new Set(sel)];
      }
    }
    const doppio = await env.DB.prepare('SELECT id FROM ruoli_operatori WHERE LOWER(nome) = LOWER(?) AND id != ?').bind(nome, Number(id) || -1).first();
    if (doppio) return vai('ruolo_nome', 'ruoli');
    let rid = Number(id);
    if (rid) {
      const r = await env.DB.prepare("UPDATE ruoli_operatori SET nome = ?, descrizione = ?, permessi_json = ?, aggiornato_il = datetime('now'), aggiornato_da = ? WHERE id = ?").bind(nome, descrizione, JSON.stringify(permessi), chi, rid).run();
      if (!r.meta || !r.meta.changes) return vai('non_trovato', 'ruoli');
    } else {
      const r = await env.DB.prepare("INSERT INTO ruoli_operatori (nome, descrizione, permessi_json, aggiornato_il, aggiornato_da) VALUES (?, ?, ?, datetime('now'), ?)").bind(nome, descrizione, JSON.stringify(permessi), chi).run();
      rid = r.meta && r.meta.last_row_id;
    }
    if (f.get('avvisa') === '1' && rid) {
      const ut = await env.DB.prepare("SELECT * FROM utenti_gestionale WHERE ruolo_id = ? AND ruolo != 'super_admin' AND attivo = 1 AND ultimo_accesso IS NOT NULL").bind(rid).all();
      for (const u of (ut.results || []).slice(0, 40)) await mandaCambioRuolo(env, settings, url.origin, u);
      return vai('ruolo_salvato_email', 'ruoli');
    }
    return vai('ruolo_salvato', 'ruoli');
  }
  if (azione === 'ruolo-duplica') {
    const r = await env.DB.prepare('SELECT * FROM ruoli_operatori WHERE id = ?').bind(Number(g('ruolo_id', 12))).first();
    if (!r) return vai('non_trovato', 'ruoli');
    let nome = `${r.nome} (copia)`, n = 2;
    while (await env.DB.prepare('SELECT id FROM ruoli_operatori WHERE nome = ?').bind(nome).first()) nome = `${r.nome} (copia ${n++})`;
    const ins = await env.DB.prepare("INSERT INTO ruoli_operatori (nome, descrizione, permessi_json, aggiornato_il, aggiornato_da) VALUES (?, ?, ?, datetime('now'), ?)").bind(nome, r.descrizione, r.permessi_json, chi).run();
    return Response.redirect(`${url.origin}/admin?view=6-1&tab=ruolo&id=${ins.meta.last_row_id}&msg=ruolo_duplicato`, 302);
  }
  if (azione === 'ruolo-elimina') {
    const rid = Number(g('ruolo_id', 12));
    const uso = await env.DB.prepare("SELECT COUNT(*) AS n FROM utenti_gestionale WHERE ruolo_id = ? AND ruolo != 'super_admin'").bind(rid).first();
    if (uso && uso.n > 0) return vai('ruolo_in_uso', 'ruoli');
    await env.DB.prepare('DELETE FROM ruoli_operatori WHERE id = ?').bind(rid).run();
    return vai('ruolo_eliminato', 'ruoli');
  }

  // ---- UTENTI ----
  const leggiRuoloScelto = async () => {
    const v = g('ruolo', 12);
    if (v === 'super_admin') return { ruolo: 'super_admin', ruolo_id: null };
    const r = await env.DB.prepare('SELECT id FROM ruoli_operatori WHERE id = ?').bind(Number(v) || -1).first();
    return r ? { ruolo: 'operatore', ruolo_id: r.id } : null;
  };
  const socioScelto = async () => {
    const s = g('socio_id', 60); if (!s) return null;
    const r = await env.DB.prepare('SELECT id FROM soci WHERE id = ?').bind(s).first().catch(() => null);
    return r ? String(r.id) : null;
  };
  const colore = () => { const c = g('avatar_colore', 7); return /^#[0-9a-f]{6}$/i.test(c) ? c : null; };

  if (azione === 'invita') {
    const nome = g('nome', 80), cognome = g('cognome', 80), email = g('email', 160).toLowerCase();
    const scelto = await leggiRuoloScelto();
    if (!nome || !cognome || !email || !scelto) return vai('dati_mancanti');
    if (!EMAIL_OK.test(email)) return vai('email_non_valida');
    if (scelto.ruolo === 'super_admin' && !eSuperAdmin(io)) return vai('solo_super');
    if (await env.DB.prepare('SELECT id FROM utenti_gestionale WHERE LOWER(email) = ?').bind(email).first()) return vai('email_esistente');
    const pw = passwordInutilizzabile();
    const ins = await env.DB.prepare("INSERT INTO utenti_gestionale (email, password_hash, password_salt, nome, cognome, ruolo, ruolo_id, attivo, avatar_colore, socio_id, creato_da) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)")
      .bind(email, pw.hash, pw.sale, nome, cognome, scelto.ruolo, scelto.ruolo_id, colore(), await socioScelto(), chi).run();
    const u = await env.DB.prepare('SELECT * FROM utenti_gestionale WHERE id = ?').bind(ins.meta.last_row_id).first();
    const esito = await mandaInvito(env, settings, url.origin, u);
    return esito.ok ? vai('invitato') : vai('invitato_noemail', 'utenti', '&det=' + encodeURIComponent(esito.errore || ''));
  }

  const uid = Number(g('utente_id', 12));
  const u = uid ? await env.DB.prepare('SELECT * FROM utenti_gestionale WHERE id = ?').bind(uid).first() : null;
  if (!u) return vai('non_trovato');
  const eraSuper = u.ruolo === 'super_admin';
  if (eraSuper && !eSuperAdmin(io)) return vai('solo_super');

  if (azione === 'reinvia') {
    const esito = await mandaInvito(env, settings, url.origin, u);
    return esito.ok ? vai('reinviato') : vai('invitato_noemail', 'utenti', '&det=' + encodeURIComponent(esito.errore || ''));
  }
  if (azione === 'sblocca') {
    if (!eBloccato(u)) { await env.DB.prepare('UPDATE utenti_gestionale SET tentativi_falliti = 0 WHERE id = ?').bind(uid).run(); return vai('non_bloccato'); }
    await env.DB.prepare('UPDATE utenti_gestionale SET tentativi_falliti = 0, bloccato_fino = NULL WHERE id = ?').bind(uid).run();
    await registraAttivita(env, { utente: io, request, area: '6', pagina: '6.1 Utenti & Permessi', azione: 'Account sbloccato prima dei 15 minuti', dettaglio: `${u.nome} ${u.cognome} <${u.email}>` });
    return vai('sbloccato');
  }
  if (azione === 'stato') {
    if (uid === mioId) return vai('te_stesso');
    const attivo = Number(u.attivo) ? 0 : 1;
    if (!attivo && eraSuper && (await contaSuperAttivi(env, uid)) < 1) return vai('ultimo_super');
    const st = [env.DB.prepare('UPDATE utenti_gestionale SET attivo = ? WHERE id = ?').bind(attivo, uid)];
    if (!attivo) st.push(env.DB.prepare('DELETE FROM sessioni_admin WHERE utente_id = ?').bind(uid));
    await env.DB.batch(st);
    return vai(attivo ? 'riattivato' : 'sospeso');
  }
  if (azione === 'elimina') {
    if (uid === mioId) return vai('te_stesso');
    if (eraSuper && (await contaSuperAttivi(env, uid)) < 1) return vai('ultimo_super');
    await env.DB.batch([
      env.DB.prepare('DELETE FROM sessioni_admin WHERE utente_id = ?').bind(uid),
      env.DB.prepare('DELETE FROM reset_password_token WHERE utente_id = ?').bind(uid),
      env.DB.prepare('DELETE FROM utenti_gestionale WHERE id = ?').bind(uid)
    ]);
    await registraAttivita(env, { utente: io, request, area: '6', pagina: '6.1 Utenti & Permessi', azione: 'Utente eliminato', dettaglio: `${u.nome} ${u.cognome} <${u.email}>` });
    return vai('eliminato');
  }
  if (azione === 'modifica') {
    const nome = g('nome', 80), cognome = g('cognome', 80), email = g('email', 160).toLowerCase();
    if (!nome || !cognome || !email) return vai('dati_mancanti');
    if (!EMAIL_OK.test(email)) return vai('email_non_valida');
    if (await env.DB.prepare('SELECT id FROM utenti_gestionale WHERE LOWER(email) = ? AND id != ?').bind(email, uid).first()) return vai('email_esistente');
    let scelto = f.has('ruolo') ? await leggiRuoloScelto() : null;
    if (!scelto) scelto = { ruolo: u.ruolo, ruolo_id: u.ruolo_id };
    const cambiaRuolo = scelto.ruolo !== u.ruolo || Number(scelto.ruolo_id || 0) !== Number(u.ruolo_id || 0);
    if (cambiaRuolo) {
      if (uid === mioId && !eSuperAdmin(io)) return vai('te_stesso');
      if (scelto.ruolo === 'super_admin' && !eSuperAdmin(io)) return vai('solo_super');
      if (eraSuper && scelto.ruolo !== 'super_admin' && (await contaSuperAttivi(env, uid)) < 1) return vai('ultimo_super');
    }
    const avatarUrl = g('avatar_url', 300);
    await env.DB.prepare('UPDATE utenti_gestionale SET nome = ?, cognome = ?, email = ?, ruolo = ?, ruolo_id = ?, socio_id = ?, avatar_colore = COALESCE(?, avatar_colore), avatar_url = ? WHERE id = ?')
      .bind(nome, cognome, email, scelto.ruolo, scelto.ruolo_id, await socioScelto(), colore(), /^(https:\/\/|\/media\/)/.test(avatarUrl) ? avatarUrl : null, uid).run();
    if (cambiaRuolo && f.get('avvisa') === '1' && u.ultimo_accesso && Number(u.attivo)) {
      const agg = await env.DB.prepare('SELECT * FROM utenti_gestionale WHERE id = ?').bind(uid).first();
      await mandaCambioRuolo(env, settings, url.origin, agg);
      return vai('modificato_email');
    }
    return vai('modificato');
  }
  return vai('non_trovato');
}