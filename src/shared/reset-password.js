/**
 * Cervelli in Affitto APS - Gestionale
 * Modulo isolato: Recupero / Reset Password amministratori
 * Rotte: GET/POST /admin/password-dimenticata  ·  GET/POST /admin/reset-password
 * Lo stesso link serve anche al PRIMO ACCESSO degli utenti invitati da 6.1 (codici di tipo 'invito', validi 48 ore).
 * Email: template «reset-password» modificabile in 5.2, inviato con Resend (RESEND_API_KEY, RESEND_FROM).
 * Password: sale diverso per ogni utente (shared/sicurezza-accessi.js).
 * PACCHETTO I1 (28/12/2026): limite di richieste per connessione (shared/antispam.js); in caso di invio non riuscito
 * la pagina pubblica non mostra più il messaggio tecnico (che va nel Registro attività 6.4).
 */

import { paginaSemplice } from './aspetto-temi.js';
import { assicuraSchemaAccessi, nuovaPassword, registraAttivita } from './sicurezza-accessi.js';
import { inviaTemplate } from './notifiche-email.js';
import { troppiInvii } from './antispam.js';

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

// Tabella reset_password_token: creata e portata al formato giusto (utente_id numerico, colonna tipo) da sicurezza-accessi.js
async function assicuraTabella(env) { await assicuraSchemaAccessi(env); }

export { sha256Hex, nuovoToken };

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

function formNuovaPassword(token, msgErr = '', invito = false) {
  return pagina(
    invito ? 'Benvenuto! Scegli la tua password' : 'Nuova password',
    invito ? 'Per il primo accesso scegli una password personale di almeno ' + PASSWORD_MIN + ' caratteri. Il tuo nome utente è la tua email.'
      : 'Scegli una nuova password di almeno ' + PASSWORD_MIN + ' caratteri. Dopo il salvataggio tutte le sessioni aperte verranno chiuse.',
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
    'Il link è scaduto, è già stato usato oppure non è corretto. Se era un invito al primo accesso, chiedi alla segreteria di inviartene uno nuovo.',
    `<a href="/admin/password-dimenticata" class="btn" style="display:block;text-align:center;text-decoration:none;">Richiedi un nuovo link</a>`
  );
}

async function inviaEmailReset(env, destinatario, nome, link) {
  // Prima scelta: il template «reset-password» di 5.2; il testo qui sotto resta solo come riserva
  const esito = await inviaTemplate(env, impostazioniPagina, 'reset-password', destinatario, { nome: nome || '', email: destinatario, link }, 'reset_password');
  if (esito.ok) return;
  if (!/Template inesistente/.test(esito.errore || '')) throw new Error(esito.errore || 'invio non riuscito');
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
export async function gestisciResetPassword(request, env, url, caricaImpostazioni = null) {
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

      if (await troppiInvii(env, request, 'password')) {
        return html(formRichiesta('Troppe richieste ravvicinate da questa connessione. Riprova tra qualche minuto.', '', email));
      }

      const messaggioGenerico = 'Se l\'indirizzo corrisponde a un account attivo, a breve riceverai un\'email con il link di recupero. Controlla anche la cartella spam.';

      const user = await env.DB.prepare(
        "SELECT id, email, nome FROM utenti_gestionale WHERE LOWER(email) = ? AND attivo = 1"
      ).bind(email).first();

      if (user) {
        const recente = await env.DB.prepare(
          "SELECT token_hash FROM reset_password_token WHERE utente_id = ? AND tipo = 'reset' AND usato = 0 AND creato_il > datetime('now', ?)"
        ).bind(user.id, `-${ATTESA_TRA_RICHIESTE_MINUTI} minutes`).first();

        if (!recente) {
          const token = nuovoToken();
          const tokenHash = await sha256Hex(token);
          await env.DB.prepare("UPDATE reset_password_token SET usato = 1 WHERE utente_id = ? AND tipo = 'reset' AND usato = 0").bind(user.id).run();
          await env.DB.prepare(
            "INSERT INTO reset_password_token (token_hash, utente_id, tipo, scadenza) VALUES (?, ?, 'reset', datetime('now', ?))"
          ).bind(tokenHash, user.id, `+${DURATA_LINK_MINUTI} minutes`).run();
          await registraAttivita(env, { operatore: user.email, request, area: 'accesso', azione: 'Richiesto link di reimpostazione password' });
          try {
            await inviaEmailReset(env, user.email, user.nome, `${url.origin}/admin/reset-password?token=${token}`);
          } catch (e) {
            console.error('Errore invio email reset:', e);
            await registraAttivita(env, { operatore: user.email, request, area: 'accesso', azione: 'Invio del link di reimpostazione password non riuscito', dettaglio: String((e && e.message) || e).slice(0, 300), esito: 'errore' });
            return html(formRichiesta('Invio email non riuscito. Riprova tra qualche minuto; se continua, avvisa il Presidente.', '', email));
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
        "SELECT utente_id, tipo FROM reset_password_token WHERE token_hash = ? AND usato = 0 AND scadenza > datetime('now')"
      ).bind(await sha256Hex(token)).first();
      return valido ? html(formNuovaPassword(token, '', valido.tipo === 'invito')) : html(linkNonValido(), 400);
    }

    const f = await request.formData();
    const token = (f.get('token') || '').toString();
    const password = (f.get('password') || '').toString();
    const conferma = (f.get('conferma') || '').toString();
    if (!/^[a-f0-9]{64}$/.test(token)) return html(linkNonValido(), 400);

    const tokenHash = await sha256Hex(token);
    const riga = await env.DB.prepare(
      "SELECT t.utente_id, t.tipo, u.email FROM reset_password_token t JOIN utenti_gestionale u ON u.id = t.utente_id WHERE t.token_hash = ? AND t.usato = 0 AND t.scadenza > datetime('now') AND u.attivo = 1"
    ).bind(tokenHash).first();
    if (!riga) return html(linkNonValido(), 400);
    const invito = riga.tipo === 'invito';

    if (password.length < PASSWORD_MIN) return html(formNuovaPassword(token, `La password deve avere almeno ${PASSWORD_MIN} caratteri.`, invito));
    if (password !== conferma) return html(formNuovaPassword(token, 'Le due password non coincidono.', invito));

    const np = await nuovaPassword(password);
    await env.DB.batch([
      env.DB.prepare("UPDATE utenti_gestionale SET password_hash = ?, password_salt = ?, tentativi_falliti = 0, bloccato_fino = NULL WHERE id = ?").bind(np.hash, np.sale, riga.utente_id),
      env.DB.prepare("UPDATE reset_password_token SET usato = 1 WHERE utente_id = ?").bind(riga.utente_id),
      env.DB.prepare("DELETE FROM sessioni_admin WHERE utente_id = ?").bind(riga.utente_id)
    ]);
    await registraAttivita(env, { operatore: riga.email, request, area: 'accesso', azione: invito ? 'Primo accesso: password scelta dall\'utente invitato' : 'Password reimpostata con il link via email' });

    return new Response(null, { status: 302, headers: { 'Location': '/admin/login?reset=ok' } });
  } catch (err) {
    console.error('Errore modulo reset password:', err);
    return html(pagina('Errore', 'Si è verificato un errore durante il recupero password.', `<div class="avviso err" role="alert">${esc(err.message)}</div>`), 500);
  }
}