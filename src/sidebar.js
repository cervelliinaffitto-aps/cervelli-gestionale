// src/sidebar.js - Barra laterale ufficiale gestionale Cervelli in Affitto APS (Bibbia v2.4)
// Modulo reattivo connesso all'archivio universale icone (src/shared/archivio-icone.js) e a D1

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

export function renderSidebar(currentView = 'dashboard', settings = {}) {
  const nomeAps = settings.nome_aps || 'Cervelli in Affitto APS';
  const payoffAps = settings.payoff_aps || 'Compagnia Teatrale & APS';
  const logoUrl = settings.logo_negativo_url || settings.logo_url || 'https://lh3.googleusercontent.com/d/1h-xfyBoxK5TuAsx-FamJIXf3nFh7FVoO';
  const logoHeight = parseInt(settings.logo_size || '80', 10);
  const logoZoom = parseInt(settings.logo_zoom || '100', 10) / 100;
  const primaryColor = settings.colore_primario || '#D98295';

  // Nomi personalizzati da D1
  const n1 = settings.nome_area_1 || 'Vita Associativa & Soci';
  const n2 = settings.nome_area_2 || 'Corsi & Laboratori';
  const n3 = settings.nome_area_3 || 'Teatro, Eventi & Casse';
  const n4 = settings.nome_area_4 || 'Builder & Contenuti';
  const n5 = settings.nome_area_5 || 'Amministrazione & Sistema';

  // Colori tematici salvati da 5.2
  const c1 = settings.colore_area_1 || '#1E40AF';
  const c2 = settings.colore_area_2 || '#15803D';
  const c3 = settings.colore_area_3 || '#881337';
  const c4 = settings.colore_area_4 || '#6B21A8';
  const c5 = settings.colore_area_5 || '#334155';

  // Icone scelte da catalogo salvate da 5.2
  const i1 = settings.icona_area_1 || 'users';
  const i2 = settings.icona_area_2 || 'calendar';
  const i3 = settings.icona_area_3 || 'masks';
  const i4 = settings.icona_area_4 || 'tool';
  const i5 = settings.icona_area_5 || 'settings';

  const macroAree = [
    {
      id: 'area-1',
      numero: '1',
      titolo: n1,
      colore: c1,
      iconaId: i1,
      hubView: 'hub-1',
      views: ['hub-1', 'domande', '1-1', 'libro-soci', '1-2', 'tutori', '1-3', 'quote', '1-4', 'tessere', '1-5'],
      voci: [
        { id: '1-1', label: '1.1 Domande Ammissione' },
        { id: '1-2', label: '1.2 Libro Soci Ufficiale' },
        { id: '1-3', label: '1.3 Registro Minori & Tutori' },
        { id: '1-4', label: '1.4 Quote Sociali & UILT' },
        { id: '1-5', label: '1.5 Tessere & Esportazioni' }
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
        { id: '2-1', label: '2.1 Corsi & Laboratori' },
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
      views: ['hub-3', 'spettacoli', '3-1', 'repliche', '3-2', 'piantine', '3-3', 'prenotazioni', '3-4', 'cassa-spettacoli', '3-5', 'altri-eventi', '3-6', 'cassa-eventi', '3-7'],
      voci: [
        { id: '3-1', label: '3.1 Archivio Spettacoli' },
        { id: '3-2', label: '3.2 Repliche & Cartellone' },
        { id: '3-3', label: '3.3 Teatri & Piantine' },
        { id: '3-4', label: '3.4 Prenotazioni Posti' },
        { id: '3-5', label: '3.5 Cassa Spettacoli' },
        { id: '3-6', label: '3.6 Altri Eventi & Cene' },
        { id: '3-7', label: '3.7 Cassa Altri Eventi' }
      ]
    },
    {
      id: 'area-4',
      numero: '4',
      titolo: n4,
      colore: c4,
      iconaId: i4,
      hubView: 'hub-4',
      views: ['hub-4', 'form-builder', '4-1', 'email-templates', '4-2', 'builder-tessera', '4-3', 'sezioni-vetrina', '4-4', 'documenti-privacy', '4-5'],
      voci: [
        { id: '4-1', label: '4.1 Form Builder Dinamico' },
        { id: '4-2', label: '4.2 Template Email' },
        { id: '4-3', label: '4.3 Builder Tessera APS' },
        { id: '4-4', label: '4.4 Gestore Sezioni & Icone' },
        { id: '4-5', label: '4.5 Archivio Documenti & Privacy' }
      ]
    },
    {
      id: 'area-5',
      numero: '5',
      titolo: n5,
      colore: c5,
      iconaId: i5,
      hubView: 'hub-5',
      views: ['hub-5', 'utenti', '5-1', 'aspetto', '5-2', 'config-db', '5-3', 'log-sistema', '5-4', 'report-runts', '5-5'],
      voci: [
        { id: '5-1', label: '5.1 Utenti & Permessi RBAC' },
        { id: '5-2', label: '5.2 Aspetto, Colori & Brand' },
        { id: '5-3', label: '5.3 Impostazioni D1 & Backup' },
        { id: '5-4', label: '5.4 Log di Sistema & Tracciamento' },
        { id: '5-5', label: '5.5 Report Statutari & RUNTS' }
      ]
    }
  ];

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
    }
    .sidebar-header {
      padding: 1.25rem 1.15rem;
      border-bottom: 1px solid #1e2029;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      background: #0d0e13;
    }
    .sidebar-logo-container {
      width: 100%;
      height: ${logoHeight}px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      margin-bottom: 0.65rem;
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
      font-size: 0.98rem;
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

    /* Scrollbar sottile ed elegante a tema scuro teatrale per la navigazione laterale */
    .sidebar-nav {
      flex: 1;
      overflow-y: auto;
      padding: 0.85rem 0.65rem;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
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

    /* Link Dashboard Superiore */
    .nav-dashboard-link {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.7rem 0.85rem;
      border-radius: 8px;
      color: ${isDashboardActive ? '#ffffff' : '#a1a1aa'};
      background: ${isDashboardActive ? '#1e2029' : 'transparent'};
      border-left: 3px solid ${isDashboardActive ? primaryColor : 'transparent'};
      text-decoration: none;
      font-size: 0.88rem;
      font-weight: ${isDashboardActive ? '600' : '500'};
      transition: all 0.15s ease;
      margin-bottom: 0.5rem;
    }
    .nav-dashboard-link:hover {
      background: #181922;
      color: #ffffff;
    }

    /* Macro-Area Accordion */
    .macro-group {
      border-radius: 8px;
      background: #15161f;
      border: 1px solid #1e2029;
      overflow: hidden;
      margin-bottom: 0.35rem;
    }
    .macro-group.is-active-area {
      border-color: #2e3242;
    }
    .macro-header-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.6rem 0.75rem;
      cursor: pointer;
      border-left: 3px solid transparent;
      transition: background 0.15s ease;
    }
    .macro-header-row:hover {
      background: #1c1d29;
    }
    .macro-header-left {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      text-decoration: none;
      flex: 1;
      min-width: 0;
    }
    .macro-icon-box {
      width: 28px;
      height: 28px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .macro-title-text {
      font-size: 0.82rem;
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
      padding: 0.2rem 0.35rem;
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
      padding: 0.3rem 0.4rem 0.45rem 1.6rem;
      background: #0f1015;
      border-top: 1px solid #181922;
      gap: 0.15rem;
    }
    .sub-item-link {
      display: block;
      padding: 0.4rem 0.65rem;
      border-radius: 6px;
      color: #a1a1aa;
      text-decoration: none;
      font-size: 0.78rem;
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
  </style>

  <aside class="admin-sidebar">
    <div class="sidebar-header">
      <div class="sidebar-logo-container">
        <img src="${logoUrl}" alt="Logo APS" class="sidebar-logo-img" />
      </div>
      <div class="sidebar-brand-title">${nomeAps}</div>
      <div class="sidebar-brand-sub">${payoffAps}</div>
    </div>

    <div class="sidebar-nav">
      <!-- Dashboard (fuori dai gruppi, sempre visibile) -->
      <a href="/admin?view=dashboard" class="nav-dashboard-link">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${primaryColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="7" height="9"></rect>
          <rect x="14" y="3" width="7" height="5"></rect>
          <rect x="14" y="12" width="7" height="9"></rect>
          <rect x="3" y="16" width="7" height="5"></rect>
        </svg>
        <span>Dashboard Generale</span>
      </a>

      <!-- 5 Macro-Aree con HUB a Card e Accordion -->
      ${macroAree.map(area => {
        const isActiveArea = area.views.includes(currentView);
        const iconHtml = renderAreaIconBadge(area.iconaId, area.colore);

        return `
        <div class="macro-group ${isActiveArea ? 'is-active-area' : ''}">
          <div class="macro-header-row" style="border-left-color: ${isActiveArea ? area.colore : 'transparent'};">
            <a href="/admin?view=${area.hubView}" class="macro-header-left" title="Apri HUB Macro-Area ${area.numero}">
              <div class="macro-icon-box" id="sidebar-icon-${area.numero}" style="background: ${area.colore}22; border: 1px solid ${area.colore}44;">
                ${iconHtml}
              </div>
              <span class="macro-title-text">${area.numero}. ${area.titolo}</span>
            </a>
            <button type="button" class="macro-toggle-btn" onclick="toggleMacroArea('${area.id}')" title="Espandi/Riduci">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" id="chevron-${area.id}">
                <polyline points="${isActiveArea ? '18 15 12 9 6 15' : '6 9 12 15 18 9'}"></polyline>
              </svg>
            </button>
          </div>

          <div class="macro-submenu" id="submenu-${area.id}" style="display: ${isActiveArea ? 'flex' : 'none'};">
            ${area.voci.map(v => {
              const isSubActive = (currentView === v.id) || (v.id === '1-1' && currentView === 'domande') || (v.id === '5-2' && currentView === 'aspetto');
              return `
                <a href="/admin?view=${v.id}" class="sub-item-link ${isSubActive ? 'is-active-sub' : ''}" style="${isSubActive ? `border-left: 2px solid ${area.colore}; padding-left: 0.5rem;` : ''}">
                  ${v.label}
                </a>
              `;
            }).join('')}
          </div>
        </div>
        `;
      }).join('')}
    </div>
  </aside>

  <script>
    function toggleMacroArea(areaId) {
      var el = document.getElementById('submenu-' + areaId);
      var ch = document.getElementById('chevron-' + areaId);
      if (!el) return;
      if (el.style.display === 'none' || el.style.display === '') {
        el.style.display = 'flex';
        if (ch) ch.innerHTML = '<polyline points="18 15 12 9 6 15"></polyline>';
      } else {
        el.style.display = 'none';
        if (ch) ch.innerHTML = '<polyline points="6 9 12 15 18 9"></polyline>';
      }
    }
  </script>
  `;
}
