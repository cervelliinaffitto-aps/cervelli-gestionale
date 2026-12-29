// src/area1-soci/1-1-cartacea.js
// PACCHETTO I1-ter (29/12/2026) — Domanda cartacea della pagina 1.1, separata da 1-1-domande.js (debito D12: file oltre 600 righe).
// - finestraCartacea(): la finestra «📝 Registra una domanda cartacea» (spostata da 1-1-domande.js).
//   Novità: oltre ai dati fissi e ai consensi, mostra le DOMANDE AGGIUNTE in 5.1 al modulo «iscrizione» (debito D13),
//   con le stesse regole di visibilità (sempre / solo maggiorenne / solo minore) e di obbligo del modulo online.
// - campiExtraIscrizione(): le domande aggiunte in 5.1 (non di sistema, non consensi, non testi informativi).
// - paginaModuloVuoto(): «🖨️ Stampa modulo cartaceo vuoto», generato dallo stesso schema 5.1 + documenti di 6.6.
//   Il modulo stampato e la finestra di registrazione hanno quindi sempre le stesse voci, nello stesso ordine.
// - SCRIPT_CARTACEA: comportamento della finestra (percorso, controlli, invio senza perdere i dati, link ai doppioni).
// Regola (Bibbia § 16.12): un errore non cancella mai il lavoro dell'operatore.

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const conAps = (t, s) => String(t || '').replace(/\{nome_aps\}/g, s.nome_aps || 'Cervelli in Affitto APS');

// Domande aggiunte in 5.1 al modulo «iscrizione»: { chiave, etichetta, etichettaMinore, tipo, obbligatorio, visibile, opzioni, aiuto }
export function campiExtraIscrizione(schema, chiaviConsensi = []) {
  const escluse = new Set(chiaviConsensi);
  const out = [];
  ((schema && schema.passi) || []).forEach(p => {
    (p.campi || []).forEach(c => {
      if (!c || !c.chiave || c.sistema || c.tipo === 'info' || escluse.has(c.chiave)) return;
      // visibilità: quella del campo, altrimenti quella del passo
      const vis = c.visibile && c.visibile !== 'sempre' ? c.visibile : (p.visibile || 'sempre');
      out.push({
        chiave: c.chiave, etichetta: c.etichetta || c.chiave, etichettaMinore: c.etichettaMinore || '', tipo: c.tipo || 'testo',
        obbligatorio: !!c.obbligatorio, visibile: vis, aiuto: c.aiuto || '',
        opzioni: (c.opzioni || []).map(o => ({ valore: o.valore, etichetta: o.etichetta }))
      });
    });
  });
  return out;
}

