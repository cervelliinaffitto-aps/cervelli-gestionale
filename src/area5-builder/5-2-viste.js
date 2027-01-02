// src/area5-builder/5-2-viste.js
// Sezione 5.2 · PAGINE: messaggi, schede, elenco dei template, editor e registro invii.
// PACCHETTO R2 (01/01/2027): diviso da 5-2-template-email.js senza cambiare il comportamento.

import { TEMPLATE_SISTEMA, VARIABILI_EMAIL, BLOCCHI_EMAIL, EVENTI_EMAIL, DESTINATARI_EMAIL, PER_CHI } from '../shared/notifiche-email.js';
import { clientEditor, clientElenco } from './5-2-client.js';
import { CATEGORIE, ESITI, MAX_VERSIONI, NON_DISATTIVABILI, TONI, badgePerChi, dataIt, esc, filtriRegistro, jsonSicuro, perChiValido } from './5-2-dati.js';
import { stili } from './5-2-stili.js';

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

function schede(attiva) {
  return `<nav class="et-schede"><a class="et-scheda ${attiva === 'template' ? 'attiva' : ''}" href="/admin?view=5-2">✉️ Template</a><a class="et-scheda ${attiva === 'registro' ? 'attiva' : ''}" href="/admin?view=5-2&scheda=registro">📒 Registro invii</a></nav>`;
}

/* ------------------------------ VISTA ELENCO ------------------------------ */
export async function vistaElenco(env, settings, url) {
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

/* ------------------------------ VISTA EDITOR ------------------------------ */
export async function vistaEditor(env, settings, url, tpl) {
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

/* ------------------------------ VISTA REGISTRO ------------------------------ */
export async function vistaRegistro(env, settings, url) {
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
