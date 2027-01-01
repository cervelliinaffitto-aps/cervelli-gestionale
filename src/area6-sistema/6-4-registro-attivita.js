// src/area6-sistema/6-4-registro-attivita.js
// SEZIONE 6.4 — Log & Tracciamento (Bibbia v2.2, «Registro Attività & Log di Sistema»)
// Ogni operazione passa dal punto unico di controllo di index.js e finisce in registro_attivita:
// data e ora, operatore, ruolo, IP, area, pagina, azione, riferimento ed esito.
// Le righe non si cancellano mai. Gli IP più vecchi di 24 mesi vengono oscurati (minimizzazione GDPR).
// Esportazione CSV separata da «;» (regola della Bibbia): GET /admin/registro/csv
// PACCHETTO I2a (01/01/2027): filtro «Chi» (Operatori / Pubblico). Le righe del pubblico (sito e Area socio) si
// cancellano dopo 12 mesi (shared/registro-pubblico.js); quelle degli operatori restano per sempre.
// Il CSV completo del registro pubblico (filtro Pubblico senza altri filtri) segna le righe come scaricate.

import { leggibileSu } from '../shared/aspetto-temi.js';
import { stile } from './6-6-dati-legali.js';
import { assicuraSchemaAccessi, MESI_IP } from '../shared/sicurezza-accessi.js';
import { elencoMacroAree } from '../sidebar.js';
import { SQL_PUBBLICO, SQL_OPERATORI, MESI_PUBBLICO, statoScadenzaPubblico, segnaCsvPubblico } from '../shared/registro-pubblico.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dataOraIt = (s) => { if (!s) return ''; const d = new Date(String(s).replace(' ', 'T') + 'Z'); return isNaN(d) ? String(s) : d.toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }); };

async function oscuraIpVecchi(env) {
  try { await env.DB.prepare(`UPDATE registro_attivita SET ip = 'oscurato' WHERE ip IS NOT NULL AND ip != '' AND ip != 'oscurato' AND data_ora < datetime('now', '-${MESI_IP} months')`).run(); } catch (_) {}
}

function filtri(q) {
  const w = [], b = [];
  if (q.get('chi') === 'pubblico') w.push(SQL_PUBBLICO);
  if (q.get('chi') === 'operatori') w.push(SQL_OPERATORI);
  const op = (q.get('operatore') || '').slice(0, 120);
  if (op) { w.push('operatore = ?'); b.push(op); }
  const area = (q.get('area') || '').slice(0, 20);
  if (area) { w.push('area = ?'); b.push(area); }
  if (q.get('esito') === 'errore') w.push("esito = 'errore'");
  const cerca = (q.get('cerca') || '').trim().slice(0, 80);
  if (cerca) { w.push('(azione LIKE ? OR dettaglio LIKE ? OR pagina LIKE ?)'); b.push(`%${cerca}%`, `%${cerca}%`, `%${cerca}%`); }
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.get('dal') || '')) { w.push('data_ora >= ?'); b.push(q.get('dal')); }
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.get('al') || '')) { w.push("data_ora < date(?, '+1 day')"); b.push(q.get('al')); }
  return { where: w.length ? 'WHERE ' + w.join(' AND ') : '', bind: b };
}
const nomeArea = (a, settings) => a === 'pubblico' ? 'Sito pubblico e Area socio' : a === 'accesso' ? 'Accessi' : ((elencoMacroAree(settings).find(x => x.numero === String(a)) || {}).titolo ? `${a} · ${elencoMacroAree(settings).find(x => x.numero === String(a)).titolo}` : a || '—');


const PER_PAGINA = 50;
const giornoIt = (s) => { const d = new Date(String(s).replace(' ', 'T') + 'Z'); if (isNaN(d)) return ''; const g = (x) => x.toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }); const oggi = new Date(); const ieri = new Date(Date.now() - 864e5); const v = g(d); return v === g(oggi) ? 'Oggi' : v === g(ieri) ? 'Ieri' : d.toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); };
const oraIt = (s) => { const d = new Date(String(s).replace(' ', 'T') + 'Z'); return isNaN(d) ? '' : d.toLocaleTimeString('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', second: '2-digit' }); };

