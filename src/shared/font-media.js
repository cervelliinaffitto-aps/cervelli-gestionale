// src/shared/font-media.js
// FONT E LIBRERIA MEDIA (Pacchetto «Messa a norma», parte 1 — 15/12/2026).
// Regola: il browser di chi visita il gestionale o le pagine pubbliche non contatta MAI servizi esterni
// (niente Google Fonts, niente Google Drive). Font e immagini vengono serviti dal nostro dominio,
// leggendoli da Cloudflare R2 (binding MEDIA, bucket "cervelli-media", giurisdizione UE).
//
//  - GET  /media/font/<file>.woff2   font (quelli dell'elenco vengono copiati in R2 da soli al primo uso,
//                                    scaricandoli UNA volta dal server ufficiale Fontsource: lo fa il Worker,
//                                    non il visitatore, quindi nessun suo dato esce dal nostro dominio)
//  - GET  /media/logo/<file>         loghi caricati da 6.2
//  - GET  /media/doc/<file>.pdf      PDF dei documenti legali caricati da 6.6
//  - POST /admin/media/carica        caricamento loghi, nuovi font e PDF (solo utenti collegati)
//
// Scelte salvate in impostazioni_gestionale (6.2): font_titoli_admin, font_testo_admin,
// font_titoli_pubblico, font_testo_pubblico, font_personalizzati (elenco JSON dei font caricati).

export const CHIAVI_FONT = ['font_titoli_admin', 'font_testo_admin', 'font_titoli_pubblico', 'font_testo_pubblico'];

// Elenco ufficiale. Tutti con licenza SIL Open Font License, variabili (un solo file = tutti gli spessori),
// alfabeto latino completo (accenti italiani, €). Peso indicativo del file.
export const CATALOGO_FONT = [
  { id: 'outfit', nome: 'Outfit', ver: '5.3.1', pesi: '100 900', kb: 32, tipo: 'sans', nota: 'Moderno e geometrico (titoli attuali)' },
  { id: 'plus-jakarta-sans', nome: 'Plus Jakarta Sans', ver: '5.3.1', pesi: '200 800', kb: 27, tipo: 'sans', nota: 'Moderno e pulito (testo attuale)' },
  { id: 'atkinson-hyperlegible-next', nome: 'Atkinson Hyperlegible', ver: '5.3.1', pesi: '200 800', kb: 34, tipo: 'sans', nota: 'Pensato per chi vede poco: il più accessibile' },
  { id: 'lexend', nome: 'Lexend', ver: '5.3.1', pesi: '100 900', kb: 40, tipo: 'sans', nota: 'Molto leggibile, aiuta anche chi ha dislessia' },
  { id: 'inter', nome: 'Inter', ver: '5.3.2', pesi: '100 900', kb: 48, tipo: 'sans', nota: 'Neutro, ottimo per tabelle e numeri' },
  { id: 'source-sans-3', nome: 'Source Sans 3', ver: '5.3.2', pesi: '200 900', kb: 29, tipo: 'sans', nota: 'Sobrio e istituzionale' },
  { id: 'nunito', nome: 'Nunito', ver: '5.3.1', pesi: '200 900', kb: 39, tipo: 'sans', nota: 'Morbido, adatto ai laboratori per bambini' },
  { id: 'montserrat', nome: 'Montserrat', ver: '5.3.1', pesi: '100 900', kb: 38, tipo: 'sans', nota: 'Deciso, da manifesto' },
  { id: 'playfair-display', nome: 'Playfair Display', ver: '5.3.1', pesi: '400 900', kb: 38, tipo: 'serif', nota: 'Elegante, da teatro classico (consigliato per i titoli)' },
  { id: 'lora', nome: 'Lora', ver: '5.3.1', pesi: '400 700', kb: 38, tipo: 'serif', nota: 'Con grazie, adatto ai testi lunghi' },
  { id: 'cinzel', nome: 'Cinzel', ver: '5.3.1', pesi: '400 900', kb: 26, tipo: 'serif', nota: 'Lettere romane da locandina (solo titoli)' }
];

