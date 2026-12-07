// src/public-forms/modulo-pubblico.js
// Motore delle pagine pubbliche dei moduli creati con il Form Builder 5.1.
// - Grafica condivisa (stessa del wizard di iscrizione, tema chiaro/scuro senza D1)
// - renderFormSchema: disegna qualsiasi modulo a passi partendo dal suo schema
// - /modulo/<codice>: moduli liberi pubblicati, risposte salvate in moduli_risposte
import { caricaModulo, etichetteCampi, valoreLeggibile } from '../area5-builder/5-1-form-builder.js';
import { notificaInvio } from '../shared/notifiche-email.js';

export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
export const conNomeAps = (t, settings) => String(t || '').split('{nome_aps}').join(settings.nome_aps || 'Cervelli in Affitto APS');

export function testaPagina(titolo, settings) {
  const primario = settings.colore_primario || '#D98295';
  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex">
  <title>${esc(titolo)} - ${esc(settings.nome_aps || 'Cervelli in Affitto APS')}</title>
  <script>
    if (localStorage.getItem('gestionale_theme') === 'light') document.documentElement.classList.add('light-theme');
  </script>
  <style>
    :root {
      --primary: ${primario};
      --bg: #121214; --bg-head: #09090b; --card: #1a1a1e; --field: #121214;
      --text: #f4f4f5; --muted: #a1a1aa; --border: #27272a; --btn2: #27272a; --btn2-text: #fff;
      --green: #16a34a; --red: #ef4444; --shadow: 0 8px 24px rgba(0,0,0,0.4);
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
    input, select, textarea { width: 100%; padding: .75rem; border-radius: 6px; border: 1px solid var(--border); background: var(--field); color: var(--text); font-size: 1rem; }
    input:focus, select:focus, textarea:focus { outline: none; border-color: var(--primary); }
    .aiuto { font-size: .75rem; color: var(--muted); margin-top: .3rem; line-height: 1.35; }
    .btn-row { display: flex; justify-content: space-between; margin-top: 1.75rem; gap: 1rem; }
    button { padding: .75rem 1.25rem; border-radius: 6px; border: none; font-weight: 600; cursor: pointer; font-size: .95rem; }
    .btn-prev { background: var(--btn2); color: var(--btn2-text); border: 1px solid var(--border); }
    .btn-next { background: var(--primary); color: #fff; margin-left: auto; }
    .btn-submit { background: var(--green); color: #fff; margin-left: auto; }
    .btn-link { display: inline-block; background: var(--primary); color: #fff; text-decoration: none; padding: .75rem 1.5rem; border-radius: 6px; font-weight: 600; }
    footer { text-align: center; padding: 1.5rem; color: var(--muted); font-size: .75rem; border-top: 1px solid var(--border); }
  </style>
</head>`;
}

export function intestazione(settings, sottotitolo) {
  const logo = settings.logo_url ? `<img class="logo" src="${esc(settings.logo_url)}" alt="">` : '';
  return `
  <header>
    <button type="button" class="theme-btn" onclick="cambiaTema()" title="Tema chiaro / scuro" aria-label="Cambia tema chiaro o scuro"><span class="sun">☀️</span><span class="moon">🌙</span></button>
    ${logo}
    <h1>${esc(settings.nome_aps || 'Cervelli in Affitto APS')}</h1>
    <p>${esc(sottotitolo)}</p>
  </header>`;
}

export function piede(settings) {
  return `
  <footer>&copy; ${new Date().getFullYear()} ${esc(settings.nome_aps || 'Cervelli in Affitto APS')} &bull; Affiliata UILT${settings.email_contatto ? ` &bull; ${esc(settings.email_contatto)}` : ''}</footer>
  <script>
    function cambiaTema() {
      var chiaro = document.documentElement.classList.toggle('light-theme');
      localStorage.setItem('gestionale_theme', chiaro ? 'light' : 'dark');
    }
  </script>`;
}

export function paginaMessaggio(settings, titolo, icona, colore, testoHtml, status = 200, opz = {}) {
  const link = opz.link || '/iscrizione';
  const etichetta = opz.etichettaLink || (status === 200 ? 'Torna alla Pagina Principale' : '← Torna al modulo');
  return new Response(`${testaPagina(titolo, settings)}
<body>
  ${intestazione(settings, opz.sottotitolo || 'Modulo Ufficiale Iscrizione Socio & Laboratori')}
  <main>
    <div class="card" style="text-align:center;">
      <div style="font-size:3rem;color:${colore};margin-bottom:.75rem;">${icona}</div>
      <h2 style="color:${colore};">${esc(titolo)}</h2>
      <p class="desc" style="margin:1rem 0 1.5rem;">${testoHtml}</p>
      ${opz.senzaLink ? '' : `<a class="btn-link" href="${esc(link)}"${status !== 200 ? ' onclick="if (history.length > 1) { history.back(); return false; }"' : ''}>${esc(etichetta)}</a>`}
    </div>
  </main>
  ${piede(settings)}
</body>
</html>`, { status, headers: { 'Content-Type': 'text/html; charset=UTF-8' } });
}

// ---------------------------------------------------------------------------
// Disegno di un campo e di un intero modulo a passi
// ---------------------------------------------------------------------------
function attrVis(v) { return v && v !== 'sempre' ? ` data-vis="${v}"` : ''; }
function attrTesti(o, chiave, chiaveMin, settings) {
  return o[chiaveMin] ? ` data-t-adulto="${esc(conNomeAps(o[chiave], settings))}" data-t-minore="${esc(conNomeAps(o[chiaveMin], settings))}"` : '';
}

function renderCampo(c, settings) {
  const n = esc(c.chiave);
  const req = c.obbligatorio ? ' data-req="1"' : '';
  const stella = c.obbligatorio ? ' *' : '';
  const ph = c.placeholder ? ` placeholder="${esc(c.placeholder)}"` : '';
  const aiuto = c.aiuto ? `<div class="aiuto">${esc(conNomeAps(c.aiuto, settings))}</div>` : '';
  const et = esc(conNomeAps(c.etichetta, settings));
  const pieno = c.larghezza === 'piena' || ['conferma', 'info', 'scelta_singola', 'scelta_multipla', 'testo_lungo'].includes(c.tipo);
  const cls = `form-group${pieno ? ' full' : ''}`;
  const id = 'f_' + n;
  const etSpan = `<span${attrTesti(c, 'etichetta', 'etichettaMinore', settings)}>${et}</span>`;
  let corpo;
  if (c.tipo === 'info') {
    corpo = `<p class="desc" style="margin:0;">${etSpan}</p>`;
  } else if (c.tipo === 'conferma') {
    corpo = `<label class="checkbox-item"><input type="checkbox" name="${n}" value="1"${req}><span>${etSpan}${stella}</span></label>${aiuto}`;
  } else if (c.tipo === 'scelta_singola') {
    corpo = `<label>${etSpan}${stella}</label><div class="scelta">${(c.opzioni || []).map(o => `<label><input type="radio" name="${n}" value="${esc(o.valore)}"${req}><b>${esc(o.etichetta)}</b>${o.descrizione ? `<small>${esc(o.descrizione)}</small>` : ''}</label>`).join('')}</div>${aiuto}`;
  } else if (c.tipo === 'scelta_multipla') {
    corpo = `<label>${etSpan}${stella}</label><div class="multi"${c.obbligatorio ? ' data-req-multi="1"' : ''}>${(c.opzioni || []).map(o => `<label class="checkbox-item"><input type="checkbox" name="${n}" value="${esc(o.valore)}"><span>${esc(o.etichetta)}</span></label>`).join('')}</div>${aiuto}`;
  } else if (c.tipo === 'scelta') {
    corpo = `<label for="${id}">${etSpan}${stella}</label><select id="${id}" name="${n}"${req}>${c.obbligatorio ? '<option value="">— Seleziona —</option>' : ''}${(c.opzioni || []).map(o => `<option value="${esc(o.valore)}">${esc(o.etichetta)}</option>`).join('')}</select>${aiuto}`;
  } else if (c.tipo === 'testo_lungo') {
    corpo = `<label for="${id}">${etSpan}${stella}</label><textarea id="${id}" name="${n}" rows="3" maxlength="2000"${ph}${req}></textarea>${aiuto}`;
  } else {
    const tipi = { email: 'email', telefono: 'tel', data: 'date', numero: 'number' };
    const extra = c.chiave.startsWith('cf_') ? ' minlength="16" maxlength="16" style="text-transform:uppercase" autocomplete="off"' : ' maxlength="300"';
    const auto = { email: ' autocomplete="email"', telefono: ' autocomplete="tel" inputmode="tel"', numero: ' inputmode="decimal" step="any"' }[c.tipo] || '';
    corpo = `<label for="${id}">${etSpan}${stella}</label><input id="${id}" type="${tipi[c.tipo] || 'text'}" name="${n}"${extra}${auto}${ph}${req}>${aiuto}`;
  }
  return `<div class="${cls}"${attrVis(c.visibile)}>${corpo}</div>`;
}

// opz: { action, sottotitolo, titoloPagina, hidden: {k:v}, testoInvio }
export function renderFormSchema(schema, settings, opz = {}) {
  const passi = schema.passi || [];
  const hidden = Object.entries(opz.hidden || {}).map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`).join('');
  const panes = passi.map((p, i) => {
    const desc = conNomeAps(p.descrizione, settings);
    return `
        <div class="step-pane${i === 0 ? ' active' : ''}" data-step${attrVis(p.visibile)}>
          <h2><span class="num"></span><span${attrTesti(p, 'titolo', 'titoloMinore', settings)}>${esc(conNomeAps(p.titolo, settings))}</span></h2>
          ${desc || p.descrizioneMinore ? `<p class="desc"${attrTesti(p, 'descrizione', 'descrizioneMinore', settings)}>${esc(desc)}</p>` : ''}
          <div class="grid-2">${(p.campi || []).map(c => renderCampo(c, settings)).join('')}</div>
          <div class="btn-row">
            ${i > 0 ? '<button type="button" class="btn-prev" data-prev>&larr; Indietro</button>' : ''}
            <button type="button" class="btn-next" data-next>Avanti &rarr;</button>
            <button type="submit" class="btn-submit">${esc(opz.testoInvio || 'Invia richiesta')} &check;</button>
          </div>
        </div>`;
  }).join('');

  return `${testaPagina(opz.titoloPagina || 'Modulo', settings)}
<body>
  <style>
    .step-indicator { display: flex; justify-content: space-between; margin-bottom: 2rem; position: relative; }
    .step-indicator::before { content: ''; position: absolute; top: 14px; left: 0; right: 0; height: 2px; background: var(--border); z-index: 1; }
    .step-dot { position: relative; z-index: 2; width: 30px; height: 30px; border-radius: 50%; background: var(--card); border: 2px solid var(--border); display: flex; align-items: center; justify-content: center; font-size: .8rem; font-weight: bold; color: var(--muted); }
    .step-dot.active { border-color: var(--primary); background: var(--primary); color: #fff; }
    .step-dot.completed { border-color: var(--green); background: var(--green); color: #fff; }
    .step-pane { display: none; }
    .step-pane.active { display: block; animation: fadeIn .2s ease-in-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; column-gap: 1rem; }
    .grid-2 .full { grid-column: 1 / -1; }
    @media (max-width: 560px) { .grid-2 { grid-template-columns: 1fr; } .card { padding: 1.25rem; } }
    .scelta { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: .25rem; }
    @media (max-width: 560px) { .scelta { grid-template-columns: 1fr; } }
    .scelta label { border: 2px solid var(--border); border-radius: 10px; padding: 1.1rem; cursor: pointer; margin: 0; background: var(--field); }
    .scelta label:hover { border-color: var(--primary); }
    .scelta input { position: absolute; opacity: 0; width: 1px; height: 1px; }
    .scelta label:has(input:checked) { border-color: var(--primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 25%, transparent); }
    .scelta label:has(input:focus-visible) { outline: 2px solid var(--primary); }
    .scelta b { display: block; font-size: 1rem; margin-bottom: .3rem; }
    .scelta small { color: var(--muted); font-size: .8rem; line-height: 1.35; display: block; }
    .checkbox-item { display: flex; gap: .6rem; align-items: flex-start; margin-bottom: .6rem; font-weight: 400; cursor: pointer; }
    .checkbox-item input { width: 18px; height: 18px; flex-shrink: 0; margin-top: .1rem; accent-color: var(--primary); }
    .checkbox-item span { font-size: .85rem; color: var(--muted); line-height: 1.4; }
    .btn-submit { display: none; }
    .ultimo .btn-next { display: none; } .ultimo .btn-submit { display: inline-block; }
    .hp { position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden; }
  </style>
  ${intestazione(settings, opz.sottotitolo || '')}
  <main>
    <div class="card">
      <div class="step-indicator" id="dots"></div>
      <form id="wizardForm" method="POST" action="${esc(opz.action)}" novalidate>
        ${hidden}
        <div class="hp" aria-hidden="true"><label>Lascia vuoto<input type="text" name="sito_web" tabindex="-1" autocomplete="off"></label></div>
        ${panes}
      </form>
    </div>
  </main>
  ${piede(settings)}
  <script>
  (function () {
    var form = document.getElementById('wizardForm');
    var panes = Array.prototype.slice.call(form.querySelectorAll('[data-step]'));
    var corrente = 0, minorenne = false;
    function percorso() { var r = form.querySelector('input[name="percorso"]:checked'); return r ? r.value : ''; }
    function visibile(el) { var v = el.getAttribute('data-vis'); return !v || (v === 'minore' ? minorenne : !minorenne); }
    function attivi() { return panes.filter(visibile); }
    function nascosto(el) { while (el && el !== form) { if (el.hasAttribute && el.hasAttribute('data-vis') && !visibile(el)) return true; el = el.parentNode; } return false; }
    function aggiorna() {
      minorenne = percorso() === 'minorenne';
      form.querySelectorAll('[data-vis]').forEach(function (el) { if (!el.hasAttribute('data-step')) el.style.display = visibile(el) ? '' : 'none'; });
      form.querySelectorAll('[data-req]').forEach(function (inp) {
        inp.required = !nascosto(inp);
      });
      form.querySelectorAll('[data-t-adulto]').forEach(function (el) { el.textContent = el.getAttribute(minorenne ? 'data-t-minore' : 'data-t-adulto'); });
      var lista = attivi();
      document.getElementById('dots').innerHTML = lista.map(function (p, i) { return '<div class="step-dot' + (p === panes[corrente] ? ' active' : (i < lista.indexOf(panes[corrente]) ? ' completed' : '')) + '">' + (i + 1) + '</div>'; }).join('');
      lista.forEach(function (p, i) { p.querySelector('.num').textContent = (i + 1) + '. '; p.classList.toggle('ultimo', i === lista.length - 1); });
    }
    function mostra(i) { panes[corrente].classList.remove('active'); corrente = i; panes[corrente].classList.add('active'); aggiorna(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    function eta(v) { var n = new Date(v); if (isNaN(n)) return null; var o = new Date(); var e = o.getFullYear() - n.getFullYear(); var m = o.getMonth() - n.getMonth(); if (m < 0 || (m === 0 && o.getDate() < n.getDate())) e--; return e; }
    function valida(pane) {
      var campi = pane.querySelectorAll('input, select, textarea');
      for (var i = 0; i < campi.length; i++) {
        var c = campi[i];
        if (nascosto(c) || c.type === 'hidden') continue;
        if (c.type === 'radio') { if (c.required && !form.querySelector('input[name="' + c.name + '"]:checked')) { alert('Scegli una delle opzioni proposte.'); c.focus(); return false; } continue; }
        if (!c.checkValidity()) { c.reportValidity(); return false; }
      }
      var multi = pane.querySelectorAll('[data-req-multi]');
      for (var k = 0; k < multi.length; k++) {
        if (!nascosto(multi[k]) && !multi[k].querySelector('input:checked')) { alert('Seleziona almeno un\\'opzione.'); return false; }
      }
      var dn = pane.querySelector('[name="data_nascita_minore"]');
      if (dn && form.querySelector('input[name="percorso"]')) {
        var e = eta(dn.value);
        if (e !== null && minorenne && e >= 18) { alert('La data di nascita indica una persona maggiorenne: torna indietro e scegli "Mi iscrivo io".'); return false; }
        if (e !== null && !minorenne && e < 18) { alert('Per un minorenne la domanda va presentata dal genitore o tutore: torna indietro e scegli "Iscrivo un minorenne".'); return false; }
      }
      return true;
    }
    form.addEventListener('change', function (ev) { if (ev.target.name === 'percorso') aggiorna(); });
    form.addEventListener('click', function (ev) {
      var lista = attivi(), pos = lista.indexOf(panes[corrente]);
      if (ev.target.closest('[data-next]')) { if (valida(panes[corrente]) && pos < lista.length - 1) mostra(panes.indexOf(lista[pos + 1])); }
      if (ev.target.closest('[data-prev]') && pos > 0) mostra(panes.indexOf(lista[pos - 1]));
    });
    var inviato = false;
    form.addEventListener('submit', function (ev) {
      if (!panes[corrente].classList.contains('ultimo')) {
        ev.preventDefault();
        var lista = attivi(), pos = lista.indexOf(panes[corrente]);
        if (valida(panes[corrente]) && pos < lista.length - 1) mostra(panes.indexOf(lista[pos + 1]));
        return;
      }
      if (inviato || !valida(panes[corrente])) { ev.preventDefault(); return; }
      inviato = true;
      var b = panes[corrente].querySelector('.btn-submit'); if (b) { b.disabled = true; b.textContent = 'Invio in corso…'; }
    });
    aggiorna();
  })();
  </script>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Lettura e controllo delle risposte di uno schema (usato anche dal wizard soci)
// ---------------------------------------------------------------------------
export function leggiRisposte(schema, f, percorso, soloExtra = false) {
  const visibile = (v) => !v || v === 'sempre' || (percorso === 'minorenne' ? v === 'minore' : v === 'adulto');
  const dati = {}, errori = [];
  (schema.passi || []).forEach(p => {
    if (!visibile(p.visibile)) return;
    (p.campi || []).forEach(c => {
      if (c.tipo === 'info' || !visibile(c.visibile) || (soloExtra && c.sistema)) return;
      let v;
      if (c.tipo === 'scelta_multipla') {
        const ammessi = new Set((c.opzioni || []).map(o => o.valore));
        v = f.getAll(c.chiave).map(x => x.toString()).filter(x => ammessi.has(x));
        if (!v.length) v = '';
      } else if (c.tipo === 'conferma') {
        v = f.get(c.chiave) ? true : '';
      } else {
        v = (f.get(c.chiave) || '').toString().trim().slice(0, 2000);
        if (v && (c.tipo === 'scelta' || c.tipo === 'scelta_singola') && !(c.opzioni || []).some(o => o.valore === v)) v = '';
        if (v && c.tipo === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) errori.push(`"${c.etichetta.slice(0, 60)}": indirizzo email non valido`);
      }
      if (c.obbligatorio && (v === '' || v === undefined)) errori.push(`manca la risposta a "${c.etichetta.replace(/\{nome_aps\}/g, 'APS').slice(0, 80)}"`);
      if (v !== '' && v !== undefined) dati[c.chiave] = v;
    });
  });
  return { dati, errori };
}

export function riassuntoRisposte(schema, dati) {
  return etichetteCampi(schema).filter(c => dati[c.chiave] !== undefined)
    .map(c => `${c.etichetta.slice(0, 60)}: ${valoreLeggibile(c, dati[c.chiave])}`).join(' · ');
}

// ---------------------------------------------------------------------------
// /modulo/<codice>
// ---------------------------------------------------------------------------
function nonDisponibile(settings) {
  return paginaMessaggio(settings, 'Modulo non disponibile', '🎭', '#a1a1aa',
    'Questo modulo non è attivo in questo momento. Se pensi sia un errore, contatta l\'associazione' + (settings.email_contatto ? ` a <strong>${esc(settings.email_contatto)}</strong>` : '') + '.', 404, { senzaLink: true, sottotitolo: 'Moduli online' });
}

export async function renderModuloPubblico(env, slug, settings = {}) {
  const m = await caricaModulo(env, slug);
  if (!m || m.tipo !== 'libero' || m.stato !== 'pubblicato') return nonDisponibile(settings);
  const imp = m.schema.impostazioni || {};
  return new Response(renderFormSchema(m.schema, settings, {
    action: '/modulo/' + m.slug, sottotitolo: m.titolo, titoloPagina: m.titolo, testoInvio: imp.testoInvio || 'Invia richiesta'
  }), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

export async function handleModuloPubblicoPost(request, env, slug, settings = {}) {
  const opzErr = { link: '/modulo/' + slug, sottotitolo: 'Moduli online' };
  try {
    const m = await caricaModulo(env, slug);
    if (!m || m.tipo !== 'libero' || m.stato !== 'pubblicato') return nonDisponibile(settings);
    const f = await request.formData();
    const imp = m.schema.impostazioni || {};
    const grazie = () => paginaMessaggio(settings, 'Richiesta inviata!', '✓', '#16a34a',
      esc(conNomeAps(imp.messaggioConferma || 'Grazie! La tua richiesta è stata ricevuta da {nome_aps}: ti contatteremo ai recapiti indicati.', settings)), 200, { senzaLink: true, sottotitolo: m.titolo });
    if ((f.get('sito_web') || '').toString()) return grazie(); // campo trappola compilato solo dai bot
    const { dati, errori } = leggiRisposte(m.schema, f, null);
    if (errori.length) {
      return paginaMessaggio(settings, 'Richiesta non inviata', '⚠️', '#f59e0b', `Controlla questi punti e riprova:<br><strong>${errori.map(esc).join('<br>')}</strong>`, 400, { ...opzErr, sottotitolo: m.titolo });
    }
    const nominativo = [dati.nome, dati.cognome].filter(Boolean).join(' ').slice(0, 120) || null;
    const campoEmail = etichetteCampi(m.schema).find(c => c.tipo === 'email' && dati[c.chiave]);
    await env.DB.prepare("INSERT INTO moduli_risposte (slug, versione, dati_json, nominativo, email, stato) VALUES (?, ?, ?, ?, ?, 'nuova')")
      .bind(m.slug, m.versione, JSON.stringify(dati), nominativo, campoEmail ? String(dati[campoEmail.chiave]).toLowerCase() : null).run();
    await notificaInvio(env, settings, { titolo: m.titolo, imp, nominativo, emailMittente: campoEmail ? String(dati[campoEmail.chiave]) : '', righe: etichetteCampi(m.schema).map(c => [c.etichetta, valoreLeggibile(c, dati[c.chiave])]), link: new URL(request.url).origin + '/admin?view=5-1&risposte=' + encodeURIComponent(m.slug) });
    return grazie();
  } catch (err) {
    console.error('Errore modulo pubblico:', err);
    return paginaMessaggio(settings, 'Si è verificato un problema', '⚠️', '#ef4444', 'Non è stato possibile inviare la richiesta. Riprova tra qualche minuto.', 500, opzErr);
  }
}
