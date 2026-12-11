/**
 * Cervelli in Affitto APS - Gestionale
 * Modulo isolato: Recupero / Reset Password amministratori
 * Rotte: GET/POST /admin/password-dimenticata  ·  GET/POST /admin/reset-password
 * Email inviate tramite Resend (secret Cloudflare: RESEND_API_KEY, variabile opzionale: RESEND_FROM)
 */

import { paginaSemplice } from './aspetto-temi.js';

const DURATA_LINK_MINUTI = 30;
const ATTESA_TRA_RICHIESTE_MINUTI = 2;
const PASSWORD_MIN = 10;

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function html(body, status = 200) {
  return new Response(body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function nuovoToken() {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return Array.from(b).map(x => x.toString(16).padStart(2, '0')).join('');
}

async function assicuraTabella(env) {
  await env.DB.prepare(
    "CREATE TABLE IF NOT EXISTS reset_password_token (token_hash TEXT PRIMARY KEY, utente_id TEXT NOT NULL, scadenza TEXT NOT NULL, usato INTEGER NOT NULL DEFAULT 0, creato_il TEXT NOT NULL DEFAULT (datetime('now')))"
  ).run();
}

// Stessa cornice della pagina di accesso (tema chiaro/scuro, logo, A− A A+): vedi shared/aspetto-temi.js
let impostazioniPagina = {};
function pagina(titolo, sottotitolo, contenuto) {
  return paginaSemplice({
    settings: impostazioniPagina,
    titolo,
    corpo: `
      <h1>${esc(titolo)}</h1>
      <p class="sotto">${sottotitolo}</p>
      ${contenuto}
      <a class="link-centro" href="/admin/login">← Torna all'accesso</a>
      <style>.hint { font-size:0.85rem; color:var(--muted); margin-top:0.4rem; }</style>`
  });
}

function formRichiesta(msgErr = '', msgOk = '', email = '') {
  return pagina(
    'Password dimenticata',
    'Inserisci l\'email del tuo account amministrativo: riceverai un link valido ' + DURATA_LINK_MINUTI + ' minuti per impostare una nuova password.',
    `${msgErr ? `<div class="avviso err" role="alert">${msgErr}</div>` : ''}
     ${msgOk ? `<div class="avviso ok" role="status">${msgOk}</div>` : ''}
     <form method="POST" action="/admin/password-dimenticata">
       <div class="gruppo">
         <label for="email">Indirizzo Email</label>
         <input type="email" id="email" name="email" required placeholder="nome@esempio.it" value="${esc(email)}" autocomplete="username">
       </div>
       <button type="submit" class="btn">Invia link di recupero</button>
     </form>`
  );
}

function formNuovaPassword(token, msgErr = '') {
  return pagina(
    'Nuova password',
    'Scegli una nuova password di almeno ' + PASSWORD_MIN + ' caratteri. Dopo il salvataggio tutte le sessioni aperte verranno chiuse.',
    `${msgErr ? `<div class="avviso err" role="alert">${msgErr}</div>` : ''}
     <form method="POST" action="/admin/reset-password">
       <input type="hidden" name="token" value="${esc(token)}">
       <div class="gruppo">
         <label for="password">Nuova password</label>
         <input type="password" id="password" name="password" required minlength="${PASSWORD_MIN}" autocomplete="new-password">
         <div class="hint">Minimo ${PASSWORD_MIN} caratteri. Consigliata una frase lunga, facile da ricordare per te.</div>
       </div>
       <div class="gruppo">
         <label for="conferma">Ripeti la nuova password</label>
         <input type="password" id="conferma" name="conferma" required minlength="${PASSWORD_MIN}" autocomplete="new-password">
       </div>
       <button type="submit" class="btn">Salva nuova password</button>
     </form>`
  );
}

function linkNonValido() {
  return pagina(
    'Link non valido',
    'Il link di recupero è scaduto, è già stato usato oppure non è corretto.',
    `<a href="/admin/password-dimenticata" class="btn" style="display:block;text-align:center;text-decoration:none;">Richiedi un nuovo link</a>`
  );
}

async function inviaEmailReset(env, destinatario, nome, link) {
  const mittente = env.RESEND_FROM || 'Gestionale Cervelli in Affitto <onboarding@resend.dev>';
  const corpo = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#222;">
      <h2 style="color:#D98295;">Recupero password gestionale</h2>
      <p>Ciao ${esc(nome || '')},</p>
      <p>è stato richiesto il reset della password del tuo account sul gestionale di Cervelli in Affitto APS.</p>
      <p style="margin:28px 0;"><a href="${esc(link)}" style="background:#D98295;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold;">Imposta una nuova password</a></p>
      <p style="font-size:13px;color:#555;">Il link è valido ${DURATA_LINK_MINUTI} minuti e può essere usato una sola volta.<br>Se non hai chiesto tu il reset, ignora questa email: la tua password resta invariata.</p>
    </div>`;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: mittente, to: [destinatario], subject: 'Recupero password - Gestionale Cervelli in Affitto APS', html: corpo })
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Resend ${res.status}: ${t}`);
  }
}

