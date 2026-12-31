// src/shared/legenda-colori.js
// PACCHETTO I1-ter (29/12/2026) — Legenda colori unica del gestionale.
// Decisione del Presidente del 29/12/2026: il colore appartiene al SIGNIFICATO (Minore, In attesa, In regola…),
// non al singolo contatore. Si sceglie in 6.2 (scheda «Legenda colori», chiave legenda_colori in D1) e vale da solo
// per contatori e bollini di ogni pagina. Il colore scelto viene schiarito (tema scuro) o scurito (tema chiaro)
// quanto basta per restare leggibile: contrasto minimo 4,5:1 (WCAG AA, Bibbia § 3.2).
// Ogni pagina nuova: usa contatore()/rigaContatori() e aggiunge le sue voci a PAGINE_LEGENDA.

export const SIGNIFICATI = {
  // Soci e domande
  totale:        { etichetta: 'Totale soci',          descrizione: 'Soci ammessi nel Libro Soci',                 colore: '#34d399', gruppo: 'Soci e domande' },
  ordinario:     { etichetta: 'Ordinario',            descrizione: 'Socio o candidato maggiorenne',              colore: '#60a5fa', gruppo: 'Soci e domande' },
  minore:        { etichetta: 'Minore',               descrizione: 'Socio o candidato minorenne, con tutore',     colore: '#f59e0b', gruppo: 'Soci e domande' },
  sostenitore:   { etichetta: 'Sostenitore',          descrizione: 'Socio con quota sostenitore',                 colore: '#f472b6', gruppo: 'Soci e domande' },
  in_attesa:     { etichetta: 'In attesa',            descrizione: 'Domanda in attesa della delibera del Consiglio Direttivo', colore: '#22d3ee', gruppo: 'Soci e domande' },
  cartacea:      { etichetta: 'Cartacea',             descrizione: 'Domanda presentata su carta e registrata dalla segreteria', colore: '#a78bfa', gruppo: 'Soci e domande' },
  // Volontari
  volontario:    { etichetta: 'Volontario non occasionale', descrizione: 'Volontario stabile del Registro (art. 17 CTS)', colore: '#2dd4bf', gruppo: 'Volontari' },
  occasionale:   { etichetta: 'Volontario occasionale',     descrizione: 'Volontario occasionale del Registro',            colore: '#38bdf8', gruppo: 'Volontari' },
  cessato:       { etichetta: 'Cessato',              descrizione: 'Non più attivo, resta nel registro',          colore: '#a1a1aa', gruppo: 'Volontari' },
  // Stati di controllo
  in_regola:     { etichetta: 'In regola',            descrizione: 'Verificato, registrato, versato: niente da fare', colore: '#10b981', gruppo: 'Stati di controllo' },
  da_controllare:{ etichetta: 'Da controllare',       descrizione: 'Serve un controllo o un documento in più',    colore: '#fb923c', gruppo: 'Stati di controllo' },
  urgente:       { etichetta: 'Da regolarizzare',     descrizione: 'Manca qualcosa di obbligatorio',               colore: '#ef4444', gruppo: 'Stati di controllo' },
  informativo:   { etichetta: 'Informativo',          descrizione: 'Numero di riepilogo, senza giudizio',          colore: '#e4e4e7', gruppo: 'Stati di controllo' }
};

// Voci della legenda mostrate dall'icona 🎨 in ogni pagina (pagina → significati usati)
export const PAGINE_LEGENDA = {
  dashboard: ['totale', 'minore', 'in_attesa', 'in_regola', 'urgente'],
  '1-1': ['in_attesa', 'ordinario', 'minore', 'cartacea'],
  '1-2': ['totale', 'ordinario', 'minore', 'sostenitore', 'cartacea'],
  '1-3': ['volontario', 'occasionale', 'in_regola', 'da_controllare', 'cessato'],
  '1-4': ['minore', 'in_regola', 'da_controllare', 'urgente', 'informativo'],
  '1-5': ['totale', 'in_regola', 'urgente', 'informativo']
};

const HEX = /^#[0-9a-f]{6}$/i;

