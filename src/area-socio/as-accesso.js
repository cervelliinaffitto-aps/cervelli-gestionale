// src/area-socio/as-accesso.js
// PACCHETTO I2a (01/01/2027) — AREA SOCIO · Accesso: entrata, link personale (primo accesso e password dimenticata),
// scelta della password, uscita. Stessa cornice delle pagine di accesso del gestionale (shared/aspetto-temi.js).
// Regole di sicurezza:
// - Messaggio SEMPRE uguale alla richiesta del link, che l'email esista o no (nessuno può scoprire chi è socio).
// - Antispam: 3 richieste di link ogni 15 minuti e 20 tentativi di accesso ogni 10 minuti per connessione.
// - Nel Registro 6.4 (filtro «Pubblico») solo l'evento e il numero dell'account, mai l'email.

import { paginaSemplice } from '../shared/aspetto-temi.js';
import { inviaTemplate } from '../shared/notifiche-email.js';
import { troppiInvii } from '../shared/antispam.js';
import { registraPubblico } from '../shared/registro-pubblico.js';
import {
  assicuraSchemaSoci, praticheDi, assicuraAccount, haPassword, nuovoLink, linkRecente, leggiLink, impostaPassword,
  verificaAccesso, apriSessione, chiudiSessione, cookieSessione, cookieChiuso, emailPulita, EMAIL_VALIDA,
  PASSWORD_MIN, GIORNI_PRIMO_LINK, MINUTI_LINK_RESET
} from './as-dati.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const OPERATORE = 'Area socio';

export const html = (corpo, status = 200, extra = {}) => new Response(corpo, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...extra } });

export function pagina(settings, titolo, sottotitolo, contenuto, { largo = false } = {}) {
  return paginaSemplice({
    settings, titolo, largo, indietro: false,
    corpo: `<h1>${esc(titolo)}</h1>${sottotitolo ? `<p class="sotto">${sottotitolo}</p>` : ''}${contenuto}
      <style>.hint{font-size:.85rem;color:var(--muted);margin-top:.4rem}.btn-link{display:block;text-align:center;text-decoration:none}</style>`
  });
}

const avvisi = (err, ok) => `${err ? `<div class="avviso err" role="alert">${err}</div>` : ''}${ok ? `<div class="avviso ok" role="status">${ok}</div>` : ''}`;

/* ============================== EMAIL CON IL LINK ============================== */
// Usata dalla domanda online (wizard-iscrizione.js) e dalla pagina «Ricevi il link».
// Se l'account non ha ancora una password il pulsante porta alla scelta della password (valido 7 giorni),
// altrimenti alla pagina di accesso. Non lancia mai errori: l'esito finisce nel Registro invii di 5.2.
// Pacchetto I2a-bis: con forzaReset e una password già scelta parte l'email «Nuova password per l'Area socio»
// (template reset-area-socio, link di 30 minuti); negli altri casi resta «La tua Area socio».
export async function mandaLinkAreaSocio(env, settings, origine, email, { nome = '', forzaReset = false } = {}) {
  try {
    await assicuraSchemaSoci(env);
    const a = await assicuraAccount(env, email);
    if (!a || !Number(a.attivo)) return { ok: false, errore: 'Account disattivato' };
    let link = `${origine}/area-socio/accesso`;
    const reset = haPassword(a) && forzaReset;
    if (!haPassword(a) || forzaReset) {
      if (await linkRecente(env, a.id)) return { ok: true, saltata: true, account: a, reset };
      link = `${origine}/area-socio/password?codice=${await nuovoLink(env, a.id, reset ? 'reset' : 'primo')}`;
    }
    const esito = reset
      ? await inviaTemplate(env, settings, 'reset-area-socio', a.email, { nome, email: a.email, link }, 'reset_area_socio')
      : await inviaTemplate(env, settings, 'accesso-area-socio', a.email, { nome, email: a.email, link }, 'accesso_area_socio');
    return { ...esito, account: a, reset };
  } catch (err) {
    console.error('Link Area socio non inviato:', err);
    return { ok: false, errore: String(err && err.message || err) };
  }
}

