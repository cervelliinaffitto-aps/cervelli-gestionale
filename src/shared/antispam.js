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
//   antispam_moduli_max / antispam_moduli_minuti   predefiniti 30 invii ogni 10 minuti (I1-bis: da 10 a 30)
//   antispam_password_max / antispam_password_minuti predefiniti 3 richieste ogni 15 minuti
//   antispam_accesso_max / antispam_accesso_minuti   predefiniti 20 tentativi ogni 10 minuti
//   antispam_socio_accesso_* (20 ogni 10 minuti) e antispam_socio_link_* (3 ogni 15 minuti): Area socio, Pacchetto I2a
// Il limite dei moduli è volutamente largo: in un open day più famiglie possono iscriversi dalla stessa rete Wi-Fi.
//
// PACCHETTO I1-bis (28/12/2026) — debito D6 chiuso: i limiti dei moduli si cambiano dalla pagina 6.2 (riquadro
// «Protezione dei moduli pubblici»), con una «Modalità evento» (open day, saggi, iscrizioni in sala) che alza il
// limite fino all'orario scelto e poi torna DA SOLA al valore normale. Tetto massimo: 150 invii ogni 10 minuti.
//   antispam_evento_fino  data e ora di fine (ISO, UTC)   antispam_evento_max  limite durante l'evento

import { ipDi } from './sicurezza-accessi.js';
// Pacchetto I2a: i blocchi finiscono nel Registro 6.4 (filtro «Pubblico»), una riga per rete e per finestra
import { registraBloccoAntispam } from './registro-pubblico.js';

