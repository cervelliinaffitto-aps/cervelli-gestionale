// src/shared/opzioni-dettaglio.js
// PACCHETTO I1-quater (29/12/2026) — Opzione «Altro» e descrizione delle risposte nelle domande a scelta (5.1).
// Vale per i tre tipi con opzioni: Menu a tendina, Scelta singola (pallini), Scelta multipla (caselle).
// - Ogni opzione può chiedere una descrizione: { dettaglio: true, dettaglioEtichetta, dettaglioObbligatorio }.
//   «Altro» è un'opzione come le altre (valore 'altro', altro: true) con la descrizione già attiva.
// - La descrizione si salva accanto alla risposta, nella chiave «<chiave>__<valore>» (es. extra_come__altro).
// - Sotto ogni descrizione c'è un avviso (modificabile in 5.1) per non scrivere dati sensibili (minimizzazione, art. 5 GDPR).
// Usato da: 5.1 (normalizzazione e anteprima), modulo pubblico e domanda online, domanda cartacea, modulo cartaceo vuoto.

export const AVVISO_DETTAGLIO = 'Non scrivere qui dati sulla salute o altri dati personali delicati.';
export const ETICHETTA_DETTAGLIO = 'Specifica';
export const SEP_DETTAGLIO = '__';
export const TIPI_CON_OPZIONI = ['scelta', 'scelta_singola', 'scelta_multipla'];

const txt = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const escH = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const chiaveDettaglio = (chiave, valore) => `${chiave}${SEP_DETTAGLIO}${valore}`;
// Chiave della domanda a cui appartiene una chiave di descrizione (oppure la chiave stessa)
export const chiaveBase = (k) => { const i = String(k).indexOf(SEP_DETTAGLIO); return i > 0 ? String(k).slice(0, i) : String(k); };
export const haDettagli = (c) => !!c && TIPI_CON_OPZIONI.includes(c.tipo) && (c.opzioni || []).some(o => o && o.dettaglio);

// Proprietà «descrizione» pulite di un'opzione (da unire all'opzione normalizzata)
export function pulisciDettaglio(o = {}) {
  if (!o || !(o.dettaglio || o.altro)) return {};
  return {
    ...(o.altro ? { altro: true } : {}),
    dettaglio: true,
    dettaglioEtichetta: txt(o.dettaglioEtichetta, 120) || ETICHETTA_DETTAGLIO,
    dettaglioObbligatorio: o.dettaglioObbligatorio !== false
  };
}
// Avviso del campo (vuoto = predefinito; «-» = nessun avviso)
export function avvisoDi(c) {
  const a = txt(c && c.avvisoDettaglio, 300);
  return a === '-' ? '' : (a || AVVISO_DETTAGLIO);
}

// Lettura dal FormData: aggiunge a «dati» le descrizioni delle opzioni scelte, a «errori» quelle obbligatorie mancanti
export function leggiDettagli(c, f, valori, dati, errori) {
  if (!haDettagli(c) || valori === '' || valori === undefined) return;
  const scelti = Array.isArray(valori) ? valori : [valori];
  scelti.forEach(v => {
    const o = (c.opzioni || []).find(x => x.valore === v);
    if (!o || !o.dettaglio) return;
    const k = chiaveDettaglio(c.chiave, o.valore);
    const t = txt(f.get(k), 500);
    if (t) dati[k] = t;
    else if (o.dettaglioObbligatorio !== false) errori.push(`«${String(c.etichetta || '').replace(/\{nome_aps\}/g, 'APS').slice(0, 60)}»: hai scelto «${o.etichetta}», scrivi anche «${o.dettaglioEtichetta || ETICHETTA_DETTAGLIO}»`);
  });
}

// Etichetta leggibile di un'opzione scelta, con la sua descrizione: «Altro: dal giornale»
export function etichettaConDettaglio(c, valore, dati) {
  const o = (c.opzioni || []).find(x => x.valore === valore);
  const et = (o && o.etichetta) || valore;
  const d = dati && o && o.dettaglio ? dati[chiaveDettaglio(c.chiave, o.valore)] : '';
  return d ? `${et}: ${d}` : et;
}

// Campi di testo delle descrizioni, nascosti finché l'opzione non è scelta (HTML)
// opz: { classe, stileInput, idPrefisso, conAvviso }
export function htmlDettagli(c, opz = {}) {
  if (!haDettagli(c)) return '';
  const avviso = opz.conAvviso === false ? '' : avvisoDi(c);
  return (c.opzioni || []).filter(o => o.dettaglio).map(o => {
    const k = chiaveDettaglio(c.chiave, o.valore);
    const id = (opz.idPrefisso || 'd_') + k;
    const obb = o.dettaglioObbligatorio !== false;
    return `<div class="${opz.classe || 'dettaglio-opz'}" data-dett-di="${escH(c.chiave)}" data-dett-val="${escH(o.valore)}"${obb ? ' data-dett-obb="1"' : ''} hidden>
      <label for="${escH(id)}">${escH(o.dettaglioEtichetta || ETICHETTA_DETTAGLIO)} <span class="dett-di">(${escH(o.etichetta)})</span>${obb ? '<span aria-hidden="true"> *</span>' : ''}</label>
      <input type="text" id="${escH(id)}" name="${escH(k)}" maxlength="500" disabled${opz.stileInput ? ` style="${opz.stileInput}"` : ''}${avviso ? ` aria-describedby="${escH(id)}_av"` : ''}>
      ${avviso ? `<small id="${escH(id)}_av" class="dett-avviso">${escH(avviso)}</small>` : ''}
    </div>`;
  }).join('');
}

// Comportamento nel browser: mostra la descrizione quando l'opzione è scelta, la nasconde (e non la invia) altrimenti.
// Una descrizione dentro una parte nascosta del modulo (es. sezione «solo minori») resta spenta.
export const SCRIPT_DETTAGLI = `
  (function () {
    function nascostaDa(el) { while (el && el.nodeType === 1) { if (el.style && el.style.display === 'none') return true; el = el.parentNode; } return false; }
    function aggiornaDettagli(radice) {
      radice = radice || document;
      radice.querySelectorAll('[data-dett-di]').forEach(function (w) {
        var nome = w.getAttribute('data-dett-di'), val = w.getAttribute('data-dett-val'), scelto = false;
        var form = w.closest('form') || radice;
        form.querySelectorAll('[name="' + nome + '"]').forEach(function (el) {
          if (el.tagName === 'SELECT') { if (el.value === val) scelto = true; }
          else if ((el.type === 'radio' || el.type === 'checkbox') && el.checked && el.value === val) scelto = true;
        });
        var acceso = scelto && !nascostaDa(w.parentNode);
        w.hidden = !acceso;
        var inp = w.querySelector('input, textarea');
        if (inp) { inp.disabled = !acceso; inp.required = acceso && w.hasAttribute('data-dett-obb'); }
      });
    }
    window.aggiornaDettagli = aggiornaDettagli;
    document.addEventListener('change', function (ev) {
      if (!ev.target || !ev.target.name) return;
      aggiornaDettagli(document);
      // il fuoco resta sull'opzione scelta: con Tab si passa alla descrizione appena comparsa
    });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { aggiornaDettagli(document); });
    else aggiornaDettagli(document);
  })();
`;
