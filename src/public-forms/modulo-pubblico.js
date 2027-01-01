// src/public-forms/modulo-pubblico.js
// Motore delle pagine pubbliche dei moduli creati con il Form Builder 5.1.
// - Grafica condivisa (stessa del wizard di iscrizione, tema chiaro/scuro senza D1)
// - renderFormSchema: disegna qualsiasi modulo a passi partendo dal suo schema
// - /modulo/<codice>: moduli liberi pubblicati, risposte salvate in moduli_risposte
// - PACCHETTO I1 (28/12/2026): limite di invii per connessione (shared/antispam.js), in aggiunta al campo trappola
import { conDocumenti, linkDocumento, registraConsensi } from '../area6-sistema/6-6-dati-legali.js';
import { caricaModulo, etichetteCampi, valoreLeggibile } from '../area5-builder/5-1-form-builder.js';
// Pacchetto I1-quater: opzione «Altro» e descrizione delle risposte
import { htmlDettagli, leggiDettagli, SCRIPT_DETTAGLI } from '../shared/opzioni-dettaglio.js';
import { notificaInvio } from '../shared/notifiche-email.js';
import { applicaTema, testaAccessibile, linkSaltaContenuto, controlliTesto, scriptControlliTesto, scriptCambiaTemaPubblico, imgLogo, linkLogoHome, STILE_LOGO_HOME, INDIRIZZO_HOME } from '../shared/aspetto-temi.js';
import { iconeSocialHtml, STILE_SOCIAL } from '../shared/social.js';
import { rigaDati } from '../shared/dati-extra.js';
import { troppiInvii, MESSAGGIO_TROPPI_INVII } from '../shared/antispam.js';
import { registraPubblico } from '../shared/registro-pubblico.js'; // Pacchetto I2a: invii nel Registro 6.4 (solo l'evento)
import { registraErrore } from '../shared/pagina-errore.js';

export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
export const conNomeAps = (t, settings) => String(t || '').split('{nome_aps}').join(settings.nome_aps || 'Cervelli in Affitto APS');

