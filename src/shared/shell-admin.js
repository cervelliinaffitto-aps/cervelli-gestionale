// src/shared/shell-admin.js
// PACCHETTO I1 (28/12/2026) — Cornice delle pagine del gestionale: barra laterale, intestazione, temi, menu su cellulare.
// Spostato da index.js senza modifiche di aspetto.
// PACCHETTO I1-ter (29/12/2026) — icona «🎨 Legenda» con i colori della pagina aperta; bollino ambra
// «🛡️ Modalità evento fino alle…» mentre è attiva (solo per chi vede 6.2); stile comune di contatori e bollini.
import { renderSidebar } from '../sidebar.js';
import { temaChiaroCss } from './tema-chiaro.js';
import { STILE_CAMPI_PREDEFINITI, SCRIPT_CAMPI_PREDEFINITI } from './campi-predefiniti.js';
import { puo, nomeRuolo, avatarHtml, paginaDaVista } from './sicurezza-accessi.js';
import { testaAccessibile, linkSaltaContenuto, controlliTesto, scriptControlliTesto, COOKIE_TEMA } from './aspetto-temi.js';
// Pacchetto I1-ter: legenda colori unica (contatori, bollini, icona 🎨) e bollino «Modalità evento»
// Pacchetto I2a: bollino «🧾 Registro pubblico da scaricare» (30 giorni prima della cancellazione a 12 mesi)
import { stileLegenda, iconaLegenda, SCRIPT_LEGENDA } from './legenda-colori.js';

// Pacchetto I1-bis: «Scegli file» e tendine native nel colore del tema (chiaro e scuro), in tutto il gestionale
const STILE_COMANDI_NATIVI = `
      .admin-content-scroll { color-scheme: dark; }
      body.light-theme .admin-content-scroll { color-scheme: light; }
      .admin-content-scroll input[type="file"] { color: #d4d4d8; font-size: 0.82rem; max-width: 100%; }
      .admin-content-scroll input[type="file"]::file-selector-button {
        background: #1f2130; color: #f4f4f5; border: 1px solid #3a3d52; border-radius: 7px;
        padding: 0.45rem 0.85rem; margin-right: 0.7rem; font: inherit; font-weight: 600; cursor: pointer; transition: background 0.15s, border-color 0.15s;
      }
      .admin-content-scroll input[type="file"]::file-selector-button:hover { background: #2a2d40; border-color: var(--colore-primario, #8b5cf6); }
      .admin-content-scroll select { background-color: #111218; color: #f4f4f5; border: 1px solid #333645; border-radius: 7px; padding: 0.45rem 0.6rem; font: inherit; }
      .admin-content-scroll select option { background: #111218; color: #f4f4f5; }
      body.light-theme .admin-content-scroll input[type="file"] { color: #334155 !important; }
      body.light-theme .admin-content-scroll input[type="file"]::file-selector-button { background: #f1f5f9 !important; color: #0f172a !important; border-color: #cbd5e1 !important; }
      body.light-theme .admin-content-scroll input[type="file"]::file-selector-button:hover { background: #e2e8f0 !important; }
      body.light-theme .admin-content-scroll select { background-color: #ffffff !important; color: #0f172a !important; border-color: #cbd5e1 !important; }
      body.light-theme .admin-content-scroll select option { background: #ffffff; color: #0f172a; }
`;

export function paginaNegata(nome = '') {
  return `<div style="max-width: 640px; margin: 3rem auto; text-align: center; padding: 2.5rem 2rem; background: #111218; border: 1px solid #272a37; border-radius: 12px;">
    <div style="font-size: 2.5rem; margin-bottom: .8rem;" aria-hidden="true">🔒</div>
    <h2 style="font-family: 'Outfit', sans-serif; color: #f4f4f5; font-size: 1.35rem; margin-bottom: .5rem;">Sezione non disponibile per il tuo ruolo</h2>
    <p style="color: #a1a1aa; font-size: .95rem; line-height: 1.5;">${nome ? `Il tuo ruolo non comprende «${nome}». ` : ''}Se ti serve, chiedi a chi gestisce gli utenti (sezione 6.1) di aggiornare i tuoi permessi.</p>
    <p style="margin-top: 1.2rem;"><a href="/admin?view=dashboard" style="display:inline-block;background:#272a37;color:#fff;padding:.6rem 1.2rem;border-radius:6px;text-decoration:none;font-weight:600;">Torna alla Dashboard</a></p>
  </div>`;
}

