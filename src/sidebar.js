// src/sidebar.js
// Shell di Navigazione Ufficiale - Cervelli in Affitto APS (Bibbia v2.4)

function getSvgIcon(iconName, color = "currentColor") {
  const icons = {
    'users': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>`,
    'user-plus': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>`,
    'calendar': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    'academic': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`,
    'masks': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M2 12c0 5 4 9 9 9s9-4 9-9-4-9-9-9-9 4-9 9z"/><path d="M8 11v.01M14 11v.01M8 16c1.5-1 4.5-1 6 0"/></svg>`,
    'theater': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M2 12c0 5 4 9 9 9s9-4 9-9-4-9-9-9-9 4-9 9z"/><path d="M8 11v.01M14 11v.01M8 16c1.5-1 4.5-1 6 0"/></svg>`,
    'ticket': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M2 9a3 3 0 010 6v3a2 2 0 002 2h16a2 2 0 002-2v-3a3 3 0 010-6V6a2 2 0 00-2-2H4a2 2 0 00-2 2z"/><line x1="13" y1="3" x2="13" y2="21" stroke-dasharray="2 2"/></svg>`,
    'cash': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>`,
    'palette': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 011.668-1.668h1.996c3.051 0 5.563-2.512 5.563-5.563C22 6.5 17.5 2 12 2z"/></svg>`,
    'form': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/></svg>`,
    'settings': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg>`,
    'shield': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    'book-open': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z"/><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z"/></svg>`,
    'film': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="2" y1="17" x2="7" y2="17"/><line x1="17" y1="17" x2="22" y2="17"/><line x1="17" y1="7" x2="22" y2="7"/></svg>`,
    'utensils': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M18 2v20M21 15V2a5 5 0 00-5 5v3a2 2 0 002 2h3zM3 2v7c0 1.1.9 2 2 2h2a2 2 0 002-2V2M5 11v11"/></svg>`,
    'credit-card': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>`,
    'id-card': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="8" cy="11" r="3"/><path d="M14 9h4M14 13h4M5 18a4 4 0 016 0"/></svg>`,
    'mail': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`,
    'receipt': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1z"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="16" y2="10"/></svg>`,
    'lock': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>`,
    'heart': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
    'star': `<svg width="18" height="18" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`
  };
  return icons[iconName] || icons['settings'];
}

export function renderSidebar(currentView = 'dashboard', settings = {}) {
  const nomeAps = settings.nome_aps || 'Cervelli in Affitto APS';
  const payoffAps = settings.payoff_aps || 'Compagnia Teatrale & APS';
  const logoUrl = settings.logo_negativo_url || settings.logo_url || 'https://lh3.googleusercontent.com/d/1h-xfyBoxK5TuAsx-FamJIXf3nFh7FVoO';
  const logoHeight = parseInt(settings.logo_size || '80', 10);
  const primaryColor = settings.colore_primario || '#D98295';

  // Nomi personalizzati delle Macro-Aree
  const n1 = settings.nome_area_1 || 'Vita Associativa & Soci';
  const n2 = settings.nome_area_2 || 'Corsi & Laboratori';
  const n3 = settings.nome_area_3 || 'Teatro, Eventi & Casse';
  const n4 = settings.nome_area_4 || 'Builder & Contenuti';
  const n5 = settings.nome_area_5 || 'Amministrazione & Sistema';

  // Colori tematici per ciascuna delle 5 Macro-Aree
  const c1 = settings.colore_area_1 || '#1E40AF';
  const c2 = settings.colore_area_2 || '#15803D';
  const c3 = settings.colore_area_3 || '#881337';
  const c4 = settings.colore_area_4 || '#6B21A8';
  const c5 = settings.colore_area_5 || '#334155';

  // Icone scelte per ciascuna Macro-Area
  const i1 = settings.icona_area_1 || 'users';
  const i2 = settings.icona_area_2 || 'calendar';
  const i3 = settings.icona_area_3 || 'masks';
  const i4 = settings.icona_area_4 || 'palette';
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
      views: ['hub-4', 'form-builder', '4-1', 'email-builder', '4-2', 'tessera-builder', '4-3', 'sezioni-vetrina', '4-4', 'ricevute-builder', '4-5'],
      voci: [
        { id: '4-1', label: '4.1 Form Builder Dinamico' },
        { id: '4-2', label: '4.2 Template Email & Notifiche' },
        { id: '4-3', label: '4.3 Builder Tessera APS' },
        { id: '4-4', label: '4.4 Sezioni Vetrina Home' },
        { id: '4-5', label: '4.5 Builder Ricevute & Firme' }
      ]
    },
    {
      id: 'area-5',
      numero: '5',
      titolo: n5,
      colore: c5,
      iconaId: i5,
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
      scrollbar-width: thin;
      scrollbar-color: #27272a transparent;
    }
    .sidebar::-webkit-scrollbar {
      width: 5px;
    }
    .sidebar::-webkit-scrollbar-thumb {
      background: #27272a;
      border-radius: 4px;
    }
    .sidebar-header {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 1.25rem 1rem 1rem 1rem;
      border-bottom: 1px solid #27272a;
      background: #16161a;
      text-align: center;
      gap: 10px;
    }
    .sidebar-logo-wrap {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 50px;
      max-height: ${logoHeight}px;
    }
    .sidebar-logo-img {
      max-width: 100%;
      height: ${logoHeight}px;
      object-fit: contain;
      transition: height 0.2s ease;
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
      margin-top: 2px;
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
      gap: 4px;
    }
    .nav-item-dash {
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
    .nav-item-dash:hover {
      background: #202025;
      color: #ffffff;
    }
    .nav-item-dash.active {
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
      font-size: 0.83rem;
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
      padding: 2px 0 4px 18px;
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
      color: #ffffff;
      background: #1e1e24;
    }
    .sidebar-footer {
      margin-top: auto;
      padding: 1rem;
      border-top: 1px solid #27272a;
      background: #141417;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .version-tag {
      font-size: 0.68rem;
      color: #71717a;
    }
  </style>

  <aside class="sidebar">
    <div class="sidebar-header">
      <div class="sidebar-logo-wrap">
        <img src="${logoUrl}" alt="Logo APS" class="sidebar-logo-img" />
      </div>
      <div>
        <div class="sidebar-brand-name">${nomeAps}</div>
        <div class="sidebar-brand-payoff">${payoffAps}</div>
        <span class="sidebar-badge-role">SUPER ADMIN</span>
      </div>
    </div>

    <nav class="sidebar-nav">
      <!-- DASHBOARD GENERALE -->
      <a href="/admin?view=dashboard" class="nav-item-dash ${isDashboardActive ? 'active' : ''}">
        <svg width="18" height="18" fill="none" stroke="${primaryColor}" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
        <span>Dashboard Generale</span>
      </a>

      <div class="sidebar-divider-title">Macro-Aree Gestionali</div>

      <!-- LE 5 MACRO-AREE GESTIONALI CON ACCENTI COLORATI DEDICATI -->
      ${macroAree.map(area => {
        const isAreaActive = area.views.includes(currentView);
        const isOpen = isAreaActive;
        const iconSvg = getSvgIcon(area.iconaId, area.colore);

        return `
        <div class="nav-group ${isOpen ? 'open' : ''}" id="group_${area.id}">
          <div class="nav-group-header-row ${isAreaActive ? 'group-active' : ''}" style="${isAreaActive ? 'border-left: 3px solid ' + area.colore + ';' : ''}">
            <a href="/admin?view=${area.hubView}" class="nav-group-link" title="Apri HUB ${area.titolo}">
              <span style="display: flex; align-items: center; flex-shrink: 0;">${iconSvg}</span>
              <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; ${isAreaActive ? 'color: #ffffff; font-weight: 700;' : ''}">
                ${area.numero}. ${area.titolo}
              </span>
            </a>
            <button type="button" class="nav-chevron-btn" onclick="toggleNavGroup('${area.id}')" title="Espandi/Riduci">
              <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>
            </button>
          </div>

          <div class="nav-subitems">
            ${area.voci.map(v => {
              const isSubActive = currentView === v.id || (v.id === '1-1' && currentView === 'domande') || (v.id === '5-2' && (currentView === 'aspetto' || currentView === 'config/aspetto' || currentView === 'theme-builder'));
              const activeStyle = isSubActive
                ? `color: #ffffff; font-weight: 700; background: ${area.colore}22; border-left: 3px solid ${area.colore}; padding-left: 8px;`
                : '';
              const bulletColor = isSubActive ? area.colore : '#52525b';

              return `
              <a href="/admin?view=${v.id}" class="nav-subitem" style="${activeStyle}">
                <span style="width: 5px; height: 5px; border-radius: 50%; background: ${bulletColor}; flex-shrink: 0;"></span>
                <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${v.label}</span>
              </a>`;
            }).join('')}
          </div>
        </div>`;
      }).join('')}
    </nav>

    <div class="sidebar-footer">
      <span class="version-tag">Bibbia v2.4 • D1 Cloudflare</span>
      <a href="/" target="_blank" style="color: #71717a; text-decoration: none; font-size: 0.72rem; display: flex; align-items: center; gap: 4px;" title="Apri Portale Pubblico">
        <span>Sito</span>
        <svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
      </a>
    </div>
  </aside>

  <script>
    function toggleNavGroup(areaId) {
      var grp = document.getElementById('group_' + areaId);
      if (grp) {
        grp.classList.toggle('open');
      }
    }
  </script>
  `;
}
