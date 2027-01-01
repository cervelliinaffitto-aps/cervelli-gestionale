// src/area-socio/as-dati.js
// PACCHETTO I2a (01/01/2027) — AREA SOCIO · Dati: account, codici dei link, sessioni.
// Scelte (decise con il Presidente 24–31/12/2026):
// - Un account per indirizzo email. Chi entra vede le domande e le tessere collegate a quella email:
//   la propria (socio maggiorenne) e quelle dei minori di cui è genitore/tutore. Nessun collegamento manuale:
//   se in 1.2 si corregge l'email di un socio, la pratica passa con essa al nuovo indirizzo.
// - Tabelle separate da quelle degli operatori (utenti_gestionale): un account socio non può MAI aprire /admin.
// - Password con la stessa protezione degli operatori (PBKDF2, sale per account, blocco dopo 5 tentativi).
// - I codici dei link e delle sessioni si salvano solo come impronta SHA-256: chi leggesse D1 non potrebbe usarli.

import { nuovaPassword, verificaPassword, MAX_TENTATIVI, BLOCCO_MINUTI, casuale } from '../shared/sicurezza-accessi.js';

export const COOKIE_SOCIO = 'cervelli_socio_session';
export const GIORNI_SESSIONE = 14;
export const GIORNI_PRIMO_LINK = 7;
export const MINUTI_LINK_RESET = 30;
export const PASSWORD_MIN = 10;
export const EMAIL_VALIDA = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/;

export async function sha256(testo) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(testo)));
  return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
}
export const emailPulita = (v) => String(v || '').trim().toLowerCase().slice(0, 200);

let pronto = false;
export async function assicuraSchemaSoci(env) {
  if (pronto) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS account_soci (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, password_hash TEXT, password_salt TEXT, attivo INTEGER NOT NULL DEFAULT 1, tentativi_falliti INTEGER NOT NULL DEFAULT 0, bloccato_fino TEXT, creato_il TEXT NOT NULL DEFAULT (datetime('now')), ultimo_accesso TEXT)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS account_soci_token (token_hash TEXT PRIMARY KEY, account_id INTEGER NOT NULL, tipo TEXT NOT NULL DEFAULT 'primo', scadenza TEXT NOT NULL, usato INTEGER NOT NULL DEFAULT 0, creato_il TEXT NOT NULL DEFAULT (datetime('now')))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS sessioni_soci (token_hash TEXT PRIMARY KEY, account_id INTEGER NOT NULL, scadenza TEXT NOT NULL, creato_il TEXT NOT NULL DEFAULT (datetime('now')))"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_sessioni_soci_account ON sessioni_soci (account_id)")
  ]);
  pronto = true;
}

// Pratiche visibili da un indirizzo email: socio con quella email + minori il cui tutore ha quella email
export async function praticheDi(env, email) {
  email = emailPulita(email);
  if (!EMAIL_VALIDA.test(email)) return [];
  const proprie = (await env.DB.prepare("SELECT * FROM soci WHERE LOWER(TRIM(COALESCE(email, ''))) = ? ORDER BY id").bind(email).all().catch(() => ({ results: [] }))).results || [];
  let minori = [];
  try {
    minori = (await env.DB.prepare("SELECT s.* FROM soci s JOIN tutori t ON t.id = s.tutore_id WHERE LOWER(TRIM(COALESCE(t.email, ''))) = ? ORDER BY s.id").bind(email).all()).results || [];
  } catch (_) { minori = []; }
  const visti = new Set(), tutte = [];
  for (const s of [...proprie, ...minori]) {
    if (visti.has(String(s.id))) continue;
    visti.add(String(s.id));
    tutte.push({ ...s, _comeTutore: Number(s.is_minore) === 1 });
  }
  return tutte;
}

export async function accountPerEmail(env, email) {
  return env.DB.prepare('SELECT * FROM account_soci WHERE email = ?').bind(emailPulita(email)).first();
}

// Crea l'account se manca (senza password: la sceglie la persona con il link)
export async function assicuraAccount(env, email) {
  email = emailPulita(email);
  await env.DB.prepare('INSERT OR IGNORE INTO account_soci (email) VALUES (?)').bind(email).run();
  return accountPerEmail(env, email);
}

export const haPassword = (a) => !!(a && a.password_hash && a.password_salt);