// Ogni operazione è una voce che va a capo da sola: si legge tutta senza barra di scorrimento laterale
function elencoVoci(righe, settings) {
  let giorno = '', html = '';
  for (const r of righe) {
    const g = giornoIt(r.data_ora);
    if (g !== giorno) { if (giorno) html += '</ol>'; giorno = g; html += `<h4 class="rg-giorno">${esc(g)}</h4><ol class="rg-lista">`; }
    const ko = r.esito === 'errore';
    const meta = [
      `👤 ${esc(r.operatore || '—')}${r.ruolo ? ` <span class="rg-ruolo">${esc(r.ruolo)}</span>` : ''}`,
      `📂 ${esc(nomeArea(r.area, settings))}${r.pagina ? ' › ' + esc(r.pagina) : ''}`,
      r.ip ? `🌐 IP ${esc(r.ip)}` : ''
    ].filter(Boolean).join('<span class="rg-sep" aria-hidden="true">·</span>');
    html += `<li class="rg-voce${ko ? ' ko' : ''}">
      <div class="rg-ora"><time datetime="${esc(r.data_ora)}">${esc(oraIt(r.data_ora))}</time><span class="dl-esito ${ko ? 'no' : 'si'}">${ko ? '✗ Errore' : '✓ Ok'}</span></div>
      <div class="rg-corpo"><div class="rg-azione">${esc(r.azione || '')}</div>${r.dettaglio ? `<div class="rg-dettaglio">${esc(r.dettaglio)}</div>` : ''}<div class="rg-meta">${meta}</div></div>
    </li>`;
  }
  return STILE_VOCI + html + '</ol>';
}

function navigazione(qs, pag, pagine) {
  if (pagine < 2) return '';
  const link = (p, t, attiva = true) => { const u = new URLSearchParams(qs); u.set('view', '6-4'); if (p > 1) u.set('pag', p); return attiva ? `<a class="dl-btn" href="/admin?${esc(u.toString())}">${t}</a>` : `<span class="dl-btn" aria-disabled="true" style="opacity:.45">${t}</span>`; };
  return `<nav class="rg-pagine" aria-label="Pagine del registro">${link(1, '⏮ Prime', pag > 1)}${link(pag - 1, '← Più recenti', pag > 1)}<span class="dl-muto">Pagina ${pag} di ${pagine}</span>${link(pag + 1, 'Più vecchie →', pag < pagine)}${link(pagine, 'Ultime ⏭', pag < pagine)}</nav>`;
}

const STILE_VOCI = `<style>
  .rg-giorno{font-family:'Outfit',sans-serif;font-size:.95rem;text-transform:capitalize;margin:1rem 0 .4rem;color:#d4d4d8;position:sticky;top:0;background:#13141b;padding:.35rem 0;z-index:1}
  .rg-lista{list-style:none;margin:0;padding:0}
  .rg-voce{display:flex;gap:1rem;padding:.7rem .4rem;border-bottom:1px solid #272a37;border-left:3px solid transparent}
  .rg-voce.ko{border-left-color:#f87171;background:rgba(248,113,113,.06)}
  .rg-ora{flex:0 0 5.5rem;display:flex;flex-direction:column;gap:.2rem;font-variant-numeric:tabular-nums;font-size:.88rem;color:#a1a1aa}
  .rg-corpo{flex:1;min-width:0}
  .rg-azione{font-weight:700;color:#f4f4f5;overflow-wrap:anywhere}
  .rg-dettaglio{margin-top:.15rem;line-height:1.45;color:#e4e4e7;overflow-wrap:anywhere}
  .rg-meta{margin-top:.3rem;font-size:.8rem;color:#a1a1aa;display:flex;flex-wrap:wrap;gap:.25rem .5rem}
  .rg-ruolo{border:1px solid #3f3f46;border-radius:999px;padding:0 .45rem;margin-left:.2rem}
  .rg-sep{opacity:.5}
  .rg-pagine{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem;margin-top:1rem}
  @media (max-width:600px){.rg-voce{flex-direction:column;gap:.3rem}.rg-ora{flex:none;flex-direction:row;gap:.6rem}}
  body.light-theme .rg-giorno{background:#fff;color:#1e293b} body.light-theme .rg-voce{border-bottom-color:#e2e8f0}
  body.light-theme .rg-azione{color:#0f172a} body.light-theme .rg-dettaglio{color:#1e293b}
  body.light-theme .rg-ora,body.light-theme .rg-meta{color:#475569} body.light-theme .rg-ruolo{border-color:#cbd5e1}
  body.light-theme .rg-voce.ko{background:#fef2f2;border-left-color:#b91c1c}
</style>`;

