// src/sidebar.js - Barra laterale ufficiale gestionale Cervelli in Affitto APS (Bibbia v2.5)
// Navigazione a 6 Macro-Aree con archivio universale icone (src/shared/archivio-icone.js) e D1

import { ARCHIVIO_ICONE, getIconSvg } from './shared/archivio-icone.js';

function renderAreaIconBadge(iconId, color = '#ffffff') {
  if (!iconId) {
    return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>`;
  }
  const item = ARCHIVIO_ICONE.find(it => it.id === iconId);
  if (item && item.isEmoji && item.char) {
    return `<span style="font-size: 1.15rem; line-height: 1; display: inline-block;">${item.char}</span>`;
  }
  if (item && item.svg) {
    return item.svg.replace('<svg ', `<svg width="18" height="18" style="color: ${color};" `);
  }
  return getIconSvg(iconId, 18, color);
}

// Elenco ufficiale di macroaree e pagine: lo usano il menu, la matrice dei permessi (6.1) e il controllo accessi.
// Una pagina aggiunta qui compare da sola nella matrice dei ruoli.
export function elencoMacroAree(settings = {}) {
  // Nomi personalizzati da D1 per le 6 Macro-Aree
  const n1 = settings.nome_area_1 || 'Vita Associativa & Soci';
  const n2 = settings.nome_area_2 || 'Corsi & Didattica';
  const n3 = settings.nome_area_3 || 'Teatro & Spettacoli';
  const n4 = settings.nome_area_4 || 'Gestione Economica & RUNTS';
  const n5 = settings.nome_area_5 || 'Builder & Contenuti';
  const n6 = settings.nome_area_6 || 'Amministrazione & Sistema';

  // Colori tematici salvati da D1
  const c1 = settings.colore_area_1 || '#1E40AF';
  const c2 = settings.colore_area_2 || '#15803D';
  const c3 = settings.colore_area_3 || '#881337';
  const c4 = settings.colore_area_4 || '#B45309';
  const c5 = settings.colore_area_5 || '#6B21A8';
  const c6 = settings.colore_area_6 || '#334155';

  // Icone scelte da catalogo salvate da D1
  const i1 = settings.icona_area_1 || 'users';
  const i2 = settings.icona_area_2 || 'calendar';
  const i3 = settings.icona_area_3 || 'masks';
  const i4 = settings.icona_area_4 || 'file-spreadsheet';
  const i5 = settings.icona_area_5 || 'tool';
  const i6 = settings.icona_area_6 || 'settings';

  return [
    {
      id: 'area-1',
      numero: '1',
      titolo: n1,
      colore: c1,
      iconaId: i1,
      hubView: 'hub-1',
      views: ['hub-1', 'domande', '1-1', 'libro-soci', '1-2', 'volontari', '1-3', 'tutori', '1-4', 'quote', '1-5'],
      voci: [
        { id: '1-1', label: '1.1 Domande Ammissione' },
        { id: '1-2', label: '1.2 Libro Soci Ufficiale' },
        { id: '1-3', label: '1.3 Registro Volontari' },
        { id: '1-4', label: '1.4 Registro Minori & Tutori' },
        { id: '1-5', label: '1.5 Tessere & Quote' }
      ]
    },
    {
      id: 'area-2',
      numero: '2',
      titolo: n2,
      colore: c2,
      iconaId: i2,
      hubView: 'hub-2',
      views: ['hub-2', 'corsi', '2-1', 'iscritti-corsi', '2-2', 'presenze', '2-3', 'docenti', '2-4', 'saggi', '2-5'],
      voci: [
        { id: '2-1', label: '2.1 Catalogo Corsi' },
        { id: '2-2', label: '2.2 Iscritti & Allievi' },
        { id: '2-3', label: '2.3 Registri Presenze' },
        { id: '2-4', label: '2.4 Insegnanti & Sale' },
        { id: '2-5', label: '2.5 Saggi & Produzioni' }
      ]
    },
    {
      id: 'area-3',
      numero: '3',
      titolo: n3,
      colore: c3,
      iconaId: i3,
      hubView: 'hub-3',
      views: ['hub-3', 'spettacoli', '3-1', 'repliche', '3-2', 'piantine', '3-3', 'prenotazioni', '3-4', 'cassa-spettacoli', '3-5'],
      voci: [
        { id: '3-1', label: '3.1 Archivio Spettacoli' },
        { id: '3-2', label: '3.2 Repliche & Cartellone' },
        { id: '3-3', label: '3.3 Teatri & Piantine' },
        { id: '3-4', label: '3.4 Prenotazioni Posti' },
        { id: '3-5', label: '3.5 Botteghino & Cassa' }
      ]
    },
    {
      id: 'area-4',
      numero: '4',
      titolo: n4,
      colore: c4,
      iconaId: i4,
      hubView: 'hub-4',
      views: ['hub-4', 'prima-nota', '4-1', 'bilancio-runts', '4-2', 'fatture-sdi', '4-3', 'archivio-bilanci', '4-4', 'casse-speciali', '4-5'],
      voci: [
        { id: '4-1', label: '4.1 Prima Nota Cassa & Banca' },
        { id: '4-2', label: '4.2 Bilancio RUNTS (Mod. D)' },
        { id: '4-3', label: '4.3 Fatture SDI & Aruba' },
        { id: '4-4', label: '4.4 Archivio Bilanci Ufficiali' },
        { id: '4-5', label: '4.5 Casse Eventi & Raccolte' }
      ]
    },
    {
      id: 'area-5',
      numero: '5',
      titolo: n5,
      colore: c5,
      iconaId: i5,
      hubView: 'hub-5',
      views: ['hub-5', 'form-builder', '5-1', 'email-templates', '5-2', 'builder-tessera', '5-3', 'sezioni-vetrina', '5-4', 'documenti-privacy', '5-5'],
      voci: [
        { id: '5-1', label: '5.1 Form Builder Dinamico' },
        { id: '5-2', label: '5.2 Template Email' },
        { id: '5-3', label: '5.3 Builder Tessera & Ricevute' },
        { id: '5-4', label: '5.4 Vetrina Pubblica' },
        { id: '5-5', label: '5.5 Statuto & Privacy GDPR' }
      ]
    },
    {
      id: 'area-6',
      numero: '6',
      titolo: n6,
      colore: c6,
      iconaId: i6,
      hubView: 'hub-6',
      views: ['hub-6', 'utenti', '6-1', 'aspetto', '6-2', 'config-db', '6-3', 'log-sistema', '6-4', 'report-runts', '6-5', 'legale', '6-6'],
      voci: [
        { id: '6-1', label: '6.1 Utenti & Permessi RBAC' },
        { id: '6-2', label: '6.2 Aspetto, Colori & Brand' },
        { id: '6-3', label: '6.3 Database D1 & Backup' },
        { id: '6-4', label: '6.4 Log & Tracciamento' },
        { id: '6-5', label: '6.5 Relazione ETS & RUNTS' },
        { id: '6-6', label: '6.6 Dati legali & Informative' }
      ]
    }
  ];

}

// puoVedere(idPagina) arriva da index.js: ogni utente vede solo le pagine permesse dal suo ruolo
export function renderSidebar(currentView = 'dashboard', settings = {}, puoVedere = null) {
  const nomeAps = settings.nome_aps || 'Cervelli in Affitto APS';
  const payoffAps = settings.payoff_aps || 'Compagnia Teatrale & APS';
  // Logo e dimensioni del tema attivo (calcolati da shared/aspetto-temi.js); in riserva i valori storici
  const logoUrl = settings.logo_tema_url || settings.logo_negativo_url || settings.logo_url || ''; // Pacchetto H: niente logo di riserva su Google Drive
  const logoHeight = parseInt(settings.logo_barra_h || settings.logo_size || '80', 10);
  const logoZoom = parseInt(settings.logo_barra_zoom || settings.logo_zoom || '100', 10) / 100;
  const primaryColor = settings.colore_primario || '#D98295';

  const macroAree = elencoMacroAree(settings)
    .map(a => ({ ...a, voci: a.voci.filter(v => !puoVedere || puoVedere(v.id)) }))
    .filter(a => a.voci.length > 0);

  const isDashboardActive = (currentView === 'dashboard');

  return `
  <style>
    .admin-sidebar {
      width: 275px;
      background: #111218;
      border-right: 1px solid #1e2029;
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      height: 100vh;
      position: sticky;
      top: 0;
      user-select: none;
      transition: background-color 0.2s ease, border-color 0.2s ease;
    }
    .sidebar-header {
      padding: 1.1rem 1rem;
      border-bottom: 1px solid #1e2029;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      background: #0d0e13;
      transition: background-color 0.2s ease, border-color 0.2s ease;
    }
    /* Pacchetto H-ter: logo e nome dell'associazione riportano alla Dashboard */
    .sidebar-header-link { text-decoration: none; color: inherit; cursor: pointer; }
    .sidebar-header-link .sidebar-logo-img { transition: transform 0.2s ease, filter 0.2s ease; }
    .sidebar-header-link:hover .sidebar-logo-img { filter: drop-shadow(0 2px 12px rgba(0,0,0,0.55)) brightness(1.08); }
    .sidebar-header-link:hover { background: #13141b; }
    body.light-theme .sidebar-header-link:hover { background: #f1f5f9; }
    .sidebar-header-link:focus-visible { outline: 3px solid #60A5FA; outline-offset: -3px; border-radius: 8px; }
    @media (prefers-reduced-motion: reduce) { .sidebar-header-link .sidebar-logo-img { transition: none; } }
    .sidebar-logo-container {
      width: 100%;
      height: ${logoHeight}px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      margin-bottom: 0.5rem;
    }
    .sidebar-logo-img {
      max-height: 100%;
      max-width: 100%;
      object-fit: contain;
      transform: scale(${logoZoom});
      transform-origin: center center;
      filter: drop-shadow(0 2px 8px rgba(0,0,0,0.4));
    }
    .sidebar-brand-title {
      font-family: 'Outfit', sans-serif;
      font-size: 0.95rem;
      font-weight: 700;
      color: #f4f4f5;
      letter-spacing: -0.01em;
      line-height: 1.2;
    }
    .sidebar-brand-sub {
      font-size: 0.72rem;
      color: #71717a;
      margin-top: 0.2rem;
    }

    .sidebar-nav {
      flex: 1;
      overflow-y: auto;
      padding: 0.75rem 0.6rem;
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      scrollbar-width: thin;
      scrollbar-color: #272a37 #111218;
    }
    .sidebar-nav::-webkit-scrollbar {
      width: 5px;
    }
    .sidebar-nav::-webkit-scrollbar-track {
      background: #111218;
    }
    .sidebar-nav::-webkit-scrollbar-thumb {
      background: #272a37;
      border-radius: 4px;
    }
    .sidebar-nav::-webkit-scrollbar-thumb:hover {
      background: ${primaryColor};
    }

    .nav-dashboard-link {
      flex-shrink: 0;    
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.65rem 0.8rem;
      border-radius: 8px;
      color: ${isDashboardActive ? '#ffffff' : '#a1a1aa'};
      background: ${isDashboardActive ? '#1e2029' : 'transparent'};
      border-left: 3px solid ${isDashboardActive ? primaryColor : 'transparent'};
      text-decoration: none;
      font-size: 0.85rem;
      font-weight: ${isDashboardActive ? '600' : '500'};
      transition: all 0.15s ease;
      margin-bottom: 0.35rem;
    }
    .nav-dashboard-link:hover {
      background: #181922;
      color: #ffffff;
    }

    .macro-group {
      flex-shrink: 0;
      border-radius: 8px;
      background: #15161f;
      border: 1px solid #1e2029;
      overflow: hidden;
      margin-bottom: 0.25rem;
      transition: background-color 0.2s ease, border-color 0.2s ease;
    }
    .macro-group.is-active-area {
      border-color: #2e3242;
    }
    .macro-header-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.55rem 0.7rem;
      cursor: pointer;
      border-left: 4px solid transparent;
      transition: background 0.15s ease;
    }
    .macro-header-row:hover {
      background: #1c1d29;
    }
    .macro-header-left {
      display: flex;
      align-items: center;
      gap: 0.55rem;
      text-decoration: none;
      flex: 1;
      min-width: 0;
    }
    .macro-icon-box {
      width: 26px;
      height: 26px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .macro-title-text {
      font-size: 0.8rem;
      font-weight: 600;
      color: #e4e4e7;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .macro-toggle-btn {
      background: transparent;
      border: none;
      color: #71717a;
      cursor: pointer;
      padding: 0.2rem 0.3rem;
      border-radius: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .macro-toggle-btn:hover {
      color: #ffffff;
      background: #272a37;
    }
    .macro-submenu {
      display: flex;
      flex-direction: column;
      padding: 0.25rem 0.35rem 0.4rem 1.4rem;
      background: #0f1015;
      border-top: 1px solid #181922;
      gap: 0.12rem;
    }
    .sub-item-link {
      display: block;
      padding: 0.35rem 0.6rem;
      border-radius: 6px;
      color: #a1a1aa;
      text-decoration: none;
      font-size: 0.76rem;
      font-weight: 500;
      transition: all 0.12s ease;
    }
    .sub-item-link:hover {
      background: #181922;
      color: #ffffff;
    }
    .sub-item-link.is-active-sub {
      background: #212330;
      color: #ffffff;
      font-weight: 600;
    }

    /* Regole Tema Chiaro (Light Mode) per Sidebar */
    body.light-theme .admin-sidebar {
      background: #f6f8fb;
      border-right-color: #e2e8f0;
    }
    body.light-theme .sidebar-header {
      background: #f8fafc;
      border-bottom-color: #e2e8f0;
    }
    body.light-theme .sidebar-brand-title {
      color: #0f172a;
    }
    body.light-theme .sidebar-brand-sub {
      color: #64748b;
    }
    body.light-theme .nav-dashboard-link {
      color: ${isDashboardActive ? '#0f172a' : '#475569'};
      background: ${isDashboardActive ? '#e2e8f0' : 'transparent'};
    }
    body.light-theme .nav-dashboard-link:hover {
      background: #f1f5f9;
      color: #0f172a;
    }
    body.light-theme .macro-group {
      background: #ffffff;
      border-color: #dbe1ea;
      box-shadow: 0 1px 2px rgba(15,23,42,0.05);
    }
    body.light-theme .macro-group.is-active-area {
      border-color: #cbd5e1;
    }
    body.light-theme .macro-header-row:hover {
      background: #f8fafc;
    }
    body.light-theme .macro-title-text {
      color: #1e293b;
    }
    body.light-theme .macro-toggle-btn {
      color: #64748b;
    }
    body.light-theme .macro-toggle-btn:hover {
      color: #0f172a;
      background: #e2e8f0;
    }
    body.light-theme .macro-submenu {
      background: #f8fafc;
      border-top-color: #e2e8f0;
    }
    body.light-theme .sub-item-link {
      color: #64748b;
    }
    body.light-theme .sub-item-link:hover {
      background: #e2e8f0;
      color: #0f172a;
    }
    body.light-theme .sub-item-link.is-active-sub {
      background: #e2e8f0;
      color: #0f172a;
    }
    body.light-theme .sidebar-nav::-webkit-scrollbar-track {
      background: #ffffff;
    }
    body.light-theme .sidebar-nav::-webkit-scrollbar-thumb {
      background: #cbd5e1;
    }
  </style>

  <aside class="admin-sidebar">
    <a class="sidebar-header sidebar-header-link" href="/admin?view=dashboard" title="Torna alla Dashboard" aria-label="${nomeAps}: torna alla Dashboard">
      ${logoUrl ? `<div class="sidebar-logo-container">
        <img src="${logoUrl}" alt="" class="sidebar-logo-img" />
      </div>` : ''}
      <div class="sidebar-brand-title">${nomeAps}</div>
      <div class="sidebar-brand-sub">${payoffAps}</div>
    </a>

    <nav class="sidebar-nav" aria-label="Menu principale">
      <!-- Dashboard (sempre visibile) -->
      <a href="/admin?view=dashboard" class="nav-dashboard-link">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${primaryColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="7" height="9"></rect>
          <rect x="14" y="3" width="7" height="5"></rect>
          <rect x="14" y="12" width="7" height="9"></rect>
          <rect x="3" y="16" width="7" height="5"></rect>
        </svg>
        <span>Dashboard Generale</span>
      </a>

      <!-- 6 Macro-Aree con HUB a Card e Accordion -->
      ${macroAree.map(area => {
        const isActiveArea = area.views.includes(currentView);
        const iconHtml = renderAreaIconBadge(area.iconaId, area.colore);

        return `
        <div class="macro-group ${isActiveArea ? 'is-active-area' : ''}">
          <div class="macro-header-row" style="border-left-color: ${area.colore};${isActiveArea ? ` background: ${area.colore}1f;` : ''}">
            <a href="/admin?view=${area.hubView}" class="macro-header-left" title="${area.numero}. ${String(area.titolo).replace(/"/g, '&quot;')}">
              <div class="macro-icon-box" id="sidebar-icon-${area.numero}" style="background: ${area.colore}22; border: 1px solid ${area.colore}44;">
                ${iconHtml}
              </div>
              <span class="macro-title-text">${area.numero}. ${area.titolo}</span>
            </a>
            <button type="button" class="macro-toggle-btn" onclick="toggleMacroArea('${area.id}')" title="Mostra o nascondi le sezioni" aria-label="Sezioni di ${area.titolo}" aria-expanded="${isActiveArea ? 'true' : 'false'}" aria-controls="submenu-${area.id}">
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" id="chevron-${area.id}">
                <polyline points="${isActiveArea ? '18 15 12 9 6 15' : '6 9 12 15 18 9'}"></polyline>
              </svg>
            </button>
          </div>

          <div class="macro-submenu" id="submenu-${area.id}" style="display: ${isActiveArea ? 'flex' : 'none'};">
            ${area.voci.map(v => {
              const isSubActive = (currentView === v.id) || 
                                  (v.id === '1-1' && currentView === 'domande') || 
                                  (v.id === '1-2' && currentView === 'libro-soci') || 
                                  (v.id === '6-2' && (currentView === 'aspetto' || currentView === '6-2'));
              return `
                <a href="/admin?view=${v.id}" class="sub-item-link ${isSubActive ? 'is-active-sub' : ''}"${isSubActive ? ' aria-current="page"' : ''} style="${isSubActive ? `border-left: 2px solid ${area.colore}; padding-left: 0.5rem;` : ''}">
                  ${v.label}
                </a>
              `;
            }).join('')}
          </div>
        </div>
        `;
      }).join('')}
    </nav>
  </aside>

  <script>
    function toggleMacroArea(areaId) {
      var el = document.getElementById('submenu-' + areaId);
      if (!el) return;
      var apri = el.style.display === 'none' || el.style.display === '';
      document.querySelectorAll('.macro-submenu').forEach(function (s) {
        s.style.display = 'none';
        var c = document.getElementById('chevron-' + s.id.replace('submenu-', ''));
        if (c) c.innerHTML = '<polyline points="6 9 12 15 18 9"></polyline>';
        var bt = document.querySelector('[aria-controls="' + s.id + '"]'); if (bt) bt.setAttribute('aria-expanded', 'false');
      });
      if (apri) {
        el.style.display = 'flex';
        var ch = document.getElementById('chevron-' + areaId);
        if (ch) ch.innerHTML = '<polyline points="18 15 12 9 6 15"></polyline>';
        var ba = document.querySelector('[aria-controls="submenu-' + areaId + '"]'); if (ba) ba.setAttribute('aria-expanded', 'true');
        el.parentNode.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  </script>
  `;
}