// ---------- Colori e contrasto ----------
function rgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function hex([r, g, b]) { return '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join(''); }
function lum(h) {
  return rgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); })
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
}
export function contrasto(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function mescola(a, b, t) { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); }
// Schiarisce (verso il bianco) o scurisce (verso il nero) finché il testo è leggibile sullo sfondo
// sfondo può essere un elenco: il colore deve restare leggibile su tutti (sfondo della scheda e sfondo tinto del bollino)
export function leggibile(colore, sfondo, verso) {
  if (!HEX.test(colore)) return colore;
  const sfondi = Array.isArray(sfondo) ? sfondo : [sfondo];
  for (let t = 0; t <= 1.0001; t += 0.05) { const c = mescola(colore, verso, t); if (sfondi.every(f => contrasto(c, f) >= 4.5)) return c; }
  return verso;
}
// Sfondo del bollino: 15% del colore sopra la scheda (come color-mix nello stile)
export const sfondoBollino = (colore, sfondo) => (HEX.test(colore) ? mescola(sfondo, colore, 0.15) : sfondo);
export const SFONDO_SCURO = '#181920';
export const SFONDO_CHIARO = '#ffffff';

// Colori in vigore: quelli scelti in 6.2 (legenda_colori), altrimenti i predefiniti
export function coloriLegenda(settings = {}) {
  let scelti = {};
  try { scelti = JSON.parse(settings.legenda_colori || '{}') || {}; } catch (_) { scelti = {}; }
  const out = {};
  for (const [k, v] of Object.entries(SIGNIFICATI)) {
    const c = HEX.test(String(scelti[k] || '')) ? String(scelti[k]).toLowerCase() : v.colore;
    out[k] = {
      scelto: c,
      scuro: leggibile(c, [SFONDO_SCURO, sfondoBollino(c, SFONDO_SCURO)], '#ffffff'),
      chiaro: leggibile(c, [SFONDO_CHIARO, sfondoBollino(c, SFONDO_CHIARO)], '#000000')
    };
  }
  return out;
}

// Salvataggio da 6.2: i campi lg_<chiave> diventano un solo JSON. Colori non validi scartati.
export function legendaDaForm(formData) {
  const out = {};
  let trovati = false;
  for (const k of Object.keys(SIGNIFICATI)) {
    const v = formData.get('lg_' + k);
    if (v === null) continue;
    trovati = true;
    const c = String(v).trim().toLowerCase();
    if (HEX.test(c) && c !== SIGNIFICATI[k].colore) out[k] = c;
  }
  return trovati ? JSON.stringify(out) : null;
}

