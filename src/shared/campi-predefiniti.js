// src/shared/campi-predefiniti.js
// Pacchetto H-ter · Regola dei «campi con testo automatico».
// Un campo che, se lasciato vuoto, usa un testo automatico NON mostra più «lascia vuoto per…»:
// mostra direttamente il testo automatico, che si può modificare. Sotto il campo una riga breve dice
// «Testo automatico» oppure «Personalizzato · ↺ Torna al testo automatico».
// Al salvataggio, se il testo è uguale a quello automatico, il campo viene inviato vuoto: così, se un giorno
// cambiamo il testo automatico, cambia anche qui (nessun testo «congelato» in D1). Nessuna modifica lato server.
//
// Uso nel markup:  <textarea name="x" ${attrPredefinito('Testo automatico')}>${valore salvato}</textarea>

const escAttr = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function attrPredefinito(testo) {
  return ` data-predefinito="${escAttr(testo)}"`;
}

export const STILE_CAMPI_PREDEFINITI = `
  input::placeholder, textarea::placeholder { text-overflow: ellipsis; }
  .cp-stato { display:flex; align-items:center; gap:0.4rem; flex-wrap:wrap; font-size:0.74rem; color:#a1a1aa; margin-top:0.3rem; line-height:1.3; font-weight:400; }
  .cp-stato .cp-pallino { width:7px; height:7px; border-radius:50%; background:#10b981; display:inline-block; flex:none; }
  .cp-stato.cp-pers .cp-pallino { background:#f59e0b; }
  .cp-stato button { background:transparent; border:1px solid #3a3d4d; color:inherit; border-radius:999px; padding:0.1rem 0.55rem; font-size:0.72rem; cursor:pointer; font-family:inherit; }
  .cp-stato button:hover, .cp-stato button:focus-visible { border-color:currentColor; color:#e4e4e7; }
  body.light-theme .cp-stato { color:#52525b; }
  body.light-theme .cp-stato button { border-color:#d4d4d8; }
  body.light-theme .cp-stato button:hover { color:#18181b; }
`;

function clientPredefiniti() {
  function uguale(el) { return el.value.trim() === String(el.getAttribute('data-predefinito') || '').trim(); }
  function aggiorna(el) {
    var st = el.__cpStato; if (!st) return;
    var auto = uguale(el);
    st.className = 'cp-stato' + (auto ? '' : ' cp-pers');
    st.innerHTML = '<span class="cp-pallino" aria-hidden="true"></span>' + (auto ? 'Testo automatico' : 'Personalizzato');
    if (!auto) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = '↺ Torna al testo automatico';
      b.addEventListener('click', function () { el.value = el.getAttribute('data-predefinito') || ''; el.dispatchEvent(new Event('input', { bubbles: true })); el.focus(); });
      st.appendChild(b);
    }
  }
  function prepara(el) {
    if (el.__cpPronto) return; el.__cpPronto = true;
    if (!el.value.trim()) el.value = el.getAttribute('data-predefinito') || '';
    var st = document.createElement('div');
    st.setAttribute('aria-live', 'polite');
    el.__cpStato = st;
    el.insertAdjacentElement('afterend', st);
    aggiorna(el);
    el.addEventListener('input', function () { aggiorna(el); });
    // Campo svuotato e lasciato: torna il testo automatico (non resta mai un campo vuoto che non dice cosa succede)
    el.addEventListener('blur', function () { if (!el.value.trim()) { el.value = el.getAttribute('data-predefinito') || ''; el.dispatchEvent(new Event('input', { bubbles: true })); } });
  }
  function tutti(radice) { (radice || document).querySelectorAll('[data-predefinito]').forEach(prepara); }
  window.campiPredefiniti = tutti;
  // Prima di inviare: testo uguale a quello automatico → campo vuoto (poi si rimette, se la pagina non cambia)
  document.addEventListener('submit', function (ev) {
    var f = ev.target; if (!f || !f.querySelectorAll) return;
    var tolti = [];
    f.querySelectorAll('[data-predefinito]').forEach(function (el) { if (uguale(el)) { tolti.push(el); el.value = ''; } });
    setTimeout(function () { tolti.forEach(function (el) { if (!el.value) el.value = el.getAttribute('data-predefinito') || ''; }); }, 0);
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { tutti(); }); else tutti();
}

export const SCRIPT_CAMPI_PREDEFINITI = '<script>var __name = window.__name || function (f) { return f; };(' + clientPredefiniti.toString() + ')();</script>';