const PREDEFINITI = {
  font_titoli_admin: 'outfit', font_testo_admin: 'plus-jakarta-sans',
  font_titoli_pubblico: 'sistema', font_testo_pubblico: 'sistema'
};
const SISTEMA_SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
const MAX_LOGO = 2 * 1024 * 1024, MAX_FONT = 600 * 1024, MAX_PDF = 10 * 1024 * 1024;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const json = (dati, status = 200) => new Response(JSON.stringify(dati), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

function fontPersonalizzati(s) {
  try { const l = JSON.parse((s && (s.font_personalizzati || (s._base && s._base.font_personalizzati))) || '[]'); return Array.isArray(l) ? l.filter(f => f && /^u-[a-z0-9-]+$/.test(f.id)) : []; } catch (e) { return []; }
}
const fileCatalogo = (f) => `${f.id}-${f.ver}.woff2`;

// Font scelto per una chiave: { nome, url, pesi } oppure null = font del dispositivo
export function fontScelto(s, chiave) {
  const v = String((s && (s[chiave] ?? (s._base && s._base[chiave]))) || PREDEFINITI[chiave] || 'sistema');
  if (v === 'sistema') return null;
  const c = CATALOGO_FONT.find(f => f.id === v);
  if (c) return { nome: c.nome, url: '/media/font/' + fileCatalogo(c), pesi: c.pesi };
  const p = fontPersonalizzati(s).find(f => f.id === v);
  if (p) return { nome: p.nome, url: '/media/font/' + p.id + '.woff2', pesi: '100 900' };
  const d = CATALOGO_FONT.find(f => f.id === PREDEFINITI[chiave]);
  return d ? { nome: d.nome, url: '/media/font/' + fileCatalogo(d), pesi: d.pesi } : null;
}

/**
 * CSS dei font per la pagina (richiamato da testaAccessibile in aspetto-temi.js).
 * I nomi storici usati nel codice ('Outfit' = titoli, 'Plus Jakarta Sans' = testo) diventano "alias"
 * del font scelto in 6.2: così TUTTE le pagine cambiano font senza toccare i loro file.
 */
export function cssFont(s, contesto = 'admin') {
  const suf = contesto === 'admin' ? 'admin' : 'pubblico';
  const titoli = fontScelto(s, 'font_titoli_' + suf), testo = fontScelto(s, 'font_testo_' + suf);
  const faccia = (alias, f) => alias.map(a => `@font-face{font-family:'${a}';src:url('${f.url}') format('woff2');font-weight:${f.pesi};font-style:normal;font-display:swap;}`).join('');
  let css = '', pre = '';
  if (titoli) { css += faccia(['Font Titoli', 'Outfit'], titoli); pre += `<link rel="preload" href="${titoli.url}" as="font" type="font/woff2" crossorigin>`; }
  if (testo) { css += faccia(['Font Testo', 'Plus Jakarta Sans'], testo); if (!titoli || testo.url !== titoli.url) pre += `<link rel="preload" href="${testo.url}" as="font" type="font/woff2" crossorigin>`; }
  if (contesto !== 'admin' && titoli) css += `h1,h2,h3,legend{font-family:'Font Titoli',${testo ? "'Font Testo'," : ''}${SISTEMA_SANS};}`;
  return pre + (css ? `<style>${css}</style>` : '');
}

/* ------------------------------ ROTTE /media e /admin/media ------------------------------ */
export async function gestisciMedia(request, env, url, utenteCollegato) {
  const p = url.pathname;
  if (p.startsWith('/media/') && (request.method === 'GET' || request.method === 'HEAD')) return servi(request, env, p.slice(7));
  if (p === '/admin/media/carica' && request.method === 'POST') {
    if (!(await utenteCollegato())) return json({ ok: false, errore: 'Sessione scaduta: accedi di nuovo.' }, 401);
    if (!env.MEDIA) return json({ ok: false, errore: 'Archivio R2 non collegato al Worker (binding MEDIA mancante in wrangler.jsonc).' }, 500);
    try { return await carica(request, env, url); } catch (e) { return json({ ok: false, errore: 'Errore durante il caricamento: ' + (e && e.message || e) }, 500); }
  }
  return null;
}

async function servi(request, env, chiave) {
  if (!/^(font|logo|doc)\/[a-z0-9][a-z0-9._-]{0,120}$/.test(chiave) || chiave.includes('..')) return new Response('Non trovato', { status: 404 });
  if (!env.MEDIA) return new Response('Archivio non disponibile', { status: 404 });
  let obj = await env.MEDIA.get(chiave, { onlyIf: request.headers });
  if (!obj && chiave.startsWith('font/')) obj = await copiaFontCatalogo(env, chiave.slice(5));
  if (!obj) return new Response('Non trovato', { status: 404 });
  const h = new Headers();
  obj.writeHttpMetadata(h);
  h.set('ETag', obj.httpEtag);
  h.set('Cache-Control', 'public, max-age=31536000, immutable');
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Cross-Origin-Resource-Policy', 'cross-origin');
  if ((h.get('Content-Type') || '').includes('svg')) h.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src data:");
  if (!('body' in obj) || !obj.body) return new Response(null, { status: 304, headers: h });
  return new Response(request.method === 'HEAD' ? null : obj.body, { headers: h });
}

// Primo uso di un font dell'elenco: il Worker lo scarica una volta (versione fissata), lo verifica e lo salva in R2
async function copiaFontCatalogo(env, file) {
  const f = CATALOGO_FONT.find(c => fileCatalogo(c) === file);
  if (!f) return null;
  const r = await fetch(`https://cdn.jsdelivr.net/npm/@fontsource-variable/${f.id}@${f.ver}/files/${f.id}-latin-wght-normal.woff2`);
  if (!r.ok) return null;
  const dati = await r.arrayBuffer();
  if (dati.byteLength > MAX_FONT || !inizia(dati, [0x77, 0x4F, 0x46, 0x32])) return null; // "wOF2"
  await env.MEDIA.put('font/' + file, dati, { httpMetadata: { contentType: 'font/woff2' } });
  return await env.MEDIA.get('font/' + file);
}

function inizia(buf, firma, da = 0) { const b = new Uint8Array(buf, da, Math.min(firma.length, Math.max(0, buf.byteLength - da))); return firma.every((x, i) => b[i] === x); }
const slug = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

async function carica(request, env, url) {
  const fd = await request.formData();
  const tipo = String(fd.get('tipo') || ''), file = fd.get('file');
  if (!file || typeof file === 'string' || !file.size) return json({ ok: false, errore: 'Scegli prima un file.' }, 400);
  const dati = await file.arrayBuffer();
  const ora = Date.now().toString(36);

  if (tipo === 'logo') {
    if (dati.byteLength > MAX_LOGO) return json({ ok: false, errore: 'Il file supera 2 MB: riducilo e riprova.' }, 400);
    let ext = '', mime = '';
    if (inizia(dati, [0x89, 0x50, 0x4E, 0x47])) { ext = 'png'; mime = 'image/png'; }
    else if (inizia(dati, [0xFF, 0xD8, 0xFF])) { ext = 'jpg'; mime = 'image/jpeg'; }
    else if (inizia(dati, [0x52, 0x49, 0x46, 0x46]) && inizia(dati, [0x57, 0x45, 0x42, 0x50], 8)) { ext = 'webp'; mime = 'image/webp'; }
    else if (/<svg[\s>]/i.test(new TextDecoder().decode(dati.slice(0, 4096)))) { ext = 'svg'; mime = 'image/svg+xml'; }
    else return json({ ok: false, errore: 'Formato non accettato: usa PNG, JPG, WEBP o SVG.' }, 400);
    const tema = fd.get('tema') === 'scuro' ? 'scuro' : 'chiaro';
    const chiave = `logo/${tema}-${ora}.${ext}`;
    await env.MEDIA.put(chiave, dati, { httpMetadata: { contentType: mime } });
    return json({ ok: true, url: url.origin + '/media/' + chiave, avviso: ext === 'svg' && tema === 'chiaro' ? 'Nota: molte caselle email (es. Gmail) non mostrano gli SVG. Per il logo chiaro, usato nelle email, è meglio un PNG.' : '' });
  }

  if (tipo === 'font') {
    const nome = String(fd.get('nome') || '').trim().slice(0, 60);
    if (!nome) return json({ ok: false, errore: 'Scrivi il nome del font.' }, 400);
    if (dati.byteLength > MAX_FONT) return json({ ok: false, errore: 'Il font supera 600 KB: usa la versione .woff2 del solo alfabeto latino.' }, 400);
    if (!inizia(dati, [0x77, 0x4F, 0x46, 0x32])) return json({ ok: false, errore: 'Il file non è un font .woff2.' }, 400);
    const id = `u-${slug(nome) || 'font'}-${ora}`;
    await env.MEDIA.put(`font/${id}.woff2`, dati, { httpMetadata: { contentType: 'font/woff2' } });
    const riga = await env.DB.prepare("SELECT valore FROM impostazioni_gestionale WHERE chiave = 'font_personalizzati'").first();
    const elenco = fontPersonalizzati({ font_personalizzati: riga ? riga.valore : '[]' });
    elenco.push({ id, nome, caricato: new Date().toISOString().slice(0, 10) });
    await env.DB.prepare("INSERT INTO impostazioni_gestionale (chiave, valore) VALUES ('font_personalizzati', ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore").bind(JSON.stringify(elenco)).run();
    return json({ ok: true, id, nome, url: `/media/font/${id}.woff2` });
  }
  if (tipo === 'documento') {
    // PDF dei documenti legali (6.6): statuto, regolamenti, informative
    if (dati.byteLength > MAX_PDF) return json({ ok: false, errore: 'Il PDF supera 10 MB: riducilo e riprova.' }, 400);
    if (!inizia(dati, [0x25, 0x50, 0x44, 0x46])) return json({ ok: false, errore: 'Il file non è un PDF.' }, 400);
    const chiave = `doc/${slug(fd.get('nome')) || 'documento'}-${ora}.pdf`;
    await env.MEDIA.put(chiave, dati, { httpMetadata: { contentType: 'application/pdf' } });
    return json({ ok: true, url: '/media/' + chiave });
  }
  return json({ ok: false, errore: 'Tipo di caricamento sconosciuto.' }, 400);
}

/* ------------------------------ 6.2: pulsante «Carica logo» (dentro la scheda Temi e loghi) ------------------------------ */
export function controlloCaricaLogo(tema) {
  return `<div class="fm-carica" style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap;margin-top:0.5rem;">
    <label class="fm-btn" style="cursor:pointer;">📤 Carica logo<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" data-carica-logo="${tema}" class="sr-only"></label>
    <span class="form-hint" data-esito-logo="${tema}" aria-live="polite">PNG trasparente consigliato, massimo 2 MB.</span>
  </div>`;
}

/* ------------------------------ 6.2: SCHEDA «CARATTERI (FONT)» ------------------------------ */
export function cardFont(base) {
  const b = base || {};
  const pers = fontPersonalizzati(b);
  const tutti = [...CATALOGO_FONT.map(f => ({ id: f.id, nome: f.nome, url: '/media/font/' + fileCatalogo(f), nota: f.nota + ' · ' + f.kb + ' KB' })),
    ...pers.map(f => ({ id: f.id, nome: f.nome, url: '/media/font/' + f.id + '.woff2', nota: 'Caricato da voi il ' + esc(f.caricato || '') }))];
  const valore = (k) => { const v = String(b[k] || PREDEFINITI[k]); return (v === 'sistema' || tutti.some(f => f.id === v)) ? v : PREDEFINITI[k]; };
  const opzioni = (k) => `<option value="sistema"${valore(k) === 'sistema' ? ' selected' : ''}>Font del dispositivo (0 KB, nessun download)</option>`
    + tutti.map(f => `<option value="${esc(f.id)}"${valore(k) === f.id ? ' selected' : ''}>${esc(f.nome)} — ${esc(f.nota)}</option>`).join('');
  const scelta = (k, etichetta) => `<div class="tl-campo"><label class="form-label" for="fm_${k}">${etichetta}</label><select class="form-input" id="fm_${k}" name="${k}" data-font-ruolo="${k}">${opzioni(k)}</select></div>`;
  const blocco = (dove, titolo) => `
      <fieldset class="tl-col" data-anteprima-font="${dove}">
        <legend>${titolo}</legend>
        ${scelta('font_titoli_' + dove, 'Font dei titoli')}
        ${scelta('font_testo_' + dove, 'Font del testo')}
        <div class="fm-anteprima" aria-label="Anteprima">
          <div class="fm-a-titolo">Domanda di ammissione a socio</div>
          <div class="fm-a-testo">Il Consiglio Direttivo esaminerà la richiesta alla prima seduta utile. Quota € 10,00 — àèéìòù 0123456789.</div>
        </div>
      </fieldset>`;
  return `
  <style>
    ${tutti.map(f => `@font-face{font-family:'fm-${esc(f.id)}';src:url('${f.url}') format('woff2');font-weight:100 900;font-display:swap;}`).join('')}
    .fm-anteprima { border:1px dashed #3f3f46; border-radius:10px; padding:0.9rem 1rem; margin-top:0.4rem; }
    .fm-a-titolo { font-size:1.35rem; font-weight:700; margin-bottom:0.35rem; }
    .fm-a-testo { font-size:0.98rem; line-height:1.55; }
    .fm-btn { display:inline-flex; align-items:center; gap:0.35rem; background:#181922; border:1px solid #3f3f46; color:#e4e4e7; padding:0.45rem 0.85rem; border-radius:8px; font-size:0.85rem; font-weight:600; font-family:inherit; }
    .fm-btn:focus-within { outline:3px solid #60A5FA; outline-offset:2px; }
    body.light-theme .fm-btn { background:#f1f5f9; border-color:#94a3b8; color:#0f172a; }
    body.light-theme .fm-anteprima { border-color:#94a3b8; }
    .fm-nuovo { display:flex; gap:0.6rem; align-items:flex-end; flex-wrap:wrap; margin-top:0.6rem; }
    .fm-nuovo .tl-campo { margin:0; flex:1 1 220px; }
  </style>
  <div class="brand-card" id="caratteri-font">
    <div class="brand-card-title"><span aria-hidden="true">🔤</span><span>Caratteri (font)</span></div>
    <div class="brand-card-subtitle">Tutti i font sono salvati sul nostro dominio: chi apre il gestionale o un modulo pubblico non contatta Google né altri servizi. Ogni pagina scarica solo i due font scelti; il browser poi li ricorda.</div>
    <div class="tl-griglia">${blocco('admin', '🖥️ Gestionale')}${blocco('pubblico', '🌐 Pagine pubbliche e moduli')}</div>
    <div class="tl-sottotitolo">➕ Aggiungi un nuovo font</div>
    <p class="form-hint">Solo file <b>.woff2</b> (massimo 600 KB). Prima di caricarlo verifica che la licenza ne consenta l'uso sul web (per esempio SIL Open Font License).</p>
    <div class="fm-nuovo">
      <div class="tl-campo"><label class="form-label" for="fm_nuovo_nome">Nome del font</label><input type="text" class="form-input" id="fm_nuovo_nome" maxlength="60" autocomplete="off"></div>
      <label class="fm-btn" style="cursor:pointer;">📤 Scegli il file .woff2<input type="file" accept=".woff2,font/woff2" id="fm_nuovo_file" class="sr-only"></label>
    </div>
    <div class="form-hint" id="fm_nuovo_esito" aria-live="polite" style="margin-top:0.4rem;"></div>
  </div>
  <script>
  (function () {
    var SIS = "${SISTEMA_SANS.replace(/'/g, "\\'")}";
    function fam(id) { return id === 'sistema' ? SIS : "'fm-" + id + "'," + SIS; }
    function aggiorna(box) {
      var dove = box.getAttribute('data-anteprima-font');
      var t = document.getElementById('fm_font_titoli_' + dove).value, x = document.getElementById('fm_font_testo_' + dove).value;
      box.querySelector('.fm-a-titolo').style.fontFamily = fam(t);
      box.querySelector('.fm-a-testo').style.fontFamily = fam(x);
    }
    document.querySelectorAll('[data-anteprima-font]').forEach(function (box) {
      box.querySelectorAll('select').forEach(function (s) { s.addEventListener('change', function () { aggiorna(box); }); });
      aggiorna(box);
    });
    function invia(dati, fatto, errore) {
      fetch('/admin/media/carica', { method: 'POST', body: dati, credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (j && j.ok) fatto(j); else errore((j && j.errore) || 'Caricamento non riuscito.'); })
        .catch(function () { errore('Connessione non riuscita: riprova.'); });
    }
    // Nuovo font
    var ff = document.getElementById('fm_nuovo_file'), esF = document.getElementById('fm_nuovo_esito');
    if (ff) ff.addEventListener('change', function () {
      var nome = document.getElementById('fm_nuovo_nome').value.trim();
      if (!ff.files[0]) return;
      if (!nome) { esF.textContent = 'Scrivi prima il nome del font.'; ff.value = ''; return; }
      var d = new FormData(); d.append('tipo', 'font'); d.append('nome', nome); d.append('file', ff.files[0]);
      esF.textContent = 'Caricamento in corso…';
      invia(d, function (j) {
        var st = document.createElement('style');
        st.textContent = "@font-face{font-family:'fm-" + j.id + "';src:url('" + j.url + "') format('woff2');font-weight:100 900;}";
        document.head.appendChild(st);
        document.querySelectorAll('[data-font-ruolo]').forEach(function (s) { var o = document.createElement('option'); o.value = j.id; o.textContent = j.nome + ' — caricato ora'; s.appendChild(o); });
        esF.textContent = '✓ Font «' + j.nome + '» caricato: sceglilo nei menu qui sopra e salva.';
        ff.value = ''; document.getElementById('fm_nuovo_nome').value = '';
      }, function (e) { esF.textContent = '✗ ' + e; ff.value = ''; });
    });
    // Loghi (pulsanti nella scheda «Temi, loghi e leggibilità»)
    document.querySelectorAll('[data-carica-logo]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        if (!inp.files[0]) return;
        var tema = inp.getAttribute('data-carica-logo'), es = document.querySelector('[data-esito-logo="' + tema + '"]');
        var d = new FormData(); d.append('tipo', 'logo'); d.append('tema', tema); d.append('file', inp.files[0]);
        es.textContent = 'Caricamento in corso…';
        invia(d, function (j) {
          var campo = document.querySelector('[data-logo-per="' + tema + '"]');
          if (campo) { campo.value = j.url; campo.dispatchEvent(new Event('change')); }
          es.textContent = '✓ Logo caricato. Premi «Salva Impostazioni Brand» per applicarlo.' + (j.avviso ? ' ' + j.avviso : '');
          inp.value = '';
        }, function (e) { es.textContent = '✗ ' + e; inp.value = ''; });
      });
    });
  })();
  </script>`;
}
