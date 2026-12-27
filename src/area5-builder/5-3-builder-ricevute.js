// src/area5-builder/5-3-builder-ricevute.js
// Sezione 5.3 - Builder Tessera & Ricevute (Pacchetto H-ter).
// Oggi: modello della RICEVUTA delle quote (logo, intestazione, testi, firma, nota fiscale, una o due copie),
// con anteprima A4 dal vivo e stampa di prova. Il Pacchetto I aggiunge qui la scheda «Tessera APS».
// Salva in impostazioni_gestionale due sole chiavi: «ricevuta_modello» (JSON) e «nota_ricevuta».
// I campi di testo lasciati uguali al testo automatico si salvano vuoti (vedi shared/campi-predefiniti.js).
import { leggibileSu } from '../shared/aspetto-temi.js';
import { meseInizio, annoSocialeCorrente, etichettaAnno, inizioAnno, scadenzaAnno, annoUilt } from '../shared/anno-sociale.js';
import { NOTA_RICEVUTA_PREDEFINITA } from '../shared/dati-extra.js';
import { attrPredefinito } from '../shared/campi-predefiniti.js';
import {
  MODELLO_RICEVUTA_PREDEFINITO as P, SEGNAPOSTI_RICEVUTA, leggiModelloRicevuta, modelloGrezzo, enteRicevuta, SCRIPT_RICEVUTA
} from '../shared/ricevuta.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

const MESSAGGI = {
  salvato: ['ok', 'Modello della ricevuta salvato. Da ora le ricevute di 1.5 escono così.'],
  ripristinato: ['ok', 'Modello della ricevuta riportato all\'originale.'],
  errore: ['err', 'Salvataggio non riuscito. Riprova; se succede ancora, guarda 6.4 Registro attività.']
};

export async function handleBuilderRicevutePost(request, env, url) {
  const vai = (m) => Response.redirect(`${url.origin}/admin?view=5-3&msg=${m}`, 302);
  const azione = url.pathname.replace('/admin/ricevuta/', '').replace(/\/+$/, '');
  const scrivi = (k, v) => env.DB.prepare("INSERT INTO impostazioni_gestionale (chiave, valore) VALUES (?, ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore").bind(k, v);
  try {
    if (request.method !== 'POST') return vai('');
    if (azione === 'ripristina') { await env.DB.batch([scrivi('ricevuta_modello', ''), scrivi('nota_ricevuta', '')]); return vai('ripristinato'); }
    if (azione !== 'salva') return vai('');
    const f = await request.formData();
    const g = (k, max = 200) => String(f.get(k) || '').trim().slice(0, max);
    const si = (k) => f.get(k) === '1';
    const modello = {
      logo: g('logo', 20), logo_url: g('logo_url', 500), logo_h: parseInt(g('logo_h', 3), 10) || P.logo_h,
      intestazione: g('intestazione', 20), titolo: g('titolo', 60), testo: g('testo', 1500), firma: g('firma', 60), luogo: g('luogo', 60),
      copie: g('copie', 1) === '1' ? 1 : 2, colore: g('colore', 20),
      mostra_dati_ente: si('mostra_dati_ente'), mostra_extra: si('mostra_extra'), mostra_tessere: si('mostra_tessere')
    };
    await env.DB.batch([scrivi('ricevuta_modello', JSON.stringify(modello)), scrivi('nota_ricevuta', g('nota_ricevuta', 400))]);
    return vai('salvato');
  } catch (err) {
    console.error('Errore salvataggio 5.3 ricevuta:', err);
    return vai('errore');
  }
}

