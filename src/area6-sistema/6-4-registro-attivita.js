// src/area6-sistema/6-4-registro-attivita.js
// SEZIONE 6.4 — Log & Tracciamento (Bibbia v2.2, «Registro Attività & Log di Sistema»)
// Ogni operazione passa dal punto unico di controllo di index.js e finisce in registro_attivita:
// data e ora, operatore, ruolo, IP, area, pagina, azione, riferimento ed esito.
// Le righe non si cancellano mai. Gli IP più vecchi di 24 mesi vengono oscurati (minimizzazione GDPR).
// Esportazione CSV separata da «;» (regola della Bibbia): GET /admin/registro/csv

import { leggibileSu } from '../shared/aspetto-temi.js';
import { stile } from './6-6-dati-legali.js';
import { assicuraSchemaAccessi, MESI_IP } from '../shared/sicurezza-accessi.js';
import { elencoMacroAree } from '../sidebar.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dataOraIt = (s) => { if (!s) return ''; const d = new Date(String(s).replace(' ', 'T') + 'Z'); return isNaN(d) ? String(s) : d.toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }); };

async function oscuraIpVecchi(env) {
  try { await env.DB.prepare(`UPDATE registro_attivita SET ip = 'oscurato' WHERE ip IS NOT NULL AND ip != '' AND ip != 'oscurato' AND data_ora < datetime('now', '-${MESI_IP} months')`).run(); } catch (_) {}
}

function filtri(q) {
  const w = [], b = [];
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
const nomeArea = (a, settings) => a === 'accesso' ? 'Accessi' : ((elencoMacroAree(settings).find(x => x.numero === String(a)) || {}).titolo ? `${a} · ${elencoMacroAree(settings).find(x => x.numero === String(a)).titolo}` : a || '—');

export async function loadRegistroAttivitaView(env, settings, url) {
  await assicuraSchemaAccessi(env);
  await oscuraIpVecchi(env);
  const q = url.searchParams;
  const { where, bind } = filtri(q);
  const righe = (await env.DB.prepare(`SELECT * FROM registro_attivita ${where} ORDER BY id DESC LIMIT 300`).bind(...bind).all()).results || [];
  const tot = await env.DB.prepare(`SELECT COUNT(*) AS n FROM registro_attivita ${where}`).bind(...bind).first();
  const operatori = (await env.DB.prepare('SELECT DISTINCT operatore FROM registro_attivita WHERE operatore IS NOT NULL AND operatore != \'\' ORDER BY operatore LIMIT 200').all()).results || [];
  const c = settings.colore_area_6 || '#334155';
  const acc = leggibileSu(c, '#13141b');
  const qs = new URLSearchParams(); ['operatore', 'area', 'esito', 'cerca', 'dal', 'al'].forEach(k => { if (q.get(k)) qs.set(k, q.get(k)); });
  const sel = (k, v) => q.get(k) === v ? ' selected' : '';
  return `${stile(c, acc)}
  <div class="dl-wrap">
    <div class="dl-testa"><h2 class="dl-titolo">🧾 6.4 Log & Tracciamento</h2>
      <p class="dl-sotto">Chi ha fatto cosa, quando e da dove. Le righe non si cancellano mai; gli indirizzi IP più vecchi di ${MESI_IP} mesi vengono oscurati in automatico.</p></div>
    <form class="dl-card dl-filtri" method="GET" action="/admin">
      <input type="hidden" name="view" value="6-4">
      <div class="dl-campo"><label class="dl-lab" for="f_op">Operatore</label><select class="dl-input" id="f_op" name="operatore"><option value="">Tutti</option>${operatori.map(o => `<option${sel('operatore', o.operatore)}>${esc(o.operatore)}</option>`).join('')}</select></div>
      <div class="dl-campo"><label class="dl-lab" for="f_area">Area</label><select class="dl-input" id="f_area" name="area"><option value="">Tutte</option><option value="accesso"${sel('area', 'accesso')}>Accessi al gestionale</option>${elencoMacroAree(settings).map(a => `<option value="${a.numero}"${sel('area', a.numero)}>${a.numero} · ${esc(a.titolo)}</option>`).join('')}</select></div>
      <div class="dl-campo"><label class="dl-lab" for="f_esito">Esito</label><select class="dl-input" id="f_esito" name="esito"><option value="">Tutti</option><option value="errore"${sel('esito', 'errore')}>Solo errori e rifiuti</option></select></div>
      <div class="dl-campo"><label class="dl-lab" for="f_dal">Dal</label><input class="dl-input" type="date" id="f_dal" name="dal" value="${esc(q.get('dal') || '')}"></div>
      <div class="dl-campo"><label class="dl-lab" for="f_al">Al</label><input class="dl-input" type="date" id="f_al" name="al" value="${esc(q.get('al') || '')}"></div>
      <div class="dl-campo"><label class="dl-lab" for="f_cerca">Cerca</label><input class="dl-input" id="f_cerca" name="cerca" value="${esc(q.get('cerca') || '')}" placeholder="es. socio, tessera, eliminazione"></div>
      <div class="dl-azioni"><button class="dl-btn dl-btn-primary" type="submit">🔎 Filtra</button><a class="dl-btn" href="/admin?view=6-4">Azzera</a><a class="dl-btn" href="/admin/registro/csv?${esc(qs.toString())}">⬇️ Esporta CSV</a></div>
    </form>
    <div class="dl-card"><h3>Operazioni (${(tot && tot.n) || 0}${(tot && tot.n) > 300 ? ', mostrate le ultime 300: usa i filtri o il CSV' : ''})</h3>
      ${righe.length ? `<div class="dl-tab-wrap"><table class="dl-tabella"><thead><tr><th scope="col">Data e ora</th><th scope="col">Operatore</th><th scope="col">Ruolo</th><th scope="col">Area</th><th scope="col">Azione</th><th scope="col">Riferimento</th><th scope="col">IP</th><th scope="col">Esito</th></tr></thead><tbody>
      ${righe.map(r => `<tr><td style="white-space:nowrap">${esc(dataOraIt(r.data_ora))}</td><td>${esc(r.operatore || '—')}</td><td>${esc(r.ruolo || '')}</td><td>${esc(nomeArea(r.area, settings))}</td><td>${esc(r.azione || '')}</td><td>${esc(r.dettaglio || '')}</td><td>${esc(r.ip || '')}</td><td><span class="dl-esito ${r.esito === 'errore' ? 'no' : 'si'}">${r.esito === 'errore' ? '✗ Errore/rifiuto' : '✓ Ok'}</span></td></tr>`).join('')}
      </tbody></table></div>` : '<p class="dl-muto">Nessuna operazione registrata con questi filtri.</p>'}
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
  const nome = `registro-attivita-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response('\uFEFF' + [testa.join(';'), ...corpo].join('\r\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${nome}"` } });
}