// src/shared/dati-extra.js
// Pacchetto H-bis - ALTRI DATI DELL'ASSOCIAZIONE (6.2, scheda «Dati Istituzionali & Legali APS»).
// Righe libere «etichetta: valore» (es. N. iscrizione RUNTS, IBAN, Affiliazione UILT n.) salvate in JSON nella chiave dati_extra.
// Per ogni riga si sceglie dove mostrarla: piè di pagina delle pagine pubbliche, fondo delle email, ricevute delle quote.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const MAX_DATI_EXTRA = 12;
// Nota fiscale predefinita delle ricevute delle quote (modificabile in 6.2). Da confermare con il commercialista:
// l'esenzione dal bollo dell'art. 82 c. 5 CTS vale per gli enti iscritti al RUNTS.
export const NOTA_RICEVUTA_PREDEFINITA = "Quota associativa istituzionale, non soggetta a IVA (art. 4 D.P.R. 633/1972). Esente da imposta di bollo (art. 82, comma 5, D.Lgs. 117/2017).";
export const DOVE = [
  { id: 'pubblico', nome: 'Pagine pubbliche' },
  { id: 'email', nome: 'Email' },
  { id: 'ricevuta', nome: 'Ricevute' }
];

export function datiExtra(settings) {
  let l = [];
  try { l = JSON.parse((settings && settings.dati_extra) || '[]'); } catch (_) { l = []; }
  return (Array.isArray(l) ? l : []).slice(0, MAX_DATI_EXTRA).map(x => ({
    etichetta: String((x && x.etichetta) || '').trim().slice(0, 60),
    valore: String((x && x.valore) || '').trim().slice(0, 200),
    pubblico: !!(x && x.pubblico), email: !!(x && x.email), ricevuta: !!(x && x.ricevuta)
  }));
}

// Solo le righe complete e destinate a quel posto
export function datiPer(settings, dove) {
  return datiExtra(settings).filter(x => x.etichetta && x.valore && x[dove]);
}

// «Etichetta: valore · Etichetta: valore» già protetto per l'HTML
export function rigaDati(settings, dove, separatore = ' &bull; ') {
  return datiPer(settings, dove).map(x => `${esc(x.etichetta)}: ${esc(x.valore)}`).join(separatore);
}

// Blocco della scheda 1 di 6.2
export function bloccoDatiExtra(settings) {
  const righe = datiExtra(settings);
  const riga = (x = { etichetta: '', valore: '' }) => `
          <div class="dx-riga" style="display:grid;grid-template-columns:1fr 1.6fr auto auto;gap:0.6rem;align-items:center;margin-bottom:0.6rem;">
            <input type="text" class="form-input dx-etichetta" maxlength="60" value="${esc(x.etichetta)}" placeholder="Etichetta (es. N. iscrizione RUNTS)" aria-label="Etichetta del dato" />
            <input type="text" class="form-input dx-valore" maxlength="200" value="${esc(x.valore)}" placeholder="Valore" aria-label="Valore del dato" />
            <div style="display:flex;gap:0.6rem;flex-wrap:wrap;font-size:0.78rem;color:#a1a1aa;">
              ${DOVE.map(d => `<label style="display:inline-flex;align-items:center;gap:0.25rem;cursor:pointer;"><input type="checkbox" class="dx-${d.id}" ${x[d.id] ? 'checked' : ''} /> ${d.nome}</label>`).join('')}
            </div>
            <button type="button" class="dx-togli" aria-label="Togli questo dato" title="Togli" style="background:none;border:1px solid #3f3f46;color:#f87171;border-radius:8px;padding:0.45rem 0.7rem;cursor:pointer;">✕</button>
          </div>`;
  return `
        <div style="margin-top:1.25rem;padding-top:1rem;border-top:1px solid #232634;">
          <div class="form-label" id="dx-titolo" style="margin-bottom:0.25rem;">Altri dati dell'associazione</div>
          <div class="brand-card-subtitle" style="margin-bottom:0.85rem;">Aggiungi i dati che vuoi far vedere (es. N. iscrizione RUNTS, Affiliazione UILT n., IBAN per i bonifici) e scegli dove: in fondo alle pagine pubbliche, in fondo alle email, sulle ricevute delle quote. Fino a ${MAX_DATI_EXTRA}. Codice fiscale, sede legale, PEC ed email privacy si scrivono in <a href="/admin?view=6-6" style="color:inherit;text-decoration:underline;">6.6 Privacy &amp; documenti legali</a>, perché finiscono anche nei testi legali.</div>
          <div id="dx-righe" role="group" aria-labelledby="dx-titolo">${righe.map(riga).join('')}</div>
          <button type="button" id="dx-aggiungi" class="form-input" style="width:auto;cursor:pointer;font-weight:600;">➕ Aggiungi un dato</button>
          <input type="hidden" name="dati_extra" id="dx-json" value="${esc(JSON.stringify(righe))}" />
          <template id="dx-modello">${riga()}</template>
        </div>
        <script>
          (function () {
            var box = document.getElementById('dx-righe'), json = document.getElementById('dx-json');
            function aggiorna() {
              var l = [];
              box.querySelectorAll('.dx-riga').forEach(function (r) {
                var e = r.querySelector('.dx-etichetta').value.trim(), v = r.querySelector('.dx-valore').value.trim();
                if (e || v) l.push({ etichetta: e, valore: v, pubblico: r.querySelector('.dx-pubblico').checked, email: r.querySelector('.dx-email').checked, ricevuta: r.querySelector('.dx-ricevuta').checked });
              });
              json.value = JSON.stringify(l);
              document.getElementById('dx-aggiungi').style.display = box.children.length >= ${MAX_DATI_EXTRA} ? 'none' : '';
            }
            box.addEventListener('input', aggiorna);
            box.addEventListener('change', aggiorna);
            box.addEventListener('click', function (ev) { var b = ev.target.closest('.dx-togli'); if (b) { b.closest('.dx-riga').remove(); aggiorna(); } });
            document.getElementById('dx-aggiungi').addEventListener('click', function () {
              box.appendChild(document.getElementById('dx-modello').content.cloneNode(true)); aggiorna();
              var n = box.querySelectorAll('.dx-etichetta'); n[n.length - 1].focus();
            });
            aggiorna();
          })();
        </script>`;
}
