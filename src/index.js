/**
 * Cervelli in Affitto APS - Gestionale Ufficiale
 * Router principale modulare: smistamento URL, sessioni e gestione D1
 */

import { renderSidebar } from './sidebar.js';
import { renderPlaceholder, renderMacroAreaHub } from './placeholder.js';
import { renderDomandeView } from './area1-soci/1-1-domande.js';
import { renderAspettoBrandView } from './area5-sistema/5-2-aspetto-brand.js';
import { renderWizardIscrizione, handleIscrizionePost } from './public-forms/wizard-iscrizione.js';

const SESSION_COOKIE = "cervelli_admin_session";
const PBKDF2_SALT = "cervelli-aps-security-salt-2026";
const LEGACY_SALT = "uilt-affiliazione-nazionale-2026";

const DEFAULT_SETTINGS = {
  nome_aps: "Cervelli in Affitto APS",
  payoff_aps: "Compagnia Teatrale & APS",
  email_contatto: "info@cervelliinaffitto-aps.it",
  dominio_ufficiale: "cervelliinaffitto-aps.it",
  telefono_aps: "",
  logo_url: "https://lh3.googleusercontent.com/d/1h-xfyBoxK5TuAsx-FamJIXf3nFh7FVoO",
  logo_negativo_url: "https://lh3.googleusercontent.com/d/1h-xfyBoxK5TuAsx-FamJIXf3nFh7FVoO",
  logo_size: "80",
  logo_zoom: "100",
  colore_primario: "#D98295",

  colore_testo_primario: "#F4F4F5",
  colore_testo_secondario: "#A1A1AA",
  colore_testo_accento: "#D98295",

  nome_area_1: "Vita Associativa & Soci",
  descrizione_area_1: "Domande ammissione, libro soci, quote e tesseramento UILT.",
  colore_area_1: "#1E40AF",
  icona_area_1: "users",

  nome_area_2: "Corsi & Laboratori",
  descrizione_area_2: "Iscrizione allievi minori e adulti, registri presenze e quote corsi.",
  colore_area_2: "#15803D",
  icona_area_2: "calendar",

  nome_area_3: "Teatro, Eventi & Casse",
  descrizione_area_3: "Spettacoli teatrali, eventi associativi, prenotazioni e cassa separata.",
  colore_area_3: "#881337",
  icona_area_3: "masks",

  nome_area_4: "Builder & Contenuti",
  descrizione_area_4: "Form builder, generatore tessere APS, moduli dinamici e vetrine.",
  colore_area_4: "#6B21A8",
  icona_area_4: "tool",

  nome_area_5: "Amministrazione & Sistema",
  descrizione_area_5: "Verbali direttivo, registro attività, utenti, permessi e aspetto brand.",
  colore_area_5: "#334155",
  icona_area_5: "settings",

  social_facebook: "",
  social_instagram: "",
  social_youtube: "",
  social_whatsapp: "",
  note_legali_footer: "Cervelli in Affitto APS - CF: 91040820120 - Affiliata UILT"
};

async function hashPassword(password, salt) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "PBKDF2" },
    false,
    ["deriveBits", "deriveKey"]
  );
  const key = await crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: enc.encode(salt),
      iterations: 100000,
      hash: "SHA-256"
    },
    keyMaterial,
    { name: "HMAC", hash: "SHA-256", length: 256 },
    true,
    ["sign"]
  );
  const buffer = await crypto.subtle.exportKey("raw", key);
  return Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function parseCookies(cookieHeader) {
  const list = {};
  if (!cookieHeader) return list;
  cookieHeader.split(";").forEach(cookie => {
    const parts = cookie.split("=");
    if (parts.length >= 2) list[parts.shift().trim()] = decodeURI(parts.join("="));
  });
  return list;
}

async function getSessionUser(request, env) {
  const cookies = parseCookies(request.headers.get("Cookie") || "");
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  try {
    const session = await env.DB.prepare(
      "SELECT s.token, u.id, u.email, u.nome, u.cognome, u.ruolo FROM sessioni_admin s JOIN utenti_gestionale u ON s.utente_id = u.id WHERE s.token = ? AND (s.scadenza > datetime('now') OR s.scadenza IS NULL);"
    ).bind(token).first();
    return session || null;
  } catch (e) {
    return null;
  }
}

async function getSettings(env) {
  try {
    const { results } = await env.DB.prepare("SELECT chiave, valore FROM impostazioni_gestionale;").all();
    const map = { ...DEFAULT_SETTINGS };
    if (results && Array.isArray(results)) {
      results.forEach(row => { map[row.chiave] = row.valore; });
    }
    return map;
  } catch (e) {
    return DEFAULT_SETTINGS;
  }
}

