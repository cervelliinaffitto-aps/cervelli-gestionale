// src/area1-soci/1-1-domande.js - Gestione Domande di Ammissione & Delibera CD (Bibbia v2.4)
// Modulo conforme a Codice Terzo Settore (D.Lgs 117/2017), RUNTS e gestione minori/GDPR
// PACCHETTO I1 (28/12/2026):
// - SICUREZZA: tutti i dati scritti dai candidati sono ora «neutralizzati» (escape) sia nella tabella sia nel fascicolo.
//   Prima un nome inviato da /iscrizione con dentro del codice veniva eseguito nel browser di chi apriva 1.1.
//   I dati del candidato non passano più dentro gli attributi onclick: stanno in un elenco JSON sicuro (DOMANDE).
// - Domanda cartacea: pulsante «Registra domanda cartacea», bollino «Cartacea» e avviso «Scansione mancante».
// - Fascicolo: riquadro «Domanda firmata (scansione)» con i documenti riservati su R2.
// - Messaggi d'errore delle operazioni (parametro error) finalmente visibili in pagina.
import { meseInizio, annoSocialeCorrente, etichettaAnno } from '../shared/anno-sociale.js';
import { pannelloAllegati, SCRIPT_ALLEGATI } from '../shared/allegati.js';
// Pacchetto I1-ter: finestra della domanda cartacea in un file proprio; contatori e bollini dalla Legenda colori
import { finestraCartacea } from './1-1-cartacea.js';
import { scriptDomande } from './1-1-script.js';
import { rigaContatori, bollino } from '../shared/legenda-colori.js';

// JSON da inserire dentro <script> senza che un valore possa chiudere il tag
const jsonSicuro = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

