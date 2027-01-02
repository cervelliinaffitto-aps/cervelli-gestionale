// src/area5-builder/5-2-client.js
// Sezione 5.2 · SCRIPT DEL BROWSER: finestre dell'elenco ed editor a blocchi con anteprima dal vivo.
// Queste funzioni non girano sul server: la pagina le inserisce come testo (toString) e le esegue il browser.
// Dentro non si usano nomi di altri file: tutto ciò che serve arriva dalla pagina (#et-dati).
// PACCHETTO R2 (01/01/2027): diviso da 5-2-template-email.js senza cambiare il comportamento.

export function clientElenco() {
  document.querySelectorAll('[data-apri]').forEach(function (b) { b.addEventListener('click', function () { document.getElementById('m-' + b.getAttribute('data-apri')).classList.add('aperto'); }); });
  document.querySelectorAll('[data-chiudi]').forEach(function (b) { b.addEventListener('click', function () { b.closest('.et-modal').classList.remove('aperto'); }); });
  document.querySelectorAll('.et-modal').forEach(function (m) { m.addEventListener('click', function (e) { if (e.target === m) m.classList.remove('aperto'); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') document.querySelectorAll('.et-modal.aperto').forEach(function (m) { m.classList.remove('aperto'); }); });
  document.querySelectorAll('form[data-conferma]').forEach(function (f) { f.addEventListener('submit', function (e) { if (!confirm(f.getAttribute('data-conferma'))) e.preventDefault(); }); });
}

export function clientEditor() {
  var dati = JSON.parse(document.getElementById('et-dati').textContent);
  var blocchi = dati.blocchi || [];
  var oggetto = document.getElementById('et-oggetto');
  var cont = document.getElementById('et-blocchi');
  var frame = document.getElementById('et-frame');
  var sporco = document.getElementById('et-sporco');
  var form = document.getElementById('et-form');
  var ultimoCampo = oggetto, timer = null, modificato = false;
  oggetto.value = dati.oggetto || '';

  function segnaSporco() { modificato = true; sporco.classList.add('on'); aggiornaAnteprima(); }
  function el(tag, attr, testo) { var e = document.createElement(tag); for (var k in (attr || {})) e.setAttribute(k, attr[k]); if (testo != null) e.textContent = testo; return e; }

  function campo(b, chiave, etichetta, multi) {
    var lab = el('label', { 'class': 'et-lab' }, etichetta);
    var i = el(multi ? 'textarea' : 'input', { 'class': 'et-input' });
    i.value = b[chiave] || '';
    i.addEventListener('input', function () { b[chiave] = i.value; segnaSporco(); });
    i.addEventListener('focus', function () { ultimoCampo = i; });
    lab.appendChild(i); return lab;
  }

  function disegna() {
    cont.innerHTML = '';
    blocchi.forEach(function (b, i) {
      var box = el('div', { 'class': 'et-blocco' });
      var testa = el('div', { 'class': 'et-blocco-testa' });
      testa.appendChild(el('span', { 'class': 'et-blocco-tipo' }, (i + 1) + '. ' + (dati.tipi[b.t] || b.t)));
      var az = el('div', { 'class': 'et-azioni' });
      [['↑', 'Sposta su', -1], ['↓', 'Sposta giù', 1]].forEach(function (x) {
        var btn = el('button', { type: 'button', 'class': 'et-btn et-btn-mini', title: x[1], 'aria-label': x[1] }, x[0]);
        if ((x[2] < 0 && i === 0) || (x[2] > 0 && i === blocchi.length - 1)) btn.disabled = true;
        btn.addEventListener('click', function () { var j = i + x[2]; var t = blocchi[i]; blocchi[i] = blocchi[j]; blocchi[j] = t; disegna(); segnaSporco(); });
        az.appendChild(btn);
      });
      var del = el('button', { type: 'button', 'class': 'et-btn et-btn-mini et-btn-danger', title: 'Elimina blocco', 'aria-label': 'Elimina blocco' }, '✕');
      del.addEventListener('click', function () { if (confirm('Eliminare questo blocco?')) { blocchi.splice(i, 1); disegna(); segnaSporco(); } });
      az.appendChild(del); testa.appendChild(az); box.appendChild(testa);
      if (b.t === 'titolo') box.appendChild(campo(b, 'testo', 'Testo del titolo', false));
      if (b.t === 'paragrafo') box.appendChild(campo(b, 'testo', 'Testo (vai a capo con Invio)', true));
      if (b.t === 'pulsante') { box.appendChild(campo(b, 'testo', 'Scritta sul pulsante', false)); box.appendChild(campo(b, 'url', 'Link (https://… oppure una variabile come {{link}})', false)); }
      if (b.t === 'riquadro') {
        box.appendChild(campo(b, 'testo', 'Testo del riquadro', true));
        var lab = el('label', { 'class': 'et-lab' }, 'Colore'); var s = el('select', { 'class': 'et-input' });
        Object.keys(dati.toni).forEach(function (k) { var o = el('option', { value: k }, dati.toni[k]); if ((b.tono || 'info') === k) o.selected = true; s.appendChild(o); });
        s.addEventListener('change', function () { b.tono = s.value; segnaSporco(); }); lab.appendChild(s); box.appendChild(lab);
      }
      if (b.t === 'riepilogo') box.appendChild(el('div', { 'class': 'et-muted' }, 'Tabella con le risposte del modulo. I campi riservati compaiono solo nelle email verso la segreteria.'));
      if (b.t === 'separatore') box.appendChild(el('div', { 'class': 'et-muted' }, 'Linea orizzontale di separazione.'));
      cont.appendChild(box);
    });
    if (!blocchi.length) cont.appendChild(el('div', { 'class': 'et-card et-muted' }, 'Nessun blocco: aggiungine almeno uno qui sotto.'));
  }

  var agg = document.getElementById('et-aggiungi');
  Object.keys(dati.tipi).forEach(function (t) {
    var b = el('button', { type: 'button', 'class': 'et-btn et-btn-mini' }, '＋ ' + dati.tipi[t]);
    b.addEventListener('click', function () {
      if (blocchi.length >= 40) { alert('Massimo 40 blocchi.'); return; }
      var nuovo = { t: t };
      if (t === 'titolo' || t === 'paragrafo' || t === 'riquadro') nuovo.testo = '';
      if (t === 'pulsante') { nuovo.testo = 'Apri'; nuovo.url = ''; }
      if (t === 'riquadro') nuovo.tono = 'info';
      blocchi.push(nuovo); disegna(); segnaSporco();
    });
    agg.appendChild(b);
  });

  var vars = document.getElementById('et-variabili');
  dati.variabili.forEach(function (v) {
    var b = el('button', { type: 'button', title: v[1] }, '{{' + v[0] + '}}');
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });
    b.addEventListener('click', function () {
      var c = ultimoCampo || oggetto, ins = '{{' + v[0] + '}}';
      var s = c.selectionStart != null ? c.selectionStart : c.value.length, f = c.selectionEnd != null ? c.selectionEnd : s;
      c.value = c.value.slice(0, s) + ins + c.value.slice(f);
      c.focus(); c.setSelectionRange(s + ins.length, s + ins.length);
      c.dispatchEvent(new Event('input'));
    });
    vars.appendChild(b);
  });
  oggetto.addEventListener('focus', function () { ultimoCampo = oggetto; });
  oggetto.addEventListener('input', segnaSporco);
  form.querySelectorAll('input[name="nome"], select[name="categoria"]').forEach(function (x) { x.addEventListener('input', function () { modificato = true; sporco.classList.add('on'); }); });

  function aggiornaAnteprima() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      fetch('/admin/email-template/anteprima', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ oggetto: oggetto.value, blocchi: blocchi, perSegreteria: perSegreteria() }) })
        .then(function (r) { return r.text(); }).then(function (h) { frame.srcdoc = h; })
        .catch(function () { frame.srcdoc = '<p style="font-family:sans-serif;padding:1rem;color:#b91c1c">Anteprima non disponibile.</p>'; });
    }, 350);
  }
  var selPerChi = form.querySelector('select[name="per_chi"]');
  function perSegreteria() { return (selPerChi ? selPerChi.value : dati.perChi) === 'segreteria'; }
  function scriviVista() { document.getElementById('et-vista').textContent = perSegreteria() ? '🗂 Come la vede la segreteria' : '📨 Come la vede chi compila'; }
  scriviVista();
  if (selPerChi) selPerChi.addEventListener('change', function () { modificato = true; sporco.classList.add('on'); scriviVista(); aggiornaAnteprima(); });
  document.querySelectorAll('[data-larg]').forEach(function (b) { b.addEventListener('click', function () { frame.style.width = b.getAttribute('data-larg'); }); });

  form.addEventListener('submit', function (e) {
    if (!blocchi.length) { e.preventDefault(); alert('Aggiungi almeno un blocco.'); return; }
    document.getElementById('et-blocchi-json').value = JSON.stringify(blocchi);
    modificato = false;
  });
  document.querySelectorAll('form[data-conferma]').forEach(function (f) { f.addEventListener('submit', function (e) { if (!confirm(f.getAttribute('data-conferma'))) e.preventDefault(); else modificato = false; }); });
  var prova = document.querySelector('form[data-prova]');
  if (prova) prova.addEventListener('submit', function (e) { if (modificato && !confirm('La prova invia la versione SALVATA. Hai modifiche non salvate: inviare comunque?')) e.preventDefault(); else modificato = false; });
  window.addEventListener('beforeunload', function (e) { if (modificato) { e.preventDefault(); e.returnValue = ''; } });

  disegna(); aggiornaAnteprima();
}
