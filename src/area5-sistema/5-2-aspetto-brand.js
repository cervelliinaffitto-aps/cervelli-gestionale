// src/area5-sistema/5-2-aspetto-brand.js
// Sezione 5.2: Aspetto, Colori Macro-Aree, Icone Dedicate & Regolazione Logo con Zoom (Bibbia v2.4)

export function renderAspettoBrandView(settings = {}, messaggi = {}) {
  function cleanDriveUrl(url) {
    if (!url) return '';
    url = url.trim();
    if (url.indexOf('/file/d/') !== -1) {
      var parts = url.split('/file/d/')[1].split('/')[0].split('?')[0];
      if (parts) return 'https://lh3.googleusercontent.com/d/' + parts;
    }
    if (url.indexOf('id=') !== -1) {
      var idp = url.split('id=')[1].split('&')[0];
      if (idp) return 'https://lh3.googleusercontent.com/d/' + idp;
    }
    if (url.indexOf('googleusercontent.com/d/') !== -1) {
      var gp = url.split('googleusercontent.com/d/')[1].split('/')[0].split('?')[0];
      if (gp) return 'https://lh3.googleusercontent.com/d/' + gp;
    }
    return url;
  }

  const s = {
    nome_aps: settings.nome_aps || "Cervelli in Affitto APS",
    payoff_aps: settings.payoff_aps || "Compagnia Teatrale & APS",
    email_contatto: settings.email_contatto || "info@cervelliinaffitto-aps.it",
    dominio_ufficiale: settings.dominio_ufficiale || "cervelliinaffitto-aps.it",
    telefono_aps: settings.telefono_aps || "",
    logo_url: cleanDriveUrl(settings.logo_url || "https://lh3.googleusercontent.com/d/1h-xfyBoxK5TuAsx-FamJIXf3nFh7FVoO"),
    logo_negativo_url: cleanDriveUrl(settings.logo_negativo_url || settings.logo_url || "https://lh3.googleusercontent.com/d/1h-xfyBoxK5TuAsx-FamJIXf3nFh7FVoO"),
    logo_size: settings.logo_size || "80",
    logo_zoom: settings.logo_zoom || "115",

    // Nomi personalizzati delle 5 Macro-Aree
    nome_area_1: settings.nome_area_1 || "Vita Associativa & Soci",
    nome_area_2: settings.nome_area_2 || "Corsi & Laboratori",
    nome_area_3: settings.nome_area_3 || "Teatro, Eventi & Casse",
    nome_area_4: settings.nome_area_4 || "Builder & Contenuti",
    nome_area_5: settings.nome_area_5 || "Amministrazione & Sistema",

    // Colori delle 5 Macro-Aree
    colore_area_1: settings.colore_area_1 || "#1E40AF",
    colore_area_2: settings.colore_area_2 || "#15803D",
    colore_area_3: settings.colore_area_3 || "#881337",
    colore_area_4: settings.colore_area_4 || "#6B21A8",
    colore_area_5: settings.colore_area_5 || "#334155",

    // Icone delle 5 Macro-Aree
    icona_area_1: settings.icona_area_1 || "users",
    icona_area_2: settings.icona_area_2 || "calendar",
    icona_area_3: settings.icona_area_3 || "masks",
    icona_area_4: settings.icona_area_4 || "palette",
    icona_area_5: settings.icona_area_5 || "settings",

    // Social e Note legali
    social_facebook: settings.social_facebook || "",
    social_instagram: settings.social_instagram || "",
    social_youtube: settings.social_youtube || "",
    social_whatsapp: settings.social_whatsapp || "",
    note_legali_footer: settings.note_legali_footer || "Cervelli in Affitto APS — C.F. 92055650529 — Affiliata UILT"
  };

  const areas = [
    { num: '1', key: 'area_1', defaultName: 'Vita Associativa & Soci', tag: 'Soci & Quote' },
    { num: '2', key: 'area_2', defaultName: 'Corsi & Laboratori', tag: 'Laboratori' },
    { num: '3', key: 'area_3', defaultName: 'Teatro, Eventi & Casse', tag: 'Spettacoli & Casse' },
    { num: '4', key: 'area_4', defaultName: 'Builder & Contenuti', tag: 'Form & Template' },
    { num: '5', key: 'area_5', defaultName: 'Amministrazione & Sistema', tag: 'Sistema & Ruoli' }
  ];

  return `
  <style>
    .brand-container {
      max-width: 1100px;
      margin: 0 auto;
      padding-bottom: 3.5rem;
    }
    .brand-header {
      background: linear-gradient(135deg, ${s.colore_area_5}40 0%, #18181b 100%);
      border: 1px solid ${s.colore_area_5}60;
      border-left: 5px solid ${s.colore_area_5};
      border-radius: 12px;
      padding: 1.5rem 1.75rem;
      margin-bottom: 2rem;
    }
    .brand-header h1 {
      margin: 0.35rem 0 0.35rem 0;
      font-size: 1.45rem;
      color: #ffffff;
      font-weight: 700;
    }
    .brand-header p {
      margin: 0;
      color: #a1a1aa;
      font-size: 0.88rem;
      line-height: 1.4;
    }
    .brand-card {
      background: #18181b;
      border: 1px solid #27272a;
      border-radius: 12px;
      padding: 1.5rem 1.75rem;
      margin-bottom: 1.75rem;
    }
    .brand-card-title {
      font-size: 1.15rem;
      font-weight: 700;
      color: #ffffff;
      margin: 0 0 0.5rem 0;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-card-subtitle {
      font-size: 0.82rem;
      color: #a1a1aa;
      margin: 0 0 1.25rem 0;
    }
    .form-grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.25rem;
    }
    @media (max-width: 768px) {
      .form-grid-2 { grid-template-columns: 1fr; }
    }
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }
    .form-label {
      font-size: 0.82rem;
      font-weight: 600;
      color: #e4e4e7;
    }
    .form-hint {
      font-size: 0.72rem;
      color: #71717a;
    }
    .form-input {
      background: #09090b;
      border: 1px solid #3f3f46;
      border-radius: 6px;
      color: #ffffff;
      padding: 0.6rem 0.8rem;
      font-size: 0.88rem;
      outline: none;
      transition: border-color 0.15s ease;
    }
    .form-input:focus {
      border-color: #D98295;
    }
    .logo-previews-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.25rem;
      margin-top: 1.25rem;
    }
    @media (max-width: 768px) {
      .logo-previews-grid { grid-template-columns: 1fr; }
    }
    .logo-preview-box {
      border-radius: 8px;
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      min-height: 180px;
      position: relative;
    }
    .logo-box-dark {
      background: #09090b;
      border: 1px solid #27272a;
    }
    .logo-box-light {
      background: #f4f4f5;
      border: 1px solid #e4e4e7;
    }
    .logo-box-label {
      position: absolute;
      top: 8px;
      left: 10px;
      font-size: 0.68rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #71717a;
    }
    .logo-img-wrapper {
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      margin: 10px auto 0 auto;
      border-radius: 4px;
    }
    .logo-preview-img {
      max-height: 100%;
      width: auto;
      object-fit: contain;
      transform-origin: center center;
      transition: transform 0.15s ease, height 0.15s ease;
    }
    .macro-area-config-card {
      background: #09090b;
      border: 1px solid #27272a;
      border-radius: 8px;
      padding: 1.25rem;
      margin-bottom: 1rem;
    }
    .macro-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 1rem;
      padding-bottom: 0.75rem;
      border-bottom: 1px solid #1f1f23;
    }
    .macro-card-badge {
      display: inline-flex;
      align-items: center;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 0.78rem;
      font-weight: 700;
      color: #ffffff;
      box-shadow: 0 1px 3px rgba(0,0,0,0.3);
      transition: background 0.15s ease;
    }
    .macro-fields-row {
      display: grid;
      grid-template-columns: 2fr 1fr 1fr;
      gap: 1rem;
      align-items: flex-end;
    }
    @media (max-width: 900px) {
      .macro-fields-row { grid-template-columns: 1fr; }
    }
    .color-picker-box {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .color-swatch-input {
      -webkit-appearance: none;
      border: none;
      width: 38px;
      height: 38px;
      border-radius: 6px;
      cursor: pointer;
      background: none;
      padding: 0;
    }
    .color-swatch-input::-webkit-color-swatch-wrapper { padding: 0; }
    .color-swatch-input::-webkit-color-swatch {
      border: 1px solid #3f3f46;
      border-radius: 6px;
    }
    .hex-text-input {
      background: #18181b;
      border: 1px solid #3f3f46;
      border-radius: 6px;
      color: #ffffff;
      padding: 0.55rem 0.6rem;
      font-size: 0.82rem;
      font-family: monospace;
      width: 85px;
      text-transform: uppercase;
      text-align: center;
    }
    .icon-selector-btn {
      background: #18181b;
      border: 1px solid #3f3f46;
      border-radius: 6px;
      color: #ffffff;
      padding: 0.55rem 0.75rem;
      font-size: 0.82rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      cursor: pointer;
      transition: all 0.15s ease;
      width: 100%;
    }
    .icon-selector-btn:hover {
      border-color: #D98295;
      background: #27272a;
    }
    .live-palette-preview {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 8px;
      margin-top: 1.5rem;
      border-radius: 8px;
      overflow: hidden;
      padding: 4px;
      background: #09090b;
      border: 1px solid #27272a;
    }
    @media (max-width: 768px) {
      .live-palette-preview { grid-template-columns: 1fr; }
    }
    .palette-stripe {
      padding: 10px 8px;
      text-align: center;
      font-size: 0.75rem;
      font-weight: 700;
      color: #ffffff;
      border-radius: 6px;
      box-shadow: 0 1px 2px rgba(0,0,0,0.2);
      transition: background 0.15s ease;
    }
    .icon-modal-backdrop {
      display: none;
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(0,0,0,0.8);
      backdrop-filter: blur(4px);
      z-index: 9999;
      align-items: center;
      justify-content: center;
      padding: 1rem;
    }
    .icon-modal-box {
      background: #18181b;
      border: 1px solid #3f3f46;
      border-radius: 12px;
      width: 100%;
      max-width: 650px;
      max-height: 85vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5);
    }
    .icon-modal-header {
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid #27272a;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .icon-modal-body {
      padding: 1.25rem 1.5rem;
      overflow-y: auto;
    }
    .icon-modal-search {
      width: 100%;
      background: #09090b;
      border: 1px solid #3f3f46;
      border-radius: 6px;
      padding: 0.65rem 0.85rem;
      color: #ffffff;
      font-size: 0.88rem;
      margin-bottom: 1.25rem;
      outline: none;
    }
    .icon-modal-search:focus {
      border-color: #D98295;
    }
    .icon-modal-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
      gap: 10px;
    }
    .icon-picker-card {
      background: #09090b;
      border: 1px solid #27272a;
      border-radius: 8px;
      padding: 12px 8px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      gap: 8px;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .icon-picker-card:hover {
      border-color: #D98295;
      background: #27272a;
      transform: translateY(-2px);
    }
    .icon-card-name {
      font-size: 0.72rem;
      color: #e4e4e7;
      font-weight: 500;
    }
  </style>

  <div class="brand-container">
    <div class="brand-header">
      <span style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; color: #a1a1aa;">
        Sezione 5.2 • Amministrazione & Sistema
      </span>
      <h1>Aspetto, Colori Macro-Aree & Brand</h1>
      <p>Configura l'identità istituzionale di Cervelli in Affitto APS, personalizza i loghi, imposta i colori esadecimali delle 5 Macro-Aree e assegna le icone dedicate con anteprima in tempo reale.</p>
    </div>

    ${messaggi.successo ? `
      <div style="background: rgba(22, 101, 52, 0.25); border: 1px solid #16a34a; border-radius: 8px; padding: 12px 16px; margin-bottom: 1.5rem; display: flex; align-items: center; gap: 10px; color: #86efac; font-size: 0.88rem;">
        <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        <strong>Impostazioni salvate con successo nel database D1!</strong> Le modifiche ai colori, ai nomi e al logo sono immediatamente attive nella sidebar e nel gestionale.
      </div>` : ''}

    <form method="POST" action="/admin/config/aspetto">

      <!-- BLOCCO 1: IDENTITÀ ISTITUZIONALE -->
      <div class="brand-card">
        <h2 class="brand-card-title">
          <svg width="20" height="20" fill="none" stroke="${s.colore_area_5}" stroke-width="2" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          1. Dati Istituzionali dell'Associazione
        </h2>
        <p class="brand-card-subtitle">Intestazioni usate nei verbali, nelle email inviate ai soci e nel portale pubblico.</p>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="nome_aps">Nome Ufficiale APS</label>
            <input type="text" id="nome_aps" name="nome_aps" class="form-input" value="${s.nome_aps}" oninput="updateLiveText()" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="payoff_aps">Payoff / Sottotitolo Istituzionale</label>
            <input type="text" id="payoff_aps" name="payoff_aps" class="form-input" value="${s.payoff_aps}" oninput="updateLiveText()" />
          </div>

          <div class="form-group">
            <label class="form-label" for="email_contatto">Email di Contatto Ufficiale</label>
            <input type="email" id="email_contatto" name="email_contatto" class="form-input" value="${s.email_contatto}" required />
          </div>

          <div class="form-group">
            <label class="form-label" for="dominio_ufficiale">Dominio Ufficiale (Web & Email)</label>
            <input type="text" id="dominio_ufficiale" name="dominio_ufficiale" class="form-input" value="${s.dominio_ufficiale}" required />
          </div>
        </div>
      </div>

      <!-- BLOCCO 2: LOGHI & CONTROLLI DIMENSIONE E ZOOM -->
      <div class="brand-card">
        <h2 class="brand-card-title">
          <svg width="20" height="20" fill="none" stroke="${s.colore_area_5}" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          2. Loghi Ufficiali, Altezza & Zoom Ingrandimento
        </h2>
        <p class="brand-card-subtitle">Incolla direttamente i link alle immagini (anche link di condivisione Google Drive: il sistema li converte in automatico).</p>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="logo_negativo_url">Logo per Sfondi Scuri (Sidebar & Topbar)</label>
            <input type="text" id="logo_negativo_url" name="logo_negativo_url" class="form-input" value="${s.logo_negativo_url}" oninput="onLogoUrlInput('dark', this.value)" placeholder="https://..." />
            <span class="form-hint">Ideale per la barra laterale nera del gestionale.</span>
          </div>

          <div class="form-group">
            <label class="form-label" for="logo_url">Logo Standard per Sfondi Chiari (Moduli & Ricevute)</label>
            <input type="text" id="logo_url" name="logo_url" class="form-input" value="${s.logo_url}" oninput="onLogoUrlInput('light', this.value)" placeholder="https://..." />
            <span class="form-hint">Usato nei PDF stampabili, libro soci e ricevute.</span>
          </div>
        </div>

        <!-- Slider 1: Altezza Box -->
        <div class="form-group" style="margin-top: 1.25rem;">
          <label class="form-label" style="display: flex; justify-content: space-between;">
            <span>Altezza Spazio Logo nella Barra</span>
            <span id="val_logo_size" style="color: #D98295; font-weight: 700;">${s.logo_size}px</span>
          </label>
          <input type="range" id="logo_size" name="logo_size" min="40" max="140" step="5" value="${s.logo_size}" oninput="onHeightChange(this.value)" />
          <span class="form-hint">Regola l'altezza in pixel occupata dal logo nella barra laterale.</span>
        </div>

        <!-- Slider 2: Zoom / Scala Immagine -->
        <div class="form-group" style="margin-top: 1rem;">
          <label class="form-label" style="display: flex; justify-content: space-between;">
            <span>Zoom Ingrandimento Immagine (elimina lo spazio vuoto trasparente)</span>
            <span id="val_logo_zoom" style="color: #D98295; font-weight: 700;">${s.logo_zoom}%</span>
          </label>
          <input type="range" id="logo_zoom" name="logo_zoom" min="80" max="220" step="5" value="${s.logo_zoom}" oninput="onZoomChange(this.value)" />
          <span class="form-hint">Se il logo ha margini vuoti trasparenti attorno, aumenta questo zoom per ingrandire il cervello al centro.</span>
        </div>

        <!-- Anteprime Live dei due loghi -->
        <div class="logo-previews-grid">
          <div class="logo-preview-box logo-box-dark">
            <div class="logo-img-wrapper" id="wrapperDark" style="height: ${s.logo_size}px;">
              <img src="${s.logo_negativo_url}" alt="Anteprima Logo Scuro" class="logo-preview-img" id="imgPreviewDark" style="transform: scale(${parseInt(s.logo_zoom, 10)/100});" />
            </div>
            <div id="liveSidebarName" style="font-size: 0.88rem; font-weight: 700; color: #fff; margin-top: 12px;">${s.nome_aps}</div>
            <div id="liveSidebarPayoff" style="font-size: 0.72rem; color: #94a3b8;">${s.payoff_aps}</div>
            <span class="logo-box-label">Anteprima Reale Barra Laterale (Sfondo Scuro)</span>
          </div>

          <div class="logo-preview-box logo-box-light">
            <div class="logo-img-wrapper" id="wrapperLight" style="height: ${s.logo_size}px;">
              <img src="${s.logo_url}" alt="Anteprima Logo Chiaro" class="logo-preview-img" id="imgPreviewLight" style="transform: scale(${parseInt(s.logo_zoom, 10)/100});" />
            </div>
            <div id="liveDocName" style="font-size: 0.88rem; font-weight: 700; color: #18181b; margin-top: 12px;">${s.nome_aps}</div>
            <span class="logo-box-label" style="color: #52525b;">Anteprima Moduli & Ricevute (Sfondo Chiaro)</span>
          </div>
        </div>
      </div>

      <!-- BLOCCO 3: PERSONALIZZAZIONE DELLE 5 MACRO-AREE -->
      <div class="brand-card">
        <h2 class="brand-card-title">
          <svg width="20" height="20" fill="none" stroke="${s.colore_area_5}" stroke-width="2" viewBox="0 0 24 24"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>
          3. Personalizzazione delle 5 Macro-Aree (Nomi, Colori & Icone Dedicate)
        </h2>
        <p class="brand-card-subtitle">Puoi rinominare liberamente ogni macro-area, sceglierne il colore tematico e selezionare la sua icona dal catalogo.</p>

        ${areas.map(a => {
          const areaName = s['nome_' + a.key] || a.defaultName;
          const areaColor = s['colore_' + a.key] || '#1E40AF';
          const areaIcon = s['icona_' + a.key] || 'settings';

          return `
          <div class="macro-area-config-card" id="card_area_${a.num}">
            <div class="macro-card-top">
              <span class="macro-card-badge" id="badge_area_${a.num}" style="background: ${areaColor};">
                Macro-Area ${a.num} • ${a.tag}
              </span>
              <span style="font-size: 0.75rem; color: #a1a1aa;">Sezioni ${a.num}.1 &rarr; ${a.num}.5</span>
            </div>

            <div class="macro-fields-row">
              <div class="form-group">
                <label class="form-label" for="nome_${a.key}">Nome / Titolo Macro-Area</label>
                <input type="text" id="nome_${a.key}" name="nome_${a.key}" class="form-input" value="${areaName}" oninput="updateStripeName('${a.num}', this.value)" required />
              </div>

              <div class="form-group">
                <label class="form-label">Colore Tematico</label>
                <div class="color-picker-box">
                  <input type="color" class="color-swatch-input" id="cp_area_${a.num}" value="${areaColor}" oninput="syncColor('${a.num}', this.value)" />
                  <input type="text" class="hex-text-input" name="colore_${a.key}" id="hex_area_${a.num}" value="${areaColor}" maxlength="7" oninput="syncColor('${a.num}', this.value)" />
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Icona Assegnata</label>
                <input type="hidden" name="icona_${a.key}" id="input_icon_${a.key}" value="${areaIcon}" />
                <button type="button" class="icon-selector-btn" onclick="openIconPicker('${a.num}', '${a.key}')">
                  <div style="display: flex; align-items: center; gap: 8px;">
                    <span id="preview_icon_badge_${a.key}" style="color: ${areaColor}; display: flex; align-items: center;"></span>
                    <span id="label_icon_${a.key}" style="font-weight: 600;">${areaIcon}</span>
                  </div>
                  <span style="font-size: 0.75rem; color: #D98295;">Cambia &rarr;</span>
                </button>
              </div>
            </div>
          </div>`;
        }).join('')}

        <div class="live-palette-preview">
          <div class="palette-stripe" id="stripe_1" style="background: ${s.colore_area_1};">1. ${s.nome_area_1}</div>
          <div class="palette-stripe" id="stripe_2" style="background: ${s.colore_area_2};">2. ${s.nome_area_2}</div>
          <div class="palette-stripe" id="stripe_3" style="background: ${s.colore_area_3};">3. ${s.nome_area_3}</div>
          <div class="palette-stripe" id="stripe_4" style="background: ${s.colore_area_4};">4. ${s.nome_area_4}</div>
          <div class="palette-stripe" id="stripe_5" style="background: ${s.colore_area_5};">5. ${s.nome_area_5}</div>
        </div>
      </div>

      <!-- BLOCCO 4: CANALI SOCIAL & FOOTER -->
      <div class="brand-card">
        <h2 class="brand-card-title">
          <svg width="20" height="20" fill="none" stroke="${s.colore_area_5}" stroke-width="2" viewBox="0 0 24 24"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
          4. Canali Social Ufficiali & Riferimenti di Footer
        </h2>
        <p class="brand-card-subtitle">Link integrati nel portale pubblico, nei template email e nelle ricevute emesse.</p>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="social_facebook">Pagina Facebook</label>
            <input type="url" id="social_facebook" name="social_facebook" class="form-input" placeholder="https://facebook.com/..." value="${s.social_facebook}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="social_instagram">Profilo Instagram</label>
            <input type="url" id="social_instagram" name="social_instagram" class="form-input" placeholder="https://instagram.com/..." value="${s.social_instagram}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="social_youtube">Canale YouTube</label>
            <input type="url" id="social_youtube" name="social_youtube" class="form-input" placeholder="https://youtube.com/..." value="${s.social_youtube}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="social_whatsapp">Canale / Chat WhatsApp Segreteria</label>
            <input type="url" id="social_whatsapp" name="social_whatsapp" class="form-input" placeholder="https://wa.me/..." value="${s.social_whatsapp}" />
          </div>
        </div>

        <div class="form-group" style="margin-top: 1.25rem;">
          <label class="form-label" for="note_legali_footer">Note Legali & Fiscali nel Footer</label>
          <input type="text" id="note_legali_footer" name="note_legali_footer" class="form-input" value="${s.note_legali_footer}" />
        </div>
      </div>

      <!-- PULSANTE SALVATAGGIO FISSO -->
      <div style="position: sticky; bottom: 20px; background: rgba(24,24,27,0.95); backdrop-filter: blur(8px); border: 1px solid #3f3f46; border-radius: 10px; padding: 1rem 1.5rem; display: flex; align-items: center; justify-content: space-between; z-index: 50; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
        <div>
          <span style="font-size: 0.88rem; color: #ffffff; font-weight: 600;">Salvataggio Configurazione</span>
          <p style="margin: 0; font-size: 0.75rem; color: #a1a1aa;">Applica i nuovi colori, icone, nomi e regolazioni del logo.</p>
        </div>
        <button type="submit" style="background: #D98295; color: #18181b; font-weight: 700; border: none; padding: 10px 24px; border-radius: 6px; font-size: 0.9rem; cursor: pointer; display: flex; align-items: center; gap: 8px;">
          <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
          Salva Impostazioni Brand & Macro-Aree
        </button>
      </div>

    </form>
  </div>

  <!-- MODAL SELEZIONE ICONA PER SINGOLA MACRO-AREA -->
  <div class="icon-modal-backdrop" id="iconPickerModal">
    <div class="icon-modal-box">
      <div class="icon-modal-header">
        <div>
          <h3 style="margin: 0; color: #ffffff; font-size: 1.1rem;" id="modalTargetTitle">Seleziona Icona per Macro-Area</h3>
          <span style="font-size: 0.75rem; color: #a1a1aa;">Clicca su un'icona per assegnarla a questa sezione</span>
        </div>
        <button type="button" onclick="closeIconPicker()" style="background: none; border: none; color: #71717a; font-size: 1.5rem; cursor: pointer;">&times;</button>
      </div>
      <div class="icon-modal-body">
        <input type="text" class="icon-modal-search" id="modalSearchInput" placeholder="Cerca icona (es. maschera, teatro, cassa, soci, calendario, stella...)" oninput="filterModalIcons(this.value)" />
        <div class="icon-modal-grid" id="modalIconGrid"></div>
      </div>
    </div>
  </div>

  <script>
    var ICONS_CATALOG = [
      { id: 'masks', tags: 'teatro maschera maschere recitazione scena', name: 'Maschere Teatrali', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M2 12c0 5 4 9 9 9s9-4 9-9-4-9-9-9-9 4-9 9z\"/><path d=\"M8 11v.01M14 11v.01M8 16c1.5-1 4.5-1 6 0\"/></svg>' },
      { id: 'theater', tags: 'spettacolo pellicola palcoscenico replica', name: 'Palcoscenico Teatrale', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><rect x=\"2\" y=\"2\" width=\"20\" height=\"20\" rx=\"2.18\"/><line x1=\"7\" y1=\"2\" x2=\"7\" y2=\"22\"/><line x1=\"17\" y1=\"2\" x2=\"17\" y2=\"22\"/><line x1=\"2\" y1=\"12\" x2=\"22\" y2=\"12\"/><line x1=\"2\" y1=\"7\" x2=\"7\" y2=\"7\"/><line x1=\"2\" y1=\"17\" x2=\"7\" y2=\"17\"/><line x1=\"17\" y1=\"17\" x2=\"22\" y2=\"17\"/><line x1=\"17\" y1=\"7\" x2=\"22\" y2=\"7\"/></svg>' },
      { id: 'ticket', tags: 'biglietto botteghino ingresso cassa teatro prenotazione', name: 'Biglietto Teatrale', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M2 9a3 3 0 010 6v3a2 2 0 002 2h16a2 2 0 002-2v-3a3 3 0 010-6V6a2 2 0 00-2-2H4a2 2 0 00-2 2z\"/><line x1=\"13\" y1=\"3\" x2=\"13\" y2=\"21\" stroke-dasharray=\"2 2\"/></svg>' },
      { id: 'cash', tags: 'cassa contanti soldi pagamenti botteghino incasso', name: 'Cassa & Soldi', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><rect x=\"2\" y=\"6\" width=\"20\" height=\"12\" rx=\"2\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/><path d=\"M6 12h.01M18 12h.01\"/></svg>' },
      { id: 'users', tags: 'soci allievi assemblea persone gruppo minori', name: 'Gruppo Soci', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M23 21v-2a4 4 0 00-3-3.87\"/><path d=\"M16 3.13a4 4 0 010 7.75\"/></svg>' },
      { id: 'user-plus', tags: 'socio iscrizione domanda nuovo utente', name: 'Nuovo Socio', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2\"/><circle cx=\"8.5\" cy=\"7\" r=\"4\"/><line x1=\"20\" y1=\"8\" x2=\"20\" y2=\"14\"/><line x1=\"23\" y1=\"11\" x2=\"17\" y2=\"11\"/></svg>' },
      { id: 'calendar', tags: 'calendario date orario appuntamenti corsi', name: 'Corsi & Calendario', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\"/><line x1=\"16\" y1=\"2\" x2=\"16\" y2=\"6\"/><line x1=\"8\" y1=\"2\" x2=\"8\" y2=\"6\"/><line x1=\"3\" y1=\"10\" x2=\"21\" y2=\"10\"/></svg>' },
      { id: 'academic', tags: 'scuola corso laboratorio allievi bambini docenti', name: 'Laboratorio Corsi', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M22 10v6M2 10l10-5 10 5-10 5z\"/><path d=\"M6 12v5c3 3 9 3 12 0v-5\"/></svg>' },
      { id: 'palette', tags: 'builder tema palette colori aspetto design', name: 'Builder & Tavolozza', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><circle cx=\"13.5\" cy=\"6.5\" r=\".5\"/><circle cx=\"17.5\" cy=\"10.5\" r=\".5\"/><circle cx=\"8.5\" cy=\"7.5\" r=\".5\"/><circle cx=\"6.5\" cy=\"12.5\" r=\".5\"/><path d=\"M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 011.668-1.668h1.996c3.051 0 5.563-2.512 5.563-5.563C22 6.5 17.5 2 12 2z\"/></svg>' },
      { id: 'form', tags: 'form modulo iscrizione builder campi', name: 'Modulo Form Builder', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M7 8h10M7 12h10M7 16h6\"/></svg>' },
      { id: 'settings', tags: 'sistema configurazione impostazioni ingranaggio admin', name: 'Sistema & Setup', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z\"/></svg>' },
      { id: 'shield', tags: 'sicurezza ruoli operatori permessi rbac admin', name: 'Sicurezza & Ruoli', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z\"/></svg>' },
      { id: 'book-open', tags: 'libro soci registro archivio verbale statuto', name: 'Libro Soci', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z\"/><path d=\"M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z\"/></svg>' },
      { id: 'utensils', tags: 'cena delitto tavoli ristorante cibo evento', name: 'Cena con Delitto', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M18 2v20M21 15V2a5 5 0 00-5 5v3a2 2 0 002 2h3zM3 2v7c0 1.1.9 2 2 2h2a2 2 0 002-2V2M5 11v11\"/></svg>' },
      { id: 'credit-card', tags: 'pos carta credito bonifico satispay pagamento', name: 'POS & Carte', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><rect x=\"1\" y=\"4\" width=\"22\" height=\"16\" rx=\"2\"/><line x1=\"1\" y1=\"10\" x2=\"23\" y2=\"10\"/></svg>' },
      { id: 'id-card', tags: 'tessera uilt socio qr codice badge', name: 'Tessera APS / UILT', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><rect x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"2\"/><circle cx=\"8\" cy=\"11\" r=\"3\"/><path d=\"M14 9h4M14 13h4M5 18a4 4 0 016 0\"/></svg>' },
      { id: 'mail', tags: 'email resend notifica messaggio template', name: 'Template Email', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z\"/><polyline points=\"22,6 12,13 2,6\"/></svg>' },
      { id: 'receipt', tags: 'ricevuta quietanza fiscale cassa contabilità', name: 'Ricevuta Fiscale', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1z\"/><line x1=\"8\" y1=\"6\" x2=\"16\" y2=\"6\"/><line x1=\"8\" y1=\"10\" x2=\"16\" y2=\"10\"/></svg>' },
      { id: 'lock', tags: 'privacy gdpr sicurezza lucchetto consensi tutela', name: 'Privacy GDPR', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><rect x=\"3\" y=\"11\" width=\"18\" height=\"11\" rx=\"2\"/><path d=\"M7 11V7a5 5 0 0110 0v4\"/></svg>' },
      { id: 'heart', tags: 'volontari aps promozione sociale solidarietà cuore', name: 'Volontari & Cuore', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z\"/></svg>' },
      { id: 'star', tags: 'evidenza preferito recensione primo piano stella', name: 'Stella & Evidenza', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><polygon points=\"12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2\"/></svg>' }
    ];

    function getIconObj(id) {
      for (var i = 0; i < ICONS_CATALOG.length; i++) {
        if (ICONS_CATALOG[i].id === id) return ICONS_CATALOG[i];
      }
      return ICONS_CATALOG[10];
    }

    // Inizializza i badge delle icone
    ['area_1', 'area_2', 'area_3', 'area_4', 'area_5'].forEach(function(key) {
      var inputEl = document.getElementById('input_icon_' + key);
      if (inputEl) {
        var obj = getIconObj(inputEl.value);
        var badge = document.getElementById('preview_icon_badge_' + key);
        if (badge && obj) badge.innerHTML = obj.svg;
      }
    });

    function cleanDriveUrl(url) {
      if (!url) return '';
      url = url.trim();
      if (url.indexOf('/file/d/') !== -1) {
        var parts = url.split('/file/d/')[1].split('/')[0].split('?')[0];
        if (parts) return 'https://lh3.googleusercontent.com/d/' + parts;
      }
      if (url.indexOf('id=') !== -1) {
        var idp = url.split('id=')[1].split('&')[0];
        if (idp) return 'https://lh3.googleusercontent.com/d/' + idp;
      }
      if (url.indexOf('googleusercontent.com/d/') !== -1) {
        var gp = url.split('googleusercontent.com/d/')[1].split('/')[0].split('?')[0];
        if (gp) return 'https://lh3.googleusercontent.com/d/' + gp;
      }
      return url;
    }

    function onLogoUrlInput(type, val) {
      var direct = cleanDriveUrl(val);
      if (type === 'light') {
        var el = document.getElementById('imgPreviewLight');
        if (el) el.src = direct;
      } else {
        var el2 = document.getElementById('imgPreviewDark');
        if (el2) el2.src = direct;
      }
    }

    // Slider 1: Altezza dello spazio box
    function onHeightChange(val) {
      var label = document.getElementById('val_logo_size');
      if (label) label.innerText = val + 'px';
      var wDark = document.getElementById('wrapperDark');
      if (wDark) wDark.style.height = val + 'px';
      var wLight = document.getElementById('wrapperLight');
      if (wLight) wLight.style.height = val + 'px';
    }

    // Slider 2: Zoom ingrandimento scala
    function onZoomChange(val) {
      var label = document.getElementById('val_logo_zoom');
      if (label) label.innerText = val + '%';
      var scaleVal = 'scale(' + (parseInt(val, 10) / 100) + ')';
      var imgDark = document.getElementById('imgPreviewDark');
      if (imgDark) imgDark.style.transform = scaleVal;
      var imgLight = document.getElementById('imgPreviewLight');
      if (imgLight) imgLight.style.transform = scaleVal;
    }

    function updateLiveText() {
      var nome = document.getElementById('nome_aps').value || 'Cervelli in Affitto APS';
      var payoff = document.getElementById('payoff_aps').value || '';
      var el1 = document.getElementById('liveSidebarName');
      if (el1) el1.innerText = nome;
      var el2 = document.getElementById('liveSidebarPayoff');
      if (el2) el2.innerText = payoff;
      var el3 = document.getElementById('liveDocName');
      if (el3) el3.innerText = nome;
    }

    function updateStripeName(num, name) {
      var el = document.getElementById('stripe_' + num);
      if (el) el.innerText = num + '. ' + name;
    }

    function syncColor(num, val) {
      if (!val.startsWith('#') && val.length === 6) val = '#' + val;
      var cp = document.getElementById('cp_area_' + num);
      var hex = document.getElementById('hex_area_' + num);
      if (cp) cp.value = val;
      if (hex) hex.value = val;

      var badge = document.getElementById('badge_area_' + num);
      if (badge) badge.style.background = val;

      var iconBadge = document.getElementById('preview_icon_badge_area_' + num);
      if (iconBadge) iconBadge.style.color = val;

      var stripe = document.getElementById('stripe_' + num);
      if (stripe) stripe.style.background = val;
    }

    // Gestione Modal Selettore Icona
    var currentTargetKey = null;

    function openIconPicker(num, key) {
      currentTargetKey = key;
      var nameInput = document.getElementById('nome_' + key);
      var areaName = nameInput ? nameInput.value : '';
      document.getElementById('modalTargetTitle').innerText = 'Seleziona Icona per Macro-Area ' + num + ' (' + areaName + ')';
      document.getElementById('modalSearchInput').value = '';
      renderModalIcons(ICONS_CATALOG);
      document.getElementById('iconPickerModal').style.display = 'flex';
    }

    function closeIconPicker() {
      document.getElementById('iconPickerModal').style.display = 'none';
      currentTargetKey = null;
    }

    // Costruzione nodi DOM pulita e sicura: nessun errore di apici
    function renderModalIcons(list) {
      var grid = document.getElementById('modalIconGrid');
      if (!grid) return;
      grid.innerHTML = '';
      for (var i = 0; i < list.length; i++) {
        (function(it) {
          var card = document.createElement('div');
          card.className = 'icon-picker-card';
          card.onclick = function() {
            assignIconToTarget(it.id, it.name);
          };
          card.innerHTML = '<div style="color: #D98295;">' + it.svg + '</div><span class="icon-card-name">' + it.name + '</span>';
          grid.appendChild(card);
        })(list[i]);
      }
    }

    function filterModalIcons(query) {
      var q = query.toLowerCase().trim();
      if (!q) {
        renderModalIcons(ICONS_CATALOG);
        return;
      }
      var filtered = [];
      for (var i = 0; i < ICONS_CATALOG.length; i++) {
        var it = ICONS_CATALOG[i];
        if (it.tags.indexOf(q) !== -1 || it.name.toLowerCase().indexOf(q) !== -1) {
          filtered.push(it);
        }
      }
      renderModalIcons(filtered);
    }

    function assignIconToTarget(iconId, iconName) {
      if (!currentTargetKey) return;
      var input = document.getElementById('input_icon_' + currentTargetKey);
      if (input) input.value = iconId;
      var label = document.getElementById('label_icon_' + currentTargetKey);
      if (label) label.innerText = iconName;
      var obj = getIconObj(iconId);
      var badge = document.getElementById('preview_icon_badge_' + currentTargetKey);
      if (badge && obj) badge.innerHTML = obj.svg;
      closeIconPicker();
    }
  </script>
  `;
}
