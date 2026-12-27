/**
 * Cervelli in Affitto APS - Gestionale Ufficiale
 * Router principale modulare: smistamento URL, sessioni e gestione D1
 */

import { renderSidebar } from './sidebar.js';
import { renderPlaceholder, renderMacroAreaHub } from './placeholder.js';
import { renderDomandeView } from './area1-soci/1-1-domande.js';
import { renderLibroSociView } from './area1-soci/1-2-libro-soci.js';
import { loadRegistroVolontariView, handleVolontariPost } from './area1-soci/1-3-registro-volontari.js';
import { loadRegistroMinoriView, handleMinoriPost } from './area1-soci/1-4-registro-minori.js';
import { loadTessereQuoteView, handleTessereQuotePost, registraQuotaDaDelibera } from './area1-soci/1-5-tessere-quote.js';
import { temaChiaroCss } from './shared/tema-chiaro.js';
import { renderAspettoBrandView } from './area6-sistema/6-2-aspetto-brand.js';
import { renderWizardIscrizione, handleIscrizionePost } from './public-forms/wizard-iscrizione.js';
import { emailEventoSocio } from './shared/notifiche-email.js';
import { gestisciResetPassword } from './shared/reset-password.js';
import { loadFormBuilderView, handleFormBuilderPost } from './area5-builder/5-1-form-builder.js';
import { renderModuloPubblico, handleModuloPubblicoPost } from './public-forms/modulo-pubblico.js';
import { loadTemplateEmailView, handleTemplateEmailPost } from './area5-builder/5-2-template-email.js';
import { loadBuilderRicevuteView, handleBuilderRicevutePost } from './area5-builder/5-3-builder-ricevute.js';
import { STILE_CAMPI_PREDEFINITI, SCRIPT_CAMPI_PREDEFINITI } from './shared/campi-predefiniti.js';
import { gestisciMedia, CHIAVI_FONT } from './shared/font-media.js';
import { loadDatiLegaliView, handleLegalePost, gestisciPagineLegali } from './area6-sistema/6-6-dati-legali.js';
import { loadUtentiPermessiView, handleUtentiPost } from './area6-sistema/6-1-utenti-permessi.js';
import { loadRegistroAttivitaView, handleRegistroGet } from './area6-sistema/6-4-registro-attivita.js';
import {
  assicuraSchemaAccessi, verificaPassword, nuovaPassword, MAX_TENTATIVI, BLOCCO_MINUTI, puo, puoArea, eSuperAdmin, nomeRuolo,
  paginaDaVista, etichettaPagina, regolaRotta, daRegistrare, riferimentoRichiesta, registraAttivita, esitoRisposta, segnaAttivita, chiOnline, avatarHtml
} from './shared/sicurezza-accessi.js';
import { descriviRichiesta, conEsito } from './shared/descrizioni-registro.js';
import { SOCIAL_PREDEFINITI, CHIAVI_SOCIAL } from './shared/social.js';
import { meseInizio, annoSocialeCorrente, etichettaAnno, sqlAnnoSociale } from './shared/anno-sociale.js';
import { applicaTema, temaDaRichiesta, testaAccessibile, linkSaltaContenuto, controlliTesto, scriptControlliTesto, paginaSemplice, paginaAccessibilita, CHIAVI_TEMI, COOKIE_TEMA } from './shared/aspetto-temi.js';

const SESSION_COOKIE = "cervelli_admin_session";
// Password: sale individuale per utente in shared/sicurezza-accessi.js (i vecchi sali fissi servono solo a convertire le password al primo accesso)

const DEFAULT_SETTINGS = {
  nome_aps: "Cervelli in Affitto APS",
  payoff_aps: "Compagnia Teatrale & APS",
  email_contatto: "info@cervelliinaffitto-aps.it",
  dominio_ufficiale: "cervelliinaffitto-aps.it",
  // Pacchetto H: nessun logo di riserva su Google Drive. I loghi si caricano in 6.2 (📤 Carica logo) e stanno su R2;
  // se manca, al posto dell'immagine resta scritto il nome dell'associazione.
  logo_url: "",
  logo_negativo_url: "",
  // Anno sociale APS: dal 1° novembre al 31 ottobre (vedi shared/anno-sociale.js)
  anno_sociale_mese_inizio: "11",
  ...SOCIAL_PREDEFINITI,
  logo_size: "80",
  logo_zoom: "100",
  colore_primario: "#D98295",
  colore_testo_primario: "#F4F4F5",
  colore_area_1: "#1E40AF",
  colore_area_2: "#15803D",
  colore_area_3: "#881337",
    colore_area_4: "#B45309",
  colore_area_5: "#6B21A8",
  colore_area_6: "#334155",
  nome_area_1: "Vita Associativa & Soci",
  nome_area_2: "Corsi & Didattica",
  nome_area_3: "Teatro & Spettacoli",
  nome_area_4: "Gestione Economica & RUNTS",
  nome_area_5: "Builder & Contenuti",
  nome_area_6: "Amministrazione & Sistema",
  icona_area_1: "users",
  icona_area_2: "calendar",
  icona_area_3: "masks",
  icona_area_4: "file-spreadsheet",
  icona_area_5: "tool",
  icona_area_6: "settings",
  tessera_prefisso: "2026-",
  tessera_cifre: "4",
  tessera_prossimo_num: "1",
  quota_ordinaria: "10.00",
  quota_ridotta: "5.00",
  quota_sostenitore: "25.00"
};

function parseCookies(cookieHeader) {
  const list = {};
  if (!cookieHeader) return list;
  cookieHeader.split(";").forEach(cookie => {
    let [name, ...rest] = cookie.split("=");
    name = name.trim();
    if (!name) return;
    const value = rest.join("=").trim();
    list[name] = decodeURIComponent(value);
  });
  return list;
}

// Utente collegato (con ruolo e permessi). Calcolato una sola volta per richiesta.
const utentiPerRichiesta = new WeakMap();
async function getAdminUserFromSession(request, env) {
  if (utentiPerRichiesta.has(request)) return utentiPerRichiesta.get(request);
  const cookies = parseCookies(request.headers.get("Cookie") || "");
  const token = cookies[SESSION_COOKIE];
  let utente = null;
  if (token) {
    try {
      utente = await env.DB.prepare(
        "SELECT s.*, u.nome, u.cognome, u.email, u.ruolo, u.ruolo_id, u.avatar_colore, u.avatar_url, u.socio_id, u.ultima_attivita, r.nome AS ruolo_nome, r.permessi_json FROM sessioni_admin s JOIN utenti_gestionale u ON s.utente_id = u.id LEFT JOIN ruoli_operatori r ON r.id = u.ruolo_id WHERE s.token = ? AND s.scadenza > datetime('now') AND u.attivo = 1"
      ).bind(token).first();
      if (utente) await segnaAttivita(env, utente);
    } catch (err) {
      console.error("Errore verifica sessione:", err);
      utente = null;
    }
  }
  utentiPerRichiesta.set(request, utente || null);
  return utente || null;
}

function paginaNegata(nome = '') {
  return `<div style="max-width: 640px; margin: 3rem auto; text-align: center; padding: 2.5rem 2rem; background: #111218; border: 1px solid #272a37; border-radius: 12px;">
    <div style="font-size: 2.5rem; margin-bottom: .8rem;" aria-hidden="true">🔒</div>
    <h2 style="font-family: 'Outfit', sans-serif; color: #f4f4f5; font-size: 1.35rem; margin-bottom: .5rem;">Sezione non disponibile per il tuo ruolo</h2>
    <p style="color: #a1a1aa; font-size: .95rem; line-height: 1.5;">${nome ? `Il tuo ruolo non comprende «${nome}». ` : ''}Se ti serve, chiedi a chi gestisce gli utenti (sezione 6.1) di aggiornare i tuoi permessi.</p>
    <p style="margin-top: 1.2rem;"><a href="/admin?view=dashboard" style="display:inline-block;background:#272a37;color:#fff;padding:.6rem 1.2rem;border-radius:6px;text-decoration:none;font-weight:600;">Torna alla Dashboard</a></p>
  </div>`;
}

// Con `request` restituisce le impostazioni nel tema di chi guarda (originali in settings._base)
async function caricaImpostazioni(env, request = null) {
  const base = await leggiImpostazioniD1(env);
  return request ? applicaTema(base, temaDaRichiesta(request)) : base;
}

