// src/shared/sicurezza-accessi.js
// PACCHETTO I1-bis (28/12/2026): titolo del Registro secondo l'esito; nuove rotte elimina-domanda (1.1) e modifica-socio (1.2).
// SICUREZZA E ACCESSI (Sezioni 6.1 e 6.4, Bibbia v2.2 §1.4, pagine 5.1 e 5.5 della numerazione storica)
// - Password: PBKDF2-SHA256 con un sale diverso per ogni utente. Le password salvate con il vecchio sale fisso
//   vengono convertite in automatico al primo accesso riuscito (nessuno deve cambiare password).
// - Blocco di 15 minuti dopo 5 tentativi sbagliati.
// - Permessi a 3 livelli: macroarea → pagina → azioni (v Visualizza, m Crea/Modifica, e Elimina, x Esporta, c Cassa).
//   Il Super Admin ha sempre tutto. L'elenco delle pagine viene dal menu (sidebar.js → elencoMacroAree).
// - Un solo punto di controllo per tutte le operazioni (regolaRotta) e un solo registro attività (registro_attivita).

import { elencoMacroAree } from '../sidebar.js';
import { testoSu } from './aspetto-temi.js';

export const AZIONI = { v: 'Visualizza', m: 'Crea/Modifica', e: 'Elimina', x: 'Esporta', c: 'Cassa' };
export const MAX_TENTATIVI = 5;
export const BLOCCO_MINUTI = 15;
export const DURATA_INVITO_ORE = 48;
export const MESI_IP = 24;
const ITERAZIONI = 100000; // massimo consentito da Cloudflare Workers
const SALI_STORICI = ['cervelli-aps-security-salt-2026', 'uilt-affiliazione-nazionale-2026'];

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hex = (buf) => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
export function casuale(byte = 16) { const b = new Uint8Array(byte); crypto.getRandomValues(b); return hex(b); }