// ---------- Stile comune (va una volta nella cornice: shell-admin.js) ----------
export function stileLegenda(settings = {}) {
  const c = coloriLegenda(settings);
  const varsScuro = Object.entries(c).map(([k, v]) => `--lg-${k}:${v.scuro};--lg-${k}-base:${v.scelto};`).join('');
  const varsChiaro = Object.entries(c).map(([k, v]) => `--lg-${k}:${v.chiaro};`).join('');
  const pill = Object.keys(c).map(k => `.lg-pill-${k}{--lg:var(--lg-${k});--lgb:var(--lg-${k}-base);}.cnt-${k}{--lg:var(--lg-${k});--lgb:var(--lg-${k}-base);}`).join('');
  return `
      :root { ${varsScuro} }
      body.light-theme { ${varsChiaro} }
      ${pill}
      /* Contatori: stesso disegno in tutto il gestionale */
      .contatori { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:.8rem; margin-bottom:1.25rem; }
      .contatore { display:block; background:#181920; border:1px solid #272a37; border-left:4px solid var(--lgb, #3f3f46); border-radius:10px; padding:1rem 1.1rem; text-decoration:none; color:inherit; }
      a.contatore { transition:border-color .15s, transform .15s; }
      a.contatore:hover { border-color:var(--lgb, #3f3f46); transform:translateY(-1px); }
      a.contatore:focus-visible { outline:3px solid #60A5FA; outline-offset:2px; }
      .contatore-etichetta { color:#a1a1aa; font-size:.76rem; font-weight:600; text-transform:uppercase; letter-spacing:.04em; }
      .contatore-valore { color:var(--lg, #f4f4f5); font-size:1.7rem; font-weight:800; margin-top:.3rem; line-height:1.15; }
      .contatore-nota { color:#a1a1aa; font-size:.76rem; margin-top:.25rem; }
      body.light-theme .admin-content-scroll .contatore { background:#ffffff !important; border-color:#e2e8f0 !important; border-left:4px solid var(--lgb, #94a3b8) !important; }
      body.light-theme .admin-content-scroll .contatore-etichetta, body.light-theme .admin-content-scroll .contatore-nota { color:#475569 !important; }
      body.light-theme .admin-content-scroll .contatore-valore { color:var(--lg, #0f172a) !important; }
      /* Bollini: maiuscolo, una sola riga, colore dalla legenda */
      .lg-pill { display:inline-flex; align-items:center; gap:.3rem; white-space:nowrap; border-radius:999px; padding:.22rem .6rem; font-size:.72rem; font-weight:700; text-transform:uppercase; letter-spacing:.03em; line-height:1.2;
        color:var(--lg); background:color-mix(in srgb, var(--lgb) 15%, transparent); border:1px solid color-mix(in srgb, var(--lgb) 40%, transparent); }
      body.light-theme .admin-content-scroll .lg-pill { color:var(--lg) !important; background:color-mix(in srgb, var(--lgb) 15%, #ffffff) !important; }
      /* Riga raggiunta da un link «Vai alla domanda / al socio» (Pacchetto I1-ter) */
      @keyframes rigaLampeggia { 0%, 100% { box-shadow: inset 4px 0 0 #fbbf24; } 50% { box-shadow: inset 4px 0 0 #fbbf24, 0 0 0 3px rgba(251,191,36,.45); } }
      tr.riga-evidenziata > td { background: rgba(251,191,36,.12) !important; }
      tr.riga-evidenziata { animation: rigaLampeggia 1.2s ease-in-out 3; box-shadow: inset 4px 0 0 #fbbf24; }
      body.light-theme tr.riga-evidenziata > td { background: #fef3c7 !important; }
      @media (prefers-reduced-motion: reduce) { tr.riga-evidenziata { animation: none; } }
      /* Pacchetto I1-quater: riga trovata ben visibile — bordo ambra spesso che pulsa, fondo pieno finché non la tocchi */
      @keyframes rigaTrovata { 0%, 100% { outline-color: #f59e0b; } 50% { outline-color: rgba(245,158,11,.15); } }
      tr.riga-trovata { outline: 3px solid #f59e0b; outline-offset: -3px; animation: rigaTrovata .8s ease-in-out 5; }
      tr.riga-trovata > td { background: rgba(245,158,11,.28) !important; }
      body.light-theme tr.riga-trovata > td { background: #fde68a !important; }
      @media (prefers-reduced-motion: reduce) { tr.riga-trovata { animation: none; } }
      .avviso-trovata { position: fixed; top: 4.5rem; left: 50%; transform: translateX(-50%); z-index: 1400; display: flex; gap: .75rem; align-items: center;
        background: #f59e0b; color: #1c1917; font-weight: 700; font-size: .88rem; padding: .6rem .9rem; border-radius: 10px; box-shadow: 0 12px 30px rgba(0,0,0,.35); max-width: 92vw; }
      .avviso-trovata button { background: #1c1917; color: #fff; border: 0; border-radius: 6px; padding: .3rem .6rem; font: inherit; font-size: .8rem; cursor: pointer; }
      /* Icona 🎨 Legenda nella barra in alto */
      .legenda-wrap { position:relative; display:inline-flex; }
      .legenda-btn { background:#181922; border:1px solid #272a37; color:#e4e4e7; width:36px; height:36px; border-radius:8px; cursor:pointer; display:flex; align-items:center; justify-content:center; font-size:1.05rem; }
      .legenda-btn:hover { border-color:var(--brand-primary); }
      .legenda-btn:focus-visible { outline:3px solid #60A5FA; outline-offset:2px; }
      .legenda-pop { position:absolute; top:calc(100% + 8px); right:0; z-index:1300; display:none; width:min(320px, 86vw); background:#111218; border:1px solid #272a37; border-radius:10px; padding:.8rem .9rem; box-shadow:0 18px 40px rgba(0,0,0,.45); }
      .legenda-wrap:hover .legenda-pop, .legenda-wrap:focus-within .legenda-pop, .legenda-wrap.aperta .legenda-pop { display:block; }
      /* Pacchetto I1-quater: secondo clic = chiusa, anche se il mouse è ancora sopra (si riapre al passaggio successivo) */
      .legenda-wrap.chiusa:not(.aperta) .legenda-pop { display:none; }
      .legenda-wrap.aperta .legenda-btn { border-color:var(--brand-primary); box-shadow:0 0 0 2px color-mix(in srgb, var(--brand-primary) 35%, transparent); }
      .legenda-pop h2 { font-size:.8rem; text-transform:uppercase; letter-spacing:.05em; color:#a1a1aa; margin:0 0 .5rem; font-weight:700; }
      .legenda-voce { display:flex; gap:.6rem; align-items:flex-start; padding:.32rem 0; }
      .legenda-voce .lg-pill { flex-shrink:0; min-width:96px; justify-content:center; }
      .legenda-voce small { color:#a1a1aa; font-size:.76rem; line-height:1.35; }
      .legenda-pop p { font-size:.72rem; color:#71717a; margin:.5rem 0 0; }
      body.light-theme .legenda-btn { background:#f1f5f9; border-color:#cbd5e1; color:#0f172a; }
      body.light-theme .legenda-pop { background:#ffffff; border-color:#e2e8f0; }
      body.light-theme .legenda-voce small, body.light-theme .legenda-pop h2 { color:#475569; }
      body.light-theme .legenda-pop .lg-pill { color:var(--lg); background:color-mix(in srgb, var(--lgb) 15%, #ffffff); }`;
}

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Pezzi da usare nelle pagine ----------
// contatore({ significato: 'minore', etichetta: 'Minori', valore: 3, nota: '…', href: '/admin?view=1-2' })
export function contatore({ significato = 'informativo', etichetta = '', valore = '', nota = '', href = '' } = {}) {
  const k = SIGNIFICATI[significato] ? significato : 'informativo';
  const tag = href ? 'a' : 'div';
  const dest = href ? ` href="${esc(href)}"` : '';
  const titolo = ` title="${esc(SIGNIFICATI[k].etichetta)}: ${esc(SIGNIFICATI[k].descrizione)}"`;
  return `<${tag} class="contatore cnt-${k}"${dest}${titolo}><div class="contatore-etichetta">${esc(etichetta)}</div><div class="contatore-valore">${valore}</div>${nota ? `<div class="contatore-nota">${nota}</div>` : ''}</${tag}>`;
}
export function rigaContatori(lista, etichettaAria = 'Riepilogo') {
  return `<section class="contatori" aria-label="${esc(etichettaAria)}">${lista.map(contatore).join('')}</section>`;
}
// Stato di controllo secondo il valore: 0 = in regola, altrimenti il significato indicato
export const seZero = (n, altrimenti = 'da_controllare') => (Number(n) ? altrimenti : 'in_regola');

