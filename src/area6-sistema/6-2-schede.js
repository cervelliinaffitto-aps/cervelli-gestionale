// src/area6-sistema/6-2-schede.js
// Sezione 6.2 - Aspetto, Colori & Brand · schede apribili e numerate
// Pacchetto R1: parte staccata da 6-2-aspetto-brand.js, testo invariato.

// Pacchetto H-bis - SCHEDE APRIBILI E NUMERATE DA SOLE.
// Ogni «brand-card» del modulo diventa una scheda chiusa con il titolo cliccabile; il numero (1., 2., 3. …) segue
// l'ordine in pagina, quindi aggiungendo o spostando una scheda la numerazione si sistema da sola.
// Le schede aperte restano aperte dopo «Salva» (memoria della scheda del browser). Se un campo obbligatorio è vuoto
// in una scheda chiusa, la scheda si apre da sola per mostrarlo.
const SCRIPT_SCHEDE = `
  <style>
    #formBrand > .brand-card, .schede-62-extra > .brand-card { padding: 0; overflow: hidden; margin-bottom: 1rem; }
    #formBrand > .brand-card > .brand-card-title, .schede-62-extra > .brand-card > .brand-card-title { margin: 0; }
    .scheda-apri { all: unset; box-sizing: border-box; width: 100%; display: flex; align-items: center; gap: 0.6rem; padding: 1.15rem 1.5rem; cursor: pointer; color: inherit; font: inherit; }
    .scheda-apri:hover { background: rgba(255,255,255,0.03); }
    .scheda-apri:focus-visible { outline: 3px solid #60A5FA; outline-offset: -3px; border-radius: 14px; }
    .scheda-freccia { margin-left: auto; display: inline-flex; transition: transform .2s ease; opacity: .8; }
    .brand-card.aperta .scheda-freccia { transform: rotate(180deg); }
    .scheda-corpo { padding: 0.25rem 1.75rem 1.75rem; }
    .scheda-corpo[hidden] { display: none !important; }
    .scheda-icona { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; flex: 0 0 22px; }
    .scheda-icona-riga { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; font-size: 0.78rem; color: #a1a1aa; padding: 0.5rem 0.75rem; margin: 0 0 1rem; border: 1px dashed #2d3040; border-radius: 9px; }
    .scheda-icona-ant { display: inline-flex; width: 30px; height: 30px; align-items: center; justify-content: center; border-radius: 8px; background: rgba(255,255,255,0.05); }
    .scheda-icona-btn { background: #181922; border: 1px solid #2d3040; color: #e4e4e7; padding: 0.3rem 0.7rem; border-radius: 7px; font-size: 0.78rem; cursor: pointer; }
    .scheda-icona-riga label { display: inline-flex; align-items: center; gap: 0.35rem; }
    .scheda-icona-riga input[type=color] { width: 34px; height: 26px; padding: 0; border: 1px solid #2d3040; border-radius: 6px; background: none; cursor: pointer; }
    .scheda-icona-riga small { margin-left: auto; color: #71717a; }
    body.light-theme .scheda-icona-riga { border-color: #cbd5e1; color: #475569; }
    body.light-theme .scheda-icona-btn { background: #fff; border-color: #cbd5e1; color: #0f172a; }
    body.light-theme .scheda-icona-ant { background: #f1f5f9; }
    .schede-comandi { display: flex; gap: 0.5rem; justify-content: flex-end; margin: -1rem 0 1rem; }
    .schede-comandi button { background: transparent; border: 1px solid #33333a; color: inherit; border-radius: 8px; padding: 0.4rem 0.8rem; font-size: 0.82rem; cursor: pointer; }
    .schede-comandi button:focus-visible { outline: 3px solid #60A5FA; outline-offset: 2px; }
    @media (max-width: 768px) { .dx-riga, .soc-altro { grid-template-columns: 1fr !important; } }
  </style>
  <script>
    (function () {
      var form = document.getElementById('formBrand');
      if (!form) return;
      var CHIAVE = 'f62_schede_aperte';
      var aperte = [];
      try { aperte = JSON.parse(sessionStorage.getItem(CHIAVE) || '[]'); } catch (e) {}
      var hash = location.hash.slice(1);
      var extra = document.querySelector('.schede-62-extra');
      var figli = Array.prototype.slice.call(form.children).concat(extra ? Array.prototype.slice.call(extra.children) : []);
      var schede = figli.filter(function (el) { return el.classList.contains('brand-card'); });
      function imposta(s, ap) {
        s.corpo.hidden = !ap;
        s.btn.setAttribute('aria-expanded', ap ? 'true' : 'false');
        s.card.classList.toggle('aperta', ap);
      }
      function ricorda() {
        try { sessionStorage.setItem(CHIAVE, JSON.stringify(elenco.filter(function (s) { return !s.corpo.hidden; }).map(function (s) { return s.card.id; }))); } catch (e) {}
      }
      // Pacchetto I1-quater: icona colorata e modificabile per ogni scheda (stesso archivio delle Macro-Aree)
      var CONF = (window.SCHEDE_62_ICONE || []);
      function trova(k) { return CONF.find(function (x) { return x.k === k; }); }
      function htmlIcona(id, col) {
        var it = (typeof iconDb !== 'undefined' ? iconDb : []).find(function (x) { return x.id === id; });
        if (!it) return '';
        if (it.isEmoji && it.char) return '<span style="font-size:20px;line-height:1">' + it.char + '</span>';
        // Pacchetto I1-quinquies: l'SVG eredita sempre il colore scelto (lo span lo riceve; il tema chiaro non lo cambia più)
        return String(it.svg || '').replace('<svg ', '<svg width="22" height="22" aria-hidden="true" style="color:inherit" ');
      }
      window.disegnaIconaScheda = function (k) {
        var c = trova(k); if (!c) return;
        var ic = document.getElementById('scheda62_icona_' + k), co = document.getElementById('scheda62_colore_' + k);
        var id = ic ? ic.value : c.icona, col = co ? co.value : c.colore;
        document.querySelectorAll('[data-icona-scheda="' + k + '"]').forEach(function (el) { el.style.color = col; el.innerHTML = htmlIcona(id, col); });
      };
      function aggiungiIcona(card, btn, corpo) {
        var c = CONF.find(function (x) { return x.id === card.id; }); if (!c) return;
        // icona iniziale del titolo: un SVG oppure una emoji (🌗, 🔤 …) prima del testo
        var primo = btn.firstElementChild, vecchia = null;
        if (primo && (primo.tagName.toLowerCase() === 'svg' || (primo.tagName === 'SPAN' && !/[A-Za-zÀ-ú0-9]/.test(primo.textContent) && primo.textContent.trim().length <= 4))) vecchia = primo;
        var sp = document.createElement('span');
        sp.className = 'scheda-icona'; sp.setAttribute('data-icona-scheda', c.k); sp.setAttribute('aria-hidden', 'true');
        if (vecchia) vecchia.replaceWith(sp); else btn.insertBefore(sp, btn.firstChild);
        var riga = document.createElement('div');
        riga.className = 'scheda-icona-riga';
        riga.innerHTML = '<span class="scheda-icona-ant" data-icona-scheda="' + c.k + '" aria-hidden="true"></span>' +
          '<span>Icona di questa scheda</span>' +
          '<button type="button" class="scheda-icona-btn">Cambia icona</button>' +
          '<label>Colore <input type="color" id="scheda62_colore_' + c.k + '" name="scheda62_colore_' + c.k + '" form="formBrand" value="' + c.colore + '"></label>' +
          '<input type="hidden" id="scheda62_icona_' + c.k + '" name="scheda62_icona_' + c.k + '" form="formBrand" value="' + c.icona + '">' +
          '<small>Si salva con «Salva».</small>';
        riga.querySelector('button').addEventListener('click', function () { openIconPicker('scheda:' + c.k); });
        riga.querySelector('input[type=color]').addEventListener('input', function () { window.disegnaIconaScheda(c.k); });
        corpo.insertBefore(riga, corpo.firstChild);
        window.disegnaIconaScheda(c.k);
      }
      var elenco = schede.map(function (card, i) {
        var n = i + 1;
        if (!card.id) card.id = 'scheda-62-' + n;
        var t = card.querySelector('.brand-card-title');
        if (!t) return null;
        var spans = t.querySelectorAll('span');
        var lab = spans[spans.length - 1];
        if (lab) lab.textContent = n + '. ' + lab.textContent.replace(/^\\s*\\d+(\\.\\d+)?\\s*[.)]\\s*/, '');
        var corpo = document.createElement('div');
        corpo.className = 'scheda-corpo';
        corpo.id = card.id + '-corpo';
        while (t.nextSibling) corpo.appendChild(t.nextSibling);
        card.appendChild(corpo);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'scheda-apri';
        btn.setAttribute('aria-controls', corpo.id);
        while (t.firstChild) btn.appendChild(t.firstChild);
        aggiungiIcona(card, btn, corpo); // prima della freccia: sostituisce solo l'icona iniziale del titolo
        var fr = document.createElement('span');
        fr.className = 'scheda-freccia';
        fr.setAttribute('aria-hidden', 'true');
        fr.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
        btn.appendChild(fr);
        t.appendChild(btn);
        var s = { card: card, corpo: corpo, btn: btn };
        imposta(s, aperte.indexOf(card.id) >= 0 || hash === card.id || hash === corpo.id);
        btn.addEventListener('click', function () { imposta(s, corpo.hidden); ricorda(); });
        return s;
      }).filter(Boolean);
      CONF.forEach(function (c) { window.disegnaIconaScheda(c.k); }); // ora i titoli sono in pagina
      if (!elenco.length) return;
      var cmd = document.createElement('div');
      cmd.className = 'schede-comandi';
      cmd.innerHTML = '<button type="button" data-tutte="1">Apri tutte</button><button type="button" data-tutte="0">Chiudi tutte</button>';
      cmd.addEventListener('click', function (ev) {
        var b = ev.target.closest('button'); if (!b) return;
        elenco.forEach(function (s) { imposta(s, b.getAttribute('data-tutte') === '1'); });
        ricorda();
      });
      form.insertBefore(cmd, elenco[0].card);
      // Campo obbligatorio vuoto dentro una scheda chiusa: la apre prima che il browser lo segnali
      form.addEventListener('invalid', function (ev) {
        var s = elenco.find(function (x) { return x.card.contains(ev.target); });
        if (s && s.corpo.hidden) { imposta(s, true); ricorda(); }
      }, true);
      form.addEventListener('submit', ricorda);
      var bersaglio = elenco.find(function (s) { return s.card.id === hash; });
      if (bersaglio) bersaglio.card.scrollIntoView({ block: 'start' });
    })();
  </script>`;

export { SCRIPT_SCHEDE };