/* ============================== PASSWORD ============================== */
async function pbkdf2(password, sale) {
  const enc = new TextEncoder();
  const chiave = await crypto.subtle.importKey('raw', enc.encode(String(password)), { name: 'PBKDF2' }, false, ['deriveBits']);
  const bit = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(sale), iterations: ITERAZIONI, hash: 'SHA-256' }, chiave, 256);
  return hex(bit);
}
function uguali(a, b) {
  a = String(a || ''); b = String(b || '');
  if (a.length !== b.length || !a.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
// { hash, sale } da salvare in utenti_gestionale.password_hash / password_salt
export async function nuovaPassword(password) { const sale = casuale(16); return { hash: await pbkdf2(password, sale), sale }; }
// Password non utilizzabile (utente invitato che non ha ancora scelto la sua)
export function passwordInutilizzabile() { return { hash: '!invito-' + casuale(16), sale: casuale(16) }; }
// { ok, migra }: migra = true se la password usa ancora il vecchio sale fisso
export async function verificaPassword(utente, password) {
  if (!utente || !password) return { ok: false };
  if (utente.password_salt) return { ok: uguali(await pbkdf2(password, utente.password_salt), utente.password_hash), migra: false };
  for (const s of SALI_STORICI) if (uguali(await pbkdf2(password, s), utente.password_hash)) return { ok: true, migra: true };
  return { ok: false };
}

/* ============================== SCHEMA D1 (una volta per istanza) ============================== */
let schemaPronto = false;
const COLONNE_UTENTI = [
  'ruolo_id INTEGER', 'avatar_colore TEXT', 'avatar_url TEXT', 'password_salt TEXT',
  'tentativi_falliti INTEGER DEFAULT 0', 'bloccato_fino TEXT', 'socio_id TEXT', 'tutore_id TEXT',
  'ultima_attivita TEXT', 'invitato_il TEXT', 'creato_da TEXT'
];

export async function assicuraSchemaAccessi(env) {
  if (schemaPronto) return;
  // 1) Colonne nuove di utenti_gestionale (socio_id e tutore_id sono TEXT come soci.id e tutori.id)
  const info = await env.DB.prepare('PRAGMA table_info(utenti_gestionale)').all();
  const esistenti = new Set((info.results || []).map(c => c.name));
  for (const def of COLONNE_UTENTI) {
    if (!esistenti.has(def.split(' ')[0])) {
      try { await env.DB.prepare(`ALTER TABLE utenti_gestionale ADD COLUMN ${def}`).run(); } catch (e) { console.warn('Colonna utenti non aggiunta:', def, e.message); }
    }
  }
  // 2) Ruoli e registro attività
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS ruoli_operatori (id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT NOT NULL UNIQUE, descrizione TEXT DEFAULT '', permessi_json TEXT NOT NULL DEFAULT '{}', creato_il TEXT DEFAULT (datetime('now')), aggiornato_il TEXT, aggiornato_da TEXT)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS registro_attivita (id INTEGER PRIMARY KEY AUTOINCREMENT, data_ora TEXT NOT NULL DEFAULT (datetime('now')), utente_id INTEGER, operatore TEXT, ruolo TEXT, ip TEXT, area TEXT, pagina TEXT, azione TEXT, dettaglio TEXT, esito TEXT DEFAULT 'ok')"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_registro_attivita_data ON registro_attivita (data_ora)")
  ]);
  // 3) Codici di reset e di invito: utente_id deve essere un NUMERO come utenti_gestionale.id.
  //    La tabella contiene solo codici temporanei (30 minuti / 48 ore): se è nel formato vecchio si ricrea.
  const tok = await env.DB.prepare('PRAGMA table_info(reset_password_token)').all();
  const col = (tok.results || []);
  const uid = col.find(c => c.name === 'utente_id');
  const formatoGiusto = uid && /INT/i.test(uid.type || '') && col.some(c => c.name === 'tipo');
  if (!formatoGiusto) {
    await env.DB.batch([
      env.DB.prepare('DROP TABLE IF EXISTS reset_password_token'),
      env.DB.prepare("CREATE TABLE reset_password_token (token_hash TEXT PRIMARY KEY, utente_id INTEGER NOT NULL, tipo TEXT NOT NULL DEFAULT 'reset', scadenza TEXT NOT NULL, usato INTEGER NOT NULL DEFAULT 0, creato_il TEXT NOT NULL DEFAULT (datetime('now')), FOREIGN KEY (utente_id) REFERENCES utenti_gestionale (id) ON DELETE CASCADE)")
    ]);
  }
  // 4) Ruoli di partenza: creati una volta sola (se li elimini non ritornano)
  const fatto = await env.DB.prepare("SELECT valore FROM impostazioni_gestionale WHERE chiave = 'ruoli_iniziali_creati'").first().catch(() => null);
  if (!fatto) {
    const stmts = ruoliIniziali().map(r => env.DB.prepare("INSERT OR IGNORE INTO ruoli_operatori (nome, descrizione, permessi_json, aggiornato_da) VALUES (?, ?, ?, 'sistema')").bind(r.nome, r.descrizione, JSON.stringify(r.permessi)));
    stmts.push(env.DB.prepare("INSERT INTO impostazioni_gestionale (chiave, valore) VALUES ('ruoli_iniziali_creati', '1') ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore"));
    await env.DB.batch(stmts);
  }
  schemaPronto = true;
}

// Proposte di partenza: modificabili ed eliminabili da 6.1
function ruoliIniziali() {
  const aree = elencoMacroAree({});
  const pagine = (n) => (aree.find(a => a.numero === String(n)) || { voci: [] }).voci.map(v => v.id);
  const dai = (perm, n, azioni, solo = null) => { perm.aree[n] = true; pagine(n).filter(id => !solo || solo.includes(id)).forEach(id => { perm.pagine[id] = azioni; }); };
  const nuovo = () => ({ aree: {}, pagine: {} });
  const direttivo = nuovo(); [1, 2, 3, 4, 5].forEach(n => dai(direttivo, n, ['v', 'x'])); dai(direttivo, 1, ['v', 'm', 'x']);
  const segreteria = nuovo(); dai(segreteria, 1, ['v', 'm', 'x']); dai(segreteria, 2, ['v', 'm', 'x']); dai(segreteria, 5, ['v', 'm'], ['5-1', '5-2']);
  const tesoreria = nuovo(); dai(tesoreria, 1, ['v', 'x'], ['1-2', '1-5']); tesoreria.pagine['1-5'] = ['v', 'm', 'x', 'c']; dai(tesoreria, 4, ['v', 'm', 'x', 'c']);
  const docente = nuovo(); dai(docente, 2, ['v', 'm']); dai(docente, 1, ['v'], ['1-4']);
  const botteghino = nuovo(); dai(botteghino, 3, ['v', 'c'], ['3-2', '3-4', '3-5']); botteghino.pagine['3-4'] = ['v', 'm', 'c']; botteghino.pagine['3-5'] = ['v', 'm', 'c'];
  return [
    { nome: 'Direttivo', descrizione: 'Consiglieri: consultano tutte le aree operative, esportano i dati e gestiscono la vita associativa.', permessi: direttivo },
    { nome: 'Segreteria', descrizione: 'Domande di ammissione, Libro Soci, tessere e quote, iscrizioni ai corsi, moduli ed email.', permessi: segreteria },
    { nome: 'Tesoreria', descrizione: 'Quote associative, prima nota, bilancio RUNTS e fatture.', permessi: tesoreria },
    { nome: 'Docente', descrizione: 'Corsi e laboratori: allievi, presenze e saggi; consultazione del registro minori e deleghe.', permessi: docente },
    { nome: 'Botteghino', descrizione: 'Serate di spettacolo: prenotazioni, ingressi e cassa.', permessi: botteghino }
  ];
}