export function bollino(significato, testo, attributi = '') {
  const k = SIGNIFICATI[significato] ? significato : 'informativo';
  return `<span class="lg-pill lg-pill-${k}"${attributi}>${testo}</span>`;
}

// Icona 🎨 nella barra in alto: mostra solo le voci della pagina aperta
export function iconaLegenda(pagina) {
  const voci = PAGINE_LEGENDA[pagina];
  if (!voci || !voci.length) return '';
  return `<div class="legenda-wrap" id="legendaWrap">
    <button type="button" class="legenda-btn" aria-label="Legenda dei colori di questa pagina" aria-expanded="false" aria-controls="legendaPop" onclick="legendaClic(this)"><span aria-hidden="true">🎨</span></button>
    <div class="legenda-pop" id="legendaPop" role="tooltip">
      <h2>Legenda colori · questa pagina</h2>
      ${voci.map(k => `<div class="legenda-voce">${bollino(k, esc(SIGNIFICATI[k].etichetta))}<small>${esc(SIGNIFICATI[k].descrizione)}</small></div>`).join('')}
      <p>I colori si cambiano in 6.2 → «Legenda colori».</p>
    </div>
  </div>`;
}
// Chiusura della legenda con un tocco fuori o con Esc (cellulare)
export const SCRIPT_LEGENDA = `<script>
  (function () {
    var w = document.getElementById('legendaWrap'); if (!w) return;
    var b = w.querySelector('button');
    // Pacchetto I1-quater: passando sopra si vede; 1° clic la blocca aperta; 2° clic la sblocca e la chiude
    var chiudi = function (forzata) { w.classList.remove('aperta'); if (forzata) w.classList.add('chiusa'); if (b) b.setAttribute('aria-expanded', 'false'); };
    window.legendaClic = function () {
      if (w.classList.contains('aperta')) { chiudi(true); return; }
      w.classList.remove('chiusa'); w.classList.add('aperta'); if (b) b.setAttribute('aria-expanded', 'true');
    };
    var sblocca = function () { if (!w.matches(':hover') && !w.contains(document.activeElement)) w.classList.remove('chiusa'); };
    w.addEventListener('mouseleave', function () { setTimeout(sblocca, 0); });
    w.addEventListener('mouseenter', function () { w.classList.remove('chiusa'); }); // ripassando sopra si rivede
    w.addEventListener('focusout', function () { setTimeout(sblocca, 0); });
    document.addEventListener('click', function (e) { if (!w.contains(e.target)) { chiudi(false); w.classList.remove('chiusa'); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && (w.classList.contains('aperta') || w.matches(':hover') || w.contains(document.activeElement))) chiudi(true); });
  })();
</script>`;