async function leggiImpostazioniD1(env) {
  try {
    const res = await env.DB.prepare("SELECT chiave, valore FROM impostazioni_gestionale").all();
    if (!res || !res.results || res.results.length === 0) {
      return DEFAULT_SETTINGS;
    }
    const settings = { ...DEFAULT_SETTINGS };
    res.results.forEach(r => {
      settings[r.chiave] = r.valore;
    });
    return settings;
  } catch (err) {
    console.error("Errore caricamento impostazioni da D1:", err);
    return DEFAULT_SETTINGS;
  }
}

function renderAdminShell(contentHtml, currentView, settings, user, online = []) {
  const sidebarHtml = renderSidebar(currentView, settings, (id) => puo(user, id, 'v'));
  const pulisci = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Ora dell'ultima attività in ora italiana (nel database è salvata in UTC)
  const oraItalia = (v) => {
    const d = new Date(String(v || '').replace(' ', 'T') + 'Z');
    return isNaN(d) ? '' : d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
  };
  // Passando sopra (o con il tasto Tab) compare il fumetto con nome e cognome, ruolo e ora dell'ultima attività
  const onlineHtml = online.length ? `<div class="online-cluster" role="group" aria-label="Chi è online: ${online.length} altri utenti">${online.slice(0, 5).map((o, i) => `<span class="online-av" tabindex="0" style="margin-left:${i ? '-8px' : '0'}">${avatarHtml(o, 30, 'border:2px solid #111218;')}<span class="online-dot"></span><span class="online-tip" role="tooltip"><strong>${pulisci(o.nome + ' ' + o.cognome)}</strong><span>${pulisci(nomeRuolo(o))}${oraItalia(o.ultima_attivita) ? ` · attivo alle ${oraItalia(o.ultima_attivita)}` : ''}</span></span></span>`).join('')}${online.length > 5 ? `<span class="online-av online-piu" tabindex="0">+${online.length - 5}<span class="online-tip" role="tooltip">${online.slice(5).map(o => `<strong>${pulisci(o.nome + ' ' + o.cognome)}</strong>`).join('')}</span></span>` : ''}</div>` : '';
  const primaryColor = settings.colore_primario || '#D98295';
  const txtPrimario = settings.colore_testo_primario || '#F4F4F5';

  const temaChiaro = settings._tema === 'chiaro';
  const coloreTestoAccento = settings.testo_primario || primaryColor;
  return `<!DOCTYPE html>
  <html lang="it">
  <head>
    ${testaAccessibile(settings, 'admin')}
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${settings.nome_aps} - Gestionale</title>

    <style>
      :root {
        --brand-primary: ${primaryColor};
        --brand-text-main: ${txtPrimario};
      }
      * { 
        box-sizing: border-box; 
        margin: 0; 
        padding: 0; 
        scrollbar-width: thin;
        scrollbar-color: #3f3f46 #0b0c10;
      }
      ::-webkit-scrollbar {
        width: 7px;
        height: 7px;
      }
      ::-webkit-scrollbar-track {
        background: #0b0c10;
      }
      ::-webkit-scrollbar-thumb {
        background: #272a37;
        border-radius: 4px;
        border: 1px solid #111218;
      }
      ::-webkit-scrollbar-thumb:hover {
        background: ${primaryColor};
      }

      body {
        font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
        background-color: ${settings.sfondo_pagina_scuro || '#0b0c10'};
        color: var(--brand-text-main);
        display: flex;
        min-height: 100vh;
        overflow-x: hidden;
      }
      .admin-layout {
        display: flex;
        width: 100%;
        min-height: 100vh;
      }
      .admin-main {
        flex: 1;
        display: flex;
        flex-direction: column;
        background-color: ${settings.sfondo_pagina_scuro || '#0b0c10'};
        min-width: 0;
      }
      .admin-topbar {
        min-height: 64px;
        flex-wrap: wrap;
        gap: 0.5rem 1rem;
        background: #111218;
        border-bottom: 1px solid #1e2029;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 2rem;
      }
      .topbar-left {
        display: flex;
        align-items: center;
        gap: 1rem;
      }
      .topbar-title {
        font-family: 'Outfit', sans-serif;
        font-size: 1.15rem;
        font-weight: 700;
        color: #f4f4f5;
        letter-spacing: -0.01em;
      }
      .topbar-right {
        display: flex;
        align-items: center;
        gap: 1.25rem;
      }
      /* Stili Toggle Tema Chiaro / Scuro */
      .theme-toggle-btn {
        background: #181922;
        border: 1px solid #272a37;
        color: #e4e4e7;
        width: 36px;
        height: 36px;
        border-radius: 8px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.1rem;
        transition: all 0.2s ease;
      }
      .theme-toggle-btn:hover {
        background: #272a37;
        border-color: ${primaryColor};
      }
      body.light-theme {
        background-color: ${settings.sfondo_pagina_chiaro || '#eef1f6'} !important;
        color: #0f172a !important;
      }
      body.light-theme .admin-main {
        background-color: ${settings.sfondo_pagina_chiaro || '#eef1f6'} !important;
      }
      body.light-theme .admin-topbar {
        background: #ffffff !important;
        border-bottom-color: #e2e8f0 !important;
      }
      body.light-theme .topbar-title {
        color: #0f172a !important;
      }
      body.light-theme .user-pill {
        background: #f1f5f9 !important;
        border-color: #cbd5e1 !important;
        color: #334155 !important;
      }
      body.light-theme .theme-toggle-btn {
        background: #f1f5f9;
        border-color: #cbd5e1;
        color: #0f172a;
      }
      body.light-theme .logout-btn {
        border-color: #cbd5e1;
        color: #475569;
      }
      body.light-theme .logout-btn:hover {
        background: #f1f5f9;
        color: #0f172a;
      }
      ${temaChiaroCss}

      .user-pill {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        background: #181922;
        padding: 0.4rem 0.85rem;
        border-radius: 9999px;
        border: 1px solid #272a37;
        font-size: 0.82rem;
        color: #e4e4e7;
      }
      .user-pill strong { color: ${coloreTestoAccento}; }
      .online-cluster { display: flex; align-items: center; }
      .online-av { position: relative; display: inline-flex; border-radius: 50%; }
      .online-av:focus-visible { outline: 3px solid #60A5FA; outline-offset: 2px; }
      .online-dot { position: absolute; right: -1px; bottom: -1px; width: 10px; height: 10px; border-radius: 50%; background: #22c55e; border: 2px solid #111218; }
      .online-piu { margin-left: 6px; font-size: .8rem; color: #a1a1aa; font-weight: 600; }
      .online-tip { position: absolute; top: calc(100% + 8px); left: 50%; transform: translateX(-50%); display: none; flex-direction: column; gap: 2px; min-width: 150px; max-width: 260px; padding: .5rem .7rem; border-radius: 8px; background: #f4f4f5; color: #18181b; font-size: .8rem; font-weight: 400; line-height: 1.35; text-align: center; white-space: normal; box-shadow: 0 8px 24px rgba(0,0,0,.35); z-index: 1300; pointer-events: none; }
      .online-tip strong { font-size: .86rem; font-weight: 700; }
      .online-tip::before { content: ''; position: absolute; top: -5px; left: 50%; transform: translateX(-50%) rotate(45deg); width: 10px; height: 10px; background: inherit; }
      .online-av:hover .online-tip, .online-av:focus-visible .online-tip, .online-av:focus .online-tip { display: flex; }
      body.light-theme .online-tip { background: #0f172a; color: #f8fafc; }
      .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
      body.light-theme .online-dot { border-color: #ffffff; }
      body.light-theme .online-piu { color: #475569; }
      body.light-theme { color: ${txtPrimario}; }

      .logout-btn {
        background: transparent;
        border: 1px solid #3f3f46;
        color: #a1a1aa;
        padding: 0.4rem 0.8rem;
        border-radius: 6px;
        font-size: 0.8rem;
        cursor: pointer;
        text-decoration: none;
        transition: all 0.15s ease;
      }
      .logout-btn:hover {
        background: #272a37;
        color: #ffffff;
      }
      .admin-content-scroll {
        flex: 1;
        overflow-y: auto;
        padding: 2rem;
      }

      /* ===== Popup leggibili (tutti i moduli): sfondo coperto e sfocato, testi più grandi ===== */
      .fb-modal, .tq-modal, .min-modal, .vol-modal, .et-modal {
        background: rgba(6, 8, 14, 0.84) !important;
        backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
      }
      body.light-theme .fb-modal, body.light-theme .tq-modal, body.light-theme .min-modal, body.light-theme .vol-modal, body.light-theme .et-modal {
        background: rgba(15, 23, 42, 0.62) !important;
      }
      .fb-modal .fb-box, .tq-modal .tq-box, .min-modal .min-box, .vol-modal .vol-box { box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5); }
      .fb-modal .fb-muted { font-size: 0.86rem; line-height: 1.5; }
      .fb-modal .fb-lab { font-size: 0.86rem; }
      .fb-modal .fb-btn { font-size: 0.86rem; }
      .fb-modal .fb-btn-mini { font-size: 0.82rem; padding: 0.38rem 0.7rem; }
      .fb-modal .fb-stato { font-size: 0.76rem; }
      .fb-modal .fb-badge { font-size: 0.74rem; }
      .fb-modal .fb-input { font-size: 0.92rem; }
      .fb-modal .fb-box h3 { font-size: 1.3rem; }
      body.light-theme .fb-modal .fb-muted, body.light-theme .fb-modal .fb-lab { color: #334155; }

      /* ===== Cellulare e tablet in verticale: barra laterale a scomparsa con il pulsante ☰ ===== */
      .menu-btn { display: none; width: 40px; height: 40px; border-radius: 8px; border: 1px solid #272a37; background: #181922; color: inherit; cursor: pointer; align-items: center; justify-content: center; flex-shrink: 0; }
      .menu-btn:focus-visible { outline: 3px solid #60A5FA; outline-offset: 2px; }
      body.light-theme .menu-btn { background: #f1f5f9; border-color: #cbd5e1; color: #0f172a; }
      .menu-velo { display: none; }
      @media (max-width: 900px) {
        .menu-btn { display: inline-flex; }
        .admin-sidebar { position: fixed !important; left: 0; top: 0; bottom: 0; height: 100vh; height: 100dvh; z-index: 1200; transform: translateX(-100%); transition: transform 0.25s ease; box-shadow: none; max-width: 86vw; }
        body.menu-aperto .admin-sidebar { transform: translateX(0); box-shadow: 0 0 40px rgba(0, 0, 0, 0.45); }
        body.menu-aperto .menu-velo { display: block; position: fixed; inset: 0; background: rgba(6, 8, 14, 0.6); z-index: 1150; }
        body.menu-aperto { overflow: hidden; }
        .admin-topbar { padding: 0.6rem 1rem; }
        .topbar-left { gap: 0.6rem; min-width: 0; }
        .topbar-title { font-size: 1rem !important; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .topbar-right { flex-wrap: wrap; gap: 0.5rem; }
        .user-pill .user-pill-testo { display: none; }
        .admin-content-scroll { padding: 1.1rem 0.9rem; }
      }
      @media (prefers-reduced-motion: reduce) { .admin-sidebar { transition: none !important; } }
      ${STILE_CAMPI_PREDEFINITI}
    </style>
  </head>
  <body${temaChiaro ? ' class="light-theme"' : ''}>
    ${linkSaltaContenuto('#contenuto')}
    <div class="admin-layout">
      ${sidebarHtml}
      <main class="admin-main">
        <header class="admin-topbar">
          <div class="topbar-left">
            <button type="button" class="menu-btn" id="menu-btn" onclick="apriMenu()" aria-label="Apri il menu" aria-expanded="false" aria-controls="barra-laterale">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
            </button>
            <h1 class="topbar-title">${settings.nome_aps} — Gestionale</h1>
          </div>
       <div class="topbar-right">
        ${onlineHtml}
        ${controlliTesto()}
        <button type="button" id="theme-toggle-btn" class="theme-toggle-btn" onclick="toggleTheme()" title="${temaChiaro ? 'Passa al tema scuro' : 'Passa al tema chiaro'}" aria-label="${temaChiaro ? 'Passa al tema scuro' : 'Passa al tema chiaro'}">
          <span aria-hidden="true">${temaChiaro ? '🌙' : '☀️'}</span>
        </button>
        <div class="user-pill">
              ${avatarHtml(user, 26)}
              <span class="user-pill-testo"><strong>${pulisci(user.nome)} ${pulisci(user.cognome)}</strong> (${pulisci(nomeRuolo(user))})</span>
            </div>
            <a href="/admin/logout" class="logout-btn">Esci</a>
          </div>
        </header>
        <div class="admin-content-scroll" id="contenuto" tabindex="-1">
          ${contentHtml}
        </div>
      </main>
    </div>
    <div class="menu-velo" onclick="apriMenu(false)"></div>
    <script>
      // Menu a scomparsa su cellulare: ☰ apre, tocco sul velo o tasto Esc chiude
      (function () {
        var sb = document.querySelector('.admin-sidebar');
        if (sb) sb.id = 'barra-laterale';
        window.apriMenu = function (apri) {
          var aperto = typeof apri === 'boolean' ? apri : !document.body.classList.contains('menu-aperto');
          document.body.classList.toggle('menu-aperto', aperto);
          var b = document.getElementById('menu-btn');
          if (b) { b.setAttribute('aria-expanded', aperto ? 'true' : 'false'); b.setAttribute('aria-label', aperto ? 'Chiudi il menu' : 'Apri il menu'); }
          if (aperto && sb) { var primo = sb.querySelector('a, button'); if (primo) primo.focus(); }
        };
        document.addEventListener('keydown', function (ev) {
          if (ev.key === 'Escape' && document.body.classList.contains('menu-aperto')) { apriMenu(false); var b = document.getElementById('menu-btn'); if (b) b.focus(); }
        });
      })();
    </script>
    <script>
      // Tema: scelto dal server (cookie ${COOKIE_TEMA}); al cambio si ricarica per applicare logo e colori del nuovo tema
      function toggleTheme() {
        var t = document.body.classList.contains('light-theme') ? 'dark' : 'light';
        localStorage.setItem('gestionale_theme', t);
        document.cookie = '${COOKIE_TEMA}=' + t + '; Path=/; Max-Age=31536000; SameSite=Lax';
        location.reload();
      }
    </script>
    ${scriptControlliTesto}
    <script>
      // Pagina riaperta col tasto Indietro dalla memoria del browser: si richiede al server (dopo «Esci» porta al login)
      window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
    </script>
    ${SCRIPT_CAMPI_PREDEFINITI}
  </body>
  </html>`;
}