// Nuovo link personale (tipo 'primo' = prima password, 'reset' = password dimenticata). Restituisce il codice in chiaro.
export async function nuovoLink(env, accountId, tipo) {
  const codice = casuale(32);
  const durata = tipo === 'primo' ? `+${GIORNI_PRIMO_LINK} days` : `+${MINUTI_LINK_RESET} minutes`;
  await env.DB.batch([
    env.DB.prepare('UPDATE account_soci_token SET usato = 1 WHERE account_id = ? AND usato = 0').bind(accountId),
    env.DB.prepare("INSERT INTO account_soci_token (token_hash, account_id, tipo, scadenza) VALUES (?, ?, ?, datetime('now', ?))").bind(await sha256(codice), accountId, tipo, durata)
  ]);
  return codice;
}

// Un link recente ancora valido (per non mandare dieci email in dieci minuti)
export async function linkRecente(env, accountId, minuti = 2) {
  return env.DB.prepare("SELECT 1 FROM account_soci_token WHERE account_id = ? AND usato = 0 AND creato_il > datetime('now', ?)").bind(accountId, `-${minuti} minutes`).first();
}

export async function leggiLink(env, codice) {
  if (!/^[a-f0-9]{64}$/.test(String(codice || ''))) return null;
  return env.DB.prepare("SELECT t.account_id, t.tipo, a.email FROM account_soci_token t JOIN account_soci a ON a.id = t.account_id WHERE t.token_hash = ? AND t.usato = 0 AND t.scadenza > datetime('now') AND a.attivo = 1")
    .bind(await sha256(codice)).first();
}

export async function impostaPassword(env, accountId, password) {
  const np = await nuovaPassword(password);
  await env.DB.batch([
    env.DB.prepare('UPDATE account_soci SET password_hash = ?, password_salt = ?, tentativi_falliti = 0, bloccato_fino = NULL WHERE id = ?').bind(np.hash, np.sale, accountId),
    env.DB.prepare('UPDATE account_soci_token SET usato = 1 WHERE account_id = ?').bind(accountId),
    env.DB.prepare('DELETE FROM sessioni_soci WHERE account_id = ?').bind(accountId)
  ]);
}

// { ok, account, bloccato }
export async function verificaAccesso(env, email, password) {
  const a = await accountPerEmail(env, email);
  if (!a || !Number(a.attivo) || !haPassword(a)) return { ok: false };
  if (a.bloccato_fino && new Date(String(a.bloccato_fino).replace(' ', 'T') + 'Z') > new Date()) return { ok: false, bloccato: true };
  const v = await verificaPassword(a, password);
  if (!v.ok) {
    const n = (Number(a.tentativi_falliti) || 0) + 1;
    if (n >= MAX_TENTATIVI) await env.DB.prepare("UPDATE account_soci SET tentativi_falliti = 0, bloccato_fino = datetime('now', ?) WHERE id = ?").bind(`+${BLOCCO_MINUTI} minutes`, a.id).run();
    else await env.DB.prepare('UPDATE account_soci SET tentativi_falliti = ? WHERE id = ?').bind(n, a.id).run();
    return { ok: false, bloccato: n >= MAX_TENTATIVI, account: a };
  }
  await env.DB.prepare("UPDATE account_soci SET tentativi_falliti = 0, bloccato_fino = NULL, ultimo_accesso = datetime('now') WHERE id = ?").bind(a.id).run();
  return { ok: true, account: a };
}

export async function apriSessione(env, accountId) {
  const codice = casuale(32);
  await env.DB.prepare("INSERT INTO sessioni_soci (token_hash, account_id, scadenza) VALUES (?, ?, datetime('now', ?))").bind(await sha256(codice), accountId, `+${GIORNI_SESSIONE} days`).run();
  if (Math.random() < 0.05) await env.DB.prepare("DELETE FROM sessioni_soci WHERE scadenza < datetime('now')").run().catch(() => {});
  return codice;
}

export function codiceDaCookie(request) {
  const c = request.headers.get('Cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + COOKIE_SOCIO + '=([a-f0-9]{64})'));
  return m ? m[1] : '';
}

export async function accountDaSessione(env, request) {
  const codice = codiceDaCookie(request);
  if (!codice) return null;
  return env.DB.prepare("SELECT a.* FROM sessioni_soci s JOIN account_soci a ON a.id = s.account_id WHERE s.token_hash = ? AND s.scadenza > datetime('now') AND a.attivo = 1")
    .bind(await sha256(codice)).first();
}

export async function chiudiSessione(env, request) {
  const codice = codiceDaCookie(request);
  if (codice) await env.DB.prepare('DELETE FROM sessioni_soci WHERE token_hash = ?').bind(await sha256(codice)).run();
}

export const cookieSessione = (codice) => `${COOKIE_SOCIO}=${codice}; Path=/area-socio; HttpOnly; Secure; SameSite=Lax; Max-Age=${GIORNI_SESSIONE * 86400}`;
export const cookieChiuso = () => `${COOKIE_SOCIO}=; Path=/area-socio; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