// Una domanda aggiunta in 5.1, nella finestra della segreteria
function campoExtra(c, settings) {
  const n = esc(c.chiave), id = 'cart_x_' + n;
  const obb = c.obbligatorio ? ' data-obbligatorio="1"' : '';
  const stella = c.obbligatorio ? ' <strong style="color:#fcd34d;">*</strong>' : '';
  const etMin = c.etichettaMinore ? ` data-et-minore="${esc(conAps(c.etichettaMinore, settings))}" data-et-adulto="${esc(conAps(c.etichetta, settings))}"` : '';
  const et = `<span class="cart-et"${etMin}>${esc(conAps(c.etichetta, settings))}</span>`;
  const aiuto = c.aiuto ? `<small style="display:block;color:#a1a1aa;font-size:.74rem;margin-top:.2rem;">${esc(conAps(c.aiuto, settings))}</small>` : '';
  let corpo;
  if (c.tipo === 'conferma') {
    corpo = `<label class="cart-consenso" style="margin:0;"><input type="checkbox" name="${n}" value="1"${obb} style="margin-top:.2rem;width:1.1rem;height:1.1rem;flex-shrink:0;"><span>${et}${stella}${aiuto}</span></label>`;
  } else if (c.tipo === 'scelta_multipla') {
    corpo = `<fieldset style="border:none;padding:0;margin:0;"${c.obbligatorio ? ' data-obbligatorio-multi="1"' : ''}><legend style="font-size:.85rem;color:#e4e4e7;margin-bottom:.3rem;">${et}${stella}</legend>
      <div style="display:flex;flex-wrap:wrap;gap:.4rem 1rem;font-size:.86rem;">${c.opzioni.map(o => `<label><input type="checkbox" name="${n}" value="${esc(o.valore)}"> ${esc(o.etichetta)}</label>`).join('')}</div>${aiuto}</fieldset>`;
  } else if (c.tipo === 'scelta' || c.tipo === 'scelta_singola') {
    corpo = `<label for="${id}">${et}${stella}</label><select name="${n}" id="${id}"${obb}><option value="">— Come risulta sul modulo? —</option>${c.opzioni.map(o => `<option value="${esc(o.valore)}">${esc(o.etichetta)}</option>`).join('')}</select>${aiuto}`;
  } else if (c.tipo === 'testo_lungo') {
    corpo = `<label for="${id}">${et}${stella}</label><textarea name="${n}" id="${id}" rows="2" maxlength="2000"${obb}></textarea>${aiuto}`;
  } else {
    const tipi = { email: 'email', telefono: 'tel', data: 'date', numero: 'number' };
    corpo = `<label for="${id}">${et}${stella}</label><input type="${tipi[c.tipo] || 'text'}" name="${n}" id="${id}" maxlength="300"${c.tipo === 'numero' ? ' step="any"' : ''}${obb}>${aiuto}`;
  }
  return `<div class="form-group cart-extra" data-visibile="${esc(c.visibile)}">${corpo}</div>`;
}

function consensoHtml(c) {
  const vis = esc(c.visibile || 'sempre');
  const doc = c.documento ? `<small>Documento: ${esc(c.documento)}</small>` : '';
  const etMin = c.etichettaMinore ? ` data-et-minore="${esc(c.etichettaMinore)}" data-et-adulto="${esc(c.etichetta)}"` : '';
  if (c.tipo === 'conferma') {
    return `<label class="cart-consenso${c.obbligatorio ? ' cart-obbligo' : ''}" data-visibile="${vis}">
        <input type="checkbox" name="${esc(c.chiave)}" value="on"${c.obbligatorio ? ' data-obbligatorio="1"' : ''} style="margin-top: 0.2rem; width: 1.1rem; height: 1.1rem; flex-shrink: 0;">
        <span><span class="cart-et"${etMin}>${esc(c.etichetta)}</span>${c.obbligatorio ? ' <strong style="color:#fcd34d;">(obbligatorio)</strong>' : ''}<small>Spunta solo se sul modulo cartaceo risulta firmato.</small>${doc}</span>
      </label>`;
  }
  return `<div class="cart-consenso${c.obbligatorio ? ' cart-obbligo' : ''}" data-visibile="${vis}" style="flex-direction: column;">
      <label for="cart_${esc(c.chiave)}"><span class="cart-et"${etMin}>${esc(c.etichetta)}</span>${c.obbligatorio ? ' <strong style="color:#fcd34d;">(obbligatorio)</strong>' : ''}</label>
      <select name="${esc(c.chiave)}" id="cart_${esc(c.chiave)}"${c.obbligatorio ? ' data-obbligatorio="1"' : ''} style="width: 100%;">
        <option value="">— Come risulta sul modulo? —</option>
        ${(c.opzioni || []).map(o => `<option value="${esc(o.valore)}">${esc(o.etichetta)}</option>`).join('')}
      </select>${doc}
    </div>`;
}