export async function loadRegistroAttivitaView(env, settings, url) {
  await assicuraSchemaAccessi(env);
  await oscuraIpVecchi(env);
  const q = url.searchParams;
  const { where, bind } = filtri(q);
  // Pacchetto G: niente più tabella larga da scorrere di lato; elenco a voci, 50 per pagina, raggruppate per giorno
  const tot = await env.DB.prepare(`SELECT COUNT(*) AS n FROM registro_attivita ${where}`).bind(...bind).first();
  const n = (tot && tot.n) || 0;
  const pagine = Math.max(1, Math.ceil(n / PER_PAGINA));
  const pag = Math.min(pagine, Math.max(1, parseInt(q.get('pag'), 10) || 1));
  const righe = (await env.DB.prepare(`SELECT * FROM registro_attivita ${where} ORDER BY id DESC LIMIT ? OFFSET ?`).bind(...bind, PER_PAGINA, (pag - 1) * PER_PAGINA).all()).results || [];
  const operatori = (await env.DB.prepare('SELECT DISTINCT operatore FROM registro_attivita WHERE operatore IS NOT NULL AND operatore != \'\' ORDER BY operatore LIMIT 200').all()).results || [];
  const c = settings.colore_area_6 || '#334155';
  const acc = leggibileSu(c, '#13141b');
  const qs = new URLSearchParams(); ['chi', 'operatore', 'area', 'esito', 'cerca', 'dal', 'al'].forEach(k => { if (q.get(k)) qs.set(k, q.get(k)); });
  const sel = (k, v) => q.get(k) === v ? ' selected' : '';
  // Pacchetto I2a: righe del pubblico in scadenza entro 30 giorni e non ancora scaricate
  const sc = await statoScadenzaPubblico(env);
  const avvisoScadenza = sc ? `<div class="dl-card" role="status" style="border-left:4px solid #f59e0b"><h3>⏳ Registro pubblico in scadenza</h3>
      <p>${sc.righe} righe del pubblico compiono ${MESI_PUBBLICO} mesi dal ${esc(sc.scadenza)} e non sono ancora state scaricate. Scarica il CSV: dopo il download si cancellano alla scadenza; senza download, 30 giorni dopo.</p>
      <p><a class="dl-btn dl-btn-primary" href="/admin/registro/csv?chi=pubblico">⬇️ Scarica il CSV del registro pubblico</a></p></div>` : '';
  return `${stile(c, acc)}
  <div class="dl-wrap">
    <div class="dl-testa"><h2 class="dl-titolo">🧾 6.4 Log & Tracciamento</h2>
      <p class="dl-sotto">Chi ha fatto cosa, quando e da dove. Le righe degli operatori non si cancellano mai; gli indirizzi IP più vecchi di ${MESI_IP} mesi vengono oscurati in automatico. Le righe del pubblico (sito e Area socio, senza contenuti né IP) si cancellano dopo ${MESI_PUBBLICO} mesi.</p></div>
    ${avvisoScadenza}
    <form class="dl-card dl-filtri" method="GET" action="/admin">
      <input type="hidden" name="view" value="6-4">
      <div class="dl-campo"><label class="dl-lab" for="f_chi">Chi</label><select class="dl-input" id="f_chi" name="chi"><option value="">Tutti</option><option value="operatori"${sel('chi', 'operatori')}>Operatori del gestionale</option><option value="pubblico"${sel('chi', 'pubblico')}>Pubblico (sito e Area socio)</option></select></div>
      <div class="dl-campo"><label class="dl-lab" for="f_op">Operatore</label><select class="dl-input" id="f_op" name="operatore"><option value="">Tutti</option>${operatori.map(o => `<option${sel('operatore', o.operatore)}>${esc(o.operatore)}</option>`).join('')}</select></div>
      <div class="dl-campo"><label class="dl-lab" for="f_area">Area</label><select class="dl-input" id="f_area" name="area"><option value="">Tutte</option><option value="accesso"${sel('area', 'accesso')}>Accessi al gestionale</option>${elencoMacroAree(settings).map(a => `<option value="${a.numero}"${sel('area', a.numero)}>${a.numero} · ${esc(a.titolo)}</option>`).join('')}</select></div>
      <div class="dl-campo"><label class="dl-lab" for="f_esito">Esito</label><select class="dl-input" id="f_esito" name="esito"><option value="">Tutti</option><option value="errore"${sel('esito', 'errore')}>Solo errori e rifiuti</option></select></div>
      <div class="dl-campo"><label class="dl-lab" for="f_dal">Dal</label><input class="dl-input" type="date" id="f_dal" name="dal" value="${esc(q.get('dal') || '')}"></div>
      <div class="dl-campo"><label class="dl-lab" for="f_al">Al</label><input class="dl-input" type="date" id="f_al" name="al" value="${esc(q.get('al') || '')}"></div>
      <div class="dl-campo"><label class="dl-lab" for="f_cerca">Cerca</label><input class="dl-input" id="f_cerca" name="cerca" value="${esc(q.get('cerca') || '')}" placeholder="es. tessera"></div>
      <div class="dl-azioni"><button class="dl-btn dl-btn-primary" type="submit">🔎 Filtra</button><a class="dl-btn" href="/admin?view=6-4">Azzera</a><a class="dl-btn" href="/admin/registro/csv?${esc(qs.toString())}">⬇️ Esporta CSV</a></div>
    </form>
    <div class="dl-card"><h3>Operazioni: ${n}${n ? ` <span class="dl-muto" style="font-weight:400">· pagina ${pag} di ${pagine}</span>` : ''}</h3>
      ${righe.length ? elencoVoci(righe, settings) + navigazione(qs, pag, pagine) : '<p class="dl-muto">Nessuna operazione registrata con questi filtri.</p>'}
    </div>
  </div>`;
}