/* ============================== PERMESSI ============================== */
export const eSuperAdmin = (u) => !!u && u.ruolo === 'super_admin';

export function permessiDi(u) {
  if (!u) return { aree: {}, pagine: {} };
  if (u._perm) return u._perm;
  let p = {}; try { p = JSON.parse(u.permessi_json || '{}') || {}; } catch (_) { p = {}; }
  u._perm = { aree: p.aree || {}, pagine: p.pagine || {} };
  return u._perm;
}
export function puo(u, pagina, azione = 'v') {
  if (!u) return false;
  if (eSuperAdmin(u)) return true;
  const p = permessiDi(u), area = String(pagina).split('-')[0], az = p.pagine[pagina];
  return !!p.aree[area] && Array.isArray(az) && az.includes('v') && az.includes(azione);
}
export function puoArea(u, numero) {
  if (eSuperAdmin(u)) return true;
  const area = elencoMacroAree({}).find(a => a.numero === String(numero));
  return !!area && area.voci.some(v => puo(u, v.id, 'v'));
}
export function nomeRuolo(u) { return eSuperAdmin(u) ? 'Super Admin' : (u && u.ruolo_nome) || 'Nessun ruolo'; }

// Albero dei permessi in testo (email di invito e cambio ruolo, riepilogo in 6.1)
export function alberoPermessi(permessi, settings = {}, superAdmin = false) {
  if (superAdmin) return 'Tutte le macroaree e tutte le pagine, con tutte le azioni (Super Admin).';
  const p = { aree: (permessi && permessi.aree) || {}, pagine: (permessi && permessi.pagine) || {} };
  const righe = [];
  for (const a of elencoMacroAree(settings)) {
    if (!p.aree[a.numero]) continue;
    const voci = a.voci.filter(v => Array.isArray(p.pagine[v.id]) && p.pagine[v.id].includes('v'));
    if (!voci.length) continue;
    righe.push(`${a.numero} · ${a.titolo}`);
    voci.forEach(v => righe.push(`   – ${v.label}: ${p.pagine[v.id].filter(k => AZIONI[k]).map(k => AZIONI[k]).join(', ')}`));
  }
  return righe.length ? righe.join('\n') : 'Nessuna sezione abilitata: vedrai solo la Dashboard.';
}

// Nome della pagina (es. "1.1 Domande Ammissione") e alias storici delle viste (es. domande → 1-1)
export function etichettaPagina(id, settings = {}) {
  for (const a of elencoMacroAree(settings)) { const v = a.voci.find(x => x.id === id); if (v) return v.label; }
  return id;
}
export function paginaDaVista(view) {
  if (/^\d+-\d+$/.test(view)) return view;
  for (const a of elencoMacroAree({})) {
    const i = a.views.indexOf(view);
    if (i >= 0 && i + 1 < a.views.length && /^\d+-\d+$/.test(a.views[i + 1])) return a.views[i + 1];
  }
  return null;
}