export async function loadBuilderRicevuteView(env, settings = {}, url) {
  const base = settings._base || settings;
  const c = settings.colore_area_5 || '#6B21A8';
  const ct = settings.testo_area_5 || leggibileSu(c, '#1a1b24');
  const M = leggiModelloRicevuta(base);
  const R = modelloGrezzo(base);
  const E = enteRicevuta(base, M);
  const mese = meseInizio(base);
  const anno = annoSocialeCorrente(mese);
  const loghi = {
    chiaro: /^https:\/\//i.test(base.logo_url || '') ? base.logo_url : '',
    scuro: /^https:\/\//i.test(base.logo_negativo_url || '') ? base.logo_negativo_url : ''
  };
  const oggi = new Date().toLocaleDateString('it-IT', { timeZone: 'Europe/Rome' });
  const esempio = {
    numero: etichettaAnno(anno, mese) + '-001', data: oggi, socio: 'Mario Rossi', codice_fiscale: 'RSSMRA80A01H501U', importo: '10,00 €',
    anno_sociale: etichettaAnno(anno, mese), periodo: `dal ${inizioAnno(anno, mese)} al ${scadenzaAnno(anno, mese)}`, categoria: 'Ordinaria',
    metodo: 'Contanti', tessera_aps: '2026-001', tessera_uilt: '123456', anno_uilt: annoUilt(anno, mese)
  };
  const m = MESSAGGI[url.searchParams.get('msg') || ''];
  const radio = (nome, val, testo, att) => `<label class="rb-scelta"><input type="radio" name="${nome}" value="${val}"${att === val ? ' checked' : ''}> ${testo}</label>`;
  const spunta = (nome, testo, on) => `<label class="rb-scelta"><input type="checkbox" name="${nome}" value="1"${on ? ' checked' : ''}> ${testo}</label>`;

  return `<style>
  .rb-wrap{max-width:1400px;margin:0 auto}
  .rb-titolo{font-family:'Outfit',sans-serif;color:#f4f4f5;font-size:1.5rem;margin:0 0 .3rem}
  .rb-sotto{color:#a1a1aa;font-size:.88rem;margin:0;max-width:780px;line-height:1.45}
  .rb-testa{display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;flex-wrap:wrap;margin-bottom:1.1rem}
  .rb-azioni{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}
  .rb-btn{background:#181922;border:1px solid #272a37;color:#e4e4e7;padding:.5rem .9rem;border-radius:6px;font-size:.82rem;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:.35rem;text-decoration:none;line-height:1.2}
  .rb-btn:hover{border-color:${c}}
  .rb-btn-primary{background:${c};border-color:${c};color:#fff;font-weight:600}
  .rb-btn-mini{padding:.28rem .6rem;font-size:.75rem}
  .rb-schede{display:flex;gap:.4rem;margin-bottom:1rem;border-bottom:1px solid #272a37}
  .rb-scheda{padding:.55rem 1rem;color:#a1a1aa;font-size:.86rem;border-bottom:2px solid transparent;margin-bottom:-1px}
  .rb-scheda.attiva{color:#f4f4f5;border-color:${c};font-weight:600}
  .rb-editor{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1rem;align-items:start}
  @media(max-width:1050px){.rb-editor{grid-template-columns:minmax(0,1fr)}.rb-anteprima{position:static}}
  .rb-card{background:#13141b;border:1px solid #272a37;border-radius:12px;padding:1rem 1.1rem;margin-bottom:.9rem}
  .rb-card h3{font-family:'Outfit',sans-serif;color:#e4e4e7;font-size:1rem;margin:0 0 .75rem;display:flex;align-items:center;gap:.5rem}
  .rb-num{display:inline-flex;align-items:center;justify-content:center;width:1.5rem;height:1.5rem;border-radius:50%;background:${c}33;color:${ct};font-size:.78rem;font-weight:700}
  .rb-lab{display:flex;flex-direction:column;gap:.3rem;font-size:.78rem;color:#a1a1aa;margin-bottom:.8rem}
  .rb-input{background:#0d0e13;border:1px solid #272a37;color:#f4f4f5;padding:.55rem .65rem;border-radius:6px;font-size:.86rem;font-family:inherit;width:100%;box-sizing:border-box}
  .rb-input:focus{outline:none;border-color:${c}}
  textarea.rb-input{resize:vertical;line-height:1.45}
  .rb-2col{display:grid;grid-template-columns:1fr 1fr;gap:.75rem}
  @media(max-width:640px){.rb-2col{grid-template-columns:1fr}}
  .rb-righe{display:flex;flex-wrap:wrap;gap:.4rem .9rem;margin-bottom:.8rem}
  .rb-scelta{display:inline-flex;align-items:center;gap:.4rem;font-size:.84rem;color:#d4d4d8;cursor:pointer}
  .rb-scelta input{accent-color:${c};width:1rem;height:1rem}
  .rb-gruppo{font-size:.78rem;color:#a1a1aa;margin:0 0 .4rem}
  .rb-var{display:flex;flex-wrap:wrap;gap:.35rem;margin:-.3rem 0 .8rem}
  .rb-var button{background:#181922;border:1px dashed #3a3d4d;color:#d4d4d8;border-radius:999px;padding:.2rem .6rem;font-size:.72rem;cursor:pointer;font-family:inherit}
  .rb-var button:hover,.rb-var button:focus-visible{border-color:${c};color:#fff}
  .rb-muted{color:#a1a1aa;font-size:.76rem;line-height:1.4}
  .rb-logo-anteprima{height:44px;max-width:160px;object-fit:contain;background:#fff;border-radius:6px;padding:4px;border:1px solid #272a37}
  .rb-anteprima{position:sticky;top:1rem}
  .rb-foglio{background:#d4d4d8;border-radius:10px;padding:12px;overflow:hidden}
  .rb-foglio iframe{display:block;width:794px;height:1123px;border:0;background:#fff;transform-origin:0 0;box-shadow:0 4px 18px rgba(0,0,0,.35)}
  .rb-avviso{padding:.8rem 1rem;border-radius:8px;font-size:.88rem;margin-bottom:1rem;font-weight:600}
  .rb-avviso.ok{background:rgba(16,185,129,.18);border:1px solid #10b981;color:#a7f3d0}
  .rb-avviso.err{background:rgba(239,68,68,.16);border:1px solid #ef4444;color:#fecaca}
  .rb-sporco{display:none;background:#fef3c7;color:#78350f;border:1px solid #d97706;padding:.35rem .7rem;border-radius:6px;font-size:.78rem;font-weight:700}
  .rb-sporco.on{display:inline-block}
  .rb-cursore{display:flex;align-items:center;gap:.6rem}
  .rb-cursore input[type=range]{flex:1;accent-color:${c}}
  body.light-theme .rb-titolo,body.light-theme .rb-card h3,body.light-theme .rb-scheda.attiva{color:#18181b}
  body.light-theme .rb-sotto,body.light-theme .rb-lab,body.light-theme .rb-muted,body.light-theme .rb-gruppo,body.light-theme .rb-scheda{color:#52525b}
  body.light-theme .rb-card{background:#fff;border-color:#e4e4e7}
  body.light-theme .rb-input{background:#f8f8fa;border-color:#d4d4d8;color:#18181b}
  body.light-theme .rb-btn,body.light-theme .rb-var button{background:#f4f4f5;border-color:#d4d4d8;color:#27272a}
  body.light-theme .rb-btn-primary{background:${c};border-color:${c};color:#fff}
  body.light-theme .rb-scelta{color:#27272a}
  body.light-theme .rb-num{color:${leggibileSu(c, '#f1f5f9')}}
  body.light-theme .rb-avviso.ok{background:#dcfce7;border-color:#16a34a;color:#14532d}
  body.light-theme .rb-avviso.err{background:#fee2e2;border-color:#dc2626;color:#7f1d1d}
  body.light-theme .rb-schede{border-color:#e4e4e7}
  </style>
  <div class="rb-wrap">
    <div class="rb-testa">
      <div>
        <h1 class="rb-titolo">🧾 5.3 Builder Tessera &amp; Ricevute</h1>
        <p class="rb-sotto">Come esce la ricevuta delle quote stampata da 1.5. Le modifiche valgono per tutte le ricevute che stampi da ora in poi.</p>
      </div>
      <div class="rb-azioni">
        <span class="rb-sporco" id="rb-sporco">● Modifiche non salvate</span>
        <button type="button" class="rb-btn" id="rb-prova">🖨️ Stampa di prova</button>
        <button type="submit" form="rb-form" class="rb-btn rb-btn-primary">💾 Salva</button>
      </div>
    </div>
    ${m ? `<div class="rb-avviso ${m[0]}" role="status">${esc(m[1])}</div>` : ''}
    <div class="rb-schede" role="tablist"><span class="rb-scheda attiva" role="tab" aria-selected="true">🧾 Ricevuta quote</span><span class="rb-scheda" role="tab" aria-disabled="true" title="Arriva con il Pacchetto I">🪪 Tessera APS · Pacchetto I</span></div>
    <div class="rb-editor">
      <form method="POST" action="/admin/ricevuta/salva" id="rb-form">
        <input type="hidden" name="logo_url" id="rb-logo-url" value="${esc(M.logo_url)}">
        <div class="rb-card">
          <h3><span class="rb-num">1</span> Logo e intestazione</h3>
          <div class="rb-gruppo">Logo sulla ricevuta</div>
          <div class="rb-righe">
            ${radio('logo', 'chiaro', 'Logo del tema chiaro', M.logo)}
            ${radio('logo', 'scuro', 'Logo del tema scuro', M.logo)}
            ${radio('logo', 'dedicato', 'Un logo solo per la stampa', M.logo)}
            ${radio('logo', 'nessuno', 'Nessun logo', M.logo)}
          </div>
          <div id="rb-dedicato" style="display:${M.logo === 'dedicato' ? 'flex' : 'none'};gap:.6rem;align-items:center;flex-wrap:wrap;margin-bottom:.8rem;">
            ${M.logo_url ? `<img class="rb-logo-anteprima" id="rb-logo-img" src="${esc(M.logo_url)}" alt="Logo per la stampa">` : '<img class="rb-logo-anteprima" id="rb-logo-img" alt="Logo per la stampa" style="display:none;">'}
            <label class="rb-btn rb-btn-mini" style="cursor:pointer;">📤 Carica logo per la stampa<input type="file" id="rb-logo-file" accept="image/png,image/jpeg,image/webp,image/svg+xml" style="display:none;"></label>
            <span class="rb-muted" id="rb-logo-esito">PNG o JPG su sfondo bianco, fino a 2 MB.</span>
          </div>
          <label class="rb-lab">Altezza del logo
            <span class="rb-cursore"><input type="range" name="logo_h" id="rb-logo-h" min="8" max="35" step="1" value="${M.logo_h}"><b id="rb-logo-h-val" style="min-width:3.2rem;">${M.logo_h} mm</b></span>
          </label>
          <div class="rb-gruppo">Posizione dell'intestazione</div>
          <div class="rb-righe">${radio('intestazione', 'sinistra', 'Logo a sinistra, dati accanto', M.intestazione)}${radio('intestazione', 'centro', 'Tutto centrato', M.intestazione)}</div>
          <div class="rb-gruppo">Colore di bordi e titoli</div>
          <div class="rb-righe">${radio('colore', 'nero', 'Nero (consigliato: si legge anche in fotocopia)', M.colore)}${radio('colore', 'associazione', 'Colore dell\'associazione', M.colore)}</div>
          <div class="rb-gruppo">Cosa stampare nell'intestazione</div>
          <div class="rb-righe">
            ${spunta('mostra_dati_ente', 'C.F., sede ed email (da 6.6 e 6.2)', M.mostra_dati_ente)}
            ${spunta('mostra_extra', 'Altri dati scelti per le ricevute (6.2)', M.mostra_extra)}
          </div>
        </div>

        <div class="rb-card">
          <h3><span class="rb-num">2</span> Testi</h3>
          <div class="rb-2col">
            <label class="rb-lab">Titolo<input class="rb-input" name="titolo" maxlength="60" value="${esc(R.titolo || '')}"${attrPredefinito(P.titolo)}></label>
            <label class="rb-lab">Firma<input class="rb-input" name="firma" maxlength="60" value="${esc(R.firma || '')}"${attrPredefinito(P.firma)}></label>
          </div>
          <label class="rb-lab">Testo della ricevuta<textarea class="rb-input" name="testo" id="rb-testo" rows="5" maxlength="1500"${attrPredefinito(P.testo)}>${esc(R.testo || '')}</textarea></label>
          <div class="rb-var" id="rb-var" aria-label="Dati da inserire nel testo">${SEGNAPOSTI_RICEVUTA.map(([k, t]) => `<button type="button" data-var="${k}" title="${esc(t)}">{${k}}</button>`).join('')}</div>
          <p class="rb-muted" style="margin:-.4rem 0 .8rem;">Clicca un dato per inserirlo dove si trova il cursore. <b>**testo**</b> = grassetto.</p>
          <label class="rb-lab">Luogo accanto alla data (facoltativo)<input class="rb-input" name="luogo" maxlength="60" value="${esc(M.luogo)}" placeholder="es. Roma"></label>
          ${spunta('mostra_tessere', 'Riga con i numeri di tessera APS e UILT', M.mostra_tessere)}
        </div>

        <div class="rb-card">
          <h3><span class="rb-num">3</span> Nota fiscale e copie</h3>
          <label class="rb-lab">Nota fiscale in fondo<textarea class="rb-input" name="nota_ricevuta" rows="3" maxlength="400"${attrPredefinito(NOTA_RICEVUTA_PREDEFINITA)}>${esc(base.nota_ricevuta || '')}</textarea></label>
          <p class="rb-muted" style="margin:-.4rem 0 .8rem;">⚖️ Da confermare con il commercialista: l'esenzione dal bollo presuppone l'iscrizione al RUNTS.</p>
          <div class="rb-gruppo">Copie sul foglio A4</div>
          <div class="rb-righe">${radio('copie', '2', 'Due copie: socio e associazione', String(M.copie))}${radio('copie', '1', 'Una copia', String(M.copie))}</div>
        </div>
      </form>
      <div class="rb-anteprima">
        <div class="rb-foglio" id="rb-foglio"><iframe id="rb-frame" title="Anteprima della ricevuta su foglio A4" tabindex="-1"></iframe></div>
        <p class="rb-muted" style="margin-top:.5rem;">Anteprima A4 con dati di esempio (Mario Rossi). La stampa vera prende i dati dalla quota registrata in 1.5.</p>
        <form method="POST" action="/admin/ricevuta/ripristina" onsubmit="return confirm('Riportare la ricevuta al modello originale? Logo, testi e nota tornano quelli automatici.');" style="margin-top:.6rem;">
          <button class="rb-btn rb-btn-mini">↺ Riporta tutto al modello originale</button>
        </form>
      </div>
    </div>
  </div>
  ${SCRIPT_RICEVUTA}
  <script>
  (function () {
    var LOGHI = ${json(loghi)}, E0 = ${json(E)}, ES = ${json(esempio)}, P = ${json(P)};
    var form = document.getElementById('rb-form'), frame = document.getElementById('rb-frame'), foglio = document.getElementById('rb-foglio');
    function val(n) { var el = form.elements[n]; if (!el) return ''; if (el.length && !el.tagName) { for (var i = 0; i < el.length; i++) if (el[i].checked) return el[i].value; return ''; } return el.type === 'checkbox' ? (el.checked ? '1' : '') : el.value; }
    function modello() {
      return {
        logo: val('logo') || 'chiaro', logo_url: document.getElementById('rb-logo-url').value, logo_h: parseInt(val('logo_h'), 10) || 16,
        intestazione: val('intestazione') || 'sinistra', colore: val('colore') || 'nero', copie: val('copie') === '1' ? 1 : 2,
        titolo: val('titolo').trim() || P.titolo, testo: val('testo').trim() || P.testo, firma: val('firma').trim() || P.firma, luogo: val('luogo').trim(),
        mostra_dati_ente: !!val('mostra_dati_ente'), mostra_extra: !!val('mostra_extra'), mostra_tessere: !!val('mostra_tessere')
      };
    }
    function ente(M) {
      var E = Object.assign({}, E0);
      E.logo = M.logo === 'nessuno' ? '' : M.logo === 'scuro' ? (LOGHI.scuro || LOGHI.chiaro) : M.logo === 'dedicato' ? (M.logo_url || LOGHI.chiaro) : (LOGHI.chiaro || LOGHI.scuro);
      E.nota = val('nota_ricevuta').trim() || E0.nota;
      return E;
    }
    function scala() { var s = Math.min(1, (foglio.clientWidth - 24) / 794); frame.style.transform = 'scale(' + s + ')'; foglio.style.height = (1123 * s + 24) + 'px'; }
    function disegna() { var M = modello(); frame.srcdoc = window.RicevutaAPS.documento(M, ente(M), ES); document.getElementById('rb-logo-h-val').textContent = M.logo_h + ' mm'; document.getElementById('rb-dedicato').style.display = M.logo === 'dedicato' ? 'flex' : 'none'; }
    var t = null;
    function cambiato() { document.getElementById('rb-sporco').classList.add('on'); clearTimeout(t); t = setTimeout(disegna, 150); }
    form.addEventListener('input', cambiato); form.addEventListener('change', cambiato);
    form.addEventListener('submit', function () { window.__rbSalvo = true; });
    window.addEventListener('beforeunload', function (ev) { if (!window.__rbSalvo && document.getElementById('rb-sporco').classList.contains('on')) { ev.preventDefault(); ev.returnValue = ''; } });
    document.getElementById('rb-prova').addEventListener('click', function () { var M = modello(); window.RicevutaAPS.stampa(M, ente(M), ES); });
    // Dati cliccabili: inseriti nel punto del cursore del testo
    var testo = document.getElementById('rb-testo');
    document.getElementById('rb-var').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-var]'); if (!b) return;
      var ins = '{' + b.getAttribute('data-var') + '}', a = testo.selectionStart || testo.value.length, z = testo.selectionEnd || a;
      testo.value = testo.value.slice(0, a) + ins + testo.value.slice(z); testo.focus(); testo.selectionStart = testo.selectionEnd = a + ins.length;
      testo.dispatchEvent(new Event('input', { bubbles: true }));
    });
    // Logo solo per la stampa: caricato su R2 come gli altri loghi
    document.getElementById('rb-logo-file').addEventListener('change', function () {
      var inp = this, esito = document.getElementById('rb-logo-esito'); if (!inp.files || !inp.files[0]) return;
      esito.textContent = 'Caricamento…';
      var d = new FormData(); d.append('tipo', 'logo'); d.append('tema', 'chiaro'); d.append('file', inp.files[0]);
      fetch('/admin/media/carica', { method: 'POST', body: d, credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j.ok) { esito.textContent = '⚠️ ' + (j.errore || 'Caricamento non riuscito'); return; }
        document.getElementById('rb-logo-url').value = j.url;
        var img = document.getElementById('rb-logo-img'); img.src = j.url; img.style.display = '';
        esito.textContent = '✓ Caricato. Ricordati di salvare.'; cambiato();
      }).catch(function () { esito.textContent = '⚠️ Caricamento non riuscito: controlla la connessione.'; });
    });
    window.addEventListener('resize', scala);
    scala(); disegna();
  })();
  </script>`;
}
