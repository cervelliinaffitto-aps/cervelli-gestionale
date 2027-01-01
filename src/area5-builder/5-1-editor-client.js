// src/area5-builder/5-1-editor-client.js
// Sezione 5.1 - Form Builder · script dell'editor che gira nel browser (inviato come testo con .toString())
// Pacchetto R1: parte staccata da 5-1-form-builder.js, codice invariato. Le altre pagine continuano a importare da 5-1-form-builder.js.


function clientEditor() {
  var D = JSON.parse(document.getElementById('fb-dati').textContent);
  var S = D.schema, TIPI = D.tipi, VIS = D.visibilita;
  var device = 'desktop', percorso = 'adulto', sporco = false, edit = null, editPasso = null;
  var CON_OPZIONI = ['scelta', 'scelta_singola', 'scelta_multipla'];
  function $(id) { return document.getElementById(id); }
  function e(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nomeAps(t) { return String(t || '').split('{nome_aps}').join(D.nomeAps); }
  function segnaSporco() { sporco = true; $('fb-modifiche').classList.add('visibile'); }
  function opzioniSelect(sel, mappa, val) { sel.innerHTML = Object.keys(mappa).map(function (k) { return '<option value="' + k + '"' + (k === val ? ' selected' : '') + '>' + e(mappa[k]) + '</option>'; }).join(''); }
  function bloccato(id) { return D.sistema && (id === 'percorso' || id === 'consensi'); }
  function puoSpostarePasso(i, d) { var j = i + d; if (j < 0 || j >= S.passi.length) return false; return !bloccato(S.passi[i].id) && !bloccato(S.passi[j].id); }
  function haProtetti(p) { return p.campi.some(function (c) { return c.sistema && !c.rimovibile; }); }
  function puoEliminarePasso(p) { return (!p.sistema || p.rimovibile) && !haProtetti(p); }
  function segnaRimosso(k) { if (!S.rimossi) S.rimossi = []; if (D.rimovibili[k] && S.rimossi.indexOf(k) < 0) S.rimossi.push(k); }
  function barraRimossi() {
    var r = (S.rimossi || []).filter(function (k) { return D.rimovibili[k]; });
    if (!D.sistema || !r.length) return '';
    return '<div class="fb-card" style="border-style:dashed;"><div class="fb-passo-num">Elementi di sistema tolti dal modulo</div>' +
      '<p class="fb-passo-desc">Non compaiono nella pagina pubblica. Puoi rimetterli quando vuoi: il modulo viene salvato e ricaricato.</p>' +
      r.map(function (k) { return '<button type="button" class="fb-btn fb-btn-mini" style="margin:0.3rem 0.4rem 0 0;" data-rimetti="' + e(k) + '">↩ Rimetti ' + e(D.rimovibili[k]) + '</button>'; }).join('') + '</div>';
  }

  function renderEditor() {
    $('fb-editor').innerHTML = barraRimossi() + S.passi.map(function (p, i) {
      var campi = p.campi.map(function (c, k) {
        return '<div class="fb-campo">' +
          '<div class="fb-campo-main"><div class="fb-campo-label">' + e(nomeAps(c.etichetta)) + '</div>' +
          '<div class="fb-campo-meta">' + e(TIPI[c.tipo] || c.tipo) + (D.sistema ? ' · ' + e(VIS[c.visibile] || 'Sempre') : '') +
          (c.sistema ? '<span class="fb-badge fb-badge-sys">' + (D.sistema ? (c.rimovibile ? 'sistema · rimovibile' : 'sistema') : 'protetto') + '</span>' : '') +
          (c.obbligatorio ? '<span class="fb-badge fb-badge-req">obbligatorio</span>' : '') + '</div></div>' +
          '<div class="fb-tools">' +
          '<button type="button" class="fb-btn fb-btn-mini" data-az="c-su" data-p="' + i + '" data-c="' + k + '"' + (k === 0 ? ' disabled' : '') + ' title="Sposta su">↑</button>' +
          '<button type="button" class="fb-btn fb-btn-mini" data-az="c-giu" data-p="' + i + '" data-c="' + k + '"' + (k === p.campi.length - 1 ? ' disabled' : '') + ' title="Sposta giù">↓</button>' +
          '<button type="button" class="fb-btn fb-btn-mini" data-az="c-mod" data-p="' + i + '" data-c="' + k + '" title="Modifica">✏️</button>' +
          (c.sistema && !c.rimovibile ? '' : '<button type="button" class="fb-btn fb-btn-mini fb-btn-danger" data-az="c-del" data-p="' + i + '" data-c="' + k + '" title="Elimina">🗑️</button>') +
          '</div></div>';
      }).join('');
      return '<div class="fb-card">' +
        '<div class="fb-card-head"><div style="min-width:0;">' +
        '<div class="fb-passo-num">Passo ' + (i + 1) + (D.sistema ? ' · ' + e(VIS[p.visibile] || 'Sempre') + (p.sistema ? '' : ' · sezione aggiunta') : '') + '</div>' +
        '<div class="fb-passo-titolo">' + e(p.titolo) + '</div>' +
        '<p class="fb-passo-desc">' + e(nomeAps(p.descrizione)) + '</p></div>' +
        '<div class="fb-tools">' +
        '<button type="button" class="fb-btn fb-btn-mini" data-az="p-su" data-p="' + i + '"' + (puoSpostarePasso(i, -1) ? '' : ' disabled') + ' title="Sposta su">↑</button>' +
        '<button type="button" class="fb-btn fb-btn-mini" data-az="p-giu" data-p="' + i + '"' + (puoSpostarePasso(i, 1) ? '' : ' disabled') + ' title="Sposta giù">↓</button>' +
        '<button type="button" class="fb-btn fb-btn-mini" data-az="p-mod" data-p="' + i + '" title="Modifica sezione">✏️</button>' +
        (puoEliminarePasso(p) ? '<button type="button" class="fb-btn fb-btn-mini fb-btn-danger" data-az="p-del" data-p="' + i + '" title="Elimina sezione">🗑️</button>' : '') +
        '</div></div>' + campi +
        '<button type="button" class="fb-btn fb-btn-mini" style="margin-top:0.6rem;" data-az="c-add" data-p="' + i + '">＋ Aggiungi campo</button>' +
        '</div>';
    }).join('');
    renderAnteprima();
  }

  function visibilePer(v) { return !v || v === 'sempre' || v === percorso; }
  function testo(o, chiave, chiaveMin) { return percorso === 'minore' && o[chiaveMin] ? o[chiaveMin] : o[chiave]; }

  function pvDett(o) { return o.dettaglio ? '<div class="pv-dett">✎ se «' + e(o.etichetta) + '»: ' + e(o.dettaglioEtichetta || D.etichettaDettaglio) + (o.dettaglioObbligatorio === false ? '' : ' *') + '</div>' : ''; }
  function renderCampoPv(c) {
    var req = c.obbligatorio ? ' *' : '';
    var et = testo(c, 'etichetta', 'etichettaMinore');
    var cls = c.larghezza === 'piena' || ['conferma', 'info', 'scelta_singola', 'scelta_multipla', 'testo_lungo'].indexOf(c.tipo) > -1 ? ' pv-full' : '';
    var aiuto = c.aiuto ? '<div class="pv-aiuto">' + e(nomeAps(c.aiuto)) + '</div>' : '';
    var corpo;
    if (c.tipo === 'conferma') corpo = '<div class="pv-chk"><input type="checkbox" disabled><span>' + e(nomeAps(et)) + req + '</span></div>' + aiuto;
    else if (c.tipo === 'info') corpo = '<div class="pv-desc" style="margin:0;">' + e(nomeAps(et)) + '</div>';
    else if (c.tipo === 'scelta_singola' || c.tipo === 'scelta_multipla') corpo = '<label class="pv-l">' + e(et) + req + '</label>' + (c.opzioni || []).map(function (o) { return '<div class="pv-scelta">' + (c.tipo === 'scelta_singola' ? '○ ' : '☐ ') + e(o.etichetta) + (o.descrizione ? '<small>' + e(o.descrizione) + '</small>' : '') + '</div>' + pvDett(o); }).join('') + aiuto;
    else if (c.tipo === 'scelta') corpo = '<label class="pv-l">' + e(et) + req + '</label><select class="pv-in" disabled>' + (c.obbligatorio ? '<option>— Seleziona —</option>' : '') + (c.opzioni || []).map(function (o) { return '<option>' + e(o.etichetta) + '</option>'; }).join('') + '</select>' + (c.opzioni || []).map(pvDett).join('') + aiuto;
    else if (c.tipo === 'testo_lungo') corpo = '<label class="pv-l">' + e(et) + req + '</label><textarea class="pv-in" rows="2" disabled placeholder="' + e(c.placeholder) + '"></textarea>' + aiuto;
    else corpo = '<label class="pv-l">' + e(et) + req + '</label><input class="pv-in" disabled placeholder="' + e(c.tipo === 'data' ? 'gg/mm/aaaa' : c.placeholder) + '">' + aiuto;
    return '<div class="' + cls + '">' + corpo + '</div>';
  }

  function renderAnteprima() {
    var n = 0;
    var html = S.passi.filter(function (p) { return visibilePer(p.visibile); }).map(function (p) {
      n++;
      var campi = p.campi.filter(function (c) { return visibilePer(c.visibile); }).map(renderCampoPv).join('');
      var desc = testo(p, 'descrizione', 'descrizioneMinore');
      return '<div class="pv-step">Passo ' + n + '</div><h3>' + e(testo(p, 'titolo', 'titoloMinore')) + '</h3>' + (desc ? '<p class="pv-desc">' + e(nomeAps(desc)) + '</p>' : '') + '<div class="pv-grid">' + (campi || '<div class="pv-full pv-aiuto">Nessun campo visibile per questo percorso.</div>') + '</div>';
    }).join('<hr class="pv-sep">');
    if (!D.sistema) html += '<div class="pv-invio"><span>' + e(D.testoInvio || 'Invia richiesta') + ' ✓</span></div>';
    var sch = $('fb-schermo');
    sch.innerHTML = html;
    sch.style.maxWidth = device === 'mobile' ? '380px' : (device === 'tablet' ? '700px' : '100%');
    sch.classList.toggle('mobile', device === 'mobile');
  }

  // ---- Modale campo ----
  // Pacchetto I1-quater: per ogni opzione si può chiedere una descrizione (✎); «Altro» ha la descrizione già attiva
  function righeOpzioni(op, bloccate, conDesc) {
    $('fb-mc-opzioni').innerHTML = op.map(function (o, i) {
      var riga = '<div class="fb-opz"><input class="fb-input" data-opz="' + i + '" value="' + e(o.etichetta) + '" placeholder="Testo opzione" aria-label="Testo dell\'opzione ' + (i + 1) + '">' +
        (conDesc ? '<input class="fb-input" data-opzdesc="' + i + '" value="' + e(o.descrizione || '') + '" placeholder="Descrizione">' : '') +
        // Pacchetto I1-quinquies: ↑ ↓ per cambiare l'ordine delle opzioni (vale per tutti i tipi a scelta)
        (bloccate ? '' : '<button type="button" class="fb-btn fb-btn-mini" data-suopz="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="Sposta su l\'opzione ' + (i + 1) + '" title="Sposta su">↑</button>' +
          '<button type="button" class="fb-btn fb-btn-mini" data-giuopz="' + i + '"' + (i === op.length - 1 ? ' disabled' : '') + ' aria-label="Sposta giù l\'opzione ' + (i + 1) + '" title="Sposta giù">↓</button>' +
          '<button type="button" class="fb-btn fb-btn-mini fb-btn-danger" data-delopz="' + i + '" aria-label="Togli l\'opzione ' + (i + 1) + '">✕</button>') + '</div>';
      if (bloccate) return riga;
      var on = !!o.dettaglio;
      return '<div class="fb-opz-blocco">' + riga + '<div class="fb-opz-dett">' +
        '<label><input type="checkbox" data-dett="' + i + '"' + (on ? ' checked' : '') + '> ✎ Chiedi una descrizione</label>' +
        '<input class="fb-input" data-dettet="' + i + '" value="' + e(o.dettaglioEtichetta || '') + '" placeholder="' + e(D.etichettaDettaglio) + '" aria-label="Testo del campo di descrizione"' + (on ? '' : ' hidden') + '>' +
        '<label' + (on ? '' : ' hidden') + ' data-dettobbbox="' + i + '"><input type="checkbox" data-dettobb="' + i + '"' + (o.dettaglioObbligatorio === false ? '' : ' checked') + '> obbligatoria</label>' +
        '</div></div>';
    }).join('');
    $('fb-mc-add-opz').style.display = bloccate ? 'none' : '';
    var haAltro = op.some(function (o) { return o.altro; });
    $('fb-mc-add-altro').style.display = bloccate || haAltro ? 'none' : '';
    $('fb-mc-avviso-box').style.display = !bloccate && op.some(function (o) { return o.dettaglio; }) ? '' : 'none';
  }
  function leggiOpzioni() {
    var box = $('fb-mc-opzioni');
    return Array.prototype.map.call(box.querySelectorAll('[data-opz]'), function (inp) {
      var i = inp.getAttribute('data-opz');
      var base = edit.opzioniTmp[i] || {};
      var d = box.querySelector('[data-opzdesc="' + i + '"]');
      var o = { valore: base.valore || '', etichetta: inp.value.trim() };
      if (d) o.descrizione = d.value.trim();
      if (base.altro) o.altro = true;
      var dt = box.querySelector('[data-dett="' + i + '"]');
      if (dt && dt.checked) {
        o.dettaglio = true;
        o.dettaglioEtichetta = (box.querySelector('[data-dettet="' + i + '"]').value || '').trim();
        o.dettaglioObbligatorio = box.querySelector('[data-dettobb="' + i + '"]').checked;
      } else if (o.altro) { delete o.altro; }
      return o;
    });
  }
  function aggiornaBoxOpzioni() {
    var tipo = $('fb-mc-tipo').value;
    $('fb-mc-opzioni-box').style.display = CON_OPZIONI.indexOf(tipo) > -1 ? '' : 'none';
    $('fb-mc-obbligatorio').disabled = tipo === 'info' || (edit && edit.campo.bloccaObbligatorio);
  }
  function apriCampo(pi, ci) {
    var nuovo = ci === null;
    var c = nuovo ? { chiave: '', etichetta: '', tipo: 'testo', obbligatorio: false, placeholder: '', aiuto: '', opzioni: [], visibile: 'sempre', larghezza: 'meta', sistema: false } : S.passi[pi].campi[ci];
    edit = { pi: pi, ci: ci, campo: c, opzioniTmp: JSON.parse(JSON.stringify(c.opzioni || [])) };
    $('fb-mc-titolo').textContent = nuovo ? 'Nuovo campo' : 'Modifica campo';
    $('fb-mc-sys').style.display = c.sistema ? '' : 'none';
    $('fb-mc-etichetta').value = c.etichetta;
    $('fb-mc-etmin-box').style.display = c.etichettaMinore !== undefined ? '' : 'none';
    $('fb-mc-etmin').value = c.etichettaMinore || '';
    opzioniSelect($('fb-mc-tipo'), TIPI, c.tipo); $('fb-mc-tipo').disabled = !!c.sistema;
    opzioniSelect($('fb-mc-visibile'), VIS, c.visibile || 'sempre'); $('fb-mc-visibile').disabled = !!c.sistema;
    $('fb-mc-vis-box').style.display = D.sistema ? '' : 'none';
    $('fb-mc-placeholder').value = c.placeholder || '';
    $('fb-mc-larghezza').value = c.larghezza === 'piena' ? 'piena' : 'meta';
    $('fb-mc-aiuto').value = c.aiuto || '';
    $('fb-mc-obbligatorio').checked = !!c.obbligatorio;
    $('fb-mc-obb-nota').textContent = c.bloccaObbligatorio ? '(sempre obbligatorio: serve per legge o per l\'anagrafica)' : '';
    var conDesc = (c.opzioni || []).some(function (o) { return o.descrizione !== undefined; });
    edit.conDesc = conDesc;
    righeOpzioni(edit.opzioniTmp, !!c.opzioniBloccate, conDesc);
    $('fb-mc-avviso').value = c.avvisoDettaglio || ''; $('fb-mc-avviso').placeholder = D.avvisoDettaglio;
    aggiornaBoxOpzioni();
    $('fb-modal-campo').classList.add('aperto');
    setTimeout(function () { $('fb-mc-etichetta').focus(); }, 50);
  }
  $('fb-mc-tipo').addEventListener('change', aggiornaBoxOpzioni);
  $('fb-mc-add-opz').addEventListener('click', function () {
    edit.opzioniTmp = leggiOpzioni(); edit.opzioniTmp.push({ valore: '', etichetta: '' });
    righeOpzioni(edit.opzioniTmp, false, !!edit.conDesc);
  });
  $('fb-mc-add-altro').addEventListener('click', function () {
    edit.opzioniTmp = leggiOpzioni(); edit.opzioniTmp.push({ valore: 'altro', etichetta: 'Altro', altro: true, dettaglio: true, dettaglioEtichetta: '', dettaglioObbligatorio: true });
    righeOpzioni(edit.opzioniTmp, false, !!edit.conDesc);
  });
  $('fb-mc-opzioni').addEventListener('change', function (ev) {
    var t = ev.target; if (!t.hasAttribute('data-dett')) return;
    var i = t.getAttribute('data-dett'), box = $('fb-mc-opzioni');
    box.querySelector('[data-dettet="' + i + '"]').hidden = !t.checked;
    box.querySelector('[data-dettobbbox="' + i + '"]').hidden = !t.checked;
    $('fb-mc-avviso-box').style.display = box.querySelector('[data-dett]:checked') ? '' : 'none';
  });
  $('fb-mc-opzioni').addEventListener('click', function (ev) {
    var su = ev.target.closest('[data-suopz]'), giu = ev.target.closest('[data-giuopz]');
    if (su || giu) {
      var i = +(su ? su.getAttribute('data-suopz') : giu.getAttribute('data-giuopz')), j = su ? i - 1 : i + 1;
      edit.opzioniTmp = leggiOpzioni();
      if (j < 0 || j >= edit.opzioniTmp.length) return;
      var tmp = edit.opzioniTmp[i]; edit.opzioniTmp[i] = edit.opzioniTmp[j]; edit.opzioniTmp[j] = tmp;
      righeOpzioni(edit.opzioniTmp, false, !!edit.conDesc);
      var f = $('fb-mc-opzioni').querySelector(su ? '[data-suopz="' + j + '"]' : '[data-giuopz="' + j + '"]');
      if (f && !f.disabled) f.focus(); else { f = $('fb-mc-opzioni').querySelector('[data-opz="' + j + '"]'); if (f) f.focus(); }
      return;
    }
    var b = ev.target.closest('[data-delopz]'); if (!b) return;
    edit.opzioniTmp = leggiOpzioni(); edit.opzioniTmp.splice(+b.getAttribute('data-delopz'), 1);
    righeOpzioni(edit.opzioniTmp, false, !!edit.conDesc);
  });
  $('fb-mc-ok').addEventListener('click', function () {
    var et = $('fb-mc-etichetta').value.trim();
    if (!et) { alert('Scrivi il testo della domanda.'); return; }
    var c = edit.campo;
    c.etichetta = et;
    if (c.etichettaMinore !== undefined) c.etichettaMinore = $('fb-mc-etmin').value.trim();
    if (!c.sistema) { c.tipo = $('fb-mc-tipo').value; c.visibile = D.sistema ? $('fb-mc-visibile').value : 'sempre'; }
    c.placeholder = $('fb-mc-placeholder').value.trim();
    c.larghezza = $('fb-mc-larghezza').value;
    c.aiuto = $('fb-mc-aiuto').value.trim();
    if (!c.bloccaObbligatorio) c.obbligatorio = c.tipo === 'info' ? false : $('fb-mc-obbligatorio').checked;
    if (CON_OPZIONI.indexOf(c.tipo) > -1) {
      var op = leggiOpzioni().filter(function (o) { return o.etichetta; });
      if (!op.length) { alert('Aggiungi almeno un\'opzione di risposta.'); return; }
      op.forEach(function (o, i) { if (!o.valore && o.altro) o.valore = 'altro'; if (!o.valore) o.valore = (o.etichetta.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30) || 'opzione') + '_' + (i + 1); });
      c.opzioni = op;
      var av = $('fb-mc-avviso').value.trim();
      if (av && op.some(function (o) { return o.dettaglio; })) c.avvisoDettaglio = av; else delete c.avvisoDettaglio;
    } else if (!c.sistema) { c.opzioni = []; }
    if (edit.ci === null) {
      c.chiave = (D.sistema ? 'extra_' : '') + (et.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 28) || 'campo');
      S.passi[edit.pi].campi.push(c);
    }
    $('fb-modal-campo').classList.remove('aperto');
    segnaSporco(); renderEditor();
  });

  // ---- Modale sezione ----
  function apriPasso(pi) {
    var nuovo = pi === null;
    var p = nuovo ? { id: 'extra_' + Date.now().toString(36), sistema: false, visibile: 'sempre', titolo: '', descrizione: '', campi: [] } : S.passi[pi];
    editPasso = { pi: pi, passo: p };
    $('fb-mp-titolo').value = p.titolo;
    $('fb-mp-desc').value = p.descrizione || '';
    var haMin = p.titoloMinore !== undefined || p.descrizioneMinore !== undefined;
    $('fb-mp-min-box').style.display = haMin ? '' : 'none';
    $('fb-mp-titmin-lab').style.display = p.titoloMinore !== undefined ? '' : 'none';
    $('fb-mp-descmin-lab').style.display = p.descrizioneMinore !== undefined ? '' : 'none';
    $('fb-mp-titmin').value = p.titoloMinore || '';
    $('fb-mp-descmin').value = p.descrizioneMinore || '';
    opzioniSelect($('fb-mp-visibile'), VIS, p.visibile || 'sempre');
    $('fb-mp-visibile').disabled = !!p.sistema;
    $('fb-mp-vis-box').style.display = D.sistema ? '' : 'none';
    $('fb-modal-passo').classList.add('aperto');
    setTimeout(function () { $('fb-mp-titolo').focus(); }, 50);
  }
  $('fb-mp-ok').addEventListener('click', function () {
    var t = $('fb-mp-titolo').value.trim();
    if (!t) { alert('Scrivi il titolo della sezione.'); return; }
    var p = editPasso.passo;
    p.titolo = t; p.descrizione = $('fb-mp-desc').value.trim();
    if (p.titoloMinore !== undefined) p.titoloMinore = $('fb-mp-titmin').value.trim();
    if (p.descrizioneMinore !== undefined) p.descrizioneMinore = $('fb-mp-descmin').value.trim();
    if (!p.sistema) p.visibile = D.sistema ? $('fb-mp-visibile').value : 'sempre';
    if (editPasso.pi === null) {
      var ult = D.sistema ? S.passi.findIndex(function (x) { return x.id === 'consensi'; }) : -1;
      S.passi.splice(ult > -1 ? ult : S.passi.length, 0, p);
    }
    $('fb-modal-passo').classList.remove('aperto');
    segnaSporco(); renderEditor();
  });

  // ---- Azioni editor (delegazione: nessun ID dentro onclick) ----
  $('fb-editor').addEventListener('click', function (ev) {
    var rb = ev.target.closest('[data-rimetti]');
    if (rb) {
      var k = rb.getAttribute('data-rimetti');
      if (!confirm('Rimettere ' + (D.rimovibili[k] || 'l\'elemento') + ' nel modulo? Le altre modifiche in corso vengono salvate insieme.')) return;
      S.rimossi = (S.rimossi || []).filter(function (x) { return x !== k && !(k.indexOf('passo:') === 0 && D.rimovibili[x] && x.indexOf('passo:') !== 0); });
      sporco = false; $('fb-schema-json').value = JSON.stringify(S); $('fb-form-salva').submit(); return;
    }
    var b = ev.target.closest('[data-az]'); if (!b || b.disabled) return;
    var az = b.getAttribute('data-az'), pi = +b.getAttribute('data-p'), ci = b.hasAttribute('data-c') ? +b.getAttribute('data-c') : null;
    var campi = S.passi[pi].campi, t;
    if (az === 'c-su' && ci > 0) { t = campi[ci - 1]; campi[ci - 1] = campi[ci]; campi[ci] = t; }
    else if (az === 'c-giu' && ci < campi.length - 1) { t = campi[ci + 1]; campi[ci + 1] = campi[ci]; campi[ci] = t; }
    else if (az === 'c-mod') { apriCampo(pi, ci); return; }
    else if (az === 'c-add') { apriCampo(pi, null); return; }
    else if (az === 'c-del') { if (!confirm('Eliminare il campo "' + campi[ci].etichetta + '"? Le risposte già raccolte restano nel registro.')) return; if (campi[ci].sistema) segnaRimosso(campi[ci].chiave); campi.splice(ci, 1); }
    else if (az === 'p-su' && puoSpostarePasso(pi, -1)) { t = S.passi[pi - 1]; S.passi[pi - 1] = S.passi[pi]; S.passi[pi] = t; }
    else if (az === 'p-giu' && puoSpostarePasso(pi, 1)) { t = S.passi[pi + 1]; S.passi[pi + 1] = S.passi[pi]; S.passi[pi] = t; }
    else if (az === 'p-mod') { apriPasso(pi); return; }
    else if (az === 'p-del') { if (!puoEliminarePasso(S.passi[pi]) || !confirm('Eliminare la sezione "' + S.passi[pi].titolo + '" con tutti i suoi campi?')) return; if (S.passi[pi].sistema) { segnaRimosso('passo:' + S.passi[pi].id); S.passi[pi].campi.forEach(function (c) { if (c.sistema) segnaRimosso(c.chiave); }); } S.passi.splice(pi, 1); }
    else return;
    segnaSporco(); renderEditor();
  });

  document.addEventListener('click', function (ev) {
    var ch = ev.target.closest('[data-chiudi]'); if (ch) $(ch.getAttribute('data-chiudi')).classList.remove('aperto');
    var dv = ev.target.closest('[data-device]');
    if (dv) { device = dv.getAttribute('data-device'); document.querySelectorAll('[data-device]').forEach(function (x) { x.classList.toggle('attivo', x === dv); }); renderAnteprima(); }
    var pc = ev.target.closest('[data-percorso]');
    if (pc) { percorso = pc.getAttribute('data-percorso'); document.querySelectorAll('[data-percorso]').forEach(function (x) { x.classList.toggle('attivo', x === pc); }); renderAnteprima(); }
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') document.querySelectorAll('.fb-modal.aperto').forEach(function (m) { m.classList.remove('aperto'); }); });
  $('fb-nuovo-passo').addEventListener('click', function () { apriPasso(null); });
  $('fb-apri-storico').addEventListener('click', function () { $('fb-modal-storico').classList.add('aperto'); });
  $('fb-apri-dettagli').addEventListener('click', function () {
    if (sporco && !confirm('Hai modifiche non salvate nel modulo: salvando i dettagli andranno perse. Continuare?')) return;
    $('fb-modal-dettagli').classList.add('aperto');
  });
  document.querySelector('#fb-modal-dettagli form').addEventListener('submit', function () { sporco = false; });
  ['pagina', 'email'].forEach(function (k) {
    var b = $('fb-apri-' + k); if (!b) return;
    b.addEventListener('click', function () {
      if (sporco && !confirm('Hai modifiche non salvate nel modulo: salvando questa scheda andranno perse. Continuare?')) return;
      $('fb-modal-' + k).classList.add('aperto');
    });
    document.querySelector('#fb-modal-' + k + ' form').addEventListener('submit', function () { sporco = false; });
  });
  $('fb-salva').addEventListener('click', function () {
    sporco = false;
    $('fb-schema-json').value = JSON.stringify(S);
    $('fb-form-salva').submit();
  });
  window.addEventListener('beforeunload', function (ev) { if (sporco) { ev.preventDefault(); ev.returnValue = ''; } });

  renderEditor();
}

// Pacchetto R1: nomi usati dalle altre parti di questa sezione
export { clientEditor };