/* ============================== PUNTO UNICO DI CONTROLLO ============================== */
// Ogni operazione del gestionale → [pagina, azione, descrizione per il registro]
const ROTTE = {
  '/admin/approva-socio': ['1-1', 'm', 'Domanda di ammissione accolta'],
  '/admin/respingi-socio': ['1-1', 'm', 'Domanda di ammissione non accolta'],
  '/admin/salva-regole-soci': ['1-1', 'm', 'Regole di tessere e quote salvate'],
  '/admin/modifica-candidato': ['1-1', 'm', 'Dati del candidato modificati'],
  '/admin/domanda-cartacea': ['1-1', 'm', 'Domanda cartacea registrata', 'Domanda cartacea NON registrata'],
  '/admin/modulo-cartaceo-vuoto': ['1-1', 'v', 'Modulo cartaceo vuoto aperto per la stampa'],
  '/admin/elimina-domanda': ['1-1', 'e', 'Domanda di ammissione eliminata', 'Domanda di ammissione NON eliminata'],
  '/admin/api/domande-nuove': ['1-1', 'v', 'Controllo delle domande nuove'], // I2a-bis: sola lettura, non va nel Registro
  '/admin/modifica-socio': ['1-2', 'm', 'Dati del socio modificati', 'Dati del socio NON modificati'],
  '/admin/annulla-delibera-socio': ['1-2', 'm', 'Delibera annullata o domanda riaperta'],
  '/admin/elimina-socio': ['1-2', 'e', 'Socio eliminato definitivamente'],
  '/admin/salva-brand': ['6-2', 'm', 'Aspetto e brand salvati'],
  '/admin/config/aspetto': ['6-2', 'm', 'Aspetto e brand salvati'],
  '/admin/config/antispam': ['6-2', 'm', 'Protezione moduli pubblici modificata', 'Protezione moduli pubblici NON modificata']
};
const PREFISSI = [
  // Pacchetto I1: documenti riservati (shared/allegati.js), ognuno con il permesso della pagina in cui si trova
  ['/admin/allegati/1-1/', '1-1'], ['/admin/allegati/1-2/', '1-2'], ['/admin/allegati/1-4/', '1-4'], ['/admin/allegati/1-5/', '1-5'],
  ['/admin/quote/', '1-5'], ['/admin/minori/', '1-4'], ['/admin/volontari/', '1-3'],
  ['/admin/form-builder/', '5-1'], ['/admin/email-template/', '5-2'], ['/admin/ricevuta/', '5-3'], ['/admin/legale/', '6-6'],
  ['/admin/utenti/', '6-1'], ['/admin/registro/', '6-4']
];
const PAROLE = {
  salva: 'salvataggio', elimina: 'eliminazione', crea: 'creazione', duplica: 'duplicazione', stato: 'cambio di stato',
  pubblica: 'pubblicazione', ripristina: 'ripristino', promemoria: 'invio promemoria', tessera: 'tessera', cessa: 'cessazione',
  csv: 'esportazione CSV', 'consensi.csv': 'esportazione CSV dei consensi', prova: 'invio di prova', svuota: 'svuotamento registro',
  invita: 'invito nuovo utente', sblocca: 'sblocco account', reinvia: 'nuovo invio dell\'invito', modifica: 'modifica', 'ruolo-salva': 'salvataggio ruolo',
  'ruolo-elimina': 'eliminazione ruolo', 'ruolo-duplica': 'duplicazione ruolo', titolare: 'dati del titolare', nuovo: 'nuovo elemento',
  carica: 'caricamento documento riservato', apri: 'apertura documento riservato'
};
function azioneDa(resto, metodo) {
  if (/elimina|svuota/.test(resto)) return 'e';
  if (/csv|esporta/.test(resto)) return 'x';
  if (/anteprima/.test(resto)) return 'v';
  return metodo === 'GET' || metodo === 'HEAD' ? 'v' : 'm';
}
// null = rotta non soggetta a permessi di pagina
export function regolaRotta(pathname, metodo, settings = {}) {
  // Pacchetto I1-bis: il titolo nel Registro segue l'esito («… NON registrata» se l'operazione non riesce)
  if (ROTTE[pathname]) { const [pagina, azione, descrizione, descrizioneErrore] = ROTTE[pathname]; return { pagina, azione, descrizione, descrizioneErrore: descrizioneErrore || `${descrizione} · NON RIUSCITA` }; }
  for (const [pre, pagina] of PREFISSI) {
    if (!pathname.startsWith(pre)) continue;
    const resto = pathname.slice(pre.length).replace(/\/+$/, '');
    const azione = azioneDa(resto, metodo);
    const ultima = resto.split('/').filter(Boolean).pop() || '';
    const descrizione = `${etichettaPagina(pagina, settings)} · ${PAROLE[ultima] || ultima.replace(/-/g, ' ') || 'operazione'}`;
    return { pagina, azione, descrizione, descrizioneErrore: `${descrizione} · NON RIUSCITA` };
  }
  return null;
}
// Da registrare: tutte le modifiche e le esportazioni (non le semplici letture)
export const daRegistrare = (regola) => !!regola && regola.azione !== 'v';