export function testaPagina(titolo, settings) {
  // Le due tavolozze (6.2) sono entrambe nella pagina: il cambio tema è istantaneo, senza ricaricare
  const S = applicaTema(settings, 'scuro'), C = applicaTema(settings, 'chiaro');
  return `<!DOCTYPE html>
<html lang="it">
<head>
  ${testaAccessibile(settings, 'pubblico')}
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex">
  <title>${esc(titolo)} - ${esc(settings.nome_aps || 'Cervelli in Affitto APS')}</title>
  <style>
    :root {
      --primary: ${S.colore_primario}; --primary-testo: ${S.testo_primario}; --su-primary: ${S.su_primario};
      --bg: #121214; --bg-head: #09090b; --card: #1a1a1e; --field: #121214;
      --text: ${S.colore_testo_primario}; --muted: ${S.testo_secondario_leggibile}; --border: #27272a; --btn2: #27272a; --btn2-text: #fff;
      --green: #16a34a; --red: #ef4444; --shadow: 0 8px 24px rgba(0,0,0,0.4);
    }
    html.light-theme {
      --primary: ${C.colore_primario}; --primary-testo: ${C.testo_primario}; --su-primary: ${C.su_primario};
      --bg: #f8fafc; --bg-head: #ffffff; --card: #ffffff; --field: #ffffff;
      --text: ${C.colore_testo_primario}; --muted: ${C.testo_secondario_leggibile}; --border: #94a3b8; --btn2: #f1f5f9; --btn2-text: #334155;
      --shadow: 0 4px 16px rgba(15,23,42,0.08);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Font Testo', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { background: var(--bg); color: var(--text); min-height: 100vh; display: flex; flex-direction: column; transition: background .2s, color .2s; }
    header { background: var(--bg-head); border-bottom: 1px solid var(--border); padding: .75rem 1rem 1rem; text-align: center; }
    header .strumenti { display: flex; justify-content: flex-end; align-items: center; gap: .4rem; margin-bottom: .25rem; }
    header .logo { width: auto; max-width: 90%; object-fit: contain; display: block; margin: 0 auto .4rem; }
    header .logo-chiaro { display: none; } html.light-theme header .logo-chiaro { display: block; } html.light-theme header .logo-scuro { display: none; }
    header h1 { font-size: 1.25rem; color: var(--primary-testo); text-transform: uppercase; letter-spacing: 1px; }
    header h1 a { color: inherit; text-decoration: none; }
    header h1 a:hover { text-decoration: underline; text-underline-offset: 3px; }
    header h1 a:focus-visible { outline: 3px solid #60A5FA; outline-offset: 3px; border-radius: 4px; }${STILE_LOGO_HOME}
    header p { font-size: .95rem; color: var(--muted); margin-top: .25rem; }
    .theme-btn { width: 2.25rem; height: 2.25rem; border-radius: 8px; border: 1px solid var(--border); background: var(--card); color: var(--text); cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 1.05rem; padding: 0; }
    .theme-btn:hover { border-color: var(--primary); }
    .theme-btn .sun { display: none; } .theme-btn .moon { display: inline; }
    html.light-theme .theme-btn .sun { display: inline; } html.light-theme .theme-btn .moon { display: none; }
    main { flex: 1; max-width: 680px; width: 100%; margin: 1.5rem auto; padding: 0 1rem; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 1.75rem; box-shadow: var(--shadow); }
    h2 { font-size: 1.2rem; margin-bottom: .5rem; color: var(--text); }
    p.desc { font-size: .95rem; color: var(--muted); margin-bottom: 1.25rem; line-height: 1.5; }
    .nota-obbl { font-size: .9rem; color: var(--muted); margin-bottom: 1rem; }
    fieldset { border: 0; min-width: 0; } legend { display: block; font-size: .95rem; font-weight: 600; margin-bottom: .45rem; color: var(--text); padding: 0; }
    .errore-passo { display: none; background: rgba(239,68,68,0.12); border: 1px solid var(--red); color: #fca5a5; border-radius: 8px; padding: .75rem .9rem; margin: 0 0 1rem; font-size: .95rem; line-height: 1.45; }
    html.light-theme .errore-passo { background: #fee2e2; color: #991b1b; }
    .errore-passo.visibile { display: block; }
    [aria-invalid="true"] { border-color: var(--red) !important; box-shadow: 0 0 0 2px rgba(239,68,68,0.35); }
    .form-group { margin-bottom: 1rem; }
    label { display: block; font-size: .95rem; font-weight: 600; margin-bottom: .35rem; color: var(--text); }
    input, select, textarea { width: 100%; padding: .75rem; border-radius: 6px; border: 1px solid var(--border); background: var(--field); color: var(--text); font-size: 1rem; }
    input:focus, select:focus, textarea:focus { outline: none; border-color: var(--primary); }
    .aiuto { font-size: .85rem; color: var(--muted); margin-top: .3rem; line-height: 1.4; }
    .btn-row { display: flex; justify-content: space-between; margin-top: 1.75rem; gap: 1rem; }
    button { padding: .75rem 1.25rem; border-radius: 6px; border: none; font-weight: 600; cursor: pointer; font-size: 1rem; }
    .btn-prev { background: var(--btn2); color: var(--btn2-text); border: 1px solid var(--border); }
    .btn-next { background: var(--primary); color: var(--su-primary); margin-left: auto; }
    .btn-submit { background: var(--green); color: #fff; margin-left: auto; }
    .btn-link { display: inline-block; background: var(--primary); color: var(--su-primary); text-decoration: none; padding: .75rem 1.5rem; border-radius: 6px; font-weight: 600; }
    footer { text-align: center; padding: 1.5rem; color: var(--muted); font-size: .85rem; border-top: 1px solid var(--border); line-height: 1.6; }
    footer a { color: var(--primary-testo); }${STILE_SOCIAL}
  </style>
</head>`;
}

