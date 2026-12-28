// src/area1-soci/1-4-registro-minori.js
// Sezione 1.4 - Registro Minori, Tutori & Consensi (deleghe al ritiro, privacy GDPR art. 8, liberatoria immagini)
// Modulo isolato: crea da solo la tabella consensi_minori se manca. Non modifica la struttura di soci, tutori e deleghe_ritiro.
import { pannelloAllegati, SCRIPT_ALLEGATI } from '../shared/allegati.js';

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

function eta(dataNascita) {
  if (!dataNascita) return null;
  const n = new Date(String(dataNascita).slice(0, 10));
  if (isNaN(n)) return null;
  const o = new Date();
  let anni = o.getFullYear() - n.getFullYear();
  const m = o.getMonth() - n.getMonth();
  if (m < 0 || (m === 0 && o.getDate() < n.getDate())) anni--;
  return anni;
}

export async function ensureConsensiTable(env) {
  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS consensi_minori (
      socio_id INTEGER PRIMARY KEY,
      consenso_statuto INTEGER NOT NULL DEFAULT 0,
      consenso_privacy INTEGER NOT NULL DEFAULT 0,
      consenso_foto INTEGER NOT NULL DEFAULT 0,
      uscita_autonoma INTEGER NOT NULL DEFAULT 0,
      modalita_raccolta TEXT DEFAULT 'online',
      data_raccolta TEXT,
      note TEXT,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();
}

// Chiamata dal wizard pubblico: registra i consensi spuntati dal genitore al momento della domanda.
export async function salvaConsensiDaWizard(env, socioId, formData) {
  if (!socioId) return;
  try {
    await ensureConsensiTable(env);
    const s = (k) => (formData.get(k) ? 1 : 0);
    // Liberatoria foto: 1 = Sì, 0 = NO esplicito, -1 = non indicata (si distingue il "no" dalla dimenticanza)
    const vf = String(formData.get('consenso_foto') || '').toLowerCase();
    const foto = vf === 'no' ? 0 : (vf ? 1 : -1);
    await env.DB.prepare(`
      INSERT INTO consensi_minori (socio_id, consenso_statuto, consenso_privacy, consenso_foto, modalita_raccolta, data_raccolta)
      VALUES (?, ?, ?, ?, 'online', ?)
      ON CONFLICT(socio_id) DO UPDATE SET consenso_statuto = excluded.consenso_statuto, consenso_privacy = excluded.consenso_privacy,
        consenso_foto = excluded.consenso_foto, modalita_raccolta = 'online', data_raccolta = excluded.data_raccolta, updated_at = CURRENT_TIMESTAMP
    `).bind(socioId, s('consenso_statuto'), s('consenso_privacy'), foto, oggiIso()).run();
  } catch (err) {
    console.error('Consensi wizard non salvati:', err);
  }
}

// PACCHETTO I1 (28/12/2026): nella scheda del minore, riquadro «Documenti firmati» (deleghe al ritiro, liberatorie foto,
// uscita autonoma, consensi firmati) con le scansioni riservate su R2 (shared/allegati.js).
export async function loadRegistroMinoriView(env, settings = {}, msg = '', opzioni = {}) {
  let minori = [];
  let deleghe = [];
  let errore = '';
  try { await ensureConsensiTable(env); } catch (e) { console.error(e); }
  // Lettura "a prova di schema": soci, tutori e consensi letti separatamente e uniti qui,
  // così una colonna mancante in D1 (es. grado_parentela) non blocca più l'intero registro.
  try {
    const rs = await env.DB.prepare('SELECT * FROM soci ORDER BY cognome COLLATE NOCASE, nome COLLATE NOCASE').all();
    let tutori = [];
    try { tutori = (await env.DB.prepare('SELECT * FROM tutori').all()).results || []; } catch (e) { console.warn('Tabella tutori non leggibile:', e); }
    let consensi = [];
    try { consensi = (await env.DB.prepare('SELECT * FROM consensi_minori').all()).results || []; } catch (e) { console.warn('Tabella consensi_minori non leggibile:', e); }
    const tutoreDi = (id) => tutori.find(t => String(t.id) === String(id)) || {};
    const consensoDi = (id) => consensi.find(c => String(c.socio_id) === String(id)) || {};
    minori = (rs.results || [])
      .filter(s => s.tutore_id || String(s.tipo_socio || '').toLowerCase() === 'minore' || ((eta(s.data_nascita) ?? 99) < 18))
      .map(s => {
        const t = tutoreDi(s.tutore_id);
        const c = consensoDi(s.id);
        const stato = String(s.stato_richiesta || '').toLowerCase();
        return {
          ...s,
          numero_tessera: s.numero_tessera_aps || s.numero_tessera || '',
          stato_ammissione: (stato === 'approvato' || stato === 'attivo') ? 'approvato' : 'in_attesa',
          tutore_nome: t.nome || '', tutore_cognome: t.cognome || '', tutore_codice_fiscale: t.codice_fiscale || '',
          tutore_telefono: t.telefono || '', tutore_email: t.email || '', tutore_grado_parentela: t.grado_parentela || '',
          consenso_statuto: c.consenso_statuto, consenso_privacy: c.consenso_privacy, consenso_foto: c.consenso_foto,
          uscita_autonoma: c.uscita_autonoma, modalita_raccolta: c.modalita_raccolta, data_raccolta: c.data_raccolta, consensi_note: c.note
        };
      });
  } catch (err) {
    console.error('Lettura Registro Minori non riuscita:', err);
    errore = 'errore_db';
  }
  try {
    const r = await env.DB.prepare('SELECT rowid AS rid, socio_id, nome_delegato, telefono_delegato, grado_parentela FROM deleghe_ritiro ORDER BY rowid ASC').all();
    deleghe = r.results || [];
  } catch (err) {
    console.warn('Tabella deleghe_ritiro non leggibile:', err);
  }
  return renderRegistroMinoriView(minori, deleghe, settings, errore || msg, opzioni);
}

export async function handleMinoriPost(request, env, url) {
  const back = (m, id) => Response.redirect(`${url.origin}/admin?view=1-4&msg=${m}${id ? '&apri=' + id : ''}`, 302);
  try {
    await ensureConsensiTable(env);
    const f = await request.formData();
    const g = (k) => (f.get(k) || '').toString().trim();
    const socioId = g('socio_id');
    if (!socioId) return back('errore_azione');

    if (url.pathname === '/admin/minori/salva') {
      const chk = (k) => (f.get(k) ? 1 : 0);
      await env.DB.prepare(`
        INSERT INTO consensi_minori (socio_id, consenso_statuto, consenso_privacy, consenso_foto, uscita_autonoma, modalita_raccolta, data_raccolta, note)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(socio_id) DO UPDATE SET consenso_statuto = excluded.consenso_statuto, consenso_privacy = excluded.consenso_privacy,
          consenso_foto = excluded.consenso_foto, uscita_autonoma = excluded.uscita_autonoma, modalita_raccolta = excluded.modalita_raccolta,
          data_raccolta = excluded.data_raccolta, note = excluded.note, updated_at = CURRENT_TIMESTAMP
      `).bind(socioId, chk('consenso_statuto'), chk('consenso_privacy'), ({ si: 1, no: 0 })[g('consenso_foto')] ?? -1, chk('uscita_autonoma'),
        g('modalita_raccolta') === 'cartaceo' ? 'cartaceo' : 'online', g('data_raccolta') || oggiIso(), g('note')).run();

      const tutoreId = g('tutore_id');
      if (tutoreId) {
        try {
          await env.DB.prepare(`
            UPDATE tutori SET nome = ?, cognome = ?, codice_fiscale = ?, telefono = ?, email = ?, grado_parentela = ? WHERE id = ?
          `).bind(g('tutore_nome'), g('tutore_cognome'), g('tutore_codice_fiscale').toUpperCase(), g('tutore_telefono'),
            g('tutore_email'), g('tutore_grado_parentela'), tutoreId).run();
        } catch (_) {
          // Se in D1 la colonna grado_parentela non esiste, salva comunque gli altri dati del tutore
          await env.DB.prepare('UPDATE tutori SET nome = ?, cognome = ?, codice_fiscale = ?, telefono = ?, email = ? WHERE id = ?')
            .bind(g('tutore_nome'), g('tutore_cognome'), g('tutore_codice_fiscale').toUpperCase(), g('tutore_telefono'), g('tutore_email'), tutoreId).run();
        }
      }
      return back('salvato_ok', socioId);
    }

    if (url.pathname === '/admin/minori/aggiungi-delega') {
      if (!g('nome_delegato')) return back('delega_mancante', socioId);
      await env.DB.prepare('INSERT INTO deleghe_ritiro (socio_id, nome_delegato, telefono_delegato, grado_parentela) VALUES (?, ?, ?, ?)')
        .bind(socioId, g('nome_delegato'), g('telefono_delegato'), g('grado_parentela') || 'Delegato').run();
      return back('delega_ok', socioId);
    }

    if (url.pathname === '/admin/minori/elimina-delega') {
      const rid = g('rid');
      if (!rid) return back('errore_azione', socioId);
      await env.DB.prepare('DELETE FROM deleghe_ritiro WHERE rowid = ? AND socio_id = ?').bind(rid, socioId).run();
      return back('delega_eliminata', socioId);
    }

    return back('errore_azione');
  } catch (err) {
    console.error('Errore azione Registro Minori:', err);
    return back('errore_azione');
  }
}

export function renderRegistroMinoriView(minori = [], deleghe = [], settings = {}, msg = '', opzioni = {}) {
  const colore = settings.colore_area_1 || '#1E40AF';
  const nomeAps = settings.nome_aps || 'Cervelli in Affitto APS';

  const delegheDi = (id) => deleghe.filter(d => String(d.socio_id) === String(id));
  const consensiOk = (m) => Number(m.consenso_privacy) === 1 && Number(m.consenso_statuto) === 1;
  const totConsensiMancanti = minori.filter(m => !consensiOk(m)).length;
  const totNoFoto = minori.filter(m => Number(m.consenso_foto) !== 1).length;
  const totMaggiorenni = minori.filter(m => (eta(m.data_nascita) ?? 0) >= 18).length;

  const messaggi = {
    salvato_ok: ['Consensi e dati del tutore salvati.', '#10b981'],
    delega_ok: ['Delega al ritiro aggiunta.', '#10b981'],
    delega_eliminata: ['Delega al ritiro rimossa.', '#f59e0b'],
    delega_mancante: ['Indica almeno nome e cognome del delegato.', '#ef4444'],
    errore_azione: ['Operazione non riuscita. Riprova.', '#ef4444'],
    errore_db: ['Impossibile leggere il registro minori da D1.', '#ef4444']
  };
  const avviso = messaggi[msg]
    ? `<div style="background:${messaggi[msg][1]}1f;border:1px solid ${messaggi[msg][1]}66;color:#f4f4f5;padding:0.75rem 1rem;border-radius:8px;margin-bottom:1.25rem;font-size:0.88rem;">${messaggi[msg][0]}</div>`
    : '';

  const pill = (ok, testoOk, testoNo, giallo) => {
    const c = ok ? '#10b981' : (giallo ? '#f59e0b' : '#ef4444');
    return `<span style="font-size:0.72rem;font-weight:600;color:${c};background:${c}1f;border:1px solid ${c}55;padding:2px 8px;border-radius:999px;white-space:nowrap;">${ok ? testoOk : testoNo}</span>`;
  };

  const righe = minori.map(m => {
    const anni = eta(m.data_nascita);
    const magg = (anni ?? 0) >= 18;
    const dlg = delegheDi(m.id).length;
    const filtri = [
      consensiOk(m) ? '' : 'mancanti',
      Number(m.consenso_foto) === 1 ? '' : 'nofoto',
      magg ? 'maggiorenni' : '',
      m.stato_ammissione === 'in_attesa' ? 'attesa' : ''
    ].join(' ');
    const cerca = `${m.nome} ${m.cognome} ${m.codice_fiscale || ''} ${m.tutore_nome || ''} ${m.tutore_cognome || ''}`.toLowerCase();
    return `
      <tr class="min-row" data-filtri="${filtri}" data-cerca="${esc(cerca)}" onclick="minApri('${m.id}')" style="border-bottom:1px solid #1e2029;cursor:pointer;">
        <td style="padding:0.7rem;">
          <div style="font-weight:600;color:#f4f4f5;">${esc(m.cognome)} ${esc(m.nome)}</div>
          <div style="font-size:0.75rem;color:#71717a;">${anni !== null ? anni + ' anni' : 'Età n.d.'}${m.stato_ammissione === 'in_attesa' ? ' · in attesa di delibera' : ''}${magg ? ' · <span style="color:#f59e0b;">maggiorenne</span>' : ''}</div>
        </td>
        <td style="padding:0.7rem;font-size:0.82rem;color:#d4d4d8;">
          ${esc(m.tutore_cognome || '')} ${esc(m.tutore_nome || '—')}
          <div style="font-size:0.75rem;color:#71717a;">${esc(m.tutore_telefono || '')}</div>
        </td>
        <td style="padding:0.7rem;">${pill(consensiOk(m), 'Privacy e statuto OK', 'Consensi mancanti')}</td>
        <td style="padding:0.7rem;">${Number(m.consenso_foto) === -1 ? '<span style="font-size:0.72rem;font-weight:600;color:#a1a1aa;background:#a1a1aa1f;border:1px solid #a1a1aa55;padding:2px 8px;border-radius:999px;white-space:nowrap;">Foto: non indicata</span>' : pill(Number(m.consenso_foto) === 1, 'Foto sì', 'Foto NO')}</td>
        <td style="padding:0.7rem;font-size:0.82rem;color:#d4d4d8;">${Number(m.uscita_autonoma) === 1 ? 'Uscita autonoma' : (dlg ? dlg + ' delegat' + (dlg === 1 ? 'o' : 'i') : '<span style="color:#71717a;">Solo tutore</span>')}</td>
      </tr>`;
  }).join('');

  const datiJson = JSON.stringify({ minori, deleghe, nomeAps }).replace(/</g, '\\u003c');

  return `
  <style>
    .min-btn { background:#181922; border:1px solid #272a37; color:#e4e4e7; padding:0.45rem 0.85rem; border-radius:6px; font-size:0.8rem; cursor:pointer; }
    .min-btn:hover { border-color:${colore}; }
    .min-btn-primary { background:${colore}; border-color:${colore}; color:#fff; }
    .min-btn-danger:hover { border-color:#ef4444; color:#fca5a5; }
    .min-input { background:#0d0e13; border:1px solid #272a37; color:#f4f4f5; padding:0.55rem 0.65rem; border-radius:6px; font-size:0.86rem; font-family:inherit; width:100%; box-sizing:border-box; }
    .min-input:focus { outline:none; border-color:${colore}; }
    .min-tab { background:transparent; border:1px solid #272a37; color:#a1a1aa; padding:0.45rem 0.9rem; border-radius:999px; font-size:0.8rem; cursor:pointer; }
    .min-tab.attivo { background:${colore}22; border-color:${colore}; color:#f4f4f5; }
    .min-row:hover { background:#15161d; }
    .min-lab { display:flex; flex-direction:column; gap:0.3rem; font-size:0.78rem; color:#a1a1aa; }
    .min-chk { display:flex; gap:0.6rem; align-items:flex-start; font-size:0.86rem; color:#e4e4e7; padding:0.55rem 0.7rem; border:1px solid #272a37; border-radius:8px; background:#0d0e13; cursor:pointer; }
    .min-chk input { margin-top:3px; accent-color:${colore}; }
    .min-modal { display:none; position:fixed; inset:0; background:rgba(0,0,0,0.7); z-index:1000; align-items:flex-start; justify-content:center; padding:2rem 1rem; overflow-y:auto; }
    .min-modal.aperto { display:flex; }
    .min-box { background:#13141b; border:1px solid #272a37; border-radius:12px; width:100%; max-width:760px; padding:1.5rem; }
    .min-h3 { font-family:'Outfit',sans-serif; color:#f4f4f5; font-size:0.95rem; margin:1.4rem 0 0.7rem; padding-bottom:0.4rem; border-bottom:1px solid #1e2029; }
    .min-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:0.75rem; }
    @media print {
      body * { visibility:hidden !important; }
      #min-stampa, #min-stampa * { visibility:visible !important; }
      #min-stampa { position:absolute; left:0; top:0; width:100%; color:#000; background:#fff; padding:1cm; }
    }
  </style>

  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;flex-wrap:wrap;margin-bottom:1.5rem;">
    <div>
      <h1 style="font-family:'Outfit',sans-serif;color:#f4f4f5;font-size:1.5rem;margin:0 0 0.3rem;">1.4 Registro Minori, Tutori &amp; Consensi</h1>
      <p style="color:#71717a;font-size:0.88rem;margin:0;">Tutori legali, consensi privacy e immagini, deleghe al ritiro. Per ogni socio minorenne domanda di ammissione, consenso privacy e liberatoria immagini sono firmati da chi esercita la responsabilità genitoriale.</p>
    </div>
    <button type="button" class="min-btn" onclick="minStampaRitiri()">🖨️ Stampa elenco ritiri</button>
  </div>

  ${avviso}

  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:0.75rem;margin-bottom:1.5rem;">
    <div style="background:#13141b;border:1px solid #272a37;border-radius:10px;padding:1rem;"><div style="font-size:0.75rem;color:#71717a;">Minori registrati</div><div style="font-size:1.6rem;font-weight:700;color:#f4f4f5;">${minori.length}</div></div>
    <div style="background:#13141b;border:1px solid #272a37;border-radius:10px;padding:1rem;"><div style="font-size:0.75rem;color:#71717a;">Consensi da regolarizzare</div><div style="font-size:1.6rem;font-weight:700;color:${totConsensiMancanti ? '#ef4444' : '#10b981'};">${totConsensiMancanti}</div></div>
    <div style="background:#13141b;border:1px solid #272a37;border-radius:10px;padding:1rem;"><div style="font-size:0.75rem;color:#71717a;">Senza liberatoria foto</div><div style="font-size:1.6rem;font-weight:700;color:${totNoFoto ? '#f59e0b' : '#10b981'};">${totNoFoto}</div></div>
    <div style="background:#13141b;border:1px solid #272a37;border-radius:10px;padding:1rem;"><div style="font-size:0.75rem;color:#71717a;">Diventati maggiorenni</div><div style="font-size:1.6rem;font-weight:700;color:${totMaggiorenni ? '#f59e0b' : '#f4f4f5'};">${totMaggiorenni}</div></div>
  </div>

  <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;margin-bottom:1rem;">
    <button type="button" class="min-tab attivo" onclick="minFiltra('tutti', this)">Tutti</button>
    <button type="button" class="min-tab" onclick="minFiltra('mancanti', this)">Consensi mancanti</button>
    <button type="button" class="min-tab" onclick="minFiltra('nofoto', this)">Senza liberatoria foto</button>
    <button type="button" class="min-tab" onclick="minFiltra('attesa', this)">In attesa di delibera</button>
    <button type="button" class="min-tab" onclick="minFiltra('maggiorenni', this)">Maggiorenni</button>
    <input type="search" id="min-cerca" class="min-input" placeholder="Cerca minore, tutore, CF…" oninput="minApplica()" style="max-width:280px;margin-left:auto;">
  </div>

  <div style="background:#13141b;border:1px solid #272a37;border-radius:10px;overflow-x:auto;">
    <table style="width:100%;border-collapse:collapse;min-width:720px;">
      <thead><tr style="text-align:left;font-size:0.72rem;text-transform:uppercase;letter-spacing:0.04em;color:#71717a;border-bottom:1px solid #272a37;">
        <th style="padding:0.7rem;">Minore</th><th style="padding:0.7rem;">Tutore</th><th style="padding:0.7rem;">Privacy &amp; statuto</th><th style="padding:0.7rem;">Immagini</th><th style="padding:0.7rem;">Ritiro</th>
      </tr></thead>
      <tbody id="min-body">${righe || ''}</tbody>
    </table>
    <div id="min-vuoto" style="display:${minori.length ? 'none' : 'block'};padding:2rem;text-align:center;color:#71717a;font-size:0.88rem;">${minori.length ? 'Nessun minore corrisponde al filtro.' : 'Nessun minore registrato. I minori compaiono qui appena arriva una domanda con i dati di un tutore.'}</div>
  </div>

  <div class="min-modal" id="min-modal" onclick="if(event.target===this)minChiudi()">
    <div class="min-box">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;">
        <div>
          <h2 id="min-titolo" style="font-family:'Outfit',sans-serif;color:#f4f4f5;font-size:1.2rem;margin:0;"></h2>
          <div id="min-sotto" style="font-size:0.8rem;color:#71717a;margin-top:0.25rem;"></div>
        </div>
        <button type="button" class="min-btn" onclick="minChiudi()">✕</button>
      </div>

      <form method="POST" action="/admin/minori/salva">
        <input type="hidden" name="socio_id" id="min-socio-id">
        <input type="hidden" name="tutore_id" id="min-tutore-id">

        <h3 class="min-h3">Tutore legale</h3>
        <div class="min-grid">
          <label class="min-lab">Nome<input class="min-input" name="tutore_nome" id="min-t-nome"></label>
          <label class="min-lab">Cognome<input class="min-input" name="tutore_cognome" id="min-t-cognome"></label>
          <label class="min-lab">Codice fiscale<input class="min-input" name="tutore_codice_fiscale" id="min-t-cf" style="text-transform:uppercase;"></label>
          <label class="min-lab">Grado di parentela<input class="min-input" name="tutore_grado_parentela" id="min-t-parentela" placeholder="es. madre"></label>
          <label class="min-lab">Telefono<input class="min-input" name="tutore_telefono" id="min-t-tel" type="tel"></label>
          <label class="min-lab">Email<input class="min-input" name="tutore_email" id="min-t-email" type="email"></label>
        </div>
        <div id="min-no-tutore" style="display:none;font-size:0.8rem;color:#f59e0b;margin-top:0.5rem;">Nessun tutore collegato a questo minore: correggi la domanda dalla Sezione 1.1.</div>

        <h3 class="min-h3">Consensi</h3>
        <div style="display:grid;gap:0.5rem;">
          <label class="min-chk"><input type="checkbox" name="consenso_statuto" id="min-c-statuto"><span>Presa visione e accettazione dello Statuto e del Regolamento</span></label>
          <label class="min-chk"><input type="checkbox" name="consenso_privacy" id="min-c-privacy"><span>Informativa privacy e consenso al trattamento dei dati del minore (GDPR art. 8 e D.Lgs 196/2003 art. 2-quinquies)</span></label>
          <label class="min-chk" style="flex-wrap:wrap;"><span>Liberatoria per foto e video durante corsi e spettacoli</span><select name="consenso_foto" id="min-c-foto" style="margin-left:auto;"><option value="">Non indicata</option><option value="si">Sì, autorizza</option><option value="no">NO, non autorizza</option></select></label>
          <label class="min-chk"><input type="checkbox" name="uscita_autonoma" id="min-c-uscita"><span>Autorizzazione all'uscita autonoma al termine delle attività</span></label>
        </div>
        <div class="min-grid" style="margin-top:0.75rem;">
          <label class="min-lab">Modalità di raccolta
            <select class="min-input" name="modalita_raccolta" id="min-modalita"><option value="online">Online (modulo di iscrizione)</option><option value="cartaceo">Cartaceo firmato</option></select>
          </label>
          <label class="min-lab">Data di raccolta<input class="min-input" type="date" name="data_raccolta" id="min-data"></label>
        </div>
        <label class="min-lab" style="margin-top:0.75rem;">Note (allergie da segnalare ai docenti, indicazioni del tutore…)<textarea class="min-input" name="note" id="min-note" rows="2"></textarea></label>
        <div style="display:flex;justify-content:flex-end;margin-top:1rem;"><button type="submit" class="min-btn min-btn-primary">Salva consensi e tutore</button></div>
      </form>

      <h3 class="min-h3">Deleghe al ritiro</h3>
      <div id="min-deleghe"></div>
      <form method="POST" action="/admin/minori/aggiungi-delega" style="display:grid;grid-template-columns:2fr 1.3fr 1.3fr auto;gap:0.5rem;align-items:end;margin-top:0.75rem;">
        <input type="hidden" name="socio_id" id="min-d-socio">
        <label class="min-lab">Nome e cognome<input class="min-input" name="nome_delegato" required></label>
        <label class="min-lab">Telefono<input class="min-input" name="telefono_delegato" type="tel"></label>
        <label class="min-lab">Parentela<input class="min-input" name="grado_parentela" placeholder="Nonna, zio…"></label>
        <button type="submit" class="min-btn">+ Aggiungi</button>
      </form>
      ${pannelloAllegati('docs-1-4', '1-4', { puoModificare: !!opzioni.puoModificare, puoEliminare: !!opzioni.puoEliminare, titolo: 'Documenti firmati (deleghe, liberatorie, consensi)' })}
    </div>
  </div>
  ${SCRIPT_ALLEGATI}

  <form method="POST" action="/admin/minori/elimina-delega" id="min-form-elimina" style="display:none;">
    <input type="hidden" name="socio_id" id="min-e-socio"><input type="hidden" name="rid" id="min-e-rid">
  </form>

  <div id="min-stampa" style="display:none;"></div>

  <script>
    (function () {
      var D = ${datiJson};
      var filtro = 'tutti';
      function e(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
      function dIt(v) { if (!v) return ''; var p = String(v).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : v; }
      function deleghe(id) { return D.deleghe.filter(function (d) { return String(d.socio_id) === String(id); }); }

      window.minFiltra = function (f, btn) {
        filtro = f;
        document.querySelectorAll('.min-tab').forEach(function (b) { b.classList.remove('attivo'); });
        btn.classList.add('attivo');
        minApplica();
      };
      window.minApplica = function () {
        var q = (document.getElementById('min-cerca').value || '').toLowerCase();
        var visibili = 0;
        document.querySelectorAll('.min-row').forEach(function (r) {
          var ok = (filtro === 'tutti' || (' ' + r.dataset.filtri + ' ').indexOf(' ' + filtro + ' ') !== -1) && r.dataset.cerca.indexOf(q) !== -1;
          r.style.display = ok ? '' : 'none';
          if (ok) visibili++;
        });
        var v = document.getElementById('min-vuoto');
        if (D.minori.length) v.style.display = visibili ? 'none' : 'block';
      };

      window.minApri = function (id) {
        var m = D.minori.find(function (x) { return String(x.id) === String(id); });
        if (!m) return;
        document.getElementById('min-titolo').textContent = (m.cognome || '') + ' ' + (m.nome || '');
        document.getElementById('min-sotto').textContent = 'Nato/a il ' + (dIt(m.data_nascita) || 'n.d.') + (m.luogo_nascita ? ' a ' + m.luogo_nascita : '') + ' · CF ' + (m.codice_fiscale || 'n.d.') + (m.numero_tessera ? ' · Tessera ' + m.numero_tessera : '');
        document.getElementById('min-socio-id').value = m.id;
        document.getElementById('min-d-socio').value = m.id;
        document.getElementById('min-tutore-id').value = m.tutore_id || '';
        document.getElementById('min-no-tutore').style.display = m.tutore_id ? 'none' : 'block';
        var set = function (k, v) { document.getElementById(k).value = v || ''; };
        set('min-t-nome', m.tutore_nome); set('min-t-cognome', m.tutore_cognome); set('min-t-cf', m.tutore_codice_fiscale);
        set('min-t-parentela', m.tutore_grado_parentela); set('min-t-tel', m.tutore_telefono); set('min-t-email', m.tutore_email);
        document.getElementById('min-c-statuto').checked = Number(m.consenso_statuto) === 1;
        document.getElementById('min-c-privacy').checked = Number(m.consenso_privacy) === 1;
        document.getElementById('min-c-foto').value = Number(m.consenso_foto) === 1 ? 'si' : (Number(m.consenso_foto) === 0 ? 'no' : '');
        document.getElementById('min-c-uscita').checked = Number(m.uscita_autonoma) === 1;
        set('min-modalita', m.modalita_raccolta || 'cartaceo');
        set('min-data', m.data_raccolta ? String(m.data_raccolta).slice(0, 10) : new Date().toISOString().slice(0, 10));
        set('min-note', m.consensi_note);
        var dl = deleghe(m.id);
        document.getElementById('min-deleghe').innerHTML = dl.length ? dl.map(function (d) {
          return '<div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;padding:0.55rem 0.7rem;border:1px solid #272a37;border-radius:8px;margin-bottom:0.4rem;background:#0d0e13;">' +
            '<div><div style="color:#f4f4f5;font-size:0.86rem;font-weight:600;">' + e(d.nome_delegato) + '</div><div style="color:#71717a;font-size:0.76rem;">' + e(d.grado_parentela || 'Delegato') + (d.telefono_delegato ? ' · ' + e(d.telefono_delegato) : '') + '</div></div>' +
            '<button type="button" class="min-btn min-btn-danger" onclick="minEliminaDelega(' + d.socio_id + ',' + d.rid + ')">Rimuovi</button></div>';
        }).join('') : '<div style="color:#71717a;font-size:0.84rem;">Nessun delegato: il minore può essere ritirato solo dal tutore.</div>';
        document.getElementById('min-modal').classList.add('aperto');
        if (window.allegatiApri) window.allegatiApri('docs-1-4', id);
      };
      window.minChiudi = function () { document.getElementById('min-modal').classList.remove('aperto'); };
      window.minEliminaDelega = function (socioId, rid) {
        if (!confirm('Rimuovere questo delegato al ritiro?')) return;
        document.getElementById('min-e-socio').value = socioId;
        document.getElementById('min-e-rid').value = rid;
        document.getElementById('min-form-elimina').submit();
      };

      window.minStampaRitiri = function () {
        var righe = D.minori.map(function (m) {
          var dl = deleghe(m.id).map(function (d) { return e(d.nome_delegato) + (d.grado_parentela ? ' (' + e(d.grado_parentela) + ')' : '') + (d.telefono_delegato ? ' ' + e(d.telefono_delegato) : ''); }).join('<br>');
          return '<tr><td>' + e(m.cognome) + ' ' + e(m.nome) + '</td><td>' + e(m.tutore_cognome || '') + ' ' + e(m.tutore_nome || '') + '<br>' + e(m.tutore_telefono || '') + '</td><td>' +
            (Number(m.uscita_autonoma) === 1 ? '<b>Uscita autonoma autorizzata</b><br>' : '') + (dl || '—') + '</td><td>' + (Number(m.consenso_foto) === 1 ? 'Sì' : (Number(m.consenso_foto) === 0 ? '<b>NO</b>' : '<b>Non indicata</b>')) + '</td></tr>';
        }).join('');
        var s = document.getElementById('min-stampa');
        s.innerHTML = '<h2 style="margin:0 0 4px;font-family:sans-serif;">' + e(D.nomeAps) + ' — Elenco ritiri minori</h2><p style="margin:0 0 12px;font-family:sans-serif;font-size:11px;">Aggiornato al ' + new Date().toLocaleDateString('it-IT') + ' · Documento riservato: contiene dati di minori, da conservare a cura dei docenti e non esporre.</p>' +
          '<table style="width:100%;border-collapse:collapse;font-family:sans-serif;font-size:11px;" border="1" cellpadding="5"><thead><tr><th>Minore</th><th>Tutore</th><th>Persone autorizzate al ritiro</th><th>Foto</th></tr></thead><tbody>' + righe + '</tbody></table>';
        s.style.display = 'block';
        window.print();
        s.style.display = 'none';
      };

      var apri = new URLSearchParams(location.search).get('apri');
      if (apri) minApri(apri);
    })();
  </script>`;
}
