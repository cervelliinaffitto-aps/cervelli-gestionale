// src/shared/accesso-admin.js
// PACCHETTO I1 (28/12/2026) — Accesso al gestionale: sessione, pagina di login, entrata e uscita.
// Spostato da index.js. Novità: limite di tentativi per connessione (shared/antispam.js) e nessun dettaglio
// tecnico nel messaggio d'errore del login.
import { verificaPassword, nuovaPassword, MAX_TENTATIVI, BLOCCO_MINUTI, registraAttivita, segnaAttivita } from './sicurezza-accessi.js';
import { paginaSemplice } from './aspetto-temi.js';
import { caricaImpostazioni, DEFAULT_SETTINGS } from './impostazioni.js';
import { troppiInvii } from './antispam.js';

export const SESSION_COOKIE = "cervelli_admin_session";

export function parseCookies(cookieHeader) {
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
export async function getAdminUserFromSession(request, env) {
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

export function renderLoginView(errorMsg = '', emailValue = '', successMsg = '', settings = DEFAULT_SETTINGS) {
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

// Uscita, entrata (POST) e pagina di login (GET). Restituisce null se la richiesta non riguarda l'accesso.
export async function gestisciAccesso(request, env, ctx, url) {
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
          // Pacchetto I1: limite di tentativi per connessione, oltre al blocco del singolo account
          if (await troppiInvii(env, request, 'accesso')) return errore('Troppi tentativi di accesso da questa connessione. Riprova tra qualche minuto.');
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
          return new Response(renderLoginView('Accesso non riuscito per un problema tecnico. Riprova tra qualche minuto.', '', '', await caricaImpostazioni(env)), {
            headers: { 'Content-Type': 'text/html; charset=utf-8' }
          });
        }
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

  return null;
}
