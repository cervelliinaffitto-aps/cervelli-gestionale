// src/area1-soci/1-5-vista.js
// Sezione 1.5 · pagina HTML (Pacchetto R3, 02/01/2027: parte del vecchio 1-5-tessere-quote.js, codice invariato).
// Gli stili sono in 1-5-stili.js e lo script del browser in 1-5-client.js.
// Pacchetto I1-ter: contatori della Legenda colori
import { rigaContatori } from '../shared/legenda-colori.js';
// PACCHETTO I1 (28/12/2026): nella scheda del socio, riquadro con il PDF della tessera UILT (documento riservato su R2)
import { pannelloAllegati, SCRIPT_ALLEGATI } from '../shared/allegati.js';
import { leggibileSu } from '../shared/aspetto-temi.js';
import { leggiModelloRicevuta, enteRicevuta, SCRIPT_RICEVUTA } from '../shared/ricevuta.js';
import { meseInizio, annoSocialeDa, annoSocialeCorrente, etichettaAnno, annoUilt, scadenzaAnno, inizioAnno } from '../shared/anno-sociale.js';
import { esc, euro, leggiQuote } from './1-5-dati.js';
import { stiliTessereQuote } from './1-5-stili.js';
import { scriptTessereQuote } from './1-5-client.js';

// Icone disegnate con il colore del testo del pulsante: leggibili in tema chiaro e scuro
const ICONA_EMAIL = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>';
const ICONA_WHATSAPP = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.5 11.6a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.5-4.3A8.5 8.5 0 1 1 20.5 11.6z"/><path d="M9 8.8c0 3.3 2.9 6.2 6.2 6.2l1.3-1.5-2-1-1 .9c-1-.4-2.5-1.9-2.9-2.9l.9-1-1-2z"/></svg>';

