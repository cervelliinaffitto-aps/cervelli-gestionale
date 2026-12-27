// src/area1-soci/1-1-domande.js - Gestione Domande di Ammissione & Delibera CD (Bibbia v2.4)
// Modulo conforme a Codice Terzo Settore (D.Lgs 117/2017), RUNTS e gestione minori/GDPR
import { meseInizio, annoSocialeCorrente, etichettaAnno } from '../shared/anno-sociale.js';

export function renderDomandeView(domande = [], settings = {}, msg = '', nonAccolte = []) {
  const escNA = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const dataNA = (iso) => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1] : '—'; };
  const primaryColor = settings.colore_primario || '#D98295';
  const suPrimario = settings.su_primario || '#ffffff'; // testo leggibile sopra il colore primario (calcolato in shared/aspetto-temi.js)
  const nomeAps = settings.nome_aps || 'Cervelli in Affitto APS';

  // Configurazione default tessere salvata in D1
  const tesseraPrefisso = settings.tessera_prefisso !== undefined ? settings.tessera_prefisso : '2026-';
  const tesseraCifre = parseInt(settings.tessera_cifre || '3', 10);
  const tesseraProssimoNum = parseInt(settings.tessera_prossimo_num || '1', 10);
  const numeroTesseraDefault = tesseraPrefisso + String(tesseraProssimoNum).padStart(tesseraCifre, '0');

  // Configurazione dinamica Quote Sociali (array JSON salvato in D1 o fallback retrocompatibile)
  let quoteList = [
    { nome: "Ordinaria", importo: settings.quota_ordinaria || "10.00" },
    { nome: "Minori / Lab", importo: settings.quota_ridotta || "5.00" },
    { nome: "Sostenitore", importo: settings.quota_sostenitore || "25.00" }
  ];

  if (settings.quote_predefinite_json) {
    try {
      const parsed = typeof settings.quote_predefinite_json === 'string'
        ? JSON.parse(settings.quote_predefinite_json)
        : settings.quote_predefinite_json;
      if (Array.isArray(parsed) && parsed.length > 0) {
        quoteList = parsed;
      }
    } catch (e) {
      console.warn("Parsing quote_predefinite_json fallito:", e);
    }
  }

  const quoteListJsonStr = JSON.stringify(quoteList);

  const totali = (domande || []).length;
  const minori = (domande || []).filter(d => !!d.tutore_id || d.tipo_socio === 'minore' || !!d.tutore_nome).length;
  const ordinari = totali - minori;

  const dataOggi = new Date().toISOString().split('T')[0];
  const annoCorrente = etichettaAnno(annoSocialeCorrente(meseInizio(settings)), meseInizio(settings)); // Pacchetto H: «2026/27»

  return `
  <style>
    .domande-container { padding: 1.5rem; max-width: 1400px; margin: 0 auto; font-family: 'Outfit', sans-serif; color: #f4f4f5; }
    .domande-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem; }
    .domande-title { font-size: 1.65rem; font-weight: 700; color: #ffffff; margin: 0 0 0.35rem 0; letter-spacing: -0.02em; }
    .domande-subtitle { font-size: 0.9rem; color: #a1a1aa; margin: 0; }
    
    .stats-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
    .stat-card { background: #181920; border: 1px solid #272a37; border-radius: 12px; padding: 1.15rem 1.35rem; display: flex; flex-direction: column; }
    .stat-card-label { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; color: #a1a1aa; margin-bottom: 0.35rem; }
    .stat-card-val { font-size: 1.85rem; font-weight: 800; color: #ffffff; line-height: 1.1; }
    .stat-card.primary .stat-card-val { color: ${primaryColor}; }
    .stat-card.amber .stat-card-val { color: #f59e0b; }
    .stat-card.blue .stat-card-val { color: #60a5fa; }
    
    .toolbar-wrap { background: #181920; border: 1px solid #272a37; border-radius: 12px; padding: 1rem 1.25rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.5rem; }
    .search-input-wrap { position: relative; flex: 1; min-width: 260px; }
    .search-input-wrap input { width: 100%; background: #111218; border: 1px solid #333645; color: #ffffff; padding: 0.65rem 1rem 0.65rem 2.5rem; border-radius: 8px; font-size: 0.9rem; outline: none; transition: border-color 0.2s; box-sizing: border-box; }
    .search-input-wrap input:focus { border-color: ${primaryColor}; }
    .search-icon { position: absolute; left: 0.85rem; top: 50%; transform: translateY(-50%); color: #71717a; pointer-events: none; }
    
    .filter-tabs { display: flex; gap: 0.5rem; background: #111218; padding: 0.25rem; border-radius: 8px; border: 1px solid #272a37; }
    .filter-btn { background: transparent; border: none; color: #a1a1aa; padding: 0.45rem 0.9rem; border-radius: 6px; font-size: 0.82rem; font-weight: 600; cursor: pointer; transition: all 0.2s; }
    .filter-btn.active { background: #272a37; color: #ffffff; }

    .header-actions { display: flex; gap: 0.75rem; align-items: center; }
    .btn-regole { background: #1f212a; border: 1px solid #383c4e; color: #e4e4e7; padding: 0.6rem 1.1rem; border-radius: 8px; font-size: 0.85rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 0.5rem; transition: all 0.2s; }
    .btn-regole:hover { background: #2a2d3d; border-color: ${primaryColor}; color: #ffffff; }

    .domande-table-card { background: #181920; border: 1px solid #272a37; border-radius: 12px; overflow: hidden; }
    .table-responsive { width: 100%; overflow-x: auto; }
    .domande-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.88rem; }
    .domande-table th { background: #14151c; padding: 0.9rem 1.1rem; font-weight: 600; font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.05em; color: #a1a1aa; border-bottom: 1px solid #272a37; }
    .domande-table td { padding: 1rem 1.1rem; border-bottom: 1px solid #1f212c; color: #d4d4d8; vertical-align: middle; }
    .domande-table tr:hover td { background: #1c1e27; }
    
    .badge { display: inline-flex; align-items: center; padding: 0.25rem 0.6rem; border-radius: 9999px; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; }
    .badge-ordinario { background: rgba(96, 165, 250, 0.15); color: #93c5fd; border: 1px solid rgba(96, 165, 250, 0.3); }
    .badge-minore { background: rgba(245, 158, 11, 0.15); color: #fcd34d; border: 1px solid rgba(245, 158, 11, 0.3); }
    
    .btn-action { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.45rem 0.85rem; border-radius: 6px; font-size: 0.82rem; font-weight: 600; cursor: pointer; border: none; transition: all 0.2s; }
    .btn-dossier { background: ${primaryColor}; color: ${suPrimario}; }
    .btn-dossier:hover { filter: brightness(1.1); transform: translateY(-1px); }
    .btn-modifica-mini { background: #272a37; color: #e4e4e7; border: 1px solid #383c4e; }
    .btn-modifica-mini:hover { background: #33384a; color: #ffffff; }

    .toast-banner { background: rgba(16, 185, 129, 0.15); border: 1px solid #10b981; color: #34d399; padding: 0.85rem 1.25rem; border-radius: 8px; margin-bottom: 1.5rem; display: flex; align-items: center; justify-content: space-between; font-size: 0.9rem; }
    
    /* MODALI */
    .modal-overlay { display: none; position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0, 0, 0, 0.85); backdrop-filter: blur(4px); z-index: 9999; align-items: center; justify-content: center; padding: 1rem; overflow-y: auto; }
    .modal-overlay.active { display: flex; }
    .modal-box { background: #181920; border: 1px solid #2f3344; border-radius: 14px; width: 100%; max-width: 780px; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7); overflow: hidden; display: flex; flex-direction: column; max-height: 90vh; }
    .modal-header { padding: 1.25rem 1.5rem; background: #13141a; border-bottom: 1px solid #272a37; display: flex; justify-content: space-between; align-items: center; }
    .modal-header h3 { margin: 0; font-size: 1.25rem; color: #ffffff; font-weight: 700; }
    .modal-close { background: transparent; border: none; color: #a1a1aa; font-size: 1.5rem; cursor: pointer; line-height: 1; }
    .modal-close:hover { color: #ffffff; }
    .modal-body { padding: 1.5rem; overflow-y: auto; color: #d4d4d8; font-size: 0.9rem; }
    .modal-footer { padding: 1.1rem 1.5rem; background: #13141a; border-top: 1px solid #272a37; display: flex; justify-content: flex-end; gap: 0.75rem; }
    
    .dossier-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; margin-bottom: 1.5rem; }
    .dossier-item { background: #111218; padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid #232530; }
    .dossier-label { font-size: 0.75rem; text-transform: uppercase; color: #71717a; margin-bottom: 0.25rem; font-weight: 600; }
    .dossier-val { font-size: 0.95rem; color: #f4f4f5; font-weight: 500; word-break: break-all; }
    
    .delibera-box { background: #111218; border: 1px solid ${primaryColor}40; border-radius: 10px; padding: 1.25rem; margin-top: 1.25rem; }
    .delibera-box h4 { margin: 0 0 1rem 0; color: #ffffff; font-size: 1.05rem; display: flex; align-items: center; gap: 0.5rem; }
    .form-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1rem; }
    .form-group { display: flex; flex-direction: column; gap: 0.4rem; }
    .form-group label { font-size: 0.8rem; font-weight: 600; color: #a1a1aa; }
    .form-group input, .form-group select, .form-group textarea { background: #181920; border: 1px solid #333645; color: #ffffff; padding: 0.65rem 0.85rem; border-radius: 6px; font-size: 0.88rem; outline: none; }
    .form-group input:focus, .form-group select:focus, .form-group textarea:focus { border-color: ${primaryColor}; }
    
    /* Disattiva frecce native standard dei campi numerici */
    input[type=number]::-webkit-inner-spin-button,
    input[type=number]::-webkit-outer-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }
    input[type=number] {
      -moz-appearance: textfield;
      appearance: textfield;
    }

    /* CHIP RAPIDI QUOTA */
    .chips-group { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.5rem; }
    .chip-quota { background: #1f212a; border: 1px solid #383c4e; color: #e4e4e7; padding: 0.45rem 0.85rem; border-radius: 20px; font-size: 0.82rem; font-weight: 600; cursor: pointer; transition: all 0.2s; display: inline-flex; align-items: center; gap: 0.35rem; }
    .chip-quota:hover { background: #2a2d3d; border-color: ${primaryColor}; }
    .chip-quota.active { background: ${primaryColor}; border-color: ${primaryColor}; color: ${suPrimario}; box-shadow: 0 0 10px ${primaryColor}60; }
    
    .normativa-box { background: rgba(59, 130, 246, 0.08); border-left: 3px solid #3b82f6; padding: 0.75rem 1rem; border-radius: 4px; font-size: 0.8rem; color: #93c5fd; margin-bottom: 1rem; line-height: 1.4; }
  </style>

  <div class="domande-container">
    ${msg === 'approvazione_ok' ? `
      <div class="toast-banner">
        <span>✅ <strong>Delibera registrata con successo!</strong> Il socio &egrave; stato formalmente approvato, inserito a Libro Soci e il progressivo tessera &egrave; stato aggiornato.</span>
        <button onclick="this.parentElement.remove()" style="background:none; border:none; color:#10b981; font-weight:bold; cursor:pointer;">✕</button>
      </div>
    ` : ''}

    ${msg === 'respinta_ok' ? `
      <div class="toast-banner">
        <span>📄 <strong>Delibera di non accoglimento registrata.</strong> La domanda è nell'elenco «Domande non accolte» qui sotto; se l'email è attiva in 5.1 la comunicazione è partita.</span>
        <button onclick="this.parentElement.remove()" style="background:none; border:none; color:#10b981; font-weight:bold; cursor:pointer;">✕</button>
      </div>
    ` : ''}

    ${msg === 'riaperta_ok' ? `
      <div class="toast-banner">
        <span>↩️ <strong>Domanda riaperta.</strong> È tornata tra le domande in attesa di delibera.</span>
        <button onclick="this.parentElement.remove()" style="background:none; border:none; color:#10b981; font-weight:bold; cursor:pointer;">✕</button>
      </div>
    ` : ''}

    ${msg === 'regole_ok' ? `
      <div class="toast-banner">
        <span>⚙️ <strong>Regole salvate con successo!</strong> Prefisso, progressivo e quote predefinite sono attive nel database D1.</span>
        <button onclick="this.parentElement.remove()" style="background:none; border:none; color:#10b981; font-weight:bold; cursor:pointer;">✕</button>
      </div>
    ` : ''}

    ${msg === 'modifica_ok' ? `
      <div class="toast-banner">
        <span>✏️ <strong>Dati candidato aggiornati con successo!</strong> Le modifiche sono state salvate nel fascicolo.</span>
        <button onclick="this.parentElement.remove()" style="background:none; border:none; color:#10b981; font-weight:bold; cursor:pointer;">✕</button>
      </div>
    ` : ''}

    <div class="domande-header">
      <div>
        <h2 class="domande-title">1.1 Domande di Ammissione &amp; Delibera CD</h2>
        <p class="domande-subtitle">${nomeAps} &bull; Registro e delibera delle candidature a socio ex art. 23 D.Lgs 117/2017</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn-regole" onclick="apriRegoleModal()">
          <span>⚙️ Regole Tessere &amp; Quote</span>
        </button>
      </div>
    </div>

    <div class="stats-row">
      <div class="stat-card primary">
        <span class="stat-card-label">Domande in Attesa</span>
        <span class="stat-card-val">${totali}</span>
      </div>
      <div class="stat-card blue">
        <span class="stat-card-label">Candidati Ordinari</span>
        <span class="stat-card-val">${ordinari}</span>
      </div>
      <div class="stat-card amber">
        <span class="stat-card-label">Candidati Minori / Allievi</span>
        <span class="stat-card-val">${minori}</span>
      </div>
    </div>

    <div class="toolbar-wrap">
      <div class="search-input-wrap">
        <span class="search-icon">🔍</span>
        <input type="text" id="domandeSearch" placeholder="Cerca per cognome, nome, CF, email o tutore..." oninput="filtraDomande()">
      </div>
      <div class="filter-tabs">
        <button class="filter-btn active" onclick="impostaFiltro('tutti', this)">Tutti (${totali})</button>
        <button class="filter-btn" onclick="impostaFiltro('ordinario', this)">Ordinari (${ordinari})</button>
        <button class="filter-btn" onclick="impostaFiltro('minore', this)">Minori (${minori})</button>
      </div>
    </div>

    <div class="domande-table-card">
      <div class="table-responsive">
        <table class="domande-table">
          <thead>
            <tr>
              <th>Candidato Socio</th>
              <th>Tipologia</th>
              <th>Contatti &amp; Residenza</th>
              <th>Tutore / Genitore (Minori)</th>
              <th>Data Domanda</th>
              <th style="text-align: right;">Azioni</th>
            </tr>
          </thead>
          <tbody id="domandeTbody">
            ${domande && domande.length > 0 ? domande.map(socio => {
              const isMinore = !!socio.tutore_id || socio.tipo_socio === 'minore' || !!socio.tutore_nome;
              const dataFmt = socio.data_domanda ? socio.data_domanda.split('T')[0] : (socio.created_at ? socio.created_at.split('T')[0] : '—');
              const testoRicerca = [
                socio.nome,
                socio.cognome,
                socio.codice_fiscale,
                socio.email,
                socio.telefono,
                socio.tutore_nome,
                socio.tutore_cognome,
                socio.tutore_codice_fiscale
              ].filter(Boolean).join(' ').toLowerCase();

              return `
                <tr class="riga-domanda" data-tipo="${isMinore ? 'minore' : 'ordinario'}" data-testo="${testoRicerca}">
                  <td>
                    <div style="font-weight: 700; color: #ffffff; font-size: 0.95rem;">
                      ${socio.cognome || ''} ${socio.nome || ''}
                    </div>
                    <div style="font-size: 0.75rem; color: #a1a1aa; font-family: monospace; margin-top: 2px;">
                      ${socio.codice_fiscale || 'CF non presente'}
                    </div>
                  </td>
                  <td>
                    ${isMinore ? `
                      <span class="badge badge-minore">Minore</span>
                    ` : `
                      <span class="badge badge-ordinario">Ordinario</span>
                    `}
                  </td>
                  <td>
                    <div style="font-size: 0.85rem; color: #e4e4e7;">${socio.email || '—'}</div>
                    <div style="font-size: 0.78rem; color: #a1a1aa; margin-top: 2px;">${socio.telefono || '—'}</div>
                  </td>
                  <td>
                    ${isMinore ? `
                      <div style="font-weight: 600; color: #fbbf24; font-size: 0.85rem;">
                        ${socio.tutore_cognome || ''} ${socio.tutore_nome || ''}
                      </div>
                      <div style="font-size: 0.75rem; color: #a1a1aa;">
                        ${socio.tutore_grado_parentela || 'Tutore legale'}
                      </div>
                    ` : `
                      <span style="color: #52525b; font-size: 0.8rem;">—</span>
                    `}
                  </td>
                  <td>
                    <span style="font-size: 0.85rem; color: #a1a1aa;">${dataFmt}</span>
                  </td>
                  <td style="text-align: right;">
                    <div style="display: flex; gap: 0.4rem; justify-content: flex-end;">
                      <button type="button" class="btn-action btn-modifica-mini" onclick='apriModificaModal(${JSON.stringify(socio).replace(/'/g, "&#39;")})' title="Modifica dati se presenti errori o refusi">
                        ✏️ Modifica
                      </button>
                      <button type="button" class="btn-action btn-dossier" onclick='apriDossier(${JSON.stringify(socio).replace(/'/g, "&#39;")})'>
                        📖 Fascicolo &amp; Delibera
                      </button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('') : `
              <tr>
                <td colspan="6" style="text-align: center; padding: 3rem 1rem; color: #71717a;">
                  <div style="font-size: 2.2rem; margin-bottom: 0.5rem;">📥</div>
                  <div style="font-weight: 600; color: #d4d4d8; font-size: 1rem;">Nessuna domanda di ammissione in attesa</div>
                  <div style="font-size: 0.85rem; margin-top: 0.25rem;">Tutte le richieste ricevute sono state deliberate dal Consiglio Direttivo.</div>
                </td>
              </tr>
            `}
          </tbody>
        </table>
      </div>
    </div>

    ${nonAccolte.length ? `
    <details class="domande-table-card" style="margin-top: 1.5rem; padding: 0.25rem 0;">
      <summary style="cursor: pointer; padding: 0.9rem 1.1rem; font-weight: 700;">📄 Domande non accolte (${nonAccolte.length})
        <span style="font-weight: 400; font-size: 0.8rem; opacity: 0.8;"> &middot; l'interessato può chiedere che si pronunci l'Assemblea entro 60 giorni dalla comunicazione</span>
      </summary>
      <div class="table-responsive">
        <table class="domande-table">
          <thead><tr><th>Candidato</th><th>Delibera</th><th>Motivazione</th><th style="text-align: right;">Azioni</th></tr></thead>
          <tbody>
            ${nonAccolte.map(s => `
              <tr>
                <td><strong>${escNA(s.cognome)} ${escNA(s.nome)}</strong><div style="font-size: 0.75rem; opacity: 0.75; font-family: monospace;">${escNA(s.codice_fiscale || '')}</div></td>
                <td style="font-size: 0.85rem;">${dataNA(s.data_delibera)}<div style="font-size: 0.75rem; opacity: 0.75;">Verbale ${escNA(s.numero_verbale || '—')}</div></td>
                <td style="font-size: 0.85rem; max-width: 420px;">${escNA(s.motivazione_rigetto || '—')}</td>
                <td style="text-align: right;">
                  <form method="POST" action="/admin/annulla-delibera-socio" style="margin: 0;" onsubmit="return confirm('Riaprire la domanda? Tornerà tra quelle in attesa di delibera (ad esempio dopo la decisione dell’Assemblea).');">
                    <input type="hidden" name="socio_id" value="${escNA(s.id)}">
                    <input type="hidden" name="ritorno" value="1-1">
                    <button type="submit" class="btn-action btn-modifica-mini">↩️ Riapri domanda</button>
                  </form>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </details>` : ''}
  </div>

  <!-- MODALE: ⚙️ REGOLE TESSERE & QUOTE PREDEFINITE -->
  <div class="modal-overlay" id="modalRegole">
    <div class="modal-box" style="max-width: 620px;">
      <div class="modal-header">
        <h3>⚙️ Regole Tessere &amp; Quote Predefinite</h3>
        <button class="modal-close" onclick="chiudiRegoleModal()">&times;</button>
      </div>
      <form action="/admin/salva-regole-soci" method="POST" onsubmit="preparaSalvataggioRegole()" style="margin: 0; display: flex; flex-direction: column; flex: 1; overflow: hidden;">
        <div class="modal-body">
          <div class="normativa-box">
            Imposta il prefisso e il progressivo automatico delle tessere per l&apos;anno sociale ${annoCorrente}. Gestisci liberamente i tipi di quota e tesseramento (es. Ordinaria, Minori, Laboratori, Sostenitore): appariranno come chip cliccabili nel fascicolo di delibera.
          </div>

          <h4 style="margin: 0 0 0.75rem 0; color: #ffffff; font-size: 0.95rem; border-bottom: 1px solid #272a37; padding-bottom: 0.4rem;">Numerazione Tessere</h4>
          <div class="form-row">
            <div class="form-group">
              <label for="cfg_prefisso">Prefisso Tessera</label>
              <input type="text" id="cfg_prefisso" name="tessera_prefisso" value="${tesseraPrefisso}" placeholder="es. 2026- o APS-" oninput="aggiornaAnteprimaRegole()">
            </div>
            <div class="form-group">
              <label for="cfg_cifre">Cifre Minime (Pad)</label>
              <input type="number" id="cfg_cifre" name="tessera_cifre" value="${tesseraCifre}" min="1" max="8" oninput="aggiornaAnteprimaRegole()">
            </div>
            <div class="form-group">
              <label for="cfg_prossimo">Prossimo Progressivo</label>
              <input type="number" id="cfg_prossimo" name="tessera_prossimo_num" value="${tesseraProssimoNum}" min="1" oninput="aggiornaAnteprimaRegole()">
            </div>
          </div>
          <div style="background: #111218; border: 1px dashed #383c4e; border-radius: 8px; padding: 0.6rem 0.9rem; margin-bottom: 1.25rem; font-size: 0.85rem; color: #a1a1aa;">
            Anteprima Prossima Tessera Generata: <strong id="anteprimaTesseraCfg" style="color: ${primaryColor}; font-family: monospace; font-size: 1rem;">${numeroTesseraDefault}</strong>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; border-bottom: 1px solid #272a37; padding-bottom: 0.4rem;">
            <h4 style="margin: 0; color: #ffffff; font-size: 0.95rem;">Quote Sociali &amp; Tipi Tesseramento</h4>
            <button type="button" class="btn-action btn-modifica-mini" onclick="aggiungiRigaQuota()" style="font-size: 0.8rem; padding: 0.35rem 0.75rem; background: #1e293b; border-color: #475569; color: #f8fafc;">
              + Aggiungi Quota
            </button>
          </div>

          <!-- Elenco dinamico quote configurabili -->
          <div id="listaQuoteContainer" style="display: flex; flex-direction: column; gap: 0.65rem; margin-bottom: 1rem; max-height: 220px; overflow-y: auto; padding-right: 4px;">
            <!-- Righe inserite via JS da LISTA_QUOTE -->
          </div>

          <!-- Campi nascosti per submit al server D1 -->
          <input type="hidden" name="quote_predefinite_json" id="cfg_quote_json">
          <input type="hidden" name="quota_ordinaria" id="cfg_quota_ordinaria_legacy">
          <input type="hidden" name="quota_ridotta" id="cfg_quota_ridotta_legacy">
          <input type="hidden" name="quota_sostenitore" id="cfg_quota_sostenitore_legacy">

          <!-- Anteprima chip dal vivo -->
          <div style="background: #111218; border: 1px solid #272a37; border-radius: 8px; padding: 0.75rem 0.9rem; margin-bottom: 0.5rem;">
            <div style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.04em; color: #71717a; margin-bottom: 0.4rem; font-weight: 600;">
              Anteprima Chip nel Fascicolo Delibera:
            </div>
            <div id="anteprimaChipsLive" class="chips-group" style="margin-bottom: 0;">
              <!-- Generato dinamicamente -->
            </div>
          </div>

        </div>
        <div class="modal-footer">
          <button type="button" class="btn-action btn-modifica-mini" onclick="chiudiRegoleModal()">Annulla</button>
          <button type="submit" class="btn-action btn-dossier" style="padding: 0.6rem 1.25rem;">💾 Salva Regole</button>
        </div>
      </form>
    </div>
  </div>

  <!-- MODALE: ✏️ MODIFICA DATI CANDIDATO -->
  <div class="modal-overlay" id="modalModifica">
    <div class="modal-box">
      <div class="modal-header">
        <h3>✏️ Modifica Dati Candidato Socio</h3>
        <button class="modal-close" onclick="chiudiModificaModal()">&times;</button>
      </div>
      <form action="/admin/modifica-candidato" method="POST" style="margin: 0; display: flex; flex-direction: column; flex: 1; overflow: hidden;">
        <input type="hidden" name="socio_id" id="mod_socio_id">
        <input type="hidden" name="tutore_id" id="mod_tutore_id">

        <div class="modal-body">
          <div class="normativa-box">
            Usa questa scheda se il futuro socio ha commesso refusi nella compilazione della domanda (es. codice fiscale, indirizzo, cellulare o dati del tutore).
          </div>

          <h4 style="margin: 0 0 0.75rem 0; color: #ffffff; font-size: 0.95rem; border-bottom: 1px solid #272a37; padding-bottom: 0.4rem;">Dati Anagrafici Candidato</h4>
          <div class="form-row">
            <div class="form-group">
              <label for="mod_nome">Nome</label>
              <input type="text" name="nome" id="mod_nome" required>
            </div>
            <div class="form-group">
              <label for="mod_cognome">Cognome</label>
              <input type="text" name="cognome" id="mod_cognome" required>
            </div>
            <div class="form-group">
              <label for="mod_cf">Codice Fiscale</label>
              <input type="text" name="codice_fiscale" id="mod_cf" style="text-transform: uppercase;">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="mod_data_nascita">Data di Nascita</label>
              <input type="date" name="data_nascita" id="mod_data_nascita">
            </div>
            <div class="form-group">
              <label for="mod_luogo_nascita">Luogo di Nascita</label>
              <input type="text" name="luogo_nascita" id="mod_luogo_nascita">
            </div>
            <div class="form-group">
              <label for="mod_residenza">Indirizzo di Residenza</label>
              <input type="text" name="residenza_indirizzo" id="mod_residenza">
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="mod_email">Email</label>
              <input type="email" name="email" id="mod_email">
            </div>
            <div class="form-group">
              <label for="mod_telefono">Telefono</label>
              <input type="text" name="telefono" id="mod_telefono">
            </div>
          </div>

          <div id="mod_sezione_tutore" style="display: none; margin-top: 1rem; border-top: 1px solid #272a37; padding-top: 1rem;">
            <h4 style="margin: 0 0 0.75rem 0; color: #fbbf24; font-size: 0.95rem;">Dati Genitore / Tutore Legale (Minori)</h4>
            <div class="form-row">
              <div class="form-group">
                <label for="mod_t_nome">Nome Tutore</label>
                <input type="text" name="tutore_nome" id="mod_t_nome">
              </div>
              <div class="form-group">
                <label for="mod_t_cognome">Cognome Tutore</label>
                <input type="text" name="tutore_cognome" id="mod_t_cognome">
              </div>
              <div class="form-group">
                <label for="mod_t_cf">Codice Fiscale Tutore</label>
                <input type="text" name="tutore_codice_fiscale" id="mod_t_cf" style="text-transform: uppercase;">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label for="mod_t_telefono">Telefono Tutore</label>
                <input type="text" name="tutore_telefono" id="mod_t_telefono">
              </div>
              <div class="form-group">
                <label for="mod_t_email">Email Tutore</label>
                <input type="email" name="tutore_email" id="mod_t_email">
              </div>
              <div class="form-group">
                <label for="mod_t_parentela">Grado di Parentela</label>
                <input type="text" name="tutore_grado_parentela" id="mod_t_parentela" placeholder="es. Genitore, Tutore">
              </div>
            </div>
          </div>

        </div>
        <div class="modal-footer">
          <button type="button" class="btn-action btn-modifica-mini" onclick="chiudiModificaModal()">Annulla</button>
          <button type="submit" class="btn-action btn-dossier" style="padding: 0.6rem 1.25rem;">💾 Salva Modifiche</button>
        </div>
      </form>
    </div>
  </div>

  <!-- MODALE: 📖 FASCICOLO CANDIDATO & DELIBERA -->
  <div class="modal-overlay" id="modalDossier">
    <div class="modal-box">
      <div class="modal-header">
        <h3 id="dossierTitolo">Fascicolo Candidato Socio</h3>
        <button class="modal-close" onclick="chiudiDossier()">&times;</button>
      </div>
      <div class="modal-body" id="dossierContenuto">
        <!-- Generato via JS -->
      </div>
    </div>
  </div>

  <script>
    const CONFIG_SOCI = {
      prefisso: '${tesseraPrefisso}',
      cifre: ${tesseraCifre},
      prossimo: ${tesseraProssimoNum},
      prossimaTessera: '${numeroTesseraDefault}'
    };

    let LISTA_QUOTE = ${quoteListJsonStr};

    function escapeHtmlAttr(str) {
      if (!str) return '';
      return String(str).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function renderRigheQuote() {
      const container = document.getElementById('listaQuoteContainer');
      if (!container) return;
      container.innerHTML = '';

      if (LISTA_QUOTE.length === 0) {
        container.innerHTML = '<div style="color: #71717a; font-size: 0.85rem; padding: 0.5rem; text-align: center;">Nessuna quota configurata. Clicca &quot;+ Aggiungi Quota&quot; per crearne una.</div>';
        aggiornaAnteprimaChipsLive();
        return;
      }

      LISTA_QUOTE.forEach((q, idx) => {
        const row = document.createElement('div');
        row.style.cssText = 'display: flex; gap: 0.6rem; align-items: center; background: #111218; border: 1px solid #232530; border-radius: 8px; padding: 0.45rem 0.65rem;';

        const nomeEsc = escapeHtmlAttr(q.nome || '');
        const impEsc = escapeHtmlAttr(q.importo || '0.00');

        let rowHtml = '<div style="flex: 2;">';
        rowHtml += '<input type="text" value="' + nomeEsc + '" placeholder="es. Ordinaria, Minori, Adulti..." ';
        rowHtml += 'style="width: 100%; background: #181920; border: 1px solid #333645; color: #fff; padding: 0.45rem 0.65rem; border-radius: 6px; font-size: 0.85rem; box-sizing: border-box;" ';
        rowHtml += 'oninput="aggiornaQuotaItem(' + idx + ', \\'nome\\', this.value)">';
        rowHtml += '</div>';

        rowHtml += '<div style="flex: 1; display: flex; align-items: center; gap: 0.35rem;">';
        rowHtml += '<span style="color: #71717a; font-size: 0.85rem;">€</span>';
        rowHtml += '<input type="number" step="0.50" min="0" value="' + impEsc + '" placeholder="0.00" ';
        rowHtml += 'style="width: 100%; background: #181920; border: 1px solid #333645; color: #fff; padding: 0.45rem 0.65rem; border-radius: 6px; font-size: 0.85rem; box-sizing: border-box;" ';
        rowHtml += 'oninput="aggiornaQuotaItem(' + idx + ', \\'importo\\', this.value)">';
        rowHtml += '</div>';

        rowHtml += '<div>';
        rowHtml += '<button type="button" onclick="rimuoviRigaQuota(' + idx + ')" title="Rimuovi questa quota" ';
        rowHtml += 'style="background: #272a37; border: 1px solid rgba(239, 68, 68, 0.3); color: #f87171; border-radius: 6px; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s;">';
        rowHtml += '✕';
        rowHtml += '</button>';
        rowHtml += '</div>';

        row.innerHTML = rowHtml;
        container.appendChild(row);
      });

      aggiornaAnteprimaChipsLive();
    }

    function aggiungiRigaQuota() {
      LISTA_QUOTE.push({ nome: 'Nuovo Tipo', importo: '10.00' });
      renderRigheQuote();
    }

    function rimuoviRigaQuota(idx) {
      if (LISTA_QUOTE.length <= 1) {
        alert('Devi mantenere almeno un tipo di quota predefinita.');
        return;
      }
      LISTA_QUOTE.splice(idx, 1);
      renderRigheQuote();
    }

    function aggiornaQuotaItem(idx, campo, val) {
      if (LISTA_QUOTE[idx]) {
        LISTA_QUOTE[idx][campo] = val;
        aggiornaAnteprimaChipsLive();
      }
    }

    function aggiornaAnteprimaChipsLive() {
      const preview = document.getElementById('anteprimaChipsLive');
      if (!preview) return;
      preview.innerHTML = '';
      LISTA_QUOTE.forEach(q => {
        if (!q.nome && !q.importo) return;
        const chip = document.createElement('span');
        chip.className = 'chip-quota';
        chip.style.cursor = 'default';
        chip.textContent = (q.nome || 'Quota') + ' (€ ' + (q.importo || '0.00') + ')';
        preview.appendChild(chip);
      });
      const altro = document.createElement('span');
      altro.className = 'chip-quota';
      altro.style.cursor = 'default';
      altro.textContent = '✏️ Altro Importo';
      preview.appendChild(altro);
    }

    function preparaSalvataggioRegole() {
      const pulite = LISTA_QUOTE.filter(q => (q.nome && q.nome.trim() !== ''));
      const jsonStr = JSON.stringify(pulite);
      document.getElementById('cfg_quote_json').value = jsonStr;

      // Retrocompatibilità coi campi storici in caso di script precedenti
      document.getElementById('cfg_quota_ordinaria_legacy').value = pulite[0] ? pulite[0].importo : '10.00';
      document.getElementById('cfg_quota_ridotta_legacy').value = pulite[1] ? pulite[1].importo : '5.00';
      document.getElementById('cfg_quota_sostenitore_legacy').value = pulite[2] ? pulite[2].importo : '25.00';
    }

    function filtraDomande() {
      const q = (document.getElementById('domandeSearch').value || '').toLowerCase();
      const righe = document.querySelectorAll('.riga-domanda');
      righe.forEach(r => {
        const testo = r.getAttribute('data-testo') || '';
        const tipoMatch = window.filtroAttivo === 'tutti' || !window.filtroAttivo || r.getAttribute('data-tipo') === window.filtroAttivo;
        r.style.display = (testo.includes(q) && tipoMatch) ? '' : 'none';
      });
    }

    function impostaFiltro(tipo, btn) {
      window.filtroAttivo = tipo;
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      filtraDomande();
    }

    function apriRegoleModal() {
      renderRigheQuote();
      document.getElementById('modalRegole').classList.add('active');
    }
    function chiudiRegoleModal() {
      document.getElementById('modalRegole').classList.remove('active');
    }

    function aggiornaAnteprimaRegole() {
      const pref = document.getElementById('cfg_prefisso').value || '';
      const cifre = parseInt(document.getElementById('cfg_cifre').value || '1', 10);
      const prox = parseInt(document.getElementById('cfg_prossimo').value || '1', 10);
      const anteprima = pref + String(prox).padStart(cifre, '0');
      document.getElementById('anteprimaTesseraCfg').textContent = anteprima;
    }

    function apriModificaModal(socio) {
      document.getElementById('mod_socio_id').value = socio.id || '';
      document.getElementById('mod_tutore_id').value = socio.tutore_id || '';
      document.getElementById('mod_nome').value = socio.nome || '';
      document.getElementById('mod_cognome').value = socio.cognome || '';
      document.getElementById('mod_cf').value = socio.codice_fiscale || '';
      document.getElementById('mod_data_nascita').value = socio.data_nascita || '';
      document.getElementById('mod_luogo_nascita').value = socio.luogo_nascita || '';
      document.getElementById('mod_residenza').value = socio.residenza_indirizzo || '';
      document.getElementById('mod_email').value = socio.email || '';
      document.getElementById('mod_telefono').value = socio.telefono || '';

      const isMin = !!socio.tutore_id || socio.tipo_socio === 'minore' || !!socio.tutore_nome;
      const sezT = document.getElementById('mod_sezione_tutore');
      if (isMin) {
        sezT.style.display = 'block';
        document.getElementById('mod_t_nome').value = socio.tutore_nome || '';
        document.getElementById('mod_t_cognome').value = socio.tutore_cognome || '';
        document.getElementById('mod_t_cf').value = socio.tutore_codice_fiscale || '';
        document.getElementById('mod_t_telefono').value = socio.tutore_telefono || '';
        document.getElementById('mod_t_email').value = socio.tutore_email || '';
        document.getElementById('mod_t_parentela').value = socio.tutore_grado_parentela || '';
      } else {
        sezT.style.display = 'none';
      }

      document.getElementById('modalModifica').classList.add('active');
    }
    function chiudiModificaModal() {
      document.getElementById('modalModifica').classList.remove('active');
    }

    function apriDossier(socio) {
      document.getElementById('dossierTitolo').textContent = 'Fascicolo: ' + (socio.cognome || '') + ' ' + (socio.nome || '');
      const isMinore = !!socio.tutore_id || socio.tipo_socio === 'minore' || !!socio.tutore_nome;

      // Selezione automatica del chip più coerente con la tipologia socio
      let quotaSelezionata = LISTA_QUOTE[0] ? LISTA_QUOTE[0].importo : '10.00';
      if (isMinore) {
        const qMin = LISTA_QUOTE.find(q => /minor|lab|alliev|giovan/i.test(q.nome || ''));
        if (qMin) quotaSelezionata = qMin.importo;
      }

      let html = '';
      html += '<div class="normativa-box">';
      html += '<strong>Riferimento Normativo Art. 23 D.Lgs 117/2017:</strong> L&apos;ammissione a socio &egrave; deliberata dal Consiglio Direttivo e comunicata all&apos;interessato, con tempestiva annotazione nel Libro dei Soci.';
      html += '</div>';

      html += '<h4 style="margin: 0 0 0.75rem 0; color: #ffffff; font-size: 0.95rem; border-bottom: 1px solid #272a37; padding-bottom: 0.4rem;">Dati Anagrafici Candidato</h4>';
      html += '<div class="dossier-grid">';
      html += '<div class="dossier-item"><div class="dossier-label">Nome Completo</div><div class="dossier-val">' + (socio.nome || '') + ' ' + (socio.cognome || '') + '</div></div>';
      html += '<div class="dossier-item"><div class="dossier-label">Codice Fiscale</div><div class="dossier-val"><code style="color:' + '${primaryColor}' + '">' + (socio.codice_fiscale || '—') + '</code></div></div>';
      html += '<div class="dossier-item"><div class="dossier-label">Nascita</div><div class="dossier-val">' + (socio.data_nascita || '—') + ' (' + (socio.luogo_nascita || '—') + ')</div></div>';
      html += '<div class="dossier-item"><div class="dossier-label">Residenza</div><div class="dossier-val">' + (socio.residenza_indirizzo || '—') + '</div></div>';
      html += '<div class="dossier-item"><div class="dossier-label">Telefono</div><div class="dossier-val">' + (socio.telefono || '—') + '</div></div>';
      html += '<div class="dossier-item"><div class="dossier-label">Email</div><div class="dossier-val">' + (socio.email || '—') + '</div></div>';
      html += '</div>';

      if (isMinore) {
        html += '<h4 style="margin: 0 0 0.75rem 0; color: #fbbf24; font-size: 0.95rem; border-bottom: 1px solid #272a37; padding-bottom: 0.4rem;">Tutore Legale Esercente la Responsabilit&agrave; Genitoriale</h4>';
        html += '<div class="dossier-grid">';
        html += '<div class="dossier-item"><div class="dossier-label">Nome Tutore</div><div class="dossier-val">' + (socio.tutore_nome || '') + ' ' + (socio.tutore_cognome || '') + '</div></div>';
        html += '<div class="dossier-item"><div class="dossier-label">Codice Fiscale Tutore</div><div class="dossier-val"><code>' + (socio.tutore_codice_fiscale || '—') + '</code></div></div>';
        html += '<div class="dossier-item"><div class="dossier-label">Contatti Tutore</div><div class="dossier-val">' + (socio.tutore_telefono || '—') + ' &bull; ' + (socio.tutore_email || '—') + '</div></div>';
        html += '<div class="dossier-item"><div class="dossier-label">Grado Parentela</div><div class="dossier-val">' + (socio.tutore_grado_parentela || 'Genitore/Tutore') + '</div></div>';
        html += '</div>';
      }

      html += '<div class="delibera-box">';
      html += '<h4>✍️ Provvedimento di Delibera del Consiglio Direttivo</h4>';
      html += '<form action="/admin/approva-socio" method="POST" style="margin: 0;">';
      html += '<input type="hidden" name="socio_id" value="' + socio.id + '">';

      html += '<div class="form-row">';
      html += '<div class="form-group">';
      html += '<label for="data_delibera">Data Delibera CD</label>';
      html += '<input type="date" name="data_delibera" id="data_delibera" value="${dataOggi}" required>';
      html += '</div>';
      html += '<div class="form-group">';
      html += '<label for="numero_verbale">Numero Verbale CD</label>';
      html += '<input type="text" name="numero_verbale" id="numero_verbale" placeholder="es. 01/${new Date().getFullYear()}" required>';
      html += '</div>';
      html += '<div class="form-group">';
      html += '<label for="numero_tessera">Numero Tessera Assegnata</label>';
      html += '<input type="text" name="numero_tessera" id="numero_tessera" value="' + CONFIG_SOCI.prossimaTessera + '" required style="font-weight: 700; color:' + '${primaryColor}' + '">';
      html += '<div style="font-size: 0.72rem; color: #71717a; margin-top: 2px;">Default calcolato da D1 (modificabile se cartacea)</div>';
      html += '</div>';
      html += '</div>';

      // SELETTORE CHIP RAPIDI QUOTA DINAMICI
      html += '<div class="form-group" style="margin-bottom: 1rem;">';
      html += '<label>Importo Quota Sociale d&apos;iscrizione (&euro;)</label>';
      html += '<div class="chips-group">';
      
      let primoTrovato = false;
      LISTA_QUOTE.forEach(q => {
        const isAttivo = (q.importo === quotaSelezionata && !primoTrovato);
        if (isAttivo) primoTrovato = true;
        html += '<button type="button" class="chip-quota ' + (isAttivo ? 'active' : '') + '" data-quota="' + q.importo + '" onclick="impostaChipQuota(this)">' + (q.nome || 'Quota') + ' (&euro; ' + q.importo + ')</button>';
      });
      html += '<button type="button" class="chip-quota" data-quota="" onclick="impostaChipQuota(this)">✏️ Altro Importo</button>';
      html += '</div>';

      html += '<div class="form-row" style="margin-bottom: 0;">';
      html += '<div class="form-group">';
      html += '<input type="number" step="0.50" min="0" name="quota_versata" id="quota_versata_input" value="' + quotaSelezionata + '" placeholder="0.00" required>';
      html += '</div>';
      html += '<div class="form-group">';
      html += '<select name="metodo_pagamento" id="metodo_pagamento" required>';
      html += '<option value="Contanti">Pagamento: Contanti</option>';
      html += '<option value="Bonifico">Pagamento: Bonifico Bancario</option>';
      html += '<option value="POS">Pagamento: POS / Carta</option>';
      html += '<option value="Esente">Esente da Quota</option>';
      html += '</select>';
      html += '</div>';
      html += '</div>';
      html += '</div>';

      html += '<div class="form-group" style="margin-bottom: 1.25rem;">';
      html += '<label for="note_delibera">Note / Estremi Ricevuta (Opzionale)</label>';
      html += '<textarea name="note_delibera" id="note_delibera" rows="2" placeholder="Annotazioni interne per la segreteria o cassa..."></textarea>';
      html += '</div>';

      html += '<div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #272a37; padding-top: 1rem;">';
      html += '<button type="button" class="btn-action btn-modifica-mini" onclick="chiudiDossier()">Chiudi</button>';
      html += '<div style="display: flex; gap: 0.5rem; flex-wrap: wrap; justify-content: flex-end;">';
      html += '<button type="button" class="btn-action btn-modifica-mini" onclick="mostraNonAccoglimento()" aria-controls="boxNonAccoglimento">✖️ Non accogliere</button>';
      html += '<button type="submit" class="btn-action btn-dossier" style="padding: 0.65rem 1.35rem; font-size: 0.9rem;">';
      html += '⚖️ Delibera &amp; Iscrivi a Libro Soci';
      html += '</button>';
      html += '</div>';
      html += '</div>';

      html += '</form>';
      html += '</div>';

      // DELIBERA DI NON ACCOGLIMENTO (art. 23 c. 2: motivata e comunicata entro 60 giorni)
      html += '<div class="delibera-box" id="boxNonAccoglimento" hidden style="margin-top: 1rem; border-color: #ef444466;">';
      html += '<h4>📄 Delibera di non accoglimento</h4>';
      html += '<p style="font-size: 0.8rem; margin: 0 0 0.8rem; opacity: 0.85;">La delibera va motivata e comunicata all&apos;interessato entro 60 giorni. Se in 5.1 &egrave; attiva l&apos;email «Domanda di ammissione respinta», la comunicazione parte in automatico con la motivazione scritta qui.</p>';
      html += '<form action="/admin/respingi-socio" method="POST" style="margin: 0;" onsubmit="return confirm(&apos;Confermi che il Consiglio Direttivo non ha accolto la domanda?&apos;);">';
      html += '<input type="hidden" name="socio_id" value="' + socio.id + '">';
      html += '<div class="form-row">';
      html += '<div class="form-group"><label for="na_data">Data Delibera CD</label><input type="date" name="data_delibera" id="na_data" value="${dataOggi}" required></div>';
      html += '<div class="form-group"><label for="na_verbale">Numero Verbale CD</label><input type="text" name="numero_verbale" id="na_verbale" placeholder="es. 01/${new Date().getFullYear()}" required></div>';
      html += '</div>';
      html += '<div class="form-group" style="margin-bottom: 1rem;"><label for="na_motivazione">Motivazione (sar&agrave; comunicata all&apos;interessato)</label>';
      html += '<textarea name="motivazione" id="na_motivazione" rows="3" maxlength="1000" required placeholder="es. Mancanza dei requisiti previsti dall&apos;art. … dello Statuto"></textarea></div>';
      html += '<div style="display: flex; justify-content: flex-end; gap: 0.5rem;">';
      html += '<button type="button" class="btn-action btn-modifica-mini" onclick="document.getElementById(&apos;boxNonAccoglimento&apos;).hidden = true">Annulla</button>';
      html += '<button type="submit" class="btn-action btn-dossier" style="background: #b91c1c; border-color: #b91c1c; color: #ffffff;">Registra non accoglimento</button>';
      html += '</div>';
      html += '</form>';
      html += '</div>';

      document.getElementById('dossierContenuto').innerHTML = html;
      document.getElementById('modalDossier').classList.add('active');
    }

    function mostraNonAccoglimento() {
      var box = document.getElementById('boxNonAccoglimento');
      box.hidden = false;
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      document.getElementById('na_motivazione').focus();
    }

    function chiudiDossier() {
      document.getElementById('modalDossier').classList.remove('active');
    }

    function impostaChipQuota(btn) {
      document.querySelectorAll('.chip-quota').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      const val = btn.getAttribute('data-quota');
      const inp = document.getElementById('quota_versata_input');
      if (val !== null && val !== '') {
        inp.value = val;
      } else {
        inp.value = '';
        inp.focus();
      }
    }
  </script>
  `;
}
