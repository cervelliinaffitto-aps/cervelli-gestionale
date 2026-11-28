// src/area5-sistema/5-2-aspetto-brand.js
// Sezione 5.2: Aspetto, Colori Macro-Aree, Icone & Regolazione Logo (Bibbia v2.4)

export function renderAspettoBrandView(settings = {}, messaggi = {}) {
  const s = {
    nome_aps: settings.nome_aps || "Cervelli in Affitto APS",
    payoff_aps: settings.payoff_aps || "Compagnia Teatrale & Associazione di Promozione Sociale",
    email_contatto: settings.email_contatto || "info@cervelliinaffitto-aps.it",
    dominio_ufficiale: settings.dominio_ufficiale || "cervelliinaffitto-aps.it",
    telefono_aps: settings.telefono_aps || "",
    logo_url: settings.logo_url || "https://lh3.googleusercontent.com/d/1h-xfyBoxK5TuAsx-FamJIXf3nFh7FVoO",
    logo_negativo_url: settings.logo_negativo_url || settings.logo_url || "https://lh3.googleusercontent.com/d/1h-xfyBoxK5TuAsx-FamJIXf3nFh7FVoO",
    logo_size: settings.logo_size || "75",
    logo_zoom: settings.logo_zoom || "100",
    colore_area_1: settings.colore_area_1 || "#1E40AF",
    colore_area_2: settings.colore_area_2 || "#15803D",
    colore_area_3: settings.colore_area_3 || "#881337",
    colore_area_4: settings.colore_area_4 || "#6B21A8",
    colore_area_5: settings.colore_area_5 || "#334155",
    social_facebook: settings.social_facebook || "",
    social_instagram: settings.social_instagram || "",
    social_youtube: settings.social_youtube || "",
    social_whatsapp: settings.social_whatsapp || "",
    note_legali_footer: settings.note_legali_footer || "Cervelli in Affitto APS — C.F. 92055650529 — Affiliata UILT"
  };

  return `
  <style>
    .brand-container {
      max-width: 1100px;
      margin: 0 auto;
      padding-bottom: 3rem;
    }
    .brand-header {
      background: linear-gradient(135deg, ${s.colore_area_5}30 0%, #18181b 100%);
      border: 1px solid ${s.colore_area_5}50;
      border-left: 5px solid ${s.colore_area_5};
      border-radius: 12px;
      padding: 1.5rem 1.75rem;
      margin-bottom: 2rem;
    }
    .brand-header h1 {
      margin: 0 0 0.35rem 0;
      font-size: 1.45rem;
      color: #ffffff;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-header p {
      margin: 0;
      font-size: 0.88rem;
      color: #a1a1aa;
      line-height: 1.5;
    }
    .brand-card {
      background: #18181c;
      border: 1px solid #27272a;
      border-radius: 10px;
      padding: 1.5rem;
      margin-bottom: 1.75rem;
    }
    .brand-card-title {
      font-size: 1.1rem;
      font-weight: 700;
      color: #ffffff;
      margin: 0 0 0.35rem 0;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .brand-card-subtitle {
      font-size: 0.84rem;
      color: #94a3b8;
      margin: 0 0 1.25rem 0;
    }
    .form-grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1.25rem;
    }
    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .form-label {
      font-size: 0.82rem;
      font-weight: 600;
      color: #e4e4e7;
    }
    .form-hint {
      font-size: 0.74rem;
      color: #71717a;
    }
    .form-input {
      padding: 9px 12px;
      border-radius: 6px;
      background: #202025;
      border: 1px solid #3f3f46;
      color: #ffffff;
      font-size: 0.88rem;
      transition: border-color 0.15s ease;
    }
    .form-input:focus {
      outline: none;
      border-color: #D98295;
    }

    .logo-previews-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.25rem;
      margin-top: 1rem;
    }
    .logo-preview-box {
      border-radius: 8px;
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 160px;
      text-align: center;
      border: 1px dashed #3f3f46;
      position: relative;
      overflow: hidden;
    }
    .logo-box-light {
      background: #ffffff;
      color: #18181b;
    }
    .logo-box-dark {
      background: #141417;
      color: #f4f4f5;
    }
    .logo-preview-img {
      max-height: ${s.logo_size}px;
      width: auto;
      object-fit: contain;
      transition: all 0.2s ease;
      transform: scale(${parseInt(s.logo_zoom) / 100});
    }
    .logo-box-label {
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      margin-top: 0.75rem;
      opacity: 0.7;
    }

    .macro-colors-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 1rem;
      margin-top: 1rem;
    }
    .macro-color-card {
      background: #202025;
      border: 1px solid #2e2e36;
      border-radius: 8px;
      padding: 1rem;
      display: flex;
      flex-direction: column;
      gap: 8px;
      transition: border-color 0.2s;
    }
    .macro-color-picker-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .color-swatch-input {
      width: 44px;
      height: 38px;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      background: transparent;
    }
    .hex-text-input {
      flex: 1;
      font-family: monospace;
      text-transform: uppercase;
      font-size: 0.85rem;
      padding: 6px 8px;
      border-radius: 4px;
      background: #18181c;
      border: 1px solid #3f3f46;
      color: #ffffff;
    }

    .live-palette-preview {
      display: flex;
      gap: 8px;
      margin-top: 1.25rem;
      padding: 1rem;
      background: #131316;
      border-radius: 8px;
      border: 1px solid #27272a;
    }
    .palette-stripe {
      flex: 1;
      height: 36px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.72rem;
      font-weight: 700;
      color: #ffffff;
      text-shadow: 0 1px 2px rgba(0,0,0,0.6);
      transition: background-color 0.2s ease;
    }

    .icon-search-bar {
      margin-bottom: 1rem;
      position: relative;
    }
    .icon-search-input {
      width: 100%;
      padding: 10px 14px 10px 38px;
      border-radius: 8px;
      background: #202025;
      border: 1px solid #3f3f46;
      color: #ffffff;
      font-size: 0.9rem;
      box-sizing: border-box;
    }
    .icon-search-lens {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      color: #71717a;
    }
    .icon-catalog-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
      gap: 10px;
      max-height: 280px;
      overflow-y: auto;
      padding: 6px 2px;
    }
    .icon-catalog-item {
      background: #202025;
      border: 1px solid #2e2e36;
      border-radius: 8px;
      padding: 12px 8px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      transition: all 0.15s ease;
      text-align: center;
    }
    .icon-catalog-item:hover {
      background: #2a2a32;
      border-color: #D98295;
      transform: translateY(-2px);
    }
    .icon-item-label {
      font-size: 0.72rem;
      color: #a1a1aa;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100%;
    }

    .save-bar {
      position: sticky;
      bottom: 1rem;
      background: #18181ce6;
      backdrop-filter: blur(8px);
      border: 1px solid #3f3f46;
      border-radius: 10px;
      padding: 1rem 1.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      box-shadow: 0 10px 30px rgba(0,0,0,0.5);
      z-index: 40;
    }
  </style>

  <div class="brand-container">
    <div class="brand-header">
      <span style="font-size: 0.72rem; font-weight: 700; letter-spacing: 0.8px; text-transform: uppercase; background: ${s.colore_area_5}; color: #fff; padding: 3px 8px; border-radius: 4px;">Sezione 5.2 • Bibbia v2.4</span>
      <h1 style="margin-top: 0.5rem;">
        <svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 011.668-1.668h1.996c3.051 0 5.563-2.512 5.563-5.563C22 6.5 17.5 2 12 2z"/></svg>
        Aspetto, Colori Macro-Aree & Branding
      </h1>
      <p>Personalizzazione centralizzata dell'identità visiva del gestionale, della sidebar, delle card HUB e del portale pubblico.</p>
    </div>

    ${messaggi.successo ? `
      <div style="background: rgba(34, 197, 94, 0.15); border: 1px solid #22c55e; border-radius: 8px; padding: 1rem 1.25rem; color: #86efac; margin-bottom: 1.5rem; display: flex; align-items: center; gap: 10px;">
        <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        <span>Impostazioni salvate con successo nel database Cloudflare D1! Le modifiche sono attive su tutto il gestionale.</span>
      </div>
    ` : ''}

    <form method="POST" action="/admin/salva-brand" id="brandForm">

      <!-- BLOCCO 1: IDENTITÀ ISTITUZIONALE -->
      <div class="brand-card">
        <h2 class="brand-card-title">
          <svg width="20" height="20" fill="none" stroke="${s.colore_area_5}" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 9h6M9 13h6M9 17h4"/></svg>
          1. Dati Istituzionali & Denominazione APS
        </h2>
        <p class="brand-card-subtitle">Intestazione ufficiale utilizzata nella sidebar, nelle ricevute e nei moduli pubblici.</p>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="nome_aps">Nome Ufficiale APS *</label>
            <input type="text" id="nome_aps" name="nome_aps" class="form-input" value="${s.nome_aps}" required />
            <span class="form-hint">Denominazione registrata al RUNTS e nello Statuto.</span>
          </div>

          <div class="form-group">
            <label class="form-label" for="payoff_aps">Payoff / Sottotitolo Istituzionale</label>
            <input type="text" id="payoff_aps" name="payoff_aps" class="form-input" value="${s.payoff_aps}" />
            <span class="form-hint">Mostrato sotto al logo nella sidebar estesa e nel portale.</span>
          </div>

          <div class="form-group">
            <label class="form-label" for="email_contatto">Email Istituzionale di Contatto</label>
            <input type="email" id="email_contatto" name="email_contatto" class="form-input" value="${s.email_contatto}" />
            <span class="form-hint">Mittente predefinito per notifiche e comunicazioni soci.</span>
          </div>

          <div class="form-group">
            <label class="form-label" for="dominio_ufficiale">Dominio Web Ufficiale</label>
            <input type="text" id="dominio_ufficiale" name="dominio_ufficiale" class="form-input" value="${s.dominio_ufficiale}" />
            <span class="form-hint">Dominio principale associato (es. cervelliinaffitto-aps.it).</span>
          </div>
        </div>
      </div>

      <!-- BLOCCO 2: LOGHI APS -->
      <div class="brand-card">
        <h2 class="brand-card-title">
          <svg width="20" height="20" fill="none" stroke="${s.colore_area_5}" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          2. Loghi Ufficiali & Dimensioni (Bibbia v2.4)
        </h2>
        <p class="brand-card-subtitle">Supporto per versione standard e versione negativa ad alto contrasto per sfondi scuri.</p>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="logo_url">URL Logo Standard (Sfondi Chiari / Documenti)</label>
            <input type="url" id="logo_url" name="logo_url" class="form-input" value="${s.logo_url}" oninput="updateLogoPreviews()" />
            <span class="form-hint">PNG o SVG con sfondo trasparente per stampe, ricevute e moduli chiari.</span>
          </div>

          <div class="form-group">
            <label class="form-label" for="logo_negativo_url">URL Logo Negativo (Sfondi Scuri / Sidebar)</label>
            <input type="url" id="logo_negativo_url" name="logo_negativo_url" class="form-input" value="${s.logo_negativo_url}" oninput="updateLogoPreviews()" />
            <span class="form-hint">Utilizzato nella barra laterale scura del gestionale e nella topbar.</span>
          </div>
        </div>

        <div class="form-grid-2" style="margin-top: 1.25rem;">
          <div class="form-group">
            <label class="form-label">
              Altezza Massima Logo nella Sidebar: <span id="val_logo_size" style="color: #D98295; font-weight: 700;">${s.logo_size}px</span>
            </label>
            <input type="range" id="logo_size" name="logo_size" min="40" max="110" step="5" value="${s.logo_size}" oninput="onSizeChange(this.value)" />
            <span class="form-hint">Regola lo spazio verticale occupato dal logo nella barra laterale (default consigliato: 75px).</span>
          </div>

          <div class="form-group">
            <label class="form-label">
              Fattore Zoom / Ritaglio: <span id="val_logo_zoom" style="color: #D98295; font-weight: 700;">${s.logo_zoom}%</span>
            </label>
            <input type="range" id="logo_zoom" name="logo_zoom" min="80" max="180" step="5" value="${s.logo_zoom}" oninput="onZoomChange(this.value)" />
            <span class="form-hint">Ingrandisci l'immagine per riempire lo spazio ed eliminare margini vuoti.</span>
          </div>
        </div>

        <div class="logo-previews-grid">
          <div class="logo-preview-box logo-box-light">
            <img src="${s.logo_url}" alt="Anteprima Logo Chiaro" class="logo-preview-img" id="imgPreviewLight" />
            <span class="logo-box-label">Anteprima su Sfondo Chiaro (Moduli / Ricevute)</span>
          </div>

          <div class="logo-preview-box logo-box-dark">
            <img src="${s.logo_negativo_url}" alt="Anteprima Logo Scuro" class="logo-preview-img" id="imgPreviewDark" />
            <span class="logo-box-label">Anteprima su Sfondo Scuro (Sidebar / Botteghino)</span>
          </div>
        </div>
      </div>

      <!-- BLOCCO 3: I 5 COLORI DELLE MACRO-AREE -->
      <div class="brand-card">
        <h2 class="brand-card-title">
          <svg width="20" height="20" fill="none" stroke="${s.colore_area_5}" stroke-width="2" viewBox="0 0 24 24"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>
          3. Identità Cromatica delle 5 Macro-Aree (Color Pickers Live)
        </h2>
        <p class="brand-card-subtitle">Ogni macro-area ha un suo colore tematico che definisce la barra laterale, le card HUB e i pulsanti.</p>

        <div class="macro-colors-grid">
          <div class="macro-color-card" id="card_c1">
            <span style="font-size: 0.76rem; font-weight: 700; color: #94a3b8;">1. SOCI & QUOTE</span>
            <div class="macro-color-picker-wrap">
              <input type="color" class="color-swatch-input" id="cp_area_1" value="${s.colore_area_1}" oninput="syncColor('1', this.value)" />
              <input type="text" class="hex-text-input" name="colore_area_1" id="hex_area_1" value="${s.colore_area_1}" maxlength="7" oninput="syncColor('1', this.value)" />
            </div>
          </div>

          <div class="macro-color-card" id="card_c2">
            <span style="font-size: 0.76rem; font-weight: 700; color: #94a3b8;">2. CORSI & LABORATORI</span>
            <div class="macro-color-picker-wrap">
              <input type="color" class="color-swatch-input" id="cp_area_2" value="${s.colore_area_2}" oninput="syncColor('2', this.value)" />
              <input type="text" class="hex-text-input" name="colore_area_2" id="hex_area_2" value="${s.colore_area_2}" maxlength="7" oninput="syncColor('2', this.value)" />
            </div>
          </div>

          <div class="macro-color-card" id="card_c3">
            <span style="font-size: 0.76rem; font-weight: 700; color: #94a3b8;">3. TEATRO & CASSE</span>
            <div class="macro-color-picker-wrap">
              <input type="color" class="color-swatch-input" id="cp_area_3" value="${s.colore_area_3}" oninput="syncColor('3', this.value)" />
              <input type="text" class="hex-text-input" name="colore_area_3" id="hex_area_3" value="${s.colore_area_3}" maxlength="7" oninput="syncColor('3', this.value)" />
            </div>
          </div>

          <div class="macro-color-card" id="card_c4">
            <span style="font-size: 0.76rem; font-weight: 700; color: #94a3b8;">4. BUILDER & CONTENUTI</span>
            <div class="macro-color-picker-wrap">
              <input type="color" class="color-swatch-input" id="cp_area_4" value="${s.colore_area_4}" oninput="syncColor('4', this.value)" />
              <input type="text" class="hex-text-input" name="colore_area_4" id="hex_area_4" value="${s.colore_area_4}" maxlength="7" oninput="syncColor('4', this.value)" />
            </div>
          </div>

          <div class="macro-color-card" id="card_c5">
            <span style="font-size: 0.76rem; font-weight: 700; color: #94a3b8;">5. SISTEMA & UTENTI</span>
            <div class="macro-color-picker-wrap">
              <input type="color" class="color-swatch-input" id="cp_area_5" value="${s.colore_area_5}" oninput="syncColor('5', this.value)" />
              <input type="text" class="hex-text-input" name="colore_area_5" id="hex_area_5" value="${s.colore_area_5}" maxlength="7" oninput="syncColor('5', this.value)" />
            </div>
          </div>
        </div>

        <div class="live-palette-preview">
          <div class="palette-stripe" id="stripe_1" style="background: ${s.colore_area_1};">Area 1 • Soci</div>
          <div class="palette-stripe" id="stripe_2" style="background: ${s.colore_area_2};">Area 2 • Corsi</div>
          <div class="palette-stripe" id="stripe_3" style="background: ${s.colore_area_3};">Area 3 • Teatro</div>
          <div class="palette-stripe" id="stripe_4" style="background: ${s.colore_area_4};">Area 4 • Builder</div>
          <div class="palette-stripe" id="stripe_5" style="background: ${s.colore_area_5};">Area 5 • Sistema</div>
        </div>
      </div>

      <!-- BLOCCO 4: ARCHIVIO ICONE RICERCABILE -->
      <div class="brand-card">
        <h2 class="brand-card-title">
          <svg width="20" height="20" fill="none" stroke="${s.colore_area_5}" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          4. Archivio Icone Ricercabile per i Builder & Sezioni
        </h2>
        <p class="brand-card-subtitle">Libreria completa di icone per teatri, moduli, avvisi e ricevute. Cerca per nome o parola chiave.</p>

        <div class="icon-search-bar">
          <svg class="icon-search-lens" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" class="icon-search-input" id="iconFilterInput" placeholder="Cerca tra le icone (es. teatro, maschera, biglietto, cassa, utente, libro, cuore, stella)..." oninput="filterIconCatalog(this.value)" />
        </div>

        <div class="icon-catalog-grid" id="iconCatalogGrid"></div>

        <div id="iconSelectedBox" style="display: none; margin-top: 1rem; padding: 0.75rem 1rem; border-radius: 8px; background: #202025; border: 1px solid #3f3f46; align-items: center; justify-content: space-between;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <div id="iconSelectedIcon" style="color: #D98295;"></div>
            <div>
              <span style="font-size: 0.76rem; color: #a1a1aa; display: block;">Icona Selezionata:</span>
              <strong id="iconSelectedName" style="color: #fff; font-size: 0.88rem;"></strong>
            </div>
          </div>
          <span style="font-size: 0.75rem; color: #86efac; font-weight: 600;">Disponibile in tutti i Builder</span>
        </div>
      </div>

      <!-- BLOCCO 5: CANALI SOCIAL & FOOTER -->
      <div class="brand-card">
        <h2 class="brand-card-title">
          <svg width="20" height="20" fill="none" stroke="${s.colore_area_5}" stroke-width="2" viewBox="0 0 24 24"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
          5. Canali Social Ufficiali & Riferimenti di Footer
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
          <span class="form-hint">Dicitura standard con Codice Fiscale, affiliazione UILT e riferimenti RUNTS.</span>
        </div>
      </div>

      <div class="save-bar">
        <span style="font-size: 0.86rem; color: #a1a1aa;">
          Tutte le modifiche vengono sincronizzate in tempo reale sul database <strong>Cloudflare D1</strong>.
        </span>
        <button type="submit" style="background: #D98295; color: #121214; font-weight: 700; border: none; padding: 10px 24px; border-radius: 6px; font-size: 0.9rem; cursor: pointer; display: flex; align-items: center; gap: 8px;">
          <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
          Salva Impostazioni Brand
        </button>
      </div>

    </form>
  </div>

  <script>
    function onSizeChange(val) {
      document.getElementById('val_logo_size').innerText = val + 'px';
      var imgs = document.querySelectorAll('.logo-preview-img');
      for (var i = 0; i < imgs.length; i++) {
        imgs[i].style.maxHeight = val + 'px';
      }
    }

    function onZoomChange(val) {
      document.getElementById('val_logo_zoom').innerText = val + '%';
      var factor = parseInt(val, 10) / 100;
      var imgs = document.querySelectorAll('.logo-preview-img');
      for (var i = 0; i < imgs.length; i++) {
        imgs[i].style.transform = 'scale(' + factor + ')';
      }
    }

    function updateLogoPreviews() {
      var stdUrl = document.getElementById('logo_url').value;
      var darkUrl = document.getElementById('logo_negativo_url').value;
      if (stdUrl) document.getElementById('imgPreviewLight').src = stdUrl;
      if (darkUrl) document.getElementById('imgPreviewDark').src = darkUrl;
    }

    function syncColor(areaNum, val) {
      if (!val.startsWith('#') && val.length === 6) val = '#' + val;
      document.getElementById('cp_area_' + areaNum).value = val;
      document.getElementById('hex_area_' + areaNum).value = val;
      var stripe = document.getElementById('stripe_' + areaNum);
      if (stripe) stripe.style.background = val;
    }

    var ICONS_CATALOG = [
      { id: 'theater', tags: 'teatro maschera maschere recitazione scena', name: 'Maschere Teatrali', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M2 12c0 5 4 9 9 9s9-4 9-9-4-9-9-9-9 4-9 9z\"/><path d=\"M8 11v.01M14 11v.01M8 16c1.5-1 4.5-1 6 0\"/></svg>' },
      { id: 'ticket', tags: 'biglietto botteghino ingresso cassa teatro', name: 'Biglietto Teatrale', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M2 9a3 3 0 010 6v3a2 2 0 002 2h16a2 2 0 002-2v-3a3 3 0 010-6V6a2 2 0 00-2-2H4a2 2 0 00-2 2z\"/><line x1=\"13\" y1=\"3\" x2=\"13\" y2=\"21\" stroke-dasharray=\"2 2\"/></svg>' },
      { id: 'cash', tags: 'cassa contanti soldi pagamenti botteghino', name: 'Cassa & Soldi', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><rect x=\"2\" y=\"6\" width=\"20\" height=\"12\" rx=\"2\"/><circle cx=\"12\" cy=\"12\" r=\"2\"/><path d=\"M6 12h.01M18 12h.01\"/></svg>' },
      { id: 'user-plus', tags: 'socio iscrizione domanda nuovo utente', name: 'Nuovo Socio', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2\"/><circle cx=\"8.5\" cy=\"7\" r=\"4\"/><line x1=\"20\" y1=\"8\" x2=\"20\" y2=\"14\"/><line x1=\"23\" y1=\"11\" x2=\"17\" y2=\"11\"/></svg>' },
      { id: 'users', tags: 'soci allievi assemblea persone gruppo minori', name: 'Gruppo Soci', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2\"/><circle cx=\"9\" cy=\"7\" r=\"4\"/><path d=\"M23 21v-2a4 4 0 00-3-3.87\"/><path d=\"M16 3.13a4 4 0 010 7.75\"/></svg>' },
      { id: 'book-open', tags: 'libro soci registro archivio verbale statuto', name: 'Libro Soci', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z\"/><path d=\"M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z\"/></svg>' },
      { id: 'academic', tags: 'scuola corso laboratorio allievi bambini docenti', name: 'Laboratorio Corsi', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M22 10v6M2 10l10-5 10 5-10 5z\"/><path d=\"M6 12v5c3 3 9 3 12 0v-5\"/></svg>' },
      { id: 'film', tags: 'spettacolo cartellone replica scena palcoscenico', name: 'Spettacolo Teatrale', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><rect x=\"2\" y=\"2\" width=\"20\" height=\"20\" rx=\"2.18\"/><line x1=\"7\" y1=\"2\" x2=\"7\" y2=\"22\"/><line x1=\"17\" y1=\"2\" x2=\"17\" y2=\"22\"/><line x1=\"2\" y1=\"12\" x2=\"22\" y2=\"12\"/><line x1=\"2\" y1=\"7\" x2=\"7\" y2=\"7\"/><line x1=\"2\" y1=\"17\" x2=\"7\" y2=\"17\"/><line x1=\"17\" y1=\"17\" x2=\"22\" y2=\"17\"/><line x1=\"17\" y1=\"7\" x2=\"22\" y2=\"7\"/></svg>' },
      { id: 'utensils', tags: 'cena delitto tavoli ristorante cibo evento', name: 'Cena con Delitto', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M18 2v20M21 15V2a5 5 0 00-5 5v3a2 2 0 002 2h3zM3 2v7c0 1.1.9 2 2 2h2a2 2 0 002-2V2M5 11v11\"/></svg>' },
      { id: 'credit-card', tags: 'pos carta credito bonifico satispay pagamento', name: 'POS & Carte', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><rect x=\"1\" y=\"4\" width=\"22\" height=\"16\" rx=\"2\"/><line x1=\"1\" y1=\"10\" x2=\"23\" y2=\"10\"/></svg>' },
      { id: 'calendar', tags: 'calendario date orario appuntamenti assemblea', name: 'Calendario Eventi', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\"/><line x1=\"16\" y1=\"2\" x2=\"16\" y2=\"6\"/><line x1=\"8\" y1=\"2\" x2=\"8\" y2=\"6\"/><line x1=\"3\" y1=\"10\" x2=\"21\" y2=\"10\"/></svg>' },
      { id: 'id-card', tags: 'tessera uilt socio qr codice badge', name: 'Tessera APS / UILT', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><rect x=\"2\" y=\"4\" width=\"20\" height=\"16\" rx=\"2\"/><circle cx=\"8\" cy=\"11\" r=\"3\"/><path d=\"M14 9h4M14 13h4M5 18a4 4 0 016 0\"/></svg>' },
      { id: 'form', tags: 'form modulo iscrizione builder campi', name: 'Modulo Form Builder', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M7 8h10M7 12h10M7 16h6\"/></svg>' },
      { id: 'mail', tags: 'email resend notifica messaggio template', name: 'Template Email', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z\"/><polyline points=\"22,6 12,13 2,6\"/></svg>' },
      { id: 'receipt', tags: 'ricevuta quietanza fiscale cassa contabilità', name: 'Ricevuta Fiscale', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1z\"/><line x1=\"8\" y1=\"6\" x2=\"16\" y2=\"6\"/><line x1=\"8\" y1=\"10\" x2=\"16\" y2=\"10\"/></svg>' },
      { id: 'award', tags: 'attestato premio riconoscimento uilt runts', name: 'Riconoscimento / UILT', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"8\" r=\"7\"/><polyline points=\"8.21 13.89 7 23 12 20 17 23 15.79 13.88\"/></svg>' },
      { id: 'lock', tags: 'privacy gdpr sicurezza lucchetto consensi tutela', name: 'Privacy GDPR', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><rect x=\"3\" y=\"11\" width=\"18\" height=\"11\" rx=\"2\"/><path d=\"M7 11V7a5 5 0 0110 0v4\"/></svg>' },
      { id: 'shield', tags: 'sicurezza ruoli operatori permessi rbac admin', name: 'Sicurezza & Ruoli', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z\"/></svg>' },
      { id: 'heart', tags: 'volontari aps promozione sociale solidarietà cuore', name: 'Volontari & Cuore', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z\"/></svg>' },
      { id: 'star', tags: 'evidenza preferito recensione primo piano stella', name: 'Stella & Evidenza', svg: '<svg width=\"22\" height=\"22\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><polygon points=\"12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2\"/></svg>' }
    ];

    function renderIconCatalog(list) {
      var grid = document.getElementById('iconCatalogGrid');
      var html = '';
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        html += '<div class="icon-catalog-item" onclick="selectCatalogIcon(\'' + it.id + '\', \'' + it.name + '\')" title="' + it.name + '">';
        html += '<div style="color: #D98295;">' + it.svg + '</div>';
        html += '<span class="icon-item-label">' + it.name + '</span>';
        html += '</div>';
      }
      grid.innerHTML = html;
    }

    function filterIconCatalog(query) {
      var q = query.toLowerCase().trim();
      if (!q) {
        renderIconCatalog(ICONS_CATALOG);
        return;
      }
      var filtered = [];
      for (var i = 0; i < ICONS_CATALOG.length; i++) {
        var it = ICONS_CATALOG[i];
        if (it.tags.indexOf(q) !== -1 || it.name.toLowerCase().indexOf(q) !== -1) {
          filtered.push(it);
        }
      }
      renderIconCatalog(filtered);
    }

    function selectCatalogIcon(id, name) {
      for (var i = 0; i < ICONS_CATALOG.length; i++) {
        if (ICONS_CATALOG[i].id === id) {
          document.getElementById('iconSelectedBox').style.display = 'flex';
          document.getElementById('iconSelectedIcon').innerHTML = ICONS_CATALOG[i].svg;
          document.getElementById('iconSelectedName').innerText = name + ' (' + id + ')';
          break;
        }
      }
    }

    renderIconCatalog(ICONS_CATALOG);
  </script>
  `;
}