export function finestraCartacea({ consensi = [], extra = [], dataOggi = '', settings = {} } = {}) {
  return `
  <!-- MODALE: 📝 DOMANDA CARTACEA (Pacchetto I1, campi 5.1 dal Pacchetto I1-ter) -->
  <div class="modal-overlay" id="modalCartacea" role="dialog" aria-modal="true" aria-labelledby="cartTitolo">
    <div class="modal-box">
      <div class="modal-header">
        <h3 id="cartTitolo">📝 Registra una domanda cartacea</h3>
        <button class="modal-close" onclick="chiudiCartaceaModal()" aria-label="Chiudi">&times;</button>
      </div>
      <form class="modal-body" method="POST" action="/admin/domanda-cartacea" enctype="multipart/form-data" onsubmit="return controllaCartacea(this)">
        <div class="cart-errore" id="cartErroreBox" role="alert" tabindex="-1"><span aria-hidden="true" style="font-size: 1.4rem; line-height: 1;">⛔</span><div><strong>Domanda NON registrata</strong><span id="cartErroreTesto"></span><div id="cartErroreLink"></div></div></div>
        <div class="normativa-box">Copia qui i dati del modulo firmato su carta. La domanda entra tra quelle <strong>in attesa di delibera</strong>, come una domanda online. L'originale firmato resta agli atti dell'associazione; la scansione è un documento riservato. <a href="/admin/modulo-cartaceo-vuoto" target="_blank" rel="noopener">🖨️ Stampa il modulo vuoto</a></div>

        <fieldset style="border: none; padding: 0; margin: 0 0 0.5rem;">
          <legend class="cart-sez" style="margin-top: 0;">Chi presenta la domanda</legend>
          <div style="display: flex; gap: 1.25rem; flex-wrap: wrap; font-size: 0.88rem;">
            <label><input type="radio" name="percorso" value="maggiorenne" checked onchange="cartPercorso()"> Persona maggiorenne</label>
            <label><input type="radio" name="percorso" value="minorenne" onchange="cartPercorso()"> Minorenne (firma il genitore / tutore)</label>
          </div>
        </fieldset>

        <h4 class="cart-sez">Candidato</h4>
        <div class="form-row">
          <div class="form-group"><label for="cart_nome">Nome *</label><input type="text" name="nome" id="cart_nome" required maxlength="80" autocomplete="off"></div>
          <div class="form-group"><label for="cart_cognome">Cognome *</label><input type="text" name="cognome" id="cart_cognome" required maxlength="80" autocomplete="off"></div>
          <div class="form-group"><label for="cart_cf">Codice fiscale *</label><input type="text" name="codice_fiscale" id="cart_cf" required minlength="16" maxlength="16" pattern="[A-Za-z0-9]{16}" style="text-transform: uppercase; font-family: monospace;" autocomplete="off"></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label for="cart_nascita">Data di nascita *</label><input type="date" name="data_nascita" id="cart_nascita" required max="${dataOggi}"></div>
          <div class="form-group"><label for="cart_luogo">Luogo di nascita</label><input type="text" name="luogo_nascita" id="cart_luogo" maxlength="80"></div>
        </div>
        <div class="form-row cart-adulto">
          <div class="form-group"><label for="cart_email">Email</label><input type="email" name="email" id="cart_email" maxlength="120"></div>
          <div class="form-group"><label for="cart_tel">Telefono</label><input type="tel" name="telefono" id="cart_tel" maxlength="40"></div>
        </div>
        <div class="form-group cart-adulto"><label for="cart_ind">Indirizzo di residenza</label><input type="text" name="indirizzo" id="cart_ind" maxlength="200"></div>

        <div class="cart-minore" style="display: none;">
          <h4 class="cart-sez" style="color: #fbbf24;">Genitore / tutore che firma la domanda</h4>
          <div class="form-row">
            <div class="form-group"><label for="cart_nt">Nome *</label><input type="text" name="nome_tutore" id="cart_nt" maxlength="80"></div>
            <div class="form-group"><label for="cart_ct">Cognome *</label><input type="text" name="cognome_tutore" id="cart_ct" maxlength="80"></div>
            <div class="form-group"><label for="cart_cft">Codice fiscale *</label><input type="text" name="cf_tutore" id="cart_cft" minlength="16" maxlength="16" pattern="[A-Za-z0-9]{16}" style="text-transform: uppercase; font-family: monospace;"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label for="cart_et">Email</label><input type="email" name="email_tutore" id="cart_et" maxlength="120"></div>
            <div class="form-group"><label for="cart_tt">Telefono</label><input type="tel" name="telefono_tutore" id="cart_tt" maxlength="40"></div>
            <div class="form-group"><label for="cart_gp">Grado di parentela</label><input type="text" name="grado_parentela" id="cart_gp" maxlength="40" placeholder="es. Madre"></div>
          </div>
          <div class="form-group"><label for="cart_it">Indirizzo di residenza</label><input type="text" name="indirizzo_tutore" id="cart_it" maxlength="200"></div>
        </div>

        ${extra.length ? `<h4 class="cart-sez">Altre domande del modulo (aggiunte in 5.1)</h4>
        ${extra.map(c => campoExtra(c, settings)).join('')}` : ''}

        <h4 class="cart-sez">Consensi firmati sul modulo</h4>
        ${consensi.map(consensoHtml).join('') || '<p style="font-size: 0.82rem; color: #a1a1aa;">Nessun consenso configurato nel modulo «iscrizione» di 5.1.</p>'}

        <h4 class="cart-sez">Modulo firmato</h4>
        <div class="form-row">
          <div class="form-group"><label for="cart_data">Data scritta sul modulo *</label><input type="date" name="data_domanda" id="cart_data" required value="${dataOggi}" max="${dataOggi}"></div>
          <div class="form-group"><label for="cart_file">Scansione firmata (PDF, JPG o PNG, max 10 MB)</label><input type="file" name="scansione" id="cart_file" accept="application/pdf,image/jpeg,image/png" style="padding: 0.45rem;"></div>
        </div>
        <div class="form-group"><label for="cart_note">Note interne (facoltative)</label><textarea name="note" id="cart_note" rows="2" maxlength="1000"></textarea></div>
        <label class="cart-consenso cart-obbligo" style="margin-top: 0.5rem;">
          <input type="checkbox" name="originale_acquisito" value="1" required style="margin-top: 0.2rem; width: 1.1rem; height: 1.1rem; flex-shrink: 0;">
          <span><strong>Il modulo originale firmato è acquisito agli atti dell'associazione.</strong><small>Obbligatorio: l'originale cartaceo è la prova della domanda e dei consensi.</small></span>
        </label>
        <p id="cartErrore" role="alert" style="color: #fca5a5; font-size: 0.84rem; min-height: 1.2em; margin: 0.5rem 0;"></p>
        <div style="display: flex; justify-content: flex-end; gap: 0.5rem; border-top: 1px solid #272a37; padding-top: 1rem;">
          <button type="button" class="btn-action btn-modifica-mini" onclick="chiudiCartaceaModal()">Annulla</button>
          <button type="submit" class="btn-action btn-dossier" style="padding: 0.6rem 1.25rem;">💾 Registra domanda</button>
        </div>
      </form>
    </div>
  </div>`;
}

