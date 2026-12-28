// src/shared/antispam.js
// PACCHETTO I1 (28/12/2026) — Limite di invii per connessione (debito D1 della Bibbia v3).
// Vale per i moduli pubblici (/iscrizione, /modulo/<codice>), per «Password dimenticata?» e per l'accesso al gestionale.
// Il campo trappola invisibile c'era già in tutti i moduli pubblici (public-forms/modulo-pubblico.js, campo «sito_web»).
//
// Privacy (art. 5 e 25 GDPR): l'indirizzo IP NON si salva. Si salva solo un'impronta (SHA-256 con un sale segreto
// generato una volta e conservato in D1), che non permette di risalire all'IP. Le righe si cancellano da sole dopo 24 ore.
// Nessuna risorsa esterna: niente Turnstile o reCAPTCHA (regola 1.4 della Bibbia).
//
// Limiti modificabili da D1 (impostazioni_gestionale), senza toccare il codice:
//   antispam_moduli_max / antispam_moduli_minuti   predefiniti 10 invii ogni 10 minuti
//   antispam_password_max / antispam_password_minuti predefiniti 3 richieste ogni 15 minuti
//   antispam_accesso_max / antispam_accesso_minuti   predefiniti 20 tentativi ogni 10 minuti
// Il limite dei moduli è volutamente largo: in un open day più famiglie possono iscriversi dalla stessa rete Wi-Fi.

import { ipDi } from './sicurezza-accessi.js';

const PREDEFINITI = {
  moduli: { max: 10, minuti: 10 },
  password: { max: 3, minuti: 15 },
  accesso: { max: 20, minuti: 10 }
};

let schemaPronto = false;
let saleInMemoria = '';

async function assicuraSchema(env) {
  if (schemaPronto) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS invii_limite (id INTEGER PRIMARY KEY AUTOINCREMENT, ambito TEXT NOT NULL, impronta TEXT NOT NULL, il TEXT NOT NULL DEFAULT (datetime('now')))"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_invii_limite ON invii_limite (ambito, impronta, il)")
  ]);
  schemaPronto = true;
}

async function sale(env) {
  if (saleInMemoria) return saleInMemoria;
  const r = await env.DB.prepare("SELECT valore FROM impostazioni_gestionale WHERE chiave = 'antispam_sale'").first().catch(() => null);
  if (r && r.valore) return (saleInMemoria = r.valore);
  const b = new Uint8Array(24); crypto.getRandomValues(b);
  const nuovo = Array.from(b).map(x => x.toString(16).padStart(2, '0')).join('');
  await env.DB.prepare("INSERT INTO impostazioni_gestionale (chiave, valore) VALUES ('antispam_sale', ?) ON CONFLICT(chiave) DO NOTHING").bind(nuovo).run();
  const letto = await env.DB.prepare("SELECT valore FROM impostazioni_gestionale WHERE chiave = 'antispam_sale'").first();
  return (saleInMemoria = (letto && letto.valore) || nuovo);
}

async function impronta(env, request) {
  const ip = ipDi(request) || 'sconosciuto';
  const dati = new TextEncoder().encode((await sale(env)) + '|' + ip);
  const h = await crypto.subtle.digest('SHA-256', dati);
  return Array.from(new Uint8Array(h)).slice(0, 16).map(x => x.toString(16).padStart(2, '0')).join('');
}

async function limiti(env, ambito) {
  const base = PREDEFINITI[ambito] || PREDEFINITI.moduli;
  try {
    const r = await env.DB.prepare("SELECT chiave, valore FROM impostazioni_gestionale WHERE chiave IN (?, ?)").bind(`antispam_${ambito}_max`, `antispam_${ambito}_minuti`).all();
    const m = {}; (r.results || []).forEach(x => { m[x.chiave] = parseInt(x.valore, 10); });
    const max = m[`antispam_${ambito}_max`], minuti = m[`antispam_${ambito}_minuti`];
    return { max: max > 0 ? max : base.max, minuti: minuti > 0 && minuti <= 1440 ? minuti : base.minuti };
  } catch (_) { return base; }
}

// true = troppi invii: la richiesta va fermata. In caso di problemi del database non blocca mai nessuno.
export async function troppiInvii(env, request, ambito = 'moduli') {
  try {
    await assicuraSchema(env);
    const imp = await impronta(env, request);
    const { max, minuti } = await limiti(env, ambito);
    const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM invii_limite WHERE ambito = ? AND impronta = ? AND il > datetime('now', ?)")
      .bind(ambito, imp, `-${minuti} minutes`).first();
    if (Number(r && r.n) >= max) return true;
    await env.DB.prepare("INSERT INTO invii_limite (ambito, impronta) VALUES (?, ?)").bind(ambito, imp).run();
    // Pulizia: circa una volta ogni 50 richieste si tolgono le righe più vecchie di 24 ore
    if (Math.random() < 0.02) await env.DB.prepare("DELETE FROM invii_limite WHERE il < datetime('now', '-1 day')").run();
    return false;
  } catch (e) {
    console.error('Controllo antispam non riuscito (la richiesta passa):', e);
    return false;
  }
}

export const MESSAGGIO_TROPPI_INVII = 'Abbiamo ricevuto troppi invii ravvicinati da questa connessione. Per proteggere il servizio, riprova tra qualche minuto.';
