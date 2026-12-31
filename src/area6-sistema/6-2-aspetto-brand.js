/**
 * Sezione 6.2: Aspetto, Colori Macro-Aree & Brand
 * Bibbia v2.4 - Gestione completa logo, zoom, scala font, colori testi, colori ed icone macro-aree con descrizioni
 * Connesso all'archivio universale Lucide ed Emoji da src/shared/archivio-icone.js
 */

import { ARCHIVIO_ICONE, CATEGORIE_ICONE, getIconSvg } from "../shared/archivio-icone.js";
import { cardSocial } from "../shared/social.js";
import { bloccoDatiExtra } from "../shared/dati-extra.js";
import { cardTemiLoghi } from "../shared/aspetto-temi.js";
import { cardFont } from "../shared/font-media.js";

// Pacchetto I1-ter: «schedaInterna» (Legenda colori) entra nel modulo e si salva con «Salva Impostazioni Brand»;
// «schedeDopo» (Protezione dei moduli pubblici, che ha moduli propri) sta fuori dal modulo ma è numerata e
// apribile come le altre, e resta sempre l'ultima.
// Pacchetto I1-quater: icona e colore di ogni scheda di 6.2, scelti dall'archivio icone come per le Macro-Aree.
// Chiavi in impostazioni_gestionale: scheda62_icona_<id> e scheda62_colore_<id>. Il colore resta solo sull'icona.
export const SCHEDE_62 = [
  { id: 'dati-istituzionali', icona: 'landmark', colore: '#3B82F6' },
  { id: 'temi-loghi', icona: 'palette', colore: '#A855F7' },
  { id: 'caratteri-font', icona: 'scroll', colore: '#F59E0B' },
  { id: 'macro-aree', icona: 'masks', colore: '#10B981' },
  { id: 'canali-social', icona: 'globe', colore: '#EC4899' },
  { id: 'legenda-colori', icona: 'sparkles', colore: '#EAB308' },
  { id: 'antispam', icona: 'shield-check', colore: '#EF4444' }
];
const chiaveScheda = (id) => id.replace(/-/g, '_');
export const CHIAVI_SCHEDE_62 = SCHEDE_62.flatMap(x => [`scheda62_icona_${chiaveScheda(x.id)}`, `scheda62_colore_${chiaveScheda(x.id)}`]);
// Il salvataggio accetta solo un id dell'archivio e un colore #RRGGBB
export function valoreSchedaValido(k, v) {
  if (k.startsWith('scheda62_colore_')) return /^#[0-9a-f]{6}$/i.test(v);
  return ARCHIVIO_ICONE.some(i => i.id === v);
}

