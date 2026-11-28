// src/sidebar.js - Barra laterale ufficiale gestionale Cervelli in Affitto APS (Bibbia v2.4)
// Modulo autosufficiente: include HTML, CSS tematico, spazio logo generoso e navigazione HUB

export function renderSidebar(currentView = 'dashboard', settings = {}) {
  const primaryColor = settings.colore_primario || '#D98295';
  const logoUrl = settings.logo_negativo_url || settings.logo_url || 'https://lh3.googleusercontent.com/d/1h-xfyBoxK5TuAsx-FamJIXf3nFh7FVoO';
  const logoSize = parseInt(settings.logo_size || 75, 10);
  const logoZoom = parseInt(settings.logo_zoom || 100, 10) / 100;
  const nomeAps = settings.nome_aps || settings.nome_associazione || 'Cervelli in Affitto APS';
  const payoffAps = settings.payoff_aps || 'Compagnia Teatrale & APS';

  // 5 Colori dinamici da database o default Bibbia v2.4
  const c1 = settings.colore_area_1 || '#1E40AF'; // Blu Soci
  const c2 = settings.colore_area_2 || '#15803D'; // Verde Corsi
  const c3 = settings.colore_area_3 || '#881337'; // Amaranto Teatro & Casse
  const c4 = settings.colore_area_4 || '#6B21A8'; // Viola Builder
  const c5 = settings.colore_area_5 || '#334155'; // Ardesia Sistema

  // 5 Macro-Aree con link diretto all'HUB (view: hub-1..5) e sottomenu
  const macroAree = [
    {
      id: 'area-1',
      numero: '1',
      titolo: 'Vita Associativa & Soci',
      colore: c1,
      icona: `<svg width="18" height="18" fill="none" stroke="${c1}" stroke-width="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>`,
      hubView: 'hub-1',
      views: ['hub-1', 'domande', '1-1', 'libro-soci', '1-2', 'scheda-socio', '1-3', 'rinnovi-quote', '1-4', 'minori-deleghe', '1-5', 'assemblee-verbali', '1-6', 'registro-volontari', '1-7', 'prima-nota', '1-8', 'ricevute', '1-9'],
      voci: [
        { id: '1-1', label: '1.1 Domande Ammissione' },
        { id: '1-2', label: '1.2 Libro Soci Ufficiale' },
        { id: '1-3', label: '1.3 Scheda Singolo Socio' },
        { id: '1-4', label: '1.4 Rinnovi & Quote' },
        { id: '1-5', label: '1.5 Minori & Deleghe' },
        { id: '1-6', label: '1.6 Assemblee & Verbali' },
        { id: '1-7', label: '1.7 Registro Volontari' },
        { id: '1-8', label: '1.8 Prima Nota Mod. D' },
        { id: '1-9', label: '1.9 Ricevute & Quietanze' }
      ]
    },
    {
      id: 'area-2',
      numero: '2',
      titolo: 'Attività & Corsi',
      colore: c2,
      icona: `<svg width="18" height="18" fill="none" stroke="${c2}" stroke-width="2" viewBox="0 0 24 24"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`,
      hubView: 'hub-2',
      views: ['hub-2', 'corsi', '2-1', 'iscritti-pagamenti', '2-2', 'registro-presenze', '2-3'],
      voci: [
        { id: '2-1', label: '2.1 Corsi & Laboratori' },
        { id: '2-2', label: '2.2 Iscrizioni & Saldi' },
        { id: '2-3', label: '2.3 Presenze & Appelli' }
      ]
    },
    {
      id: 'area-3',
      numero: '3',
      titolo: 'Teatro, Eventi & Casse',
      colore: c3,
      icona: `<svg width="18" height="18" fill="none" stroke="${c3}" stroke-width="2" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 15h0M12 15h0M17 15h0M7 11h2M12 11h2M17 11h2"/></svg>`,
      hubView: 'hub-3',
      views: ['hub-3', 'teatri-sale', '3-1', 'spettacoli', '3-2', 'prenotazioni-teatro', '3-3', 'cassa-spettacolo', '3-4', 'cene-delitto', '3-5', 'prenotazioni-eventi', '3-6', 'registro-ingressi', '3-7', 'report-chiusura-cassa', '3-8'],
      voci: [
        { id: '3-1', label: '3.1 Teatri & Piantine' },
        { id: '3-2', label: '3.2 Spettacoli & Repliche' },
        { id: '3-3', label: '3.3 Prenotazioni Teatro' },
        { id: '3-4', label: '3.4 Cassa Botteghino' },
        { id: '3-5', label: '3.5 Cene Delitto & Eventi' },
        { id: '3-6', label: '3.6 Prenotazioni Tavoli' },
        { id: '3-7', label: '3.7 Ingressi Fuori Sede' },
        { id: '3-8', label: '3.8 Report Chiusura Cassa' }
      ]
    },
    {
      id: 'area-4',
      numero: '4',
      titolo: 'Builder & Contenuti',
      colore: c4,
      icona: `<svg width="18" height="18" fill="none" stroke="${c4}" stroke-width="2" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
      hubView: 'hub-4',
      views: ['hub-4', 'form-builder', '4-1', 'email-template', '4-2', 'builder-tessera', '4-3', 'pagine-vetrina', '4-4', 'builder-ricevute', '4-5'],
      voci: [
        { id: '4-1', label: '4.1 Form Builder Dinamico' },
        { id: '4-2', label: '4.2 Template Email Resend' },
        { id: '4-3', label: '4.3 Builder Tessera APS' },
        { id: '4-4', label: '4.4 Sezioni Vetrina Home' },
        { id: '4-5', label: '4.5 Builder Ricevute & Firme' }
      ]
    },
    {
      id: 'area-5',
      numero: '5',
      titolo: 'Amministrazione & Sistema',
      colore: c5,
      icona: `<svg width="18" height="18" fill="none" stroke="${c5}" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg>`,
      hubView: 'hub-5',
      views: ['hub-5', 'utenti-ruoli', '5-1', 'aspetto-brand', '5-2', 'aspetto', 'config/aspetto', 'pagamenti', '5-3', 'privacy-legale', '5-4', 'audit-log', '5-5'],
      voci: [
        { id: '5-1', label: '5.1 Utenti & Ruoli RBAC' },
        { id: '5-2', label: '5.2 Aspetto, Colori & Brand' },
        { id: '5-3', label: '5.3 Canali di Pagamento' },
        { id: '5-4', label: '5.4 Privacy & Dati Legali' },
        { id: '5-5', label: '5.5 Registro Attività Audit' }
      ]
    }
  ];

  const isDashboardActive = currentView === 'dashboard' || currentView === '';

  return `
  <style>
    .sidebar {
      width: 280px;
      background: #141417;
      border-right: 1px solid #27272a;
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      height: 100vh;
      position: sticky;
      top: 0;
      overflow-y: auto;
      z-index: 50;
    }
    .sidebar-header {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 1.25rem 1rem 1rem 1rem;
      border-bottom: 1px solid #27272a;
      background: #16161a;
      text-align: center;
      gap: 8px;
    }
    .sidebar-logo-box {
      width: 100%;
      min-height: 50px;
      max-height: ${logoSize}px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      padding: 2px;
    }
    .sidebar-logo {
      max-width: 100%;
      max-height: ${logoSize}px;
      object-fit: contain;
      transform: scale(${logoZoom});
      transition: all 0.2s ease;
    }
    .sidebar-brand-name {
      font-weight: 700;
      font-size: 0.92rem;
      color: #f4f4f5;
      line-height: 1.2;
    }
    .sidebar-brand-payoff {
      font-size: 0.72rem;
      color: #94a3b8;
      line-height: 1.3;
    }
    .sidebar-badge-role {
      display: inline-block;
      margin-top: 4px;
      padding: 2px 8px;
      border-radius: 4px;
      background: rgba(217, 130, 149, 0.18);
      color: ${primaryColor};
      font-size: 0.65rem;
      font-weight: 700;
      letter-spacing: 0.6px;
    }
    .sidebar-nav {
      display: flex;
      flex-direction: column;
      padding: 0.75rem 0.5rem;
      gap: 3px;
    }
    .nav-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 12px;
      border-radius: 6px;
      color: #a1a1aa;
      text-decoration: none;
      font-size: 0.86rem;
      font-weight: 500;
      transition: all 0.15s ease;
    }
    .nav-item:hover {
      background: #202025;
      color: #ffffff;
    }
    .nav-item.active {
      background: #27272f;
      color: #ffffff;
      font-weight: 600;
      border-left: 3px solid ${primaryColor};
    }
    .sidebar-divider-title {
      font-size: 0.65rem;
      font-weight: 700;
      letter-spacing: 1px;
      color: #71717a;
      text-transform: uppercase;
      padding: 1rem 0.75rem 0.35rem 0.75rem;
    }
    .nav-group {
      display: flex;
      flex-direction: column;
      border-radius: 6px;
      margin-bottom: 3px;
    }
    .nav-group-header-row {
      display: flex;
      align-items: center;
      border-radius: 6px;
      transition: background 0.15s ease;
      background: transparent;
    }
    .nav-group-header-row:hover {
      background: #202025;
    }
    .nav-group-header-row.group-active {
      background: #1c1c21;
    }
    .nav-group-link {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      color: #d4d4d8;
      text-decoration: none;
      font-size: 0.84rem;
      font-weight: 600;
      min-width: 0;
    }
    .nav-group-link:hover {
      color: #ffffff;
    }
    .nav-chevron-btn {
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      border: none;
      color: #71717a;
      cursor: pointer;
      border-radius: 4px;
      margin-right: 4px;
      transition: all 0.2s ease;
    }
    .nav-chevron-btn:hover {
      background: #2a2a32;
      color: #ffffff;
    }
    .nav-group.open .nav-chevron-btn svg {
      transform: rotate(180deg);
    }
    .nav-subitems {
      display: none;
      flex-direction: column;
      padding: 2px 0 4px 22px;
      gap: 1px;
    }
    .nav-group.open .nav-subitems {
      display: flex;
    }
    .nav-subitem {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 10px;
      border-radius: 5px;
      color: #a1a1aa;
      text-decoration: none;
      font-size: 0.80rem;
      transition: all 0.15s ease;
    }
    .nav-subitem:hover {
      background: #1f1f24;
      color: #ffffff;
    }
    .nav-subitem.active {
      background: #27272f;
      color: #ffffff;
      font-weight: 600;
    }
    .subitem-bullet {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: #52525b;
      flex-shrink: 0;
    }
  </style>

  <aside class="sidebar" id="mainSidebar">
    <div class="sidebar-header">
      <div class="sidebar-logo-box">
        <img src="${logoUrl}" alt="${nomeAps}" class="sidebar-logo" />
      </div>
      <div class="sidebar-brand-name">${nomeAps}</div>
      ${payoffAps ? `<div class="sidebar-brand-payoff">${payoffAps}</div>` : ''}
      <span class="sidebar-badge-role">SUPER ADMIN</span>
    </div>

    <nav class="sidebar-nav">
      <a href="/admin?view=dashboard" class="nav-item ${isDashboardActive ? 'active' : ''}">
        <span class="nav-icon" style="color: ${primaryColor};">
          <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>
        </span>
        <span class="nav-label">Dashboard Generale</span>
      </a>

      <div class="sidebar-divider-title">LE 5 MACRO-AREE</div>
      ${macroAree.map(area => {
        const isGroupActive = area.views.includes(currentView);
        return `
          <div class="nav-group ${isGroupActive ? 'open' : ''}" id="group-${area.id}">
            <div class="nav-group-header-row ${isGroupActive ? 'group-active' : ''}">
              <a href="/admin?view=${area.hubView}" class="nav-group-link" title="Apri Pannello Quadrati ${area.titolo}">
                <span class="nav-icon">${area.icona}</span>
                <span class="nav-label" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${area.numero}. ${area.titolo}</span>
              </a>
              <button type="button" class="nav-chevron-btn" onclick="toggleMacroArea('${area.id}', event)" title="Espandi/comprimi sottomenu">
                <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>
              </button>
            </div>
            <div class="nav-subitems">
              ${area.voci.map(voce => {
                const isItemActive = currentView === voce.id;
                return `
                  <a href="/admin?view=${voce.id}" class="nav-subitem ${isItemActive ? 'active' : ''}">
                    <span class="subitem-bullet" style="${isItemActive ? `background: ${area.colore};` : ''}"></span>
                    <span class="subitem-label" style="${isItemActive ? `color: ${area.colore};` : ''}">${voce.label}</span>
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
    function toggleMacroArea(areaId, evt) {
      if (evt) {
        evt.stopPropagation();
        evt.preventDefault();
      }
      var targetGroup = document.getElementById('group-' + areaId);
      if (!targetGroup) return;
      targetGroup.classList.toggle('open');
    }
  </script>
  `;
}
