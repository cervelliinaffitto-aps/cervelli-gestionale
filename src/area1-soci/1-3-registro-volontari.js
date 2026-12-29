import { leggibileSu } from '../shared/aspetto-temi.js';
// src/area1-soci/1-3-registro-volontari.js
// Sezione 1.3 - Registro Volontari & Assicurazioni (art. 17 e 18 D.Lgs 117/2017, D.M. 6 ottobre 2021)
// Modulo isolato: crea da solo la tabella D1 se manca, gestisce lettura, salvataggio, cessazione ed eliminazione.

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

function dataIt(valore) {
  if (!valore) return '';
  const d = String(valore).slice(0, 10).split('-');
  return d.length === 3 ? `${d[2]}/${d[1]}/${d[0]}` : String(valore);
}

function oggiIso() {
  return new Date().toISOString().slice(0, 10);
}

function statoPolizza(v) {
  if (!v.polizza_scadenza) return { id: 'assente', label: 'Polizza assente', colore: '#ef4444' };
  const oggi = new Date(oggiIso());
  const scad = new Date(String(v.polizza_scadenza).slice(0, 10));
  const giorni = Math.round((scad - oggi) / 86400000);
  if (giorni < 0) return { id: 'scaduta', label: 'Scaduta il ' + dataIt(v.polizza_scadenza), colore: '#ef4444' };
  if (giorni <= 30) return { id: 'in_scadenza', label: 'Scade il ' + dataIt(v.polizza_scadenza), colore: '#f59e0b' };
  return { id: 'ok', label: 'Coperto fino al ' + dataIt(v.polizza_scadenza), colore: '#10b981' };
}