/* ============================== PAGINE ============================== */
function formAccesso(settings, err = '', ok = '', email = '') {
  return pagina(settings, 'Area socio', 'Segui la tua domanda di ammissione e, dopo la delibera, la tua tessera.', `${avvisi(err, ok)}
    <form method="POST" action="/area-socio/accesso">
      <div class="gruppo"><label for="email">Email</label><input type="email" id="email" name="email" required autocomplete="username" value="${esc(email)}" placeholder="nome@esempio.it"></div>
      <div class="gruppo"><label for="password">Password</label><input type="password" id="password" name="password" required autocomplete="current-password"></div>
      <button class="btn" type="submit">Entra</button>
    </form>
    <a class="link-centro" href="/area-socio/link">Primo accesso o password dimenticata?</a>`);
}

function formLink(settings, err = '', ok = '', email = '') {
  return pagina(settings, 'Ricevi il link per entrare', `Scrivi l'email indicata nella domanda di ammissione (per i minori: quella del genitore o tutore). Ti mandiamo un link per scegliere la password.`, `${avvisi(err, ok)}
    ${ok ? '' : `<form method="POST" action="/area-socio/link">
      <div class="gruppo"><label for="email">Email</label><input type="email" id="email" name="email" required autocomplete="username" value="${esc(email)}" placeholder="nome@esempio.it"></div>
      <button class="btn" type="submit">Mandami il link</button>
    </form>`}
    <a class="link-centro" href="/area-socio/accesso">← Torna all'accesso</a>`);
}

function formPassword(settings, codice, err = '', primo = true) {
  return pagina(settings, primo ? 'Scegli la tua password' : 'Nuova password', `Almeno ${PASSWORD_MIN} caratteri. Il tuo nome utente è la tua email.`, `${avvisi(err, '')}
    <form method="POST" action="/area-socio/password">
      <input type="hidden" name="codice" value="${esc(codice)}">
      <div class="gruppo"><label for="password">Password</label><input type="password" id="password" name="password" required minlength="${PASSWORD_MIN}" autocomplete="new-password">
        <div class="hint">Consigliata una frase lunga, facile da ricordare per te.</div></div>
      <div class="gruppo"><label for="conferma">Ripeti la password</label><input type="password" id="conferma" name="conferma" required minlength="${PASSWORD_MIN}" autocomplete="new-password"></div>
      <button class="btn" type="submit">Salva ed entra</button>
    </form>`);
}

function linkNonValido(settings) {
  return pagina(settings, 'Link non valido', `Il link è scaduto, è già stato usato oppure non è completo. Il link del primo accesso vale ${GIORNI_PRIMO_LINK} giorni, quello per una nuova password ${MINUTI_LINK_RESET} minuti.`,
    `<a class="btn btn-link" href="/area-socio/link">Richiedi un nuovo link</a><a class="link-centro" href="/area-socio/accesso">← Torna all'accesso</a>`);
}

