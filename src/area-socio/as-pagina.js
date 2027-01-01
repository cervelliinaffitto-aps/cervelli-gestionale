// src/area-socio/as-pagina.js
// PACCHETTO I2a (01/01/2027) — AREA SOCIO · Pagina personale: stato delle domande e delle tessere collegate all'email.
// Solo lettura. Si mostrano soltanto i dati che servono a chi entra (art. 5 GDPR): nome, stato della domanda,
// delibera, numero tessera, quota dell'anno sociale. Codice fiscale, indirizzo, note interne e documenti NON compaiono.
// Domanda non accolta: esito e motivazione in sola lettura, con il richiamo all'art. 23 del D.Lgs. 117/2017.
// La tessera digitale con QR arriva con il Pacchetto I2b.

import { pagina } from './as-accesso.js';
import { praticheDi } from './as-dati.js';
import { meseInizio, annoSocialeCorrente, etichettaAnno, scadenzaAnno } from '../shared/anno-sociale.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dataIt = (s) => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };

async function ultimaQuota(env, socioId) {
  try { const r = await env.DB.prepare('SELECT MAX(anno) AS anno FROM quote_sociali WHERE socio_id = ?').bind(String(socioId)).first(); return r && r.anno ? Number(r.anno) : null; } catch (_) { return null; }
}

async function scheda(env, s, settings) {
  const mese = meseInizio(settings);
  const stato = String(s.stato_richiesta || '').toLowerCase();
  const nome = `${s.nome || ''} ${s.cognome || ''}`.trim() || 'Domanda senza nome';
  const chi = s._comeTutore ? '<span class="as-chip">Minore · sei il genitore o tutore</span>' : '';
  let corpo = '', tono = 'info', titolo = '';
  if (!stato || stato === 'in_attesa') {
    tono = 'attesa'; titolo = '📨 Domanda ricevuta · in attesa di delibera';
    const quando = dataIt(s.data_domanda || s.created_at);
    corpo = `<p>${quando ? `Domanda del ${esc(quando)}. ` : ''}Il Consiglio Direttivo la esaminerà nella prossima seduta. Riceverai un'email con l'esito.</p>`;
  } else if (stato === 'approvato' || stato === 'attivo') {
    tono = 'ok'; titolo = '✅ Socio';
    const anno = await ultimaQuota(env, s.id), corrente = annoSocialeCorrente(mese);
    const quota = anno && anno >= corrente
      ? `Quota ${esc(etichettaAnno(anno, mese))} versata · tessera valida fino al ${esc(scadenzaAnno(anno, mese))}.`
      : `Quota ${esc(etichettaAnno(corrente, mese))} da versare: rivolgiti alla segreteria.`;
    corpo = `<p>Ammissione deliberata${dataIt(s.data_delibera) ? ` il ${esc(dataIt(s.data_delibera))}` : ''}.${s.numero_tessera_aps ? ` Tessera n. <strong>${esc(s.numero_tessera_aps)}</strong>.` : ''}</p><p>${quota}</p>
      <p class="hint">La tessera digitale con il codice QR sarà disponibile qui a breve.</p>`;
  } else if (stato === 'respinto') {
    tono = 'no'; titolo = 'Domanda non accolta';
    corpo = `<p>Il Consiglio Direttivo${dataIt(s.data_delibera) ? `, nella seduta del ${esc(dataIt(s.data_delibera))},` : ''} non ha accolto la domanda.</p>
      ${s.motivazione_rigetto ? `<p><strong>Motivazione:</strong> ${esc(s.motivazione_rigetto)}</p>` : ''}
      <p class="hint">Ai sensi dello Statuto e dell'art. 23 del D.Lgs. 117/2017 puoi chiedere che sulla domanda si pronunci l'Assemblea, entro 60 giorni dalla comunicazione dell'esito.</p>`;
  } else {
    titolo = 'Stato: ' + esc(stato);
    corpo = '<p>Per informazioni rivolgiti alla segreteria.</p>';
  }
  return `<section class="as-scheda as-${tono}" aria-label="${esc(nome)}"><h2>${esc(nome)} ${chi}</h2><h3>${titolo}</h3>${corpo}</section>`;
}

const STILE = `<style>
  .as-scheda{border:1px solid var(--border);border-left:4px solid var(--primary);border-radius:10px;padding:1rem 1.1rem;margin:0 0 1rem;background:var(--field)}
  .as-scheda h2{margin:0 0 .3rem;font-size:1.1rem;display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}
  .as-scheda h3{margin:0 0 .5rem;font-size:.98rem}
  .as-scheda p{margin:.35rem 0;line-height:1.5}
  .as-ok{border-left-color:#10b981}.as-attesa{border-left-color:#f59e0b}.as-no{border-left-color:#ef4444}
  .as-chip{font-size:.75rem;font-weight:600;border:1px solid var(--border);border-radius:999px;padding:.1rem .55rem;color:var(--muted)}
  .as-piede{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.75rem;margin-top:1.25rem;font-size:.9rem}
</style>`;

export async function paginaPersonale(env, settings, account) {
  const pratiche = await praticheDi(env, account.email);
  const contatto = settings.email_contatto ? `<a href="mailto:${esc(settings.email_contatto)}">${esc(settings.email_contatto)}</a>` : 'la segreteria';
  const schede = pratiche.length
    ? (await Promise.all(pratiche.map(s => scheda(env, s, settings)))).join('')
    : `<div class="avviso ok" role="status">Non risultano domande collegate a questa email. Se hai cambiato indirizzo, scrivi a ${contatto}.</div>`;
  return pagina(settings, 'La tua Area socio', `Entrato come ${esc(account.email)}`, `${STILE}${schede}
    <p class="hint">Per correggere i dati della domanda o chiedere chiarimenti scrivi a ${contatto}.</p>
    <div class="as-piede"><a href="/privacy">Informativa privacy</a><a href="/area-socio/esci">Esci</a></div>`, { largo: true });
}