function renderLoginView(errorMsg = '', emailValue = '', successMsg = '', settings = DEFAULT_SETTINGS) {
  const pulito = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const corpo = `
      <h1>${pulito(settings.nome_aps || 'Cervelli in Affitto APS')}</h1>
      <p class="sotto">Accesso amministrativo riservato</p>
      ${errorMsg ? `<div class="avviso err" role="alert">${errorMsg}</div>` : ''}
      ${successMsg ? `<div class="avviso ok" role="status">${successMsg}</div>` : ''}
      <form method="POST" action="/admin/login">
        <div class="gruppo">
          <label for="email">Indirizzo email</label>
          <input type="email" id="email" name="email" required placeholder="nome@esempio.it" value="${pulito(emailValue)}" autocomplete="username">
        </div>
        <div class="gruppo">
          <label for="password">Password</label>
          <input type="password" id="password" name="password" required autocomplete="current-password">
        </div>
        <button type="submit" class="btn">Accedi al gestionale</button>
        <a href="/admin/password-dimenticata" class="link-centro">Password dimenticata?</a>
      </form>`;
  return paginaSemplice({ settings, titolo: 'Accesso', corpo });
}

// Rotte /admin senza permessi di pagina (le altre passano tutte dal controllo centrale qui sotto)
const ROTTE_LIBERE = new Set(['/admin', '/admin/', '/admin/login', '/admin/logout', '/admin/password-dimenticata', '/admin/reset-password', '/admin/media/carica']);

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/admin')) return gestisci(request, env, ctx, url);
    ctx.waitUntil(ricordaIndirizzoGestionale(env, url));
    // Pacchetto F: le pagine riservate non restano nella memoria del browser, così dopo «Esci»
    // il tasto Indietro non può più mostrarle (le chiede di nuovo al server, che manda al login)
    return senzaCache(await gestisciAdmin(request, env, ctx, url));
  }
};

// Pacchetto H-bis: il gestionale ricorda da solo il proprio indirizzo (es. gestionale.cervelliinaffitto-aps.it),
// così le email portano a /privacy e alle pagine pubbliche sul dominio giusto anche quando il sito principale non risponde.
// Scrive in D1 solo se l'indirizzo cambia; gli indirizzi di prova (workers.dev, localhost) non contano.
let indirizzoRicordato = '';
async function ricordaIndirizzoGestionale(env, url) {
  try {
    const host = url.host.toLowerCase();
    if (host === indirizzoRicordato || /(^|\.)(workers\.dev|localhost)(:\d+)?$/.test(host) || /^[\d.:]+$/.test(host)) return;
    await env.DB.prepare("INSERT INTO impostazioni_gestionale (chiave, valore) VALUES ('indirizzo_gestionale', ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore WHERE impostazioni_gestionale.valore IS NOT excluded.valore").bind(host).run();
    indirizzoRicordato = host;
  } catch (e) { console.error('Indirizzo del gestionale non salvato:', e); }
}

