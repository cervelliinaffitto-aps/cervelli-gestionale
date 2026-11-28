/**
 * Cervelli in Affitto APS - Gestionale Ufficiale (Bibbia v2.4)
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
  colore_primario: "#D98295",

  nome_area_1: "Vita Associativa & Soci",
  nome_area_2: "Corsi & Laboratori",
  nome_area_3: "Teatro, Eventi & Casse",
  nome_area_4: "Builder & Contenuti",
  nome_area_5: "Amministrazione & Sistema",

  colore_area_1: "#1E40AF",
  colore_area_2: "#15803D",
  colore_area_3: "#881337",
  colore_area_4: "#6B21A8",
  colore_area_5: "#334155",

  icona_area_1: "users",
  icona_area_2: "calendar",
  icona_area_3: "masks",
  icona_area_4: "palette",
  icona_area_5: "settings",

  social_facebook: "",
  social_instagram: "",
  social_youtube: "",
  social_whatsapp: "",
  note_legali_footer: "Cervelli in Affitto APS — C.F. 92055650529 — Affiliata UILT"
};

// Funzioni crittografiche PBKDF2
async function hashPassword(password, salt) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw", enc.encode(password), { name: "PBKDF2" }, false, ["deriveBits", "deriveKey"]
  );
  const derived = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: enc.encode(salt), iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    { name: "HMAC", hash: "SHA-256", length: 256 },
    true,
    ["sign"]
  );
  const rawKey = await crypto.subtle.exportKey("raw", derived);
  return Array.from(new Uint8Array(rawKey)).map(b => b.toString(16).padStart(2, "0")).join("");
}

async function verifyPassword(password, storedHash) {
  const hash1 = await hashPassword(password, PBKDF2_SALT);
  if (hash1 === storedHash) return true;
  const hash2 = await hashPassword(password, LEGACY_SALT);
  return hash2 === storedHash;
}

function parseCookies(header = "") {
  const list = {};
  header.split(";").forEach(cookie => {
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

  return `<!DOCTYPE html>
  <html lang="it">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${settings.nome_aps} — Gestionale Ufficiale</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        padding: 0;
        font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
        background-color: #121214;
        color: #f4f4f5;
        display: flex;
        min-height: 100vh;
      }
      .admin-layout {
        display: flex;
        width: 100%;
        min-height: 100vh;
      }
      .main-content {
        flex: 1;
        display: flex;
        flex-direction: column;
        overflow-y: auto;
        min-width: 0;
      }
      .topbar {
        height: 64px;
        background: #141417;
        border-bottom: 1px solid #27272a;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 1.75rem;
        position: sticky;
        top: 0;
        z-index: 30;
      }
      .topbar-title {
        font-size: 0.95rem;
        font-weight: 700;
        color: #ffffff;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .topbar-right {
        display: flex;
        align-items: center;
        gap: 16px;
      }
      .user-pill {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 5px 12px;
        border-radius: 20px;
        background: #1f1f24;
        border: 1px solid #2e2e36;
        font-size: 0.8rem;
        color: #e4e4e7;
      }
      .logout-btn {
        background: #27272a;
        color: #f4f4f5;
        border: none;
        padding: 6px 12px;
        border-radius: 6px;
        font-size: 0.78rem;
        cursor: pointer;
        text-decoration: none;
        transition: background 0.15s;
      }
      .logout-btn:hover { background: #3f3f46; }
      .page-body {
        padding: 1.75rem;
        flex: 1;
      }
    </style>
  </head>
  <body>
    <div class="admin-layout">
      ${sidebarHtml}
      <main class="main-content">
        <header class="topbar">
          <div class="topbar-title">
            <span>${settings.nome_aps}</span>
            <span style="color: #71717a;">/</span>
            <span style="color: ${primaryColor}; font-weight: 600;">Pannello di Amministrazione</span>
          </div>
          <div class="topbar-right">
            <div class="user-pill">
              <span style="width: 8px; height: 8px; border-radius: 50%; background: #22c55e;"></span>
              <span>${user ? user.nome || user.email : 'Super Admin'}</span>
            </div>
            <a href="/admin/logout" class="logout-btn">Esci</a>
          </div>
        </header>
        <section class="page-body">
          ${contentHtml}
        </section>
      </main>
    </div>
  </body>
  </html>`;
}

export function renderDashboardView(domandeCount = 0, settings = {}) {
  const c1 = settings.colore_area_1 || '#1E40AF';
  const c2 = settings.colore_area_2 || '#15803D';
  const c3 = settings.colore_area_3 || '#881337';
  const c4 = settings.colore_area_4 || '#6B21A8';
  const c5 = settings.colore_area_5 || '#334155';

  return `
  <div style="max-width: 1200px; margin: 0 auto;">
    <div style="margin-bottom: 2rem;">
      <h1 style="font-size: 1.6rem; margin: 0 0 0.5rem 0; color: #fff;">Dashboard Generale</h1>
      <p style="color: #a1a1aa; margin: 0; font-size: 0.95rem;">Benvenuto nel cruscotto esecutivo di ${settings.nome_aps} (Bibbia v2.4).</p>
    </div>

    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.25rem; margin-bottom: 2rem;">
      <div style="background: #18181c; border: 1px solid #27272a; border-radius: 10px; padding: 1.4rem; border-top: 3px solid ${c1};">
        <span style="font-size: 0.75rem; font-weight: 700; color: ${c1}; text-transform: uppercase;">1. ${settings.nome_area_1 || 'Soci & Quote'}</span>
        <h3 style="font-size: 1.8rem; margin: 0.4rem 0 0.2rem 0; color: #fff;">${domandeCount}</h3>
        <p style="color: #94a3b8; font-size: 0.85rem; margin: 0 0 1rem 0;">Domande ammissione in attesa</p>
        <a href="/admin?view=1-1" style="display: inline-block; font-size: 0.82rem; color: ${c1}; text-decoration: none; font-weight: 600;">Esamina Domande &rarr;</a>
      </div>

      <div style="background: #18181c; border: 1px solid #27272a; border-radius: 10px; padding: 1.4rem; border-top: 3px solid ${c2};">
        <span style="font-size: 0.75rem; font-weight: 700; color: ${c2}; text-transform: uppercase;">2. ${settings.nome_area_2 || 'Corsi & Laboratori'}</span>
        <h3 style="font-size: 1.8rem; margin: 0.4rem 0 0.2rem 0; color: #fff;">1</h3>
        <p style="color: #94a3b8; font-size: 0.85rem; margin: 0 0 1rem 0;">Laboratori teatrali attivi</p>
        <a href="/admin?view=2-1" style="display: inline-block; font-size: 0.82rem; color: ${c2}; text-decoration: none; font-weight: 600;">Gestione Corsi &rarr;</a>
      </div>

      <div style="background: #18181c; border: 1px solid #27272a; border-radius: 10px; padding: 1.4rem; border-top: 3px solid ${c3};">
        <span style="font-size: 0.75rem; font-weight: 700; color: ${c3}; text-transform: uppercase;">3. ${settings.nome_area_3 || 'Teatro & Casse'}</span>
        <h3 style="font-size: 1.8rem; margin: 0.4rem 0 0.2rem 0; color: #fff;">HUB</h3>
        <p style="color: #94a3b8; font-size: 0.85rem; margin: 0 0 1rem 0;">Spettacoli, piantine e botteghino</p>
        <a href="/admin?view=hub-3" style="display: inline-block; font-size: 0.82rem; color: ${c3}; text-decoration: none; font-weight: 600;">Apri Cartellone &rarr;</a>
      </div>

      <div style="background: #18181c; border: 1px solid #27272a; border-radius: 10px; padding: 1.4rem; border-top: 3px solid ${c4};">
        <span style="font-size: 0.75rem; font-weight: 700; color: ${c4}; text-transform: uppercase;">4. ${settings.nome_area_4 || 'Builder'}</span>
        <h3 style="font-size: 1.8rem; margin: 0.4rem 0 0.2rem 0; color: #fff;">HUB</h3>
        <p style="color: #94a3b8; font-size: 0.85rem; margin: 0 0 1rem 0;">Form builder e template email</p>
        <a href="/admin?view=hub-4" style="display: inline-block; font-size: 0.82rem; color: ${c4}; text-decoration: none; font-weight: 600;">Apri Builder &rarr;</a>
      </div>

      <div style="background: #18181c; border: 1px solid #27272a; border-radius: 10px; padding: 1.4rem; border-top: 3px solid ${c5};">
        <span style="font-size: 0.75rem; font-weight: 700; color: ${c5}; text-transform: uppercase;">5. ${settings.nome_area_5 || 'Sistema'}</span>
        <h3 style="font-size: 1.8rem; margin: 0.4rem 0 0.2rem 0; color: #fff;">5.2</h3>
        <p style="color: #94a3b8; font-size: 0.85rem; margin: 0 0 1rem 0;">Aspetto, colori macro-aree e brand</p>
        <a href="/admin?view=5-2" style="display: inline-block; font-size: 0.82rem; color: ${c5}; text-decoration: none; font-weight: 600;">Personalizza Brand &rarr;</a>
      </div>
    </div>
  </div>`;
}

export function renderLoginView(error = "") {
  return `<!DOCTYPE html>
  <html lang="it">
  <head>
    <meta charset="UTF-8"><title>Accesso Gestionale</title>
    <style>
      body { margin:0; background:#121214; color:#fff; font-family:sans-serif; display:flex; align-items:center; justify-content:center; height:100vh; }
      .login-card { background:#18181c; border:1px solid #27272a; border-radius:12px; padding:2rem; width:340px; }
      input { width:100%; padding:10px; margin:8px 0 16px 0; background:#202025; border:1px solid #3f3f46; color:#fff; border-radius:6px; box-sizing:border-box; }
      button { width:100%; padding:10px; background:#D98295; color:#121214; font-weight:700; border:none; border-radius:6px; cursor:pointer; }
    </style>
  </head>
  <body>
    <div class="login-card">
      <h2 style="margin-top:0;">Accesso Gestionale</h2>
      ${error ? `<p style="color:#ef4444; font-size:0.85rem;">${error}</p>` : ''}
      <form method="POST" action="/admin/login">
        <label>Email</label>
        <input type="email" name="email" required />
        <label>Password</label>
        <input type="password" name="password" required />
        <button type="submit">Accedi</button>
      </form>
    </div>
  </body></html>`;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // 1. Diagnostic test DB
    if (url.pathname === "/api/test-db") {
      try {
        const { results } = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;").all();
        return new Response(JSON.stringify({ status: "ok", tables: results.map(r => r.name) }), {
          headers: { "Content-Type": "application/json" }
        });
      } catch (err) {
        return new Response(JSON.stringify({ status: "error", error: err.message }), { status: 500 });
      }
    }

    // 2. Modulo pubblico iscrizione corsi
    if (url.pathname === "/") {
      if (request.method === "POST") {
        return await handleIscrizionePost(request, env);
      }
      return new Response(renderWizardIscrizione(), {
        headers: { "Content-Type": "text/html; charset=UTF-8" }
      });
    }

    // 3. Login amministrativo
    if (url.pathname === "/admin/login") {
      if (request.method === "POST") {
        try {
          const form = await request.formData();
          const email = (form.get("email") || "").trim().toLowerCase();
          const pass = (form.get("password") || "").trim();
          const user = await env.DB.prepare("SELECT * FROM utenti_gestionale WHERE email = ?;").bind(email).first();
          if (user && await verifyPassword(pass, user.password_hash)) {
            const token = crypto.randomUUID();
            await env.DB.prepare(
              "INSERT INTO sessioni_admin (token, utente_id, scadenza) VALUES (?, ?, datetime('now', '+12 hours'));"
            ).bind(token, user.id).run();
            return new Response(null, {
              status: 302,
              headers: {
                "Location": "/admin?view=dashboard",
                "Set-Cookie": `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=43200`
              }
            });
          }
          return new Response(renderLoginView("Credenziali non valide"), { headers: { "Content-Type": "text/html; charset=UTF-8" } });
        } catch (e) {
          return new Response(renderLoginView("Errore durante il login: " + e.message), { headers: { "Content-Type": "text/html; charset=UTF-8" } });
        }
      }
      return new Response(renderLoginView(), { headers: { "Content-Type": "text/html; charset=UTF-8" } });
    }

    // 4. Logout
    if (url.pathname === "/admin/logout") {
      return new Response(null, {
        status: 302,
        headers: {
          "Location": "/admin/login",
          "Set-Cookie": `${SESSION_COOKIE}=; Path=/; Max-Age=0`
        }
      });
    }

    // 5. Salvataggio impostazioni brand & Macro-Aree (5.2)
    if (url.pathname === "/admin/salva-brand" && request.method === "POST") {
      const user = await getSessionUser(request, env);
      if (!user) return new Response(null, { status: 302, headers: { "Location": "/admin/login" } });
      const form = await request.formData();
      const stmts = [];
      const keys = [
        'nome_aps', 'payoff_aps', 'email_contatto', 'dominio_ufficiale', 'telefono_aps',
        'logo_url', 'logo_negativo_url', 'logo_size',
        'nome_area_1', 'nome_area_2', 'nome_area_3', 'nome_area_4', 'nome_area_5',
        'colore_area_1', 'colore_area_2', 'colore_area_3', 'colore_area_4', 'colore_area_5',
        'icona_area_1', 'icona_area_2', 'icona_area_3', 'icona_area_4', 'icona_area_5',
        'social_facebook', 'social_instagram', 'social_youtube', 'social_whatsapp',
        'note_legali_footer'
      ];

      function resolveDriveUrl(url) {
        if (!url) return '';
        url = url.trim();
        const match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/) || url.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
        if (match && match[1]) {
          return 'https://lh3.googleusercontent.com/d/' + match[1];
        }
        return url;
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
        headers: { "Location": "/admin?view=5-2&salvato=1" }
      });
    }

    // 6. Router Viste Admin Protette
    if (url.pathname === "/admin" || url.pathname.startsWith("/admin/")) {
      const user = await getSessionUser(request, env);
      if (!user) return new Response(null, { status: 302, headers: { "Location": "/admin/login" } });

      const settings = await getSettings(env);
      let view = url.searchParams.get("view") || "dashboard";
      if (url.pathname === "/admin/config/aspetto") view = "5-2";

      let contentHtml = "";

      // 6.1 HUB Macro-Aree a Quadrati
      if (view === 'hub-1' || view === 'hub-2' || view === 'hub-3' || view === 'hub-4' || view === 'hub-5') {
        const areaNum = view.replace('hub-', '');
        contentHtml = renderMacroAreaHub(areaNum, settings);
      }
      // 6.2 Dashboard
      else if (view === "dashboard" || view === "") {
        let count = 0;
        try {
          const res = await env.DB.prepare("SELECT COUNT(*) as c FROM soci WHERE stato = 'in_attesa';").first();
          if (res) count = res.c;
        } catch (e) {}
        contentHtml = renderDashboardView(count, settings);
      }
      // 6.3 Domande di ammissione
      else if (view === "domande" || view === "1-1") {
        let domande = [];
        try {
          const res = await env.DB.prepare("SELECT * FROM soci ORDER BY id DESC;").all();
          if (res && res.results) domande = res.results;
        } catch (e) {}
        contentHtml = renderDomandeView(domande, settings);
      }
      // 6.4 Aspetto, Colori Macro-Aree & Brand (5.2)
      else if (view === "5-2" || view === "aspetto" || view === "theme-builder" || view === "4-3") {
        const salvato = url.searchParams.get("salvato") === "1";
        contentHtml = renderAspettoBrandView(settings, { successo: salvato });
      }
      // 6.5 Placeholder per tutte le altre sezioni
      else {
        contentHtml = renderPlaceholder(view, settings);
      }

      return new Response(renderAdminShell(contentHtml, view, settings, user), {
        headers: { "Content-Type": "text/html; charset=UTF-8" }
      });
    }

    return new Response("Pagina non trovata", { status: 404 });
  }
};
