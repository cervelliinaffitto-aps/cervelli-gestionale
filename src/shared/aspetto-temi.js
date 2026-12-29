// src/shared/aspetto-temi.js
// TEMI, LOGHI E LEGGIBILITÀ del gestionale e delle pagine pubbliche (Pacchetto B, 09/12/2026).
// Un solo punto per:
//  - due tavolozze (tema scuro / tema chiaro) e due loghi con dimensioni separate, impostati in 6.2;
//  - dimensione del testo di base (6.2) + pulsanti A− A A+ per ogni persona (ricordati sul dispositivo);
//  - regole di accessibilità comuni (WCAG 2.1 AA): focus visibile, "salta al contenuto", animazioni ridotte,
//    contrasti minimi garantiti, dichiarazione di accessibilità.
// Il tema scelto viaggia in un cookie tecnico (gestionale_tema) + localStorage: nessuna profilazione, nessun consenso necessario.

export const COOKIE_TEMA = 'gestionale_tema';
export const TESTO_BASE_MIN = 90, TESTO_BASE_MAX = 130;
export const PASSI_TESTO = [90, 100, 110, 125, 150, 175, 200];
export const DATA_REVISIONE_ACCESSIBILITA = '09/12/2026';
import { cssFont, controlloCaricaLogo } from './font-media.js';
import { iconeSocialHtml, STILE_SOCIAL } from './social.js';
import { rigaDati } from './dati-extra.js';
// Pacchetto H: nessun logo di riserva su Google Drive. Senza logo caricato in 6.2 resta scritto il nome dell'associazione.
const LOGO_RISERVA = '';
// <img> del logo solo se c'è un indirizzo (evita l'icona dell'immagine rotta)
export const imgLogo = (url, classe, altezza) => url ? `<img class="${classe}" src="${esc(url)}" alt="" style="height:${altezza}px;">` : '';
// Pacchetto H-ter: nelle pagine pubbliche il logo porta alla Home. Oggi la Home è «/» (modulo di iscrizione);
// con il Pacchetto M la Home pubblica vera prende lo stesso indirizzo, senza toccare altro.
export const INDIRIZZO_HOME = '/';
export const STILE_LOGO_HOME = `
    .logo-home { display:block; text-decoration:none; color:inherit; border-radius:8px; }
    .logo-home img { transition: transform .2s ease; }
    .logo-home:hover img { transform: scale(1.03); }
    .logo-home:focus-visible { outline:3px solid #60A5FA; outline-offset:3px; }
    @media (prefers-reduced-motion: reduce) { .logo-home img { transition:none; } .logo-home:hover img { transform:none; } }`;
// Il controllo «uscitaModulo» (se esiste) chiede conferma prima di lasciare un modulo già compilato in parte
export const linkLogoHome = (html, nomeAps) => html ? `<a href="${INDIRIZZO_HOME}" class="logo-home" title="Vai alla Home" aria-label="${esc(nomeAps || 'Associazione')}: vai alla Home" onclick="return window.uscitaModulo ? window.uscitaModulo() : true">${html}</a>` : '';
const AREE = [1, 2, 3, 4, 5, 6];
const SFONDO = { scuro: '#1a1b24', chiaro: '#f1f5f9' }; // superficie più "difficile" di ciascun tema (margine di sicurezza)
// Sfondo della pagina (configurabile in 6.2): valori di partenza e verifica di leggibilità
export const SFONDO_PAGINA = { scuro: '#0B0C10', chiaro: '#EEF1F6' };
// Uno sfondo è accettato solo se testo principale e secondario restano leggibili (≥ 4,5:1) e se è davvero
// scuro (tema scuro) o chiaro (tema chiaro): le schede del gestionale sono pensate per quel tipo di sfondo.
export function sfondoValido(sfondo, testo, testo2, tema) {
  if (!/^#[0-9a-f]{6}$/i.test(String(sfondo || ''))) return false;
  const l = lum(sfondo);
  if (tema === 'chiaro' ? l < 0.6 : l > 0.04) return false;
  return contrasto(testo, sfondo) >= 4.5 && contrasto(testo2, sfondo) >= 4.5;
}

// Chiavi salvate da 6.2 in impostazioni_gestionale (index.js le aggiunge alla lista consentita)
export const CHIAVI_TEMI = [
  'testo_base',
  'logo_scuro_accesso_h', 'logo_scuro_moduli_h',
  'logo_chiaro_barra_h', 'logo_chiaro_barra_zoom', 'logo_chiaro_accesso_h', 'logo_chiaro_moduli_h',
  'chiaro_colore_primario', 'chiaro_colore_testo_primario', 'chiaro_colore_testo_secondario',
  'sfondo_scuro', 'sfondo_chiaro',
  ...AREE.map(n => 'chiaro_colore_area_' + n)
];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hexOk = (c) => /^#[0-9a-f]{6}$/i.test(String(c || '').trim());
const num = (v, min, max, riserva) => { const n = parseInt(v, 10); return isNaN(n) ? riserva : Math.min(max, Math.max(min, n)); };

/* ------------------------------ COLORI E CONTRASTO (WCAG) ------------------------------ */
function rgb(hex) { const h = String(hex).replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
function toHex(r) { return '#' + r.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('').toUpperCase(); }
function lum(hex) { return rgb(hex).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0); }
export function contrasto(a, b) { if (!hexOk(a) || !hexOk(b)) return 1; const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
function mescola(a, b, t) { const A = rgb(a), B = rgb(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); }
// Variante dello stesso colore leggibile come TESTO sullo sfondo dato (≥ 4.5:1): schiarisce o scurisce il minimo indispensabile
export function leggibileSu(colore, sfondo, minimo = 4.5) {
  if (!hexOk(colore)) return colore;
  if (contrasto(colore, sfondo) >= minimo) return colore.toUpperCase();
  const verso = lum(sfondo) < 0.2 ? '#FFFFFF' : '#000000';
  for (let t = 0.05; t <= 1.0001; t += 0.05) { const c = mescola(colore, verso, t); if (contrasto(c, sfondo) >= minimo) return c; }
  return verso;
}
// Colore del testo da scrivere SOPRA un colore (pulsanti pieni): bianco o quasi nero, quello che contrasta di più
export function testoSu(colore) { if (!hexOk(colore)) return '#FFFFFF'; return contrasto('#FFFFFF', colore) >= contrasto('#121214', colore) ? '#FFFFFF' : '#121214'; }

/* ------------------------------ TEMA DELLA RICHIESTA ------------------------------ */
export function temaDaRichiesta(request) {
  const c = (request && request.headers && request.headers.get('Cookie')) || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + COOKIE_TEMA + '=(light|dark)'));
  return m && m[1] === 'light' ? 'chiaro' : 'scuro';
}

