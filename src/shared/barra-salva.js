// src/shared/barra-salva.js
// Barra «Hai modifiche non salvate» (Pacchetto I1-sexies).
// Regola: la barra compare SOLO quando l'operatore ha cambiato qualcosa nel modulo, offre Annulla e Salva,
// sparisce dopo il salvataggio e avvisa prima di lasciare la pagina con modifiche in sospeso.
// Va inserita come ULTIMO elemento dentro il <form>.
// I1-septies: non usa più «position: sticky» (nel gestionale il contenitore .admin-content-scroll ha overflow
// e lo sticky non si aggancia mai allo schermo). Ora la barra è «fissa» in fondo allo schermo, allineata da script
// alla colonna del modulo; quando la fine del modulo entra nello schermo si «parcheggia» nel suo posto in fondo
// al modulo, quindi non copre mai ciò che sta dopo (es. scheda 7 di 6.2). Nessuna larghezza fissa, va anche su telefono.
//
// Uso:  ${barraSalva({ formId: 'formBrand', colore: '#D98295', chiaveScroll: 'scroll_pos_brand' })}
// Se la pagina salva via fetch: in caso di errore lanciare  form.dispatchEvent(new Event('barra-salva:errore'))
// perché la barra torni utilizzabile.

const escAttr = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function barraSalva({ formId, colore = '#D98295', testoPulsante = 'Salva', chiaveScroll = '' } = {}) {
  const id = escAttr(formId);
  const col = /^#[0-9a-fA-F]{6}$/.test(colore) ? colore : '#D98295';
  return `
<style>
  .barra-salva-posto { display: none; margin: 1.5rem 0; }
  .barra-salva-posto.visibile { display: block; }
  .barra-salva { z-index: 900; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; box-sizing: border-box; width: 100%;
    padding: .7rem .9rem .7rem 1.1rem; border-radius: 12px; background: rgba(26,27,36,.97); border: 1px solid ${col}88; box-shadow: 0 10px 30px rgba(0,0,0,.55); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
  .barra-salva.fluttuante { position: fixed; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); box-shadow: 0 -2px 0 ${col}33, 0 14px 40px rgba(0,0,0,.65); }
  .barra-salva-posto.entra .barra-salva { animation: barraSalvaEntra .22s ease-out; }
  @keyframes barraSalvaEntra { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
  .barra-salva .bs-testo { display: flex; align-items: center; gap: .6rem; font-size: .92rem; font-weight: 600; color: #f4f4f5; }
  .barra-salva .bs-punto { width: 9px; height: 9px; border-radius: 50%; background: #f59e0b; box-shadow: 0 0 8px #f59e0b; flex: 0 0 auto; }
  .barra-salva .bs-azioni { display: flex; gap: .5rem; margin-left: auto; }
  .barra-salva button { font: inherit; font-size: .9rem; font-weight: 700; border-radius: 8px; padding: .55rem 1.2rem; cursor: pointer; }
  .barra-salva .bs-annulla { background: transparent; color: #d4d4d8; border: 1px solid #3f3f46; }
  .barra-salva .bs-annulla:hover { border-color: #71717a; color: #fff; }
  .barra-salva .bs-salva { background: ${col}; color: #121214; border: none; box-shadow: 0 4px 12px ${col}55; }
  .barra-salva .bs-salva:disabled, .barra-salva .bs-annulla:disabled { opacity: .6; cursor: wait; }
  .barra-salva button:focus-visible { outline: 2px solid ${col}; outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { .barra-salva-posto.entra .barra-salva { animation: none; } }
  @media (max-width: 560px) { .barra-salva .bs-azioni { width: 100%; } .barra-salva .bs-azioni button { flex: 1; } }
  body.light-theme .barra-salva { background: rgba(255,255,255,.97); border-color: ${col}88; box-shadow: 0 10px 30px rgba(15,23,42,.18); }
  body.light-theme .barra-salva .bs-testo { color: #0f172a; }
  body.light-theme .barra-salva .bs-annulla { color: #334155; border-color: #cbd5e1; }
  body.light-theme .barra-salva .bs-annulla:hover { color: #0f172a; border-color: #94a3b8; }
</style>
<div class="barra-salva-posto" id="barraPosto-${id}">
<div class="barra-salva" id="barraSalva-${id}" role="region" aria-label="Modifiche non salvate" aria-live="polite">
  <span class="bs-testo"><span class="bs-punto" aria-hidden="true"></span>Hai modifiche non salvate</span>
  <span class="bs-azioni">
    <button type="button" class="bs-annulla" data-barra-salva-annulla>Annulla</button>
    <button type="submit" class="bs-salva" data-barra-salva-invia>${escAttr(testoPulsante)}</button>
  </span>
</div>
</div>
<script>
(function () {
  var form = document.getElementById(${JSON.stringify(String(formId))});
  var barra = document.getElementById(${JSON.stringify('barraSalva-' + String(formId))});
  var posto = document.getElementById(${JSON.stringify('barraPosto-' + String(formId))});
  if (!form || !barra || !posto) return;
  var SEP = String.fromCharCode(1);
  var chiaveScroll = ${JSON.stringify(String(chiaveScroll || ''))};
  function istantanea() {
    var parti = [];
    new FormData(form).forEach(function (v, k) {
      parti.push(k + '=' + (typeof v === 'string' ? v : ('file:' + (v && v.name) + ':' + (v && v.size))));
    });
    return parti.join(SEP);
  }
  // La fotografia di partenza si scatta quando la pagina ha finito di prepararsi (altri script riempiono campi nascosti)
  var base = null, sporco = false, inviando = false, toccato = false;
  function fotografa() { if (!toccato) base = istantanea(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fotografa); else fotografa();
  window.addEventListener('load', fotografa);
  // Posizione: fissa in fondo allo schermo, larga quanto il modulo; parcheggiata quando la fine del modulo è visibile
  var MARGINE = 16, inAttesa = false;
  function posiziona() {
    inAttesa = false;
    if (!posto.classList.contains('visibile')) return;
    var h = barra.offsetHeight;
    posto.style.height = h + 'px';
    var rPosto = posto.getBoundingClientRect();
    var parcheggia = rPosto.bottom <= window.innerHeight - MARGINE;
    if (parcheggia) {
      barra.classList.remove('fluttuante');
      barra.style.left = ''; barra.style.width = '';
    } else {
      var rForm = form.getBoundingClientRect();
      barra.classList.add('fluttuante');
      barra.style.left = Math.round(rForm.left) + 'px';
      barra.style.width = Math.round(rForm.width) + 'px';
    }
  }
  function prenota() { if (!inAttesa) { inAttesa = true; requestAnimationFrame(posiziona); } }
  // «true» = ascolta lo scorrimento di qualunque contenitore, non solo della finestra
  document.addEventListener('scroll', prenota, true);
  window.addEventListener('resize', prenota);
  if (window.ResizeObserver) new ResizeObserver(prenota).observe(form);
  function mostra(si) {
    posto.classList.toggle('visibile', si);
    posto.classList.toggle('entra', si);
    if (si) posiziona(); else { barra.classList.remove('fluttuante'); posto.style.height = ''; }
  }
  function verifica() {
    if (inviando || base === null) return;
    var ora = istantanea() !== base;
    if (ora !== sporco) { sporco = ora; mostra(ora); }
  }
  function presto() { toccato = true; setTimeout(verifica, 0); }
  form.addEventListener('input', presto);
  form.addEventListener('change', presto);
  // Alcuni campi cambiano da script (selettore icone, colori): controllo anche dopo ogni clic e ogni 1,5 secondi
  document.addEventListener('click', function () { setTimeout(function () { verifica(); prenota(); }, 60); });
  setInterval(verifica, 1500);
  form.addEventListener('submit', function () { inviando = true; });
  form.addEventListener('barra-salva:errore', function () { inviando = false; verifica(); });
  barra.querySelector('[data-barra-salva-annulla]').addEventListener('click', function () {
    if (!confirm('Annullare le modifiche non salvate?')) return;
    inviando = true;
    if (chiaveScroll) { try { sessionStorage.setItem(chiaveScroll, String(window.scrollY)); } catch (e) {} }
    var u = new URL(location.href); u.searchParams.delete('success');
    location.replace(u.toString());
  });
  window.addEventListener('beforeunload', function (e) {
    if (sporco && !inviando) { e.preventDefault(); e.returnValue = ''; return ''; }
  });
})();
</script>`;
}