function renderAdminShell(contentHtml, currentView, settings, user) {
  const sidebarHtml = renderSidebar(currentView, settings);
  const primaryColor = settings.colore_primario || '#D98295';
  const txtPrimario = settings.colore_testo_primario || '#F4F4F5';

  return `<!DOCTYPE html>
  <html lang="it">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${settings.nome_aps} - Gestionale</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
      :root {
        --brand-primary: ${primaryColor};
        --brand-text-main: ${txtPrimario};
      }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
        background-color: #0b0c10;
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
        background-color: #0b0c10;
        min-width: 0;
      }
      .admin-topbar {
        height: 64px;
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
      .user-pill strong { color: ${primaryColor}; }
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
        background: #27272a;
        color: #ffffff;
        border-color: #52525b;
      }
      .admin-content {
        padding: 2rem;
        flex: 1;
      }
      @media (max-width: 900px) {
        .admin-layout { flex-direction: column; }
        .admin-content { padding: 1rem; }
      }
    </style>
  </head>
  <body>
    <div class="admin-layout">
      ${sidebarHtml}
      <div class="admin-main">
        <header class="admin-topbar">
          <div class="topbar-left">
            <span class="topbar-title">${settings.nome_aps}</span>
          </div>
          <div class="topbar-right">
            <div class="user-pill">
              <span>👤 <strong>${user.nome || 'Amministratore'}</strong> (${user.ruolo || 'Super Admin'})</span>
            </div>
            <a href="/admin/logout" class="logout-btn">Esci</a>
          </div>
        </header>
        <main class="admin-content">
          ${contentHtml}
        </main>
      </div>
    </div>
  </body>
  </html>`;
}

