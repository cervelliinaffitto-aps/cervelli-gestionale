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
import { barraSalva } from "../shared/barra-salva.js";
import { stili62 } from "./6-2-stili.js";
import { script62 } from "./6-2-script.js";
import { SCRIPT_SCHEDE } from "./6-2-schede.js";
// Pacchetto R1: stili, script del selettore icone e schede apribili stanno in 6-2-stili.js, 6-2-script.js e 6-2-schede.js.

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
    : (messaggi.successo ? "✓ Salvato" : "");

  const categorieHtml = CATEGORIE_ICONE.map(c => `
    <button type="button" class="icon-cat-btn ${c.id === "tutte" ? "active" : ""}" onclick="filterByCategory('${c.id}', this)">
      ${c.label}
    </button>
  `).join("");

  return `
  ${stili62(s)}

  <div class="brand-container">
    <div class="brand-header">
      <h1>Aspetto, Colori Macro-Aree & Brand</h1>
      <p>Personalizzazione dell'identità visiva per il gestionale e per il portale pubblico (Bibbia v2.4, sez. 6.2).</p>
    </div>

       <!-- Toast Fluttuante in Sovraimpressione (sempre visibile ovunque ti trovi) -->
    <div id="toastSuccesso" style="display: ${testoSuccesso ? 'flex' : 'none'}; position: fixed; top: 25px; right: 25px; z-index: 99999; background: #064e3b; color: #ecfdf5; border: 1px solid #10b981; padding: 14px 24px; border-radius: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.6); font-family: 'Outfit', sans-serif; font-size: 0.95rem; font-weight: 600; align-items: center; gap: 12px; backdrop-filter: blur(10px); transition: all 0.3s ease;">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
      <span id="toastSuccessoTesto">${testoSuccesso || '✓ Salvato'}</span>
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

      <!-- Barra «Hai modifiche non salvate» (Pacchetto I1-sexies, shared/barra-salva.js) -->
      ${barraSalva({ formId: "formBrand", colore: s.colore_primario || "#D98295", testoPulsante: "Salva", chiaveScroll: "scroll_pos_brand" })}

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

  ${script62()}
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
