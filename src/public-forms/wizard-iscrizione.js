// src/public-forms/wizard-iscrizione.js
// Modulo pubblico Iscrizione Socio & Laboratori (Sezione P.3 Bibbia)
// Percorso Maggiorenne (domanda firmata dal socio) o Minorenne (domanda firmata da chi esercita la responsabilità genitoriale).
// Tema chiaro/scuro con lo stesso interruttore del gestionale (preferenza salvata nel browser, nessun dato su D1).
import { salvaConsensiDaWizard } from '../area1-soci/1-4-registro-minori.js';

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function etaDa(dataIso) {
  if (!dataIso) return null;
  const n = new Date(dataIso);
  if (isNaN(n)) return null;
  const oggi = new Date();
  let e = oggi.getFullYear() - n.getFullYear();
  const m = oggi.getMonth() - n.getMonth();
  if (m < 0 || (m === 0 && oggi.getDate() < n.getDate())) e--;
  return e;
}

// Stile e interruttore tema condivisi da modulo, conferma ed errori
function testaPagina(titolo, settings) {
  const primario = settings.colore_primario || '#D98295';
  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(titolo)} - ${esc(settings.nome_aps || 'Cervelli in Affitto APS')}</title>
  <script>
    // Applica il tema prima del disegno della pagina, così non c'è il lampo scuro/chiaro
    if (localStorage.getItem('gestionale_theme') === 'light') document.documentElement.classList.add('light-theme');
  </script>
  <style>
    :root {
      --primary: ${primario};
      --bg: #121214; --bg-head: #09090b; --card: #1a1a1e; --field: #121214;
      --text: #f4f4f5; --muted: #a1a1aa; --border: #27272a; --btn2: #27272a; --btn2-text: #fff;
      --green: #22c55e; --red: #ef4444; --shadow: 0 8px 24px rgba(0,0,0,0.4);
    }
    html.light-theme {
      --bg: #f8fafc; --bg-head: #ffffff; --card: #ffffff; --field: #ffffff;
      --text: #0f172a; --muted: #475569; --border: #e2e8f0; --btn2: #f1f5f9; --btn2-text: #334155;
      --shadow: 0 4px 16px rgba(15,23,42,0.08);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { background: var(--bg); color: var(--text); min-height: 100vh; display: flex; flex-direction: column; transition: background .2s, color .2s; }
    header { background: var(--bg-head); border-bottom: 1px solid var(--border); padding: 1rem 3.5rem; position: relative; text-align: center; }
    header .logo { height: 46px; width: auto; display: block; margin: 0 auto .4rem; }
    header h1 { font-size: 1.2rem; color: var(--primary); text-transform: uppercase; letter-spacing: 1px; }
    header p { font-size: .85rem; color: var(--muted); margin-top: .25rem; }
    .theme-btn { position: absolute; top: 1rem; right: 1rem; width: 38px; height: 38px; border-radius: 50%; border: 1px solid var(--border); background: var(--card); color: var(--text); cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 1.05rem; padding: 0; }
    .theme-btn:hover { border-color: var(--primary); }
    .theme-btn .sun { display: none; } .theme-btn .moon { display: inline; }
    html.light-theme .theme-btn .sun { display: inline; } html.light-theme .theme-btn .moon { display: none; }
    main { flex: 1; max-width: 680px; width: 100%; margin: 1.5rem auto; padding: 0 1rem; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 1.75rem; box-shadow: var(--shadow); }
    h2 { font-size: 1.2rem; margin-bottom: .5rem; color: var(--text); }
    p.desc { font-size: .85rem; color: var(--muted); margin-bottom: 1.25rem; line-height: 1.45; }
    .form-group { margin-bottom: 1rem; }
    label { display: block; font-size: .85rem; font-weight: 500; margin-bottom: .35rem; color: var(--text); }
    input, select, textarea { width: 100%; padding: .75rem; border-radius: 6px; border: 1px solid var(--border); background: var(--field); color: var(--text); font-size: .95rem; }
    input:focus, select:focus, textarea:focus { outline: none; border-color: var(--primary); }
    input[readonly] { opacity: .8; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    @media (max-width: 560px) { .grid-2 { grid-template-columns: 1fr; gap: 0; } .card { padding: 1.25rem; } }
    .btn-row { display: flex; justify-content: space-between; margin-top: 1.75rem; gap: 1rem; }
    button { padding: .75rem 1.25rem; border-radius: 6px; border: none; font-weight: 600; cursor: pointer; font-size: .9rem; }
    .btn-prev { background: var(--btn2); color: var(--btn2-text); border: 1px solid var(--border); }
    .btn-next { background: var(--primary); color: #fff; margin-left: auto; }
    .btn-submit { background: var(--green); color: #fff; margin-left: auto; }
    .btn-link { display: inline-block; background: var(--primary); color: #fff; text-decoration: none; padding: .75rem 1.5rem; border-radius: 6px; font-weight: 600; }
    footer { text-align: center; padding: 1.5rem; color: var(--muted); font-size: .75rem; border-top: 1px solid var(--border); }
  </style>
</head>`;
}

function intestazione(settings, sottotitolo) {
  const logo = settings.logo_url ? `<img class="logo" src="${esc(settings.logo_url)}" alt="">` : '';
  return `
  <header>
    <button type="button" class="theme-btn" onclick="cambiaTema()" title="Tema chiaro / scuro" aria-label="Cambia tema chiaro o scuro"><span class="sun">☀️</span><span class="moon">🌙</span></button>
    ${logo}
    <h1>${esc(settings.nome_aps || 'Cervelli in Affitto APS')}</h1>
    <p>${esc(sottotitolo)}</p>
  </header>`;
}

function piede(settings) {
  return `
  <footer>&copy; ${new Date().getFullYear()} ${esc(settings.nome_aps || 'Cervelli in Affitto APS')} &bull; Affiliata UILT${settings.email_contatto ? ` &bull; ${esc(settings.email_contatto)}` : ''}</footer>
  <script>
    function cambiaTema() {
      var chiaro = document.documentElement.classList.toggle('light-theme');
      localStorage.setItem('gestionale_theme', chiaro ? 'light' : 'dark');
    }
  </script>`;
}

function paginaMessaggio(settings, titolo, icona, colore, testoHtml, status = 200) {
  return new Response(`${testaPagina(titolo, settings)}
<body>
  ${intestazione(settings, 'Modulo Ufficiale Iscrizione Socio & Laboratori')}
  <main>
    <div class="card" style="text-align:center;">
      <div style="font-size:3rem;color:${colore};margin-bottom:.75rem;">${icona}</div>
      <h2 style="color:${colore};">${esc(titolo)}</h2>
      <p class="desc" style="margin:1rem 0 1.5rem;">${testoHtml}</p>
      <a class="btn-link" href="/iscrizione">${status === 200 ? 'Torna alla Pagina Principale' : '&larr; Torna al modulo'}</a>
    </div>
  </main>
  ${piede(settings)}
</body>
</html>`, { status, headers: { 'Content-Type': 'text/html; charset=UTF-8' } });
}

export function renderWizardIscrizione(corsoDefault, settings = {}) {
  const nomeCorso = corsoDefault && corsoDefault.titolo
    ? `${corsoDefault.titolo}${corsoDefault.fascia_eta ? ' (' + corsoDefault.fascia_eta + ')' : ''}`
    : (corsoDefault && corsoDefault.nome) || 'Laboratorio Teatrale';
  const nomeAps = settings.nome_aps || 'Cervelli in Affitto APS';

  return `${testaPagina('Iscrizione', settings)}
<body>
  <style>
    .step-indicator { display: flex; justify-content: space-between; margin-bottom: 2rem; position: relative; }
    .step-indicator::before { content: ''; position: absolute; top: 14px; left: 0; right: 0; height: 2px; background: var(--border); z-index: 1; }
    .step-dot { position: relative; z-index: 2; width: 30px; height: 30px; border-radius: 50%; background: var(--card); border: 2px solid var(--border); display: flex; align-items: center; justify-content: center; font-size: .8rem; font-weight: bold; color: var(--muted); }
    .step-dot.active { border-color: var(--primary); background: var(--primary); color: #fff; }
    .step-dot.completed { border-color: var(--green); background: var(--green); color: #fff; }
    .step-dot.saltato { display: none; }
    .step-pane { display: none; }
    .step-pane.active { display: block; animation: fadeIn .2s ease-in-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
    .scelta { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: .5rem; }
    @media (max-width: 560px) { .scelta { grid-template-columns: 1fr; } }
    .scelta label { border: 2px solid var(--border); border-radius: 10px; padding: 1.1rem; cursor: pointer; margin: 0; background: var(--field); }
    .scelta label:hover { border-color: var(--primary); }
    .scelta input { display: none; }
    .scelta label:has(input:checked) { border-color: var(--primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 25%, transparent); }
    .scelta b { display: block; font-size: 1rem; margin-bottom: .3rem; }
    .scelta small { color: var(--muted); font-size: .8rem; line-height: 1.35; display: block; }
    .checkbox-item { display: flex; gap: .6rem; align-items: flex-start; margin-bottom: .75rem; }
    .checkbox-item input { width: auto; margin-top: .25rem; accent-color: var(--primary); }
    .checkbox-item span { font-size: .82rem; color: var(--muted); line-height: 1.35; }
    .solo-minore { }
  </style>
  ${intestazione(settings, 'Modulo Ufficiale Iscrizione Socio & Laboratori')}
  <main>
    <div class="card">
      <div class="step-indicator">
        <div class="step-dot active" id="dot-1">1</div>
        <div class="step-dot" id="dot-2">2</div>
        <div class="step-dot" id="dot-3">3</div>
        <div class="step-dot" id="dot-4">4</div>
        <div class="step-dot" id="dot-5">5</div>
        <div class="step-dot" id="dot-6">6</div>
      </div>
      <form id="wizardForm" method="POST" action="/iscrizione">
        <input type="hidden" name="corso_id" value="${esc(corsoDefault && corsoDefault.id ? corsoDefault.id : 1)}">

        <!-- STEP 1: Chi si iscrive -->
        <div class="step-pane active" id="step-1">
          <h2>1. Chi presenta la domanda?</h2>
          <p class="desc">La domanda di ammissione a socio di ${esc(nomeAps)} viene esaminata dal Consiglio Direttivo. Per un minorenne la domanda è presentata da chi esercita la responsabilità genitoriale.</p>
          <div class="scelta">
            <label><input type="radio" name="percorso" value="maggiorenne" required onchange="impostaPercorso()"><b>🎭 Mi iscrivo io</b><small>Ho compiuto 18 anni e chiedo l'ammissione a socio.</small></label>
            <label><input type="radio" name="percorso" value="minorenne" required onchange="impostaPercorso()"><b>🧒 Iscrivo un minorenne</b><small>Sono il genitore o il tutore legale e presento la domanda per lui o per lei.</small></label>
          </div>
          <div class="btn-row"><button type="button" class="btn-next" onclick="nextStep(1)">Avanti &rarr;</button></div>
        </div>

        <!-- STEP 2: Dati del socio -->
        <div class="step-pane" id="step-2">
          <h2 id="titolo-socio">2. Dati del Socio</h2>
          <p class="desc" id="desc-socio">Dati anagrafici di chi chiede l'ammissione.</p>
          <div class="grid-2">
            <div class="form-group"><label>Nome *</label><input type="text" name="nome_minore" required placeholder="es. Marco"></div>
            <div class="form-group"><label>Cognome *</label><input type="text" name="cognome_minore" required placeholder="es. Rossi"></div>
          </div>
          <div class="grid-2">
            <div class="form-group"><label>Codice Fiscale *</label><input type="text" name="cf_minore" required placeholder="16 caratteri" minlength="16" maxlength="16" style="text-transform:uppercase"></div>
            <div class="form-group"><label>Data di Nascita *</label><input type="date" name="data_nascita_minore" required></div>
          </div>
          <div class="form-group"><label>Luogo di Nascita *</label><input type="text" name="luogo_nascita_minore" required placeholder="Comune o Stato estero"></div>
          <div id="contatti-adulto">
            <div class="grid-2">
              <div class="form-group"><label>Cellulare *</label><input type="tel" name="telefono_socio" data-req-adulto placeholder="es. 3331234567"></div>
              <div class="form-group"><label>Email *</label><input type="email" name="email_socio" data-req-adulto placeholder="indirizzo@email.it"></div>
            </div>
            <div class="form-group"><label>Indirizzo di Residenza Completo *</label><input type="text" name="indirizzo_socio" data-req-adulto placeholder="Via, Civico, CAP, Città"></div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn-prev" onclick="prevStep(2)">&larr; Indietro</button>
            <button type="button" class="btn-next" onclick="nextStep(2)">Avanti &rarr;</button>
          </div>
        </div>

        <!-- STEP 3: Genitore/Tutore (solo minorenni) -->
        <div class="step-pane" id="step-3">
          <h2>3. Dati del Genitore / Tutore Legale</h2>
          <p class="desc">Chi esercita la responsabilità genitoriale firma la domanda, l'informativa privacy e la liberatoria immagini per il minore.</p>
          <div class="grid-2">
            <div class="form-group"><label>Nome Genitore *</label><input type="text" name="nome_tutore" data-req-minore></div>
            <div class="form-group"><label>Cognome Genitore *</label><input type="text" name="cognome_tutore" data-req-minore></div>
          </div>
          <div class="grid-2">
            <div class="form-group"><label>Codice Fiscale Genitore *</label><input type="text" name="cf_tutore" data-req-minore minlength="16" maxlength="16" style="text-transform:uppercase"></div>
            <div class="form-group"><label>Cellulare per Comunicazioni *</label><input type="tel" name="telefono_tutore" data-req-minore placeholder="es. 3331234567"></div>
          </div>
          <div class="form-group"><label>Email per Conferma e Ricevute *</label><input type="email" name="email_tutore" data-req-minore placeholder="indirizzo@email.it"></div>
          <div class="form-group"><label>Indirizzo di Residenza Completo *</label><input type="text" name="indirizzo_tutore" data-req-minore placeholder="Via, Civico, CAP, Città"></div>
          <div class="btn-row">
            <button type="button" class="btn-prev" onclick="prevStep(3)">&larr; Indietro</button>
            <button type="button" class="btn-next" onclick="nextStep(3)">Avanti &rarr;</button>
          </div>
        </div>

        <!-- STEP 4: Laboratorio & pagamento -->
        <div class="step-pane" id="step-4">
          <h2>4. Laboratorio e Quota Sociale</h2>
          <p class="desc">La quota associativa si versa dopo l'accettazione della domanda da parte del Consiglio Direttivo.</p>
          <div class="form-group">
            <label>Cosa desideri?</label>
            <select name="iscrizione_corso">
              <option value="si">Ammissione a socio + iscrizione a: ${esc(nomeCorso)}</option>
              <option value="no">Solo ammissione a socio</option>
            </select>
          </div>
          <div class="grid-2">
            <div class="form-group"><label>Tesseramento & Assicurazione UILT</label><input type="text" readonly value="Inclusa con l'ammissione"></div>
            <div class="form-group">
              <label>Modalità di Pagamento Preferita</label>
              <select name="metodo_pagamento">
                <option value="bonifico">Bonifico Bancario</option>
                <option value="satispay">Satispay</option>
                <option value="contanti">Contanti in Sede</option>
              </select>
            </div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn-prev" onclick="prevStep(4)">&larr; Indietro</button>
            <button type="button" class="btn-next" onclick="nextStep(4)">Avanti &rarr;</button>
          </div>
        </div>

        <!-- STEP 5: Deleghe e note -->
        <div class="step-pane" id="step-5">
          <h2>5. <span class="solo-minore">Deleghe Ritiro &amp; </span>Note</h2>
          <div class="solo-minore">
            <p class="desc">Eventuale persona maggiorenne autorizzata a ritirare il minore al termine della lezione.</p>
            <div class="grid-2">
              <div class="form-group"><label>Nome e Cognome Delegato</label><input type="text" name="delegato_nome" placeholder="es. Maria Bianchi"></div>
              <div class="form-group"><label>Telefono Delegato</label><input type="tel" name="delegato_tel" placeholder="Cellulare delegato"></div>
            </div>
          </div>
          <div class="form-group"><label>Note Utili (allergie o necessità particolari)</label><textarea name="note" rows="2" placeholder="Nessuna nota"></textarea></div>
          <div class="btn-row">
            <button type="button" class="btn-prev" onclick="prevStep(5)">&larr; Indietro</button>
            <button type="button" class="btn-next" onclick="nextStep(5)">Avanti &rarr;</button>
          </div>
        </div>

        <!-- STEP 6: Consensi e invio -->
        <div class="step-pane" id="step-6">
          <h2>6. Consensi &amp; Invio Domanda</h2>
          <p class="desc" id="desc-consensi">Conferma i consensi obbligatori per il tesseramento.</p>
          <div class="checkbox-item">
            <input type="checkbox" name="consenso_statuto" required id="c1">
            <span id="testo-statuto">Dichiaro di aver preso visione dello Statuto Sociale dell'APS e chiedo l'ammissione a socio. *</span>
          </div>
          <div class="checkbox-item">
            <input type="checkbox" name="consenso_privacy" required id="c2">
            <span>Ho letto l'Informativa Privacy (Reg. UE 2016/679 - GDPR) e acconsento al trattamento dei dati per la gestione associativa e il tesseramento UILT. *</span>
          </div>
          <div class="checkbox-item">
            <input type="checkbox" name="consenso_foto" id="c3">
            <span>Autorizzo l'uso di foto e riprese video durante saggi e laboratori, a scopi esclusivamente istituzionali e promozionali dell'APS (facoltativo).</span>
          </div>
          <div class="btn-row">
            <button type="button" class="btn-prev" onclick="prevStep(6)">&larr; Indietro</button>
            <button type="submit" class="btn-submit">Invia Domanda Ufficiale &check;</button>
          </div>
        </div>
      </form>
    </div>
  </main>
  ${piede(settings)}

  <script>
    var minorenne = false;
    function percorsoScelto() { var r = document.querySelector('input[name="percorso"]:checked'); return r ? r.value : ''; }
    function impostaPercorso() {
      minorenne = percorsoScelto() === 'minorenne';
      document.getElementById('titolo-socio').textContent = minorenne ? '2. Dati del Minore' : '2. I tuoi dati';
      document.getElementById('desc-socio').textContent = minorenne ? 'Dati anagrafici del minore che parteciperà alle attività.' : 'Dati anagrafici di chi chiede l\\'ammissione a socio.';
      document.getElementById('contatti-adulto').style.display = minorenne ? 'none' : '';
      document.getElementById('dot-3').classList.toggle('saltato', !minorenne);
      document.querySelectorAll('.solo-minore').forEach(function (el) { el.style.display = minorenne ? '' : 'none'; });
      document.querySelectorAll('[data-req-adulto]').forEach(function (el) { el.required = !minorenne; });
      document.querySelectorAll('[data-req-minore]').forEach(function (el) { el.required = minorenne; });
      document.getElementById('testo-statuto').textContent = minorenne
        ? 'In qualità di genitore / tutore legale dichiaro di aver preso visione dello Statuto Sociale dell\\'APS e chiedo l\\'ammissione del minore a socio. *'
        : 'Dichiaro di aver preso visione dello Statuto Sociale dell\\'APS e chiedo l\\'ammissione a socio. *';
      document.getElementById('desc-consensi').textContent = minorenne
        ? 'I consensi sono espressi dal genitore / tutore legale per conto del minore.'
        : 'Conferma i consensi obbligatori per il tesseramento.';
    }
    function eta(v) {
      var n = new Date(v); if (isNaN(n)) return null;
      var o = new Date(); var e = o.getFullYear() - n.getFullYear(); var m = o.getMonth() - n.getMonth();
      if (m < 0 || (m === 0 && o.getDate() < n.getDate())) e--; return e;
    }
    function vai(da, a) {
      document.getElementById('step-' + da).classList.remove('active');
      document.getElementById('step-' + a).classList.add('active');
      for (var i = 1; i <= 6; i++) {
        var d = document.getElementById('dot-' + i);
        d.classList.toggle('active', i === a);
        d.classList.toggle('completed', i < a);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    function nextStep(current) {
      var pane = document.getElementById('step-' + current);
      if (current === 1 && !percorsoScelto()) { alert('Scegli chi presenta la domanda.'); return; }
      var campi = pane.querySelectorAll('input[required], select[required]');
      for (var i = 0; i < campi.length; i++) {
        if (campi[i].type !== 'radio' && !campi[i].checkValidity()) { campi[i].reportValidity(); return; }
      }
      if (current === 2) {
        var e = eta(pane.querySelector('[name="data_nascita_minore"]').value);
        if (e !== null && minorenne && e >= 18) { alert('La data di nascita indica una persona maggiorenne: torna indietro e scegli "Mi iscrivo io".'); return; }
        if (e !== null && !minorenne && e < 18) { alert('Per un minorenne la domanda va presentata dal genitore o tutore: torna indietro e scegli "Iscrivo un minorenne".'); return; }
      }
      var next = current + 1;
      if (next === 3 && !minorenne) next = 4;
      vai(current, next);
    }
    function prevStep(current) {
      var prev = current - 1;
      if (prev === 3 && !minorenne) prev = 2;
      vai(current, prev);
    }
  </script>
</body>
</html>`;
}

// Elaborazione POST sul database Cloudflare D1
export async function handleIscrizionePost(request, env, settings = {}) {
  try {
    const f = await request.formData();
    const g = (k) => (f.get(k) || '').toString().trim();
    const minorenne = g('percorso') === 'minorenne';

    const nome = g('nome_minore');
    const cognome = g('cognome_minore');
    const cf = g('cf_minore').toUpperCase();
    const dataNascita = g('data_nascita_minore');
    const luogoNascita = g('luogo_nascita_minore');
    const note = g('note');
    const corsoId = parseInt(g('corso_id') || '1', 10);

    const nomeTutore = g('nome_tutore');
    const cognomeTutore = g('cognome_tutore');
    const cfTutore = g('cf_tutore').toUpperCase();
    const telefonoTutore = g('telefono_tutore');
    const emailTutore = g('email_tutore').toLowerCase();
    const indirizzoTutore = g('indirizzo_tutore');

    const email = minorenne ? emailTutore : g('email_socio').toLowerCase();
    const telefono = minorenne ? telefonoTutore : g('telefono_socio');
    const indirizzo = minorenne ? indirizzoTutore : g('indirizzo_socio');

    // Controlli lato server (il browser si può aggirare)
    const errori = [];
    if (!nome || !cognome || !dataNascita || !luogoNascita) errori.push('dati anagrafici incompleti');
    if (cf.length !== 16) errori.push('codice fiscale del socio non valido (servono 16 caratteri)');
    if (!email || !telefono) errori.push('email e cellulare sono obbligatori');
    if (minorenne && (!nomeTutore || !cognomeTutore || cfTutore.length !== 16)) errori.push('dati del genitore / tutore incompleti');
    if (!f.get('consenso_statuto') || !f.get('consenso_privacy')) errori.push('mancano i consensi obbligatori (Statuto e Privacy)');
    const eta = etaDa(dataNascita);
    if (eta !== null && minorenne && eta >= 18) errori.push('la data di nascita indica una persona maggiorenne');
    if (eta !== null && !minorenne && eta < 18) errori.push('per un minorenne la domanda va presentata dal genitore o tutore');
    if (errori.length) {
      return paginaMessaggio(settings, 'Domanda non inviata', '⚠️', '#f59e0b',
        `Controlla questi punti e riprova: <br><strong>${errori.map(esc).join('<br>')}</strong>`, 400);
    }

    // 1. Tutore (solo minorenni): recupero se già presente, altrimenti inserimento
    let tutoreId = null;
    if (minorenne) {
      const esistente = await env.DB.prepare('SELECT id FROM tutori WHERE codice_fiscale = ?').bind(cfTutore).first();
      if (esistente) {
        tutoreId = esistente.id;
      } else {
        const r = await env.DB.prepare(
          'INSERT INTO tutori (nome, cognome, codice_fiscale, email, telefono, indirizzo_residenza) VALUES (?, ?, ?, ?, ?, ?)'
        ).bind(nomeTutore, cognomeTutore, cfTutore, emailTutore, telefonoTutore, indirizzoTutore).run();
        tutoreId = r.meta.last_row_id;
      }
    }

    // 2. Socio in attesa di delibera (stato_richiesta è il campo letto dal gestionale)
    let socioId;
    let giaPresente = false;
    const socioEsistente = await env.DB.prepare('SELECT id FROM soci WHERE codice_fiscale = ?').bind(cf).first();
    if (socioEsistente) {
      socioId = socioEsistente.id;
      giaPresente = true;
    } else {
      const tipo = minorenne ? 'minore' : 'ordinario';
      const noteSocio = [note, indirizzo && !minorenne ? `Residenza: ${indirizzo}` : ''].filter(Boolean).join(' · ');
      let r;
      try {
        r = await env.DB.prepare(`
          INSERT INTO soci (tipo_socio, stato_richiesta, stato_ammissione, nome, cognome, codice_fiscale, data_nascita, luogo_nascita, email, telefono, tutore_id, note_interne)
          VALUES (?, 'in_attesa', 'in_attesa', ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(tipo, nome, cognome, cf, dataNascita, luogoNascita, email, telefono, tutoreId, noteSocio).run();
      } catch (_) {
        // Se in D1 la colonna stato_ammissione non esiste, inserisce senza
        r = await env.DB.prepare(`
          INSERT INTO soci (tipo_socio, stato_richiesta, nome, cognome, codice_fiscale, data_nascita, luogo_nascita, email, telefono, tutore_id, note_interne)
          VALUES (?, 'in_attesa', ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(tipo, nome, cognome, cf, dataNascita, luogoNascita, email, telefono, tutoreId, noteSocio).run();
      }
      socioId = r.meta.last_row_id;
      // Indirizzo di residenza del socio maggiorenne, se la colonna esiste
      if (!minorenne && indirizzo) {
        try { await env.DB.prepare('UPDATE soci SET indirizzo_residenza = ? WHERE id = ?').bind(indirizzo, socioId).run(); } catch (_) {}
      }
    }

    // 3. Iscrizione al laboratorio (facoltativa)
    if (g('iscrizione_corso') !== 'no') {
      try {
        await env.DB.prepare("INSERT INTO iscrizioni_corsi (socio_id, corso_id, stato_pagamento, note) VALUES (?, ?, 'in_attesa', ?)")
          .bind(socioId, corsoId, note).run();
      } catch (err) { console.error('Iscrizione corso non salvata:', err); }
    }

    // 4. Delega al ritiro (solo minorenni)
    if (minorenne && g('delegato_nome')) {
      try {
        await env.DB.prepare("INSERT INTO deleghe_ritiro (socio_id, nome_delegato, telefono_delegato, grado_parentela) VALUES (?, ?, ?, 'Delegato')")
          .bind(socioId, g('delegato_nome'), g('delegato_tel')).run();
      } catch (err) { console.error('Delega non salvata:', err); }
    }

    // 5. Consensi (letti da 1.2 Libro Soci e 1.4 Registro Minori)
    await salvaConsensiDaWizard(env, socioId, f);

    const chi = `<strong>${esc(nome)} ${esc(cognome)}</strong>`;
    const testo = giaPresente
      ? `Risulta già una domanda o un socio con il codice fiscale di ${chi}. Abbiamo aggiornato i consensi e registrato la nuova richiesta: il Consiglio Direttivo ti contatterà se servono chiarimenti.`
      : `La domanda di ammissione a socio per ${chi} è stata ricevuta e sarà esaminata dal Consiglio Direttivo di ${esc(settings.nome_aps || 'Cervelli in Affitto APS')}. Dopo la delibera ti contatteremo ai recapiti indicati (<strong>${esc(email)}</strong>).`;
    return paginaMessaggio(settings, 'Domanda inviata con successo!', '✓', '#22c55e', testo);
  } catch (err) {
    console.error('Errore iscrizione pubblica:', err);
    return paginaMessaggio(settings, 'Si è verificato un problema', '⚠️', '#ef4444',
      'Non è stato possibile salvare la domanda. Riprova tra qualche minuto o scrivici' + (settings.email_contatto ? ` a <strong>${esc(settings.email_contatto)}</strong>` : '') + '.', 500);
  }
}