export function intestazione(settings, sottotitolo, opz = {}) {
  const S = applicaTema(settings, 'scuro'), C = applicaTema(settings, 'chiaro');
  const nome = settings.nome_aps || 'Cervelli in Affitto APS';
  // Pacchetto H-ter: logo e nome portano alla Home; se il modulo è già compilato in parte, prima si chiede conferma
  const logo = opz.senzaLogo ? '' : linkLogoHome(imgLogo(S.logo_tema_url, 'logo logo-scuro', S.logo_moduli_h) + imgLogo(C.logo_tema_url, 'logo logo-chiaro', C.logo_moduli_h), nome);
  return `
  ${linkSaltaContenuto('#contenuto')}
  <header>
    <div class="strumenti">${controlliTesto()}<button type="button" class="theme-btn" onclick="cambiaTema()" title="Tema chiaro / scuro" aria-label="Cambia tema chiaro o scuro"><span class="sun" aria-hidden="true">☀️</span><span class="moon" aria-hidden="true">🌙</span></button></div>
    ${logo}
    <h1><a href="${INDIRIZZO_HOME}" title="Vai alla Home" onclick="return window.uscitaModulo ? window.uscitaModulo() : true">${esc(nome)}</a></h1>
    <p>${esc(sottotitolo)}</p>
  </header>
  <script>
    (function () {
      var compilato = false;
      document.addEventListener('input', function (e) { if (e.target && e.target.closest && e.target.closest('form')) compilato = true; }, true);
      document.addEventListener('submit', function () { compilato = false; }, true);
      window.uscitaModulo = function () { return !compilato || confirm('Vuoi uscire dal modulo? I dati inseriti e non ancora inviati andranno persi.'); };
    })();
  </script>`;
}

export function piede(settings) {
  return `
  <footer>${iconeSocialHtml(settings._base || settings)}&copy; ${new Date().getFullYear()} ${esc(settings.nome_aps || 'Cervelli in Affitto APS')} &bull; Affiliata UILT${settings.email_contatto ? ` &bull; ${esc(settings.email_contatto)}` : ''}${rigaDati(settings._base || settings, 'pubblico') ? `<br>${rigaDati(settings._base || settings, 'pubblico')}` : ''}<br><a href="/privacy">Informativa privacy</a> &bull; <a href="/cookie">Cookie policy</a> &bull; <a href="/accessibilita">Dichiarazione di accessibilità</a></footer>
  ${scriptCambiaTemaPubblico}
  ${scriptControlliTesto}`;
}