// Riferimento leggibile dell'oggetto toccato (id socio, codice modulo...), senza leggere i file caricati
export async function riferimentoRichiesta(request) {
  try {
    const tipo = request.headers.get('Content-Type') || '';
    if (request.method !== 'POST' || !/form-urlencoded|multipart\/form-data/.test(tipo)) return '';
    if (Number(request.headers.get('Content-Length') || 0) > 200000) return '';
    const f = await request.clone().formData();
    for (const k of ['socio_id', 'utente_id', 'ruolo_id', 'codice', 'slug', 'id', 'email']) {
      const v = f.get(k);
      if (v && typeof v === 'string') return `${k}: ${v.slice(0, 80)}`;
    }
  } catch (_) {}
  return '';
}

/* ============================== REGISTRO ATTIVITÀ ============================== */
// Pacchetto I2a: senza richiesta (righe di sistema e del pubblico) restituisce '' invece di andare in errore
export function ipDi(request) { return String((request && (request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For'))) || '').split(',')[0].trim().slice(0, 60); }

export async function registraAttivita(env, { utente = null, operatore = '', request = null, area = '', pagina = '', azione = '', dettaglio = '', esito = 'ok' }) {
  try {
    await env.DB.prepare('INSERT INTO registro_attivita (utente_id, operatore, ruolo, ip, area, pagina, azione, dettaglio, esito) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(utente ? utente.utente_id || utente.id || null : null,
        String(operatore || (utente ? `${utente.nome || ''} ${utente.cognome || ''}`.trim() : '')).slice(0, 120),
        utente ? nomeRuolo(utente) : '', ipDi(request), String(area).slice(0, 20), String(pagina).slice(0, 80),
        String(azione).slice(0, 200), String(dettaglio || '').slice(0, 500), esito).run();
  } catch (e) { console.error('Registro attività non scritto:', e); }
}
// Esito dedotto dalla risposta: errore se stato >= 400 o se il redirect porta un messaggio d'errore
export function esitoRisposta(res) {
  if (!res) return 'errore';
  if (res.status >= 400) return 'errore';
  const loc = res.headers.get('Location') || '';
  return /[?&](error|errore)=|msg=errore|negato/.test(loc) ? 'errore' : 'ok';
}

/* ============================== PRESENZA E AVATAR ============================== */
// Aggiorna l'ultima attività al massimo una volta al minuto (per non consumare il database)
export async function segnaAttivita(env, u) {
  try {
    const t = u.ultima_attivita ? Date.parse(String(u.ultima_attivita).replace(' ', 'T') + 'Z') : 0;
    if (!t || Date.now() - t > 60000) await env.DB.prepare("UPDATE utenti_gestionale SET ultima_attivita = datetime('now') WHERE id = ?").bind(u.utente_id).run();
  } catch (_) {}
}
export async function chiOnline(env, mioId) {
  try {
    const r = await env.DB.prepare("SELECT u.id, u.nome, u.cognome, u.ruolo, u.avatar_colore, u.avatar_url, u.ultima_attivita, r.nome AS ruolo_nome FROM utenti_gestionale u LEFT JOIN ruoli_operatori r ON r.id = u.ruolo_id WHERE u.attivo = 1 AND u.id != ? AND u.ultima_attivita > datetime('now', '-5 minutes') ORDER BY u.ultima_attivita DESC LIMIT 12").bind(mioId).all();
    return r.results || [];
  } catch (_) { return []; }
}

export const COLORI_AVATAR = ['#1E40AF', '#15803D', '#881337', '#B45309', '#6B21A8', '#0E7490', '#BE185D', '#334155'];
export function iniziali(u) { return ((String(u.nome || '').trim()[0] || '') + (String(u.cognome || '').trim()[0] || '')).toUpperCase() || '?'; }
export function coloreAvatar(u) {
  if (/^#[0-9a-f]{6}$/i.test(u.avatar_colore || '')) return u.avatar_colore;
  const s = String(u.email || u.nome || ''); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return COLORI_AVATAR[h % COLORI_AVATAR.length];
}
export function avatarHtml(u, dim = 30, extraStyle = '') {
  const url = String(u.avatar_url || '');
  if (/^(https:\/\/|\/media\/)/.test(url)) return `<img src="${esc(url)}" alt="" width="${dim}" height="${dim}" style="width:${dim}px;height:${dim}px;border-radius:50%;object-fit:cover;flex-shrink:0;${extraStyle}">`;
  const c = coloreAvatar(u);
  return `<span aria-hidden="true" style="width:${dim}px;height:${dim}px;border-radius:50%;background:${c};color:${testoSu(c)};display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:${Math.round(dim * 0.4)}px;flex-shrink:0;${extraStyle}">${esc(iniziali(u))}</span>`;
}