const PREDEFINITI = {
  moduli: { max: 30, minuti: 10 },
  password: { max: 3, minuti: 15 },
  accesso: { max: 20, minuti: 10 },
  // Pacchetto I2a · Area socio: accesso con password e richiesta del link personale
  socio_accesso: { max: 20, minuti: 10 },
  socio_link: { max: 3, minuti: 15 }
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

export const TETTO_MODULI = 150;
export const EVENTO_PREDEFINITO = 150;
const ORE_MAX_EVENTO = 72;

async function limiti(env, ambito) {
  const base = PREDEFINITI[ambito] || PREDEFINITI.moduli;
  try {
    const r = await env.DB.prepare("SELECT chiave, valore FROM impostazioni_gestionale WHERE chiave IN (?, ?, 'antispam_evento_fino', 'antispam_evento_max')").bind(`antispam_${ambito}_max`, `antispam_${ambito}_minuti`).all();
    const m = {}; (r.results || []).forEach(x => { m[x.chiave] = x.valore; });
    const max = parseInt(m[`antispam_${ambito}_max`], 10), minuti = parseInt(m[`antispam_${ambito}_minuti`], 10);
    const out = { max: max > 0 ? max : base.max, minuti: minuti > 0 && minuti <= 1440 ? minuti : base.minuti };
    if (ambito === 'moduli') {
      out.max = Math.min(out.max, TETTO_MODULI);
      // Modalità evento attiva: vale fino all'orario indicato, poi si torna da soli al limite normale
      const fino = Date.parse(m.antispam_evento_fino || '');
      if (fino && fino > Date.now()) {
        const ev = parseInt(m.antispam_evento_max, 10);
        out.max = Math.max(out.max, Math.min(ev > 0 ? ev : EVENTO_PREDEFINITO, TETTO_MODULI));
      }
    }
    return out;
  } catch (_) { return base; }
}

// ---------------------------------------------------------------------------------------------
// Pagina 6.2 · riquadro «Protezione dei moduli pubblici» (Pacchetto I1-bis)
// Pacchetto I1-ter: è una scheda numerata e apribile di 6.2 (classe brand-card), sempre l'ultima della pagina.
// ---------------------------------------------------------------------------------------------
export async function statoAntispam(env) {
  const l = await limiti(env, 'moduli');
  let normale = PREDEFINITI.moduli.max, fino = '', evMax = EVENTO_PREDEFINITO;
  try {
    const r = await env.DB.prepare("SELECT chiave, valore FROM impostazioni_gestionale WHERE chiave IN ('antispam_moduli_max', 'antispam_evento_fino', 'antispam_evento_max')").all();
    (r.results || []).forEach(x => {
      if (x.chiave === 'antispam_moduli_max' && parseInt(x.valore, 10) > 0) normale = Math.min(parseInt(x.valore, 10), TETTO_MODULI);
      if (x.chiave === 'antispam_evento_fino') fino = x.valore || '';
      if (x.chiave === 'antispam_evento_max' && parseInt(x.valore, 10) > 0) evMax = Math.min(parseInt(x.valore, 10), TETTO_MODULI);
    });
  } catch (_) {}
  const attivo = !!(Date.parse(fino) > Date.now());
  return { normale, minuti: l.minuti, eventoAttivo: attivo, eventoFino: attivo ? fino : '', eventoMax: evMax, inVigore: l.max };
}

export function pannelloAntispam(st, { puoModificare = true, colore = '#8b5cf6' } = {}) {
  const dis = puoModificare ? '' : ' disabled';
  const stileInput = 'background:#0d0e13;border:1px solid #333645;color:#f4f4f5;border-radius:7px;padding:0.5rem 0.65rem;font:inherit;font-size:0.88rem;';
  return `
  <section id="antispam" class="brand-card antispam-box">
    <div class="brand-card-title antispam-tit">
      <svg width="22" height="22" fill="none" stroke="${colore}" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
      <span>Protezione dei moduli pubblici</span>
    </div>
    <p style="margin:0.4rem 0 1rem;color:#a1a1aa;font-size:0.84rem;line-height:1.5;max-width:780px;">
      Il gestionale non distingue i singoli telefoni: chi usa lo <strong>stesso Wi-Fi</strong> (open day, saggio, sala) conta come una sola connessione.
      Oltre il limite, il modulo chiede di riprovare tra qualche minuto. Serve a fermare i programmi automatici che riempiono i moduli di spam.
    </p>
    <div id="antispamStato" role="status" style="padding:0.75rem 0.95rem;border-radius:9px;margin-bottom:1rem;font-size:0.88rem;${st.eventoAttivo ? 'border:1px solid #f59e0b;background:rgba(245,158,11,0.12);color:#fcd34d;' : 'border:1px solid #10b981;background:rgba(16,185,129,0.1);color:#6ee7b7;'}">
      ${st.eventoAttivo
        ? `🎭 <strong>Modalità evento attiva</strong>: fino a <strong>${st.eventoMax}</strong> invii ogni ${st.minuti} minuti dalla stessa rete, fino al <strong><span data-ora-locale="${escAttr(st.eventoFino)}">${escAttr(st.eventoFino)}</span></strong>. Poi si torna da soli a ${st.normale}.`
        : `✅ Limite normale in vigore: <strong>${st.normale}</strong> invii ogni ${st.minuti} minuti dalla stessa rete.`}
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:1rem;">
      <form method="POST" action="/admin/config/antispam" style="background:#0d0e13;border:1px solid #1e2029;border-radius:10px;padding:1rem;" class="antispam-sez">
        <input type="hidden" name="azione" value="normale">
        <h4 style="margin:0 0 0.6rem;color:#e4e4e7;font-size:0.92rem;">Limite di tutti i giorni</h4>
        <label style="display:flex;flex-direction:column;gap:0.3rem;font-size:0.78rem;color:#a1a1aa;">Invii ogni ${st.minuti} minuti dalla stessa rete (da 5 a ${TETTO_MODULI})
          <input type="number" name="normale" min="5" max="${TETTO_MODULI}" step="1" value="${st.normale}" required style="${stileInput}max-width:140px;"${dis}>
        </label>
        <p style="font-size:0.75rem;color:#71717a;margin:0.6rem 0 0.8rem;">Consigliato: 30. Più alto = meno protezione dai programmi automatici.</p>
        <button type="submit" style="background:${colore};border:none;color:#fff;padding:0.5rem 1rem;border-radius:8px;font-weight:600;font-size:0.84rem;cursor:pointer;"${dis}>💾 Salva limite</button>
      </form>
      <form method="POST" action="/admin/config/antispam" id="formEvento" style="background:#0d0e13;border:1px solid #1e2029;border-radius:10px;padding:1rem;" class="antispam-sez">
        <input type="hidden" name="azione" value="evento">
        <input type="hidden" name="fino_iso" id="eventoFinoIso">
        <h4 style="margin:0 0 0.6rem;color:#e4e4e7;font-size:0.92rem;">🎭 Modalità evento (open day, saggi, iscrizioni in sala)</h4>
        <div style="display:flex;gap:0.8rem;flex-wrap:wrap;">
          <label style="display:flex;flex-direction:column;gap:0.3rem;font-size:0.78rem;color:#a1a1aa;">Invii ogni ${st.minuti} minuti
            <input type="number" name="evento_max" min="10" max="${TETTO_MODULI}" step="1" value="${st.eventoMax}" required style="${stileInput}max-width:120px;"${dis}>
          </label>
          <!-- Pacchetto I1-quater: giorno e ORA separati (orologio del dispositivo), durata calcolata e scorciatoie -->
          <label style="display:flex;flex-direction:column;gap:0.3rem;font-size:0.78rem;color:#a1a1aa;">Fino al giorno
            <input type="date" id="eventoGiorno" required style="${stileInput}max-width:170px;"${dis}>
          </label>
          <label style="display:flex;flex-direction:column;gap:0.3rem;font-size:0.78rem;color:#a1a1aa;">alle ore 🕒
            <input type="time" id="eventoOra" step="60" required style="${stileInput}max-width:130px;"${dis}>
          </label>
        </div>
        <p id="eventoDurata" role="status" aria-live="polite" style="margin:0.55rem 0 0;font-size:0.82rem;color:#fcd34d;"></p>
        <div style="display:flex;gap:0.4rem;flex-wrap:wrap;margin:0.6rem 0 0.8rem;" aria-label="Scorciatoie">
          ${[[1, '+1 ora'], [2, '+2 ore'], [4, '+4 ore'], [8, '+8 ore']].map(([h, t]) => `<button type="button" class="antispam-rapido" data-ore="${h}" style="background:#181922;border:1px solid #272a37;color:#e4e4e7;padding:0.3rem 0.65rem;border-radius:999px;font-size:0.76rem;cursor:pointer;"${dis}>${t}</button>`).join('')}
          <button type="button" class="antispam-rapido" data-sera="1" style="background:#181922;border:1px solid #272a37;color:#e4e4e7;padding:0.3rem 0.65rem;border-radius:999px;font-size:0.76rem;cursor:pointer;"${dis}>Fino alle 23:59 di oggi</button>
        </div>
        <p style="margin:0 0 0.8rem;font-size:0.74rem;color:#a1a1aa;">Massimo ${ORE_MAX_EVENTO} ore. Alla scadenza il limite torna da solo a quello normale.</p>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="submit" style="background:#b45309;border:none;color:#fff;padding:0.5rem 1rem;border-radius:8px;font-weight:600;font-size:0.84rem;cursor:pointer;"${dis}>🎭 Attiva modalità evento</button>
          ${st.eventoAttivo ? `<button type="submit" form="formFineEvento" style="background:transparent;border:1px solid #ef4444;color:#fca5a5;padding:0.5rem 1rem;border-radius:8px;font-weight:600;font-size:0.84rem;cursor:pointer;"${dis}>⏹️ Termina ora</button>` : ''}
        </div>
      </form>
    </div>
    <form method="POST" action="/admin/config/antispam" id="formFineEvento" hidden><input type="hidden" name="azione" value="fine_evento"></form>
    <p style="font-size:0.74rem;color:#71717a;margin:0.9rem 0 0;">Ogni modifica è scritta nel Registro attività (6.4). Gli indirizzi IP non vengono salvati: solo un'impronta cifrata, cancellata dopo 24 ore.</p>
  </section>
  <style>
    body.light-theme .admin-content-scroll .antispam-box { background:#ffffff !important; border-color:#e2e8f0 !important; }
    body.light-theme .admin-content-scroll .antispam-sez { background:#f8fafc !important; border-color:#e2e8f0 !important; }
    body.light-theme .admin-content-scroll .antispam-tit, body.light-theme .admin-content-scroll .antispam-sez h4 { color:#0f172a !important; }
    body.light-theme .admin-content-scroll .antispam-box input { background:#ffffff !important; color:#0f172a !important; border-color:#cbd5e1 !important; }
    body.light-theme .admin-content-scroll #antispamStato { color:#0f172a !important; }
    body.light-theme .admin-content-scroll #eventoDurata { color:#92400e !important; }
  </style>
  <script>
    (function () {
      var p = function (n) { return String(n).padStart(2, '0'); };
      var loc = function (d) { return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); };
      document.querySelectorAll('[data-ora-locale]').forEach(function (el) {
        var d = new Date(el.getAttribute('data-ora-locale'));
        if (!isNaN(d)) el.textContent = d.toLocaleString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
      });
      var gg = document.getElementById('eventoGiorno'), hh = document.getElementById('eventoOra'), out = document.getElementById('eventoDurata');
      if (!gg || !hh) return;
      var MAX = ${ORE_MAX_EVENTO} * 3600000;
      var imposta = function (d) { var l = loc(d); gg.value = l.slice(0, 10); hh.value = l.slice(11, 16); calcola(); };
      var fine = function () { if (!gg.value || !hh.value) return null; var d = new Date(gg.value + 'T' + hh.value); return isNaN(d) ? null : d; };
      var calcola = function () {
        var d = fine(), ora = new Date();
        if (!d) { out.textContent = 'Scegli giorno e ora di fine.'; return false; }
        var ms = d - ora;
        if (ms <= 0) { out.textContent = '⚠️ Questo orario è già passato.'; out.style.color = '#fca5a5'; return false; }
        if (ms > MAX) { out.textContent = '⚠️ Oltre il massimo di ${ORE_MAX_EVENTO} ore: scegli un orario più vicino.'; out.style.color = '#fca5a5'; return false; }
        var min = Math.ceil(ms / 60000), h = Math.floor(min / 60), m = min % 60;
        out.style.color = '#fcd34d';
        out.textContent = '⏱️ Durata: ' + (h ? h + ' h ' : '') + (m ? m + ' min' : (h ? '' : 'meno di 1 min')) + ' — fino a ' + d.toLocaleString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '.';
        return true;
      };
      var ora0 = new Date(); gg.min = loc(ora0).slice(0, 10); gg.max = loc(new Date(ora0.getTime() + MAX)).slice(0, 10);
      imposta(new Date(ora0.getTime() + 4 * 3600000));
      gg.addEventListener('input', calcola); hh.addEventListener('input', calcola);
      gg.addEventListener('change', calcola); hh.addEventListener('change', calcola);
      document.querySelectorAll('.antispam-rapido').forEach(function (b) {
        b.addEventListener('click', function () {
          var d = new Date();
          if (b.getAttribute('data-sera')) d.setHours(23, 59, 0, 0); else d = new Date(d.getTime() + parseInt(b.getAttribute('data-ore'), 10) * 3600000);
          imposta(d);
        });
      });
      setInterval(calcola, 30000);
      document.getElementById('formEvento').addEventListener('submit', function (e) {
        if (!calcola()) { e.preventDefault(); hh.focus(); return; }
        document.getElementById('eventoFinoIso').value = fine().toISOString();
      });
    })();
  </script>`;
}

function escAttr(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// Salvataggio (POST /admin/config/antispam). Permesso «Modificare» di 6.2, controllato da regolaRotta.
export async function salvaAntispam(request, env, url) {
  const torna = (q) => Response.redirect(`${url.origin}/admin?view=6-2&${q}#antispam`, 302);
  const errore = (t) => new Response(null, { status: 302, headers: { Location: `${url.origin}/admin?view=6-2&error=${encodeURIComponent(t)}#antispam`, 'X-Motivo': encodeURIComponent(t) } });
  try {
    const f = await request.formData();
    const azione = (f.get('azione') || '').toString();
    const metti = (k, v) => env.DB.prepare("INSERT INTO impostazioni_gestionale (chiave, valore) VALUES (?, ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore").bind(k, String(v));
    if (azione === 'normale') {
      const n = parseInt(f.get('normale'), 10);
      if (!(n >= 5 && n <= TETTO_MODULI)) return errore(`Limite non salvato: scegli un numero tra 5 e ${TETTO_MODULI}.`);
      await metti('antispam_moduli_max', n).run();
      return torna('success=antispam');
    }
    if (azione === 'evento') {
      const n = parseInt(f.get('evento_max'), 10);
      const fino = Date.parse((f.get('fino_iso') || '').toString());
      if (!(n >= 10 && n <= TETTO_MODULI)) return errore(`Modalità evento non attivata: scegli un numero tra 10 e ${TETTO_MODULI}.`);
      if (!fino || fino <= Date.now()) return errore("Modalità evento non attivata: l'orario di fine deve essere nel futuro.");
      if (fino > Date.now() + ORE_MAX_EVENTO * 3600000) return errore(`Modalità evento non attivata: può durare al massimo ${ORE_MAX_EVENTO} ore.`);
      await env.DB.batch([metti('antispam_evento_max', n), metti('antispam_evento_fino', new Date(fino).toISOString())]);
      return torna('success=evento');
    }
    if (azione === 'fine_evento') {
      await metti('antispam_evento_fino', '').run();
      return torna('success=fine_evento');
    }
    return errore('Operazione non riconosciuta.');
  } catch (e) {
    console.error('Salvataggio antispam non riuscito:', e);
    return errore('Impostazione non salvata per un problema tecnico. Riprova.');
  }
}

// true = troppi invii: la richiesta va fermata. In caso di problemi del database non blocca mai nessuno.
export async function troppiInvii(env, request, ambito = 'moduli') {
  try {
    await assicuraSchema(env);
    const imp = await impronta(env, request);
    const { max, minuti } = await limiti(env, ambito);
    const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM invii_limite WHERE ambito = ? AND impronta = ? AND il > datetime('now', ?)")
      .bind(ambito, imp, `-${minuti} minutes`).first();
    if (Number(r && r.n) >= max) { await registraBloccoAntispam(env, request, ambito, imp, minuti); return true; }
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