// ---------- Scheda di 6.2 ----------
export function schedaLegenda(settings = {}, colore = '#8b5cf6') {
  const c = coloriLegenda(settings);
  const gruppi = {};
  for (const [k, v] of Object.entries(SIGNIFICATI)) (gruppi[v.gruppo] = gruppi[v.gruppo] || []).push(k);
  const dove = (k) => Object.entries(PAGINE_LEGENDA).filter(([, l]) => l.includes(k)).map(([p]) => p === 'dashboard' ? 'Dashboard' : p.replace('-', '.')).join(', ');
  return `
      <div class="brand-card" id="legenda-colori">
        <div class="brand-card-title">
          <svg width="22" height="22" fill="none" stroke="${esc(colore)}" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.5-.75 1.5-1.6 0-.42-.16-.8-.42-1.1-.26-.3-.42-.68-.42-1.1 0-.88.72-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-4.97-4.5-8.6-10-8.6z"/></svg>
          <span>Legenda colori</span>
        </div>
        <div class="brand-card-subtitle">Ogni colore appartiene a un <strong>significato</strong> e vale da solo per contatori e bollini di tutte le pagine. In ogni pagina l'icona 🎨 nella barra in alto mostra la sua legenda. Se un colore non si leggerebbe bene, il gestionale lo schiarisce (tema scuro) o lo scurisce (tema chiaro) quanto basta: lo vedi nell'anteprima.</div>
        ${Object.entries(gruppi).map(([g, chiavi]) => `
        <h4 class="lg-gruppo">${esc(g)}</h4>
        <div class="lg-griglia">
          ${chiavi.map(k => `
          <div class="lg-riga">
            <label for="lg_${k}" class="lg-nome"><strong>${esc(SIGNIFICATI[k].etichetta)}</strong><small>${esc(SIGNIFICATI[k].descrizione)}${dove(k) ? ` · usato in ${esc(dove(k))}` : ''}</small></label>
            <input type="color" id="lg_${k}" name="lg_${k}" value="${c[k].scelto}" data-lg-predefinito="${SIGNIFICATI[k].colore}" class="lg-colore">
            <span class="lg-anteprima" aria-hidden="true"><span class="lg-prova lg-prova-scuro" data-k="${k}" style="color:${c[k].scuro};border-color:${c[k].scelto}">Scuro</span><span class="lg-prova lg-prova-chiaro" data-k="${k}" style="color:${c[k].chiaro};border-color:${c[k].scelto}">Chiaro</span></span>
            <button type="button" class="lg-ripristina" data-k="${k}" title="Torna al colore predefinito">↺</button>
          </div>`).join('')}
        </div>`).join('')}
        <style>
          .lg-gruppo { margin:1.2rem 0 .5rem; font-size:.8rem; text-transform:uppercase; letter-spacing:.05em; color:#a1a1aa; }
          .lg-griglia { display:grid; gap:.45rem; }
          .lg-riga { display:grid; grid-template-columns:minmax(0,1fr) 46px auto 34px; gap:.7rem; align-items:center; padding:.5rem .7rem; border:1px solid #232634; border-radius:9px; background:#101119; }
          .lg-nome { display:flex; flex-direction:column; gap:.1rem; font-size:.88rem; color:#e4e4e7; min-width:0; }
          .lg-nome small { color:#a1a1aa; font-size:.74rem; }
          .lg-colore { width:46px; height:34px; border:1px solid #333645; border-radius:7px; background:transparent; padding:2px; cursor:pointer; }
          .lg-anteprima { display:inline-flex; gap:.35rem; }
          .lg-prova { font-size:.7rem; font-weight:800; text-transform:uppercase; padding:.22rem .5rem; border-radius:999px; border:1px solid; }
          .lg-prova-scuro { background:#181920; }
          .lg-prova-chiaro { background:#ffffff; }
          .lg-ripristina { background:transparent; border:1px solid #333645; color:inherit; border-radius:7px; height:34px; cursor:pointer; }
          .lg-ripristina:focus-visible, .lg-colore:focus-visible { outline:3px solid #60A5FA; outline-offset:2px; }
          body.light-theme .admin-content-scroll .lg-riga { background:#f8fafc !important; border-color:#e2e8f0 !important; }
          body.light-theme .admin-content-scroll .lg-nome { color:#0f172a !important; }
          body.light-theme .admin-content-scroll .lg-nome small, body.light-theme .admin-content-scroll .lg-gruppo { color:#475569 !important; }
          @media (max-width:640px) { .lg-riga { grid-template-columns:minmax(0,1fr) 46px 34px; } .lg-anteprima { grid-column:1 / -1; } }
        </style>
        <script>
          (function () {
            function rgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
            function hx(a) { return '#' + a.map(function (v) { return Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0'); }).join(''); }
            function lum(h) { return rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
            function cr(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
            function mix(a, b, t) { var p = rgb(a), q = rgb(b); return hx(p.map(function (v, i) { return v + (q[i] - v) * t; })); }
            function legg(c, sf, verso) { var b = mix(sf, c, 0.15); for (var t = 0; t <= 1.0001; t += 0.05) { var m = mix(c, verso, t); if (cr(m, sf) >= 4.5 && cr(m, b) >= 4.5) return m; } return verso; }
            function aggiorna(inp) {
              var k = inp.id.slice(3), c = inp.value;
              var s = document.querySelector('.lg-prova-scuro[data-k="' + k + '"]'), l = document.querySelector('.lg-prova-chiaro[data-k="' + k + '"]');
              if (s) { s.style.color = legg(c, '#181920', '#ffffff'); s.style.borderColor = c; }
              if (l) { l.style.color = legg(c, '#ffffff', '#000000'); l.style.borderColor = c; }
            }
            document.querySelectorAll('.lg-colore').forEach(function (i) { i.addEventListener('input', function () { aggiorna(i); }); });
            document.querySelectorAll('.lg-ripristina').forEach(function (b) {
              b.addEventListener('click', function () { var i = document.getElementById('lg_' + b.getAttribute('data-k')); i.value = i.getAttribute('data-lg-predefinito'); aggiorna(i); });
            });
          })();
        </script>
      </div>`;
}