export function paginaMessaggio(settings, titolo, icona, colore, testoHtml, status = 200, opz = {}) {
  const link = opz.link || '/iscrizione';
  const etichetta = opz.etichettaLink || (status === 200 ? 'Torna alla Pagina Principale' : '← Torna al modulo');
  return new Response(`${testaPagina(titolo, settings)}
<body>
  ${intestazione(settings, opz.sottotitolo || 'Modulo Ufficiale Iscrizione Socio & Laboratori', opz)}
  <main id="contenuto" tabindex="-1">
    <div class="card" style="text-align:center;">
      <div style="font-size:3rem;color:${colore};margin-bottom:.75rem;">${icona}</div>
      <h2 style="color:${colore};">${esc(titolo)}</h2>
      <p class="desc" style="margin:1rem 0 1.5rem;">${testoHtml}</p>
      ${status === 200 ? `<script>try { Object.keys(sessionStorage).forEach(function (k) { if (k.indexOf('bozza:') === 0) sessionStorage.removeItem(k); }); } catch (e) {}</script>` : ''}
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
  const stella = c.obbligatorio ? '<span aria-hidden="true"> *</span>' : '';
  const ph = c.placeholder ? ` placeholder="${esc(c.placeholder)}"` : '';
  const aiuto = (c.aiuto ? `<div class="aiuto">${esc(conNomeAps(c.aiuto, settings))}</div>` : '') + linkDocumento(c); // link al documento legale (6.6)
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
    corpo = `<fieldset><legend>${etSpan}${stella}</legend><div class="scelta">${(c.opzioni || []).map(o => `<label><input type="radio" name="${n}" value="${esc(o.valore)}"${req}><b>${esc(o.etichetta)}</b>${o.descrizione ? `<small>${esc(o.descrizione)}</small>` : ''}</label>`).join('')}</div></fieldset>${htmlDettagli(c)}${aiuto}`;
  } else if (c.tipo === 'scelta_multipla') {
    corpo = `<fieldset><legend>${etSpan}${stella}</legend><div class="multi"${c.obbligatorio ? ' data-req-multi="1"' : ''}>${(c.opzioni || []).map(o => `<label class="checkbox-item"><input type="checkbox" name="${n}" value="${esc(o.valore)}"><span>${esc(o.etichetta)}</span></label>`).join('')}</div></fieldset>${htmlDettagli(c)}${aiuto}`;
  } else if (c.tipo === 'scelta') {
    corpo = `<label for="${id}">${etSpan}${stella}</label><select id="${id}" name="${n}"${req}>${c.obbligatorio ? '<option value="">— Seleziona —</option>' : ''}${(c.opzioni || []).map(o => `<option value="${esc(o.valore)}">${esc(o.etichetta)}</option>`).join('')}</select>${htmlDettagli(c)}${aiuto}`;
  } else if (c.tipo === 'testo_lungo') {
    corpo = `<label for="${id}">${etSpan}${stella}</label><textarea id="${id}" name="${n}" rows="3" maxlength="2000"${ph}${req}></textarea>${aiuto}`;
  } else {
    const tipi = { email: 'email', telefono: 'tel', data: 'date', numero: 'number' };
    const extra = c.chiave.startsWith('cf_') ? ' minlength="16" maxlength="16" style="text-transform:uppercase" autocomplete="off"' : ' maxlength="300"';
    // Scopo del campo (WCAG 1.3.5): solo per i dati di chi compila (adulto o genitore/tutore)
    const scopo = { nome: 'given-name', nome_tutore: 'given-name', cognome: 'family-name', cognome_tutore: 'family-name', indirizzo_socio: 'street-address', indirizzo_tutore: 'street-address' }[c.chiave];
    const auto = scopo ? ` autocomplete="${scopo}"` : ({ email: ' autocomplete="email"', telefono: ' autocomplete="tel" inputmode="tel"', numero: ' inputmode="decimal" step="any"' }[c.tipo] || '');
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
          <h2 tabindex="-1"><span class="num"></span><span${attrTesti(p, 'titolo', 'titoloMinore', settings)}>${esc(conNomeAps(p.titolo, settings))}</span></h2>
          <div class="errore-passo" role="alert"></div>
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
    .step-dot.active { border-color: var(--primary); background: var(--primary); color: var(--su-primary); }
    .step-dot.completed { border-color: #15803d; background: #15803d; color: #fff; }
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
    .checkbox-item span { font-size: .95rem; color: var(--text); line-height: 1.45; }
    .btn-submit { display: none; }
    .ultimo .btn-next { display: none; } .ultimo .btn-submit { display: inline-block; }
    .dettaglio-opz { margin: .6rem 0 .2rem 1rem; padding-left: .75rem; border-left: 3px solid var(--primary); }
    .dettaglio-opz label { font-size: .9rem; } .dettaglio-opz .dett-di { color: var(--muted); font-weight: 400; }
    .dettaglio-opz .dett-avviso { display: block; color: var(--muted); font-size: .78rem; margin-top: .25rem; }
    .hp { position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden; }
  </style>
  ${intestazione(settings, opz.sottotitolo || '', opz)}
  <main id="contenuto" tabindex="-1">
    <div class="card">
      ${opz.introduzione ? `<p class="desc intro">${esc(conNomeAps(opz.introduzione, settings)).replace(/\n/g, '<br>')}</p>` : ''}
      <div class="step-indicator" id="dots" aria-hidden="true"></div>
      <p class="sr-only" aria-live="polite" id="annuncioPasso"></p>
      <p class="nota-obbl">I campi contrassegnati con <span aria-hidden="true">*</span><span class="sr-only">asterisco</span> sono obbligatori.</p>
      <form id="wizardForm" method="POST" action="${esc(opz.action)}" novalidate>
        ${hidden}
        <div class="hp" aria-hidden="true"><label>Lascia vuoto<input type="text" name="sito_web" tabindex="-1" autocomplete="off"></label></div>
        ${panes}
      </form>
      ${opz.notaPiede ? `<p class="desc" style="margin:1.5rem 0 0;font-size:.85rem;">${esc(conNomeAps(opz.notaPiede, settings)).replace(/\n/g, '<br>')}</p>` : ''}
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
      if (window.aggiornaDettagli) window.aggiornaDettagli(form);
      var lista = attivi();
      document.getElementById('dots').innerHTML = lista.map(function (p, i) { return '<div class="step-dot' + (p === panes[corrente] ? ' active' : (i < lista.indexOf(panes[corrente]) ? ' completed' : '')) + '">' + (i + 1) + '</div>'; }).join('');
      lista.forEach(function (p, i) { p.querySelector('.num').textContent = (i + 1) + '. '; p.classList.toggle('ultimo', i === lista.length - 1); });
    }
    function mostra(i) {
      pulisci(panes[corrente]);
      panes[corrente].classList.remove('active'); corrente = i; panes[corrente].classList.add('active'); aggiorna();
      var lista = attivi(), h = panes[corrente].querySelector('h2');
      document.getElementById('annuncioPasso').textContent = 'Passo ' + (lista.indexOf(panes[corrente]) + 1) + ' di ' + lista.length + ': ' + (h ? h.textContent.replace(/^\\d+\\.\\s*/, '') : '');
      window.scrollTo({ top: 0 }); if (h) h.focus({ preventScroll: true });
    }
    // Errori scritti nella pagina (non finestre a comparsa): annunciati dai lettori di schermo e collegati al campo
    function nomeCampo(c) {
      var g = c.closest('.form-group'), l = g && (g.querySelector('legend') || g.querySelector('label'));
      return l ? l.textContent.replace(/\\s*\\*\\s*$/, '').trim() : '';
    }
    function pulisci(pane) {
      var b = pane.querySelector('.errore-passo'); if (b) { b.classList.remove('visibile'); b.textContent = ''; }
      pane.querySelectorAll('[aria-invalid]').forEach(function (x) { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); });
    }
    function errore(pane, campo, msg) {
      var b = pane.querySelector('.errore-passo'); if (!b.id) b.id = 'err_' + Math.random().toString(36).slice(2, 8);
      b.textContent = msg; b.classList.add('visibile');
      if (campo) { campo.setAttribute('aria-invalid', 'true'); campo.setAttribute('aria-describedby', b.id); campo.focus(); }
      else b.scrollIntoView({ block: 'center' });
      return false;
    }
    function eta(v) { var n = new Date(v); if (isNaN(n)) return null; var o = new Date(); var e = o.getFullYear() - n.getFullYear(); var m = o.getMonth() - n.getMonth(); if (m < 0 || (m === 0 && o.getDate() < n.getDate())) e--; return e; }
    function valida(pane) {
      pulisci(pane);
      var campi = pane.querySelectorAll('input, select, textarea');
      for (var i = 0; i < campi.length; i++) {
        var c = campi[i];
        if (nascosto(c) || c.type === 'hidden') continue;
        if (c.type === 'radio') { if (c.required && !form.querySelector('input[name="' + c.name + '"]:checked')) return errore(pane, c, (nomeCampo(c) ? '«' + nomeCampo(c) + '»: ' : '') + 'scegli una delle opzioni proposte.'); continue; }
        if (!c.checkValidity()) {
          var m = c.validity.valueMissing ? (c.type === 'checkbox' ? 'questa conferma è obbligatoria per proseguire.' : 'questo campo è obbligatorio.')
            : c.validity.typeMismatch && c.type === 'email' ? 'scrivi un indirizzo email valido, per esempio nome@esempio.it.'
            : c.validity.tooShort ? 'servono almeno ' + c.minLength + ' caratteri (ora sono ' + c.value.length + ').'
            : c.validationMessage;
          return errore(pane, c, (nomeCampo(c) ? '«' + nomeCampo(c) + '»: ' : '') + m);
        }
      }
      var multi = pane.querySelectorAll('[data-req-multi]');
      for (var k = 0; k < multi.length; k++) {
        if (!nascosto(multi[k]) && !multi[k].querySelector('input:checked')) return errore(pane, multi[k].querySelector('input'), (nomeCampo(multi[k]) ? '«' + nomeCampo(multi[k]) + '»: ' : '') + 'seleziona almeno un\\'opzione.');
      }
      var dn = pane.querySelector('[name="data_nascita_minore"]');
      if (dn && form.querySelector('input[name="percorso"]')) {
        var e = eta(dn.value);
        if (e !== null && minorenne && e >= 18) return errore(pane, dn, 'La data di nascita indica una persona maggiorenne: torna indietro e scegli "Mi iscrivo io".');
        if (e !== null && !minorenne && e < 18) return errore(pane, dn, 'Per un minorenne la domanda va presentata dal genitore o tutore: torna indietro e scegli "Iscrivo un minorenne".');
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
    // Bozza nella scheda del browser (sessionStorage): con «Torna al modulo» dopo un errore si riparte dal punto lasciato.
    // Si cancella da sola alla chiusura della scheda e dopo un invio riuscito.
    var CHIAVE_BOZZA = 'bozza:' + location.pathname;
    function salvaBozza() {
      var d = {};
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name || el.type === 'hidden' || el.name === 'sito_web' || el.type === 'password') return;
        if (el.type === 'checkbox') { d[el.name] = d[el.name] || []; if (el.checked) d[el.name].push(el.value); }
        else if (el.type === 'radio') { if (el.checked) d[el.name] = el.value; }
        else d[el.name] = el.value;
      });
      try { sessionStorage.setItem(CHIAVE_BOZZA, JSON.stringify({ d: d, p: corrente })); } catch (e) {}
    }
    function ripristinaBozza() {
      var r = null; try { r = JSON.parse(sessionStorage.getItem(CHIAVE_BOZZA) || 'null'); } catch (e) {}
      if (!r || !r.d) return;
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name || el.type === 'hidden' || !(el.name in r.d)) return;
        var v = r.d[el.name];
        if (el.type === 'checkbox') el.checked = Array.isArray(v) && v.indexOf(el.value) >= 0;
        else if (el.type === 'radio') el.checked = v === el.value;
        else el.value = v;
      });
      aggiorna();
      if (r.p > 0 && r.p < panes.length && visibile(panes[r.p])) mostra(r.p);
    }
    form.addEventListener('input', salvaBozza);
    form.addEventListener('change', salvaBozza);
    form.addEventListener('click', function (ev) { if (ev.target.closest('[data-next], [data-prev]')) salvaBozza(); });
    aggiorna();
    ripristinaBozza();
  })();
  </script>
  <script>${SCRIPT_DETTAGLI}
  if (window.aggiornaDettagli) window.aggiornaDettagli(document.getElementById('wizardForm'));</script>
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
      leggiDettagli(c, f, v, dati, errori); // Pacchetto I1-quater: «Altro» e descrizioni delle opzioni scelte
      if (c.obbligatorio && (v === '' || v === undefined)) errori.push(`manca la risposta a "${c.etichetta.replace(/\{nome_aps\}/g, 'APS').slice(0, 80)}"`);
      if (v !== '' && v !== undefined) dati[c.chiave] = v;
    });
  });
  return { dati, errori };
}

export function riassuntoRisposte(schema, dati) {
  return etichetteCampi(schema).filter(c => dati[c.chiave] !== undefined)
    .map(c => `${c.etichetta.slice(0, 60)}: ${valoreLeggibile(c, dati[c.chiave], dati)}`).join(' · ');
}

// ---------------------------------------------------------------------------
// /modulo/<codice>
// ---------------------------------------------------------------------------
// Testi della scheda «Pagina pubblica» di 5.1 (impostazioni.pagina), con i valori standard se non compilati
export function opzioniPagina(imp = {}, standard = {}) {
  const pg = imp.pagina || {};
  return {
    sottotitolo: pg.titolo ? conNomeAps(pg.titolo, standard.settings || {}) : (standard.sottotitolo || ''), introduzione: pg.introduzione || '', notaPiede: pg.notaPiede || '',
    senzaLogo: pg.mostraLogo === false, testoInvio: imp.testoInvio || standard.testoInvio || 'Invia richiesta'
  };
}

// Date di apertura/chiusura: scritte in ora italiana (campo datetime-local di 5.1)
const oraRoma = () => new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Rome' }).replace(' ', 'T').slice(0, 16);
const dataLeggibile = (s) => { const [d, h] = String(s).split('T'); const [y, m, g] = d.split('-'); return `${g}/${m}/${y}${h ? ' alle ' + h : ''}`; };
export function moduloChiuso(settings, imp = {}, opzPagina = {}) {
  const pg = imp.pagina || {};
  const ora = oraRoma();
  const apertura = pg.apertura ? (pg.apertura.length === 10 ? pg.apertura + 'T00:00' : pg.apertura) : '';
  const chiusura = pg.chiusura ? (pg.chiusura.length === 10 ? pg.chiusura + 'T00:00' : pg.chiusura) : '';
  const opz = { senzaLink: true, sottotitolo: opzPagina.sottotitolo, senzaLogo: opzPagina.senzaLogo };
  if (apertura && ora < apertura) {
    return paginaMessaggio(settings, 'Modulo non ancora aperto', '🕘', 'var(--muted)', esc(`Questo modulo sarà disponibile dal ${dataLeggibile(pg.apertura)}.`), 200, opz);
  }
  if (chiusura && ora >= chiusura) {
    return paginaMessaggio(settings, 'Modulo chiuso', '🔒', 'var(--muted)',
      esc(conNomeAps(pg.testoChiuso || 'Questo modulo è chiuso e non accetta più risposte. Per informazioni contatta {nome_aps}.', settings)) + (settings.email_contatto ? ` (<strong>${esc(settings.email_contatto)}</strong>)` : ''), 200, opz);
  }
  return null;
}

function nonDisponibile(settings) {
  return paginaMessaggio(settings, 'Modulo non disponibile', '🎭', '#a1a1aa',
    'Questo modulo non è attivo in questo momento. Se pensi sia un errore, contatta l\'associazione' + (settings.email_contatto ? ` a <strong>${esc(settings.email_contatto)}</strong>` : '') + '.', 404, { senzaLink: true, sottotitolo: 'Moduli online' });
}

export async function renderModuloPubblico(env, slug, settings = {}) {
  const m = await caricaModulo(env, slug);
  if (!m || m.tipo !== 'libero' || m.stato !== 'pubblicato') return nonDisponibile(settings);
  const imp = m.schema.impostazioni || {};
  const op = opzioniPagina(imp, { settings, sottotitolo: m.titolo });
  const chiuso = moduloChiuso(settings, imp, op);
  if (chiuso) return chiuso;
  m.schema = await conDocumenti(env, m.schema, m.slug); // documenti legali in vigore (6.6)
  return new Response(renderFormSchema(m.schema, settings, {
    ...op, action: '/modulo/' + m.slug, titoloPagina: op.sottotitolo || m.titolo
  }), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

export async function handleModuloPubblicoPost(request, env, slug, settings = {}) {
  const opzErr = { link: '/modulo/' + slug, sottotitolo: 'Moduli online' };
  try {
    const m = await caricaModulo(env, slug);
    if (!m || m.tipo !== 'libero' || m.stato !== 'pubblicato') return nonDisponibile(settings);
    const f = await request.formData();
    const imp = m.schema.impostazioni || {};
    const op = opzioniPagina(imp, { settings, sottotitolo: m.titolo });
    const chiuso = moduloChiuso(settings, imp, op);
    if (chiuso) return chiuso;
    const grazie = () => paginaMessaggio(settings, 'Richiesta inviata!', '✓', '#16a34a',
      esc(conNomeAps(imp.messaggioConferma || 'Grazie! La tua richiesta è stata ricevuta da {nome_aps}: ti contatteremo ai recapiti indicati.', settings)).replace(/\n/g, '<br>'), 200, { senzaLink: true, sottotitolo: op.sottotitolo, senzaLogo: op.senzaLogo });
    if ((f.get('sito_web') || '').toString()) return grazie(); // campo trappola compilato solo dai bot
    if (await troppiInvii(env, request, 'moduli')) return paginaMessaggio(settings, 'Troppi invii ravvicinati', '⏳', '#f59e0b', MESSAGGIO_TROPPI_INVII, 429, { ...opzErr, sottotitolo: op.sottotitolo });
    m.schema = await conDocumenti(env, m.schema, m.slug); // documenti legali in vigore (6.6)
    const { dati, errori } = leggiRisposte(m.schema, f, null);
    if (errori.length) {
      await registraPubblico(env, request, { pagina: '/modulo/' + m.slug, azione: 'Modulo non inviato: risposte da completare', dettaglio: `modulo «${m.slug}» · ${errori.length} punti da correggere`, esito: 'errore' });
      return paginaMessaggio(settings, 'Richiesta non inviata', '⚠️', '#f59e0b', `Controlla questi punti e riprova:<br><strong>${errori.map(esc).join('<br>')}</strong>`, 400, { ...opzErr, sottotitolo: op.sottotitolo, senzaLogo: op.senzaLogo });
    }
    const nominativo = [dati.nome, dati.cognome].filter(Boolean).join(' ').slice(0, 120) || null;
    const campoEmail = etichetteCampi(m.schema).find(c => c.tipo === 'email' && dati[c.chiave]);
    const salvata = await env.DB.prepare("INSERT INTO moduli_risposte (slug, versione, dati_json, nominativo, email, stato) VALUES (?, ?, ?, ?, ?, 'nuova')")
      .bind(m.slug, m.versione, JSON.stringify(dati), nominativo, campoEmail ? String(dati[campoEmail.chiave]).toLowerCase() : null).run();
    await registraConsensi(env, m.schema, f, { modulo: m.slug, rispostaId: salvata.meta && salvata.meta.last_row_id, nominativo, email: campoEmail ? String(dati[campoEmail.chiave]) : '' });
    await notificaInvio(env, settings, { titolo: m.titolo, imp, nominativo, emailMittente: campoEmail ? String(dati[campoEmail.chiave]) : '', righe: etichetteCampi(m.schema).map(c => [c.etichetta, valoreLeggibile(c, dati[c.chiave], dati)]), link: new URL(request.url).origin + '/admin?view=5-1&risposte=' + encodeURIComponent(m.slug) });
    await registraPubblico(env, request, { pagina: '/modulo/' + m.slug, azione: 'Modulo ricevuto', dettaglio: `modulo «${m.slug}» · risposta n. ${(salvata.meta && salvata.meta.last_row_id) || '—'}` });
    return grazie();
  } catch (err) {
    const codice = await registraErrore(env, request, err, 'Modulo pubblico ' + slug).catch(() => '');
    return paginaMessaggio(settings, 'Si è verificato un problema', '⚠️', '#ef4444', 'Non è stato possibile inviare la richiesta. Riprova tra qualche minuto.' + (codice ? `<br><span style="display:block;margin-top:1rem;font-size:.75rem;opacity:.65;">Codice da comunicare alla segreteria: ${esc(codice)}</span>` : ''), 500, opzErr);
  }
}