function senzaCache(r) {
  if (!r) return r;
  const out = new Response(r.body, r);
  out.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  out.headers.set('Pragma', 'no-cache');
  out.headers.set('Expires', '0');
  return out;
}

async function gestisciAdmin(request, env, ctx, url) {
    try { await assicuraSchemaAccessi(env); } catch (e) { console.error('Schema accessi non aggiornato:', e); }

    // PUNTO UNICO DI CONTROLLO (6.1): ogni operazione verifica il permesso del ruolo e finisce nel registro (6.4)
    const regola = regolaRotta(url.pathname, request.method);
    if (regola || (request.method === 'POST' && !ROTTE_LIBERE.has(url.pathname))) {
      const user = await getAdminUserFromSession(request, env);
      if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
      const ammesso = regola ? puo(user, regola.pagina, regola.azione) : eSuperAdmin(user);
      const dettaglio = (regola && daRegistrare(regola)) || !regola ? await descriviRichiesta(env, request, url.pathname) : '';
      const voce = { utente: user, request, area: regola ? regola.pagina.split('-')[0] : '', pagina: regola ? etichettaPagina(regola.pagina) : url.pathname, azione: regola ? regola.descrizione : 'Operazione ' + url.pathname, dettaglio };
      if (!ammesso) {
        ctx.waitUntil(registraAttivita(env, { ...voce, azione: 'Operazione rifiutata (permessi): ' + voce.azione, esito: 'errore' }));
        if (request.headers.get('Accept')?.includes('application/json') || url.pathname.endsWith('.csv')) return new Response('Operazione non consentita dal tuo ruolo.', { status: 403 });
        return Response.redirect(`${url.origin}/admin?view=dashboard&negato=1`, 302);
      }
      const risposta = await gestisci(request, env, ctx, url);
      if (!regola || daRegistrare(regola)) {
        const esito = esitoRisposta(risposta);
        ctx.waitUntil(registraAttivita(env, { ...voce, dettaglio: conEsito(dettaglio, risposta, esito), esito }));
      }
      return risposta;
    }
    return gestisci(request, env, ctx, url);
}

/* Pacchetto F: numeri veri della Dashboard (solo dati che esistono già: Area 1).
   Laboratori (Area 2) e Spettacoli (Area 3) compariranno quando quelle aree saranno costruite. */
async function riquadriDashboard(env, settings, user) {
  // Pacchetto H: le quote si contano per anno sociale APS (dal 1° novembre: 2026/27), non per anno solare
  const mese = meseInizio(settings);
  const anno = annoSocialeCorrente(mese);
  const etichetta = etichettaAnno(anno, mese);
  const conta = async (sql, ...b) => { try { const r = await env.DB.prepare(sql).bind(...b).first(); return Number(r && r.n) || 0; } catch (_) { return null; } };
  const vedeSoci = puo(user, '1-2', 'v'), vedeDomande = puo(user, '1-1', 'v'), vedeQuote = puo(user, '1-5', 'v');
  const attivi = vedeSoci ? await conta("SELECT COUNT(*) AS n FROM soci WHERE LOWER(COALESCE(stato_richiesta, '')) IN ('approvato', 'attivo')") : null;
  // Per le quote contano solo i soci già ammessi entro l'anno sociale in corso (stessa regola di 1.5)
  const tenuti = vedeQuote ? await conta(`SELECT COUNT(*) AS n FROM soci WHERE LOWER(COALESCE(stato_richiesta, '')) IN ('approvato', 'attivo') AND (data_delibera IS NULL OR data_delibera = '' OR ${sqlAnnoSociale('data_delibera', mese)} <= ?)`, anno) : null;
  const minori = vedeSoci ? await conta("SELECT COUNT(*) AS n FROM soci WHERE LOWER(COALESCE(stato_richiesta, '')) IN ('approvato', 'attivo') AND is_minore = 1") : null;
  const attesa = vedeDomande ? await conta("SELECT COUNT(*) AS n FROM soci WHERE stato_richiesta = 'in_attesa' OR stato_richiesta IS NULL") : null;
  const versate = vedeQuote ? await conta("SELECT COUNT(DISTINCT q.socio_id) AS n FROM quote_sociali q JOIN soci s ON CAST(s.id AS TEXT) = CAST(q.socio_id AS TEXT) WHERE q.anno = ? AND LOWER(COALESCE(s.stato_richiesta, '')) IN ('approvato', 'attivo')", anno) : null;
  const num = (v) => v === null ? 'n.d.' : String(v);
  const card = (colore, titolo, valore, nota, link, coloreNota = '#a1a1aa') => `
                <a href="${link}" style="background: #111218; border: 1px solid #1e2029; border-top: 4px solid ${colore}; border-radius: 10px; padding: 1.5rem; text-decoration: none; display: block;">
                  <div style="font-size: 0.8rem; color: #a1a1aa; text-transform: uppercase; font-weight: 600;">${titolo}</div>
                  <div style="font-size: 2rem; font-weight: 700; color: #ffffff; margin: 0.35rem 0;">${valore}</div>
                  <div style="font-size: 0.8rem; color: ${coloreNota};">${nota}</div>
                </a>`;
  const c = [];
  if (vedeSoci) c.push(card(settings.colore_area_1, 'Soci nel Libro Soci', num(attivi), minori ? `di cui ${minori} minori` : 'Libro Soci →', '/admin?view=1-2'));
  if (vedeDomande) c.push(card(settings.colore_area_1, 'Domande da esaminare', num(attesa), attesa ? 'In attesa del Consiglio Direttivo →' : 'Nessuna domanda in sospeso', '/admin?view=1-1', attesa ? '#fbbf24' : '#34d399'));
  if (vedeQuote) {
    const mancano = tenuti !== null && versate !== null ? Math.max(tenuti - versate, 0) : null;
    c.push(card(settings.colore_area_1, `Quote ${etichetta} versate`, versate === null || tenuti === null ? 'n.d.' : `${versate} / ${tenuti}`, mancano ? `${mancano} da versare →` : 'Tutti in regola', `/admin?view=1-5&anno=${anno}`, mancano ? '#fbbf24' : '#34d399'));
  }
  if (!c.length) return '';
  return `<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.25rem; margin-bottom: 2.5rem;">${c.join('')}</div>`;
}

