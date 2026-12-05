/**
 * Cervelli in Affitto APS - Gestionale
 * Modulo isolato: Recupero / Reset Password amministratori
 * Rotte: GET/POST /admin/password-dimenticata  ·  GET/POST /admin/reset-password
 * Email inviate tramite Resend (secret Cloudflare: RESEND_API_KEY, variabile opzionale: RESEND_FROM)
 */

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

function pagina(titolo, sottotitolo, contenuto) {
  return `<!DOCTYPE html>
  <html lang="it">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(titolo)} - Cervelli in Affitto APS</title>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { font-family: 'Plus Jakarta Sans', sans-serif; background: #0b0c10; color: #f4f4f5; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 1.5rem; }
      .card { background: #13151c; border: 1px solid #1e2029; border-radius: 12px; padding: 2.5rem 3rem; width: 100%; max-width: 500px; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
      h1 { font-size: 1.5rem; font-weight: 700; text-align: center; margin-bottom: 0.4rem; }
      .sub { color: #a1a1aa; font-size: 0.92rem; text-align: center; margin-bottom: 1.8rem; line-height: 1.5; }
      label { display: block; font-size: 0.85rem; font-weight: 500; margin-bottom: 0.5rem; color: #e4e4e7; }
      .group { margin-bottom: 1.2rem; }
      input { width: 100%; padding: 0.8rem; background: #0b0c10; border: 1px solid #262833; border-radius: 8px; color: #f4f4f5; font-size: 0.95rem; font-family: inherit; }
      input:focus { outline: none; border-color: #D98295; }
      .hint { font-size: 0.75rem; color: #71717a; margin-top: 0.4rem; }
      .btn { width: 100%; padding: 0.85rem; background: #D98295; color: #fff; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; font-family: inherit; font-size: 0.95rem; margin-top: 0.5rem; }
      .btn:hover { background: #c26d80; }
      .err { background: rgba(239,68,68,0.15); border: 1px solid #ef4444; color: #fca5a5; padding: 0.75rem; border-radius: 6px; font-size: 0.85rem; margin-bottom: 1.25rem; line-height: 1.5; }
      .ok { background: rgba(16,185,129,0.12); border: 1px solid #10b981; color: #6ee7b7; padding: 0.75rem; border-radius: 6px; font-size: 0.85rem; margin-bottom: 1.25rem; line-height: 1.5; }
      .back { display: block; text-align: center; margin-top: 1.4rem; color: #D98295; font-size: 0.85rem; text-decoration: none; }
      .back:hover { text-decoration: underline; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>${esc(titolo)}</h1>
      <p class="sub">${sottotitolo}</p>
      ${contenuto}
      <a class="back" href="/admin/login">← Torna all'accesso</a>
    </div>
  </body>
  </html>`;
}

function formRichiesta(msgErr = '', msgOk = '', email = '') {
  return pagina(
    'Password dimenticata',
    'Inserisci l\'email del tuo account amministrativo: riceverai un link valido ' + DURATA_LINK_MINUTI + ' minuti per impostare una nuova password.',
    `${msgErr ? `<div class="err">${msgErr}</div>` : ''}
     ${msgOk ? `<div class="ok">${msgOk}</div>` : ''}
     <form method="POST" action="/admin/password-dimenticata">
       <div class="group">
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
    `${msgErr ? `<div class="err">${msgErr}</div>` : ''}
     <form method="POST" action="/admin/reset-password">
       <input type="hidden" name="token" value="${esc(token)}">
       <div class="group">
         <label for="password">Nuova password</label>
         <input type="password" id="password" name="password" required minlength="${PASSWORD_MIN}" autocomplete="new-password">
         <div class="hint">Minimo ${PASSWORD_MIN} caratteri. Consigliata una frase lunga, facile da ricordare per te.</div>
       </div>
       <div class="group">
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
export async function gestisciResetPassword(request, env, url, hashPassword, salt) {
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
    return html(pagina('Errore', 'Si è verificato un errore durante il recupero password.', `<div class="err">${esc(err.message)}</div>`), 500);
  }
}