const cella = (v) => { const s = String(v ?? ''); return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export async function handleRegistroGet(request, env, url, settings) {
  await assicuraSchemaAccessi(env);
  await oscuraIpVecchi(env);
  const { where, bind } = filtri(url.searchParams);
  const righe = (await env.DB.prepare(`SELECT * FROM registro_attivita ${where} ORDER BY id DESC LIMIT 50000`).bind(...bind).all()).results || [];
  const testa = ['ID', 'Data e ora', 'Operatore', 'Ruolo', 'Area', 'Pagina', 'Azione', 'Riferimento', 'IP', 'Esito'];
  const corpo = righe.map(r => [r.id, dataOraIt(r.data_ora), r.operatore, r.ruolo, nomeArea(r.area, settings), r.pagina, r.azione, r.dettaglio, r.ip, r.esito].map(cella).join(';'));
  // Pacchetto I2a: il CSV completo del pubblico (nessun altro filtro) rende cancellabili alla scadenza le righe scaricate
  const soloPubblico = url.searchParams.get('chi') === 'pubblico' && !['operatore', 'area', 'esito', 'cerca', 'dal', 'al'].some(k => url.searchParams.get(k));
  if (soloPubblico) await segnaCsvPubblico(env, (righe.find(r => r.area === 'pubblico') || {}).data_ora);
  const nome = `registro-${soloPubblico ? 'pubblico' : 'attivita'}-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response('\uFEFF' + [testa.join(';'), ...corpo].join('\r\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${nome}"` } });
}