export const SCRIPT_CARTACEA = `
    // Domanda cartacea (Pacchetto I1; campi 5.1 e link ai doppioni dal Pacchetto I1-ter)
    function apriCartaceaModal() {
      document.getElementById('modalCartacea').classList.add('active');
      cartPercorso();
      setTimeout(function () { var n = document.getElementById('cart_nome'); if (n) n.focus(); }, 50);
    }
    function chiudiCartaceaModal() { document.getElementById('modalCartacea').classList.remove('active'); }
    function cartPercorso() {
      var box = document.getElementById('modalCartacea'); if (!box) return;
      var minore = box.querySelector('input[name="percorso"]:checked').value === 'minorenne';
      box.querySelectorAll('.cart-minore').forEach(function (el) { el.style.display = minore ? '' : 'none'; });
      box.querySelectorAll('.cart-adulto').forEach(function (el) { el.style.display = minore ? 'none' : ''; });
      ['cart_nt', 'cart_ct', 'cart_cft'].forEach(function (id) { document.getElementById(id).required = minore; });
      box.querySelectorAll('[data-visibile]').forEach(function (el) {
        var v = el.getAttribute('data-visibile');
        el.style.display = (v === 'sempre' || !v || (minore ? v === 'minore' : v === 'adulto')) ? '' : 'none';
      });
      box.querySelectorAll('.cart-et[data-et-minore]').forEach(function (el) { el.textContent = minore ? el.getAttribute('data-et-minore') : el.getAttribute('data-et-adulto'); });
    }
    function controllaCartacea(form) {
      var err = document.getElementById('cartErrore'); err.textContent = '';
      var manca = [], mancaExtra = [];
      var nascosto = function (el) { var cont = el.closest('[data-visibile]'); return cont && cont.style.display === 'none'; };
      form.querySelectorAll('[data-obbligatorio="1"]').forEach(function (el) {
        if (nascosto(el)) return;
        var vuoto = (el.type === 'checkbox' && !el.checked) || (el.type !== 'checkbox' && !String(el.value || '').trim());
        if (vuoto) (el.closest('.cart-extra') ? mancaExtra : manca).push(el);
      });
      form.querySelectorAll('[data-obbligatorio-multi="1"]').forEach(function (fs) {
        if (nascosto(fs)) return;
        if (!fs.querySelector('input:checked')) mancaExtra.push(fs.querySelector('input') || fs);
      });
      if (manca.length) { err.textContent = 'Indica tutti i consensi obbligatori come risultano sul modulo firmato. Se sul modulo mancano, la domanda non è completa.'; manca[0].focus(); return false; }
      if (mancaExtra.length) { err.textContent = 'Manca la risposta a una domanda obbligatoria del modulo (sezione «Altre domande»). Se sul modulo non c\\'è, la domanda non è completa.'; mancaExtra[0].focus(); return false; }
      var f = document.getElementById('cart_file').files[0];
      if (f && f.size > 10 * 1024 * 1024) { err.textContent = 'La scansione supera i 10 MB: riducila (300 dpi bastano) e riprova.'; return false; }
      if (!window.fetch || !window.FormData) { form.querySelector('button[type="submit"]').disabled = true; return true; }
      // Pacchetto I1-bis: invio senza chiudere la finestra; se qualcosa non va i dati restano e l'errore è in evidenza
      var btn = form.querySelector('button[type="submit"]'), testoBtn = btn.innerHTML;
      btn.disabled = true; btn.innerHTML = '⏳ Registrazione…';
      cartMostraErrore('');
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' }, credentials: 'same-origin' })
        .then(function (r) { return r.text().then(function (t) { try { return JSON.parse(t); } catch (_) { return { ok: false, errore: r.status === 403 ? 'Il tuo ruolo non permette di registrare domande.' : 'Risposta inattesa dal gestionale. Riprova.' }; } }); })
        .then(function (d) {
          if (d.ok && d.vai) { location.href = d.vai; return; }
          btn.disabled = false; btn.innerHTML = testoBtn;
          cartMostraErrore(d.errore || 'Operazione non riuscita.', d);
        })
        .catch(function () { btn.disabled = false; btn.innerHTML = testoBtn; cartMostraErrore('Connessione non riuscita: la domanda non è stata registrata. Controlla la rete e riprova.'); });
      return false;
    }
    function cartMostraErrore(testo, d) {
      var box = document.getElementById('cartErroreBox'); if (!box) return;
      document.querySelectorAll('#modalCartacea .campo-errato').forEach(function (el) { el.classList.remove('campo-errato'); });
      if (!testo) { box.classList.remove('visibile'); return; }
      document.getElementById('cartErroreTesto').textContent = testo;
      var link = document.getElementById('cartErroreLink'); link.innerHTML = '';
      if (d && /^\\d{1,10}$/.test(String(d.scheda || ''))) {
        // Pacchetto I1-ter: il link si apre in una nuova scheda (la finestra con i dati resta qui) e porta alla riga giusta
        var a = document.createElement('a');
        var socio = d.pagina === '1-2';
        a.href = '/admin?view=' + (socio ? '1-2' : '1-1') + '&apri=' + d.scheda;
        a.target = '_blank'; a.rel = 'noopener';
        a.textContent = socio ? ('Vai al socio (tessera n. ' + (d.tessera || '—') + ') ↗') : ('Vai alla domanda (scheda n. ' + d.scheda + ') ↗');
        link.appendChild(a);
      }
      if (d && d.campo) { var c = document.getElementById(d.campo); if (c) c.classList.add('campo-errato'); }
      box.classList.remove('visibile'); void box.offsetWidth; box.classList.add('visibile');
      var corpo = box.closest('.modal-body'); if (corpo) corpo.scrollTop = 0;
      box.focus();
    }
`;