// Valori di ciascun tema (vuoto nel tema chiaro = uguale al tema scuro)
export function valoriTema(base, tema) {
  const b = base || {};
  const scelto = (k, riserva) => (hexOk(b[k]) ? b[k] : riserva);
  if (tema === 'chiaro') {
    const primario = scelto('chiaro_colore_primario', scelto('colore_primario', '#D98295'));
    const aree = {}; AREE.forEach(n => { aree[n] = scelto('chiaro_colore_area_' + n, scelto('colore_area_' + n, '#334155')); });
    return {
      tema, primario, aree,
      testo: scelto('chiaro_colore_testo_primario', '#0F172A'), testo2: scelto('chiaro_colore_testo_secondario', '#475569'),
      sfondo: scelto('sfondo_chiaro', SFONDO_PAGINA.chiaro),
      logo: (b.logo_url || b.logo_negativo_url || LOGO_RISERVA),
      barraH: num(b.logo_chiaro_barra_h, 30, 200, num(b.logo_size, 30, 200, 80)), barraZoom: num(b.logo_chiaro_barra_zoom, 50, 200, num(b.logo_zoom, 50, 200, 100)),
      accessoH: num(b.logo_chiaro_accesso_h, 30, 240, 90), moduliH: num(b.logo_chiaro_moduli_h, 24, 200, 56)
    };
  }
  const aree = {}; AREE.forEach(n => { aree[n] = scelto('colore_area_' + n, '#334155'); });
  return {
    tema: 'scuro', primario: scelto('colore_primario', '#D98295'), aree,
    testo: scelto('colore_testo_primario', '#F4F4F5'), testo2: scelto('colore_testo_secondario', '#A1A1AA'),
    sfondo: scelto('sfondo_scuro', SFONDO_PAGINA.scuro),
    logo: (b.logo_negativo_url || b.logo_url || LOGO_RISERVA),
    barraH: num(b.logo_size, 30, 200, 80), barraZoom: num(b.logo_zoom, 50, 200, 100),
    accessoH: num(b.logo_scuro_accesso_h, 30, 240, 90), moduliH: num(b.logo_scuro_moduli_h, 24, 200, 56)
  };
}

/**
 * Restituisce le impostazioni "viste" nel tema della richiesta. Le chiavi originali restano in `_base`
 * (6.2 e le email usano sempre `_base`, così il tema di chi lavora non cambia mai i dati salvati né le email).
 * Chiavi calcolate: testo_primario / su_primario, testo_area_N / su_area_N, logo_tema_url, logo_barra_h,
 * logo_barra_zoom, logo_accesso_h, logo_moduli_h, testo_base, _tema.
 */
export function applicaTema(settings, tema) {
  const base = (settings && settings._base) || settings || {};
  const v = valoriTema(base, tema);
  const sfondo = SFONDO[v.tema];
  const out = { ...base, _base: base, _tema: v.tema };
  out.colore_primario = v.primario;
  out.colore_testo_primario = v.testo;
  out.colore_testo_secondario = v.testo2;
  AREE.forEach(n => {
    out['colore_area_' + n] = v.aree[n];
    out['testo_area_' + n] = leggibileSu(v.aree[n], sfondo);
    out['su_area_' + n] = testoSu(v.aree[n]);
  });
  out.testo_primario = leggibileSu(v.primario, sfondo);
  out.su_primario = testoSu(v.primario);
  out.testo_secondario_leggibile = leggibileSu(v.testo2, sfondo);
  out.logo_tema_url = v.logo;
  out.logo_barra_h = v.barraH; out.logo_barra_zoom = v.barraZoom;
  out.logo_accesso_h = v.accessoH; out.logo_moduli_h = v.moduliH;
  out.testo_base = num(base.testo_base, TESTO_BASE_MIN, TESTO_BASE_MAX, 100);
  // Sfondo pagina di entrambi i temi (il pulsante ☀️/🌙 cambia tema senza ricaricare): se illeggibile si usa quello di partenza
  ['scuro', 'chiaro'].forEach(t => {
    const vt = t === v.tema ? v : valoriTema(base, t);
    out['sfondo_pagina_' + t] = sfondoValido(vt.sfondo, vt.testo, leggibileSu(vt.testo2, SFONDO[t]), t) ? vt.sfondo : SFONDO_PAGINA[t];
  });
  return out;
}

/* ------------------------------ PEZZI COMUNI DELLE PAGINE ------------------------------ */
/**
 * Da mettere SUBITO dopo <head>: applica la dimensione del testo prima che la pagina compaia.
 * contesto 'admin': il tema arriva dal server (cookie); se il dispositivo ha una scelta diversa salvata, la riallinea.
 * contesto 'pubblico': tema da localStorage, altrimenti dalla preferenza del sistema operativo (html.light-theme).
 */