async function gestisci(request, env, ctx, url) {
    try {
      // Recupero password e primo accesso degli invitati (modulo isolato)
      const resetResponse = await gestisciResetPassword(request, env, url, () => caricaImpostazioni(env));
      if (resetResponse) return resetResponse;

      // Font e immagini dal nostro dominio (Cloudflare R2) - shared/font-media.js
      // Caricamento permesso a chi modifica Aspetto (6.2), Dati legali (6.6) o Utenti (6.1, foto avatar)
      const mediaResponse = await gestisciMedia(request, env, url, async () => {
        const u = await getAdminUserFromSession(request, env);
        return u && (puo(u, '6-2', 'm') || puo(u, '6-6', 'm') || puo(u, '6-1', 'm')) ? u : null;
      });
      if (mediaResponse) return mediaResponse;
      
      // Pagine pubbliche dei documenti legali (Sezione 6.6): /privacy, /cookie, /documenti/...
      const legaliResponse = await gestisciPagineLegali(request, env, url, () => caricaImpostazioni(env, request));
      if (legaliResponse) return legaliResponse;

      // Gestione Logout
      if (url.pathname === '/admin/logout') {
        const uscente = await getAdminUserFromSession(request, env);
        if (uscente) {
          try {
            await env.DB.batch([
              env.DB.prepare("DELETE FROM sessioni_admin WHERE token = ?").bind(uscente.token),
              env.DB.prepare("UPDATE utenti_gestionale SET ultima_attivita = datetime('now', '-10 minutes') WHERE id = ?").bind(uscente.utente_id)
            ]);
          } catch (_) {}
          ctx.waitUntil(registraAttivita(env, { utente: uscente, request, area: 'accesso', azione: 'Uscita dal gestionale' }));
        }
        return new Response(null, {
          status: 302,
          headers: {
            'Location': '/admin/login?uscito=1',
            'Set-Cookie': `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
            // Svuota la memoria del browser per questo sito (pagine riservate già viste)
            'Clear-Site-Data': '"cache"'
          }
        });
      }

      // Gestione Login POST
      if (url.pathname === '/admin/login' && request.method === 'POST') {
        try {
          const formData = await request.formData();
          const email = (formData.get('email') || '').trim().toLowerCase();
          const password = formData.get('password') || '';

          const errore = async (testo) => new Response(renderLoginView(testo, email, '', await caricaImpostazioni(env)), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
          const user = await env.DB.prepare("SELECT u.*, r.nome AS ruolo_nome FROM utenti_gestionale u LEFT JOIN ruoli_operatori r ON r.id = u.ruolo_id WHERE LOWER(u.email) = ?").bind(email).first();

          // Stesso messaggio per email sconosciuta, account sospeso o password errata: non si rivela quali account esistono
          if (!user || !Number(user.attivo)) {
            ctx.waitUntil(registraAttivita(env, { operatore: email, request, area: 'accesso', azione: 'Accesso non riuscito', dettaglio: user ? 'account sospeso' : 'email sconosciuta', esito: 'errore' }));
            return errore('Email o password non corretti.');
          }
          if (user.bloccato_fino && Date.parse(String(user.bloccato_fino).replace(' ', 'T') + 'Z') > Date.now()) {
            const min = Math.max(1, Math.ceil((Date.parse(String(user.bloccato_fino).replace(' ', 'T') + 'Z') - Date.now()) / 60000));
            return errore(`Troppi tentativi sbagliati: per sicurezza l'accesso è bloccato. Riprova tra ${min} minut${min === 1 ? 'o' : 'i'} oppure usa «Password dimenticata?».`);
          }

          const verifica = await verificaPassword(user, password);
          if (!verifica.ok) {
            const tentativi = Number(user.tentativi_falliti || 0) + 1;
            const blocca = tentativi >= MAX_TENTATIVI;
            await env.DB.prepare(blocca
              ? `UPDATE utenti_gestionale SET tentativi_falliti = 0, bloccato_fino = datetime('now', '+${BLOCCO_MINUTI} minutes') WHERE id = ?`
              : "UPDATE utenti_gestionale SET tentativi_falliti = ? WHERE id = ?").bind(...(blocca ? [user.id] : [tentativi, user.id])).run();
            ctx.waitUntil(registraAttivita(env, { operatore: `${user.nome} ${user.cognome}`, request, area: 'accesso', azione: blocca ? `Account bloccato per ${BLOCCO_MINUTI} minuti dopo ${MAX_TENTATIVI} tentativi` : 'Accesso non riuscito: password errata', esito: 'errore' }));
            return errore(blocca
              ? `Troppi tentativi sbagliati: per sicurezza l'accesso è bloccato per ${BLOCCO_MINUTI} minuti.`
              : `Email o password non corretti.${tentativi >= MAX_TENTATIVI - 2 ? ` Ancora ${MAX_TENTATIVI - tentativi} tentativ${MAX_TENTATIVI - tentativi === 1 ? 'o' : 'i'} prima del blocco temporaneo.` : ''}`);
          }

          // Accesso riuscito: azzera i tentativi e, se serve, converte la password al sale individuale (trasparente per l'utente)
          if (verifica.migra) {
            const np = await nuovaPassword(password);
            await env.DB.prepare("UPDATE utenti_gestionale SET password_hash = ?, password_salt = ? WHERE id = ?").bind(np.hash, np.sale, user.id).run();
          }
          await env.DB.prepare("UPDATE utenti_gestionale SET tentativi_falliti = 0, bloccato_fino = NULL, ultimo_accesso = datetime('now'), ultima_attivita = datetime('now') WHERE id = ?").bind(user.id).run();
          ctx.waitUntil(registraAttivita(env, { utente: { ...user, utente_id: user.id }, request, area: 'accesso', azione: 'Accesso al gestionale' }));

          const sessionToken = crypto.randomUUID();
          await env.DB.prepare(
                      "INSERT INTO sessioni_admin (token, utente_id, scadenza) VALUES (?, ?, datetime('now', '+7 days'))"
                    ).bind(sessionToken, user.id).run();

          return new Response(null, {
            status: 302,
            headers: {
              'Location': '/admin?view=dashboard',
              'Set-Cookie': `${SESSION_COOKIE}=${sessionToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800`
            }
          });
        } catch (err) {
          console.error("Errore login POST:", err);
          return new Response(renderLoginView('Errore server durante il login: ' + err.message, '', '', await caricaImpostazioni(env)), {
            headers: { 'Content-Type': 'text/html; charset=utf-8' }
          });
        }
      }

      // Dichiarazione di accessibilità (pagina pubblica)
      if (url.pathname === '/accessibilita') {
        return new Response(paginaAccessibilita(await caricaImpostazioni(env)), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }

      // Gestione Login GET
      if (url.pathname === '/admin/login') {
        const user = await getAdminUserFromSession(request, env);
        if (user) {
          return Response.redirect(`${url.origin}/admin?view=dashboard`, 302);
        }
                return new Response(renderLoginView('', '', url.searchParams.get('reset') === 'ok' ? 'Password aggiornata: ora puoi accedere con la nuova password.' : url.searchParams.get('uscito') ? 'Sei uscito dal gestionale. Per rientrare accedi di nuovo.' : '', await caricaImpostazioni(env)), {
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        });
      }

      // Gestione Salvataggio Aspetto & Brand POST (da pagina 5.2)
      if ((url.pathname === '/admin/salva-brand' || url.pathname === '/admin/config/aspetto') && request.method === 'POST') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) {
          return Response.redirect(`${url.origin}/admin/login`, 302);
        }

        try {
          const formData = await request.formData();
          const chiaviSalvate = [
            'nome_aps', 'payoff_aps', 'email_contatto', 'dominio_ufficiale', 'telefono_aps',
            'logo_url', 'logo_negativo_url', 'logo_size', 'logo_zoom',
            'colore_primario', 'colore_testo_primario', 'colore_testo_secondario',
            'colore_area_1', 'colore_area_2', 'colore_area_3', 'colore_area_4', 'colore_area_5', 'colore_area_6',
            'nome_area_1', 'nome_area_2', 'nome_area_3', 'nome_area_4', 'nome_area_5', 'nome_area_6',
            'desc_area_1', 'desc_area_2', 'desc_area_3', 'desc_area_4', 'desc_area_5', 'desc_area_6',
            'descrizione_area_1', 'descrizione_area_2', 'descrizione_area_3', 'descrizione_area_4', 'descrizione_area_5', 'descrizione_area_6',
            'icona_area_1', 'icona_area_2', 'icona_area_3', 'icona_area_4', 'icona_area_5', 'icona_area_6',
            ...CHIAVI_SOCIAL, 'social_whatsapp', 'note_legali_footer', 'dati_extra', 'nota_ricevuta',
            ...CHIAVI_TEMI,
            ...CHIAVI_FONT
          ];

          const stmts = [];
          for (const k of chiaviSalvate) {
            if (formData.has(k)) {
              const v = formData.get(k).toString();
              stmts.push(
                env.DB.prepare(
                  "INSERT INTO impostazioni_gestionale (chiave, valore) VALUES (?, ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore"
                ).bind(k, v)
              );
            }
          }

          if (stmts.length > 0) {
            await env.DB.batch(stmts);
          }

          return Response.redirect(`${url.origin}/admin?view=6-2&success=1`, 302);
        } catch (err) {
          console.error("Errore salvataggio impostazioni brand:", err);
          return Response.redirect(`${url.origin}/admin?view=6-2&error=` + encodeURIComponent(err.message), 302);
        }
      }

      // Gestione Delibera e Approvazione Socio POST (Sezione 1.1)
      if (url.pathname === '/admin/approva-socio' && request.method === 'POST') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) {
          return Response.redirect(`${url.origin}/admin/login`, 302);
        }

        try {
          const formData = await request.formData();
          const socioId = (formData.get('socio_id') || '').toString().trim();
          const dataDelibera = (formData.get('data_delibera') || '').toString().trim();
          const numeroVerbale = (formData.get('numero_verbale') || '').toString().trim();
          let numeroTessera = (formData.get('numero_tessera') || '').toString().trim();

          if (!socioId || !dataDelibera || !numeroVerbale) {
            return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent('Dati delibera incompleti: Verbale e Data sono obbligatori.'), 302);
          }

          if (!numeroTessera) {
            const anno = new Date(dataDelibera).getFullYear() || new Date().getFullYear();
            numeroTessera = `APS-${anno}-${String(socioId).slice(-4).padStart(4, '0')}`;
          }

          await env.DB.prepare(`
            UPDATE soci 
            SET 
              stato_richiesta = 'approvato',
              data_delibera = ?,
              numero_verbale = ?,
              numero_tessera_aps = ?,
              updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).bind(dataDelibera, numeroVerbale, numeroTessera, socioId).run();
          // Registrazione quota incassata in delibera (Sezione 1.5)
          await registraQuotaDaDelibera(env, socioId, formData);
          // Incremento automatico del prossimo numero tessera salvato in D1
          try {
            const sCurr = await caricaImpostazioni(env);
            const pNum = parseInt(sCurr.tessera_prossimo_num || "1", 10);
            await env.DB.prepare(
              "INSERT INTO impostazioni_gestionale (chiave, valore) VALUES ('tessera_prossimo_num', ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore"
            ).bind(String(pNum + 1)).run();
          } catch (eInc) {
            console.warn("Avviso incremento progressivo tessera:", eInc);
          }

          // Email «Ammissione approvata» (solo se attivata in 5.1 → Email automatiche); non blocca mai la delibera
          await emailEventoSocio(env, await caricaImpostazioni(env), 'domanda_approvata', socioId, {
            numero_tessera: numeroTessera, data_delibera: dataDelibera,
            quota: formData.get('quota_versata'), metodo: formData.get('metodo_pagamento')
          });

          return Response.redirect(`${url.origin}/admin?view=1-1&msg=approvazione_ok`, 302);
        } catch (err) {
          console.error("Errore approvazione delibera socio:", err);
          return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent('Errore delibera: ' + err.message), 302);
        }
      }
      // Delibera di NON accoglimento (Sezione 1.1, art. 23 c. 2 D.Lgs. 117/2017: delibera motivata e comunicata)
      if (url.pathname === '/admin/respingi-socio' && request.method === 'POST') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        try {
          const formData = await request.formData();
          const g = (k) => (formData.get(k) || '').toString().trim();
          const socioId = g('socio_id'), dataDelibera = g('data_delibera'), numeroVerbale = g('numero_verbale'), motivazione = g('motivazione').slice(0, 1000);
          if (!socioId || !dataDelibera || !numeroVerbale || !motivazione) {
            return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent('Per non accogliere una domanda servono data, numero verbale e motivazione.'), 302);
          }
          // Colonna aggiunta alla prima necessità: se esiste già l'ALTER fallisce in silenzio
          try { await env.DB.prepare("ALTER TABLE soci ADD COLUMN motivazione_rigetto TEXT").run(); } catch (_) {}
          await env.DB.prepare(`
            UPDATE soci SET stato_richiesta = 'respinto', data_delibera = ?, numero_verbale = ?, motivazione_rigetto = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).bind(dataDelibera, numeroVerbale, motivazione, socioId).run();
          // Email «Ammissione non accolta» (solo se attivata in 5.1 → Email automatiche); non blocca mai la delibera
          await emailEventoSocio(env, await caricaImpostazioni(env), 'domanda_respinta', socioId, { data_delibera: dataDelibera, motivazione });
          return Response.redirect(`${url.origin}/admin?view=1-1&msg=respinta_ok`, 302);
        } catch (err) {
          console.error("Errore delibera di non accoglimento:", err);
          return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent('Errore delibera: ' + err.message), 302);
        }
      }

      // Gestione Regole Tessere e Quote POST (Sezione 1.1)
      if (url.pathname === '/admin/salva-regole-soci' && request.method === 'POST') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);

        try {
          const formData = await request.formData();
          const chiavi = ['tessera_prefisso', 'tessera_cifre', 'tessera_prossimo_num', 'quota_ordinaria', 'quota_ridotta', 'quota_sostenitore', 'quote_predefinite_json'];
          for (const k of chiavi) {
            if (formData.has(k)) {
              const val = formData.get(k).toString().trim();
              await env.DB.prepare(
                "INSERT INTO impostazioni_gestionale (chiave, valore) VALUES (?, ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore"
              ).bind(k, val).run();
            }
          }
          return Response.redirect(`${url.origin}/admin?view=1-1&msg=regole_ok`, 302);
        } catch (err) {
          console.error("Errore salvataggio regole tessere e quote:", err);
          return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent(err.message), 302);
        }
      }

      // Gestione Modifica Dati Candidato Socio POST (Sezione 1.1)
      if (url.pathname === '/admin/modifica-candidato' && request.method === 'POST') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);

        try {
          const formData = await request.formData();
          const socioId = (formData.get('socio_id') || '').toString().trim();
          if (!socioId) return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent('ID socio mancante'), 302);

          const nome = (formData.get('nome') || '').toString().trim();
          const cognome = (formData.get('cognome') || '').toString().trim();
          const codiceFiscale = (formData.get('codice_fiscale') || '').toString().trim().toUpperCase();
          const dataNascita = (formData.get('data_nascita') || '').toString().trim();
          const luogoNascita = (formData.get('luogo_nascita') || '').toString().trim();
          const residenzaIndirizzo = (formData.get('residenza_indirizzo') || '').toString().trim();
          const email = (formData.get('email') || '').toString().trim();
          const telefono = (formData.get('telefono') || '').toString().trim();

          await env.DB.prepare(`
            UPDATE soci 
            SET nome = ?, cognome = ?, codice_fiscale = ?, data_nascita = ?, 
                luogo_nascita = ?, residenza_indirizzo = ?, email = ?, telefono = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).bind(nome, cognome, codiceFiscale, dataNascita, luogoNascita, residenzaIndirizzo, email, telefono, socioId).run();

          const tutoreId = (formData.get('tutore_id') || '').toString().trim();
          if (tutoreId) {
            const tNome = (formData.get('tutore_nome') || '').toString().trim();
            const tCognome = (formData.get('tutore_cognome') || '').toString().trim();
            const tCf = (formData.get('tutore_codice_fiscale') || '').toString().trim().toUpperCase();
            const tTel = (formData.get('tutore_telefono') || '').toString().trim();
            const tEmail = (formData.get('tutore_email') || '').toString().trim();
            const tParentela = (formData.get('tutore_grado_parentela') || '').toString().trim();

            await env.DB.prepare(`
              UPDATE tutori 
              SET nome = ?, cognome = ?, codice_fiscale = ?, telefono = ?, email = ?, grado_parentela = ?
              WHERE id = ?
            `).bind(tNome, tCognome, tCf, tTel, tEmail, tParentela, tutoreId).run();
          }

          return Response.redirect(`${url.origin}/admin?view=1-1&msg=modifica_ok`, 302);
        } catch (err) {
          console.error("Errore modifica dati candidato:", err);
          return Response.redirect(`${url.origin}/admin?view=1-1&error=` + encodeURIComponent('Errore aggiornamento dati: ' + err.message), 302);
        }
      }
      // Gestione Annulla Delibera Socio POST (Sezione 1.2 Libro Soci)
      if (url.pathname === '/admin/annulla-delibera-socio' && request.method === 'POST') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);

        try {
          const formData = await request.formData();
          const socioId = (formData.get('socio_id') || '').toString().trim();
          if (!socioId) return Response.redirect(`${url.origin}/admin?view=1-2&msg=errore_azione`, 302);
          // Riapertura di una domanda non accolta (da 1.1): torna in attesa e la motivazione si azzera
          if ((formData.get('ritorno') || '').toString() === '1-1') {
            try { await env.DB.prepare("UPDATE soci SET motivazione_rigetto = NULL WHERE id = ?").bind(socioId).run(); } catch (_) {}
            await env.DB.prepare("UPDATE soci SET stato_richiesta = 'in_attesa', data_delibera = NULL, numero_verbale = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?").bind(socioId).run();
            return Response.redirect(`${url.origin}/admin?view=1-1&msg=riaperta_ok`, 302);
          }

          await env.DB.prepare(`
            UPDATE soci 
            SET stato_richiesta = 'in_attesa',
                data_delibera = NULL,
                numero_verbale = NULL,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
          `).bind(socioId).run();

          return Response.redirect(`${url.origin}/admin?view=1-2&msg=annullato_ok`, 302);
        } catch (err) {
          console.error("Errore annullamento delibera socio:", err);
          return Response.redirect(`${url.origin}/admin?view=1-2&msg=errore_azione`, 302);
        }
      }

      // Gestione Elimina Socio Definitivo POST (Sezione 1.2 Libro Soci)
      if (url.pathname === '/admin/elimina-socio' && request.method === 'POST') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);

        try {
          const formData = await request.formData();
          const socioId = (formData.get('socio_id') || '').toString().trim();
          if (!socioId) return Response.redirect(`${url.origin}/admin?view=1-2&msg=errore_azione`, 302);

          try { await env.DB.prepare("DELETE FROM iscrizioni_corsi WHERE socio_id = ?").bind(socioId).run(); } catch (_) {}
          try { await env.DB.prepare("DELETE FROM deleghe_ritiro WHERE socio_id = ?").bind(socioId).run(); } catch (_) {}
          await env.DB.prepare("DELETE FROM soci WHERE id = ?").bind(socioId).run();

          return Response.redirect(`${url.origin}/admin?view=1-2&msg=eliminato_ok`, 302);
        } catch (err) {
          console.error("Errore eliminazione definitiva socio:", err);
          return Response.redirect(`${url.origin}/admin?view=1-2&msg=errore_azione`, 302);
        }
      }

      // Tessere & Quote POST (Sezione 1.5)
      if (url.pathname.startsWith('/admin/quote/') && request.method === 'POST') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleTessereQuotePost(request, env, url, () => caricaImpostazioni(env), user);
      }

      // Registro Minori, Tutori & Consensi POST (Sezione 1.4)
      if (url.pathname.startsWith('/admin/minori/') && request.method === 'POST') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleMinoriPost(request, env, url);
      }
      // Form Builder Dinamico POST (Sezione 5.1)
      if (url.pathname.startsWith('/admin/form-builder/')) {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleFormBuilderPost(request, env, url, user);
      }
      // Template Email (Sezione 5.2)
      if (url.pathname.startsWith('/admin/email-template/')) {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleTemplateEmailPost(request, env, url, user, await caricaImpostazioni(env));
      }
      // Builder Tessera & Ricevute (Sezione 5.3): modello della ricevuta delle quote
      if (url.pathname.startsWith('/admin/ricevuta/')) {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleBuilderRicevutePost(request, env, url);
      }
      // Dati legali & Informative (Sezione 6.6): salvataggi, pubblicazioni ed esportazione CSV del registro consensi
      if (url.pathname.startsWith('/admin/legale/')) {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleLegalePost(request, env, url, user);
      }

      // Utenti & Permessi (Sezione 6.1)
      if (url.pathname.startsWith('/admin/utenti/')) {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleUtentiPost(request, env, url, user, await caricaImpostazioni(env));
      }
      // Registro attività: esportazione CSV (Sezione 6.4)
      if (url.pathname === '/admin/registro/csv') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleRegistroGet(request, env, url, await caricaImpostazioni(env));
      }

      // Registro Volontari POST (Sezione 1.3)
      if (url.pathname.startsWith('/admin/volontari/') && request.method === 'POST') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleVolontariPost(request, env, url);
      }

// Gestione Pagine Amministrative /admin
      if (url.pathname.startsWith('/admin')) {
        const user = await getAdminUserFromSession(request, env);
        if (!user) {
          return Response.redirect(`${url.origin}/admin/login`, 302);
        }

        const settings = await caricaImpostazioni(env, request);
        const view = url.searchParams.get('view') || 'dashboard';

        let contentHtml = '';
        // Permessi di pagina (6.1): la pagina richiesta deve essere visibile per il ruolo dell'utente
        const paginaRichiesta = paginaDaVista(view);
        const hubRichiesto = view.startsWith('hub-') ? view.slice(4) : null;
        const vietata = (paginaRichiesta && !puo(user, paginaRichiesta, 'v')) || (hubRichiesto && !puoArea(user, hubRichiesto));

        if (vietata) {
          contentHtml = paginaNegata(paginaRichiesta || '');
        } else if (view === 'dashboard') {
          // Avviso account bloccati (solo per chi può gestire gli utenti in 6.1)
          let avvisoBloccati = '';
          if (puo(user, '6-1', 'm')) {
            try {
              const b = await env.DB.prepare("SELECT nome, cognome FROM utenti_gestionale WHERE bloccato_fino IS NOT NULL AND bloccato_fino > datetime('now')").all();
              const el = b.results || [];
              if (el.length) avvisoBloccati = `<div role="alert" style="background: rgba(239,68,68,.12); border: 1px solid #ef4444; color: #fca5a5; padding: .75rem 1rem; border-radius: 8px; margin-bottom: 1.5rem;">🔒 Accesso bloccato per troppe password sbagliate: <b>${el.map(x => `${x.nome} ${x.cognome}`.replace(/[&<>"']/g, '')).join(', ')}</b>. <a href="/admin?view=6-1" style="color: inherit; font-weight: 700;">Vai a 6.1 per sbloccare →</a></div>`;
            } catch (_) {}
          }
          contentHtml = `
            <div style="max-width: 1000px; margin: 0 auto;">
              <h2 style="font-family: 'Outfit', sans-serif; font-size: 1.5rem; margin-bottom: 0.5rem; color: #ffffff;">Dashboard Gestionale</h2>
              <p style="color: #a1a1aa; font-size: 0.9rem; margin-bottom: 2rem;">Benvenuto nel pannello di controllo ufficiale di ${settings.nome_aps}.</p>
              ${avvisoBloccati}
              ${url.searchParams.get('negato') ? '<div role="alert" style="background: rgba(239,68,68,.12); border: 1px solid #ef4444; color: #fecaca; padding: .75rem 1rem; border-radius: 8px; margin-bottom: 1.5rem;">🔒 Operazione non consentita dal tuo ruolo. Se ti serve, chiedi a chi gestisce gli utenti (6.1) di aggiornare i tuoi permessi.</div>' : ''}
              
              ${await riquadriDashboard(env, settings, user)}

              <h3 style="font-size: 1.1rem; color: #e4e4e7; margin-bottom: 1rem;">Accesso Rapido Macro-Aree</h3>
              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem;">
                ${puoArea(user, '1') ? `<a href="/admin?view=hub-1" style="background: #111218; border: 1px solid #1e2029; border-left: 4px solid ${settings.colore_area_1}; padding: 1rem; border-radius: 8px; text-decoration: none; color: #ffffff; display: block;">
                  <div style="font-weight: 600; font-size: 0.95rem;">1. ${settings.nome_area_1}</div>
                  <div style="font-size: 0.78rem; color: #71717a; margin-top: 0.3rem;">Domande, libro soci e UILT</div>
                </a>` : ''}
                ${puoArea(user, '2') ? `<a href="/admin?view=hub-2" style="background: #111218; border: 1px solid #1e2029; border-left: 4px solid ${settings.colore_area_2}; padding: 1rem; border-radius: 8px; text-decoration: none; color: #ffffff; display: block;">
                  <div style="font-weight: 600; font-size: 0.95rem;">2. ${settings.nome_area_2}</div>
                  <div style="font-size: 0.78rem; color: #71717a; margin-top: 0.3rem;">Iscritti, registri presenze e saggi</div>
                </a>` : ''}
                ${puoArea(user, '3') ? `<a href="/admin?view=hub-3" style="background: #111218; border: 1px solid #1e2029; border-left: 4px solid ${settings.colore_area_3}; padding: 1rem; border-radius: 8px; text-decoration: none; color: #ffffff; display: block;">
                  <div style="font-weight: 600; font-size: 0.95rem;">3. ${settings.nome_area_3}</div>
                  <div style="font-size: 0.78rem; color: #71717a; margin-top: 0.3rem;">Biglietteria, piantine e cassa</div>
                </a>` : ''}
                ${puoArea(user, '4') ? `<a href="/admin?view=hub-4" style="background: #111218; border: 1px solid #1e2029; border-left: 4px solid ${settings.colore_area_4}; padding: 1rem; border-radius: 8px; text-decoration: none; color: #ffffff; display: block;">
                  <div style="font-weight: 600; font-size: 0.95rem;">4. ${settings.nome_area_4}</div>
                  <div style="font-size: 0.78rem; color: #71717a; margin-top: 0.3rem;">Prima nota, bilancio RUNTS e fatture SDI</div>
                </a>` : ''}
                ${puoArea(user, '5') ? `<a href="/admin?view=hub-5" style="background: #111218; border: 1px solid #1e2029; border-left: 4px solid ${settings.colore_area_5}; padding: 1rem; border-radius: 8px; text-decoration: none; color: #ffffff; display: block;">
                  <div style="font-weight: 600; font-size: 0.95rem;">5. ${settings.nome_area_5}</div>
                  <div style="font-size: 0.78rem; color: #71717a; margin-top: 0.3rem;">Form builder, tessere e comunicazioni</div>
                </a>` : ''}
                ${puoArea(user, '6') ? `<a href="/admin?view=hub-6" style="background: #111218; border: 1px solid #1e2029; border-left: 4px solid ${settings.colore_area_6}; padding: 1rem; border-radius: 8px; text-decoration: none; color: #ffffff; display: block;">
                  <div style="font-weight: 600; font-size: 0.95rem;">6. ${settings.nome_area_6}</div>
                  <div style="font-size: 0.78rem; color: #71717a; margin-top: 0.3rem;">Utenti, aspetto brand 6 aree e backup D1</div>
                </a>` : ''}
              </div>
            </div>
          `;
        } else if (view === 'domande' || view === '1-1') {
          let listaDomande = [];
          try {
            const res = await env.DB.prepare(`
              SELECT s.*, 
                     t.nome as tutore_nome, 
                     t.cognome as tutore_cognome, 
                     t.telefono as tutore_telefono,
                     t.email as tutore_email,
                     t.codice_fiscale as tutore_codice_fiscale
              FROM soci s 
              LEFT JOIN tutori t ON s.tutore_id = t.id 
              WHERE s.stato_richiesta = 'in_attesa' OR s.stato_richiesta IS NULL
              ORDER BY s.id DESC
            `).all();
            listaDomande = res.results || [];
          } catch (errQuery) {
            console.warn("Query con JOIN tutori non riuscita, fallback a query semplice:", errQuery);
            try {
              const resSemplice = await env.DB.prepare("SELECT * FROM soci ORDER BY id DESC").all();
              listaDomande = (resSemplice.results || []).filter(s => s.stato_richiesta !== 'approvato' && s.stato_richiesta !== 'respinto');
            } catch (errFallback) {
              console.error("Errore lettura soci da D1:", errFallback);
              listaDomande = [];
            }
          }
          // Domande non accolte: restano visibili in 1.1 (ricorso all'Assemblea entro 60 giorni) e si possono riaprire
          let nonAccolte = [];
          try {
            const rr = await env.DB.prepare("SELECT * FROM soci WHERE stato_richiesta = 'respinto' ORDER BY data_delibera DESC, id DESC").all();
            nonAccolte = rr.results || [];
          } catch (_) {}
          const msg = url.searchParams.get('msg') || '';
          contentHtml = renderDomandeView(listaDomande, settings, msg, nonAccolte);
                  } else if (view === 'libro-soci' || view === '1-2') {
          let listaSoci = [];
          let messaggioLibro = url.searchParams.get('msg') || '';
          try {
            const res = await env.DB.prepare(`
              SELECT s.*,
                     t.nome AS tutore_nome,
                     t.cognome AS tutore_cognome,
                     t.telefono AS tutore_telefono,
                     t.email AS tutore_email,
                     t.codice_fiscale AS tutore_codice_fiscale
              FROM soci s
              LEFT JOIN tutori t ON s.tutore_id = t.id
              ORDER BY s.id ASC
            `).all();
            listaSoci = res.results || [];
          } catch (errJoin) {
            console.warn('Lettura soci con dati tutore non riuscita; ripiego sulla tabella soci:', errJoin);
            try {
              const resSemplice = await env.DB.prepare('SELECT * FROM soci ORDER BY id ASC').all();
              listaSoci = resSemplice.results || [];
            } catch (errSoci) {
              console.error('Errore lettura Libro Soci da D1:', errSoci);
              messaggioLibro = 'errore_db';
            }
          }
          // Quote versate (1.5) e consensi registrati (1.4) nell'anagrafica del Libro Soci
          try {
            const rq = await env.DB.prepare('SELECT * FROM quote_sociali ORDER BY anno DESC').all();
            const tutteQuote = rq.results || [];
            listaSoci.forEach(s => { s._quote = tutteQuote.filter(q => String(q.socio_id) === String(s.id)); });
          } catch (_) { /* tabella quote_sociali non ancora creata: nessuna quota da mostrare */ }
          try {
            const rc = await env.DB.prepare('SELECT * FROM consensi_minori').all();
            const tuttiConsensi = rc.results || [];
            listaSoci.forEach(s => { s._consensi = tuttiConsensi.find(c => String(c.socio_id) === String(s.id)) || null; });
          } catch (_) { /* tabella consensi_minori non ancora creata */ }
          contentHtml = renderLibroSociView(listaSoci, settings, messaggioLibro);
          } else if (view === 'volontari' || view === '1-3') {
          contentHtml = await loadRegistroVolontariView(env, settings, url.searchParams.get('msg') || '');
          } else if (view === 'tutori' || view === '1-4') {
          contentHtml = await loadRegistroMinoriView(env, settings, url.searchParams.get('msg') || '');
          } else if (view === 'form-builder' || view === '5-1') {
          contentHtml = await loadFormBuilderView(env, settings, url);          
          } else if (view === 'email-templates' || view === '5-2') {
          contentHtml = await loadTemplateEmailView(env, settings, url);
          } else if (view === 'builder-tessera' || view === '5-3') {
          contentHtml = await loadBuilderRicevuteView(env, settings, url);
          } else if (view === 'quote' || view === '1-5') {
          contentHtml = await loadTessereQuoteView(env, settings, url);
          } else if (view === 'aspetto' || view === '6-2') {
          const messaggi = {};
          if (url.searchParams.get('success')) {
            messaggi.successo = "Impostazioni grafiche e brand salvate con successo su Cloudflare D1!";
          }
          if (url.searchParams.get('error')) {
            messaggi.errore = url.searchParams.get('error');
          }
          contentHtml = renderAspettoBrandView(settings._base || settings, messaggi);
        } else if (view === 'utenti' || view === '6-1') {
          contentHtml = await loadUtentiPermessiView(env, settings, url, user);
        } else if (view === 'log-sistema' || view === '6-4') {
          contentHtml = await loadRegistroAttivitaView(env, settings, url);
        } else if (view === 'legale' || view === '6-6') {
          contentHtml = await loadDatiLegaliView(env, settings, url);
        } else if (view.startsWith('hub-')) {
          const num = view.replace('hub-', '');
          contentHtml = renderMacroAreaHub(num, settings, (id) => puo(user, id, 'v'));
        } else {
          contentHtml = renderPlaceholder(view, settings);
        }

        return new Response(renderAdminShell(contentHtml, view, settings, user, await chiOnline(env, user.utente_id)), {
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        });
      }

      // Modulo Pubblico di Iscrizione
      if (url.pathname === '/iscrizione' && request.method === 'POST') {
        return handleIscrizionePost(request, env, await caricaImpostazioni(env));
      }
      if (url.pathname === '/iscrizione' || url.pathname === '/') {
        return new Response(await renderWizardIscrizione(env, await caricaImpostazioni(env, request)), {
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        });
      }
      // Moduli pubblici creati con il Form Builder 5.1
      if (url.pathname.startsWith('/modulo/')) {
        const codice = url.pathname.slice(8).replace(/\/+$/, '').toLowerCase();
        const impostazioni = await caricaImpostazioni(env, request);
        if (request.method === 'POST') return handleModuloPubblicoPost(request, env, codice, impostazioni);
        return renderModuloPubblico(env, codice, impostazioni);
      }

      return new Response("Pagina non trovata", { status: 404 });
    } catch (fatalErr) {
      console.error("FATAL WORKER ERROR:", fatalErr);
      return new Response(`<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8">
  <title>Avviso Sistema - Cervelli in Affitto APS</title>
  <style>
    body { background: #0b0c10; color: #f4f4f5; font-family: -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 1rem; }
    .box { background: #181920; border: 1px solid #ef4444; border-radius: 12px; padding: 2rem; max-width: 580px; box-shadow: 0 10px 30px rgba(0,0,0,0.6); }
    h2 { color: #f87171; font-size: 1.3rem; margin-top: 0; margin-bottom: 0.5rem; }
    p { color: #a1a1aa; font-size: 0.9rem; line-height: 1.5; margin-bottom: 1rem; }
    pre { background: #111218; padding: 1rem; border-radius: 8px; color: #fca5a5; font-size: 0.82rem; overflow-x: auto; border: 1px solid #272a37; }
    .btn-bar { margin-top: 1.5rem; display: flex; gap: 0.75rem; }
    a { background: #D98295; color: #fff; padding: 0.65rem 1.25rem; border-radius: 6px; text-decoration: none; font-weight: 600; font-size: 0.88rem; }
  </style>
</head>
<body>
  <div class="box">
    <h2>Avviso di Sistema Cloudflare D1</h2>
    <p>Si è verificata un'anomalia temporanea durante l'esecuzione della richiesta. I dettagli tecnici dell'eccezione:</p>
    <pre>${fatalErr.stack || fatalErr.message || fatalErr.toString()}</pre>
    <div class="btn-bar">
      <a href="/admin?view=dashboard">Torna alla Dashboard</a>
      <a href="/admin?view=1-1" style="background: #272a37;">Riprova Sezione 1.1</a>
    </div>
  </div>
</body>
</html>`, {
        status: 500,
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
    }
}