export function renderAdminShell(contentHtml, currentView, settings, user, online = []) {
  const sidebarHtml = renderSidebar(currentView, settings, (id) => puo(user, id, 'v'));
  const pulisci = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Ora dell'ultima attività in ora italiana (nel database è salvata in UTC)
  const oraItalia = (v) => {
    const d = new Date(String(v || '').replace(' ', 'T') + 'Z');
    return isNaN(d) ? '' : d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
  };
  // Passando sopra (o con il tasto Tab) compare il fumetto con nome e cognome, ruolo e ora dell'ultima attività
  const onlineHtml = online.length ? `<div class="online-cluster" role="group" aria-label="Chi è online: ${online.length} altri utenti">${online.slice(0, 5).map((o, i) => `<span class="online-av" tabindex="0" style="margin-left:${i ? '-8px' : '0'}">${avatarHtml(o, 30, 'border:2px solid #111218;')}<span class="online-dot"></span><span class="online-tip" role="tooltip"><strong>${pulisci(o.nome + ' ' + o.cognome)}</strong><span>${pulisci(nomeRuolo(o))}${oraItalia(o.ultima_attivita) ? ` · attivo alle ${oraItalia(o.ultima_attivita)}` : ''}</span></span></span>`).join('')}${online.length > 5 ? `<span class="online-av online-piu" tabindex="0">+${online.length - 5}<span class="online-tip" role="tooltip">${online.slice(5).map(o => `<strong>${pulisci(o.nome + ' ' + o.cognome)}</strong>`).join('')}</span></span>` : ''}</div>` : '';
  // Pacchetto I1-ter: promemoria della Modalità evento accesa (il rischio vero è dimenticarla)
  const fineEvento = Date.parse(settings.antispam_evento_fino || '');
  const eventoHtml = fineEvento && fineEvento > Date.now() && puo(user, '6-2', 'v')
    ? `<a href="/admin?view=6-2#antispam" class="evento-bollino" title="Moduli pubblici con limite alzato per un evento. Clicca per gestirla in 6.2.">🛡️ <span class="evento-testo">Modalità evento fino alle</span> <span data-ora-evento="${new Date(fineEvento).toISOString()}">${new Date(fineEvento).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' })}</span></a>`
    : '';
  // Pacchetto I2a: righe del registro pubblico in scadenza e non ancora scaricate (solo per chi può esportare da 6.4)
  const sc = settings._registroInScadenza;
  const registroHtml = sc && puo(user, '6-4', 'x')
    ? `<a href="/admin?view=6-4&chi=pubblico" class="evento-bollino" title="${sc.righe} righe del registro pubblico da scaricare in CSV prima della cancellazione a 12 mesi (dal ${pulisci(sc.scadenza)}).">🧾 <span class="evento-testo">Registro pubblico da scaricare</span></a>`
    : '';
  const paginaLegenda = currentView === 'dashboard' ? 'dashboard' : paginaDaVista(currentView);
  const legendaHtml = iconaLegenda(paginaLegenda);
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
      /* Pacchetto I1-bis: la barra superiore non segue A− A A+ (compensa l'ingrandimento) */
      .admin-topbar { zoom: var(--a11y-controzoom, 1); }
      ${STILE_COMANDI_NATIVI}
      ${stileLegenda(settings._base || settings)}
      .evento-bollino { display:inline-flex; align-items:center; gap:.35rem; white-space:nowrap; padding:.35rem .75rem; border-radius:999px; font-size:.78rem; font-weight:700; text-decoration:none;
        color:#fcd34d; background:rgba(245,158,11,.14); border:1px solid rgba(245,158,11,.55); }
      .evento-bollino:hover { background:rgba(245,158,11,.24); }
      .evento-bollino:focus-visible { outline:3px solid #60A5FA; outline-offset:2px; }
      body.light-theme .evento-bollino { color:#92400e; background:#fffbeb; border-color:#f59e0b; }
      @media (max-width: 900px) { .evento-bollino .evento-testo { display:none; } }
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
        ${eventoHtml}
        ${registroHtml}
        ${onlineHtml}
        ${legendaHtml}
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
    ${SCRIPT_LEGENDA}
    <script>
      // Pagina riaperta col tasto Indietro dalla memoria del browser: si richiede al server (dopo «Esci» porta al login)
      window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
    </script>
    ${SCRIPT_CAMPI_PREDEFINITI}
  </body>
  </html>`;
}