// Pacchetto I1-quater: arrivando da «Vai alla domanda / Vai al socio» la pagina scorre fino alla riga, che resta evidenziata.
// Si usa dopo che la tabella è stata disegnata: portaARiga(elementoRiga, 'testo dell\'avviso').
export const SCRIPT_RIGA_TROVATA = `
    function portaARiga(riga, testo) {
      if (!riga) return;
      try { history.scrollRestoration = 'manual'; } catch (e) {}
      var det = riga.closest('details'); if (det) det.open = true;
      riga.classList.add('riga-trovata');
      var vai = function () { riga.scrollIntoView({ block: 'center' }); };
      setTimeout(vai, 60); setTimeout(vai, 400);
      if (document.readyState !== 'complete') window.addEventListener('load', function () { setTimeout(vai, 30); });
      var av = document.createElement('div'); av.className = 'avviso-trovata'; av.setAttribute('role', 'status');
      av.innerHTML = '<span>🔎 </span><span></span><button type="button">Mostra di nuovo</button><button type="button" aria-label="Chiudi avviso">✕</button>';
      av.children[1].textContent = testo || 'Ecco la riga cercata, evidenziata in giallo.';
      av.children[2].addEventListener('click', vai);
      av.children[3].addEventListener('click', function () { av.remove(); });
      document.body.appendChild(av);
      setTimeout(function () { if (av.parentNode) av.remove(); }, 12000);
      riga.addEventListener('click', function () { riga.classList.remove('riga-trovata'); }, { once: true });
    }
`;