function renderDashboardView(conteggioInAttesa, settings) {
  const pCol = settings.colore_primario || '#D98295';
  return `
    <div style="margin-bottom: 2rem;">
      <span style="font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; color: #71717a;">Panoramica Istituzionale</span>
      <h1 style="font-family: 'Outfit', sans-serif; font-size: 2rem; font-weight: 800; color: #f4f4f5; margin-top: 0.25rem;">Dashboard di Controllo</h1>
      <p style="color: #a1a1aa; font-size: 0.95rem; margin-top: 0.25rem;">Benvenuto nel pannello di governo di ${settings.nome_aps}. Da qui puoi monitorare lo stato di domande, corsi ed eventi.</p>
    </div>

    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.25rem; margin-bottom: 2.5rem;">
      <div style="background: #14161f; border: 1px solid #232634; border-radius: 12px; padding: 1.5rem;">
        <span style="font-size: 0.78rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #a1a1aa;">Domande da Deliberare</span>
        <div style="font-size: 2.5rem; font-weight: 800; color: ${conteggioInAttesa > 0 ? pCol : '#f4f4f5'}; margin-top: 0.5rem;">${conteggioInAttesa}</div>
        <div style="margin-top: 0.75rem;">
          <a href="/admin?view=domande" style="font-size: 0.85rem; color: ${pCol}; text-decoration: none; font-weight: 600;">Esamina richieste ammissione &rarr;</a>
        </div>
      </div>
      <div style="background: #14161f; border: 1px solid #232634; border-radius: 12px; padding: 1.5rem;">
        <span style="font-size: 0.78rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #a1a1aa;">Affiliazione Nazionale</span>
        <div style="font-size: 1.4rem; font-weight: 700; color: #38bdf8; margin-top: 0.75rem;">UILT Nazionale</div>
        <p style="font-size: 0.82rem; color: #71717a; margin-top: 0.5rem;">Copertura infortuni / RC e tesseramento assicurativo.</p>
      </div>
      <div style="background: #14161f; border: 1px solid #232634; border-radius: 12px; padding: 1.5rem;">
        <span style="font-size: 0.78rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #a1a1aa;">Identità & Brand</span>
        <div style="font-size: 1.4rem; font-weight: 700; color: #a855f7; margin-top: 0.75rem;">Sezione 5.2</div>
        <div style="margin-top: 0.75rem;">
          <a href="/admin/config/aspetto" style="font-size: 0.85rem; color: #c084fc; text-decoration: none; font-weight: 600;">Configura aspetto, logo e colori &rarr;</a>
        </div>
      </div>
    </div>
  `;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // 1. Modulo Pubblico di Iscrizione Allievi & Richiesta Socio
    if (url.pathname === "/iscrizione" || url.pathname === "/iscrizioni") {
      if (request.method === "POST") {
        return handleIscrizionePost(request, env, ctx);
      }
      const settings = await getSettings(env);
      return new Response(renderWizardIscrizione(settings), {
        headers: { "Content-Type": "text/html; charset=UTF-8" }
      });
    }

    // 2. Login Amministratore
    if (url.pathname === "/admin/login") {
      if (request.method === "POST") {
        const form = await request.formData();
        const email = (form.get("email") || "").trim().toLowerCase();
        const password = form.get("password") || "";

        const utente = await env.DB.prepare("SELECT * FROM utenti_gestionale WHERE email = ?;").bind(email).first();
        let valid = false;

        if (utente) {
          const hashNew = await hashPassword(password, PBKDF2_SALT);
          const hashOld = await hashPassword(password, LEGACY_SALT);
          if (utente.password_hash === hashNew || utente.password_hash === hashOld || utente.password_hash === password) {
            valid = true;
          }
        }

        if (valid) {
          const token = crypto.randomUUID();
          await env.DB.prepare(
            "INSERT INTO sessioni_admin (token, utente_id, scadenza) VALUES (?, ?, datetime('now', '+7 days'));"
          ).bind(token, utente.id).run();

          return new Response(null, {
            status: 302,
            headers: {
              "Location": "/admin",
              "Set-Cookie": `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800`
            }
          });
        }

        return new Response(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Errore Accesso</title><style>body{background:#0b0c10;color:#f4f4f5;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;}.box{background:#14161f;border:1px solid #e11d48;padding:2rem;border-radius:12px;text-align:center;max-width:380px;}</style></head><body><div class="box"><h2 style="color:#fb7185;">Accesso Negato</h2><p style="margin:1rem 0;color:#a1a1aa;font-size:0.9rem;">Email o password non corrette.</p><a href="/admin/login" style="color:#38bdf8;text-decoration:none;font-weight:600;">Riprova</a></div></body></html>`, {
          status: 401,
          headers: { "Content-Type": "text/html; charset=UTF-8" }
        });
      }

      const settings = await getSettings(env);
      return new Response(`<!DOCTYPE html>
      <html lang="it">
      <head>
        <meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Login - ${settings.nome_aps}</title>
        <style>
          body { background: #0b0c10; color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 1rem; }
          .card { background: #14161f; border: 1px solid #232634; border-radius: 16px; padding: 2.5rem; width: 100%; max-width: 420px; box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
          .title { font-size: 1.5rem; font-weight: 700; margin-bottom: 0.25rem; color: #ffffff; text-align: center; }
          .subtitle { font-size: 0.85rem; color: #71717a; text-align: center; margin-bottom: 2rem; }
          .field { margin-bottom: 1.25rem; }
          label { display: block; font-size: 0.82rem; font-weight: 600; color: #a1a1aa; margin-bottom: 0.4rem; }
          input { width: 100%; background: #0b0c10; border: 1px solid #272a37; padding: 0.75rem 1rem; border-radius: 8px; color: #ffffff; font-size: 0.95rem; box-sizing: border-box; }
          input:focus { outline: none; border-color: ${settings.colore_primario || '#D98295'}; }
          button { width: 100%; background: ${settings.colore_primario || '#D98295'}; color: #0b0c10; border: none; padding: 0.85rem; border-radius: 8px; font-weight: 700; font-size: 0.95rem; cursor: pointer; margin-top: 1rem; }
          button:hover { opacity: 0.92; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="title">${settings.nome_aps}</div>
          <div class="subtitle">Accesso Riservato Direttivo & Operatori</div>
          <form method="POST" action="/admin/login">
            <div class="field">
              <label>Email Istituzionale</label>
              <input type="email" name="email" required autofocus placeholder="nome@cervelliinaffitto-aps.it" />
            </div>
            <div class="field">
              <label>Password</label>
              <input type="password" name="password" required placeholder="••••••••" />
            </div>
            <button type="submit">Entra nel Gestionale</button>
          </form>
        </div>
      </body>
      </html>`, { headers: { "Content-Type": "text/html; charset=UTF-8" } });
    }

    // 3. Logout
    if (url.pathname === "/admin/logout") {
      const cookies = parseCookies(request.headers.get("Cookie") || "");
      const token = cookies[SESSION_COOKIE];
      if (token) {
        try { await env.DB.prepare("DELETE FROM sessioni_admin WHERE token = ?;").bind(token).run(); } catch(e) {}
      }
      return new Response(null, {
        status: 302,
        headers: {
          "Location": "/admin/login",
          "Set-Cookie": `${SESSION_COOKIE}=; Path=/; HttpOnly; Max-Age=0`
        }
      });
    }

    // 4. Salvataggio impostazioni brand & Macro-Aree (5.2)
    // Accetta sia /admin/salva-brand che /admin/config/aspetto
    if ((url.pathname === "/admin/salva-brand" || url.pathname === "/admin/config/aspetto") && request.method === "POST") {
      const user = await getSessionUser(request, env);
      if (!user) return new Response(null, { status: 302, headers: { "Location": "/admin/login" } });
      const form = await request.formData();
      const stmts = [];
      const keys = [
        'nome_aps', 'payoff_aps', 'email_contatto', 'dominio_ufficiale', 'telefono_aps',
        'logo_url', 'logo_negativo_url', 'logo_size', 'logo_zoom',
        'colore_primario', 'colore_testo_primario', 'colore_testo_secondario', 'colore_testo_accento',
        'nome_area_1', 'nome_area_2', 'nome_area_3', 'nome_area_4', 'nome_area_5',
        'descrizione_area_1', 'descrizione_area_2', 'descrizione_area_3', 'descrizione_area_4', 'descrizione_area_5',
        'colore_area_1', 'colore_area_2', 'colore_area_3', 'colore_area_4', 'colore_area_5',
        'icona_area_1', 'icona_area_2', 'icona_area_3', 'icona_area_4', 'icona_area_5',
        'social_facebook', 'social_instagram', 'social_youtube', 'social_whatsapp',
        'note_legali_footer'
      ];

      function resolveDriveUrl(link) {
        if (!link) return '';
        link = link.trim();
        const match = link.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || link.match(/[?&]id=([a-zA-Z0-9_-]+)/) || link.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
        if (match && match[1]) {
          return 'https://lh3.googleusercontent.com/d/' + match[1];
        }
        return link;
      }

      for (const k of keys) {
        let val = form.get(k);
        if (val !== null) {
          val = val.toString().trim();
          if (k === 'logo_url' || k === 'logo_negativo_url') {
            val = resolveDriveUrl(val);
          }
          stmts.push(env.DB.prepare("INSERT OR REPLACE INTO impostazioni_gestionale (chiave, valore) VALUES (?, ?);").bind(k, val));
        }
      }
      if (stmts.length > 0) {
        await env.DB.batch(stmts);
      }
      return new Response(null, {
        status: 302,
        headers: { "Location": "/admin/config/aspetto?salvato=1" }
      });
    }

    // 5. Router Viste Admin Protette
    if (url.pathname === "/admin" || url.pathname.startsWith("/admin/")) {
      const user = await getSessionUser(request, env);
      if (!user) return new Response(null, { status: 302, headers: { "Location": "/admin/login" } });

      const settings = await getSettings(env);
      let view = url.searchParams.get("view") || "dashboard";
      if (url.pathname === "/admin/config/aspetto") view = "5-2";

      let contentHtml = "";

      // 5.1 HUB Macro-Aree a Quadrati
      if (view === 'hub-1' || view === 'hub-2' || view === 'hub-3' || view === 'hub-4' || view === 'hub-5') {
        const areaNum = view.replace('hub-', '');
        contentHtml = renderMacroAreaHub(areaNum, settings);
      }
      // 5.2 Dashboard
      else if (view === "dashboard" || view === "") {
        let count = 0;
        try {
          const res = await env.DB.prepare("SELECT COUNT(*) as c FROM soci WHERE stato = 'in_attesa';").first();
          if (res) count = res.c;
        } catch (e) {}
        contentHtml = renderDashboardView(count, settings);
      }
      // 5.3 Domande di ammissione
      else if (view === "domande" || view === "1-1") {
        let domande = [];
        try {
          const res = await env.DB.prepare("SELECT * FROM soci ORDER BY id DESC;").all();
          if (res && res.results) domande = res.results;
        } catch (e) {}
        contentHtml = renderDomandeView(domande, settings);
      }
      // 5.4 Aspetto, Colori Macro-Aree & Brand (5.2)
      else if (view === "5-2" || view === "aspetto" || view === "theme-builder" || view === "4-3") {
        const salvato = url.searchParams.get("salvato") === "1";
        contentHtml = renderAspettoBrandView(settings, { successo: salvato });
      }
      // 5.5 Placeholder per tutte le altre sezioni
      else {
        contentHtml = renderPlaceholder(view, settings);
      }

      return new Response(renderAdminShell(contentHtml, view, settings, user), {
        headers: { "Content-Type": "text/html; charset=UTF-8" }
      });
    }

    // Default
    return new Response("Pagina non trovata", { status: 404 });
  }
};