export function renderTessereQuoteView(soci = [], quote = [], settings = {}, anno = annoSocialeCorrente(meseInizio(settings)), msg = '', promemoria = [], opzioni = {}) {
  const mese = meseInizio(settings);
  const etichetta = etichettaAnno(anno, mese);          // «2026/27»
  const uiltAnno = annoUilt(anno, mese);                 // 2027
  const periodo = `dal ${inizioAnno(anno, mese)} al ${scadenzaAnno(anno, mese)}`;
  const colore = settings.colore_area_1 || '#1E40AF';
  const coloreTesto = settings.testo_area_1 || leggibileSu(colore, '#1a1b24'); // stesso colore, leggibile come testo nel tema attivo
  const nomeAps = settings.nome_aps || 'Cervelli in Affitto APS';
  const listaQuote = leggiQuote(settings);
  const prefisso = settings.tessera_prefisso !== undefined ? settings.tessera_prefisso : '';
  const cifre = parseInt(settings.tessera_cifre || '3', 10);
  const prossimo = parseInt(settings.tessera_prossimo_num || '1', 10);
  const annoCorrente = annoSocialeCorrente(mese);

  const quotaDi = (id) => quote.find(q => String(q.socio_id) === String(id));
  // Promemoria già inviati nell'anno sociale: quanti e l'ultimo (data e canale)
  const avvisi = {};
  promemoria.forEach(p => {
    const k = String(p.socio_id);
    const a = avvisi[k] || (avvisi[k] = { n: 0, ultimo: null });
    a.n++; a.ultimo = p;
  });
  // D1 salva l'ora in UTC: la mostriamo in ora italiana
  const dataRoma = (d) => { const t = new Date(String(d || '').replace(' ', 'T') + 'Z'); return isNaN(t) ? String(d || '') : t.toLocaleString('sv-SE', { timeZone: 'Europe/Rome' }); };
  const dataBreve = (d) => { const t = String(d || ''); return t.length >= 10 ? `${t.slice(8, 10)}/${t.slice(5, 7)}/${t.slice(0, 4)}` : ''; };
  const badgeAvviso = (id) => {
    const a = avvisi[String(id)];
    if (!a) return `<div style="font-size:0.72rem;color:#a1a1aa;margin-top:0.3rem;">Non ancora avvisato</div>`;
    const canale = a.ultimo.canale === 'whatsapp' ? 'WhatsApp' : 'email';
    return `<div><button type="button" class="tq-avvisato" aria-haspopup="dialog" aria-label="Promemoria inviato: apri la cronologia degli invii" onclick="event.stopPropagation(); tqStorico('${esc(String(id))}')">🔔 Promemoria inviato${a.n > 1 ? ` · ${a.n}` : ''}</button><div style="font-size:0.7rem;color:#a1a1aa;margin-top:0.2rem;">ultimo ${dataBreve(dataRoma(a.ultimo.inviato_il))} via ${canale}</div></div>`;
  };
  // Conta solo i soci già ammessi entro l'anno sociale visualizzato (delibera di novembre 2026 → dal 2026/27)
  const sociAnno = soci.filter(s => {
    const a = annoSocialeDa(String(s.data_delibera || '').slice(0, 10), mese);
    return a === null || a <= anno;
  });
  const versate = sociAnno.filter(s => quotaDi(s.id));
  const daVersare = sociAnno.length - versate.length;
  const totale = versate.reduce((t, s) => t + Number(quotaDi(s.id).importo || 0), 0);
  const perMetodo = {};
  versate.forEach(s => { const q = quotaDi(s.id); const m = q.metodo || 'Non indicato'; perMetodo[m] = (perMetodo[m] || 0) + Number(q.importo || 0); });
  const dettaglioMetodi = Object.keys(perMetodo).map(m => `${esc(m)} ${euro(perMetodo[m])}`).join(' · ') || 'Nessun incasso';

  const messaggi = {
    salvato_ok: ['Quota registrata.', '#10b981'],
    eliminato_ok: ['Quota registrata eliminata.', '#f59e0b'],
    tessera_ok: ['Numero tessera APS aggiornato.', '#10b981'],
    tessera_annullata: ['Tessera annullata. Il numero resta tracciato nelle note interne del socio.', '#f59e0b'],
    tessera_vuota: ['Indica il numero di tessera da assegnare.', '#ef4444'],
    tessera_doppia: ['Numero tessera già assegnato a un altro socio.', '#ef4444'],
    importo_mancante: ["Indica l'importo versato.", '#ef4444'],
    errore_azione: ['Operazione non riuscita. Il motivo tecnico è scritto nel Registro attività (6.4): se si ripete, mandamelo.', '#ef4444'],
    errore_db: ['Impossibile leggere i soci da D1.', '#ef4444'],
    promemoria_non_attivo: ["L'email di promemoria non è attiva: accendila in 5.1 → «Domanda di ammissione a socio» → Email automatiche → «Promemoria scadenza tessera».", '#f59e0b'],
    promemoria_nessuno: ['Nessun socio da avvisare: tutti in regola oppure senza email in anagrafica.', '#f59e0b'],
    promemoria_gia_inviati: ['Tutti i soci da avvisare hanno già ricevuto un promemoria negli ultimi 7 giorni.', '#f59e0b'],
    promemoria_wa_ok: ['Promemoria WhatsApp registrato: il socio risulta avvisato.', '#10b981']
  };
  // Esito dei promemoria email: promemoria_ok_<inviati>_<non inviati>_<rimasti per il prossimo giro>
  const pm = String(msg).match(/^promemoria_ok_(\d+)_(\d+)_(\d+)$/);
  if (pm) {
    const [, ok, ko, resto] = pm.map(Number);
    messaggi[msg] = [`✉️ Promemoria inviati: ${ok}.` + (ko ? ` Non inviati: ${ko} (indirizzo mancante o errore: dettagli in 5.2 → Registro invii).` : '') + (resto ? ` Ne restano ${resto}: premi di nuovo «Promemoria a chi deve versare».` : ''), ko ? '#f59e0b' : '#10b981'];
  }
  const avviso = messaggi[msg]
    ? `<div id="tq-avviso" data-temporaneo="${messaggi[msg][1] === '#10b981' ? '1' : ''}" role="status" style="transition:opacity .5s ease;background:${messaggi[msg][1]}1f;border:1px solid ${messaggi[msg][1]}66;color:#f4f4f5;padding:0.75rem 1rem;border-radius:8px;margin-bottom:1.25rem;font-size:0.88rem;">${messaggi[msg][0]}</div>`
    : '';

  const righe = sociAnno.map(s => {
    const q = quotaDi(s.id);
    const nome = `${s.cognome || ''} ${s.nome || ''}`.trim();
    const cerca = `${nome} ${s.codice_fiscale || ''} ${s.numero_tessera_aps || ''} ${q && q.tessera_uilt ? q.tessera_uilt : ''}`.toLowerCase();
    const stato = q
      ? `<span style="font-size:0.72rem;font-weight:600;color:#10b981;background:#10b9811f;border:1px solid #10b98155;padding:2px 8px;border-radius:999px;">Versata ${euro(q.importo)}</span>`
      : `<span style="font-size:0.72rem;font-weight:600;color:#ef4444;background:#ef44441f;border:1px solid #ef444455;padding:2px 8px;border-radius:999px;">Da versare</span>${badgeAvviso(s.id)}`;
    return `
      <tr class="tq-row" data-stato="${q ? 'versate' : 'daversare'}" data-avvisato="${avvisi[String(s.id)] ? '1' : '0'}" data-cerca="${esc(cerca)}" onclick="tqApri('${s.id}')" style="border-bottom:1px solid #1e2029;cursor:pointer;">
        <td style="padding:0.7rem;font-weight:700;color:${s.numero_tessera_aps ? coloreTesto : '#ef4444'};">${esc(s.numero_tessera_aps || 'Senza tessera')}</td>
        <td style="padding:0.7rem;"><div style="font-weight:600;color:#f4f4f5;">${esc(nome)}</div><div style="font-size:0.75rem;color:#71717a;">${esc(s.codice_fiscale || '')}</div></td>
        <td style="padding:0.7rem;">${stato}</td>
        <td style="padding:0.7rem;font-size:0.82rem;color:#d4d4d8;">${q ? esc(q.metodo || '—') : '—'}</td>
        <td style="padding:0.7rem;font-size:0.82rem;color:#d4d4d8;">${q && q.data_versamento ? esc(String(q.data_versamento).slice(8, 10) + '/' + String(q.data_versamento).slice(5, 7) + '/' + String(q.data_versamento).slice(0, 4)) : '—'}</td>
        <td style="padding:0.7rem;font-size:0.82rem;color:#d4d4d8;">${q && q.tessera_uilt ? `${esc(q.tessera_uilt)}<div style="font-size:0.7rem;color:#a1a1aa;">UILT ${esc(q.anno_uilt || uiltAnno)}${q.anno_uilt && Number(q.anno_uilt) !== uiltAnno ? ' (eccezione)' : ''}</div>` : '<span style="color:#71717a;">—</span>'}</td>
        <td style="padding:0.7rem;white-space:nowrap;text-align:right;" onclick="event.stopPropagation()">
          <button type="button" class="tq-btn ${q ? '' : 'tq-btn-primary'}" onclick="tqApri('${s.id}')">${q ? '✏️ Modifica' : '💶 Registra pagamento'}</button>
          ${q ? `<button type="button" class="tq-btn" title="Stampa la ricevuta" aria-label="Stampa la ricevuta di ${esc(nome)}" onclick="event.stopPropagation(); tqRicevuta('${s.id}')">🖨️ Ricevuta</button>` : ''}
          ${!q && (s.email || s.tutore_id) ? `<button type="button" class="tq-btn" title="Promemoria via email" aria-label="Promemoria via email a ${esc(`${s.nome || ''} ${s.cognome || ''}`.trim())}" onclick="event.stopPropagation(); tqPromemoria('${s.id}', 'email')">${ICONA_EMAIL} Email</button>` : ''}
          ${!q && s.telefono ? `<button type="button" class="tq-btn" title="Promemoria via WhatsApp" aria-label="Promemoria via WhatsApp a ${esc(`${s.nome || ''} ${s.cognome || ''}`.trim())}" onclick="event.stopPropagation(); tqPromemoria('${s.id}', 'whatsapp')">${ICONA_WHATSAPP} WhatsApp</button>` : ''}
        </td>
      </tr>`;
  }).join('');

  const chipQuote = listaQuote.map(q => `<button type="button" class="tq-chip tq-chip-quota" data-nome="${esc(q.nome)}" data-importo="${esc(q.importo)}" onclick="tqScegliQuota(this)">${esc(q.nome)} · ${euro(String(q.importo).replace(',', '.'))}</button>`).join('');
  const chipMetodi = ['Contanti', 'Bonifico', 'POS'].map(m => `<button type="button" class="tq-chip tq-chip-metodo" data-metodo="${m}" onclick="tqScegliMetodo(this)">${m}</button>`).join('');
  const anni = [annoCorrente - 1, annoCorrente, annoCorrente + 1];
  const storico = {};
  promemoria.forEach(p => { (storico[String(p.socio_id)] = storico[String(p.socio_id)] || []).push({ quando: dataRoma(p.inviato_il), canale: p.canale, operatore: p.operatore || '', destinatario: p.destinatario || '' }); });
  const base = settings._base || settings;
  // Pacchetto H-ter: la ricevuta segue il modello di 5.3 (logo, testi, firma, nota fiscale, copie)
  const modelloRicevuta = leggiModelloRicevuta(base);
  const ente = enteRicevuta(base, modelloRicevuta);
  // Numero che verrà dato in automatico alla prossima ricevuta di questo anno sociale (mostrato nel campo vuoto)
  const prefRic = etichetta + '-';
  const maxRic = quote.reduce((m, q) => { const n = String(q.numero_ricevuta || ''); const k = n.startsWith(prefRic) ? parseInt(n.slice(prefRic.length), 10) : 0; return k > m ? k : m; }, 0);
  const prossimaRic = prefRic + String(maxRic + 1).padStart(3, '0');
  const datiJson = JSON.stringify({ soci: sociAnno, quote, anno, etichetta, uiltAnno, periodo, nomeAps, storico, ente, modello: modelloRicevuta }).replace(/</g, '\\u003c');

  return `
${stiliTessereQuote(colore)}

  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;flex-wrap:wrap;margin-bottom:1.5rem;">
    <div>
      <h1 style="font-family:'Outfit',sans-serif;color:#f4f4f5;font-size:1.5rem;margin:0 0 0.3rem;">1.5 Tessere APS, Quote Sociali &amp; UILT</h1>
      <p style="color:#71717a;font-size:0.88rem;margin:0;">Quota associativa per anno sociale, metodo di pagamento, ricevuta e numero tessera UILT di ogni socio.</p>
      <p style="color:#a1a1aa;font-size:0.82rem;margin:0.35rem 0 0;">Anno sociale <b style="color:#e4e4e7;">${esc(etichetta)}</b> ${esc(periodo)} · tessera UILT dell'anno solare <b style="color:#e4e4e7;">${uiltAnno}</b>.</p>
    </div>
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
      <button type="button" class="tq-btn" onclick="tqPromemoriaTutti()" ${daVersare ? '' : 'disabled style="opacity:0.5;cursor:not-allowed;"'}>${ICONA_EMAIL} Promemoria a chi deve versare (${daVersare})</button>
      <button type="button" class="tq-btn" onclick="tqCopiaTesto()">📋 Copia testo promemoria</button>
      <button type="button" class="tq-btn" onclick="tqCsv()">⬇️ Esporta CSV</button>
      <a class="tq-btn" href="/admin?view=1-1">⚙️ Regole Tessere &amp; Quote Predefinite</a>
    </div>
  </div>

  ${avviso}

  <div style="display:flex;gap:0.5rem;align-items:center;margin-bottom:1rem;flex-wrap:wrap;">
    <span style="font-size:0.8rem;color:#71717a;margin-right:0.25rem;">Anno sociale</span>
    ${anni.map(a => `<a class="tq-tab ${a === anno ? 'attivo' : ''}" href="/admin?view=1-5&anno=${a}"${a === anno ? ' aria-current="page"' : ''}>${etichettaAnno(a, mese)}${a === annoCorrente ? ' · in corso' : ''}</a>`).join('')}
  </div>

  ${rigaContatori([
    { significato: 'totale', etichetta: `Soci attivi ${etichetta}`, valore: sociAnno.length },
    { significato: 'in_regola', etichetta: 'Quote versate', valore: versate.length },
    { significato: daVersare ? 'urgente' : 'in_regola', etichetta: 'Da versare', valore: daVersare },
    { significato: 'informativo', etichetta: 'Incassato', valore: euro(totale), nota: dettaglioMetodi }
  ], 'Riepilogo quote')}

  <div class="tq-card" style="margin-bottom:1rem;display:flex;gap:1rem;flex-wrap:wrap;align-items:center;font-size:0.82rem;color:#a1a1aa;">
    <span>Prossima tessera: <b style="color:${coloreTesto};">${esc(prefisso + String(prossimo).padStart(cifre, '0'))}</b></span>
    <span>Quote predefinite: ${listaQuote.map(q => `<b style="color:#e4e4e7;">${esc(q.nome)}</b> ${euro(String(q.importo).replace(',', '.'))}`).join(' · ')}</span>
  </div>

  <p style="font-size:0.8rem;color:#71717a;margin:0 0 0.75rem;">💡 Clicca su un socio o su <b>💶 Registra pagamento</b> per incassare la quota (anche in contanti), modificare o annullare la tessera e stampare la ricevuta. <b>Email</b> invia subito il promemoria dall'indirizzo dell'associazione (prima ti mostra a quale indirizzo); <b>WhatsApp</b> apre il messaggio già scritto da inviare tu.</p>
  <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;margin-bottom:1rem;">
    <button type="button" class="tq-tab attivo" onclick="tqFiltra('tutti', this)">Tutti</button>
    <button type="button" class="tq-tab" onclick="tqFiltra('daversare', this)">Da versare</button>
    <button type="button" class="tq-tab" onclick="tqFiltra('nonavvisati', this)">Da versare, non ancora avvisati</button>
    <button type="button" class="tq-tab" onclick="tqFiltra('versate', this)">Versate</button>
    <input type="search" id="tq-cerca" class="tq-input" placeholder="Cerca socio, CF, tessera…" oninput="tqApplica()" style="max-width:290px;margin-left:auto;">
  </div>

  <div style="background:#13141b;border:1px solid #272a37;border-radius:10px;overflow-x:auto;">
    <table style="width:100%;border-collapse:collapse;min-width:900px;">
      <thead><tr style="text-align:left;font-size:0.72rem;text-transform:uppercase;letter-spacing:0.04em;color:#71717a;border-bottom:1px solid #272a37;">
        <th style="padding:0.7rem;">Tessera APS</th><th style="padding:0.7rem;">Socio</th><th style="padding:0.7rem;">Quota ${esc(etichetta)}</th><th style="padding:0.7rem;">Metodo</th><th style="padding:0.7rem;">Data</th><th style="padding:0.7rem;">Tessera UILT ${uiltAnno}</th><th style="padding:0.7rem;text-align:right;">Azioni</th>
      </tr></thead>
      <tbody>${righe}</tbody>
    </table>
    <div id="tq-vuoto" style="display:${sociAnno.length ? 'none' : 'block'};padding:2rem;text-align:center;color:#71717a;font-size:0.88rem;">${sociAnno.length ? 'Nessun socio corrisponde al filtro.' : 'Nessun socio attivo per questo anno.'}</div>
  </div>

  <div class="tq-modal" id="tq-modal" onclick="if(event.target===this)tqChiudi()">
    <div class="tq-box">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;margin-bottom:1rem;">
        <div>
          <h2 id="tq-titolo" style="font-family:'Outfit',sans-serif;color:#f4f4f5;font-size:1.2rem;margin:0;"></h2>
          <div id="tq-sotto" style="font-size:0.8rem;color:#71717a;margin-top:0.25rem;"></div>
        </div>
        <button type="button" class="tq-btn" onclick="tqChiudi()">✕</button>
      </div>
      <form method="POST" action="/admin/quote/salva" id="tq-form">
        <input type="hidden" name="socio_id" id="tq-socio">
        <input type="hidden" name="anno" value="${anno}">
        <input type="hidden" name="categoria" id="tq-categoria">
        <input type="hidden" name="metodo" id="tq-metodo">
        <div class="tq-lab" style="margin-bottom:0.75rem;">Quota<div style="display:flex;gap:0.4rem;flex-wrap:wrap;">${chipQuote}</div></div>
        <div class="tq-grid">
          <label class="tq-lab">Importo versato (€)<input class="tq-input" name="importo" id="tq-importo" inputmode="decimal" required></label>
          <label class="tq-lab">Data versamento<input class="tq-input" type="date" name="data_versamento" id="tq-data"></label>
        </div>
        <div class="tq-lab" style="margin:0.75rem 0;">Metodo di pagamento<div style="display:flex;gap:0.4rem;flex-wrap:wrap;">${chipMetodi}</div></div>
        <div class="tq-grid">
          <label class="tq-lab">N. ricevuta<input class="tq-input" name="numero_ricevuta" id="tq-ricevuta" placeholder="${esc(prossimaRic)}" aria-describedby="tq-ricevuta-aiuto"><span id="tq-ricevuta-aiuto" class="tq-aiuto">Se vuoto: numero automatico</span></label>
          <label class="tq-lab">N. tessera UILT<input class="tq-input" name="tessera_uilt" id="tq-uilt" placeholder="Dal blocchetto UILT"></label>
          <label class="tq-lab">Anno tessera UILT<input class="tq-input" type="number" name="anno_uilt" id="tq-uilt-anno" min="2000" max="2100" step="1" value="${uiltAnno}" aria-describedby="tq-uilt-aiuto"><span id="tq-uilt-aiuto" class="tq-aiuto" title="Regola generale: quota ${esc(etichetta)} → tessera UILT ${uiltAnno}. Cambia l'anno solo per un'eccezione di questo socio.">Di regola: ${uiltAnno}</span></label>
        </div>
        <label class="tq-lab" style="margin-top:0.75rem;">Note<textarea class="tq-input" name="note" id="tq-note" rows="2"></textarea></label>
        <div style="display:flex;justify-content:space-between;gap:0.5rem;margin-top:1rem;flex-wrap:wrap;">
          <div style="display:flex;gap:0.5rem;">
            <button type="button" class="tq-btn tq-btn-danger" id="tq-elimina" onclick="tqElimina()">🗑️ Elimina quota registrata</button>
            <button type="button" class="tq-btn" id="tq-stampa-btn" onclick="tqRicevuta()">🖨️ Ricevuta</button>
          </div>
          <button type="submit" class="tq-btn tq-btn-primary">Registra quota ${esc(etichetta)}</button>
        </div>
      </form>

      <div id="tq-promemoria-box" style="margin-top:1.25rem;padding-top:1rem;border-top:1px solid #272a37;">
        <div class="tq-lab" style="margin-bottom:0.5rem;">Promemoria di pagamento</div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="button" class="tq-btn" id="tq-p-email" onclick="tqPromemoria(null, 'email')">${ICONA_EMAIL} Email</button>
          <button type="button" class="tq-btn" id="tq-p-wa" onclick="tqPromemoria(null, 'whatsapp')">${ICONA_WHATSAPP} WhatsApp</button>
          <span id="tq-p-nessuno" style="font-size:0.78rem;color:#71717a;align-self:center;">Nessuna email o telefono in anagrafica.</span>
        </div>
        <div id="tq-p-indirizzo" style="font-size:0.78rem;color:#a1a1aa;margin-top:0.45rem;"></div>
      </div>

      <form method="POST" action="/admin/quote/tessera" id="tq-form-tessera" style="margin-top:1.25rem;padding-top:1rem;border-top:1px solid #272a37;">
        <input type="hidden" name="socio_id" id="tq-t-socio">
        <input type="hidden" name="anno" value="${anno}">
        <input type="hidden" name="azione" id="tq-t-azione" value="salva">
        <input type="hidden" name="usa_prossimo" id="tq-t-prossimo" value="0">
        <input type="hidden" name="numero_attuale" id="tq-t-attuale">
        <input type="hidden" name="motivo" id="tq-t-motivo">
        <div class="tq-lab" style="margin-bottom:0.5rem;">Tessera APS</div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;">
          <input class="tq-input" name="numero_tessera" id="tq-t-numero" style="max-width:200px;" placeholder="Numero tessera" oninput="document.getElementById('tq-t-prossimo').value='0'">
          <button type="button" class="tq-btn" onclick="tqUsaProssimo()">Usa prossimo: ${esc(prefisso + String(prossimo).padStart(cifre, '0'))}</button>
          <button type="submit" class="tq-btn">💾 Salva numero</button>
          <button type="button" class="tq-btn tq-btn-danger" id="tq-t-annulla" onclick="tqAnnullaTessera()">⛔ Annulla tessera</button>
        </div>
        <div style="font-size:0.75rem;color:#71717a;margin-top:0.5rem;">Annulla la tessera se smarrita o emessa per errore: il numero annullato resta scritto nelle note interne e non va riassegnato. Per cancellare del tutto un socio inserito per errore usa <a href="/admin?view=1-2" style="color:${colore};">1.2 Libro Soci</a>.</div>
      </form>
      ${pannelloAllegati('docs-1-5', '1-5', { puoModificare: !!opzioni.puoModificare, puoEliminare: !!opzioni.puoEliminare, titolo: 'Tessera UILT (PDF della federazione)' })}
    </div>
  </div>

  ${SCRIPT_ALLEGATI}
  <form method="POST" action="/admin/quote/promemoria" id="tq-form-promemoria" style="display:none;">
    <input type="hidden" name="anno" value="${anno}">
    <input type="hidden" name="socio_id" value="">
    <input type="hidden" name="tutti" value="">
    <input type="hidden" name="canale" value="">
  </form>
  <div class="tq-modal" id="tq-storico" role="dialog" aria-modal="true" aria-labelledby="tq-st-titolo" onclick="if(event.target===this)tqChiudiStorico()">
    <div class="tq-box" style="max-width:560px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;margin-bottom:1rem;">
        <div><h2 id="tq-st-titolo" style="font-family:'Outfit',sans-serif;color:#f4f4f5;font-size:1.15rem;margin:0;"></h2>
          <div style="font-size:0.8rem;color:#a1a1aa;margin-top:0.25rem;">Promemoria quota ${esc(etichetta)}: dal più recente</div></div>
        <button type="button" class="tq-btn" onclick="tqChiudiStorico()" aria-label="Chiudi">✕</button>
      </div>
      <div id="tq-st-elenco" style="max-height:50vh;overflow-y:auto;"></div>
      <div class="tq-lab" style="margin:1rem 0 0.5rem;">Invia un altro promemoria</div>
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
        <button type="button" class="tq-btn" id="tq-st-email">${ICONA_EMAIL} Email</button>
        <button type="button" class="tq-btn" id="tq-st-wa">${ICONA_WHATSAPP} WhatsApp</button>
      </div>
    </div>
  </div>
  <form method="POST" action="/admin/quote/elimina" id="tq-form-elimina" style="display:none;">
    <input type="hidden" name="socio_id" id="tq-e-socio"><input type="hidden" name="anno" value="${anno}">
  </form>
  <div id="tq-stampa" style="display:none;"></div>
  ${SCRIPT_RICEVUTA}

${scriptTessereQuote(datiJson, JSON.stringify(prefisso + String(prossimo).padStart(cifre, '0')))}`;
}