// ---------------------------------------------------------------------------------------------
// 🖨️ Modulo cartaceo vuoto (GET /admin/modulo-cartaceo-vuoto) — stesso schema 5.1 della domanda online
// ---------------------------------------------------------------------------------------------
export function paginaModuloVuoto({ settings = {}, consensi = [], extra = [] } = {}) {
  const nomeAps = esc(settings.nome_aps || 'Cervelli in Affitto APS');
  const riga = (et, largo = false) => `<div class="mv-campo${largo ? ' largo' : ''}"><span>${esc(et)}</span><i></i></div>`;
  const vis = (v) => v === 'minore' ? ' <em>(solo per minorenni)</em>' : v === 'adulto' ? ' <em>(solo per maggiorenni)</em>' : '';
  const caselle = (ops) => `<div class="mv-scelte">${ops.map(o => `<span>☐ ${esc(o.etichetta)}</span>`).join('')}</div>`;
  const domandaExtra = (c) => {
    const et = conAps(c.etichetta, settings) + (c.obbligatorio ? ' *' : '');
    if (c.tipo === 'conferma') return `<p class="mv-conf">☐ ${esc(et)}${vis(c.visibile)}</p>`;
    if (['scelta', 'scelta_singola', 'scelta_multipla'].includes(c.tipo)) return `<div class="mv-dom"><b>${esc(et)}</b>${vis(c.visibile)}${caselle(c.opzioni)}</div>`;
    return `<div class="mv-dom"><b>${esc(et)}</b>${vis(c.visibile)}<i class="mv-linea${c.tipo === 'testo_lungo' ? ' alta' : ''}"></i></div>`;
  };
  const consenso = (c) => {
    const et = esc(c.etichetta) + (c.obbligatorio ? ' <strong>(obbligatorio)</strong>' : '') + vis(c.visibile) + (c.documento ? `<small>Documento: ${esc(c.documento)}</small>` : '');
    if (c.tipo === 'conferma') return `<div class="mv-cons"><p>☐ ${et}</p></div>`;
    return `<div class="mv-cons"><p>${et}</p>${caselle(c.opzioni || [])}</div>`;
  };
  return `<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><title>Domanda di ammissione a socio · ${nomeAps}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  @page { size: A4; margin: 14mm 14mm 16mm; }
  * { box-sizing: border-box; }
  body { font-family: Georgia, 'Times New Roman', serif; color: #111; background: #fff; margin: 0; font-size: 10.5pt; line-height: 1.35; }
  .mv { max-width: 182mm; margin: 0 auto; padding: 8mm 0; }
  h1 { font-size: 15pt; margin: 0; text-align: center; letter-spacing: .02em; }
  .sotto { text-align: center; margin: 2mm 0 5mm; font-size: 9.5pt; }
  h2 { font-size: 10.5pt; text-transform: uppercase; letter-spacing: .06em; border-bottom: 1.5px solid #111; padding-bottom: 1mm; margin: 5mm 0 2.5mm; break-after: avoid; }
  .mv-griglia { display: grid; grid-template-columns: 1fr 1fr; gap: 2.5mm 6mm; }
  .mv-campo { display: flex; align-items: flex-end; gap: 2mm; min-height: 8mm; }
  .mv-campo.largo { grid-column: 1 / -1; }
  .mv-campo span { white-space: nowrap; font-size: 9.5pt; }
  .mv-campo i, .mv-linea { flex: 1; border-bottom: 1px solid #555; height: 6mm; display: block; }
  .mv-linea.alta { height: 16mm; border: 1px solid #555; border-radius: 1.5mm; margin-top: 1.5mm; }
  .mv-dom { margin: 2.5mm 0; break-inside: avoid; }
  .mv-dom b { font-weight: 600; } em { font-size: 8.5pt; color: #444; }
  .mv-scelte { display: flex; flex-wrap: wrap; gap: 1.5mm 6mm; margin-top: 1.5mm; }
  .mv-conf, .mv-cons p { margin: 2mm 0; }
  .mv-cons { border: 1px solid #999; border-radius: 1.5mm; padding: 2mm 3mm; margin: 2mm 0; break-inside: avoid; }
  .mv-cons small { display: block; font-size: 8.5pt; color: #444; margin-top: .8mm; }
  .firme { display: grid; grid-template-columns: 1fr 1fr; gap: 10mm; margin-top: 10mm; break-inside: avoid; }
  .firme div { border-top: 1px solid #111; padding-top: 1.5mm; font-size: 9pt; text-align: center; }
  .uff { margin-top: 8mm; border: 1.5px dashed #777; padding: 3mm; font-size: 9pt; break-inside: avoid; }
  .barra { position: sticky; top: 0; background: #f1f5f9; border-bottom: 1px solid #cbd5e1; padding: .6rem 1rem; display: flex; gap: .6rem; align-items: center; font-family: system-ui, sans-serif; font-size: .9rem; }
  .barra button { font: inherit; padding: .45rem 1rem; border-radius: 6px; border: 1px solid #1e40af; background: #1e40af; color: #fff; cursor: pointer; }
  .barra button:focus-visible { outline: 3px solid #60a5fa; outline-offset: 2px; }
  @media print { .barra { display: none; } .mv { padding: 0; } }
</style></head>
<body>
  <div class="barra"><button type="button" onclick="window.print()">🖨️ Stampa / Salva come PDF</button><span>Modulo generato dal modulo «iscrizione» di 5.1 e dai documenti in vigore di 6.6.</span></div>
  <main class="mv">
    <h1>Domanda di ammissione a socio</h1>
    <p class="sotto"><strong>${nomeAps}</strong> · Associazione di Promozione Sociale (art. 23 D.Lgs. 117/2017)<br>Al Consiglio Direttivo</p>

    <h2>Chi presenta la domanda</h2>
    <p>☐ Persona maggiorenne &nbsp;&nbsp;&nbsp; ☐ Minorenne (firma il genitore / tutore)</p>

    <h2>Candidato</h2>
    <div class="mv-griglia">
      ${riga('Nome')}${riga('Cognome')}${riga('Codice fiscale', true)}${riga('Nato/a il')}${riga('a')}
      ${riga('Email')}${riga('Telefono')}${riga('Indirizzo di residenza', true)}
    </div>

    <h2>Genitore / tutore <em>(solo per candidati minorenni)</em></h2>
    <div class="mv-griglia">
      ${riga('Nome')}${riga('Cognome')}${riga('Codice fiscale', true)}${riga('Email')}${riga('Telefono')}${riga('Grado di parentela')}${riga('Indirizzo di residenza', true)}
    </div>

    ${extra.length ? `<h2>Altre domande</h2>${extra.map(domandaExtra).join('')}` : ''}

    <h2>Consensi</h2>
    ${consensi.map(consenso).join('') || '<p>—</p>'}

    <div class="firme">
      <div>Luogo e data</div>
      <div>Firma del candidato maggiorenne o del genitore / tutore</div>
    </div>

    <div class="uff"><strong>Spazio riservato alla segreteria</strong> · Ricevuta il ____/____/________ · Registrata nel gestionale (1.1) il ____/____/________ · Delibera CD del ____/____/________ · Tessera n. __________</div>
  </main>
</body></html>`;
}
