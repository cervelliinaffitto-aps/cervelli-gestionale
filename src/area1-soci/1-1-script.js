// src/area1-soci/1-1-script.js
// PACCHETTO I1-ter (29/12/2026) — Comportamento della pagina 1.1 nel browser (fascicolo, delibera, modifica,
// regole di tessere e quote, domanda cartacea). Spostato da 1-1-domande.js senza modifiche (debito D12: file oltre 600 righe).
import { SCRIPT_CARTACEA } from './1-1-cartacea.js';
import { SCRIPT_RIGA_TROVATA } from '../shared/legenda-colori.js'; // Pacchetto I1-quater

// JSON da inserire dentro <script> senza che un valore possa chiudere il tag
const jsonSicuro = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

export function scriptDomande({ mappaDomande = {}, tesseraPrefisso = '', tesseraCifre = 3, tesseraProssimoNum = 1, numeroTesseraDefault = '', quoteList = [], primaryColor = '#D98295', dataOggi = '' } = {}) {
  return `
    // Dati delle domande in un elenco sicuro: i pulsanti passano solo il numero della domanda
    const DOMANDE = ${jsonSicuro(mappaDomande)};
    function e(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    const CONFIG_SOCI = {
      prefisso: ${jsonSicuro(String(tesseraPrefisso))},
      cifre: ${tesseraCifre},
      prossimo: ${tesseraProssimoNum},
      prossimaTessera: ${jsonSicuro(String(numeroTesseraDefault))}
    };

    let LISTA_QUOTE = ${jsonSicuro(quoteList)};

    function escapeHtmlAttr(str) {
      if (!str) return '';
      return String(str).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function renderRigheQuote() {
      const container = document.getElementById('listaQuoteContainer');
      if (!container) return;
      container.innerHTML = '';

      if (LISTA_QUOTE.length === 0) {
        container.innerHTML = '<div style="color: #71717a; font-size: 0.85rem; padding: 0.5rem; text-align: center;">Nessuna quota configurata. Clicca &quot;+ Aggiungi Quota&quot; per crearne una.</div>';
        aggiornaAnteprimaChipsLive();
        return;
      }

      LISTA_QUOTE.forEach((q, idx) => {
        const row = document.createElement('div');
        row.style.cssText = 'display: flex; gap: 0.6rem; align-items: center; background: #111218; border: 1px solid #232530; border-radius: 8px; padding: 0.45rem 0.65rem;';

        const nomeEsc = escapeHtmlAttr(q.nome || '');
        const impEsc = escapeHtmlAttr(q.importo || '0.00');

        let rowHtml = '<div style="flex: 2;">';
        rowHtml += '<input type="text" value="' + nomeEsc + '" placeholder="es. Ordinaria" ';
        rowHtml += 'style="width: 100%; background: #181920; border: 1px solid #333645; color: #fff; padding: 0.45rem 0.65rem; border-radius: 6px; font-size: 0.85rem; box-sizing: border-box;" ';
        rowHtml += 'oninput="aggiornaQuotaItem(' + idx + ', \\'nome\\', this.value)">';
        rowHtml += '</div>';

        rowHtml += '<div style="flex: 1; display: flex; align-items: center; gap: 0.35rem;">';
        rowHtml += '<span style="color: #71717a; font-size: 0.85rem;">€</span>';
        rowHtml += '<input type="number" step="0.50" min="0" value="' + impEsc + '" placeholder="0.00" ';
        rowHtml += 'style="width: 100%; background: #181920; border: 1px solid #333645; color: #fff; padding: 0.45rem 0.65rem; border-radius: 6px; font-size: 0.85rem; box-sizing: border-box;" ';
        rowHtml += 'oninput="aggiornaQuotaItem(' + idx + ', \\'importo\\', this.value)">';
        rowHtml += '</div>';

        rowHtml += '<div>';
        rowHtml += '<button type="button" onclick="rimuoviRigaQuota(' + idx + ')" title="Rimuovi questa quota" ';
        rowHtml += 'style="background: #272a37; border: 1px solid rgba(239, 68, 68, 0.3); color: #f87171; border-radius: 6px; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.2s;">';
        rowHtml += '✕';
        rowHtml += '</button>';
        rowHtml += '</div>';

        row.innerHTML = rowHtml;
        container.appendChild(row);
      });

      aggiornaAnteprimaChipsLive();
    }

    function aggiungiRigaQuota() {
      LISTA_QUOTE.push({ nome: 'Nuovo Tipo', importo: '10.00' });
      renderRigheQuote();
    }

    function rimuoviRigaQuota(idx) {
      if (LISTA_QUOTE.length <= 1) {
        alert('Devi mantenere almeno un tipo di quota predefinita.');
        return;
      }
      LISTA_QUOTE.splice(idx, 1);
      renderRigheQuote();
    }

    function aggiornaQuotaItem(idx, campo, val) {
      if (LISTA_QUOTE[idx]) {
        LISTA_QUOTE[idx][campo] = val;
        aggiornaAnteprimaChipsLive();
      }
    }

    function aggiornaAnteprimaChipsLive() {
      const preview = document.getElementById('anteprimaChipsLive');
      if (!preview) return;
      preview.innerHTML = '';
      LISTA_QUOTE.forEach(q => {
        if (!q.nome && !q.importo) return;
        const chip = document.createElement('span');
        chip.className = 'chip-quota';
        chip.style.cursor = 'default';
        chip.textContent = (q.nome || 'Quota') + ' (€ ' + (q.importo || '0.00') + ')';
        preview.appendChild(chip);
      });
      const altro = document.createElement('span');
      altro.className = 'chip-quota';
      altro.style.cursor = 'default';
      altro.textContent = '✏️ Altro Importo';
      preview.appendChild(altro);
    }

    function preparaSalvataggioRegole() {
      const pulite = LISTA_QUOTE.filter(q => (q.nome && q.nome.trim() !== ''));
      const jsonStr = JSON.stringify(pulite);
      document.getElementById('cfg_quote_json').value = jsonStr;

      // Retrocompatibilità coi campi storici in caso di script precedenti
      document.getElementById('cfg_quota_ordinaria_legacy').value = pulite[0] ? pulite[0].importo : '10.00';
      document.getElementById('cfg_quota_ridotta_legacy').value = pulite[1] ? pulite[1].importo : '5.00';
      document.getElementById('cfg_quota_sostenitore_legacy').value = pulite[2] ? pulite[2].importo : '25.00';
    }

    function filtraDomande() {
      const q = (document.getElementById('domandeSearch').value || '').toLowerCase();
      const righe = document.querySelectorAll('.riga-domanda');
      righe.forEach(r => {
        const testo = r.getAttribute('data-testo') || '';
        const tipoMatch = window.filtroAttivo === 'tutti' || !window.filtroAttivo || r.getAttribute('data-tipo') === window.filtroAttivo;
        r.style.display = (testo.includes(q) && tipoMatch) ? '' : 'none';
      });
    }

    function impostaFiltro(tipo, btn) {
      window.filtroAttivo = tipo;
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      filtraDomande();
    }

    function apriRegoleModal() {
      renderRigheQuote();
      document.getElementById('modalRegole').classList.add('active');
    }
    function chiudiRegoleModal() {
      document.getElementById('modalRegole').classList.remove('active');
    }

    function aggiornaAnteprimaRegole() {
      const pref = document.getElementById('cfg_prefisso').value || '';
      const cifre = parseInt(document.getElementById('cfg_cifre').value || '1', 10);
      const prox = parseInt(document.getElementById('cfg_prossimo').value || '1', 10);
      const anteprima = pref + String(prox).padStart(cifre, '0');
      document.getElementById('anteprimaTesseraCfg').textContent = anteprima;
    }

    function apriModificaModal(socio) {
      document.getElementById('mod_socio_id').value = socio.id || '';
      document.getElementById('mod_tutore_id').value = socio.tutore_id || '';
      document.getElementById('mod_nome').value = socio.nome || '';
      document.getElementById('mod_cognome').value = socio.cognome || '';
      document.getElementById('mod_cf').value = socio.codice_fiscale || '';
      document.getElementById('mod_data_nascita').value = socio.data_nascita || '';
      document.getElementById('mod_luogo_nascita').value = socio.luogo_nascita || '';
      document.getElementById('mod_residenza').value = socio.residenza_indirizzo || '';
      document.getElementById('mod_email').value = socio.email || '';
      document.getElementById('mod_telefono').value = socio.telefono || '';

      const isMin = !!socio.tutore_id || socio.tipo_socio === 'minore' || !!socio.tutore_nome;
      const sezT = document.getElementById('mod_sezione_tutore');
      if (isMin) {
        sezT.style.display = 'block';
        document.getElementById('mod_t_nome').value = socio.tutore_nome || '';
        document.getElementById('mod_t_cognome').value = socio.tutore_cognome || '';
        document.getElementById('mod_t_cf').value = socio.tutore_codice_fiscale || '';
        document.getElementById('mod_t_telefono').value = socio.tutore_telefono || '';
        document.getElementById('mod_t_email').value = socio.tutore_email || '';
        document.getElementById('mod_t_parentela').value = socio.tutore_grado_parentela || '';
      } else {
        sezT.style.display = 'none';
      }

      document.getElementById('modalModifica').classList.add('active');
    }
    function chiudiModificaModal() {
      document.getElementById('modalModifica').classList.remove('active');
    }

    function apriDossier(socio) {
      document.getElementById('dossierTitolo').textContent = 'Fascicolo: ' + (socio.cognome || '') + ' ' + (socio.nome || '');
      const isMinore = !!socio.tutore_id || socio.tipo_socio === 'minore' || !!socio.tutore_nome;

      // Selezione automatica del chip più coerente con la tipologia socio
      let quotaSelezionata = LISTA_QUOTE[0] ? LISTA_QUOTE[0].importo : '10.00';
      if (isMinore) {
        const qMin = LISTA_QUOTE.find(q => /minor|lab|alliev|giovan/i.test(q.nome || ''));
        if (qMin) quotaSelezionata = qMin.importo;
      }

      let html = '';
      html += '<div class="normativa-box">';
      html += '<strong>Riferimento Normativo Art. 23 D.Lgs 117/2017:</strong> L&apos;ammissione a socio &egrave; deliberata dal Consiglio Direttivo e comunicata all&apos;interessato, con tempestiva annotazione nel Libro dei Soci.';
      html += '</div>';

      html += '<h4 style="margin: 0 0 0.75rem 0; color: #ffffff; font-size: 0.95rem; border-bottom: 1px solid #272a37; padding-bottom: 0.4rem;">Dati Anagrafici Candidato</h4>';
      html += '<div class="dossier-grid">';
      html += '<div class="dossier-item"><div class="dossier-label">Nome Completo</div><div class="dossier-val">' + e(socio.nome) + ' ' + e(socio.cognome) + '</div></div>';
      html += '<div class="dossier-item"><div class="dossier-label">Codice Fiscale</div><div class="dossier-val"><code style="color:' + '${primaryColor}' + '">' + e(socio.codice_fiscale || '—') + '</code></div></div>';
      html += '<div class="dossier-item"><div class="dossier-label">Nascita</div><div class="dossier-val">' + e(socio.data_nascita || '—') + ' (' + e(socio.luogo_nascita || '—') + ')</div></div>';
      html += '<div class="dossier-item"><div class="dossier-label">Residenza</div><div class="dossier-val">' + e(socio.residenza_indirizzo || '—') + '</div></div>';
      html += '<div class="dossier-item"><div class="dossier-label">Telefono</div><div class="dossier-val">' + e(socio.telefono || '—') + '</div></div>';
      html += '<div class="dossier-item"><div class="dossier-label">Email</div><div class="dossier-val">' + e(socio.email || '—') + '</div></div>';
      html += '<div class="dossier-item"><div class="dossier-label">Domanda presentata</div><div class="dossier-val">' + (socio.canale_domanda === 'cartaceo' ? '📝 Su carta' + (Number(socio.originale_acquisito) ? ' · originale firmato acquisito agli atti' : '') : '🌐 Online') + '</div></div>';
      html += '</div>';

      // Pacchetto I1-quinquies: risposte alle domande aggiunte in 5.1 (anche «Altro: …» e le descrizioni)
      if (socio._risposte && socio._risposte.length) {
        html += '<h4 style="margin: 0 0 0.75rem 0; color: #ffffff; font-size: 0.95rem; border-bottom: 1px solid #272a37; padding-bottom: 0.4rem;">📋 Altre risposte del modulo</h4>';
        html += '<div class="dossier-grid">';
        socio._risposte.forEach(function (r) { html += '<div class="dossier-item"><div class="dossier-label">' + e(r[0]) + '</div><div class="dossier-val">' + e(r[1] || '—') + '</div></div>'; });
        html += '</div>';
      }

      if (isMinore) {
        html += '<h4 style="margin: 0 0 0.75rem 0; color: #fbbf24; font-size: 0.95rem; border-bottom: 1px solid #272a37; padding-bottom: 0.4rem;">Tutore Legale Esercente la Responsabilit&agrave; Genitoriale</h4>';
        html += '<div class="dossier-grid">';
        html += '<div class="dossier-item"><div class="dossier-label">Nome Tutore</div><div class="dossier-val">' + e(socio.tutore_nome) + ' ' + e(socio.tutore_cognome) + '</div></div>';
        html += '<div class="dossier-item"><div class="dossier-label">Codice Fiscale Tutore</div><div class="dossier-val"><code>' + e(socio.tutore_codice_fiscale || '—') + '</code></div></div>';
        html += '<div class="dossier-item"><div class="dossier-label">Contatti Tutore</div><div class="dossier-val">' + e(socio.tutore_telefono || '—') + ' &bull; ' + e(socio.tutore_email || '—') + '</div></div>';
        html += '<div class="dossier-item"><div class="dossier-label">Grado Parentela</div><div class="dossier-val">' + e(socio.tutore_grado_parentela || 'Genitore/Tutore') + '</div></div>';
        html += '</div>';
      }

      html += '<div class="delibera-box">';
      html += '<h4>✍️ Provvedimento di Delibera del Consiglio Direttivo</h4>';
      html += '<form action="/admin/approva-socio" method="POST" style="margin: 0;">';
      html += '<input type="hidden" name="socio_id" value="' + e(socio.id) + '">';

      html += '<div class="form-row">';
      html += '<div class="form-group">';
      html += '<label for="data_delibera">Data Delibera CD</label>';
      html += '<input type="date" name="data_delibera" id="data_delibera" value="${dataOggi}" required>';
      html += '</div>';
      html += '<div class="form-group">';
      html += '<label for="numero_verbale">Numero Verbale CD</label>';
      html += '<input type="text" name="numero_verbale" id="numero_verbale" placeholder="es. 01/${new Date().getFullYear()}" required>';
      html += '</div>';
      html += '<div class="form-group">';
      html += '<label for="numero_tessera">Numero Tessera Assegnata</label>';
      html += '<input type="text" name="numero_tessera" id="numero_tessera" value="' + e(CONFIG_SOCI.prossimaTessera) + '" required style="font-weight: 700; color:' + '${primaryColor}' + '">';
      html += '<div style="font-size: 0.72rem; color: #71717a; margin-top: 2px;">Default calcolato da D1 (modificabile se cartacea)</div>';
      html += '</div>';
      html += '</div>';

      // SELETTORE CHIP RAPIDI QUOTA DINAMICI
      html += '<div class="form-group" style="margin-bottom: 1rem;">';
      html += '<label>Importo Quota Sociale d&apos;iscrizione (&euro;)</label>';
      html += '<div class="chips-group">';
      
      let primoTrovato = false;
      LISTA_QUOTE.forEach(q => {
        const isAttivo = (q.importo === quotaSelezionata && !primoTrovato);
        if (isAttivo) primoTrovato = true;
        html += '<button type="button" class="chip-quota ' + (isAttivo ? 'active' : '') + '" data-quota="' + e(q.importo) + '" onclick="impostaChipQuota(this)">' + e(q.nome || 'Quota') + ' (&euro; ' + e(q.importo) + ')</button>';
      });
      html += '<button type="button" class="chip-quota" data-quota="" onclick="impostaChipQuota(this)">✏️ Altro Importo</button>';
      html += '</div>';

      html += '<div class="form-row" style="margin-bottom: 0;">';
      html += '<div class="form-group">';
      html += '<input type="number" step="0.50" min="0" name="quota_versata" id="quota_versata_input" value="' + e(quotaSelezionata) + '" placeholder="0.00" required>';
      html += '</div>';
      html += '<div class="form-group">';
      html += '<select name="metodo_pagamento" id="metodo_pagamento" required>';
      html += '<option value="Contanti">Pagamento: Contanti</option>';
      html += '<option value="Bonifico">Pagamento: Bonifico Bancario</option>';
      html += '<option value="POS">Pagamento: POS / Carta</option>';
      html += '<option value="Esente">Esente da Quota</option>';
      html += '</select>';
      html += '</div>';
      html += '</div>';
      html += '</div>';

      html += '<div class="form-group" style="margin-bottom: 1.25rem;">';
      html += '<label for="note_delibera">Note / Estremi Ricevuta (Opzionale)</label>';
      html += '<textarea name="note_delibera" id="note_delibera" rows="2" placeholder="Note interne (facoltative)"></textarea>';
      html += '</div>';

      html += '<div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #272a37; padding-top: 1rem;">';
      html += '<button type="button" class="btn-action btn-modifica-mini" onclick="chiudiDossier()">Chiudi</button>';
      html += '<div style="display: flex; gap: 0.5rem; flex-wrap: wrap; justify-content: flex-end;">';
      html += '<button type="button" class="btn-action btn-modifica-mini" onclick="mostraNonAccoglimento()" aria-controls="boxNonAccoglimento">✖️ Non accogliere</button>';
      html += '<button type="submit" class="btn-action btn-dossier" style="padding: 0.65rem 1.35rem; font-size: 0.9rem;">';
      html += '⚖️ Delibera &amp; Iscrivi a Libro Soci';
      html += '</button>';
      html += '</div>';
      html += '</div>';

      html += '</form>';
      html += '</div>';

      // DELIBERA DI NON ACCOGLIMENTO (art. 23 c. 2: motivata e comunicata entro 60 giorni)
      html += '<div class="delibera-box" id="boxNonAccoglimento" hidden style="margin-top: 1rem; border-color: #ef444466;">';
      html += '<h4>📄 Delibera di non accoglimento</h4>';
      html += '<p style="font-size: 0.8rem; margin: 0 0 0.8rem; opacity: 0.85;">La delibera va motivata e comunicata all&apos;interessato entro 60 giorni. Se in 5.1 &egrave; attiva l&apos;email «Domanda di ammissione respinta», la comunicazione parte in automatico con la motivazione scritta qui.</p>';
      html += '<form action="/admin/respingi-socio" method="POST" style="margin: 0;" onsubmit="return confirm(&apos;Confermi che il Consiglio Direttivo non ha accolto la domanda?&apos;);">';
      html += '<input type="hidden" name="socio_id" value="' + e(socio.id) + '">';
      html += '<div class="form-row">';
      html += '<div class="form-group"><label for="na_data">Data Delibera CD</label><input type="date" name="data_delibera" id="na_data" value="${dataOggi}" required></div>';
      html += '<div class="form-group"><label for="na_verbale">Numero Verbale CD</label><input type="text" name="numero_verbale" id="na_verbale" placeholder="es. 01/${new Date().getFullYear()}" required></div>';
      html += '</div>';
      html += '<div class="form-group" style="margin-bottom: 1rem;"><label for="na_motivazione">Motivazione (sar&agrave; comunicata all&apos;interessato)</label>';
      html += '<textarea name="motivazione" id="na_motivazione" rows="3" maxlength="1000" required placeholder="es. Requisiti statutari mancanti"></textarea></div>';
      html += '<div style="display: flex; justify-content: flex-end; gap: 0.5rem;">';
      html += '<button type="button" class="btn-action btn-modifica-mini" onclick="document.getElementById(&apos;boxNonAccoglimento&apos;).hidden = true">Annulla</button>';
      html += '<button type="submit" class="btn-action btn-dossier" style="background: #b91c1c; border-color: #b91c1c; color: #ffffff;">Registra non accoglimento</button>';
      html += '</div>';
      html += '</form>';
      html += '</div>';

      document.getElementById('dossierContenuto').innerHTML = html;
      // Pacchetto I1-bis: per la domanda cartacea, riepilogo e scansione IN CIMA al fascicolo; per quella online, in fondo
      var cartacea = socio.canale_domanda === 'cartaceo';
      var boxC = document.getElementById('dossierCartacea');
      var pann = document.getElementById('docs-1-1');
      var corpo = document.getElementById('dossierContenuto');
      if (cartacea) {
        var dd = String(socio.data_domanda || '').slice(0, 10).split('-');
        boxC.innerHTML = '<div class="dossier-cartacea"><h4>📝 Domanda cartacea</h4>' +
          '<div>Data scritta sul modulo: <strong>' + (dd.length === 3 ? e(dd[2] + '/' + dd[1] + '/' + dd[0]) : '—') + '</strong></div>' +
          '<div>Originale firmato: <strong>' + (Number(socio.originale_acquisito) ? '✓ acquisito agli atti' : 'non indicato') + '</strong></div>' +
          (socio._scansione ? '<div>Scansione: <strong>✓ caricata</strong> (la trovi qui sotto, premi «Apri»)</div>'
            : '<div class="manca">⚠️ <strong>Scansione mancante.</strong> Caricala qui sotto: scegli il file e premi «Carica».</div>') +
          '</div>';
        corpo.parentNode.insertBefore(pann, corpo);
      } else {
        boxC.innerHTML = '';
        corpo.parentNode.insertBefore(pann, corpo.nextSibling);
      }
      var inpElim = document.getElementById('eliminaDomandaId'); if (inpElim) inpElim.value = socio.id;
      var formElim = document.getElementById('formEliminaDomanda');
      if (formElim) formElim.style.display = (!socio.stato_richiesta || socio.stato_richiesta === 'in_attesa') ? 'flex' : 'none';
      document.getElementById('modalDossier').classList.add('active');
      if (window.allegatiApri) window.allegatiApri('docs-1-1', socio.id);
    }

    ${SCRIPT_CARTACEA}

    // Pacchetto I1-ter: arrivando da «Vai alla domanda (scheda n. …)» la riga si mostra ed è evidenziata
    (function () {
      var id = new URLSearchParams(location.search).get('apri') || '';
      if (!/^\\d{1,10}$/.test(id)) return;
      var riga = document.getElementById('domanda-' + id); if (!riga) return;
      // Pacchetto I1-quater: scorrimento sicuro e riga ben visibile (prima l'evidenziazione era troppo leggera)
      var nascosta = riga.style.display === 'none';
      if (nascosta) { var q = document.getElementById('domandeSearch'); if (q) { q.value = ''; q.dispatchEvent(new Event('input')); } riga.style.display = ''; }
      portaARiga(riga, 'Domanda già presente: scheda n. ' + id + '. È evidenziata in giallo.');
    })();
${SCRIPT_RIGA_TROVATA}
    function mostraNonAccoglimento() {
      var box = document.getElementById('boxNonAccoglimento');
      box.hidden = false;
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      document.getElementById('na_motivazione').focus();
    }

    function chiudiDossier() {
      document.getElementById('modalDossier').classList.remove('active');
    }

    function impostaChipQuota(btn) {
      document.querySelectorAll('.chip-quota').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      const val = btn.getAttribute('data-quota');
      const inp = document.getElementById('quota_versata_input');
      if (val !== null && val !== '') {
        inp.value = val;
      } else {
        inp.value = '';
        inp.focus();
      }
    }
  `;
}
