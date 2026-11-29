/**
 * Sezione 5.2: Aspetto, Colori Macro-Aree & Brand
 * Bibbia v2.4 - Gestione completa logo, zoom, scala font, colori testi, colori ed icone macro-aree con descrizioni
 */

export function renderAspettoBrandView(settings, messaggi = {}) {
  const s = settings || {};

  const iconCatalog = [
    { id: "users", name: "Utenti / Soci", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>' },
    { id: "calendar", name: "Calendario Corsi", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>' },
    { id: "masks", name: "Maschere / Teatro", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M2 10s3-3 5-3 5 3 5 3-2 6-5 6-5-6-5-6z"/><path d="M12 10s3-3 5-3 5 3 5 3-2 6-5 6-5-6-5-6z"/><circle cx="5" cy="9" r="1"/><circle cx="19" cy="9" r="1"/><path d="M4 14s1 1 3 1 3-1 3-1"/><path d="M14 14s1 1 3 1 3-1 3-1"/></svg>' },
    { id: "tool", name: "Builder / Attrezzi", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>' },
    { id: "settings", name: "Impostazioni / Sistema", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>' },
    { id: "award", name: "Tessera / Attestato", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>' },
    { id: "book", name: "Libro Soci / Registro", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>' },
    { id: "dollar", name: "Cassa / Finanze", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>' },
    { id: "ticket", name: "Biglietteria / Posti", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z"/><line x1="13" y1="5" x2="13" y2="19" stroke-dasharray="2"/></svg>' },
    { id: "shield", name: "Assicurazione / UILT", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>' },
    { id: "file-text", name: "Documenti / Verbali", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>' },
    { id: "heart", name: "Sostenitori / Donazioni", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>' },
    { id: "mic", name: "Spettacoli & Audio", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>' },
    { id: "bell", name: "Comunicazioni / Email", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>' },
    { id: "eye", name: "Vetrina Pubblica", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>' },
    { id: "layers", name: "Piantine / Settori", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>' },
    { id: "printer", name: "Stampe & Ricevute", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>' },
    { id: "archive", name: "Archivio Storico", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>' },
    { id: "database", name: "Database & Backup", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>' },
    { id: "lock", name: "Privacy & Ruoli", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' },
    { id: "globe", name: "Sito & Dominio", svg: '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>' }
  ];

  const macroAree = [
    { num: 1, key: "area_1", defaultName: "Vita Associativa & Soci", defaultDesc: "Domande ammissione, libro soci, quote e tesseramento UILT.", defaultColor: "#1E40AF", defaultIcon: "users" },
    { num: 2, key: "area_2", defaultName: "Corsi & Laboratori", defaultDesc: "Iscrizione allievi minori e adulti, registri presenze e quote corsi.", defaultColor: "#15803D", defaultIcon: "calendar" },
    { num: 3, key: "area_3", defaultName: "Teatro, Eventi & Casse", defaultDesc: "Spettacoli teatrali, eventi associativi, prenotazioni e cassa separata.", defaultColor: "#881337", defaultIcon: "masks" },
    { num: 4, key: "area_4", defaultName: "Builder & Contenuti", defaultDesc: "Form builder, generatore tessere APS, moduli dinamici e vetrine.", defaultColor: "#6B21A8", defaultIcon: "tool" },
    { num: 5, key: "area_5", defaultName: "Amministrazione & Sistema", defaultDesc: "Verbali direttivo, registro attività, utenti, permessi e aspetto brand.", defaultColor: "#334155", defaultIcon: "settings" }
  ];

  const currentSize = s.logo_size || "80";
  const currentZoom = s.logo_zoom || "100";

  return `
  <style>
    .brand-container { max-width: 1040px; margin: 0 auto; padding-bottom: 5rem; }
    .brand-header { margin-bottom: 2rem; }
    .brand-header h1 { font-family: 'Outfit', sans-serif; font-size: 2rem; font-weight: 800; color: #f4f4f5; }
    .brand-header p { color: #a1a1aa; font-size: 0.95rem; margin-top: 0.25rem; }
    
    .brand-card {
      background: #14161f;
      border: 1px solid #232634;
      border-radius: 14px;
      padding: 1.75rem;
      margin-bottom: 2rem;
    }
    .brand-card-title {
      font-family: 'Outfit', sans-serif;
      font-size: 1.25rem;
      font-weight: 700;
      color: #f4f4f5;
      display: flex;
      align-items: center;
      gap: 0.6rem;
      margin-bottom: 0.35rem;
    }
    .brand-card-subtitle { font-size: 0.85rem; color: #71717a; margin-bottom: 1.5rem; }

    .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; }
    .form-grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1.25rem; }
    @media (max-width: 768px) {
      .form-grid-2, .form-grid-3 { grid-template-columns: 1fr; }
    }

    .form-group { margin-bottom: 1.25rem; }
    .form-label { display: block; font-size: 0.82rem; font-weight: 600; color: #d4d4d8; margin-bottom: 0.45rem; }
    .form-hint { font-size: 0.75rem; color: #71717a; margin-top: 0.35rem; }
    .form-input {
      width: 100%;
      background: #0b0c10;
      border: 1px solid #272a37;
      padding: 0.75rem 1rem;
      border-radius: 8px;
      color: #f4f4f5;
      font-size: 0.92rem;
      box-sizing: border-box;
      transition: border-color 0.15s;
    }
    .form-input:focus { outline: none; border-color: ${s.colore_primario || '#D98295'}; }

    /* Selettori colore */
    .color-picker-row { display: flex; align-items: center; gap: 0.75rem; }
    .color-swatch-input {
      -webkit-appearance: none;
      -moz-appearance: none;
      appearance: none;
      width: 44px;
      height: 44px;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      background: none;
      padding: 0;
    }
    .color-swatch-input::-webkit-color-swatch-wrapper { padding: 0; }
    .color-swatch-input::-webkit-color-swatch { border: 1px solid #3f3f46; border-radius: 8px; }
    .color-hex-text { width: 120px; text-transform: uppercase; font-family: monospace; }

    /* Box anteprima logo */
    .logo-previews-container {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.25rem;
      margin-top: 1rem;
    }
    .logo-preview-box {
      border: 1px solid #272a37;
      border-radius: 10px;
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .logo-preview-box.dark { background: #0b0c10; color: #ffffff; }
    .logo-preview-box.light { background: #ffffff; color: #0b0c10; }
    .logo-stage-box {
      width: 100%;
      height: 120px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      margin-bottom: 0.75rem;
    }
    .logo-stage-img {
      max-height: 100%;
      object-fit: contain;
      transition: transform 0.1s ease, max-height 0.1s ease;
    }

    /* Box anteprima colori testi */
    .typography-preview-box {
      background: #0b0c10;
      border: 1px solid #272a37;
      border-radius: 10px;
      padding: 1.25rem;
      margin-top: 1.25rem;
    }

    /* Card macro-area */
    .area-config-card {
      background: #0e0f15;
      border: 1px solid #222533;
      border-radius: 12px;
      padding: 1.25rem;
      margin-bottom: 1.25rem;
      transition: border-color 0.2s;
    }
    .area-card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 1rem;
      padding-bottom: 0.75rem;
      border-bottom: 1px solid #1a1d29;
    }
    .area-badge-preview {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: 9999px;
      font-size: 0.82rem;
      font-weight: 700;
      color: #ffffff;
    }

    /* Modale icone */
    .icon-modal-backdrop {
      display: none;
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(4px);
      z-index: 9999;
      align-items: center;
      justify-content: center;
      padding: 1rem;
    }
    .icon-modal {
      background: #14161f;
      border: 1px solid #272a37;
      border-radius: 16px;
      max-width: 640px;
      width: 100%;
      max-height: 85vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.75);
    }
    .icon-modal-header {
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid #232634;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .icon-modal-body {
      padding: 1.5rem;
      overflow-y: auto;
      flex: 1;
    }
    .icon-search-bar {
      width: 100%;
      background: #0b0c10;
      border: 1px solid #272a37;
      padding: 0.75rem 1rem;
      border-radius: 8px;
      color: #ffffff;
      font-size: 0.9rem;
      margin-bottom: 1.25rem;
    }
    .icon-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
      gap: 0.85rem;
    }
    .icon-choice-card {
      background: #0e0f15;
      border: 1px solid #222533;
      border-radius: 10px;
      padding: 1rem 0.5rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.5rem;
      cursor: pointer;
      color: #a1a1aa;
      transition: all 0.15s ease;
      text-align: center;
      font-size: 0.75rem;
    }
    .icon-choice-card:hover {
      background: #181922;
      border-color: ${s.colore_primario || '#D98295'};
      color: #ffffff;
      transform: translateY(-2px);
    }

    .save-bar {
      position: sticky;
      bottom: 1.5rem;
      background: #14161f;
      border: 1px solid #272a37;
      border-radius: 12px;
      padding: 1rem 1.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      box-shadow: 0 10px 25px -5px rgba(0,0,0,0.6);
      z-index: 100;
    }
    .save-btn {
      background: ${s.colore_primario || '#D98295'};
      color: #0b0c10;
      font-weight: 800;
      font-size: 0.95rem;
      padding: 0.85rem 1.75rem;
      border-radius: 8px;
      border: none;
      cursor: pointer;
      transition: all 0.15s;
    }
    .save-btn:hover { opacity: 0.92; transform: translateY(-1px); }
  </style>

  <div class="brand-container">
    <div class="brand-header">
      <span style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; color: #a1a1aa;">
        Sezione 5.2 • Amministrazione & Sistema
      </span>
      <h1>Aspetto, Colori Macro-Aree & Brand</h1>
      <p>Configura l'identità istituzionale di Cervelli in Affitto APS, personalizza loghi e colori, gestisci i testi e assegna icone e descrizioni a ciascuna Macro-Area con anteprima in tempo reale.</p>
    </div>

    ${messaggi.successo ? `
      <div style="background: rgba(22, 101, 52, 0.25); border: 1px solid #16a34a; border-radius: 8px; padding: 12px 16px; margin-bottom: 1.5rem; display: flex; align-items: center; gap: 10px; color: #86efac; font-size: 0.88rem;">
        <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        <strong>Impostazioni salvate con successo nel database D1!</strong> Le modifiche ai colori, alle scritte, ai loghi e alle descrizioni sono subito operative.
      </div>` : ''}

    <form method="POST" action="/admin/config/aspetto">

      <!-- BLOCCO 1: IDENTITÀ ISTITUZIONALE -->
      <div class="brand-card">
        <h2 class="brand-card-title">
          <svg width="20" height="20" fill="none" stroke="${s.colore_area_5 || '#334155'}" stroke-width="2" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          1. Dati Istituzionali dell'Associazione
        </h2>
        <p class="brand-card-subtitle">Intestazioni usate nei verbali, nelle email inviate ai soci e nel portale pubblico.</p>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="nome_aps">Nome Ufficiale APS</label>
            <input type="text" id="nome_aps" name="nome_aps" class="form-input" value="${s.nome_aps || 'Cervelli in Affitto APS'}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="payoff_aps">Payoff / Sottotitolo Istituzionale</label>
            <input type="text" id="payoff_aps" name="payoff_aps" class="form-input" value="${s.payoff_aps || 'Compagnia Teatrale & APS'}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="email_contatto">Email Ufficiale Contatto</label>
            <input type="email" id="email_contatto" name="email_contatto" class="form-input" value="${s.email_contatto || 'info@cervelliinaffitto-aps.it'}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="dominio_ufficiale">Dominio Web Ufficiale</label>
            <input type="text" id="dominio_ufficiale" name="dominio_ufficiale" class="form-input" value="${s.dominio_ufficiale || 'cervelliinaffitto-aps.it'}" />
          </div>
        </div>
      </div>

      <!-- BLOCCO 2: COLORI DEL BRAND E DELLE SCRITTE -->
      <div class="brand-card">
        <h2 class="brand-card-title">
          <svg width="20" height="20" fill="none" stroke="${s.colore_primario || '#D98295'}" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 0 0 20v-2a8 8 0 0 1 0-16V2z"/></svg>
          2. Colori del Brand e delle Scritte
        </h2>
        <p class="brand-card-subtitle">Personalizza il colore primario e la tonalità delle scritte per garantire leggibilità e contrasto perfetto.</p>

        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label">Colore Primario Brand (Rosa Cervello)</label>
            <div class="color-picker-row">
              <input type="color" id="picker_brand" class="color-swatch-input" value="${s.colore_primario || '#D98295'}" oninput="syncColor('brand', this.value)" />
              <input type="text" id="hex_brand" name="colore_primario" class="form-input color-hex-text" value="${s.colore_primario || '#D98295'}" oninput="syncHex('brand', this.value)" />
            </div>
            <div class="form-hint">Usato per pulsanti principali, badge attivi e bordi di risalto.</div>
          </div>

          <div class="form-group">
            <label class="form-label">Colore Testo Principale (Titoli & Voci)</label>
            <div class="color-picker-row">
              <input type="color" id="picker_txt_primario" class="color-swatch-input" value="${s.colore_testo_primario || '#F4F4F5'}" oninput="syncColor('txt_primario', this.value)" />
              <input type="text" id="hex_txt_primario" name="colore_testo_primario" class="form-input color-hex-text" value="${s.colore_testo_primario || '#F4F4F5'}" oninput="syncHex('txt_primario', this.value)" />
            </div>
            <div class="form-hint">Colore delle scritte in primo piano e delle intestazioni.</div>
          </div>

          <div class="form-group">
            <label class="form-label">Colore Testo Secondario (Sottotitoli / Muto)</label>
            <div class="color-picker-row">
              <input type="color" id="picker_txt_secondario" class="color-swatch-input" value="${s.colore_testo_secondario || '#A1A1AA'}" oninput="syncColor('txt_secondario', this.value)" />
              <input type="text" id="hex_txt_secondario" name="colore_testo_secondario" class="form-input color-hex-text" value="${s.colore_testo_secondario || '#A1A1AA'}" oninput="syncHex('txt_secondario', this.value)" />
            </div>
            <div class="form-hint">Colore delle descrizioni, etichette secondarie e note.</div>
          </div>
        </div>

        <!-- Box Anteprima Live Scritte -->
        <div class="typography-preview-box" id="typo_preview_box">
          <div style="font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; color: #71717a; margin-bottom: 0.5rem;">Anteprima Tipografia in Tempo Reale</div>
          <div id="prev_txt_primario" style="font-size: 1.15rem; font-weight: 700; color: ${s.colore_testo_primario || '#F4F4F5'};">
            Cervelli in Affitto APS - Titolo di Esempio dell'Interfaccia
          </div>
          <div id="prev_txt_secondario" style="font-size: 0.88rem; color: ${s.colore_testo_secondario || '#A1A1AA'}; margin-top: 0.35rem;">
            Questo è il testo secondario utilizzato per le descrizioni delle macro-aree, le didascalie dei moduli e i dettagli dei soci.
          </div>
        </div>
      </div>

      <!-- BLOCCO 3: LOGO UFFICIALE & CONTROLLO SPAZIO / ZOOM -->
      <div class="brand-card">
        <h2 class="brand-card-title">
          <svg width="20" height="20" fill="none" stroke="#eab308" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          3. Logo Ufficiale dell'Associazione
        </h2>
        <p class="brand-card-subtitle">Regola la dimensione dell'area logo e lo zoom di ingrandimento per eliminare eventuali bordi trasparenti vuoti.</p>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="logo_url">Link File Logo Ufficiale (Google Drive o URL)</label>
            <input type="text" id="logo_url" name="logo_url" class="form-input" value="${s.logo_url || ''}" placeholder="https://drive.google.com/file/d/..." oninput="updateLogoSrc(this.value)" />
            <div class="form-hint">Supporta link diretti o link di condivisione Google Drive.</div>
          </div>

          <div class="form-group">
            <label class="form-label" for="logo_negativo_url">Link Logo Negativo (per sfondi scuri / facoltativo)</label>
            <input type="text" id="logo_negativo_url" name="logo_negativo_url" class="form-input" value="${s.logo_negativo_url || ''}" placeholder="Se diverso dal principale" />
          </div>
        </div>

        <div class="form-grid-2" style="margin-top: 0.5rem; background: #0b0c10; padding: 1.25rem; border-radius: 10px; border: 1px solid #1f222e;">
          <div class="form-group" style="margin-bottom: 0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.45rem;">
              <label class="form-label" style="margin: 0;">Altezza Spazio Logo</label>
              <span id="logo_size_label" style="font-size: 0.82rem; font-weight: 700; color: ${s.colore_primario || '#D98295'};">${currentSize}px</span>
            </div>
            <input type="range" id="logo_size_range" name="logo_size" min="40" max="180" step="5" value="${currentSize}" style="width: 100%; accent-color: ${s.colore_primario || '#D98295'}; cursor: pointer;" oninput="updateLogoControls()" />
            <div class="form-hint">Regola l'altezza massima dell'area riservata al logo nella barra laterale.</div>
          </div>

          <div class="form-group" style="margin-bottom: 0;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.45rem;">
              <label class="form-label" style="margin: 0;">Zoom Ingrandimento Immagine</label>
              <span id="logo_zoom_label" style="font-size: 0.82rem; font-weight: 700; color: ${s.colore_primario || '#D98295'};">${currentZoom}%</span>
            </div>
            <input type="range" id="logo_zoom_range" name="logo_zoom" min="80" max="220" step="5" value="${currentZoom}" style="width: 100%; accent-color: ${s.colore_primario || '#D98295'}; cursor: pointer;" oninput="updateLogoControls()" />
            <div class="form-hint">Ingrandisce il cervello e le maschere per riempire l'intero riquadro.</div>
          </div>
        </div>

        <div class="logo-previews-container">
          <div class="logo-preview-box dark">
            <span style="font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; color: #71717a; margin-bottom: 0.5rem;">Anteprima su Fondo Scuro (Sidebar)</span>
            <div class="logo-stage-box" id="stage_dark">
              <img id="preview_logo_dark" class="logo-stage-img" src="${s.logo_url || 'https://lh3.googleusercontent.com/d/1h-xfyBoxK5TuAsx-FamJIXf3nFh7FVoO'}" alt="Logo APS" style="max-height: ${currentSize}px; transform: scale(${parseInt(currentZoom)/100});" />
            </div>
          </div>
          <div class="logo-preview-box light">
            <span style="font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; color: #71717a; margin-bottom: 0.5rem;">Anteprima su Fondo Chiaro (Ricevute / PDF)</span>
            <div class="logo-stage-box" id="stage_light">
              <img id="preview_logo_light" class="logo-stage-img" src="${s.logo_url || 'https://lh3.googleusercontent.com/d/1h-xfyBoxK5TuAsx-FamJIXf3nFh7FVoO'}" alt="Logo APS" style="max-height: ${currentSize}px; transform: scale(${parseInt(currentZoom)/100});" />
            </div>
          </div>
        </div>
      </div>

      <!-- BLOCCO 4: CONFIGURAZIONE DELLE 5 MACRO-AREE -->
      <div class="brand-card">
        <h2 class="brand-card-title">
          <svg width="20" height="20" fill="none" stroke="#38bdf8" stroke-width="2" viewBox="0 0 24 24"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
          4. Personalizzazione delle 5 Macro-Aree
        </h2>
        <p class="brand-card-subtitle">Assegna a ogni macro-area il nome istituzionale, la descrizione esplicativa, il colore identificativo e l'icona dedicata.</p>

        ${macroAree.map(area => {
          const currentName = s['nome_' + area.key] || area.defaultName;
          const currentDesc = s['descrizione_' + area.key] || area.defaultDesc;
          const currentColor = s['colore_' + area.key] || area.defaultColor;
          const currentIconId = s['icona_' + area.key] || area.defaultIcon;
          const iconObj = iconCatalog.find(ic => ic.id === currentIconId) || iconCatalog[0];

          return `
          <div class="area-config-card" id="card_${area.key}">
            <div class="area-card-header">
              <div style="display: flex; align-items: center; gap: 0.75rem;">
                <span style="font-size: 0.85rem; font-weight: 800; color: #71717a;">AREA ${area.num}</span>
                <span class="area-badge-preview" id="badge_prev_${area.key}" style="background-color: ${currentColor};">
                  <span id="badge_icon_${area.key}">${iconObj.svg}</span>
                  <span id="badge_text_${area.key}">${currentName}</span>
                </span>
              </div>
              <button type="button" class="btn-change-icon" onclick="openIconPicker('${area.key}')" style="background: #181922; border: 1px solid #2d3040; color: #e4e4e7; padding: 0.4rem 0.85rem; border-radius: 8px; font-size: 0.8rem; cursor: pointer; display: flex; align-items: center; gap: 0.4rem;">
                <span>Scegli Icona</span> &rarr;
              </button>
            </div>

            <!-- Riga 1: Nome e Colore -->
            <div class="form-grid-2">
              <div class="form-group" style="margin-bottom: 0.75rem;">
                <label class="form-label">Nome Macro-Area</label>
                <input type="text" name="nome_${area.key}" id="input_name_${area.key}" class="form-input" value="${currentName}" oninput="updateAreaName('${area.key}', this.value)" required />
              </div>

              <div class="form-group" style="margin-bottom: 0.75rem;">
                <label class="form-label">Colore Esadecimale Sezione</label>
                <div class="color-picker-row">
                  <input type="color" id="picker_${area.key}" class="color-swatch-input" value="${currentColor}" oninput="syncAreaColor('${area.key}', this.value)" />
                  <input type="text" id="hex_${area.key}" name="colore_${area.key}" class="form-input color-hex-text" value="${currentColor}" oninput="syncAreaHex('${area.key}', this.value)" />
                  <input type="hidden" id="input_icon_${area.key}" name="icona_${area.key}" value="${currentIconId}" />
                </div>
              </div>
            </div>

            <!-- Riga 2: Descrizione / Sottotitolo -->
            <div class="form-group" style="margin-bottom: 0; margin-top: 0.5rem;">
              <label class="form-label">Descrizione / Sottotitolo Esplicativo</label>
              <input type="text" name="descrizione_${area.key}" class="form-input" value="${currentDesc}" placeholder="Breve descrizione visualizzata nell'HUB e nei tooltip" />
              <div class="form-hint">Spiega sinteticamente quali operazioni sono contenute in questa macro-area.</div>
            </div>
          </div>
          `;
        }).join('')}
      </div>

      <!-- BARRA SALVATAGGIO FISSA IN BASSO -->
      <div class="save-bar">
        <div>
          <strong style="color: #f4f4f5; font-size: 0.95rem;">Modifiche pronte da registrare</strong>
          <p style="color: #71717a; font-size: 0.78rem; margin: 0;">Salva i parametri direttamente nel database Cloudflare D1.</p>
        </div>
        <button type="submit" class="save-btn">
          Salva Impostazioni Brand & Macro-Aree
        </button>
      </div>

    </form>
  </div>

  <!-- MODALE SELETTORE ICONE ARCHIVIO COMPLETO -->
  <div id="iconModal" class="icon-modal-backdrop" onclick="handleBackdropClick(event)">
    <div class="icon-modal" onclick="event.stopPropagation()">
      <div class="icon-modal-header">
        <div>
          <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700; color: #ffffff;">Archivio Icone Ufficiali</h3>
          <p style="margin: 0; font-size: 0.8rem; color: #71717a;">Seleziona l'icona adatta alla Macro-Area.</p>
        </div>
        <button type="button" onclick="closeIconPicker()" style="background: none; border: none; color: #a1a1aa; font-size: 1.5rem; cursor: pointer;">&times;</button>
      </div>
      <div class="icon-modal-body">
        <input type="text" id="iconSearchInput" class="icon-search-bar" placeholder="🔍 Cerca icona per nome (es. soci, teatro, calendario, cassa...)" oninput="filterModalIcons()" />
        <div id="iconGridContainer" class="icon-grid"></div>
      </div>
    </div>
  </div>

  <script>
    var currentTargetAreaKey = null;
    var iconDb = ${JSON.stringify(iconCatalog)};

    function resolveDriveUrl(url) {
      if (!url) return '';
      url = url.trim();
      var m = url.match(/\\/file\\/d\\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/) || url.match(/googleusercontent\\.com\\/d\\/([a-zA-Z0-9_-]+)/);
      if (m && m[1]) {
        return 'https://lh3.googleusercontent.com/d/' + m[1];
      }
      return url;
    }

    function updateLogoSrc(val) {
      var resolved = resolveDriveUrl(val);
      var imgDark = document.getElementById('preview_logo_dark');
      var imgLight = document.getElementById('preview_logo_light');
      if (imgDark) imgDark.src = resolved;
      if (imgLight) imgLight.src = resolved;
    }

    function updateLogoControls() {
      var sizeRange = document.getElementById('logo_size_range');
      var zoomRange = document.getElementById('logo_zoom_range');
      var sizeLabel = document.getElementById('logo_size_label');
      var zoomLabel = document.getElementById('logo_zoom_label');
      var imgDark = document.getElementById('preview_logo_dark');
      var imgLight = document.getElementById('preview_logo_light');

      var size = sizeRange ? sizeRange.value : "80";
      var zoom = zoomRange ? zoomRange.value : "100";

      if (sizeLabel) sizeLabel.innerText = size + 'px';
      if (zoomLabel) zoomLabel.innerText = zoom + '%';

      var scaleFactor = parseInt(zoom, 10) / 100;
      if (imgDark) {
        imgDark.style.maxHeight = size + 'px';
        imgDark.style.transform = 'scale(' + scaleFactor + ')';
      }
      if (imgLight) {
        imgLight.style.maxHeight = size + 'px';
        imgLight.style.transform = 'scale(' + scaleFactor + ')';
      }
    }

    function syncColor(type, val) {
      var hex = document.getElementById('hex_' + type);
      if (hex) hex.value = val.toUpperCase();
      applyTypographyPreview();
    }

    function syncHex(type, val) {
      if (!val.startsWith('#')) val = '#' + val;
      var picker = document.getElementById('picker_' + type);
      if (picker && val.length === 7) {
        picker.value = val;
        applyTypographyPreview();
      }
    }

    function applyTypographyPreview() {
      var pTxt = document.getElementById('hex_txt_primario');
      var sTxt = document.getElementById('hex_txt_secondario');
      var elP = document.getElementById('prev_txt_primario');
      var elS = document.getElementById('prev_txt_secondario');
      if (elP && pTxt) elP.style.color = pTxt.value;
      if (elS && sTxt) elS.style.color = sTxt.value;
    }

    function updateAreaName(areaKey, val) {
      var badgeText = document.getElementById('badge_text_' + areaKey);
      if (badgeText) badgeText.innerText = val || 'Macro-Area';
    }

    function syncAreaColor(areaKey, val) {
      var hex = document.getElementById('hex_' + areaKey);
      if (hex) hex.value = val.toUpperCase();
      var badge = document.getElementById('badge_prev_' + areaKey);
      if (badge) badge.style.backgroundColor = val;
    }

    function syncAreaHex(areaKey, val) {
      if (!val.startsWith('#')) val = '#' + val;
      var picker = document.getElementById('picker_' + areaKey);
      if (picker && val.length === 7) {
        picker.value = val;
        var badge = document.getElementById('badge_prev_' + areaKey);
        if (badge) badge.style.backgroundColor = val;
      }
    }

    function openIconPicker(areaKey) {
      currentTargetAreaKey = areaKey;
      var modal = document.getElementById('iconModal');
      var input = document.getElementById('iconSearchInput');
      if (modal) modal.style.display = 'flex';
      if (input) {
        input.value = '';
        input.focus();
      }
      renderModalIcons(iconDb);
    }

    function closeIconPicker() {
      var modal = document.getElementById('iconModal');
      if (modal) modal.style.display = 'none';
      currentTargetAreaKey = null;
    }

    function handleBackdropClick(e) {
      closeIconPicker();
    }

    function renderModalIcons(list) {
      var container = document.getElementById('iconGridContainer');
      if (!container) return;
      container.innerHTML = '';
      if (!list || list.length === 0) {
        container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: #71717a; padding: 2rem;">Nessuna icona trovata</div>';
        return;
      }

      list.forEach(function(item) {
        var card = document.createElement('div');
        card.className = 'icon-choice-card';
        card.innerHTML = item.svg + '<span>' + item.name + '</span>';
        card.onclick = function() {
          selectIcon(item.id);
        };
        container.appendChild(card);
      });
    }

    function filterModalIcons() {
      var query = (document.getElementById('iconSearchInput').value || '').toLowerCase();
      var filtered = iconDb.filter(function(it) {
        return it.name.toLowerCase().indexOf(query) !== -1 || it.id.toLowerCase().indexOf(query) !== -1;
      });
      renderModalIcons(filtered);
    }

    function selectIcon(iconId) {
      if (!currentTargetAreaKey) return;
      var item = iconDb.find(function(it) { return it.id === iconId; });
      if (!item) return;

      var hiddenInput = document.getElementById('input_icon_' + currentTargetAreaKey);
      if (hiddenInput) hiddenInput.value = item.id;

      var badgeIcon = document.getElementById('badge_icon_' + currentTargetAreaKey);
      if (badgeIcon) badgeIcon.innerHTML = item.svg;

      closeIconPicker();
    }
  </script>
  `;
}