export async function ensureVolontariTable(env) {
  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS volontari (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      socio_id INTEGER,
      nome TEXT NOT NULL,
      cognome TEXT NOT NULL,
      codice_fiscale TEXT,
      data_nascita TEXT,
      luogo_nascita TEXT,
      residenza TEXT,
      telefono TEXT,
      email TEXT,
      sezione TEXT NOT NULL DEFAULT 'non_occasionale',
      attivita TEXT,
      data_inizio TEXT NOT NULL,
      data_fine TEXT,
      polizza_compagnia TEXT,
      polizza_numero TEXT,
      polizza_scadenza TEXT,
      note TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();
}

export async function loadRegistroVolontariView(env, settings = {}, msg = '', opzioni = {}) {
  let volontari = [];
  let soci = [];
  let messaggio = msg;
  try {
    await ensureVolontariTable(env);
    const res = await env.DB.prepare('SELECT * FROM volontari ORDER BY id ASC').all();
    volontari = res.results || [];
  } catch (err) {
    console.error('Errore lettura Registro Volontari:', err);
    messaggio = 'errore_db';
  }
  try {
    const resSoci = await env.DB.prepare(`
      SELECT id, nome, cognome, codice_fiscale, data_nascita, luogo_nascita, residenza_indirizzo, telefono, email
      FROM soci
      WHERE LOWER(COALESCE(stato_richiesta, '')) IN ('approvato', 'attivo')
      ORDER BY cognome ASC, nome ASC
    `).all();
    soci = resSoci.results || [];
  } catch (err) {
    console.warn('Elenco soci per collegamento volontari non disponibile:', err);
  }
  return renderRegistroVolontariView(volontari, soci, settings, messaggio, opzioni);
}

export async function handleVolontariPost(request, env, url) {
  const back = (m) => Response.redirect(`${url.origin}/admin?view=1-3&msg=${m}`, 302);
  try {
    await ensureVolontariTable(env);
    const f = await request.formData();
    const g = (k) => (f.get(k) || '').toString().trim();
    const id = g('volontario_id');

    if (url.pathname === '/admin/volontari/salva') {
      const nome = g('nome');
      const cognome = g('cognome');
      const dataInizio = g('data_inizio');
      if (!nome || !cognome || !dataInizio) return back('campi_mancanti');
      const sezione = g('sezione') === 'occasionale' ? 'occasionale' : 'non_occasionale';
      const valori = [
        g('socio_id') || null, nome, cognome, g('codice_fiscale').toUpperCase(), g('data_nascita'), g('luogo_nascita'),
        g('residenza'), g('telefono'), g('email'), sezione, g('attivita'), dataInizio, g('data_fine') || null,
        g('polizza_compagnia'), g('polizza_numero'), g('polizza_scadenza') || null, g('note')
      ];
      if (id) {
        await env.DB.prepare(`
          UPDATE volontari SET socio_id = ?, nome = ?, cognome = ?, codice_fiscale = ?, data_nascita = ?, luogo_nascita = ?,
            residenza = ?, telefono = ?, email = ?, sezione = ?, attivita = ?, data_inizio = ?, data_fine = ?,
            polizza_compagnia = ?, polizza_numero = ?, polizza_scadenza = ?, note = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `).bind(...valori, id).run();
        return back('modifica_ok');
      }
      await env.DB.prepare(`
        INSERT INTO volontari (socio_id, nome, cognome, codice_fiscale, data_nascita, luogo_nascita, residenza, telefono, email,
          sezione, attivita, data_inizio, data_fine, polizza_compagnia, polizza_numero, polizza_scadenza, note)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(...valori).run();
      return back('inserito_ok');
    }

    if (url.pathname === '/admin/volontari/cessa') {
      if (!id) return back('errore_azione');
      await env.DB.prepare('UPDATE volontari SET data_fine = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .bind(g('data_fine') || oggiIso(), id).run();
      return back('cessato_ok');
    }

    if (url.pathname === '/admin/volontari/elimina') {
      if (!id) return back('errore_azione');
      await env.DB.prepare('DELETE FROM volontari WHERE id = ?').bind(id).run();
      return back('eliminato_ok');
    }

    return back('errore_azione');
  } catch (err) {
    console.error('Errore azione Registro Volontari:', err);
    return back('errore_azione');
  }
}

export function renderRegistroVolontariView(volontari = [], soci = [], settings = {}, msg = '', opzioni = {}) {
  // Pacchetto I1-bis: pulsanti secondo i permessi del ruolo (6.1)
  const puoModificare = opzioni.puoModificare !== false;
  const puoEliminare = opzioni.puoEliminare !== false;
  const colore = settings.colore_area_1 || '#1E40AF';
  const coloreTesto = settings.testo_area_1 || leggibileSu(colore, '#1a1b24'); // stesso colore, leggibile come testo nel tema attivo
  const nomeAps = settings.nome_aps || 'Cervelli in Affitto APS';

  const attivi = volontari.filter(v => !v.data_fine);
  const nonOcc = attivi.filter(v => v.sezione !== 'occasionale').length;
  const occ = attivi.filter(v => v.sezione === 'occasionale').length;
  const allerta = attivi.filter(v => statoPolizza(v).id !== 'ok').length;
  const cessati = volontari.length - attivi.length;

  const messaggi = {
    inserito_ok: ['Volontario iscritto nel registro.', '#10b981'],
    modifica_ok: ['Dati del volontario aggiornati.', '#10b981'],
    cessato_ok: ['Cessazione registrata: il volontario resta nel registro con la data di fine attività.', '#10b981'],
    eliminato_ok: ['Riga eliminata dal registro.', '#f59e0b'],
    campi_mancanti: ['Nome, cognome e data di inizio attività sono obbligatori.', '#ef4444'],
    errore_azione: ['Operazione non riuscita. Riprova.', '#ef4444'],
    errore_db: ['Impossibile leggere il registro da D1.', '#ef4444']
  };
  const avviso = messaggi[msg]
    ? `<div style="background:${messaggi[msg][1]}1f;border:1px solid ${messaggi[msg][1]}66;color:#f4f4f5;padding:0.75rem 1rem;border-radius:8px;margin-bottom:1.25rem;font-size:0.88rem;">${messaggi[msg][0]}</div>`
    : '';

  const righe = volontari.map(v => {
    const p = statoPolizza(v);
    const cessato = Boolean(v.data_fine);
    const sez = v.sezione === 'occasionale' ? 'Occasionale' : 'Non occasionale';
    const filtro = cessato ? 'cessati' : (v.sezione === 'occasionale' ? 'occasionale' : 'non_occasionale');
    const cerca = `${v.nome} ${v.cognome} ${v.codice_fiscale || ''} ${v.attivita || ''}`.toLowerCase();
    return `
      <tr class="vol-row" data-filtro="${filtro}" data-cerca="${esc(cerca)}" data-id="${Number(v.id)}" tabindex="0" title="Apri la scheda completa" style="border-bottom:1px solid #1e2029;cursor:pointer;${cessato ? 'opacity:0.55;' : ''}">
        <td style="padding:0.7rem;color:#a1a1aa;font-variant-numeric:tabular-nums;">${v.id}</td>
        <td style="padding:0.7rem;"><div style="font-weight:600;color:#f4f4f5;">${esc(v.cognome)} ${esc(v.nome)}</div><div style="font-size:0.75rem;color:#71717a;">${esc(v.codice_fiscale || 'CF mancante')}${v.socio_id ? ' · Socio' : ' · Non socio'}</div></td>
        <td style="padding:0.7rem;font-size:0.82rem;color:#d4d4d8;">${sez}</td>
        <td style="padding:0.7rem;font-size:0.82rem;color:#d4d4d8;">${esc(v.attivita || '—')}</td>
        <td style="padding:0.7rem;font-size:0.82rem;color:#d4d4d8;">${dataIt(v.data_inizio)}${cessato ? `<div style="font-size:0.75rem;color:#f87171;">Cessato il ${dataIt(v.data_fine)}</div>` : ''}</td>
        <td style="padding:0.7rem;"><span style="font-size:0.74rem;font-weight:600;color:${p.colore};background:${p.colore}1f;border:1px solid ${p.colore}55;padding:2px 8px;border-radius:999px;white-space:nowrap;">${p.label}</span></td>
        <td style="padding:0.7rem;text-align:right;white-space:nowrap;">
          <button type="button" class="vol-btn" data-apri="${Number(v.id)}">Apri 🔍</button>
        </td>
      </tr>`;
  }).join('');

  const opzioniSoci = soci.map(s => `<option value="${s.id}">${esc(s.cognome)} ${esc(s.nome)}${s.codice_fiscale ? ' — ' + esc(s.codice_fiscale) : ''}</option>`).join('');
  const datiJson = JSON.stringify({ volontari, soci, nomeAps }).replace(/</g, '\\u003c');

  const campo = (label, name, type = 'text', extra = '') => `
    <label style="display:flex;flex-direction:column;gap:0.3rem;font-size:0.78rem;color:#a1a1aa;">${label}
      <input type="${type}" name="${name}" id="vol-${name}" ${extra} class="vol-input" />
    </label>`;
  const campoLargo = (label, name, type = 'text', extra = '') => campo(label, name, type, extra).replace('<label style="', '<label class="vol-largo" style="');

  return `
  <style>
    .vol-btn { background:#181922; border:1px solid #272a37; color:#e4e4e7; padding:0.35rem 0.7rem; border-radius:6px; font-size:0.76rem; cursor:pointer; margin-left:0.25rem; }
    .vol-btn:hover { border-color:${colore}; }
    .vol-btn-danger:hover { border-color:#ef4444; color:#fca5a5; }
    .vol-input { width:100%; box-sizing:border-box; min-width:0; background:#0d0e13; border:1px solid #272a37; color:#f4f4f5; padding:0.55rem 0.65rem; border-radius:6px; font-size:0.86rem; font-family:inherit; }
    .vol-grid .vol-largo { grid-column:span 2; }
    @media (max-width:520px) { .vol-grid .vol-largo { grid-column:auto; } }
    .vol-row:hover td { background:rgba(255,255,255,0.025); }
    .vol-row:focus-visible { outline:2px solid ${colore}; outline-offset:-2px; }
    /* Pacchetto I1-bis: scheda completa del volontario (stesso stile dei popup di 1.1 e 1.2) */
    .vol-sez { background:#0d0e13; border:1px solid #1e2029; border-radius:10px; padding:0.9rem 1rem; margin-top:0.85rem; }
    .vol-sez h4 { margin:0 0 0.6rem; font-size:0.78rem; text-transform:uppercase; letter-spacing:0.05em; color:${coloreTesto}; }
    .vol-prop { display:grid; grid-template-columns:minmax(130px,38%) 1fr; gap:0.6rem; padding:0.35rem 0; border-bottom:1px dashed #1e2029; font-size:0.86rem; }
    .vol-prop:last-child { border-bottom:none; }
    .vol-prop span:first-child { color:#a1a1aa; }
    .vol-prop span:last-child { color:#f4f4f5; overflow-wrap:anywhere; }
    .vol-azioni { display:flex; justify-content:space-between; gap:0.6rem; flex-wrap:wrap; margin-top:1.25rem; padding-top:1rem; border-top:1px solid #272a37; }
    .vol-azioni > div { display:flex; gap:0.5rem; flex-wrap:wrap; }
    .vol-btn-pieno { background:${colore}; border:1px solid ${colore}; color:#fff; padding:0.55rem 1rem; border-radius:8px; font-weight:600; font-size:0.84rem; cursor:pointer; }
    .vol-btn-ambra { background:rgba(245,158,11,0.12); border:1px solid #f59e0b; color:#fcd34d; padding:0.55rem 1rem; border-radius:8px; font-weight:600; font-size:0.84rem; cursor:pointer; }
    .vol-btn-rosso { background:rgba(239,68,68,0.12); border:1px solid #ef4444; color:#fca5a5; padding:0.55rem 1rem; border-radius:8px; font-weight:600; font-size:0.84rem; cursor:pointer; }
    .vol-btn-ambra:hover { background:rgba(245,158,11,0.25); } .vol-btn-rosso:hover { background:rgba(239,68,68,0.25); color:#fff; }
    body.light-theme .vol-sez { background:#f8fafc !important; border-color:#e2e8f0 !important; }
    body.light-theme .vol-prop { border-color:#e2e8f0 !important; }
    body.light-theme .vol-prop span:first-child { color:#475569 !important; }
    body.light-theme .vol-prop span:last-child { color:#0f172a !important; }
    body.light-theme .vol-btn-ambra { background:#fffbeb !important; color:#92400e !important; }
    body.light-theme .vol-btn-rosso { background:#fef2f2 !important; color:#b91c1c !important; }
    .vol-input:focus { outline:none; border-color:${colore}; }
    .vol-tab { background:transparent; border:1px solid #272a37; color:#a1a1aa; padding:0.45rem 0.9rem; border-radius:999px; font-size:0.8rem; cursor:pointer; }
    .vol-tab.attivo { background:${colore}; border-color:${colore}; color:#fff; }
    .vol-modal { position:fixed; inset:0; background:rgba(0,0,0,0.7); display:none; align-items:flex-start; justify-content:center; padding:2rem 1rem; overflow-y:auto; z-index:1000; }
    .vol-modal.aperta { display:flex; }
    .vol-box { background:#111218; border:1px solid #272a37; border-top:3px solid ${colore}; border-radius:12px; padding:1.5rem; width:100%; max-width:760px; }
    .vol-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(210px,1fr)); gap:0.85rem; }
    .vol-legend { font-size:0.72rem; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:${coloreTesto}; margin:1.1rem 0 0.6rem; }
    body.light-theme .vol-box, body.light-theme .vol-card, body.light-theme .vol-table-wrap { background:#ffffff !important; border-color:#e2e8f0 !important; }
    body.light-theme .vol-input, body.light-theme .vol-btn { background:#f8fafc; border-color:#cbd5e1; color:#0f172a; }
    body.light-theme .vol-row td, body.light-theme .vol-row td div { color:#1e293b !important; }
    body.light-theme .vol-titolo { color:#0f172a !important; }
  </style>

  <div style="max-width:1150px;margin:0 auto;padding-bottom:2rem;">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;flex-wrap:wrap;margin-bottom:1.25rem;">
      <div>
        <div style="font-size:0.78rem;text-transform:uppercase;font-weight:700;color:${coloreTesto};letter-spacing:0.05em;">Sezione 1.3</div>
        <h2 class="vol-titolo" style="font-family:'Outfit',sans-serif;font-size:1.55rem;color:#fff;margin:0.2rem 0 0.35rem;">Registro Volontari &amp; Assicurazioni</h2>
        <p style="color:#a1a1aa;font-size:0.86rem;margin:0;max-width:680px;">Art. 17 e 18 D.Lgs 117/2017 e D.M. 6 ottobre 2021: volontari non occasionali (obbligatori) e sezione separata per gli occasionali. Solo chi è iscritto qui risulta coperto dalla polizza dell'associazione.</p>
      </div>
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
        <button type="button" class="vol-btn" onclick="volStampa()">🖨️ Stampa registro</button>
        <button type="button" class="vol-btn" onclick="volCsv()">⬇️ CSV per assicurazione</button>
        ${puoModificare ? '' : '<!-- '}<button type="button" onclick="volApriNuovo()" style="background:${colore};border:none;color:#fff;padding:0.55rem 1rem;border-radius:8px;font-weight:600;font-size:0.85rem;cursor:pointer;">+ Nuovo volontario</button>${puoModificare ? '' : ' -->'}
      </div>
    </div>

    ${avviso}

    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:0.85rem;margin-bottom:1.25rem;">
      <div class="vol-card" style="background:#111218;border:1px solid #1e2029;border-radius:10px;padding:1rem;"><div style="font-size:1.6rem;font-weight:700;color:${colore};">${nonOcc}</div><div style="font-size:0.78rem;color:#a1a1aa;">Non occasionali attivi</div></div>
      <div class="vol-card" style="background:#111218;border:1px solid #1e2029;border-radius:10px;padding:1rem;"><div style="font-size:1.6rem;font-weight:700;color:${colore};">${occ}</div><div style="font-size:0.78rem;color:#a1a1aa;">Occasionali attivi</div></div>
      <div class="vol-card" style="background:#111218;border:1px solid #1e2029;border-radius:10px;padding:1rem;"><div style="font-size:1.6rem;font-weight:700;color:${allerta ? '#f59e0b' : '#10b981'};">${allerta}</div><div style="font-size:0.78rem;color:#a1a1aa;">Polizze assenti, scadute o in scadenza (30 gg)</div></div>
      <div class="vol-card" style="background:#111218;border:1px solid #1e2029;border-radius:10px;padding:1rem;"><div style="font-size:1.6rem;font-weight:700;color:#71717a;">${cessati}</div><div style="font-size:0.78rem;color:#a1a1aa;">Cessati (restano nel registro)</div></div>
    </div>

    <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;margin-bottom:0.85rem;">
      <button type="button" class="vol-tab attivo" data-tab="attivi" onclick="volFiltra('attivi', this)">Attivi</button>
      <button type="button" class="vol-tab" data-tab="non_occasionale" onclick="volFiltra('non_occasionale', this)">Non occasionali</button>
      <button type="button" class="vol-tab" data-tab="occasionale" onclick="volFiltra('occasionale', this)">Occasionali</button>
      <button type="button" class="vol-tab" data-tab="cessati" onclick="volFiltra('cessati', this)">Cessati</button>
      <button type="button" class="vol-tab" data-tab="tutti" onclick="volFiltra('tutti', this)">Tutti</button>
      <input type="search" id="vol-cerca" class="vol-input" placeholder="Cerca nome, CF o attività…" oninput="volApplica()" style="margin-left:auto;min-width:240px;" />
    </div>

    <div class="vol-table-wrap" style="background:#111218;border:1px solid #1e2029;border-radius:10px;overflow-x:auto;">
      <table style="width:100%;border-collapse:collapse;">
        <thead><tr style="text-align:left;font-size:0.72rem;text-transform:uppercase;letter-spacing:0.04em;color:#71717a;border-bottom:1px solid #272a37;">
          <th style="padding:0.7rem;">N°</th><th style="padding:0.7rem;">Volontario</th><th style="padding:0.7rem;">Sezione</th><th style="padding:0.7rem;">Attività</th><th style="padding:0.7rem;">Inizio</th><th style="padding:0.7rem;">Assicurazione</th><th></th>
        </tr></thead>
        <tbody>${righe}</tbody>
      </table>
      <div id="vol-vuoto" style="display:none;padding:2rem;text-align:center;color:#71717a;font-size:0.88rem;">Nessun volontario in questa vista.</div>
    </div>

    <p style="font-size:0.76rem;color:#71717a;margin-top:1rem;line-height:1.5;">Nota normativa: il registro ufficiale deve essere inalterabile. Usa "Stampa registro" per trascriverlo sul registro cartaceo vidimato, oppure salvalo in PDF e firmalo digitalmente con marca temporale almeno una volta l'anno. Per chi smette usa "Cessa" (resta traccia); "Elimina" serve solo a correggere inserimenti errati o a ripulire i dati di test.</p>
  </div>

  <!-- Modale inserimento / modifica -->
  <div class="vol-modal" id="vol-modal-form">
    <form class="vol-box" method="POST" action="/admin/volontari/salva">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 id="vol-form-titolo" class="vol-titolo" style="margin:0;color:#fff;font-size:1.15rem;">Nuovo volontario</h3>
        <button type="button" class="vol-btn" onclick="volChiudi()">✕</button>
      </div>
      <input type="hidden" name="volontario_id" id="vol-volontario_id" />

      <div class="vol-legend">Collegamento al Libro Soci (facoltativo)</div>
      <select name="socio_id" id="vol-socio_id" class="vol-input" style="width:100%;" onchange="volPrecompila(this.value)">
        <option value="">— Volontario non socio / inserimento manuale —</option>
        ${opzioniSoci}
      </select>

      <div class="vol-legend">Dati anagrafici (obbligatori per il D.M. 6/10/2021)</div>
      <div class="vol-grid">
        ${campo('Nome *', 'nome', 'text', 'required')}
        ${campo('Cognome *', 'cognome', 'text', 'required')}
        ${campo('Codice fiscale', 'codice_fiscale', 'text', 'maxlength="16" style="text-transform:uppercase;"')}
        ${campo('Data di nascita', 'data_nascita', 'date')}
        ${campo('Luogo di nascita', 'luogo_nascita')}
        ${campo('Telefono', 'telefono', 'tel')}
        ${campoLargo('Residenza o domicilio', 'residenza')}
        ${campoLargo('Email', 'email', 'email')}
      </div>

      <div class="vol-legend">Attività di volontariato</div>
      <div class="vol-grid">
        <label style="display:flex;flex-direction:column;gap:0.3rem;font-size:0.78rem;color:#a1a1aa;">Sezione del registro *
          <select name="sezione" id="vol-sezione" class="vol-input">
            <option value="non_occasionale">Non occasionale (obbligatoria)</option>
            <option value="occasionale">Occasionale (sezione separata)</option>
          </select>
        </label>
        ${campo('Attività svolta', 'attivita', 'text', 'placeholder="es. tecnico luci"')}
        ${campo('Data inizio attività *', 'data_inizio', 'date', 'required')}
        ${campo('Data fine attività', 'data_fine', 'date')}
      </div>

      <div class="vol-legend">Copertura assicurativa (art. 18 CTS)</div>
      <div class="vol-grid">
        ${campo('Compagnia / polizza', 'polizza_compagnia', 'text', 'placeholder="Es. Polizza UILT collettiva"')}
        ${campo('Numero polizza', 'polizza_numero')}
        ${campo('Scadenza copertura', 'polizza_scadenza', 'date')}
      </div>

      <div class="vol-legend">Note</div>
      <textarea name="note" id="vol-note" class="vol-input" rows="2" style="width:100%;box-sizing:border-box;"></textarea>

      <div style="display:flex;justify-content:flex-end;gap:0.5rem;margin-top:1.25rem;">
        <button type="button" class="vol-btn" onclick="volChiudi()">Annulla</button>
        <button type="submit" style="background:${colore};border:none;color:#fff;padding:0.55rem 1.1rem;border-radius:8px;font-weight:600;cursor:pointer;">Salva nel registro</button>
      </div>
    </form>
  </div>

  <!-- Pacchetto I1-bis: scheda completa del volontario -->
  <div class="vol-modal" id="vol-modal-scheda" role="dialog" aria-modal="true" aria-labelledby="vol-scheda-titolo">
    <div class="vol-box">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;">
        <div>
          <h3 id="vol-scheda-titolo" class="vol-titolo" style="margin:0;color:#fff;font-size:1.2rem;"></h3>
          <div id="vol-scheda-sotto" style="font-size:0.8rem;color:#a1a1aa;margin-top:0.25rem;"></div>
        </div>
        <button type="button" class="vol-btn" onclick="volChiudi()" aria-label="Chiudi">✕</button>
      </div>
      <div id="vol-scheda-corpo"></div>
      <div class="vol-azioni">
        <div>${puoEliminare ? '<button type="button" class="vol-btn-rosso" id="vol-scheda-elimina">🗑️ Elimina</button>' : ''}</div>
        <div>
          ${puoModificare ? '<button type="button" class="vol-btn-ambra" id="vol-scheda-cessa">⏹️ Registra cessazione</button>' : ''}
          ${puoModificare ? '<button type="button" class="vol-btn-pieno" id="vol-scheda-modifica">✏️ Modifica</button>' : ''}
        </div>
      </div>
    </div>
  </div>

  <!-- Modale cessazione -->
  <div class="vol-modal" id="vol-modal-cessa">
    <form class="vol-box" method="POST" action="/admin/volontari/cessa" style="max-width:420px;">
      <h3 class="vol-titolo" style="margin:0 0 0.5rem;color:#fff;font-size:1.1rem;">Registra cessazione</h3>
      <p id="vol-cessa-nome" style="color:#a1a1aa;font-size:0.86rem;margin:0 0 1rem;"></p>
      <input type="hidden" name="volontario_id" id="vol-cessa-id" />
      <label style="display:flex;flex-direction:column;gap:0.3rem;font-size:0.78rem;color:#a1a1aa;">Data fine attività
        <input type="date" name="data_fine" id="vol-cessa-data" class="vol-input" required />
      </label>
      <div style="display:flex;justify-content:flex-end;gap:0.5rem;margin-top:1.25rem;">
        <button type="button" class="vol-btn" onclick="volChiudi()">Annulla</button>
        <button type="submit" style="background:#b45309;border:none;color:#fff;padding:0.55rem 1.1rem;border-radius:8px;font-weight:600;cursor:pointer;">Conferma cessazione</button>
      </div>
    </form>
  </div>

  <form id="vol-form-elimina" method="POST" action="/admin/volontari/elimina" style="display:none;"><input type="hidden" name="volontario_id" id="vol-elimina-id" /></form>

  <script type="application/json" id="vol-dati">${datiJson}</script>
  <script>
    (function () {
      var DATI = JSON.parse(document.getElementById('vol-dati').textContent);
      var filtroCorrente = 'attivi';
      var CAMPI = ['nome','cognome','codice_fiscale','data_nascita','luogo_nascita','residenza','telefono','email','sezione','attivita','data_inizio','data_fine','polizza_compagnia','polizza_numero','polizza_scadenza','note','socio_id','volontario_id'];

      function trova(id) { return DATI.volontari.find(function (v) { return String(v.id) === String(id); }); }
      function set(nome, valore) { var el = document.getElementById('vol-' + nome); if (el) el.value = valore == null ? '' : String(valore).slice(0, nome.indexOf('data') === 0 || nome === 'polizza_scadenza' ? 10 : 9999); }
      function oggi() { return new Date().toISOString().slice(0, 10); }
      function dataIt(v) { if (!v) return ''; var d = String(v).slice(0, 10).split('-'); return d.length === 3 ? d[2] + '/' + d[1] + '/' + d[0] : v; }
      function cella(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

      window.volApplica = function () {
        var q = (document.getElementById('vol-cerca').value || '').toLowerCase().trim();
        var visibili = 0;
        document.querySelectorAll('.vol-row').forEach(function (r) {
          var f = r.getAttribute('data-filtro');
          var okFiltro = filtroCorrente === 'tutti' || (filtroCorrente === 'attivi' ? f !== 'cessati' : f === filtroCorrente);
          var okCerca = !q || r.getAttribute('data-cerca').indexOf(q) !== -1;
          var mostra = okFiltro && okCerca;
          r.style.display = mostra ? '' : 'none';
          if (mostra) visibili++;
        });
        document.getElementById('vol-vuoto').style.display = visibili ? 'none' : 'block';
      };
      window.volFiltra = function (filtro, btn) {
        filtroCorrente = filtro;
        document.querySelectorAll('.vol-tab').forEach(function (b) { b.classList.remove('attivo'); });
        btn.classList.add('attivo');
        volApplica();
      };
      window.volChiudi = function () { document.querySelectorAll('.vol-modal').forEach(function (m) { m.classList.remove('aperta'); }); };
      window.volApriNuovo = function () {
        CAMPI.forEach(function (c) { set(c, ''); });
        set('sezione', 'non_occasionale');
        set('data_inizio', oggi());
        document.getElementById('vol-form-titolo').textContent = 'Nuovo volontario';
        document.getElementById('vol-modal-form').classList.add('aperta');
      };
      window.volApriModifica = function (id) {
        var v = trova(id); if (!v) return;
        CAMPI.forEach(function (c) { set(c, c === 'volontario_id' ? v.id : v[c]); });
        document.getElementById('vol-form-titolo').textContent = 'Modifica: ' + v.cognome + ' ' + v.nome;
        document.getElementById('vol-modal-form').classList.add('aperta');
      };
      window.volPrecompila = function (socioId) {
        var s = DATI.soci.find(function (x) { return String(x.id) === String(socioId); });
        if (!s) return;
        set('nome', s.nome); set('cognome', s.cognome); set('codice_fiscale', s.codice_fiscale);
        set('data_nascita', s.data_nascita); set('luogo_nascita', s.luogo_nascita);
        set('residenza', s.residenza_indirizzo); set('telefono', s.telefono); set('email', s.email);
      };
      var schedaId = null;
      window.volApriScheda = function (id) {
        var v = trova(id); if (!v) return;
        schedaId = v.id;
        var riga = function (et, val) { return '<div class="vol-prop"><span>' + et + '</span><span>' + (val ? cella(val) : '—') + '</span></div>'; };
        var p = DATI.stati && DATI.stati[v.id];
        document.getElementById('vol-scheda-titolo').textContent = (v.cognome || '') + ' ' + (v.nome || '');
        document.getElementById('vol-scheda-sotto').textContent = 'Iscrizione n. ' + v.id + ' · ' + (v.sezione === 'occasionale' ? 'Sezione occasionali' : 'Sezione non occasionali') + (v.socio_id ? ' · Socio' : ' · Non socio') + (v.data_fine ? ' · CESSATO il ' + dataIt(v.data_fine) : '');
        document.getElementById('vol-scheda-corpo').innerHTML =
          '<div class="vol-sez"><h4>Dati anagrafici</h4>' + riga('Codice fiscale', v.codice_fiscale) + riga('Nascita', [dataIt(v.data_nascita), v.luogo_nascita].filter(Boolean).join(' – ')) + riga('Residenza o domicilio', v.residenza) + riga('Telefono', v.telefono) + riga('Email', v.email) + '</div>' +
          '<div class="vol-sez"><h4>Attività di volontariato</h4>' + riga('Attività svolta', v.attivita) + riga('Inizio attività', dataIt(v.data_inizio)) + riga('Fine attività', dataIt(v.data_fine)) + '</div>' +
          '<div class="vol-sez"><h4>Copertura assicurativa (art. 18 CTS)</h4>' + riga('Compagnia / polizza', v.polizza_compagnia) + riga('Numero polizza', v.polizza_numero) + riga('Scadenza copertura', dataIt(v.polizza_scadenza)) + '</div>' +
          (v.note ? '<div class="vol-sez"><h4>Note</h4><div style="font-size:0.86rem;white-space:pre-wrap;">' + cella(v.note) + '</div></div>' : '');
        var bc = document.getElementById('vol-scheda-cessa'); if (bc) bc.style.display = v.data_fine ? 'none' : '';
        document.getElementById('vol-modal-scheda').classList.add('aperta');
      };
      function dallaScheda(fn) { var id = schedaId; volChiudi(); fn(id); }
      var bMod = document.getElementById('vol-scheda-modifica'); if (bMod) bMod.addEventListener('click', function () { dallaScheda(volApriModifica); });
      var bCes = document.getElementById('vol-scheda-cessa'); if (bCes) bCes.addEventListener('click', function () { dallaScheda(volApriCessa); });
      var bEl = document.getElementById('vol-scheda-elimina'); if (bEl) bEl.addEventListener('click', function () { var id = schedaId; volElimina(id); });
      document.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-apri]');
        var r = b || (e.target.closest && e.target.closest('.vol-row'));
        if (r) volApriScheda(r.getAttribute('data-apri') || r.getAttribute('data-id'));
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { volChiudi(); return; }
        if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('vol-row')) { e.preventDefault(); volApriScheda(e.target.getAttribute('data-id')); }
      });
      window.volApriCessa = function (id) {
        var v = trova(id); if (!v) return;
        document.getElementById('vol-cessa-id').value = v.id;
        document.getElementById('vol-cessa-data').value = oggi();
        document.getElementById('vol-cessa-nome').textContent = v.cognome + ' ' + v.nome + ' resterà nel registro con la data di fine attività.';
        document.getElementById('vol-modal-cessa').classList.add('aperta');
      };
      window.volElimina = function (id) {
        var v = trova(id); if (!v) return;
        if (!confirm('Eliminare definitivamente ' + v.cognome + ' ' + v.nome + ' dal registro?\\n\\nUsa questa funzione solo per errori di inserimento o dati di test. Per chi smette usa "Cessa".')) return;
        document.getElementById('vol-elimina-id').value = v.id;
        document.getElementById('vol-form-elimina').submit();
      };
      window.volCsv = function () {
        var sep = ';';
        var righe = [['N','Cognome','Nome','Codice fiscale','Data nascita','Luogo nascita','Residenza','Sezione','Attivita','Data inizio','Data fine','Compagnia','Numero polizza','Scadenza polizza'].join(sep)];
        DATI.volontari.forEach(function (v) {
          righe.push([v.id, v.cognome, v.nome, v.codice_fiscale, dataIt(v.data_nascita), v.luogo_nascita, v.residenza, v.sezione === 'occasionale' ? 'Occasionale' : 'Non occasionale', v.attivita, dataIt(v.data_inizio), dataIt(v.data_fine), v.polizza_compagnia, v.polizza_numero, dataIt(v.polizza_scadenza)]
            .map(function (x) { return '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"'; }).join(sep));
        });
        var blob = new Blob(['\\ufeff' + righe.join(String.fromCharCode(13, 10))], { type: 'text/csv;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'registro-volontari-' + oggi() + '.csv';
        a.click();
      };
      window.volStampa = function () {
        function sezione(titolo, lista) {
          var h = '<h2>' + titolo + '</h2><table><thead><tr><th>N°</th><th>Cognome e nome</th><th>Codice fiscale</th><th>Nascita</th><th>Residenza / domicilio</th><th>Inizio</th><th>Fine</th></tr></thead><tbody>';
          if (!lista.length) h += '<tr><td colspan="7" style="text-align:center;color:#666;">Nessuna iscrizione</td></tr>';
          lista.forEach(function (v) {
            h += '<tr><td>' + v.id + '</td><td>' + cella(v.cognome + ' ' + v.nome) + '</td><td>' + cella(v.codice_fiscale) + '</td><td>' + cella(dataIt(v.data_nascita)) + (v.luogo_nascita ? ' – ' + cella(v.luogo_nascita) : '') + '</td><td>' + cella(v.residenza) + '</td><td>' + dataIt(v.data_inizio) + '</td><td>' + dataIt(v.data_fine) + '</td></tr>';
          });
          return h + '</tbody></table>';
        }
        var non = DATI.volontari.filter(function (v) { return v.sezione !== 'occasionale'; });
        var occ = DATI.volontari.filter(function (v) { return v.sezione === 'occasionale'; });
        var w = window.open('', '_blank');
        w.document.write('<!DOCTYPE html><html lang="it"><head><meta charset="UTF-8"><title>Registro Volontari</title><style>body{font-family:Arial,sans-serif;color:#111;padding:24px;font-size:12px}h1{font-size:18px;margin:0}h2{font-size:14px;margin:24px 0 8px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #999;padding:5px 6px;text-align:left;vertical-align:top}th{background:#eee}.sub{color:#555;margin-top:4px}@media print{h2{page-break-before:auto}}</style></head><body>'
          + '<h1>Registro dei Volontari — ' + cella(DATI.nomeAps) + '</h1><div class="sub">Art. 17 D.Lgs 117/2017 e D.M. 6 ottobre 2021 · Stampato il ' + dataIt(oggi()) + '</div>'
          + sezione('Sezione A — Volontari non occasionali', non)
          + sezione('Sezione B — Volontari occasionali (sezione separata)', occ)
          + '</body></html>');
        w.document.close();
        w.focus();
        w.print();
      };
      document.querySelectorAll('.vol-modal').forEach(function (m) { m.addEventListener('click', function (e) { if (e.target === m) volChiudi(); }); });
      volApplica();
    })();
  </script>
  `;
}
