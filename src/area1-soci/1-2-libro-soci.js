// src/area1-soci/1-2-libro-soci.js
// Libro Soci Ufficiale: anagrafica soci, fascicolo popup, stampa tessera, annullamento delibera ed eliminazione.
import { meseInizio, annoSocialeCorrente, etichettaAnno } from '../shared/anno-sociale.js';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function statoSocio(socio) {
  return String(socio?.stato_richiesta || socio?.stato_ammissione || '').trim().toLowerCase();
}

function socioAttivo(socio) {
  const stato = statoSocio(socio);
  return stato === 'approvato' || stato === 'attivo';
}

function eMinore(socio) {
  return Boolean(socio?.tutore_id || socio?.tutore_nome || String(socio?.tipo_socio || '').toLowerCase() === 'minore');
}

function tipoSocio(socio) {
  const raw = String(socio?.tipo_socio || '').trim();
  const normalizzato = raw.toLowerCase();
  if (eMinore(socio)) return 'Minore';
  if (normalizzato.includes('sosten')) return 'Sostenitore';
  if (!raw || normalizzato === 'ordinario') return 'Ordinario';
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function dataAmmissione(socio) {
  const valore = socio?.data_delibera || socio?.data_ammissione || socio?.created_at || '';
  if (!valore) return '';
  const data = String(valore).slice(0, 10);
  const parti = data.split('-');
  return parti.length === 3 ? `${parti[2]}/${parti[1]}/${parti[0]}` : data;
}

export function renderLibroSociView(soci = [], settings = {}, msg = '', opzioni = {}) {
  // Pacchetto I1-bis: permessi della pagina (6.1) e messaggi d'errore della modifica
  const puoModificare = opzioni.puoModificare !== false;
  const puoEliminare = opzioni.puoEliminare !== false;
  const erroreMod = opzioni.errore || '';
  const apriId = opzioni.apri || '';
  const primaryColor = settings.colore_primario || '#D98295';
  const suPrimario = settings.su_primario || '#ffffff'; // testo leggibile sopra il colore primario (calcolato in shared/aspetto-temi.js)
  const nomeAps = settings.nome_aps || 'Cervelli in Affitto APS';
  const logoAps = settings.logo_url || '';
  // Pacchetto H: anno sociale APS (dal 1° novembre: «2026/27»), stesso calcolo di 1.5
  const meseSoc = meseInizio(settings);
  const annoCorrente = annoSocialeCorrente(meseSoc);
  const etichettaCorrente = etichettaAnno(annoCorrente, meseSoc);
  const attivi = (Array.isArray(soci) ? soci : []).filter(socioAttivo);
  const ordinari = attivi.filter(s => !eMinore(s) && !String(s.tipo_socio || '').toLowerCase().includes('sosten'));
  const minori = attivi.filter(eMinore);
  const sostenitori = attivi.filter(s => String(s.tipo_socio || '').toLowerCase().includes('sosten'));
  const datiJson = JSON.stringify(attivi).replace(/</g, '\\u003c');

  return `
  <style>
    .libro-wrap { max-width: 1400px; margin: 0 auto; padding: 1.5rem; color: #f4f4f5; font-family: 'Outfit', sans-serif; }
    .libro-header { display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; flex-wrap:wrap; margin-bottom:1.4rem; }
    .libro-title { margin:0 0 .35rem; color:#fff; font-size:1.65rem; letter-spacing:-.02em; }
    .libro-subtitle { margin:0; color:#a1a1aa; font-size:.9rem; }
    .libro-actions { display:flex; gap:.6rem; flex-wrap:wrap; }
    .libro-btn { display:inline-flex; align-items:center; gap:.45rem; border:1px solid #383c4e; border-radius:8px; padding:.62rem .9rem; color:#f4f4f5; background:#1f212a; font-size:.84rem; font-weight:600; text-decoration:none; cursor:pointer; transition:all .15s ease; }
    .libro-btn:hover { border-color:${primaryColor}; background:#282b36; }
    .libro-btn-primary { background:${primaryColor}; border-color:${primaryColor}; color:${suPrimario}; }
    .libro-btn-danger { background:rgba(239,68,68,0.15); border-color:#ef4444; color:#fca5a5; }
    .libro-btn-danger:hover { background:rgba(239,68,68,0.3); border-color:#f87171; color:#fff; }
    .libro-btn-warning { background:rgba(245,158,11,0.15); border-color:#f59e0b; color:#fcd34d; }
    .libro-btn-warning:hover { background:rgba(245,158,11,0.3); border-color:#fbbf24; color:#fff; }
    .libro-stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:.8rem; margin-bottom:1.2rem; }
    .libro-stat { background:#181920; border:1px solid #272a37; border-left:4px solid var(--c-stat, #272a37); border-radius:10px; padding:1rem 1.1rem; }
    /* Pacchetto I1-bis: contatori con i colori della legenda (gli stessi dei bollini di 1.1 e 1.2) */
    .libro-stat.st-totale { --c-stat:#34d399; } .libro-stat.st-ordinario { --c-stat:#93c5fd; }
    .libro-stat.st-minore { --c-stat:#fcd34d; } .libro-stat.st-sostenitore { --c-stat:#f472b6; }
    .libro-stat .libro-stat-value { color:var(--c-stat, #fff) !important; }
    body.light-theme .libro-stat.st-totale { --c-stat:#047857; } body.light-theme .libro-stat.st-ordinario { --c-stat:#1d4ed8; }
    body.light-theme .libro-stat.st-minore { --c-stat:#92400e; } body.light-theme .libro-stat.st-sostenitore { --c-stat:#be185d; }
    body.light-theme .admin-content-scroll .libro-stat { border-left:4px solid var(--c-stat) !important; }
    body.light-theme .admin-content-scroll .libro-stat .libro-stat-value { color:var(--c-stat) !important; }
    .libro-stat-label { color:#a1a1aa; font-size:.76rem; font-weight:600; text-transform:uppercase; letter-spacing:.04em; }
    .libro-stat-value { color:#fff; font-size:1.7rem; font-weight:800; margin-top:.3rem; }
    .libro-toolbar { background:#181920; border:1px solid #272a37; border-radius:10px; padding:.85rem; display:flex; gap:.7rem; flex-wrap:wrap; align-items:center; margin-bottom:.9rem; }
    .libro-search { flex:1; min-width:230px; background:#111218; border:1px solid #333645; border-radius:7px; color:#fff; padding:.7rem .85rem; font:inherit; font-size:.88rem; outline:none; }
    .libro-search:focus { border-color:${primaryColor}; }
    .libro-chips { display:flex; gap:.3rem; flex-wrap:wrap; background:#111218; border:1px solid #333645; border-radius:8px; padding:.25rem; }
    .libro-chip { background:transparent; border:none; color:#a1a1aa; padding:.45rem .9rem; border-radius:6px; font:inherit; font-size:.82rem; font-weight:600; cursor:pointer; transition:all .2s; }
    .libro-chip.active { background:#272a37; color:#fff; }
    .libro-table-card { background:#181920; border:1px solid #272a37; border-radius:10px; overflow:hidden; }
    .libro-scroll { overflow-x:auto; }
    .libro-table { width:100%; border-collapse:collapse; text-align:left; font-size:.85rem; min-width:900px; }
    .libro-table th { background:#14151c; color:#a1a1aa; padding:.85rem .95rem; font-size:.74rem; text-transform:uppercase; letter-spacing:.04em; border-bottom:1px solid #272a37; }
    .libro-table td { color:#e4e4e7; padding:.9rem .95rem; border-bottom:1px solid #242631; vertical-align:middle; }
    .libro-table tr { cursor:pointer; transition:background .15s ease; }
    .libro-table tr:hover td { background:#20232e; }
    .libro-name { color:#fff; font-weight:700; }
    .libro-muted { color:#a1a1aa; font-size:.78rem; margin-top:.2rem; }
    .libro-badge { display:inline-flex; border-radius:999px; padding:.22rem .55rem; font-size:.72rem; font-weight:700; color:#93c5fd; background:rgba(96,165,250,.15); border:1px solid rgba(96,165,250,.3); }
    .libro-badge-minore { color:#fcd34d; background:rgba(245,158,11,.15); border-color:rgba(245,158,11,.3); }
    .libro-badge-sostenitore { color:#f472b6; background:rgba(236,72,153,.13); border-color:rgba(236,72,153,.3); }
    body.light-theme .admin-content-scroll .libro-badge { color:#1d4ed8 !important; }
    body.light-theme .admin-content-scroll .libro-badge-minore { color:#92400e !important; }
    body.light-theme .admin-content-scroll .libro-badge-sostenitore { color:#be185d !important; }
    /* Modifica dei dati nel popup (Pacchetto I1-bis) */
    .socio-input { width:100%; box-sizing:border-box; background:#0d0e13; border:1px solid #333645; color:#f4f4f5; border-radius:7px; padding:.55rem .7rem; font:inherit; font-size:.86rem; }
    .socio-input:focus { outline:none; border-color:${primaryColor}; }
    .socio-lab { display:flex; flex-direction:column; gap:.3rem; font-size:.76rem; color:#a1a1aa; }
    .socio-form-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:.8rem; }
    .socio-form-grid .largo { grid-column:span 2; }
    @media (max-width:560px) { .socio-form-grid .largo { grid-column:auto; } .socio-grid-2 { grid-template-columns:1fr; } }
    .socio-bloccato { font-size:.78rem; color:#a1a1aa; background:#14151c; border:1px dashed #383c4e; border-radius:8px; padding:.6rem .8rem; }
    .libro-empty { padding:2.5rem 1rem; text-align:center; color:#a1a1aa; }
    .libro-empty strong { display:block; color:#e4e4e7; margin-bottom:.4rem; }
    .libro-count { padding:.7rem .95rem; color:#a1a1aa; font-size:.78rem; border-top:1px solid #272a37; }

    /* Modale Anagrafica Socio */
    .socio-modal-backdrop { display:none; position:fixed; inset:0; background:rgba(0,0,0,.75); backdrop-filter:blur(4px); z-index:999; align-items:center; justify-content:center; padding:1rem; }
    .socio-modal-backdrop.open { display:flex; }
    .socio-modal { background:#181920; border:1px solid #333645; border-radius:14px; max-width:850px; width:100%; max-height:90vh; overflow-y:auto; box-shadow:0 25px 50px -12px rgba(0,0,0,.7); display:flex; flex-direction:column; }
    .socio-modal-head { display:flex; align-items:center; justify-content:space-between; padding:1.2rem 1.5rem; border-bottom:1px solid #272a37; background:#14151c; position:sticky; top:0; z-index:10; }
    .socio-modal-title { margin:0; font-size:1.25rem; color:#fff; display:flex; align-items:center; gap:.6rem; }
    .socio-modal-close { background:none; border:none; color:#a1a1aa; font-size:1.5rem; cursor:pointer; padding:.2rem .5rem; border-radius:6px; line-height:1; }
    .socio-modal-close:hover { color:#fff; background:#272a37; }
    .socio-modal-body { padding:1.5rem; display:flex; flex-direction:column; gap:1.3rem; }
    .socio-grid-2 { display:grid; grid-template-columns:1fr 1fr; gap:1rem; }
    .socio-card { background:#111218; border:1px solid #272a37; border-radius:10px; padding:1.1rem; }
    .socio-card-title { margin:0 0 .8rem; font-size:.8rem; font-weight:700; text-transform:uppercase; letter-spacing:.05em; color:#a1a1aa; display:flex; align-items:center; gap:.4rem; border-bottom:1px solid #20222d; padding-bottom:.5rem; }
    .socio-prop { display:flex; justify-content:space-between; margin-bottom:.5rem; font-size:.85rem; }
    .socio-prop-label { color:#8e8e93; }
    .socio-prop-val { color:#f4f4f5; font-weight:600; text-align:right; max-width:65%; word-break:break-word; }
    .socio-modal-foot { padding:1.2rem 1.5rem; border-top:1px solid #272a37; background:#14151c; display:flex; justify-content:space-between; align-items:center; gap:.8rem; flex-wrap:wrap; position:sticky; bottom:0; }
    .socio-actions-left { display:flex; gap:.6rem; flex-wrap:wrap; }
    .socio-actions-right { display:flex; gap:.6rem; flex-wrap:wrap; }
    .nascosto-mod { display:none !important; }

    /* Layout Tessera da Stampare */
    #anteprimaTesseraModal { display:none; position:fixed; inset:0; background:rgba(0,0,0,.85); backdrop-filter:blur(5px); z-index:1000; align-items:center; justify-content:center; padding:1rem; }
    #anteprimaTesseraModal.open { display:flex; }
    .tessera-box { background:#1e2029; border:1px solid #383c4e; border-radius:16px; padding:1.5rem; max-width:540px; width:100%; box-shadow:0 20px 40px rgba(0,0,0,.6); }
    .tessera-card-printable { width:100%; aspect-ratio:85.6 / 53.98; background:linear-gradient(135deg, #1f1b2e 0%, #111218 100%); border:2px solid ${primaryColor}; border-radius:12px; padding:1.2rem; color:#fff; display:flex; flex-direction:column; justify-content:space-between; position:relative; box-sizing:border-box; box-shadow:0 8px 24px rgba(0,0,0,.4); }
    .tessera-card-head { display:flex; justify-content:space-between; align-items:flex-start; }
    .tessera-logo-title { font-weight:800; font-size:1.05rem; letter-spacing:-.01em; color:#fff; }
    .tessera-anno { font-size:.8rem; font-weight:700; color:${primaryColor}; border:1px solid ${primaryColor}; border-radius:6px; padding:.2rem .5rem; }
    .tessera-socio-name { font-size:1.2rem; font-weight:800; margin:.4rem 0 .1rem; color:#fff; letter-spacing:.02em; }
    .tessera-cf { font-family:monospace; font-size:.82rem; color:#cbd5e1; }
    .tessera-card-foot { display:flex; justify-content:space-between; align-items:flex-end; font-size:.78rem; border-top:1px solid rgba(255,255,255,0.12); padding-top:.5rem; }
    .tessera-num { font-size:1.15rem; font-weight:800; color:${primaryColor}; letter-spacing:.05em; font-family:monospace; }
    .tessera-uilt { font-size:.7rem; color:#a1a1aa; text-align:right; }

    @media print {
      body * { visibility: hidden !important; }
      #areaStampaTessera, #areaStampaTessera * { visibility: visible !important; }
      #areaStampaTessera { position: absolute; left: 0; top: 0; width: 100%; margin: 0; padding: 2cm; background: #fff !important; color: #000 !important; }
      .tessera-card-printable { background: #fff !important; color: #000 !important; border: 2px solid #000 !important; box-shadow: none !important; page-break-inside: avoid; }
      .tessera-logo-title, .tessera-socio-name, .tessera-num { color: #000 !important; }
      .tessera-cf { color: #333 !important; }
      .tessera-anno { border-color: #000 !important; color: #000 !important; }
      .tessera-card-foot { border-top: 1px solid #ccc !important; }
      .tessera-uilt { color: #555 !important; }
    }
  </style>

  <main class="libro-wrap">
    ${msg === 'annullato_ok' ? `<div style="padding:.8rem 1rem;margin-bottom:1rem;border:1px solid #10b981;border-radius:8px;color:#6ee7b7;background:rgba(16,185,129,.1)">✅ Delibera revocata con successo: il socio è tornato nella lista delle domande in attesa (Sezione 1.1).</div>` : ''}
    ${msg === 'eliminato_ok' ? `<div style="padding:.8rem 1rem;margin-bottom:1rem;border:1px solid #ef4444;border-radius:8px;color:#fca5a5;background:rgba(239,68,68,.1)">🗑️ Record del socio eliminato definitivamente dal database.</div>` : ''}
    ${msg === 'errore_azione' ? `<div style="padding:.8rem 1rem;margin-bottom:1rem;border:1px solid #ef4444;border-radius:8px;color:#fca5a5;background:rgba(239,68,68,.1)">⚠️ Si è verificato un errore durante l'operazione richiesta. Controlla i dettagli nel log.</div>` : ''}
    ${msg === 'modifica_ok' ? `<div role="status" style="padding:.8rem 1rem;margin-bottom:1rem;border:1px solid #10b981;border-radius:8px;color:#6ee7b7;background:rgba(16,185,129,.1)">✅ Dati del socio aggiornati. La modifica è scritta nel Registro attività (6.4).</div>` : ''}
    ${msg === 'non_trovato' ? `<div role="alert" style="padding:.8rem 1rem;margin-bottom:1rem;border:1px solid #ef4444;border-radius:8px;color:#fca5a5;background:rgba(239,68,68,.1)">⚠️ Socio non trovato: forse è stato eliminato nel frattempo.</div>` : ''}
    ${erroreMod ? `<div role="alert" style="padding:.8rem 1rem;margin-bottom:1rem;border:1px solid #ef4444;border-radius:8px;color:#fca5a5;background:rgba(239,68,68,.1)">⚠️ <strong>Modifica non salvata.</strong> ${escapeHtml(erroreMod)}</div>` : ''}
    ${msg === 'errore_db' ? `<div style="padding:.8rem 1rem;margin-bottom:1rem;border:1px solid #ef4444;border-radius:8px;color:#fca5a5;background:rgba(239,68,68,.1)">Non è stato possibile leggere i dati soci dal database D1.</div>` : ''}

    <header class="libro-header">
      <div>
        <h1 class="libro-title">1.2 Libro Soci Ufficiale</h1>
        <p class="libro-subtitle">Registro dei soci approvati di ${escapeHtml(nomeAps)}. Clicca su qualsiasi riga per aprire l'anagrafica, stampare la tessera o gestire il fascicolo.</p>
      </div>
      <div class="libro-actions">
        <button type="button" class="libro-btn" onclick="window.print()">🖨️ Stampa Elenco</button>
        <button type="button" class="libro-btn libro-btn-primary" id="esportaLibroSoci">⬇️ Esporta CSV</button>
      </div>
    </header>

    <section class="libro-stats" aria-label="Riepilogo soci">
      <div class="libro-stat st-totale"><div class="libro-stat-label">Soci approvati</div><div class="libro-stat-value">${attivi.length}</div></div>
      <div class="libro-stat st-ordinario"><div class="libro-stat-label">Ordinari</div><div class="libro-stat-value">${ordinari.length}</div></div>
      <div class="libro-stat st-minore"><div class="libro-stat-label">Minori</div><div class="libro-stat-value">${minori.length}</div></div>
      <div class="libro-stat st-sostenitore"><div class="libro-stat-label">Sostenitori</div><div class="libro-stat-value">${sostenitori.length}</div></div>
    </section>

        <section class="libro-toolbar" aria-label="Ricerca e filtri">
      <input id="ricercaLibroSoci" class="libro-search" type="search" placeholder="Cerca nome, CF o tessera…" aria-label="Cerca soci" autocomplete="off">
      <div class="libro-chips" role="group" aria-label="Filtra per categoria">
        <button type="button" class="libro-chip active" onclick="libroFiltra('tutti', this)">Tutti (${attivi.length})</button>
        <button type="button" class="libro-chip" onclick="libroFiltra('ordinario', this)">Ordinari (${ordinari.length})</button>
        <button type="button" class="libro-chip" onclick="libroFiltra('minore', this)">Minori (${minori.length})</button>
        <button type="button" class="libro-chip" onclick="libroFiltra('sostenitore', this)">Sostenitori (${sostenitori.length})</button>
      </div>
      <input type="hidden" id="filtroTipoLibroSoci" value="tutti">
      <script>
        function libroFiltra(cat, btn) {
          document.querySelectorAll('.libro-chip').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          var f = document.getElementById('filtroTipoLibroSoci');
          f.value = cat;
          f.dispatchEvent(new Event('change'));
        }
      </script>
    </section>

    <section class="libro-table-card">
      <div class="libro-scroll">
        <table class="libro-table">
          <thead>
            <tr>
              <th>N. tessera</th>
              <th>Socio</th>
              <th>Categoria</th>
              <th>Codice fiscale</th>
              <th>Ammissione</th>
              <th>Verbale CD</th>
              <th>Tutore</th>
              <th>Dettaglio</th>
            </tr>
          </thead>
          <tbody id="righeLibroSoci"></tbody>
        </table>
      </div>
      <div id="statoLibroSoci" class="libro-count" aria-live="polite"></div>
    </section>
  </main>

  <!-- MODALE DETTAGLIO FASCICOLO SOCIO -->
  <div id="modaleSocioBackdrop" class="socio-modal-backdrop">
    <div class="socio-modal" role="dialog" aria-modal="true" aria-labelledby="modaleSocioNome">
      <div class="socio-modal-head">
        <h2 id="modaleSocioNome" class="socio-modal-title">
          <span>👤</span>
          <span id="txtNomeSocio">Scheda Anagrafica Socio</span>
        </h2>
        <button type="button" class="socio-modal-close" id="btnChiudiModaleSocio" aria-label="Chiudi">&times;</button>
      </div>

      <div class="socio-modal-body">
        <div class="socio-grid-2">
          <!-- Card Anagrafica -->
          <div class="socio-card">
            <h3 class="socio-card-title">📌 Dati Personali</h3>
            <div class="socio-prop"><span class="socio-prop-label">Cognome e Nome</span><span id="dtlNomeCompleto" class="socio-prop-val">—</span></div>
            <div class="socio-prop"><span class="socio-prop-label">Codice Fiscale</span><span id="dtlCodiceFiscale" class="socio-prop-val"><code>—</code></span></div>
            <div class="socio-prop"><span class="socio-prop-label">Data di Nascita</span><span id="dtlDataNascita" class="socio-prop-val">—</span></div>
            <div class="socio-prop"><span class="socio-prop-label">Luogo di Nascita</span><span id="dtlLuogoNascita" class="socio-prop-val">—</span></div>
            <div class="socio-prop"><span class="socio-prop-label">Residenza</span><span id="dtlResidenza" class="socio-prop-val">—</span></div>
            <div class="socio-prop"><span class="socio-prop-label">Email</span><span id="dtlEmail" class="socio-prop-val">—</span></div>
            <div class="socio-prop"><span class="socio-prop-label">Telefono</span><span id="dtlTelefono" class="socio-prop-val">—</span></div>
          </div>

          <!-- Card Delibera & Sociale -->
          <div class="socio-card">
            <h3 class="socio-card-title">📜 Inquadramento & Delibera</h3>
            <div class="socio-prop"><span class="socio-prop-label">Numero Tessera</span><span id="dtlNumeroTessera" class="socio-prop-val" style="color:${primaryColor};font-weight:800">—</span></div>
            <div class="socio-prop"><span class="socio-prop-label">Categoria Socio</span><span id="dtlCategoria" class="socio-prop-val">—</span></div>
            <div class="socio-prop"><span class="socio-prop-label">Data Delibera</span><span id="dtlDataDelibera" class="socio-prop-val">—</span></div>
            <div class="socio-prop"><span class="socio-prop-label">Verbale CD</span><span id="dtlNumeroVerbale" class="socio-prop-val">—</span></div>
            <div class="socio-prop"><span class="socio-prop-label">Stato Ammissione</span><span id="dtlStato" class="socio-prop-val" style="color:#34d399">Approvato / Attivo</span></div>
            <div class="socio-prop"><span class="socio-prop-label">Data Iscrizione Web</span><span id="dtlCreatedAt" class="socio-prop-val">—</span></div>
          </div>
        </div>

        <!-- Sezione Tutore Legale (visibile per minori) -->
        <div id="boxTutoreSezione" class="socio-card" style="display:none">
          <h3 class="socio-card-title">🛡️ Tutore Legale / Esercente Responsabilità Genitoriale</h3>
          <div class="socio-grid-2">
            <div>
              <div class="socio-prop"><span class="socio-prop-label">Nominativo Tutore</span><span id="dtlTutoreNome" class="socio-prop-val">—</span></div>
              <div class="socio-prop"><span class="socio-prop-label">Codice Fiscale</span><span id="dtlTutoreCf" class="socio-prop-val"><code>—</code></span></div>
              <div class="socio-prop"><span class="socio-prop-label">Parentela</span><span id="dtlTutoreParentela" class="socio-prop-val">—</span></div>
            </div>
            <div>
              <div class="socio-prop"><span class="socio-prop-label">Telefono Tutore</span><span id="dtlTutoreTel" class="socio-prop-val">—</span></div>
              <div class="socio-prop"><span class="socio-prop-label">Email Tutore</span><span id="dtlTutoreEmail" class="socio-prop-val">—</span></div>
            </div>
          </div>
        </div>

        ${puoModificare ? `<!-- Pacchetto I1-bis: modifica dell'anagrafica (si apre con «Modifica dati») -->
        <form id="formModificaSocio" class="socio-card" method="POST" action="/admin/modifica-socio" hidden>
          <h3 class="socio-card-title">✏️ Modifica dati personali</h3>
          <input type="hidden" name="socio_id" id="modSocioId">
          <div class="socio-form-grid">
            <label class="socio-lab">Nome *<input class="socio-input" name="nome" id="modNome" required maxlength="80"></label>
            <label class="socio-lab">Cognome *<input class="socio-input" name="cognome" id="modCognome" required maxlength="80"></label>
            <label class="socio-lab">Codice fiscale<input class="socio-input" name="codice_fiscale" id="modCf" maxlength="16" pattern="[A-Za-z0-9]{16}" style="text-transform:uppercase;font-family:monospace;"></label>
            <label class="socio-lab">Data di nascita<input class="socio-input" type="date" name="data_nascita" id="modNascita"></label>
            <label class="socio-lab">Luogo di nascita<input class="socio-input" name="luogo_nascita" id="modLuogo" maxlength="80"></label>
            <label class="socio-lab">Telefono<input class="socio-input" type="tel" name="telefono" id="modTel" maxlength="40"></label>
            <label class="socio-lab largo">Email<input class="socio-input" type="email" name="email" id="modEmail" maxlength="120"></label>
            <label class="socio-lab largo">Residenza<input class="socio-input" name="residenza_indirizzo" id="modResidenza" maxlength="200"></label>
          </div>
          <div id="modBoxTutore" hidden>
            <h3 class="socio-card-title" style="margin-top:1rem;">🛡️ Tutore legale</h3>
            <div class="socio-form-grid">
              <label class="socio-lab">Nome<input class="socio-input" name="tutore_nome" id="modTNome" maxlength="80"></label>
              <label class="socio-lab">Cognome<input class="socio-input" name="tutore_cognome" id="modTCognome" maxlength="80"></label>
              <label class="socio-lab">Codice fiscale<input class="socio-input" name="tutore_codice_fiscale" id="modTCf" maxlength="16" pattern="[A-Za-z0-9]{16}" style="text-transform:uppercase;font-family:monospace;"></label>
              <label class="socio-lab">Grado di parentela<input class="socio-input" name="tutore_grado_parentela" id="modTPar" maxlength="40" placeholder="es. Madre"></label>
              <label class="socio-lab">Telefono<input class="socio-input" type="tel" name="tutore_telefono" id="modTTel" maxlength="40"></label>
              <label class="socio-lab largo">Email<input class="socio-input" type="email" name="tutore_email" id="modTEmail" maxlength="120"></label>
            </div>
          </div>
          <p class="socio-bloccato" style="margin:1rem 0 0;">🔒 Numero di tessera, data di delibera e verbale non si modificano da qui: sono la prova dell'iscrizione nel Libro Soci. Per correggerli si annulla la delibera e la si ripete in 1.1.</p>
          <div style="display:flex;justify-content:flex-end;gap:.6rem;margin-top:1rem;flex-wrap:wrap;">
            <button type="button" class="libro-btn" id="btnAnnullaModifica">Annulla</button>
            <button type="submit" class="libro-btn libro-btn-primary">💾 Salva modifiche</button>
          </div>
        </form>` : ''}

        <!-- Quote & Pagamenti (dati reali dalla Sezione 1.5) -->
        <div class="socio-card">
          <h3 class="socio-card-title">💶 Quote Associative & Pagamenti</h3>
          <div id="dtlQuote">—</div>
          <a href="/admin?view=1-5" class="libro-btn" style="margin-top:.75rem;">Gestisci in 1.5 Tessere &amp; Quote →</a>
        </div>
        <!-- Privacy & Note -->
        <div class="socio-card">
          <h3 class="socio-card-title">⚖️ Consensi Normativi & Note</h3>
          <div class="socio-grid-2">
            <div>
              <div class="socio-prop"><span class="socio-prop-label">Accettazione Statuto APS</span><span id="dtlConsStatuto" class="socio-prop-val">—</span></div>
              <div class="socio-prop"><span class="socio-prop-label">Informativa Privacy GDPR</span><span id="dtlConsPrivacy" class="socio-prop-val">—</span></div>
            </div>
            <div>
              <div class="socio-prop"><span class="socio-prop-label">Liberatoria Foto / Video</span><span id="dtlLiberatoriaFoto" class="socio-prop-val">—</span></div>
              <div class="socio-prop"><span class="socio-prop-label">Note Interne</span><span id="dtlNoteInterne" class="socio-prop-val">—</span></div>
            </div>
          </div>
        </div>
      </div>

      <div class="socio-modal-foot">
        <div class="socio-actions-left">
          <button type="button" class="libro-btn libro-btn-primary" id="btnStampaTesseraSocio">🖨️ Stampa Tessera Cartacea</button>
          ${puoModificare ? '<button type="button" class="libro-btn" id="btnModificaSocio">✏️ Modifica dati</button>' : ''}
        </div>
        <div class="socio-actions-right">
          <!-- Form Annulla Delibera -->
          ${puoModificare ? `<form id="formAnnullaDelibera" method="POST" action="/admin/annulla-delibera-socio" style="margin:0" onsubmit="return confirm('Sei sicuro di voler REVOCARE la delibera di questo socio?\\n\\nIl socio verrà rimosso dal Libro Soci e tornerà nella lista delle domande in attesa della Sezione 1.1.');">
            <input type="hidden" name="socio_id" id="inpAnnullaSocioId" value="">
            <button type="submit" class="libro-btn libro-btn-warning">↩️ Annulla Delibera</button>
          </form>` : ''}

          <!-- Form Elimina Socio Definitivo -->
          ${puoEliminare ? `<form id="formEliminaSocio" method="POST" action="/admin/elimina-socio" style="margin:0" onsubmit="return confirm('ATTENZIONE! Azione irreversibile.\\n\\nVuoi cancellare definitivamente questo socio dal database D1?');">
            <input type="hidden" name="socio_id" id="inpEliminaSocioId" value="">
            <button type="submit" class="libro-btn libro-btn-danger">🗑️ Elimina Socio</button>
          </form>` : ''}
        </div>
      </div>
    </div>
  </div>

  <!-- MODALE ANTEPRIMA TESSERA CARTACEA -->
  <div id="anteprimaTesseraModal" class="socio-modal-backdrop">
    <div class="tessera-box">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem">
        <h3 style="margin:0;color:#fff;font-size:1.1rem">Anteprima Tessera Associativa</h3>
        <button type="button" class="socio-modal-close" id="btnChiudiAnteprimaTessera">&times;</button>
      </div>

      <div id="areaStampaTessera">
        <div class="tessera-card-printable">
          <div class="tessera-card-head">
            <div>
              <div class="tessera-logo-title">${escapeHtml(nomeAps)}</div>
              <div style="font-size:.7rem;color:#94a3b8">Associazione di Promozione Sociale</div>
            </div>
            <div class="tessera-anno">${escapeHtml(etichettaCorrente)}</div>
          </div>
          <div>
            <div id="cardNomeSocio" class="tessera-socio-name">COGNOME NOME</div>
            <div id="cardCfSocio" class="tessera-cf">RSSMRA80A01H501U</div>
          </div>
          <div class="tessera-card-foot">
            <div>
              <div style="font-size:.65rem;text-transform:uppercase;color:#94a3b8">Tessera N.</div>
              <div id="cardNumTessera" class="tessera-num">2026-0001</div>
            </div>
            <div class="tessera-uilt">
              Aderente U.I.L.T.<br>
              Valida fino al 31/12/${annoCorrente}
            </div>
          </div>
        </div>
      </div>

      <div style="margin-top:1.2rem;display:flex;justify-content:flex-end;gap:.7rem">
        <button type="button" class="libro-btn" id="btnAnnullaStampaTessera">Chiudi</button>
        <button type="button" class="libro-btn libro-btn-primary" onclick="window.print()">🖨️ Stampa Ora</button>
      </div>
    </div>
  </div>

  <script type="application/json" id="datiLibroSoci">${datiJson}</script>
  <script>
    (function() {
      var dati = JSON.parse(document.getElementById('datiLibroSoci').textContent || '[]');
      var ricerca = document.getElementById('ricercaLibroSoci');
      var filtro = document.getElementById('filtroTipoLibroSoci');
      var tbody = document.getElementById('righeLibroSoci');
      var stato = document.getElementById('statoLibroSoci');

      // Modale Socio
      var modaleBackdrop = document.getElementById('modaleSocioBackdrop');
      var btnChiudiModale = document.getElementById('btnChiudiModaleSocio');
      var socioSelezionato = null;

      // Modale Tessera
      var tesseraModal = document.getElementById('anteprimaTesseraModal');
      var btnStampaTessera = document.getElementById('btnStampaTesseraSocio');
      var btnChiudiTessera = document.getElementById('btnChiudiAnteprimaTessera');
      var btnAnnullaStampa = document.getElementById('btnAnnullaStampaTessera');

      var escape = function(v) { return String(v == null ? '' : v).replace(/[&<>\"']/g, function(c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]; }); };
      var minore = function(s) { return !!(s.tutore_id || s.tutore_nome || String(s.tipo_socio || '').toLowerCase() === 'minore'); };
      var tipo = function(s) {
        var raw = String(s.tipo_socio || '').trim();
        if (minore(s)) return 'Minore';
        if (raw.toLowerCase().indexOf('sosten') !== -1) return 'Sostenitore';
        return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : 'Ordinario';
      };
      var data = function(v) {
        if (!v) return '';
        var s = String(v).slice(0,10);
        var p = s.split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : s;
      };

      function apriFascicolo(s) {
        socioSelezionato = s;
        var nomeComp = [s.cognome, s.nome].filter(Boolean).join(' ') || 'Nominativo sconosciuto';
        var cat = tipo(s);
        var tessera = s.numero_tessera_aps || s.numero_tessera || '—';

        document.getElementById('txtNomeSocio').textContent = nomeComp;
        document.getElementById('dtlNomeCompleto').textContent = nomeComp;
        document.getElementById('dtlCodiceFiscale').textContent = s.codice_fiscale || '—';
        document.getElementById('dtlDataNascita').textContent = data(s.data_nascita) || '—';
        document.getElementById('dtlLuogoNascita').textContent = s.luogo_nascita || '—';
        document.getElementById('dtlResidenza').textContent = s.residenza_indirizzo || '—';
        document.getElementById('dtlEmail').textContent = s.email || '—';
        document.getElementById('dtlTelefono').textContent = s.telefono || '—';

        document.getElementById('dtlNumeroTessera').textContent = tessera;
        document.getElementById('dtlCategoria').textContent = cat;
        document.getElementById('dtlDataDelibera').textContent = data(s.data_delibera || s.data_ammissione) || '—';
        document.getElementById('dtlNumeroVerbale').textContent = s.numero_verbale ? ('Verbale n. ' + s.numero_verbale) : '—';
        document.getElementById('dtlCreatedAt').textContent = data(s.created_at) || '—';
        document.getElementById('dtlNoteInterne').textContent = s.note_interne || 'Nessuna nota presente';

        // Consensi reali (Sezione 1.4) e quote versate (Sezione 1.5)
        var cons = s._consensi || null;
        var mostraConsenso = function (id, val, testoSi, testoNo) {
          var el = document.getElementById(id);
          if (!cons) { el.textContent = 'Non registrato'; el.style.color = '#f59e0b'; return; }
          var ok = Number(val) === 1;
          el.textContent = ok ? ('✓ ' + testoSi) : ('✗ ' + testoNo);
          el.style.color = ok ? '#34d399' : '#ef4444';
        };
        mostraConsenso('dtlConsStatuto', cons && cons.consenso_statuto, 'Confermato', 'Mancante');
        mostraConsenso('dtlConsPrivacy', cons && cons.consenso_privacy, 'Acconsentito', 'Mancante');
        mostraConsenso('dtlLiberatoriaFoto', cons && cons.consenso_foto, 'Acconsentito', 'Negata'); if (cons && Number(cons.consenso_foto) === -1) { document.getElementById('dtlLiberatoriaFoto').textContent = '? Non indicata'; document.getElementById('dtlLiberatoriaFoto').style.color = '#f59e0b'; }
        var boxQuote = document.getElementById('dtlQuote');
        var quoteSocio = s._quote || [];
        var annoOggi = ${annoCorrente}, MESE_SOC = ${meseSoc};
        var etAnno = function (a) { a = Number(a); return MESE_SOC === 1 ? String(a) : a + '/' + String((a + 1) % 100).padStart(2, '0'); };
        var haQuotaAnno = quoteSocio.some(function (q) { return Number(q.anno) === annoOggi; });
        var righeQuote = haQuotaAnno ? '' : '<div class="socio-prop"><span class="socio-prop-label">Anno sociale ' + etAnno(annoOggi) + '</span><span class="socio-prop-val" style="color:#ef4444">Da versare</span></div>';
        righeQuote += quoteSocio.map(function (q) {
          var imp = Number(q.importo || 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
          return '<div class="socio-prop"><span class="socio-prop-label">Anno sociale ' + escape(etAnno(q.anno)) + (q.categoria ? ' · ' + escape(q.categoria) : '') + '</span><span class="socio-prop-val" style="color:#34d399">' + imp + ' · ' + escape(q.metodo || 'metodo n.d.') + (q.data_versamento ? ' · ' + escape(data(q.data_versamento)) : '') + (q.numero_ricevuta ? ' · ric. ' + escape(q.numero_ricevuta) : '') + '</span></div>';
        }).join('');
        boxQuote.innerHTML = righeQuote;        

        // Tutore
        var boxTutore = document.getElementById('boxTutoreSezione');
        if (minore(s)) {
          boxTutore.style.display = 'block';
          var nomeTut = [s.tutore_cognome, s.tutore_nome].filter(Boolean).join(' ') || '—';
          document.getElementById('dtlTutoreNome').textContent = nomeTut;
          document.getElementById('dtlTutoreCf').textContent = s.tutore_codice_fiscale || '—';
          document.getElementById('dtlTutoreParentela').textContent = s.tutore_grado_parentela || 'Genitore / Tutore';
          document.getElementById('dtlTutoreTel').textContent = s.tutore_telefono || '—';
          document.getElementById('dtlTutoreEmail').textContent = s.tutore_email || '—';
        } else {
          boxTutore.style.display = 'none';
        }

        // Hidden input per forms annulla ed elimina
        var inpA = document.getElementById('inpAnnullaSocioId'); if (inpA) inpA.value = s.id;
        var inpE = document.getElementById('inpEliminaSocioId'); if (inpE) inpE.value = s.id;

        modoModifica(false);
        modaleBackdrop.classList.add('open');
      }

      // Pacchetto I1-bis: «Modifica dati» trasforma le schede in campi modificabili
      var formMod = document.getElementById('formModificaSocio');
      var schedeLettura = document.querySelectorAll('#modaleSocioBackdrop .socio-modal-body > .socio-grid-2, #boxTutoreSezione');
      function modoModifica(attivo) {
        if (!formMod) return;
        formMod.hidden = !attivo;
        schedeLettura.forEach(function (el) { el.classList.toggle('nascosto-mod', attivo); });
        var bm = document.getElementById('btnModificaSocio'); if (bm) bm.hidden = attivo;
        if (!attivo || !socioSelezionato) return;
        var s = socioSelezionato;
        var v = function (id, val) { var el = document.getElementById(id); if (el) el.value = val == null ? '' : String(val); };
        v('modSocioId', s.id); v('modNome', s.nome); v('modCognome', s.cognome); v('modCf', s.codice_fiscale);
        v('modNascita', String(s.data_nascita || '').slice(0, 10)); v('modLuogo', s.luogo_nascita); v('modTel', s.telefono);
        v('modEmail', s.email); v('modResidenza', s.residenza_indirizzo);
        var conTutore = !!s.tutore_id;
        document.getElementById('modBoxTutore').hidden = !conTutore;
        document.querySelectorAll('#modBoxTutore input').forEach(function (el) { el.disabled = !conTutore; });
        if (conTutore) { v('modTNome', s.tutore_nome); v('modTCognome', s.tutore_cognome); v('modTCf', s.tutore_codice_fiscale); v('modTPar', s.tutore_grado_parentela); v('modTTel', s.tutore_telefono); v('modTEmail', s.tutore_email); }
        formMod.scrollIntoView({ behavior: 'smooth', block: 'start' });
        document.getElementById('modNome').focus();
      }
      var btnMod = document.getElementById('btnModificaSocio');
      if (btnMod) btnMod.addEventListener('click', function () { modoModifica(true); });
      var btnAnnMod = document.getElementById('btnAnnullaModifica');
      if (btnAnnMod) btnAnnMod.addEventListener('click', function () { modoModifica(false); });

      function chiudiFascicolo() {
        modoModifica(false);
        modaleBackdrop.classList.remove('open');
      }

      btnChiudiModale.addEventListener('click', chiudiFascicolo);
      modaleBackdrop.addEventListener('click', function(e) {
        if (e.target === modaleBackdrop) chiudiFascicolo();
      });

      // Gestione Tessera
      btnStampaTessera.addEventListener('click', function() {
        if (!socioSelezionato) return;
        var s = socioSelezionato;
        var nomeComp = [s.cognome, s.nome].filter(Boolean).join(' ') || 'NOMINATIVO';
        document.getElementById('cardNomeSocio').textContent = nomeComp.toUpperCase();
        document.getElementById('cardCfSocio').textContent = (s.codice_fiscale || '').toUpperCase();
        document.getElementById('cardNumTessera').textContent = s.numero_tessera_aps || s.numero_tessera || '—';
        tesseraModal.classList.add('open');
      });

      btnChiudiTessera.addEventListener('click', function() { tesseraModal.classList.remove('open'); });
      btnAnnullaStampa.addEventListener('click', function() { tesseraModal.classList.remove('open'); });
      tesseraModal.addEventListener('click', function(e) {
        if (e.target === tesseraModal) tesseraModal.classList.remove('open');
      });

      function mostra() {
        var q = (ricerca.value || '').trim().toLowerCase();
        var cat = filtro.value;
        var righe = dati.filter(function(s) {
          var t = tipo(s).toLowerCase();
          var testo = [s.nome, s.cognome, s.codice_fiscale, s.numero_tessera_aps, s.numero_tessera, s.tutore_nome, s.tutore_cognome].join(' ').toLowerCase();
          var catOk = cat === 'tutti' || t.indexOf(cat) !== -1;
          return catOk && (!q || testo.indexOf(q) !== -1);
        });

        tbody.innerHTML = righe.map(function(s) {
          var nome = [s.cognome, s.nome].filter(Boolean).join(' ') || 'Nominativo non disponibile';
          var tessera = s.numero_tessera_aps || s.numero_tessera || '—';
          var tutore = [s.tutore_cognome, s.tutore_nome].filter(Boolean).join(' ') || '—';
          var catLabel = tipo(s);
          var badgeClass = 'libro-badge';
          if (catLabel === 'Minore') badgeClass += ' libro-badge-minore';
          if (catLabel === 'Sostenitore') badgeClass += ' libro-badge-sostenitore';

          return '<tr data-socio-id="' + s.id + '">' +
            '<td><strong style="color:${settings.testo_primario || primaryColor}">' + escape(tessera) + '</strong></td>' +
            '<td><div class="libro-name">' + escape(nome) + '</div><div class="libro-muted">' + escape(s.email || '') + '</div></td>' +
            '<td><span class="' + badgeClass + '">' + escape(catLabel) + '</span></td>' +
            '<td><code>' + escape(s.codice_fiscale || '—') + '</code></td>' +
            '<td>' + escape(data(s.data_delibera || s.data_ammissione || s.created_at) || '—') + '</td>' +
            '<td>' + escape(s.numero_verbale || '—') + '</td>' +
            '<td>' + escape(tutore) + '</td>' +
            '<td><button type="button" class="libro-btn" style="padding:.3rem .6rem;font-size:.78rem">Apri 🔍</button></td>' +
            '</tr>';
        }).join('');

        // Event listener per apertura riga
        var trs = tbody.querySelectorAll('tr[data-socio-id]');
        trs.forEach(function(tr) {
          tr.addEventListener('click', function() {
            var id = this.getAttribute('data-socio-id');
            var s = dati.find(function(item) { return String(item.id) === String(id); });
            if (s) apriFascicolo(s);
          });
        });

        if (!righe.length) {
          tbody.innerHTML = '<tr><td colspan="8"><div class="libro-empty"><strong>' + (dati.length ? 'Nessun socio corrisponde alla ricerca' : 'Nessun socio approvato trovato') + '</strong>' + (dati.length ? 'Prova a cambiare il testo o la categoria.' : 'Le domande ancora in attesa non vengono mostrate qui.') + '</div></td></tr>';
        }
        stato.textContent = 'Soci visualizzati: ' + righe.length + ' di ' + dati.length;
      }

      ricerca.addEventListener('input', mostra);
      filtro.addEventListener('change', mostra);

      document.getElementById('esportaLibroSoci').addEventListener('click', function() {
        var q = (ricerca.value || '').trim().toLowerCase();
        var cat = filtro.value;
        var righe = dati.filter(function(s) {
          var t = tipo(s).toLowerCase();
          var testo = [s.nome, s.cognome, s.codice_fiscale, s.numero_tessera_aps, s.numero_tessera, s.tutore_nome, s.tutore_cognome].join(' ').toLowerCase();
          return (cat === 'tutti' || t.indexOf(cat) !== -1) && (!q || testo.indexOf(q) !== -1);
        });
        var campi = ['Numero tessera','Cognome','Nome','Categoria','Codice fiscale','Data ammissione','Numero verbale','Email','Telefono','Tutore'];
        var csvCell = function(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
        var csv = [campi].concat(righe.map(function(s) {
          return [
            s.numero_tessera_aps || s.numero_tessera || '',
            s.cognome || '',
            s.nome || '',
            tipo(s),
            s.codice_fiscale || '',
            data(s.data_delibera || s.data_ammissione || s.created_at),
            s.numero_verbale || '',
            s.email || '',
            s.telefono || '',
            [s.tutore_cognome, s.tutore_nome].filter(Boolean).join(' ')
          ];
        })).map(function(r) { return r.map(csvCell).join(';'); }).join(String.fromCharCode(13, 10));
        var blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
        var link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'libro-soci-' + new Date().toISOString().slice(0,10) + '.csv';
        document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(link.href);
      });

      mostra();
      // Dopo il salvataggio di una modifica si riapre la scheda del socio
      var apriDopo = '${/^\d{1,10}$/.test(String(apriId)) ? apriId : ''}';
      if (apriDopo) { var sa = dati.find(function (x) { return String(x.id) === apriDopo; }); if (sa) apriFascicolo(sa); }
      document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && modaleBackdrop.classList.contains('open')) chiudiFascicolo(); });
    })();
  </script>`;
}