/* ============================== ROTTE ============================== */
// Restituisce una Response oppure null se la rotta non è di accesso
export async function gestisciAccessoSocio(request, env, url, settings) {
  const p = url.pathname.replace(/\/+$/, '');
  const post = request.method === 'POST';

  if (p === '/area-socio/esci') {
    await chiudiSessione(env, request);
    return new Response(null, { status: 302, headers: { Location: '/area-socio/accesso?uscito=1', 'Set-Cookie': cookieChiuso() } });
  }

  if (p === '/area-socio/accesso') {
    if (!post) return html(formAccesso(settings, '', url.searchParams.get('uscito') ? 'Sei uscito dall\'Area socio.' : ''));
    const f = await request.formData();
    const email = emailPulita(f.get('email')), password = String(f.get('password') || '');
    if (await troppiInvii(env, request, 'socio_accesso')) return html(formAccesso(settings, 'Troppi tentativi da questa connessione. Riprova tra qualche minuto.', '', email), 429);
    const v = await verificaAccesso(env, email, password);
    if (!v.ok) {
      await registraPubblico(env, request, { operatore: OPERATORE, pagina: '/area-socio/accesso', azione: v.bloccato ? 'Area socio · account bloccato per troppi tentativi' : 'Area socio · accesso non riuscito', dettaglio: v.account ? `account n. ${v.account.id}` : 'email non registrata o senza password', esito: 'errore' });
      return html(formAccesso(settings, v.bloccato ? 'Troppi tentativi sbagliati: l\'accesso è sospeso per 15 minuti.' : 'Email o password non corretti. Se è il primo accesso, usa «Primo accesso o password dimenticata?».', '', email), 401);
    }
    const codice = await apriSessione(env, v.account.id);
    await registraPubblico(env, request, { operatore: OPERATORE, pagina: '/area-socio/accesso', azione: 'Area socio · accesso', dettaglio: `account n. ${v.account.id}` });
    return new Response(null, { status: 302, headers: { Location: '/area-socio', 'Set-Cookie': cookieSessione(codice) } });
  }

  if (p === '/area-socio/link') {
    if (!post) return html(formLink(settings));
    const f = await request.formData();
    const email = emailPulita(f.get('email'));
    if (!EMAIL_VALIDA.test(email)) return html(formLink(settings, 'Scrivi un indirizzo email valido.', '', email), 400);
    if (await troppiInvii(env, request, 'socio_link')) return html(formLink(settings, 'Troppe richieste da questa connessione. Riprova tra qualche minuto.', '', email), 429);
    const generico = `Se l'indirizzo corrisponde a una domanda o a un socio, a breve riceverai un'email con il link. Controlla anche la cartella spam.`;
    await assicuraSchemaSoci(env);
    const pratiche = await praticheDi(env, email);
    if (pratiche.length) {
      const e = await mandaLinkAreaSocio(env, settings, url.origin, email, { nome: pratiche[0]._comeTutore ? '' : (pratiche[0].nome || ''), forzaReset: true });
      await registraPubblico(env, request, { operatore: OPERATORE, pagina: '/area-socio/link', azione: e.ok ? (e.saltata ? 'Area socio · link già inviato da meno di 2 minuti' : (e.reset ? 'Area socio · link per una nuova password inviato' : 'Area socio · link personale inviato')) : (e.reset ? 'Area socio · link per una nuova password NON inviato' : 'Area socio · link personale NON inviato'), dettaglio: e.account ? `account n. ${e.account.id}` : '', esito: e.ok ? 'ok' : 'errore' });
    } else {
      await registraPubblico(env, request, { operatore: OPERATORE, pagina: '/area-socio/link', azione: 'Area socio · link chiesto per un\'email senza pratiche', dettaglio: 'nessun invio' });
    }
    return html(formLink(settings, '', generico));
  }

  if (p === '/area-socio/password') {
    await assicuraSchemaSoci(env);
    if (!post) {
      const l = await leggiLink(env, url.searchParams.get('codice'));
      return l ? html(formPassword(settings, url.searchParams.get('codice'), '', l.tipo === 'primo')) : html(linkNonValido(settings), 400);
    }
    const f = await request.formData();
    const codice = String(f.get('codice') || ''), password = String(f.get('password') || ''), conferma = String(f.get('conferma') || '');
    const l = await leggiLink(env, codice);
    if (!l) return html(linkNonValido(settings), 400);
    if (password.length < PASSWORD_MIN) return html(formPassword(settings, codice, `La password deve avere almeno ${PASSWORD_MIN} caratteri.`, l.tipo === 'primo'), 400);
    if (password !== conferma) return html(formPassword(settings, codice, 'Le due password non coincidono.', l.tipo === 'primo'), 400);
    await impostaPassword(env, l.account_id, password);
    const sessione = await apriSessione(env, l.account_id);
    await registraPubblico(env, request, { operatore: OPERATORE, pagina: '/area-socio/password', azione: l.tipo === 'primo' ? 'Area socio · primo accesso: password scelta' : 'Area socio · password reimpostata', dettaglio: `account n. ${l.account_id}` });
    return new Response(null, { status: 302, headers: { Location: '/area-socio', 'Set-Cookie': cookieSessione(sessione) } });
  }

  return null;
}