export function renderDomandeView(domande = [], settings = {}, msg = '', nonAccolte = [], opzioni = {}) {
  const escNA = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const esc = escNA;
  const conteggi = opzioni.conteggi || {};
  const consensi = opzioni.consensi || [];
  const puoModificare = !!opzioni.puoModificare;
  const cartacea = (s) => s.canale_domanda === 'cartaceo';
  const haScansione = (s) => !!(conteggi[String(s.id)] && conteggi[String(s.id)].domanda_firmata);
  const mappaDomande = {};
  (domande || []).forEach(s => { mappaDomande[String(s.id)] = { ...s, _scansione: haScansione(s) }; });
  const puoEliminare = !!opzioni.puoEliminare;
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
  const cartacee = (domande || []).filter(cartacea).length;

  const dataOggi = new Date().toISOString().split('T')[0];

  const annoCorrente = etichettaAnno(annoSocialeCorrente(meseInizio(settings)), meseInizio(settings)); // Pacchetto H: «2026/27»

  return `
  <style>
    .domande-container { padding: 1.5rem; max-width: 1400px; margin: 0 auto; font-family: 'Outfit', sans-serif; color: #f4f4f5; }
    .domande-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem; }
    .domande-title { font-size: 1.65rem; font-weight: 700; color: #ffffff; margin: 0 0 0.35rem 0; letter-spacing: -0.02em; }
    .domande-subtitle { font-size: 0.9rem; color: #a1a1aa; margin: 0; }
    
    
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
    /* Pacchetto I1-bis: errore della domanda cartacea ben visibile, dentro la finestra */
    .cart-errore { display: none; gap: 0.75rem; align-items: flex-start; margin: 0 0 1rem; padding: 0.9rem 1rem; border: 2px solid #ef4444; border-radius: 10px; background: rgba(239, 68, 68, 0.12); color: #fecaca; font-size: 0.88rem; line-height: 1.45; }
    .cart-errore.visibile { display: flex; animation: cartScuoti 0.35s ease 1; }
    .cart-errore strong { display: block; color: #fca5a5; font-size: 0.95rem; margin-bottom: 0.2rem; }
    .cart-errore a { display: inline-block; margin-top: 0.5rem; color: #ffffff; background: #b91c1c; padding: 0.35rem 0.75rem; border-radius: 6px; text-decoration: none; font-weight: 600; font-size: 0.8rem; }
    .campo-errato { border-color: #ef4444 !important; box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.25) !important; }
    @keyframes cartScuoti { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
    body.light-theme .admin-content-scroll .cart-errore { background: #fef2f2 !important; color: #7f1d1d !important; border-color: #dc2626 !important; }
    body.light-theme .admin-content-scroll .cart-errore strong { color: #991b1b !important; }
    /* Riquadro «Domanda cartacea» in cima al fascicolo */
    .dossier-cartacea { margin: 0 0 1rem; padding: 0.9rem 1rem; border: 1px solid rgba(167, 139, 250, 0.45); border-left: 4px solid #a78bfa; border-radius: 10px; background: rgba(167, 139, 250, 0.08); font-size: 0.86rem; color: #e4e4e7; }
    .dossier-cartacea h4 { margin: 0 0 0.45rem; color: #c4b5fd; font-size: 0.95rem; }
    .dossier-cartacea .manca { margin-top: 0.55rem; padding: 0.5rem 0.7rem; border-radius: 8px; border: 1px solid rgba(245, 158, 11, 0.5); background: rgba(245, 158, 11, 0.12); color: #fcd34d; font-size: 0.82rem; }
    body.light-theme .admin-content-scroll .dossier-cartacea { background: #f5f3ff !important; color: #1e1b4b !important; border-color: #c4b5fd !important; border-left-color: #7c3aed !important; }
    body.light-theme .admin-content-scroll .dossier-cartacea h4 { color: #5b21b6 !important; }
    body.light-theme .admin-content-scroll .dossier-cartacea .manca { background: #fffbeb !important; color: #92400e !important; border-color: #f59e0b !important; }
    .btn-elimina-domanda { background: rgba(239, 68, 68, 0.12) !important; border: 1px solid #ef4444 !important; color: #fca5a5 !important; }
    .btn-elimina-domanda:hover { background: rgba(239, 68, 68, 0.25) !important; color: #ffffff !important; }
    body.light-theme .admin-content-scroll .btn-elimina-domanda { background: #fef2f2 !important; color: #b91c1c !important; border-color: #dc2626 !important; }
    .cart-sez { margin: 1rem 0 0.6rem; color: #ffffff; font-size: 0.92rem; border-bottom: 1px solid #272a37; padding-bottom: 0.35rem; }
    .cart-consenso { display: flex; gap: 0.6rem; align-items: flex-start; padding: 0.55rem 0.7rem; border: 1px solid #272a37; border-radius: 8px; margin-bottom: 0.45rem; background: #111218; font-size: 0.84rem; color: #e4e4e7; }
    .cart-consenso small { display: block; color: #a1a1aa; font-size: 0.74rem; margin-top: 0.15rem; }
    .cart-obbligo { border-color: #f59e0b; background: rgba(245, 158, 11, 0.07); }
    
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

    ${opzioni.errore ? `
      <div class="toast-banner" role="alert" style="border-color:#ef4444;background:rgba(239,68,68,0.1);color:#fecaca;">
        <span>⚠️ ${esc(opzioni.errore)}</span>
        <button onclick="this.parentElement.remove()" style="background:none; border:none; color:#fca5a5; font-weight:bold; cursor:pointer;" aria-label="Chiudi avviso">✕</button>
      </div>
    ` : ''}

    ${msg === 'domanda_eliminata' ? `
      <div class="toast-banner" role="status">
        <span>🗑️ <strong>Domanda eliminata definitivamente</strong>, con i suoi documenti e i consensi registrati. L'operazione è nel Registro attività (6.4).</span>
        <button onclick="this.parentElement.remove()" style="background:none; border:none; color:#10b981; font-weight:bold; cursor:pointer;" aria-label="Chiudi avviso">✕</button>
      </div>
    ` : ''}

    ${['cartacea_ok', 'cartacea_ok_senza_file', 'cartacea_senza_scansione'].includes(msg) ? `
      <div class="toast-banner" role="status">
        <span>📝 <strong>Domanda cartacea registrata.</strong> È tra le domande in attesa di delibera, con il bollino «Cartacea».${msg === 'cartacea_ok' ? ' La scansione firmata è nel fascicolo.' : msg === 'cartacea_senza_scansione' ? ' <strong>La scansione però non è stata salvata:</strong> caricala dal fascicolo.' : ' Ricorda di caricare la scansione firmata dal fascicolo.'}</span>
        <button onclick="this.parentElement.remove()" style="background:none; border:none; color:#10b981; font-weight:bold; cursor:pointer;" aria-label="Chiudi avviso">✕</button>
      </div>
    ` : ''}

    <div class="domande-header">
      <div>
        <h2 class="domande-title">1.1 Domande di Ammissione &amp; Delibera CD</h2>
        <p class="domande-subtitle">${nomeAps} &bull; Registro e delibera delle candidature a socio ex art. 23 D.Lgs 117/2017</p>
      </div>
      <div class="header-actions">
        ${puoModificare ? `<button type="button" class="btn-regole" onclick="apriCartaceaModal()">
          <span>📝 Registra domanda cartacea</span>
        </button>` : ''}
        <a class="btn-regole" href="/admin/modulo-cartaceo-vuoto" target="_blank" rel="noopener" style="text-decoration: none;" title="Modulo vuoto da stampare, con le stesse domande e gli stessi consensi del modulo online (5.1 e 6.6)">
          <span>🖨️ Stampa modulo cartaceo vuoto</span>
        </a>
        <button type="button" class="btn-regole" onclick="apriRegoleModal()">
          <span>⚙️ Regole Tessere &amp; Quote</span>
        </button>
      </div>
    </div>

    ${rigaContatori([
      { significato: 'in_attesa', etichetta: 'Domande in attesa', valore: totali, nota: cartacee ? `di cui ${cartacee} cartacee` : '' },
      { significato: 'ordinario', etichetta: 'Candidati ordinari', valore: ordinari },
      { significato: 'minore', etichetta: 'Candidati minori / allievi', valore: minori }
    ], 'Riepilogo delle domande')}

    <div class="toolbar-wrap">
      <div class="search-input-wrap">
        <span class="search-icon">🔍</span>
        <input type="text" id="domandeSearch" placeholder="Cerca nome, CF, email…" oninput="filtraDomande()">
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
                <tr class="riga-domanda" id="domanda-${esc(socio.id)}" data-tipo="${isMinore ? 'minore' : 'ordinario'}" data-testo="${esc(testoRicerca)}">
                  <td>
                    <div style="font-weight: 700; color: #ffffff; font-size: 0.95rem;">
                      ${esc(socio.cognome || '')} ${esc(socio.nome || '')}
                    </div>
                    <div style="font-size: 0.75rem; color: #a1a1aa; font-family: monospace; margin-top: 2px;">
                      ${esc(socio.codice_fiscale || 'CF non presente')}
                    </div>
                  </td>
                  <td>
                    ${isMinore ? bollino('minore', 'Minore') : bollino('ordinario', 'Ordinario')}
                    ${cartacea(socio) ? `<div style="margin-top: 0.35rem;">${bollino('cartacea', '📝 Cartacea', ' title="Domanda presentata su carta e registrata dalla segreteria"')}</div>
                    ${haScansione(socio) ? '' : '<div style="margin-top: 0.3rem; font-size: 0.72rem; color: #fca5a5;">Scansione mancante</div>'}` : ''}
                  </td>
                  <td>
                    <div style="font-size: 0.85rem; color: #e4e4e7;">${esc(socio.email || '—')}</div>
                    <div style="font-size: 0.78rem; color: #a1a1aa; margin-top: 2px;">${esc(socio.telefono || '—')}</div>
                  </td>
                  <td>
                    ${isMinore ? `
                      <div style="font-weight: 600; color: #fbbf24; font-size: 0.85rem;">
                        ${esc(socio.tutore_cognome || '')} ${esc(socio.tutore_nome || '')}
                      </div>
                      <div style="font-size: 0.75rem; color: #a1a1aa;">
                        ${esc(socio.tutore_grado_parentela || 'Tutore legale')}
                      </div>
                    ` : `
                      <span style="color: #52525b; font-size: 0.8rem;">—</span>
                    `}
                  </td>
                  <td>
                    <span style="font-size: 0.85rem; color: #a1a1aa;">${esc(dataFmt)}</span>
                  </td>
                  <td style="text-align: right;">
                    <div style="display: flex; gap: 0.4rem; justify-content: flex-end;">
                      <button type="button" class="btn-action btn-modifica-mini" data-id="${esc(socio.id)}" onclick="apriModificaModal(DOMANDE[this.dataset.id])" title="Modifica dati se presenti errori o refusi">
                        ✏️ Modifica
                      </button>
                      <button type="button" class="btn-action btn-dossier" data-id="${esc(socio.id)}" onclick="apriDossier(DOMANDE[this.dataset.id])">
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
              <tr id="domanda-${escNA(s.id)}">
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

  ${puoModificare ? finestraCartacea({ consensi, extra: opzioni.extra || [], sezioni: opzioni.sezioni || [], dataOggi, settings }) : ''}

  <!-- MODALE: 📖 FASCICOLO CANDIDATO & DELIBERA -->
  <div class="modal-overlay" id="modalDossier">
    <div class="modal-box">
      <div class="modal-header">
        <h3 id="dossierTitolo">Fascicolo Candidato Socio</h3>
        <button class="modal-close" onclick="chiudiDossier()">&times;</button>
      </div>
      <div class="modal-body">
        <div id="dossierCartacea"></div>
        <div id="dossierContenuto"><!-- Generato via JS --></div>
        ${pannelloAllegati('docs-1-1', '1-1', { puoModificare, puoEliminare: !!opzioni.puoEliminare, titolo: 'Domanda firmata (scansione)' })}
        ${puoEliminare ? `<form id="formEliminaDomanda" method="POST" action="/admin/elimina-domanda" style="margin: 1.25rem 0 0; padding-top: 1rem; border-top: 1px solid #272a37; display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap;"
          onsubmit="return confirm('Eliminare DEFINITIVAMENTE questa domanda?\\n\\nSi cancellano anche la scansione, i documenti e i consensi registrati. Non si può annullare.\\n\\nUsalo per prove, doppioni o domande ritirate.');">
          <span style="font-size: 0.78rem; color: #a1a1aa; max-width: 460px;">Solo per domande di prova, doppioni o ritirate dal candidato. Le domande non accolte non si eliminano: la delibera va conservata.</span>
          <input type="hidden" name="socio_id" id="eliminaDomandaId" value="">
          <button type="submit" class="btn-action btn-modifica-mini btn-elimina-domanda">🗑️ Elimina domanda</button>
        </form>` : ''}
      </div>
    </div>
  </div>

  ${SCRIPT_ALLEGATI}
  <script>
    ${scriptDomande({ mappaDomande, tesseraPrefisso, tesseraCifre, tesseraProssimoNum, numeroTesseraDefault, quoteList, primaryColor, dataOggi })}
  </script>
  `;
}
