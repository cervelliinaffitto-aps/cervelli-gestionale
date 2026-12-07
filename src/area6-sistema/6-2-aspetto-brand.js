/**
 * Sezione 5.2: Aspetto, Colori Macro-Aree & Brand
 * Bibbia v2.4 - Gestione completa logo, zoom, scala font, colori testi, colori ed icone macro-aree con descrizioni
 * Connesso all'archivio universale Lucide ed Emoji da src/shared/archivio-icone.js
 */

import { ARCHIVIO_ICONE, CATEGORIE_ICONE, getIconSvg } from "../shared/archivio-icone.js";

export function renderAspettoBrandView(settings = {}, messaggi = {}) {
  const s = settings || {};

  const macroAree = [
    { num: 1, key: "area_1", defaultName: "Vita Associativa & Soci", defaultDesc: "Domande ammissione, libro soci, registro volontari, quote e tessere.", defaultColor: "#1E40AF", defaultIcon: "users" },
    { num: 2, key: "area_2", defaultName: "Corsi & Didattica", defaultDesc: "Laboratori teatrali, allievi, registri presenze e docenze.", defaultColor: "#15803D", defaultIcon: "calendar" },
    { num: 3, key: "area_3", defaultName: "Teatro & Spettacoli", defaultDesc: "Spettacoli, cartellone repliche, piantine e botteghino cassa.", defaultColor: "#881337", defaultIcon: "masks" },
    { num: 4, key: "area_4", defaultName: "Gestione Economica & RUNTS", defaultDesc: "Prima nota cassa e banca, bilancio Modello D, fatture SDI/Aruba e archivio bilanci.", defaultColor: "#B45309", defaultIcon: "file-spreadsheet" },
    { num: 5, key: "area_5", defaultName: "Builder & Contenuti", defaultDesc: "Form builder dinamico, template email, grafica tessere e documenti privacy.", defaultColor: "#6B21A8", defaultIcon: "tool" },
    { num: 6, key: "area_6", defaultName: "Amministrazione & Sistema", defaultDesc: "Utenti RBAC, personalizzazione brand 6 aree, backup D1 e log di sistema.", defaultColor: "#334155", defaultIcon: "settings" }
  ];


  const currentSize = s.logo_size || "80";
  const currentZoom = s.logo_zoom || "100";

  // Gestione rigorosa del messaggio di successo (evita di mostrare la scritta booleana "true")
  const testoSuccesso = (typeof messaggi.successo === "string")
    ? messaggi.successo
    : (messaggi.successo ? "Impostazioni grafiche e brand salvate con successo su Cloudflare D1!" : "");

  const categorieHtml = CATEGORIE_ICONE.map(c => `
    <button type="button" class="icon-cat-btn ${c.id === "tutte" ? "active" : ""}" onclick="filterByCategory('${c.id}', this)">
      ${c.label}
    </button>
  `).join("");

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
    .form-input:focus { outline: none; border-color: ${s.colore_primario || "#D98295"}; }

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

    .typography-preview-box {
      background: #0b0c10;
      border: 1px solid #272a37;
      border-radius: 10px;
      padding: 1.25rem;
      margin-top: 1.25rem;
    }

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
      max-width: 680px;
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
      margin-bottom: 1rem;
      box-sizing: border-box;
    }
    .icon-cat-bar {
      display: flex;
      gap: 0.5rem;
      overflow-x: auto;
      padding-bottom: 0.65rem;
      margin-bottom: 1.25rem;
      scrollbar-width: thin;
    }
    .icon-cat-btn {
      background: #0e0f15;
      border: 1px solid #272a37;
      color: #a1a1aa;
      padding: 0.4rem 0.85rem;
      border-radius: 20px;
      font-size: 0.78rem;
      white-space: nowrap;
      cursor: pointer;
      transition: all 0.15s ease;
      font-family: inherit;
    }
    .icon-cat-btn:hover {
      background: #181922;
      color: #ffffff;
      border-color: #3f3f46;
    }
    .icon-cat-btn.active {
      background: ${s.colore_primario || "#D98295"};
      border-color: ${s.colore_primario || "#D98295"};
      color: #121214;
      font-weight: 700;
    }
    .icon-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
      gap: 0.75rem;
      max-height: 400px;
      overflow-y: auto;
      padding-right: 4px;
    }
    .icon-empty-notice {
      grid-column: 1 / -1;
      text-align: center;
      color: #71717a;
      padding: 2.5rem;
      font-size: 0.9rem;
    }
    .icon-choice-card {
      background: #0e0f15;
      border: 1px solid #222533;
      border-radius: 10px;
      padding: 0.85rem 0.5rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.45rem;
      cursor: pointer;
      color: #a1a1aa;
      transition: all 0.15s ease;
      text-align: center;
      font-size: 0.75rem;
    }
    .icon-choice-card:hover {
      background: #181922;
      border-color: ${s.colore_primario || "#D98295"};
      color: #ffffff;
      transform: translateY(-2px);
    }
    .icon-choice-card svg {
      width: 24px;
      height: 24px;
      stroke: currentColor;
    }
    .icon-choice-card span {
      line-height: 1.2;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }
    .emoji-preview-lg {
      font-size: 24px;
      line-height: 1;
    }
    .emoji-badge-span {
      font-size: 20px;
      line-height: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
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
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
      z-index: 40;
    }
    .btn-save {
      background: ${s.colore_primario || "#D98295"};
      color: #121214;
      font-weight: 700;
      border: none;
      padding: 0.75rem 1.75rem;
      border-radius: 8px;
      font-size: 0.95rem;
      cursor: pointer;
      transition: filter 0.15s;
    }
    .btn-save:hover { filter: brightness(1.1); }
  </style>

  <div class="brand-container">
    <div class="brand-header">
      <h1>Aspetto, Colori Macro-Aree & Brand</h1>
      <p>Personalizzazione dell'identità visiva per il gestionale e per il portale pubblico (Bibbia v2.4, sez. 5.2).</p>
    </div>

       <!-- Toast Fluttuante in Sovraimpressione (sempre visibile ovunque ti trovi) -->
    <div id="toastSuccesso" style="display: ${testoSuccesso ? 'flex' : 'none'}; position: fixed; top: 25px; right: 25px; z-index: 99999; background: #064e3b; color: #ecfdf5; border: 1px solid #10b981; padding: 14px 24px; border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.6); font-family: 'Outfit', sans-serif; font-size: 0.95rem; font-weight: 600; align-items: center; gap: 12px; backdrop-filter: blur(10px); transition: all 0.3s ease;">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
      <span id="toastSuccessoTesto">${testoSuccesso || 'Impostazioni grafiche e brand salvate su Cloudflare D1!'}</span>
    </div>


    <form method="POST" action="/admin/config/aspetto" id="formBrand">

      <!-- BLOCCO 1: IDENTITA APS & DATI LEGALI -->
      <div class="brand-card">
        <div class="brand-card-title">
          <svg width="22" height="22" fill="none" stroke="${s.colore_primario || "#D98295"}" stroke-width="2" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          <span>1. Dati Istituzionali & Legali APS</span>
        </div>
        <div class="brand-card-subtitle">Informazioni utilizzate nei documenti ufficiali, ricevute, email e footer del portale.</div>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Nome Ufficiale APS</label>
            <input type="text" name="nome_aps" class="form-input" value="${s.nome_aps || "Cervelli in Affitto APS"}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Payoff / Sottotitolo</label>
            <input type="text" name="payoff_aps" class="form-input" value="${s.payoff_aps || "Compagnia Teatrale & APS"}" />
          </div>
        </div>

        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label">Email Ufficiale</label>
            <input type="email" name="email_contatto" class="form-input" value="${s.email_contatto || "cervellinaffitto.aps@gmail.com"}" />
          </div>
          <div class="form-group">
            <label class="form-label">Dominio del Portale</label>
            <input type="text" name="dominio_ufficiale" class="form-input" value="${s.dominio_ufficiale || "cervellinaffitto-aps.it"}" />
          </div>
          <div class="form-group">
            <label class="form-label">Telefono / WhatsApp</label>
            <input type="text" name="telefono_aps" class="form-input" value="${s.telefono_aps || ""}" placeholder="+39 ..." />
          </div>
        </div>
      </div>

      <!-- BLOCCO 2: LOGO & TIPOGRAFIA -->
      <div class="brand-card">
        <div class="brand-card-title">
          <svg width="22" height="22" fill="none" stroke="${s.colore_primario || "#D98295"}" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/></svg>
          <span>2. Logo Ufficiale & Tipografia</span>
        </div>
        <div class="brand-card-subtitle">Gestione logo ad alta risoluzione (Google Drive supportato) e scala caratteri.</div>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">URL Logo Standard (Sfondi Chiari)</label>
            <input type="text" id="input_logo_url" name="logo_url" class="form-input" value="${s.logo_url || "https://lh3.googleusercontent.com/d/1h-xfyBoxK5TuAsx-FamJIXf3nFh7FVoO"}" oninput="updateLogoSrc(this.value)" />
            <div class="form-hint">Supporta link di condivisione diretti di Google Drive.</div>
          </div>
          <div class="form-group">
            <label class="form-label">URL Logo Negativo (Sfondi Scuri / Sidebar)</label>
            <input type="text" id="input_logo_negativo_url" name="logo_negativo_url" class="form-input" value="${s.logo_negativo_url || "https://lh3.googleusercontent.com/d/1h-xfyBoxK5TuAsx-FamJIXf3nFh7FVoO"}" oninput="updateLogoSrc(this.value)" />
            <div class="form-hint">Se vuoto, verrà utilizzato il logo standard.</div>
          </div>
        </div>

        <div class="form-grid-2" style="margin-top: 0.5rem;">
          <div class="form-group">
            <label class="form-label">Altezza Massima Logo: <span id="logo_size_label" style="color: ${s.colore_primario || "#D98295"}; font-weight: 700;">${currentSize}px</span></label>
            <input type="range" id="logo_size_range" name="logo_size" min="40" max="140" value="${currentSize}" style="width: 100%; accent-color: ${s.colore_primario || "#D98295"};" oninput="updateLogoControls()" />
          </div>
          <div class="form-group">
            <label class="form-label">Zoom Logo (Ritaglio Trasparenze): <span id="logo_zoom_label" style="color: ${s.colore_primario || "#D98295"}; font-weight: 700;">${currentZoom}%</span></label>
            <input type="range" id="logo_zoom_range" name="logo_zoom" min="50" max="180" value="${currentZoom}" style="width: 100%; accent-color: ${s.colore_primario || "#D98295"};" oninput="updateLogoControls()" />
          </div>
        </div>

        <!-- Anteprime Live Logo -->
        <div class="logo-previews-container">
          <div class="logo-preview-box dark">
            <div style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: #71717a; margin-bottom: 0.5rem;">Anteprima su Sfondo Scuro (Sidebar)</div>
            <div class="logo-stage-box">
              <img id="preview_logo_dark" src="${s.logo_negativo_url || s.logo_url || "https://lh3.googleusercontent.com/d/1h-xfyBoxK5TuAsx-FamJIXf3nFh7FVoO"}" class="logo-stage-img" alt="Logo Scuro" style="max-height: ${currentSize}px; transform: scale(${parseInt(currentZoom, 10)/100});" />
            </div>
          </div>
          <div class="logo-preview-box light">
            <div style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: #52525b; margin-bottom: 0.5rem;">Anteprima su Sfondo Chiaro (Ricevute)</div>
            <div class="logo-stage-box">
              <img id="preview_logo_light" src="${s.logo_url || "https://lh3.googleusercontent.com/d/1h-xfyBoxK5TuAsx-FamJIXf3nFh7FVoO"}" class="logo-stage-img" alt="Logo Chiaro" style="max-height: ${currentSize}px; transform: scale(${parseInt(currentZoom, 10)/100});" />
            </div>
          </div>
        </div>

        <!-- Colori Scritte & Testi -->
        <div style="margin-top: 1.75rem; padding-top: 1.25rem; border-top: 1px solid #232634;">
          <div style="font-weight: 700; color: #f4f4f5; font-size: 0.95rem; margin-bottom: 0.35rem;">Colori Tipografici del Gestionale</div>
          <div style="font-size: 0.8rem; color: #71717a; margin-bottom: 1rem;">Personalizza i colori dei testi e delle etichette secondarie.</div>

          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label">Testo Principale (Titoli / Dati)</label>
              <div class="color-picker-row">
                <input type="color" id="picker_txt_primario" class="color-swatch-input" value="${s.colore_testo_primario || "#F4F4F5"}" oninput="syncColor('txt_primario', this.value)" />
                <input type="text" id="hex_txt_primario" name="colore_testo_primario" class="form-input color-hex-text" value="${s.colore_testo_primario || "#F4F4F5"}" oninput="syncHex('txt_primario', this.value)" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Testo Secondario (Didascalie / Muto)</label>
              <div class="color-picker-row">
                <input type="color" id="picker_txt_secondario" class="color-swatch-input" value="${s.colore_testo_secondario || "#A1A1AA"}" oninput="syncColor('txt_secondario', this.value)" />
                <input type="text" id="hex_txt_secondario" name="colore_testo_secondario" class="form-input color-hex-text" value="${s.colore_testo_secondario || "#A1A1AA"}" oninput="syncHex('txt_secondario', this.value)" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Accento Primario Brand</label>
              <div class="color-picker-row">
                <input type="color" id="picker_primario" class="color-swatch-input" value="${s.colore_primario || "#D98295"}" oninput="syncColor('primario', this.value)" />
                <input type="text" id="hex_primario" name="colore_primario" class="form-input color-hex-text" value="${s.colore_primario || "#D98295"}" oninput="syncHex('primario', this.value)" />
              </div>
            </div>
          </div>

          <div class="typography-preview-box">
            <div style="font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.05em; color: #71717a; margin-bottom: 0.5rem;">Anteprima Istantanea Scritte:</div>
            <div id="prev_txt_primario" style="font-size: 1.15rem; font-weight: 700; color: ${s.colore_testo_primario || "#F4F4F5"};">Cervelli in Affitto APS - Registro Domande Soci</div>
            <div id="prev_txt_secondario" style="font-size: 0.85rem; color: ${s.colore_testo_secondario || "#A1A1AA"}; margin-top: 0.25rem;">Delibera del Consiglio Direttivo e Tesseramento UILT in corso.</div>
          </div>
        </div>
      </div>

      <!-- BLOCCO 3: LE 5 MACRO-AREE GESTIONALI -->
      <div class="brand-card">
        <div class="brand-card-title">
          <svg width="22" height="22" fill="none" stroke="${s.colore_primario || "#D98295"}" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          <span>3. Configurazione Icone & Colori delle 5 Macro-Aree</span>
        </div>
        <div class="brand-card-subtitle">Ogni Macro-Area dispone di nome personalizzabile, descrizione HUB, colore accento e icona scelta dal catalogo con oltre 300 icone Lucide ed Emoji teatrali.</div>

        ${macroAree.map(area => {
          const currentColor = s[`colore_${area.key}`] || area.defaultColor;
          const currentName = s[`nome_${area.key}`] || area.defaultName;
          const currentDesc = s[`descrizione_${area.key}`] || area.defaultDesc;
          const currentIconId = s[`icona_${area.key}`] || area.defaultIcon;
          const iconHtml = getIconSvg(currentIconId, 20, "#ffffff");

          return `
          <div class="area-config-card" id="card_${area.key}">
            <div class="area-card-header">
              <div class="area-badge-preview" id="badge_prev_${area.key}" style="background-color: ${currentColor};">
                <span id="badge_icon_${area.key}">${iconHtml}</span>
                <span id="badge_text_${area.key}">Area ${area.num}: ${currentName}</span>
              </div>
              <button type="button" class="btn-change-icon" onclick="openIconPicker('${area.key}')" style="background: #181922; border: 1px solid #2d3040; color: #e4e4e7; padding: 0.4rem 0.85rem; border-radius: 8px; font-size: 0.8rem; cursor: pointer; display: flex; align-items: center; gap: 0.4rem;">
                <span>Scegli Icona / Emoji</span> &rarr;
              </button>
            </div>

            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Titolo Ufficiale Macro-Area</label>
                <input type="text" name="nome_${area.key}" class="form-input" value="${currentName}" oninput="updateAreaName('${area.key}', this.value)" required />
              </div>
              <div class="form-group">
                <label class="form-label">Colore Accento (Sidebar & HUB)</label>
                <div class="color-picker-row">
                  <input type="color" id="picker_${area.key}" class="color-swatch-input" value="${currentColor}" oninput="syncAreaColor('${area.key}', this.value)" />
                  <input type="text" id="hex_${area.key}" name="colore_${area.key}" class="form-input color-hex-text" value="${currentColor}" oninput="syncAreaHex('${area.key}', this.value)" />
                  <input type="hidden" id="input_icon_${area.key}" name="icona_${area.key}" value="${currentIconId}" />
                </div>
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label">Descrizione per la Card dell'HUB</label>
              <input type="text" name="descrizione_${area.key}" class="form-input" value="${currentDesc}" placeholder="Breve sintesi visualizzata nella dashboard di macro-area..." />
            </div>
          </div>`;
        }).join("")}
      </div>

            <!-- Barra Salva Flottante Sempre Visibile in Basso -->
      <div style="position: fixed; bottom: 20px; right: 30px; left: calc(260px + 30px); background: #1a1a1f; border: 1px solid #33333a; border-radius: 12px; padding: 14px 24px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 10px 30px rgba(0,0,0,0.6); z-index: 9999; backdrop-filter: blur(8px);">
        <div style="display: flex; align-items: center; gap: 10px;">
          <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: #D98295; box-shadow: 0 0 10px #D98295;"></span>
          <span style="font-size: 0.9rem; color: #f0f0f2; font-weight: 500;">Modifiche pronte per l'applicazione su database D1</span>
        </div>
        <button type="submit" style="background: #D98295; color: #121214; font-weight: 700; border: none; padding: 10px 24px; border-radius: 8px; cursor: pointer; font-size: 0.95rem; display: flex; align-items: center; gap: 8px; box-shadow: 0 4px 12px rgba(217,130,149,0.35); transition: transform 0.15s ease;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
          Salva Impostazioni Brand
        </button>
      </div>


    </form>
  </div>

  <!-- MODALE SELETTORE ICONE ARCHIVIO COMPLETO -->
  <div id="iconModal" class="icon-modal-backdrop" onclick="handleBackdropClick(event)">
    <div class="icon-modal" onclick="event.stopPropagation()">
      <div class="icon-modal-header">
        <div>
          <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700; color: #ffffff;">Archivio Icone & Emoji</h3>
          <p style="margin: 0; font-size: 0.8rem; color: #71717a;">Oltre 300 icone vettoriali ed emoji pronte per il teatro e la gestione APS.</p>
        </div>
        <button type="button" onclick="closeIconPicker()" style="background: none; border: none; color: #a1a1aa; font-size: 1.5rem; cursor: pointer;">&times;</button>
      </div>
      <div class="icon-modal-body">
        <input type="text" id="iconSearchInput" class="icon-search-bar" placeholder="🔍 Cerca icona o emoji (es. maschere, soci, biglietto, cassa, bimbo, stella...)" oninput="filterModalIcons()" />
        <div class="icon-cat-bar">
          ${categorieHtml}
        </div>
        <div id="iconGridContainer" class="icon-grid"></div>
      </div>
    </div>
  </div>

  <script>
    var currentTargetAreaKey = null;
    var activeCategory = "tutte";
    var iconDb = ${JSON.stringify(ARCHIVIO_ICONE)};

    function resolveDriveUrl(url) {
      if (!url) return "";
      url = url.trim();
      if (url.indexOf("/file/d/") !== -1) {
        var parts = url.split("/file/d/")[1].split("/")[0].split("?")[0];
        return "https://lh3.googleusercontent.com/d/" + parts;
      }
      if (url.indexOf("id=") !== -1) {
        var idPart = url.split("id=")[1].split("&")[0];
        return "https://lh3.googleusercontent.com/d/" + idPart;
      }
      return url;
    }

    function updateLogoSrc(val) {
      var resolved = resolveDriveUrl(val);
      var imgDark = document.getElementById("preview_logo_dark");
      var imgLight = document.getElementById("preview_logo_light");
      if (imgDark) imgDark.src = resolved;
      if (imgLight) imgLight.src = resolved;
    }

    function updateLogoControls() {
      var sizeRange = document.getElementById("logo_size_range");
      var zoomRange = document.getElementById("logo_zoom_range");
      var sizeLabel = document.getElementById("logo_size_label");
      var zoomLabel = document.getElementById("logo_zoom_label");
      var imgDark = document.getElementById("preview_logo_dark");
      var imgLight = document.getElementById("preview_logo_light");

      var size = sizeRange ? sizeRange.value : "80";
      var zoom = zoomRange ? zoomRange.value : "100";

      if (sizeLabel) sizeLabel.innerText = size + "px";
      if (zoomLabel) zoomLabel.innerText = zoom + "%";

      var scaleFactor = parseInt(zoom, 10) / 100;
      if (imgDark) {
        imgDark.style.maxHeight = size + "px";
        imgDark.style.transform = "scale(" + scaleFactor + ")";
      }
      if (imgLight) {
        imgLight.style.maxHeight = size + "px";
        imgLight.style.transform = "scale(" + scaleFactor + ")";
      }
    }

    function syncColor(type, val) {
      var hex = document.getElementById("hex_" + type);
      if (hex) hex.value = val.toUpperCase();
      applyTypographyPreview();
    }

    function syncHex(type, val) {
      if (!val.startsWith("#")) val = "#" + val;
      var picker = document.getElementById("picker_" + type);
      if (picker && val.length === 7) {
        picker.value = val;
        applyTypographyPreview();
      }
    }

    function applyTypographyPreview() {
      var pTxt = document.getElementById("hex_txt_primario");
      var sTxt = document.getElementById("hex_txt_secondario");
      var elP = document.getElementById("prev_txt_primario");
      var elS = document.getElementById("prev_txt_secondario");
      if (elP && pTxt) elP.style.color = pTxt.value;
      if (elS && sTxt) elS.style.color = sTxt.value;
    }

    function updateAreaName(areaKey, val) {
      var badgeText = document.getElementById("badge_text_" + areaKey);
      if (badgeText) badgeText.innerText = "Area " + areaKey.replace("area_", "") + ": " + (val || "Macro-Area");
    }

    function syncAreaColor(areaKey, val) {
      var hex = document.getElementById("hex_" + areaKey);
      if (hex) hex.value = val.toUpperCase();
      var badge = document.getElementById("badge_prev_" + areaKey);
      if (badge) badge.style.backgroundColor = val;
    }

    function syncAreaHex(areaKey, val) {
      if (!val.startsWith("#")) val = "#" + val;
      var picker = document.getElementById("picker_" + areaKey);
      if (picker && val.length === 7) {
        picker.value = val;
        var badge = document.getElementById("badge_prev_" + areaKey);
        if (badge) badge.style.backgroundColor = val;
      }
    }

    function filterByCategory(catId, btnEl) {
      activeCategory = catId;
      var btns = document.querySelectorAll(".icon-cat-btn");
      btns.forEach(function(b) { b.classList.remove("active"); });
      if (btnEl) btnEl.classList.add("active");
      filterModalIcons();
    }
  // Salvataggio asincrono: mantiene la posizione di scroll e mostra il toast in sovraimpressione
    document.addEventListener('DOMContentLoaded', function() {
    // Ripristino posizione scroll dopo salvataggio D1
    const savedPos = sessionStorage.getItem('scroll_pos_brand');
    if (savedPos !== null) {
      window.scrollTo(0, parseInt(savedPos, 10));
      sessionStorage.removeItem('scroll_pos_brand');
    }
    const toast = document.getElementById('toastSuccesso');
    if (toast && toast.style.display !== 'none') {
      setTimeout(() => {
        toast.style.display = 'none';
      }, 4000);
    }

    const form = document.querySelector('form[action="/admin/config/aspetto"]') || document.querySelector('form');
    if (!form) return;

    form.addEventListener('submit', async function(e) {
      e.preventDefault(); // Mantiene il controllo dello scroll

      const submitBtn = form.querySelector('button[type="submit"]');
      const testoOriginale = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.innerHTML = 'Salvataggio su D1...';
        submitBtn.disabled = true;
      }

      try {
        const formData = new FormData(form);
        const response = await fetch(form.action || '/admin/config/aspetto', {
          method: 'POST',
          body: formData
        });

        if (response.ok) {
          sessionStorage.setItem('scroll_pos_brand', window.scrollY);
          window.location.href = '/admin?view=6-2&success=1';
        } else {
          alert('Errore durante il salvataggio su Cloudflare D1.');
        }
      } catch (err) {
        alert('Errore di connessione durante il salvataggio.');
      } finally {
        if (submitBtn) {
          submitBtn.innerHTML = testoOriginale;
          submitBtn.disabled = false;
        }
      }
    });
  });

    function openIconPicker(areaKey) {
      currentTargetAreaKey = areaKey;
      activeCategory = "tutte";
      var modal = document.getElementById("iconModal");
      var input = document.getElementById("iconSearchInput");
      if (modal) modal.style.display = "flex";
      if (input) {
        input.value = "";
        input.focus();
      }
      var btns = document.querySelectorAll(".icon-cat-btn");
      btns.forEach(function(b, idx) {
        if (idx === 0) b.classList.add("active");
        else b.classList.remove("active");
      });
      renderModalIcons(iconDb);
    }

    function closeIconPicker() {
      var modal = document.getElementById("iconModal");
      if (modal) modal.style.display = "none";
      currentTargetAreaKey = null;
    }

    function handleBackdropClick(e) {
      closeIconPicker();
    }

    function renderModalIcons(list) {
      var container = document.getElementById("iconGridContainer");
      if (!container) return;
      container.innerHTML = "";
      if (!list || list.length === 0) {
        container.innerHTML = "<div class='icon-empty-notice'>Nessuna icona trovata per questa ricerca o categoria.</div>";
        return;
      }

      list.forEach(function(item) {
        var card = document.createElement("div");
        card.className = "icon-choice-card";

        var visualHtml = "";
        if (item.isEmoji && item.char) {
          visualHtml = "<span class='emoji-preview-lg'>" + item.char + "</span>";
        } else if (item.svg) {
          visualHtml = item.svg;
        }

        card.innerHTML = visualHtml + "<span>" + item.name + "</span>";
        card.onclick = function() {
          selectIcon(item.id);
        };
        container.appendChild(card);
      });
    }

    function filterModalIcons() {
      var query = (document.getElementById("iconSearchInput").value || "").toLowerCase().trim();
      var filtered = iconDb.filter(function(it) {
        var matchCat = (activeCategory === "tutte") || (it.cat === activeCategory);
        if (!matchCat) return false;
        if (!query) return true;
        var matchName = (it.name || "").toLowerCase().indexOf(query) !== -1;
        var matchId = (it.id || "").toLowerCase().indexOf(query) !== -1;
        var matchTags = (it.tags || "").toLowerCase().indexOf(query) !== -1;
        return matchName || matchId || matchTags;
      });
      renderModalIcons(filtered);
    }

        function selectIcon(iconId) {
      if (!currentTargetAreaKey) return;
      var item = iconDb.find(function(it) { return it.id === iconId; });
      if (!item) return;

      var hiddenInput = document.getElementById("input_icon_" + currentTargetAreaKey);
      if (hiddenInput) hiddenInput.value = item.id;

      var badgeIcon = document.getElementById("badge_icon_" + currentTargetAreaKey);
      if (badgeIcon) {
        if (item.isEmoji && item.char) {
          badgeIcon.innerHTML = "<span class='emoji-badge-span'>" + item.char + "</span>";
        } else if (item.svg) {
          badgeIcon.innerHTML = item.svg.replace("<svg ", "<svg width='20' height='20' style='color: #ffffff;' ");
        }
      }

      // Anteprima immediata in Sidebar
      var areaNum = currentTargetAreaKey.replace("area_", "");
      var sidebarIcon = document.getElementById("sidebar-icon-" + areaNum);
      if (sidebarIcon) {
        if (item.isEmoji && item.char) {
          sidebarIcon.innerHTML = "<span style='font-size: 1.15rem; line-height: 1; display: inline-block;'>" + item.char + "</span>";
        } else if (item.svg) {
          var areaColor = document.getElementById("hex_area_" + areaNum)?.value || "#ffffff";
          sidebarIcon.innerHTML = item.svg.replace("<svg ", "<svg width='18' height='18' style='color: " + areaColor + ";' ");
        }
      }

      closeIconPicker();
    }
  </script>
  `;
}