/**
 * Restituisce una Response se la richiesta riguarda il recupero password, altrimenti null.
 * hashPassword e salt arrivano da index.js, così l'hash resta identico a quello del login.
 */
export async function gestisciResetPassword(request, env, url, hashPassword, salt, caricaImpostazioni = null) {
  if (url.pathname !== '/admin/password-dimenticata' && url.pathname !== '/admin/reset-password') return null;
  if (caricaImpostazioni) { try { impostazioniPagina = await caricaImpostazioni(); } catch (e) { impostazioniPagina = {}; } }
  const p = url.pathname;
  if (p !== '/admin/password-dimenticata' && p !== '/admin/reset-password') return null;

  try {
    await assicuraTabella(env);

    // 1) Richiesta del link
    if (p === '/admin/password-dimenticata') {
      if (request.method !== 'POST') return html(formRichiesta());

      const f = await request.formData();
      const email = (f.get('email') || '').toString().trim().toLowerCase();

      if (!env.RESEND_API_KEY) {
        return html(formRichiesta('Invio email non ancora configurato: manca il secret <b>RESEND_API_KEY</b> nel Worker Cloudflare.', '', email));
      }

      const messaggioGenerico = 'Se l\'indirizzo corrisponde a un account attivo, a breve riceverai un\'email con il link di recupero. Controlla anche la cartella spam.';

      const user = await env.DB.prepare(
        "SELECT id, email, nome FROM utenti_gestionale WHERE LOWER(email) = ? AND attivo = 1"
      ).bind(email).first();

      if (user) {
        const recente = await env.DB.prepare(
          "SELECT token_hash FROM reset_password_token WHERE utente_id = ? AND usato = 0 AND creato_il > datetime('now', ?)"
        ).bind(String(user.id), `-${ATTESA_TRA_RICHIESTE_MINUTI} minutes`).first();

        if (!recente) {
          const token = nuovoToken();
          const tokenHash = await sha256Hex(token);
          await env.DB.prepare("UPDATE reset_password_token SET usato = 1 WHERE utente_id = ? AND usato = 0").bind(String(user.id)).run();
          await env.DB.prepare(
            "INSERT INTO reset_password_token (token_hash, utente_id, scadenza) VALUES (?, ?, datetime('now', ?))"
          ).bind(tokenHash, String(user.id), `+${DURATA_LINK_MINUTI} minutes`).run();
          try {
            await inviaEmailReset(env, user.email, user.nome, `${url.origin}/admin/reset-password?token=${token}`);
          } catch (e) {
            console.error('Errore invio email reset:', e);
            return html(formRichiesta('Invio email non riuscito: ' + esc(e.message), '', email));
          }
        }
      }
      return html(formRichiesta('', messaggioGenerico, ''));
    }

    // 2) Impostazione della nuova password
    if (request.method !== 'POST') {
      const token = url.searchParams.get('token') || '';
      if (!/^[a-f0-9]{64}$/.test(token)) return html(linkNonValido(), 400);
      const valido = await env.DB.prepare(
        "SELECT utente_id FROM reset_password_token WHERE token_hash = ? AND usato = 0 AND scadenza > datetime('now')"
      ).bind(await sha256Hex(token)).first();
      return valido ? html(formNuovaPassword(token)) : html(linkNonValido(), 400);
    }

    const f = await request.formData();
    const token = (f.get('token') || '').toString();
    const password = (f.get('password') || '').toString();
    const conferma = (f.get('conferma') || '').toString();
    if (!/^[a-f0-9]{64}$/.test(token)) return html(linkNonValido(), 400);

    const tokenHash = await sha256Hex(token);
    const riga = await env.DB.prepare(
      "SELECT utente_id FROM reset_password_token WHERE token_hash = ? AND usato = 0 AND scadenza > datetime('now')"
    ).bind(tokenHash).first();
    if (!riga) return html(linkNonValido(), 400);

    if (password.length < PASSWORD_MIN) return html(formNuovaPassword(token, `La password deve avere almeno ${PASSWORD_MIN} caratteri.`));
    if (password !== conferma) return html(formNuovaPassword(token, 'Le due password non coincidono.'));

    const nuovoHash = await hashPassword(password, salt);
    await env.DB.batch([
      env.DB.prepare("UPDATE utenti_gestionale SET password_hash = ? WHERE id = ?").bind(nuovoHash, riga.utente_id),
      env.DB.prepare("UPDATE reset_password_token SET usato = 1 WHERE utente_id = ?").bind(riga.utente_id),
      env.DB.prepare("DELETE FROM sessioni_admin WHERE utente_id = ?").bind(riga.utente_id)
    ]);

    return new Response(null, { status: 302, headers: { 'Location': '/admin/login?reset=ok' } });
  } catch (err) {
    console.error('Errore modulo reset password:', err);
    return html(pagina('Errore', 'Si è verificato un errore durante il recupero password.', `<div class="avviso err" role="alert">${esc(err.message)}</div>`), 500);
  }
}