export function testaAccessibile(settings, contesto = 'admin') {
  const s = settings || {};
  const baseTesto = num(s.testo_base ?? (s._base && s._base.testo_base), TESTO_BASE_MIN, TESTO_BASE_MAX, 100);
  const temaServer = s._tema === 'chiaro' ? 'light' : 'dark';
  const v = s._tema === 'chiaro' ? { t2: s.testo_secondario_leggibile || '#475569' } : { t2: s.testo_secondario_leggibile || '#A1A1AA' };
  return `${cssFont(s, contesto)}
  <script>
    (function () {
      var d = document.documentElement, f = parseInt(localStorage.getItem('gestionale_testo') || '100', 10);
      if (!(f >= 90 && f <= 200)) f = 100;
      d.setAttribute('data-testo-base', '${baseTesto}');
      d.style.fontSize = Math.min(250, ${baseTesto} * f / 100) + '%';
      // Pacchetto I1-bis: A− A A+ ingrandiscono il contenuto, la barra superiore resta della stessa misura
      d.style.setProperty('--a11y-controzoom', String(100 / f));
      var salvato = localStorage.getItem('gestionale_theme');
      var scrivi = function (t) { document.cookie = '${COOKIE_TEMA}=' + t + '; Path=/; Max-Age=31536000; SameSite=Lax'; };
      ${contesto === 'admin'
        ? `if (salvato && salvato !== '${temaServer}') { scrivi(salvato); location.reload(); }`
        : `var t = salvato || (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
      if (t === 'light') d.classList.add('light-theme');
      if (document.cookie.indexOf('${COOKIE_TEMA}=' + t) === -1) scrivi(t);`}
    })();
  </script>
  <style>
    :root { --testo-secondario: ${v.t2}; }
    .salta-contenuto { position:absolute; left:-9999px; top:0.5rem; z-index:100000; background:#ffffff; color:#121214; padding:0.6rem 1rem; border-radius:8px; font-weight:700; text-decoration:none; border:2px solid #121214; }
    .salta-contenuto:focus { left:0.5rem; }
    :where(a, button, input, select, textarea, summary, [tabindex], [role="button"]):focus-visible { outline:3px solid #60A5FA !important; outline-offset:2px !important; box-shadow:0 0 0 5px rgba(15,23,42,0.85) !important; }
    body.light-theme :where(a, button, input, select, textarea, summary, [tabindex], [role="button"]):focus-visible,
    html.light-theme :where(a, button, input, select, textarea, summary, [tabindex], [role="button"]):focus-visible { outline-color:#1D4ED8 !important; box-shadow:0 0 0 5px #ffffff !important; }
    @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration:0.01ms !important; animation-iteration-count:1 !important; transition-duration:0.01ms !important; scroll-behavior:auto !important; } }
    .sr-only { position:absolute !important; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }
    .a11y-testo { display:inline-flex; align-items:center; gap:0.25rem; }
    .a11y-testo button { min-width:2.25rem; height:2.25rem; padding:0 0.45rem; border-radius:8px; border:1px solid #3f3f46; background:#181922; color:#f4f4f5; cursor:pointer; font-weight:700; font-family:inherit; line-height:1; font-size:0.9rem; }
    .a11y-testo button[data-testo="-1"] { font-size:0.78rem; } .a11y-testo button[data-testo="1"] { font-size:1.05rem; }
    .a11y-testo button:hover { border-color:currentColor; }
    .a11y-testo-val { font-size:0.75rem; min-width:2.6rem; text-align:center; color:var(--testo-secondario); font-variant-numeric:tabular-nums; }
    body.light-theme .a11y-testo-val, html.light-theme .a11y-testo-val { color:#475569; }
    body.light-theme .a11y-testo button, html.light-theme .a11y-testo button { background:#f1f5f9; border-color:#94a3b8; color:#0f172a; }
    /* Grigi troppo tenui scritti nei moduli -> colore "testo secondario" del tema (contrasto ≥ 4.5:1) */
    body:not(.light-theme) [style*="color:#71717a"], body:not(.light-theme) [style*="color: #71717a"],
    body:not(.light-theme) [style*="color:#52525b"], body:not(.light-theme) [style*="color: #52525b"],
    body:not(.light-theme) [style*="color: rgb(113, 113, 122)"], body:not(.light-theme) [style*="color: rgb(82, 82, 91)"],
    body:not(.light-theme) .sidebar-brand-sub, body:not(.light-theme) .brand-card-subtitle, body:not(.light-theme) .form-hint { color:var(--testo-secondario) !important; }
    body:not(.light-theme) [style*="color:#ef4444"], body:not(.light-theme) [style*="color: #ef4444"], body:not(.light-theme) [style*="color: rgb(239, 68, 68)"] { color:#f87171 !important; }
  </style>`;
}

export function linkSaltaContenuto(destinazione = '#contenuto') {
  return `<a class="salta-contenuto" href="${destinazione}">Salta al contenuto principale</a>`;
}

// Pulsanti A− A A+ (stesso comportamento ovunque, scelta ricordata sul dispositivo)
export function controlliTesto() {
  return `<div class="a11y-testo" role="group" aria-label="Dimensione del testo">
    <button type="button" data-testo="-1" title="Riduci il testo">A−<span class="sr-only"> riduci il testo</span></button>
    <button type="button" data-testo="0" title="Dimensione normale">A<span class="sr-only"> dimensione normale del testo</span></button>
    <button type="button" data-testo="1" title="Ingrandisci il testo">A+<span class="sr-only"> ingrandisci il testo</span></button>
    <span class="a11y-testo-val" aria-live="polite"></span>
  </div>`;
}

export const scriptControlliTesto = `
  <script>
    (function () {
      var P = ${JSON.stringify(PASSI_TESTO)}, d = document.documentElement;
      function attuale() { var f = parseInt(localStorage.getItem('gestionale_testo') || '100', 10); return P.indexOf(f) >= 0 ? f : 100; }
      function applica(f) {
        var base = parseInt(d.getAttribute('data-testo-base') || '100', 10);
        d.style.fontSize = Math.min(250, base * f / 100) + '%';
        d.style.setProperty('--a11y-controzoom', String(100 / f));
        localStorage.setItem('gestionale_testo', String(f));
        document.querySelectorAll('.a11y-testo-val').forEach(function (e) { e.textContent = f + '%'; });
        document.querySelectorAll('.a11y-testo [data-testo="-1"]').forEach(function (b) { b.disabled = f === P[0]; });
        document.querySelectorAll('.a11y-testo [data-testo="1"]').forEach(function (b) { b.disabled = f === P[P.length - 1]; });
      }
      document.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('.a11y-testo [data-testo]'); if (!b) return;
        var dir = parseInt(b.getAttribute('data-testo'), 10), i = P.indexOf(attuale());
        applica(dir === 0 ? 100 : P[Math.max(0, Math.min(P.length - 1, i + dir))]);
      });
      applica(attuale());
    })();
  </script>`;

/* ------------------------------ PAGINE SEMPLICI (accesso, recupero password, accessibilità) ------------------------------ */
export function paginaSemplice({ settings, titolo, corpo, largo = false, indietro = largo }) {
  const s = settings || {};
  const scuro = applicaTema(s, 'scuro'), chiaro = applicaTema(s, 'chiaro');
  const nome = esc(s.nome_aps || 'Cervelli in Affitto APS');
  return `<!DOCTYPE html>
<html lang="it">
<head>
  ${testaAccessibile(s, 'pubblico')}
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex">
  <title>${esc(titolo)} - ${nome}</title>
  <style>
    :root { --primary:${scuro.colore_primario}; --primary-testo:${scuro.testo_primario}; --su-primary:${scuro.su_primario}; --bg:#0b0c10; --card:#111218; --field:#181922; --text:${scuro.colore_testo_primario}; --muted:${scuro.testo_secondario_leggibile}; --border:#3f3f46; }
    html.light-theme { --primary:${chiaro.colore_primario}; --primary-testo:${chiaro.testo_primario}; --su-primary:${chiaro.su_primario}; --bg:#f8fafc; --card:#ffffff; --field:#ffffff; --text:${chiaro.colore_testo_primario}; --muted:${chiaro.testo_secondario_leggibile}; --border:#94a3b8; }
    * { box-sizing:border-box; margin:0; padding:0; }
    body { font-family:'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:var(--bg); color:var(--text); min-height:100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:1rem; line-height:1.5; }
    .strumenti { position:fixed; top:0.75rem; right:0.75rem; display:flex; gap:0.4rem; align-items:center; }
    .theme-btn { width:2.25rem; height:2.25rem; border-radius:8px; border:1px solid var(--border); background:var(--card); color:var(--text); cursor:pointer; font-size:1rem; }
    .theme-btn .sun { display:none; } html.light-theme .theme-btn .sun { display:inline; } html.light-theme .theme-btn .moon { display:none; }
    main { width:100%; max-width:${largo ? '760px' : '420px'}; margin-top:3rem; }
    .card { background:var(--card); border:1px solid var(--border); border-radius:12px; padding:2rem; box-shadow:0 10px 30px rgba(0,0,0,0.25); }
    .logo { display:block; margin:0 auto 0.75rem; width:auto; max-width:100%; object-fit:contain; }
    .logo-chiaro { display:none; } html.light-theme .logo-chiaro { display:block; } html.light-theme .logo-scuro { display:none; }${STILE_LOGO_HOME}
    h1 { font-size:1.4rem; text-align:center; margin-bottom:0.25rem; }
    h2 { font-size:1.1rem; margin:1.4rem 0 0.4rem; }
    .sotto { font-size:0.95rem; color:var(--muted); text-align:center; margin-bottom:1.5rem; }
    p, li { font-size:0.95rem; } ul { padding-left:1.2rem; margin:0.4rem 0; } li { margin:0.25rem 0; }
    .gruppo { margin-bottom:1.1rem; }
    label { display:block; font-size:0.9rem; font-weight:600; margin-bottom:0.35rem; }
    input { width:100%; padding:0.75rem 0.9rem; background:var(--field); border:1px solid var(--border); border-radius:8px; color:var(--text); font-size:1rem; font-family:inherit; }
    .btn { width:100%; padding:0.85rem; background:var(--primary); color:var(--su-primary); border:none; border-radius:8px; font-weight:700; cursor:pointer; margin-top:0.75rem; font-size:1rem; font-family:inherit; }
    .btn:hover { filter:brightness(1.08); }
    a { color:var(--primary-testo); }
    .link-centro { display:block; text-align:center; margin-top:1.2rem; font-size:0.95rem; }
    .avviso { padding:0.75rem 0.9rem; border-radius:8px; font-size:0.92rem; margin-bottom:1.25rem; border:1px solid; }
    .avviso.err { background:rgba(239,68,68,0.12); border-color:#ef4444; color:#fca5a5; } html.light-theme .avviso.err { color:#991b1b; background:#fee2e2; }
    .avviso.ok { background:rgba(16,185,129,0.12); border-color:#10b981; color:#6ee7b7; } html.light-theme .avviso.ok { color:#065f46; background:#d1fae5; }
    .torna { display:inline-flex; align-items:center; gap:0.35rem; margin:0 0 0.75rem; padding:0.5rem 0.9rem; border:1px solid var(--border); border-radius:8px; background:var(--card); color:var(--text); text-decoration:none; font-weight:600; font-size:0.92rem; }
    .torna:hover { border-color:var(--primary); }
    footer { margin-top:1.5rem; font-size:0.85rem; color:var(--muted); text-align:center; }${STILE_SOCIAL}
    .pw-box { position:relative; }
    .pw-box input { padding-right:3rem; }
    .pw-occhio { position:absolute; top:50%; right:0.35rem; transform:translateY(-50%); width:2.4rem; height:2.4rem; display:flex; align-items:center; justify-content:center; background:transparent; border:none; border-radius:6px; color:var(--muted); cursor:pointer; }
    .pw-occhio:hover { color:var(--text); }
    .pw-occhio:focus-visible { outline:3px solid #60A5FA; outline-offset:1px; }
  </style>
</head>
<body>
  ${linkSaltaContenuto()}
  <div class="strumenti">${controlliTesto()}<button type="button" class="theme-btn" onclick="cambiaTema()" aria-label="Cambia tema chiaro o scuro" title="Tema chiaro / scuro"><span class="sun" aria-hidden="true">☀️</span><span class="moon" aria-hidden="true">🌙</span></button></div>
  <main id="contenuto">
    ${indietro ? `<a href="/" class="torna" onclick="try { if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) { history.back(); return false; } } catch (e) {} return true;">← Torna indietro</a>` : ''}
    <div class="card">
      ${linkLogoHome(imgLogo(scuro.logo_tema_url, 'logo logo-scuro', scuro.logo_accesso_h) + imgLogo(chiaro.logo_tema_url, 'logo logo-chiaro', chiaro.logo_accesso_h), s.nome_aps)}
      ${corpo}
    </div>
    <footer>${iconeSocialHtml(s._base || s)}${rigaDati(s._base || s, 'pubblico') ? `<div style="margin-bottom:0.4rem;">${rigaDati(s._base || s, 'pubblico')}</div>` : ''}<a href="/privacy">Privacy</a> &bull; <a href="/cookie">Cookie</a> &bull; <a href="/accessibilita">Accessibilità</a></footer>
  </main>
  ${scriptCambiaTemaPubblico}
  ${scriptControlliTesto}
  ${scriptOcchioPassword}
</body>
</html>`;
}

// Occhietto «mostra/nascondi password» su ogni campo password (accesso, nuova password, ripeti, primo accesso)
const OCCHIO_APERTO = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const OCCHIO_CHIUSO = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a10 10 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
export const scriptOcchioPassword = `
  <script>
    (function () {
      var aperto = ${JSON.stringify(OCCHIO_APERTO)}, chiuso = ${JSON.stringify(OCCHIO_CHIUSO)};
      document.querySelectorAll('input[type="password"]').forEach(function (inp) {
        var box = document.createElement('div');
        box.className = 'pw-box';
        inp.parentNode.insertBefore(box, inp);
        box.appendChild(inp);
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'pw-occhio';
        b.innerHTML = aperto;
        b.setAttribute('aria-label', 'Mostra la password');
        b.setAttribute('aria-pressed', 'false');
        b.title = 'Mostra la password';
        b.addEventListener('click', function () {
          var mostra = inp.type === 'password';
          inp.type = mostra ? 'text' : 'password';
          b.innerHTML = mostra ? chiuso : aperto;
          b.setAttribute('aria-pressed', mostra ? 'true' : 'false');
          b.setAttribute('aria-label', mostra ? 'Nascondi la password' : 'Mostra la password');
          b.title = mostra ? 'Nascondi la password' : 'Mostra la password';
          inp.focus();
        });
        box.appendChild(b);
        // Prima di inviare il modulo la password torna nascosta (il browser non la salva in chiaro nella cronologia dei campi)
        if (inp.form) inp.form.addEventListener('submit', function () { inp.type = 'password'; });
      });
    })();
  </script>`;

export const scriptCambiaTemaPubblico = `
  <script>
    function cambiaTema() {
      var chiaro = document.documentElement.classList.toggle('light-theme');
      var t = chiaro ? 'light' : 'dark';
      localStorage.setItem('gestionale_theme', t);
      document.cookie = '${COOKIE_TEMA}=' + t + '; Path=/; Max-Age=31536000; SameSite=Lax';
    }
  </script>`;

/* ------------------------------ DICHIARAZIONE DI ACCESSIBILITÀ ------------------------------ */
export function paginaAccessibilita(settings) {
  const s = settings || {};
  const nome = esc(s.nome_aps || 'Cervelli in Affitto APS');
  const email = esc(s.email_contatto || '');
  const corpo = `
      <h1>Dichiarazione di accessibilità</h1>
      <p class="sotto">${nome} · ultima revisione ${DATA_REVISIONE_ACCESSIBILITA}</p>
      <p>${nome} si impegna, volontariamente, a rendere accessibili a tutte le persone, comprese quelle con disabilità, i propri moduli online e il proprio gestionale, prendendo come riferimento le linee guida internazionali <b>WCAG 2.1, livello AA</b>.</p>
      <h2>Stato di conformità</h2>
      <p><b>Parzialmente conforme.</b> Le pagine sono controllate con strumenti automatici e verifiche manuali; alcune parti potrebbero non rispettare ancora tutti i requisiti (vedi sotto).</p>
      <h2>Cosa puoi fare su queste pagine</h2>
      <ul>
        <li>Ingrandire o ridurre il testo con i pulsanti <b>A− A A+</b> in alto (la scelta viene ricordata su questo dispositivo); funziona anche lo zoom del browser fino al 200%.</li>
        <li>Scegliere il <b>tema chiaro o scuro</b> con il pulsante ☀️/🌙; alla prima visita viene seguita l'impostazione del tuo dispositivo.</li>
        <li>Usare tutte le funzioni <b>solo con la tastiera</b> (Tab, Maiusc+Tab, Invio, barra spaziatrice): l'elemento attivo è sempre evidenziato e il link «Salta al contenuto principale» compare al primo Tab.</li>
        <li>Usare un <b>lettore di schermo</b>: i campi hanno etichette, gli errori sono descritti a parole e annunciati, i passi del modulo vengono comunicati.</li>
        <li>Le animazioni si riducono automaticamente se il dispositivo lo richiede.</li>
      </ul>
      <h2>Limiti noti</h2>
      <ul>
        <li>Le immagini del logo sono decorative: il nome dell'associazione è sempre scritto anche come testo.</li>
        <li>I documenti stampabili (tessere, ricevute) sono pensati per la carta e non per i lettori di schermo.</li>
      </ul>
      <h2>Segnalazioni e richieste</h2>
      <p>Se trovi un ostacolo o ti serve un'informazione in un formato diverso, scrivici${email ? `: <a href="mailto:${email}">${email}</a>` : ''}. Ti risponderemo entro 30 giorni.</p>
      <h2>Cookie tecnici</h2>
      <p>Per ricordare tema e dimensione del testo usiamo solo un cookie tecnico (<code>${COOKIE_TEMA}</code>) e la memoria del browser: nessuna profilazione e nessun dato inviato a terzi.</p>`;
  return paginaSemplice({ settings: s, titolo: 'Dichiarazione di accessibilità', corpo, largo: true });
}

/* ------------------------------ 6.2: SCHEDA TEMI, LOGHI E LEGGIBILITÀ ------------------------------ */
export function cardTemiLoghi(base) {
  const b = base || {};
  const S = valoriTema(b, 'scuro'), C = valoriTema(b, 'chiaro');
  const testoBase = num(b.testo_base, TESTO_BASE_MIN, TESTO_BASE_MAX, 100);
  const campoColore = (id, nome, valore, etichetta, segnaposto = '') => `
      <div class="tl-campo">
        <label class="form-label" for="tl_${id}">${etichetta}</label>
        <div class="tl-colore">
          <input type="color" aria-label="${esc(etichetta)}: selettore" data-colore-per="tl_${id}" value="${hexOk(valore) ? valore : (hexOk(segnaposto) ? segnaposto : '#000000')}">
          <input type="text" class="form-input" id="tl_${id}" name="${nome}" value="${esc(valore || '')}" placeholder="${esc(segnaposto)}" maxlength="7" spellcheck="false" autocomplete="off">
        </div>
        <div class="tl-esito" data-esito-per="tl_${id}" aria-live="polite"></div>
      </div>`;
  const cursore = (id, nome, valore, min, max, etichetta, unita = 'px') => `
      <div class="tl-campo">
        <label class="form-label" for="tl_${id}">${etichetta}: <b data-val-per="tl_${id}">${valore}${unita}</b></label>
        <input type="range" id="tl_${id}" name="${nome}" min="${min}" max="${max}" value="${valore}" data-unita="${unita}" style="width:100%;">
      </div>`;
  const colonna = (t, V, pre) => {
    const chiaro = t === 'chiaro';
    return `
    <fieldset class="tl-col tl-${t}" data-tema="${t}">
      <legend>${chiaro ? '☀️ Tema chiaro' : '🌙 Tema scuro'}</legend>
      <div class="tl-campo">
        <label class="form-label" for="tl_${pre}logo">Indirizzo del logo ${chiaro ? '(usato anche nelle email e nelle stampe)' : '(versione per sfondi scuri)'}</label>
        <input type="url" class="form-input" id="tl_${pre}logo" name="${chiaro ? 'logo_url' : 'logo_negativo_url'}" value="${esc(chiaro ? (b.logo_url || '') : (b.logo_negativo_url || ''))}" placeholder="https://…" data-logo-per="${t}">
        <div class="form-hint">Consigliato: carica il file con il pulsante qui sotto, così il logo è servito dal nostro dominio.${chiaro ? '' : ' Se vuoto si usa il logo del tema chiaro.'}</div>
        ${/googleusercontent\.com|drive\.google\.com/i.test(chiaro ? (b.logo_url || '') : (b.logo_negativo_url || '')) ? `<div class="form-hint" role="alert" style="color:#f59e0b;font-weight:600;">⚠️ Questo logo è ancora su Google Drive: caricalo con «📤 Carica logo» e poi salva. Da Drive può smettere di vedersi senza preavviso.</div>` : ''}
        ${controlloCaricaLogo(t)}
      </div>
      <div class="tl-anteprima" aria-label="Anteprima del logo nella barra laterale">
        <div class="tl-palco" data-palco="${t}" style="height:${V.barraH}px;"><img alt="" src="${esc(V.logo)}" data-img="${t}" style="transform:scale(${V.barraZoom / 100});"></div>
        <div class="tl-nome" style="--c:${V.testo};">${esc(b.nome_aps || 'Cervelli in Affitto APS')}</div>
        <div class="tl-payoff" style="--c:${V.testo2};">${esc(b.payoff_aps || '')}</div>
        <span class="tl-pulsante" data-pulsante="${t}" style="--b:${V.primario};--c:${testoSu(V.primario)};">Pulsante d'esempio</span>
      </div>
      ${cursore(pre + 'barra_h', chiaro ? 'logo_chiaro_barra_h' : 'logo_size', V.barraH, 30, 200, 'Altezza logo nella barra laterale')}
      ${cursore(pre + 'barra_zoom', chiaro ? 'logo_chiaro_barra_zoom' : 'logo_zoom', V.barraZoom, 50, 200, 'Zoom logo nella barra laterale (ritaglia i bordi trasparenti)', '%')}
      ${cursore(pre + 'accesso_h', chiaro ? 'logo_chiaro_accesso_h' : 'logo_scuro_accesso_h', V.accessoH, 30, 240, 'Altezza logo nella pagina di accesso')}
      ${cursore(pre + 'moduli_h', chiaro ? 'logo_chiaro_moduli_h' : 'logo_scuro_moduli_h', V.moduliH, 24, 200, 'Altezza logo nei moduli pubblici')}
      <div class="tl-sottotitolo">Colori</div>
      ${chiaro
        ? campoColore('c_primario', 'chiaro_colore_primario', b.chiaro_colore_primario, 'Accento primario', S.primario)
          + campoColore('c_testo', 'chiaro_colore_testo_primario', b.chiaro_colore_testo_primario, 'Testo principale', '#0F172A')
          + campoColore('c_testo2', 'chiaro_colore_testo_secondario', b.chiaro_colore_testo_secondario, 'Testo secondario', '#475569')
          + campoColore('c_sfondo', 'sfondo_chiaro', b.sfondo_chiaro, 'Sfondo delle pagine', SFONDO_PAGINA.chiaro)
        : campoColore('s_primario', 'colore_primario', S.primario, 'Accento primario')
          + campoColore('s_testo', 'colore_testo_primario', S.testo, 'Testo principale')
          + campoColore('s_testo2', 'colore_testo_secondario', S.testo2, 'Testo secondario')
          + campoColore('s_sfondo', 'sfondo_scuro', b.sfondo_scuro, 'Sfondo delle pagine', SFONDO_PAGINA.scuro)}
      <div class="form-hint" style="margin-top:-0.4rem;">Sfondo vuoto = quello di partenza (${chiaro ? SFONDO_PAGINA.chiaro : SFONDO_PAGINA.scuro}). Uno sfondo che rende i testi poco leggibili non viene applicato.</div>
      ${chiaro ? `<p class="form-hint" style="margin-top:0.6rem;">🎨 I colori delle Macro-Aree, per il tema scuro e per quello chiaro, si scelgono nella scheda <a href="#macro-aree">3. Icone & Colori delle Macro-Aree</a>.</p>` : ''}
    </fieldset>`;
  };
  return `
  <style>
    .tl-griglia { display:grid; grid-template-columns:1fr 1fr; gap:1rem; }
    @media (max-width: 900px) { .tl-griglia { grid-template-columns:1fr; } }
    .tl-col { border:1px solid #3f3f46; border-radius:12px; padding:1rem 1.1rem; min-width:0; }
    .tl-col legend { padding:0 0.4rem; font-weight:700; font-size:1rem; }
    .tl-campo { margin-bottom:0.9rem; }
    .tl-colore { display:flex; gap:0.5rem; align-items:center; }
    .tl-colore input[type="color"] { width:2.6rem; height:2.4rem; border:1px solid #3f3f46; border-radius:6px; padding:2px; background:transparent; cursor:pointer; flex-shrink:0; }
    .tl-esito { font-size:0.78rem; margin-top:0.25rem; min-height:1em; }
    .tl-esito.ok { color:#34d399; } .tl-esito.no { color:#fbbf24; }
    body.light-theme .tl-esito.ok { color:#047857 !important; } body.light-theme .tl-esito.no { color:#92400e !important; }
    .tl-anteprima { border-radius:10px; padding:1rem; margin-bottom:1rem; text-align:center; border:1px solid #3f3f46; }
    .tl-scuro .tl-anteprima { background:#111218 !important; }
    .tl-chiaro .tl-anteprima { background:#ffffff !important; }
    .tl-palco { display:flex; align-items:center; justify-content:center; overflow:hidden; margin-bottom:0.4rem; }
    .tl-palco img { max-height:100%; max-width:100%; object-fit:contain; }
    .tl-nome { font-weight:700; font-family:'Outfit',sans-serif; color:var(--c) !important; }
    .tl-payoff { font-size:0.8rem; color:var(--c) !important; }
    body.light-theme .tl-col { border-color:#cbd5e1; }
    .tl-pulsante { background:var(--b); color:var(--c); display:inline-block; margin-top:0.6rem; padding:0.45rem 0.9rem; border-radius:8px; font-weight:700; font-size:0.85rem; }
    .tl-sottotitolo { font-weight:700; margin:1rem 0 0.6rem; padding-top:0.8rem; border-top:1px solid #3f3f46; }
    .tl-griglia-aree { display:grid; grid-template-columns:1fr 1fr; gap:0 0.8rem; }
    .tl-aree summary { cursor:pointer; font-weight:600; }
    .tl-testo-anteprima { border:1px dashed #3f3f46; border-radius:10px; padding:0.9rem 1rem; margin-top:0.6rem; }
  </style>
  <div class="brand-card" id="temi-loghi">
    <div class="brand-card-title"><span aria-hidden="true">🌗</span><span>Temi, loghi e leggibilità</span></div>
    <div class="brand-card-subtitle">Ogni tema ha il suo logo, le sue dimensioni e i suoi colori. Sotto ogni colore trovi il controllo del contrasto (minimo di legge per l'accessibilità: 4,5 a 1).</div>
    <div class="tl-griglia">${colonna('scuro', S, 's_')}${colonna('chiaro', C, 'c_')}</div>
    <div class="tl-sottotitolo">🔠 Dimensione del testo di base</div>
    ${cursore('testo_base', 'testo_base', testoBase, TESTO_BASE_MIN, TESTO_BASE_MAX, 'Dimensione per tutta l\'associazione (gestionale e pagine pubbliche)', '%')}
    <div class="tl-testo-anteprima" id="tl_testo_prova"><b>Anteprima:</b> Domanda di ammissione a socio — il Consiglio Direttivo esaminerà la richiesta.</div>
    <p class="form-hint" style="margin-top:0.5rem;">Ogni persona può poi ingrandire o ridurre il testo sul proprio dispositivo con i pulsanti A− A A+ in alto.</p>
  </div>
  <script>
  (function () {
    var SF = { scuro: '#111218', chiaro: '#FFFFFF' };
    function rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
    function lum(h) { return rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
    function cr(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
    function ok(h) { return /^#[0-9a-f]{6}$/i.test(h); }
    function drive(u) { u = (u || '').trim(); var m = u.match(/\\/file\\/d\\/([^/?]+)/) || u.match(/[?&]id=([^&]+)/); return m ? 'https://lh3.googleusercontent.com/d/' + m[1] : u; }
    function suColore(h) { return cr('#FFFFFF', h) >= cr('#121214', h) ? '#FFFFFF' : '#121214'; }
    function esito(input) {
      var box = document.querySelector('[data-esito-per="' + input.id + '"]'); if (!box) return;
      var tema = input.closest('[data-tema]').getAttribute('data-tema');
      var v = input.value.trim() || input.placeholder;
      if (!ok(v)) { box.textContent = input.value.trim() ? 'Scrivi il colore nel formato #RRGGBB.' : ''; box.className = 'tl-esito'; return; }
      if (/sfondo/.test(input.id)) {
        var col = input.closest('[data-tema]');
        var tp = col.querySelector('[name$="colore_testo_primario"]'), ts = col.querySelector('[name$="colore_testo_secondario"]');
        var vt = (tp.value.trim() || tp.placeholder), vs = (ts.value.trim() || ts.placeholder);
        var lu = lum(v), tipoOk = tema === 'chiaro' ? lu >= 0.6 : lu <= 0.04;
        var c1 = ok(vt) ? cr(vt, v) : 21, c2 = ok(vs) ? cr(vs, v) : 21, buono = tipoOk && c1 >= 4.5 && c2 >= 4.5;
        box.textContent = !tipoOk ? '✗ Troppo ' + (tema === 'chiaro' ? 'scuro' : 'chiaro') + ' per il tema ' + tema + ': non verrà applicato.'
          : 'Testo principale ' + c1.toFixed(1).replace('.', ',') + ':1 · secondario ' + c2.toFixed(1).replace('.', ',') + ':1 ' + (buono ? '✓ leggibile' : '✗ poco leggibile: non verrà applicato');
        box.className = 'tl-esito ' + (buono ? 'ok' : 'no');
        var pr = col.querySelector('.tl-anteprima'); if (pr) pr.style.setProperty('background', buono ? v : '', 'important');
        return;
      }
      var c = cr(v, SF[tema]);
      var txt = 'Contrasto con lo sfondo ' + c.toFixed(1).replace('.', ',') + ':1 ';
      if (/primario/.test(input.id) || /area/.test(input.id)) txt += c >= 4.5 ? '✓ leggibile anche come testo' : '· come testo verrà schiarito/scurito in automatico';
      else txt += c >= 4.5 ? '✓ conforme (AA)' : '✗ insufficiente: scegli un colore più ' + (tema === 'scuro' ? 'chiaro' : 'scuro');
      box.textContent = txt; box.className = 'tl-esito ' + (c >= 4.5 ? 'ok' : 'no');
      if (/primario/.test(input.id)) { var p = document.querySelector('[data-pulsante="' + tema + '"]'); if (p) { p.style.setProperty('--b', v); p.style.setProperty('--c', suColore(v)); } }
    }
    document.querySelectorAll('#temi-loghi [data-colore-per]').forEach(function (pk) {
      var t = document.getElementById(pk.getAttribute('data-colore-per'));
      pk.addEventListener('input', function () { t.value = pk.value.toUpperCase(); esito(t); });
      t.addEventListener('input', function () { var v = t.value.trim(); if (v && v[0] !== '#') v = '#' + v; if (ok(v)) pk.value = v; esito(t);
        if (/testo/.test(t.id)) { var sf = t.closest('[data-tema]').querySelector('[name^="sfondo_"]'); if (sf) esito(sf); } });
      esito(t);
    });
    document.querySelectorAll('#temi-loghi input[type="range"]').forEach(function (r) {
      var lab = document.querySelector('[data-val-per="' + r.id + '"]');
      r.addEventListener('input', function () {
        if (lab) lab.textContent = r.value + r.getAttribute('data-unita');
        var tema = r.closest('[data-tema]') ? r.closest('[data-tema]').getAttribute('data-tema') : null;
        if (/barra_h$/.test(r.id) && tema) document.querySelector('[data-palco="' + tema + '"]').style.height = r.value + 'px';
        if (/barra_zoom$/.test(r.id) && tema) document.querySelector('[data-img="' + tema + '"]').style.transform = 'scale(' + (r.value / 100) + ')';
        if (r.id === 'tl_testo_base') document.getElementById('tl_testo_prova').style.fontSize = (r.value / 100) + 'rem';
      });
    });
    document.querySelectorAll('#temi-loghi [data-logo-per]').forEach(function (i) {
      i.addEventListener('change', function () { i.value = drive(i.value); var img = document.querySelector('[data-img="' + i.getAttribute('data-logo-per') + '"]'); if (img && i.value) img.src = i.value; });
    });
  })();
  </script>`;
}