export function renderAspettoBrandView(settings = {}, messaggi = {}, { schedaInterna = '', schedeDopo = '' } = {}) {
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
    body.light-theme .brand-header p { color: #475569; }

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
      <p>Personalizzazione dell'identità visiva per il gestionale e per il portale pubblico (Bibbia v2.4, sez. 6.2).</p>
    </div>

       <!-- Toast Fluttuante in Sovraimpressione (sempre visibile ovunque ti trovi) -->
    <div id="toastSuccesso" style="display: ${testoSuccesso ? 'flex' : 'none'}; position: fixed; top: 25px; right: 25px; z-index: 99999; background: #064e3b; color: #ecfdf5; border: 1px solid #10b981; padding: 14px 24px; border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.6); font-family: 'Outfit', sans-serif; font-size: 0.95rem; font-weight: 600; align-items: center; gap: 12px; backdrop-filter: blur(10px); transition: all 0.3s ease;">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
      <span id="toastSuccessoTesto">${testoSuccesso || 'Impostazioni grafiche e brand salvate su Cloudflare D1!'}</span>
    </div>


    <form method="POST" action="/admin/config/aspetto" id="formBrand">

      <!-- BLOCCO 1: IDENTITA APS & DATI LEGALI -->
      <div class="brand-card" id="dati-istituzionali">
        <div class="brand-card-title">
          <svg width="22" height="22" fill="none" stroke="${s.colore_primario || "#D98295"}" stroke-width="2" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          <span>Dati Istituzionali & Legali APS</span>
        </div>
        <div class="brand-card-subtitle">Informazioni utilizzate nei documenti ufficiali, ricevute, email e footer del portale.</div>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label" for="f62_nome_aps">Nome Ufficiale APS</label>
            <input id="f62_nome_aps" type="text" name="nome_aps" class="form-input" value="${s.nome_aps || "Cervelli in Affitto APS"}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="f62_payoff_aps">Payoff / Sottotitolo</label>
            <input id="f62_payoff_aps" type="text" name="payoff_aps" class="form-input" value="${s.payoff_aps || "Compagnia Teatrale & APS"}" />
          </div>
        </div>

        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label" for="f62_email_contatto">Email Ufficiale</label>
            <input id="f62_email_contatto" type="email" name="email_contatto" class="form-input" value="${s.email_contatto || "cervelliinaffitto.aps@gmail.com"}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="f62_dominio_ufficiale">Dominio del Portale</label>
            <input id="f62_dominio_ufficiale" type="text" name="dominio_ufficiale" class="form-input" value="${s.dominio_ufficiale || "cervelliinaffitto-aps.it"}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="f62_telefono_aps">Telefono / WhatsApp</label>
            <input id="f62_telefono_aps" type="text" name="telefono_aps" class="form-input" value="${s.telefono_aps || ""}" placeholder="+39 ..." />
          </div>
        </div>

        <div style="font-size:0.8rem;color:#a1a1aa;margin-bottom:0.75rem;">🧾 Logo, testi, firma e nota fiscale delle ricevute si impostano in <a href="/admin?view=5-3" style="color:inherit;font-weight:600;">5.3 Builder Tessera &amp; Ricevute</a>.</div>

        <div style="font-size:0.8rem;color:#a1a1aa;background:#0d0e13;border:1px solid #232634;border-radius:8px;padding:0.6rem 0.8rem;">
          🔗 Indirizzo del gestionale (rilevato da solo, serve ai link delle email): <b>${escAttr(s.indirizzo_gestionale || "non ancora rilevato")}</b>
        </div>
${bloccoDatiExtra(s)}
      </div>

      <!-- BLOCCO 2: TEMI, LOGHI E LEGGIBILITÀ (shared/aspetto-temi.js) -->
      ${cardTemiLoghi(s)}

      <!-- BLOCCO 2-bis: CARATTERI (FONT) (shared/font-media.js) -->
      ${cardFont(s)}

      <!-- BLOCCO 3: LE 6 MACRO-AREE GESTIONALI (colori del tema scuro E del tema chiaro, Pacchetto F) -->
      <div class="brand-card" id="macro-aree">
        <div class="brand-card-title">
          <svg width="22" height="22" fill="none" stroke="${s.colore_primario || "#D98295"}" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          <span>Icone & Colori delle 6 Macro-Aree</span>
        </div>
        <div class="brand-card-subtitle">Ogni Macro-Area ha nome, descrizione HUB, icona e un colore per ciascun tema. Nel tema chiaro, se lasci vuoto, si usa lo stesso colore del tema scuro. Sotto ogni colore c'è il controllo del contrasto (minimo 4,5 a 1).</div>

        ${macroAree.map(area => {
          const currentColor = s[`colore_${area.key}`] || area.defaultColor;
          const currentName = s[`nome_${area.key}`] || area.defaultName;
          const currentDesc = s[`descrizione_${area.key}`] || area.defaultDesc;
          const currentIconId = s[`icona_${area.key}`] || area.defaultIcon;
          const coloreChiaro = /^#[0-9a-f]{6}$/i.test(s[`chiaro_colore_${area.key}`] || '') ? s[`chiaro_colore_${area.key}`] : '';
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

            <div class="form-grid-3">
              <div class="form-group">
                <label class="form-label" for="f62_nome_${area.key}">Titolo Ufficiale Macro-Area</label>
                <input id="f62_nome_${area.key}" type="text" name="nome_${area.key}" class="form-input" value="${currentName}" oninput="updateAreaName('${area.key}', this.value)" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="hex_${area.key}">🌙 Colore nel tema scuro</label>
                <div class="color-picker-row">
                  <input type="color" id="picker_${area.key}" aria-label="Selettore colore della Macro-Area ${area.num}" class="color-swatch-input" value="${currentColor}" oninput="syncAreaColor('${area.key}', this.value)" />
                  <input type="text" id="hex_${area.key}" name="colore_${area.key}" class="form-input color-hex-text" value="${currentColor}" oninput="syncAreaHex('${area.key}', this.value)" />
                  <input type="hidden" id="input_icon_${area.key}" name="icona_${area.key}" value="${currentIconId}" />
                </div>
                <div class="form-hint" id="contr_s_${area.key}" aria-live="polite"></div>
              </div>
              <div class="form-group">
                <label class="form-label" for="hexc_${area.key}">☀️ Colore nel tema chiaro</label>
                <div class="color-picker-row">
                  <input type="color" id="pickerc_${area.key}" aria-label="Selettore colore della Macro-Area ${area.num} nel tema chiaro" class="color-swatch-input" value="${coloreChiaro || currentColor}" oninput="syncChiaro('${area.key}', this.value, true)" />
                  <input type="text" id="hexc_${area.key}" name="chiaro_colore_${area.key}" class="form-input color-hex-text" value="${coloreChiaro}" placeholder="${currentColor}" maxlength="7" oninput="syncChiaro('${area.key}', this.value, false)" />
                </div>
                <div class="form-hint" id="contr_c_${area.key}" aria-live="polite"></div>
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" for="f62_descrizione_${area.key}">Descrizione per la Card dell'HUB</label>
              <input id="f62_descrizione_${area.key}" type="text" name="descrizione_${area.key}" class="form-input" value="${currentDesc}" placeholder="Una frase breve" />
            </div>
          </div>`;
        }).join("")}
      </div>

      <!-- BLOCCO 4: CANALI SOCIAL (Pacchetto H, shared/social.js) -->
      ${cardSocial(s, s.colore_primario || "#D98295")}

      <!-- BLOCCO 5: LEGENDA COLORI (Pacchetto I1-ter, shared/legenda-colori.js) -->
      ${schedaInterna}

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
    <div class="schede-62-extra">${schedeDopo}</div>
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
        <input type="text" id="iconSearchInput" class="icon-search-bar" placeholder="🔍 Cerca icona (es. maschere)" oninput="filterModalIcons()" />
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

    // Pacchetto F: controllo contrasto dei colori Macro-Area su sfondo scuro e chiaro
    function _lum(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { var v = parseInt(h.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
    function _cr(a, b) { var x = _lum(a), y = _lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
    function contrastoArea(areaKey) {
      var sc = (document.getElementById('hex_' + areaKey) || {}).value || '';
      var hc = document.getElementById('hexc_' + areaKey), ch = (hc && (hc.value.trim() || hc.placeholder)) || '';
      if (hc && !hc.value.trim()) hc.placeholder = sc;
      [['contr_s_', sc, '#111218'], ['contr_c_', ch, '#FFFFFF']].forEach(function (x) {
        var box = document.getElementById(x[0] + areaKey); if (!box) return;
        if (!/^#[0-9a-f]{6}$/i.test(x[1])) { box.textContent = 'Formato: #RRGGBB'; return; }
        var c = _cr(x[1], x[2]);
        box.textContent = 'Contrasto ' + c.toFixed(1).replace('.', ',') + ':1 ' + (c >= 4.5 ? '✓ leggibile anche come testo' : '· come testo verrà schiarito/scurito in automatico');
        box.style.color = c >= 4.5 ? '#34d399' : '#fbbf24';
      });
    }
    function syncChiaro(areaKey, val, daPicker) {
      var hex = document.getElementById('hexc_' + areaKey), pk = document.getElementById('pickerc_' + areaKey);
      if (daPicker) { hex.value = val.toUpperCase(); }
      else { var v = val.trim(); if (v && v[0] !== '#') v = '#' + v; if (/^#[0-9a-f]{6}$/i.test(v)) pk.value = v; }
      contrastoArea(areaKey);
    }
    document.addEventListener('DOMContentLoaded', function () { ['area_1', 'area_2', 'area_3', 'area_4', 'area_5', 'area_6'].forEach(contrastoArea); });

    function syncAreaColor(areaKey, val) {
      setTimeout(function () { contrastoArea(areaKey); }, 0);
      var hex = document.getElementById("hex_" + areaKey);
      if (hex) hex.value = val.toUpperCase();
      var badge = document.getElementById("badge_prev_" + areaKey);
      if (badge) badge.style.backgroundColor = val;
    }

    function syncAreaHex(areaKey, val) {
      setTimeout(function () { contrastoArea(areaKey); }, 0);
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
      // Pacchetto I1-quater: icona di una scheda di 6.2
      if (currentTargetAreaKey.indexOf('scheda:') === 0) {
        var kS = currentTargetAreaKey.slice(7);
        var inS = document.getElementById('scheda62_icona_' + kS); if (inS) inS.value = item.id;
        if (window.disegnaIconaScheda) window.disegnaIconaScheda(kS);
        closeIconPicker();
        return;
      }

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
  <script>var SCHEDE_62_ICONE = ${JSON.stringify(SCHEDE_62.map(x => {
    const k = chiaveScheda(x.id);
    const ic = ARCHIVIO_ICONE.some(i => i.id === s[`scheda62_icona_${k}`]) ? s[`scheda62_icona_${k}`] : x.icona;
    const col = /^#[0-9a-f]{6}$/i.test(s[`scheda62_colore_${k}`] || '') ? s[`scheda62_colore_${k}`] : x.colore;
    return { id: x.id, k, icona: ic, colore: col };
  })).replace(/</g, '\\u003c')};</script>
  ${SCRIPT_SCHEDE}
  `;
}

// Pacchetto H-bis: escape per testi inseriti negli attributi e nelle textarea di 6.2
function escAttr(v) { return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

// Pacchetto H-bis - SCHEDE APRIBILI E NUMERATE DA SOLE.
// Ogni «brand-card» del modulo diventa una scheda chiusa con il titolo cliccabile; il numero (1., 2., 3. …) segue
// l'ordine in pagina, quindi aggiungendo o spostando una scheda la numerazione si sistema da sola.
// Le schede aperte restano aperte dopo «Salva» (memoria della scheda del browser). Se un campo obbligatorio è vuoto
// in una scheda chiusa, la scheda si apre da sola per mostrarlo.
const SCRIPT_SCHEDE = `
  <style>
    #formBrand > .brand-card, .schede-62-extra > .brand-card { padding: 0; overflow: hidden; margin-bottom: 1rem; }
    #formBrand > .brand-card > .brand-card-title, .schede-62-extra > .brand-card > .brand-card-title { margin: 0; }
    .scheda-apri { all: unset; box-sizing: border-box; width: 100%; display: flex; align-items: center; gap: 0.6rem; padding: 1.15rem 1.5rem; cursor: pointer; color: inherit; font: inherit; }
    .scheda-apri:hover { background: rgba(255,255,255,0.03); }
    .scheda-apri:focus-visible { outline: 3px solid #60A5FA; outline-offset: -3px; border-radius: 14px; }
    .scheda-freccia { margin-left: auto; display: inline-flex; transition: transform .2s ease; opacity: .8; }
    .brand-card.aperta .scheda-freccia { transform: rotate(180deg); }
    .scheda-corpo { padding: 0.25rem 1.75rem 1.75rem; }
    .scheda-corpo[hidden] { display: none !important; }
    .scheda-icona { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; flex: 0 0 22px; }
    .scheda-icona-riga { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; font-size: 0.78rem; color: #a1a1aa; padding: 0.5rem 0.75rem; margin: 0 0 1rem; border: 1px dashed #2d3040; border-radius: 9px; }
    .scheda-icona-ant { display: inline-flex; width: 30px; height: 30px; align-items: center; justify-content: center; border-radius: 8px; background: rgba(255,255,255,0.05); }
    .scheda-icona-btn { background: #181922; border: 1px solid #2d3040; color: #e4e4e7; padding: 0.3rem 0.7rem; border-radius: 7px; font-size: 0.78rem; cursor: pointer; }
    .scheda-icona-riga label { display: inline-flex; align-items: center; gap: 0.35rem; }
    .scheda-icona-riga input[type=color] { width: 34px; height: 26px; padding: 0; border: 1px solid #2d3040; border-radius: 6px; background: none; cursor: pointer; }
    .scheda-icona-riga small { margin-left: auto; color: #71717a; }
    body.light-theme .scheda-icona-riga { border-color: #cbd5e1; color: #475569; }
    body.light-theme .scheda-icona-btn { background: #fff; border-color: #cbd5e1; color: #0f172a; }
    body.light-theme .scheda-icona-ant { background: #f1f5f9; }
    .schede-comandi { display: flex; gap: 0.5rem; justify-content: flex-end; margin: -1rem 0 1rem; }
    .schede-comandi button { background: transparent; border: 1px solid #33333a; color: inherit; border-radius: 8px; padding: 0.4rem 0.8rem; font-size: 0.82rem; cursor: pointer; }
    .schede-comandi button:focus-visible { outline: 3px solid #60A5FA; outline-offset: 2px; }
    @media (max-width: 768px) { .dx-riga, .soc-altro { grid-template-columns: 1fr !important; } }
  </style>
  <script>
    (function () {
      var form = document.getElementById('formBrand');
      if (!form) return;
      var CHIAVE = 'f62_schede_aperte';
      var aperte = [];
      try { aperte = JSON.parse(sessionStorage.getItem(CHIAVE) || '[]'); } catch (e) {}
      var hash = location.hash.slice(1);
      var extra = document.querySelector('.schede-62-extra');
      var figli = Array.prototype.slice.call(form.children).concat(extra ? Array.prototype.slice.call(extra.children) : []);
      var schede = figli.filter(function (el) { return el.classList.contains('brand-card'); });
      function imposta(s, ap) {
        s.corpo.hidden = !ap;
        s.btn.setAttribute('aria-expanded', ap ? 'true' : 'false');
        s.card.classList.toggle('aperta', ap);
      }
      function ricorda() {
        try { sessionStorage.setItem(CHIAVE, JSON.stringify(elenco.filter(function (s) { return !s.corpo.hidden; }).map(function (s) { return s.card.id; }))); } catch (e) {}
      }
      // Pacchetto I1-quater: icona colorata e modificabile per ogni scheda (stesso archivio delle Macro-Aree)
      var CONF = (window.SCHEDE_62_ICONE || []);
      function trova(k) { return CONF.find(function (x) { return x.k === k; }); }
      function htmlIcona(id, col) {
        var it = (typeof iconDb !== 'undefined' ? iconDb : []).find(function (x) { return x.id === id; });
        if (!it) return '';
        if (it.isEmoji && it.char) return '<span style="font-size:20px;line-height:1">' + it.char + '</span>';
        // Pacchetto I1-quinquies: l'SVG eredita sempre il colore scelto (lo span lo riceve; il tema chiaro non lo cambia più)
        return String(it.svg || '').replace('<svg ', '<svg width="22" height="22" aria-hidden="true" style="color:inherit" ');
      }
      window.disegnaIconaScheda = function (k) {
        var c = trova(k); if (!c) return;
        var ic = document.getElementById('scheda62_icona_' + k), co = document.getElementById('scheda62_colore_' + k);
        var id = ic ? ic.value : c.icona, col = co ? co.value : c.colore;
        document.querySelectorAll('[data-icona-scheda="' + k + '"]').forEach(function (el) { el.style.color = col; el.innerHTML = htmlIcona(id, col); });
      };
      function aggiungiIcona(card, btn, corpo) {
        var c = CONF.find(function (x) { return x.id === card.id; }); if (!c) return;
        // icona iniziale del titolo: un SVG oppure una emoji (🌗, 🔤 …) prima del testo
        var primo = btn.firstElementChild, vecchia = null;
        if (primo && (primo.tagName.toLowerCase() === 'svg' || (primo.tagName === 'SPAN' && !/[A-Za-zÀ-ú0-9]/.test(primo.textContent) && primo.textContent.trim().length <= 4))) vecchia = primo;
        var sp = document.createElement('span');
        sp.className = 'scheda-icona'; sp.setAttribute('data-icona-scheda', c.k); sp.setAttribute('aria-hidden', 'true');
        if (vecchia) vecchia.replaceWith(sp); else btn.insertBefore(sp, btn.firstChild);
        var riga = document.createElement('div');
        riga.className = 'scheda-icona-riga';
        riga.innerHTML = '<span class="scheda-icona-ant" data-icona-scheda="' + c.k + '" aria-hidden="true"></span>' +
          '<span>Icona di questa scheda</span>' +
          '<button type="button" class="scheda-icona-btn">Cambia icona</button>' +
          '<label>Colore <input type="color" id="scheda62_colore_' + c.k + '" name="scheda62_colore_' + c.k + '" form="formBrand" value="' + c.colore + '"></label>' +
          '<input type="hidden" id="scheda62_icona_' + c.k + '" name="scheda62_icona_' + c.k + '" form="formBrand" value="' + c.icona + '">' +
          '<small>Si salva con «Salva».</small>';
        riga.querySelector('button').addEventListener('click', function () { openIconPicker('scheda:' + c.k); });
        riga.querySelector('input[type=color]').addEventListener('input', function () { window.disegnaIconaScheda(c.k); });
        corpo.insertBefore(riga, corpo.firstChild);
        window.disegnaIconaScheda(c.k);
      }
      var elenco = schede.map(function (card, i) {
        var n = i + 1;
        if (!card.id) card.id = 'scheda-62-' + n;
        var t = card.querySelector('.brand-card-title');
        if (!t) return null;
        var spans = t.querySelectorAll('span');
        var lab = spans[spans.length - 1];
        if (lab) lab.textContent = n + '. ' + lab.textContent.replace(/^\\s*\\d+(\\.\\d+)?\\s*[.)]\\s*/, '');
        var corpo = document.createElement('div');
        corpo.className = 'scheda-corpo';
        corpo.id = card.id + '-corpo';
        while (t.nextSibling) corpo.appendChild(t.nextSibling);
        card.appendChild(corpo);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'scheda-apri';
        btn.setAttribute('aria-controls', corpo.id);
        while (t.firstChild) btn.appendChild(t.firstChild);
        aggiungiIcona(card, btn, corpo); // prima della freccia: sostituisce solo l'icona iniziale del titolo
        var fr = document.createElement('span');
        fr.className = 'scheda-freccia';
        fr.setAttribute('aria-hidden', 'true');
        fr.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
        btn.appendChild(fr);
        t.appendChild(btn);
        var s = { card: card, corpo: corpo, btn: btn };
        imposta(s, aperte.indexOf(card.id) >= 0 || hash === card.id || hash === corpo.id);
        btn.addEventListener('click', function () { imposta(s, corpo.hidden); ricorda(); });
        return s;
      }).filter(Boolean);
      CONF.forEach(function (c) { window.disegnaIconaScheda(c.k); }); // ora i titoli sono in pagina
      if (!elenco.length) return;
      var cmd = document.createElement('div');
      cmd.className = 'schede-comandi';
      cmd.innerHTML = '<button type="button" data-tutte="1">Apri tutte</button><button type="button" data-tutte="0">Chiudi tutte</button>';
      cmd.addEventListener('click', function (ev) {
        var b = ev.target.closest('button'); if (!b) return;
        elenco.forEach(function (s) { imposta(s, b.getAttribute('data-tutte') === '1'); });
        ricorda();
      });
      form.insertBefore(cmd, elenco[0].card);
      // Campo obbligatorio vuoto dentro una scheda chiusa: la apre prima che il browser lo segnali
      form.addEventListener('invalid', function (ev) {
        var s = elenco.find(function (x) { return x.card.contains(ev.target); });
        if (s && s.corpo.hidden) { imposta(s, true); ricorda(); }
      }, true);
      form.addEventListener('submit', ricorda);
      var bersaglio = elenco.find(function (s) { return s.card.id === hash; });
      if (bersaglio) bersaglio.card.scrollIntoView({ block: 'start' });
    })();
  </script>`;