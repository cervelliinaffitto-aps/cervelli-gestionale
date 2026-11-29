// src/area1-soci/1-1-domande.js - Gestione Domande di Ammissione & Delibera CD (Bibbia v2.4)
// Modulo conforme a Codice Terzo Settore (D.Lgs 117/2017), RUNTS e gestione minori/GDPR

export function renderDomandeView(domande = [], settings = {}, msg = '') {
  const primaryColor = settings.colore_primario || '#D98295';
  const nomeAps = settings.nome_aps || 'Cervelli in Affitto APS';

  const totali = (domande || []).length;
  const minori = (domande || []).filter(d => !!d.tutore_id || d.tipo_socio === 'minore' || !!d.tutore_nome).length;
  const ordinari = totali - minori;
  const isApprovato = (msg === 'approvazione_ok');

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
    .filter-pills { display: flex; gap: 0.5rem; }
    .filter-btn { background: #111218; border: 1px solid #272a37; color: #a1a1aa; padding: 0.5rem 1rem; border-radius: 8px; font-size: 0.85rem; font-weight: 600; cursor: pointer; transition: all 0.2s; }
    .filter-btn.active, .filter-btn:hover { background: #272a37; color: #ffffff; border-color: #3b3f54; }
    .filter-btn.active { border-color: ${primaryColor}; color: ${primaryColor}; }
    .table-container { background: #181920; border: 1px solid #272a37; border-radius: 12px; overflow-x: auto; box-shadow: 0 4px 20px rgba(0,0,0,0.3); }
    .custom-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 0.9rem; }
    .custom-table th { background: #13141a; color: #a1a1aa; font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.05em; padding: 0.9rem 1.15rem; border-bottom: 1px solid #272a37; }
    .custom-table td { padding: 1rem 1.15rem; border-bottom: 1px solid #1e2029; color: #e4e4e7; vertical-align: middle; }
    .custom-table tr:hover td { background: #1d1e27; }
    .badge { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.3rem 0.65rem; border-radius: 6px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; }
    .badge-minore { background: rgba(96, 165, 250, 0.15); color: #93c5fd; border: 1px solid rgba(96, 165, 250, 0.3); }
    .badge-ordinario { background: rgba(16, 185, 129, 0.15); color: #6ee7b7; border: 1px solid rgba(16, 185, 129, 0.3); }
    .badge-attesa { background: rgba(245, 158, 11, 0.15); color: #fcd34d; border: 1px solid rgba(245, 158, 11, 0.3); }
    .btn-action { background: #111218; border: 1px solid #333645; color: #f4f4f5; padding: 0.45rem 0.85rem; border-radius: 6px; font-size: 0.82rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 0.4rem; transition: all 0.15s ease; }
    .btn-action:hover { background: #272a37; border-color: #4b5068; }
    .btn-approve { background: #064e3b; border: 1px solid #059669; color: #ecfdf5; }
    .btn-approve:hover { background: #059669; color: #ffffff; box-shadow: 0 0 12px rgba(16, 185, 129, 0.4); }
    .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0, 0, 0, 0.75); backdrop-filter: blur(6px); z-index: 99999; display: flex; align-items: center; justify-content: center; padding: 1.5rem; }
    .modal-box { background: #181920; border: 1px solid #333645; border-radius: 14px; width: 100%; max-width: 600px; max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 45px rgba(0,0,0,0.8); }
    .modal-header { padding: 1.25rem 1.5rem; border-bottom: 1px solid #272a37; display: flex; justify-content: space-between; align-items: center; }
    .modal-header h3 { margin: 0; font-size: 1.2rem; color: #ffffff; font-weight: 700; }
    .btn-close { background: transparent; border: none; color: #a1a1aa; font-size: 1.5rem; line-height: 1; cursor: pointer; padding: 0; }
    .btn-close:hover { color: #ffffff; }
    .modal-body { padding: 1.5rem; }
    .form-group { margin-bottom: 1.15rem; }
    .form-group label { display: block; font-size: 0.85rem; font-weight: 600; color: #d4d4d8; margin-bottom: 0.35rem; }
    .form-group input { width: 100%; background: #111218; border: 1px solid #333645; color: #ffffff; padding: 0.65rem 0.85rem; border-radius: 8px; font-size: 0.9rem; outline: none; box-sizing: border-box; }
    .form-group input:focus { border-color: ${primaryColor}; }
    .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .modal-footer { padding: 1.15rem 1.5rem; border-top: 1px solid #272a37; display: flex; justify-content: flex-end; gap: 0.75rem; background: #13141a; border-bottom-left-radius: 14px; border-bottom-right-radius: 14px; }
    .dettaglio-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; background: #111218; border: 1px solid #272a37; padding: 1rem; border-radius: 8px; margin-bottom: 1rem; }
    .dettaglio-item font { font-size: 0.88rem; }
    .dettaglio-item strong { display: block; font-size: 0.75rem; text-transform: uppercase; color: #71717a; margin-bottom: 0.2rem; }
  </style>

  <div class="domande-container">
    <div class="domande-header">
      <div>
        <h1 class="domande-title">1.1 Domande di Ammissione & Delibera</h1>
        <p class="domande-subtitle">${nomeAps} &bull; Registro deliberativo a norma Codice Terzo Settore (D.Lgs 117/2017)</p>
      </div>
    </div>

    <div class="stats-row">
      <div class="stat-card amber"><span class="stat-card-label">Domande in Attesa CD</span><span class="stat-card-val">${totali}</span></div>
      <div class="stat-card blue"><span class="stat-card-label">Allievi Minori (Laboratorio)</span><span class="stat-card-val">${minori}</span></div>
      <div class="stat-card primary"><span class="stat-card-label">Soci Ordinari / Adulti</span><span class="stat-card-val">${ordinari}</span></div>
    </div>

    <div class="toolbar-wrap">
      <div class="search-input-wrap">
        <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
        <input type="text" id="filtroRicerca" placeholder="Cerca per cognome, nome o codice fiscale..." oninput="applicaFiltri()" />
      </div>
      <div class="filter-pills">
        <button type="button" class="filter-btn active" id="btnFiltroTutti" onclick="impostaFiltroTipo('tutti')">Tutte (${totali})</button>
        <button type="button" class="filter-btn" id="btnFiltroMinori" onclick="impostaFiltroTipo('minore')">Solo Minori (${minori})</button>
        <button type="button" class="filter-btn" id="btnFiltroAdulti" onclick="impostaFiltroTipo('ordinario')">Solo Ordinari (${ordinari})</button>
      </div>
    </div>

    <div class="table-container">
      <table class="custom-table" id="tabellaDomande">
        <thead>
          <tr>
            <th>Candidato Socio</th>
            <th>Codice Fiscale</th>
            <th>Tipologia</th>
            <th>Contatti</th>
            <th>Data Domanda</th>
            <th>Stato</th>
            <th style="text-align: right;">Azioni</th>
          </tr>
        </thead>
        <tbody>
          ${totali === 0 ? `
            <tr>
              <td colspan="7" style="text-align: center; padding: 2.5rem; color: #a1a1aa;">
                Nessuna nuova domanda di ammissione in attesa. Tutte le richieste sono state deliberate!
              </td>
            </tr>
          ` : (domande || []).map(d => {
            const isMin = !!d.tutore_id || d.tipo_socio === 'minore' || !!d.tutore_nome;
            const tipoLabel = isMin ? 'Minore' : 'Ordinario';
            const badgeClass = isMin ? 'badge-minore' : 'badge-ordinario';
            const dataFmt = d.created_at ? new Date(d.created_at).toLocaleDateString('it-IT') : (d.data_richiesta ? new Date(d.data_richiesta).toLocaleDateString('it-IT') : 'Recente');
            const contatti = d.email || d.tutore_email || d.telefono || d.tutore_telefono || 'N.D.';

            return `
            <tr class="riga-domanda" data-tipo="${isMin ? 'minore' : 'ordinario'}" data-testo="${(d.cognome || '')} ${(d.nome || '')} ${(d.codice_fiscale || '')}".toLowerCase()>
              <td>
                <div style="font-weight: 700; color: #ffffff;">${d.cognome || ''} ${d.nome || ''}</div>
                ${isMin && d.tutore_nome ? `<div style="font-size: 0.78rem; color: #a1a1aa;">Genitore: ${d.tutore_cognome || ''} ${d.tutore_nome}</div>` : ''}
              </td>
              <td><code style="background: #111218; padding: 0.2rem 0.4rem; border-radius: 4px; border: 1px solid #272a37; font-size: 0.82rem;">${d.codice_fiscale || 'N.D.'}</code></td>
              <td><span class="badge ${badgeClass}">${tipoLabel}</span></td>
              <td style="font-size: 0.85rem; color: #d4d4d8;">${contatti}</td>
              <td style="font-size: 0.85rem; color: #a1a1aa;">${dataFmt}</td>
              <td><span class="badge badge-attesa">In Attesa CD</span></td>
              <td style="text-align: right;">
                <div style="display: inline-flex; gap: 0.5rem;">
                  <button type="button" class="btn-action" onclick="apriDettagli('${d.id}')">Dossier</button>
                  <button type="button" class="btn-action btn-approve" onclick="apriModalDelibera('${d.id}')">Approva & Delibera</button>
                </div>
              </td>
            </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>

    <!-- MODAL 1: Delibera CD -->
    <div id="modalDelibera" class="modal-overlay" style="display: none;">
      <div class="modal-box">
        <div class="modal-header">
          <h3>Delibera Ammissione Socio (Consiglio Direttivo)</h3>
          <button type="button" class="btn-close" onclick="chiudiModal('modalDelibera')">&times;</button>
        </div>
        <form method="POST" action="/admin/approva-socio">
          <input type="hidden" name="socio_id" id="deliberaSocioId" value="" />
          <div class="modal-body">
            <div style="background: rgba(217, 130, 149, 0.1); border: 1px solid rgba(217, 130, 149, 0.3); border-radius: 8px; padding: 0.85rem 1rem; margin-bottom: 1.25rem;">
              <span style="font-size: 0.82rem; color: #a1a1aa; text-transform: uppercase;">Candidato:</span>
              <div id="deliberaSocioNome" style="font-size: 1.1rem; font-weight: 700; color: #ffffff; margin-top: 0.2rem;"></div>
            </div>
            <div class="form-grid-2">
              <div class="form-group">
                <label for="numero_verbale">Numero Verbale CD *</label>
                <input type="text" id="numero_verbale" name="numero_verbale" placeholder="Es. Verbale CD 03/2026" required />
              </div>
              <div class="form-group">
                <label for="data_delibera">Data Seduta Direttivo *</label>
                <input type="date" id="data_delibera" name="data_delibera" required />
              </div>
            </div>
            <div class="form-grid-2">
              <div class="form-group">
                <label for="numero_tessera">Numero Tessera Ufficiale APS *</label>
                <input type="text" id="numero_tessera" name="numero_tessera" placeholder="Es. 2026-0042" required />
              </div>
              <div class="form-group">
                <label for="quota_versata">Quota Associativa (€) *</label>
                <input type="number" id="quota_versata" name="quota_versata" value="10.00" step="0.50" min="0" required />
              </div>
            </div>
            <p style="font-size: 0.78rem; color: #71717a; margin-top: 0.5rem; line-height: 1.4;">
              * La delibera formalizza l'iscrizione a <strong>Libro Soci Ufficiale</strong> (Sezione 1.2) con decorrenza della copertura assicurativa UILT.
            </p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn-action" onclick="chiudiModal('modalDelibera')">Annulla</button>
            <button type="submit" class="btn-action btn-approve" style="padding: 0.65rem 1.35rem;">Conferma Delibera & Iscrivi &rarr;</button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL 2: Dossier Minore / Tutore / GDPR -->
    <div id="modalDettagli" class="modal-overlay" style="display: none;">
      <div class="modal-box" style="max-width: 650px;">
        <div class="modal-header">
          <h3>Dossier Domanda & Consensi Privacy</h3>
          <button type="button" class="btn-close" onclick="chiudiModal('modalDettagli')">&times;</button>
        </div>
        <div class="modal-body" id="corpoDettagli"></div>
        <div class="modal-footer">
          <button type="button" class="btn-action" onclick="chiudiModal('modalDettagli')">Chiudi</button>
          <button type="button" class="btn-action btn-approve" id="btnDeliberaDaDettagli">Procedi con la Delibera &rarr;</button>
        </div>
      </div>
    </div>

    <!-- Toast di conferma -->
    <div id="toastApprovato" style="display: ${isApprovato ? 'flex' : 'none'}; position: fixed; top: 25px; right: 25px; z-index: 99999; background: #064e3b; color: #ecfdf5; border: 1px solid #10b981; padding: 14px 24px; border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.6); font-size: 0.95rem; font-weight: 600; align-items: center; gap: 12px; backdrop-filter: blur(10px);">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
      <span>Delibera registrata con successo! Socio iscritto a Libro Soci.</span>
    </div>
  </div>

  <script>
    const archivioDomande = ${JSON.stringify(domande || [])};
    let filtroAttivo = 'tutti';

    if (${isApprovato}) {
      setTimeout(() => {
        const toast = document.getElementById('toastApprovato');
        if (toast) toast.style.display = 'none';
      }, 4500);
    }

    function impostaFiltroTipo(tipo) {
      filtroAttivo = tipo;
      document.getElementById('btnFiltroTutti').classList.toggle('active', tipo === 'tutti');
      document.getElementById('btnFiltroMinori').classList.toggle('active', tipo === 'minore');
      document.getElementById('btnFiltroAdulti').classList.toggle('active', tipo === 'ordinario');
      applicaFiltri();
    }

    function applicaFiltri() {
      const q = (document.getElementById('filtroRicerca').value || '').toLowerCase().trim();
      const righe = document.querySelectorAll('.riga-domanda');
      righe.forEach(riga => {
        const tipo = riga.getAttribute('data-tipo');
        const testo = riga.getAttribute('data-testo') || '';
        const matchTipo = (filtroAttivo === 'tutti' || filtroAttivo === tipo);
        const matchRicerca = !q || testo.includes(q);
        riga.style.display = (matchTipo && matchRicerca) ? '' : 'none';
      });
    }

    function apriModalDelibera(id) {
      const d = archivioDomande.find(x => String(x.id) === String(id));
      if (!d) return;
      document.getElementById('deliberaSocioId').value = d.id;
      document.getElementById('deliberaSocioNome').textContent = (d.cognome || '') + ' ' + (d.nome || '') + ' (' + (d.codice_fiscale || '') + ')';
      document.getElementById('data_delibera').value = new Date().toISOString().split('T')[0];
      const anno = new Date().getFullYear();
      document.getElementById('numero_verbale').value = 'Verbale CD del ' + new Date().toLocaleDateString('it-IT');
      document.getElementById('numero_tessera').value = 'APS-' + anno + '-' + String(d.id).slice(-4).toUpperCase();
      chiudiModal('modalDettagli');
      document.getElementById('modalDelibera').style.display = 'flex';
    }

    function apriDettagli(id) {
      const d = archivioDomande.find(x => String(x.id) === String(id));
      if (!d) return;
      const isMin = !!d.tutore_id || d.tipo_socio === 'minore' || !!d.tutore_nome;
      const html = \`
        <div style="margin-bottom: 1rem;">
          <h4 style="margin: 0 0 0.5rem 0; color: #ffffff; font-size: 1.1rem;">\${d.cognome || ''} \${d.nome || ''}</h4>
          <span class="badge \${isMin ? 'badge-minore' : 'badge-ordinario'}">\${isMin ? 'Allievo Minorenne (Laboratorio)' : 'Socio Ordinario'}</span>
        </div>
        <div class="dettaglio-grid">
          <div class="dettaglio-item"><strong>Codice Fiscale</strong><code>\${d.codice_fiscale || 'N.D.'}</code></div>
          <div class="dettaglio-item"><strong>Data di Nascita</strong>\${d.data_nascita || 'N.D.'} (\${d.luogo_nascita || 'N.D.'})</div>
          <div class="dettaglio-item"><strong>Residenza</strong>\${d.indirizzo_residenza || ''} \${d.comune_residenza || ''}</div>
          <div class="dettaglio-item"><strong>Recapiti</strong>\${d.email || d.tutore_email || 'N.D.'} | \${d.telefono || d.tutore_telefono || 'N.D.'}</div>
        </div>
        \${isMin ? \`
        <div style="background: rgba(96, 165, 250, 0.08); border: 1px solid rgba(96, 165, 250, 0.25); border-radius: 8px; padding: 0.85rem 1rem; margin-bottom: 1rem;">
          <div style="color: #93c5fd; font-size: 0.8rem; font-weight: 700; text-transform: uppercase; margin-bottom: 0.4rem;">Genitore / Tutore Legale</div>
          <div style="font-size: 0.85rem; color: #e4e4e7;"><strong>\${d.tutore_cognome || ''} \${d.tutore_nome || 'N.D.'}</strong> (CF: \${d.tutore_codice_fiscale || 'N.D.'})</div>
          <div style="font-size: 0.82rem; color: #a1a1aa; margin-top: 0.2rem;">Tel: \${d.tutore_telefono || 'N.D.'} | Email: \${d.tutore_email || 'N.D.'}</div>
        </div>
        \` : ''}
        <div style="background: #111218; border: 1px solid #272a37; border-radius: 8px; padding: 0.85rem 1rem;">
          <div style="color: #a1a1aa; font-size: 0.78rem; text-transform: uppercase; font-weight: 700; margin-bottom: 0.4rem;">Stato Consensi Privacy GDPR & Statuto</div>
          <div style="font-size: 0.82rem; color: #d4d4d8; line-height: 1.6;">
            <div>&bull; Statuto & Regolamento APS: <strong style="color: #34d399;">Accettato</strong></div>
            <div>&bull; Trattamento Dati Personali (GDPR): <strong style="color: #34d399;">Accettato</strong></div>
            <div>&bull; Liberatoria Immagini/Video (Saggi Teatrali): <strong style="color: \${d.liberatoria_foto_video === 'no' ? '#f87171' : '#34d399'};">\${d.liberatoria_foto_video === 'no' ? 'Non Acconsentito' : 'Acconsentito'}</strong></div>
          </div>
        </div>
      \`;
      document.getElementById('corpoDettagli').innerHTML = html;
      document.getElementById('btnDeliberaDaDettagli').onclick = () => apriModalDelibera(id);
      document.getElementById('modalDettagli').style.display = 'flex';
    }

    function chiudiModal(id) {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    }

    window.addEventListener('click', function(e) {
      if (e.target.classList.contains('modal-overlay')) e.target.style.display = 'none';
    });
  </script>
  `;
}
