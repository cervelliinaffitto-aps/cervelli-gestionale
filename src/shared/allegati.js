// src/shared/allegati.js
// PACCHETTO I1 (28/12/2026) — Documenti riservati dei soci su Cloudflare R2 (tabella allegati_r2).
//
// Regole (Bibbia v3, cap. 3 e 8):
// - I file stanno nel bucket R2 privato (UE) sotto il prefisso «riservati/», che NON è servito da /media/ (pubblico).
// - Il Worker consegna un file solo a un operatore collegato con il permesso «Vedere» della pagina del documento
//   (punto unico di controllo in index.js → regolaRotta), sempre con Cache-Control: no-store.
// - In D1 solo i metadati (tipo, socio, nome, dimensione, chi e quando): nessun binario in D1.
// - Ogni caricamento, apertura ed eliminazione finisce nel Registro attività (6.4), senza contenuto del file.
// - Formati: PDF, JPG, PNG, massimo 10 MB, controllati sui primi byte del file (non sul nome).
//
// Rotte (tutte sotto /admin, quindi solo per operatori collegati):
//   GET  /admin/allegati/<pagina>/elenco?socio_id=…   elenco JSON dei documenti del socio visibili in quella pagina
//   POST /admin/allegati/<pagina>/carica             carica un documento (campi: socio_id, tipo, anno, file)
//   GET  /admin/allegati/<pagina>/apri/<id>          apre il file nel browser (inline, no-store)
//   POST /admin/allegati/<pagina>/elimina            elimina documento e file (campo: id) — permesso «Eliminare»

import { registraAttivita } from './sicurezza-accessi.js';

export const MAX_BYTE = 10 * 1024 * 1024;
const PAGINE = ['1-1', '1-2', '1-4', '1-5'];

// Tipi di documento: in quali pagine si vedono e si caricano
export const TIPI_ALLEGATO = {
  domanda_firmata: { etichetta: 'Domanda di ammissione firmata', pagine: ['1-1', '1-2'] },
  delega_ritiro: { etichetta: 'Delega al ritiro firmata', pagine: ['1-4'] },
  liberatoria_foto: { etichetta: 'Liberatoria foto e video firmata', pagine: ['1-4'] },
  uscita_autonoma: { etichetta: 'Autorizzazione all\'uscita autonoma firmata', pagine: ['1-4'] },
  consensi_firmati: { etichetta: 'Modulo dei consensi firmato', pagine: ['1-4'] },
  tessera_uilt: { etichetta: 'Tessera UILT (PDF)', pagine: ['1-5'], conAnno: true }
};

let schemaPronto = false;
export async function assicuraSchemaAllegati(env) {
  if (schemaPronto) return;
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS allegati_r2 (
      id INTEGER PRIMARY KEY AUTOINCREMENT, tipo TEXT NOT NULL, socio_id TEXT NOT NULL, anno INTEGER,
      r2_key TEXT NOT NULL UNIQUE, nome_file TEXT, mime TEXT, dimensione INTEGER,
      caricato_da TEXT, caricato_il TEXT DEFAULT (datetime('now')), note TEXT)`),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_allegati_socio ON allegati_r2 (socio_id, tipo)')
  ]);
  schemaPronto = true;
}

const nomeOperatore = (u) => (u ? `${u.nome || ''} ${u.cognome || ''}`.trim() || u.email || '' : '');

// Riconosce il formato dai primi byte del file (il nome e il tipo dichiarato dal browser non bastano)
export async function riconosciFormato(file) {
  const b = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return { ext: 'pdf', mime: 'application/pdf' };
  if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return { ext: 'jpg', mime: 'image/jpeg' };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return { ext: 'png', mime: 'image/png' };
  return null;
}

const nomePulito = (n, ext) => {
  const base = String(n || 'documento').replace(/\.[^.]*$/, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 _-]+/g, '').trim().replace(/\s+/g, '_').slice(0, 80) || 'documento';
  return `${base}.${ext}`;
};

// Salva un documento: usato dalle rotte qui sotto e dalla domanda cartacea (1-1-azioni.js).
// Restituisce { ok: true, id } oppure { ok: false, errore: 'testo per l'operatore' }
export async function salvaAllegato(env, { tipo, socioId, anno = null, file, user = null, request = null }) {
  const def = TIPI_ALLEGATO[tipo];
  if (!def) return { ok: false, errore: 'Tipo di documento non riconosciuto.' };
  if (!socioId) return { ok: false, errore: 'Socio non indicato.' };
  if (!file || typeof file === 'string' || !file.size) return { ok: false, errore: 'Nessun file scelto.' };
  if (file.size > MAX_BYTE) return { ok: false, errore: 'Il file supera i 10 MB. Riduci la risoluzione della scansione (300 dpi bastano) e riprova.' };
  if (!env.MEDIA) return { ok: false, errore: 'Archivio dei file (R2) non collegato al Worker.' };
  const formato = await riconosciFormato(file);
  if (!formato) return { ok: false, errore: 'Formato non ammesso: carica un PDF, un JPG o un PNG.' };
  const annoNum = def.conAnno ? (parseInt(anno, 10) || null) : null;
  if (def.conAnno && (!annoNum || annoNum < 2000 || annoNum > 2100)) return { ok: false, errore: 'Indica l\'anno della tessera.' };
  await assicuraSchemaAllegati(env);
  const esiste = await env.DB.prepare('SELECT id FROM soci WHERE id = ?').bind(String(socioId)).first().catch(() => null);
  if (!esiste) return { ok: false, errore: 'Socio non trovato.' };
  const rnd = new Uint8Array(12); crypto.getRandomValues(rnd);
  const codice = Array.from(rnd).map(x => x.toString(16).padStart(2, '0')).join('');
  const chiave = `riservati/${tipo}/${String(socioId).replace(/[^A-Za-z0-9_-]/g, '')}/${codice}.${formato.ext}`;
  const nome = nomePulito(file.name, formato.ext);
  await env.MEDIA.put(chiave, file.stream(), { httpMetadata: { contentType: formato.mime }, customMetadata: { tipo, socio: String(socioId) } });
  try {
    const r = await env.DB.prepare('INSERT INTO allegati_r2 (tipo, socio_id, anno, r2_key, nome_file, mime, dimensione, caricato_da) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(tipo, String(socioId), annoNum, chiave, nome, formato.mime, file.size, nomeOperatore(user) || null).run();
    return { ok: true, id: r.meta && r.meta.last_row_id };
  } catch (e) {
    await env.MEDIA.delete(chiave).catch(() => {});
    throw e;
  }
}

// Eliminazione definitiva di tutti i documenti di un socio (usata da «Elimina socio» in 1.2)
export async function eliminaAllegatiSocio(env, socioId) {
  try {
    await assicuraSchemaAllegati(env);
    const r = await env.DB.prepare('SELECT id, r2_key FROM allegati_r2 WHERE socio_id = ?').bind(String(socioId)).all();
    const righe = r.results || [];
    for (const a of righe) await env.MEDIA.delete(a.r2_key).catch(() => {});
    if (righe.length) await env.DB.prepare('DELETE FROM allegati_r2 WHERE socio_id = ?').bind(String(socioId)).run();
    return righe.length;
  } catch (e) { console.error('Documenti del socio non eliminati:', e); return 0; }
}

// Conteggio dei documenti per socio e tipo (per i bollini nelle tabelle): { "<socio>": { "<tipo>": n } }
export async function contaAllegati(env, tipi = null) {
  const out = {};
  try {
    await assicuraSchemaAllegati(env);
    const r = await env.DB.prepare('SELECT socio_id, tipo, COUNT(*) AS n FROM allegati_r2 GROUP BY socio_id, tipo').all();
    (r.results || []).forEach(x => { if (tipi && !tipi.includes(x.tipo)) return; (out[x.socio_id] = out[x.socio_id] || {})[x.tipo] = Number(x.n); });
  } catch (e) { console.error('Conteggio documenti non riuscito:', e); }
  return out;
}

const json = (dati, status = 200) => new Response(JSON.stringify(dati), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

async function elencoPerPagina(env, pagina, socioId) {
  await assicuraSchemaAllegati(env);
  const tipi = Object.keys(TIPI_ALLEGATO).filter(t => TIPI_ALLEGATO[t].pagine.includes(pagina));
  if (!tipi.length) return [];
  const r = await env.DB.prepare(`SELECT id, tipo, anno, nome_file, mime, dimensione, caricato_da, caricato_il FROM allegati_r2 WHERE socio_id = ? AND tipo IN (${tipi.map(() => '?').join(',')}) ORDER BY caricato_il DESC, id DESC`)
    .bind(String(socioId), ...tipi).all();
  return (r.results || []).map(a => ({ ...a, etichetta: TIPI_ALLEGATO[a.tipo].etichetta }));
}

// Restituisce null se la richiesta non riguarda i documenti
export async function gestisciAllegati(request, env, ctx, url, user) {
  const m = url.pathname.match(/^\/admin\/allegati\/(1-[1245])\/(elenco|carica|apri|elimina)(?:\/(\d+))?\/?$/);
  if (!m) return null;
  const [, pagina, azione, idStr] = m;
  if (!PAGINE.includes(pagina) || !user) return json({ ok: false, errore: 'Operazione non consentita.' }, 403);
  const tipiPagina = Object.keys(TIPI_ALLEGATO).filter(t => TIPI_ALLEGATO[t].pagine.includes(pagina));
  try {
    if (azione === 'elenco' && request.method === 'GET') {
      const socioId = url.searchParams.get('socio_id');
      if (!socioId) return json({ ok: false, errore: 'Socio non indicato.' }, 400);
      return json({ ok: true, elenco: await elencoPerPagina(env, pagina, socioId) });
    }
    if (azione === 'apri' && request.method === 'GET' && idStr) {
      await assicuraSchemaAllegati(env);
      const a = await env.DB.prepare('SELECT * FROM allegati_r2 WHERE id = ?').bind(Number(idStr)).first();
      if (!a || !tipiPagina.includes(a.tipo)) return new Response('Documento non trovato.', { status: 404, headers: { 'Cache-Control': 'no-store' } });
      const obj = await env.MEDIA.get(a.r2_key);
      if (!obj) return new Response('Il file non è più presente nell\'archivio.', { status: 404, headers: { 'Cache-Control': 'no-store' } });
      ctx.waitUntil(registraAttivita(env, { utente: user, request, area: '1', pagina: `Pagina ${pagina.replace('-', '.')}`, azione: 'Documento riservato aperto', dettaglio: `${TIPI_ALLEGATO[a.tipo].etichetta} · socio n. ${a.socio_id} · documento n. ${a.id}` }));
      const nome = String(a.nome_file || `documento.${a.mime === 'application/pdf' ? 'pdf' : 'jpg'}`).replace(/"/g, '');
      return new Response(obj.body, { headers: {
        'Content-Type': a.mime || 'application/octet-stream',
        'Content-Disposition': `inline; filename="${nome}"`,
        'Cache-Control': 'no-store, private',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
        'Referrer-Policy': 'no-referrer'
      } });
    }
    if (azione === 'carica' && request.method === 'POST') {
      const f = await request.formData();
      const tipo = String(f.get('tipo') || '');
      if (!tipiPagina.includes(tipo)) return json({ ok: false, errore: 'Questo tipo di documento non si carica da questa pagina.' }, 400);
      const socioId = String(f.get('socio_id') || '');
      const esito = await salvaAllegato(env, { tipo, socioId, anno: f.get('anno'), file: f.get('file'), user, request });
      if (!esito.ok) return json(esito, 400);
      return json({ ok: true, elenco: await elencoPerPagina(env, pagina, socioId) });
    }
    if (azione === 'elimina' && request.method === 'POST') {
      const f = await request.formData();
      await assicuraSchemaAllegati(env);
      const a = await env.DB.prepare('SELECT * FROM allegati_r2 WHERE id = ?').bind(Number(f.get('id') || 0)).first();
      if (!a || !tipiPagina.includes(a.tipo)) return json({ ok: false, errore: 'Documento non trovato.' }, 404);
      await env.MEDIA.delete(a.r2_key).catch(() => {});
      await env.DB.prepare('DELETE FROM allegati_r2 WHERE id = ?').bind(a.id).run();
      return json({ ok: true, elenco: await elencoPerPagina(env, pagina, a.socio_id) });
    }
    return json({ ok: false, errore: 'Operazione non riconosciuta.' }, 404);
  } catch (e) {
    console.error('Documenti riservati:', e);
    return json({ ok: false, errore: 'Operazione non riuscita per un problema tecnico. Riprova; se continua, guarda il Registro attività (6.4).' }, 500);
  }
}

/* ------------------------------ PANNELLO NELLE PAGINE ------------------------------
   pannelloAllegati(pagina, { puoModificare, puoEliminare }) restituisce l'HTML di un riquadro «Documenti firmati»
   da inserire nella scheda del socio. La pagina, quando apre la scheda, chiama:
       window.allegatiApri('<id contenitore>', socioId)
   Lo script è unico e si include una volta con SCRIPT_ALLEGATI. */
export function pannelloAllegati(idContenitore, pagina, { puoModificare = false, puoEliminare = false, titolo = 'Documenti firmati (scansioni)' } = {}) {
  const tipi = Object.keys(TIPI_ALLEGATO).filter(t => TIPI_ALLEGATO[t].pagine.includes(pagina)).map(t => ({ t, e: TIPI_ALLEGATO[t].etichetta, a: !!TIPI_ALLEGATO[t].conAnno }));
  const cfg = JSON.stringify({ pagina, tipi, m: !!puoModificare, e: !!puoEliminare }).replace(/</g, '\\u003c').replace(/'/g, '&#39;');
  return `<section id="${idContenitore}" class="all-pannello" data-allegati='${cfg}' style="margin-top:1rem;padding:0.9rem 1rem;border:1px solid #272a37;border-radius:10px;background:#0d0e13;">
    <h4 style="margin:0 0 0.35rem;font-size:0.9rem;color:#f4f4f5;">📎 ${titolo}</h4>
    <p style="margin:0 0 0.6rem;font-size:0.76rem;color:#a1a1aa;">File riservati: si aprono solo dal gestionale e ogni apertura finisce nel Registro attività. PDF, JPG o PNG fino a 10 MB.</p>
    <div class="all-elenco" aria-live="polite" style="font-size:0.84rem;color:#a1a1aa;">Apri la scheda di un socio per vedere i documenti.</div>
    <div class="all-form" style="margin-top:0.6rem;"></div>
  </section>`;
}

export const SCRIPT_ALLEGATI = `<script>
(function () {
  if (window.allegatiApri) return;
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var kb = function (n) { n = Number(n || 0); return n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; };
  var dataIt = function (s) { s = String(s || ''); return s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4); };
  function disegna(box, socioId, elenco, avviso) {
    var cfg = JSON.parse(box.getAttribute('data-allegati'));
    var el = box.querySelector('.all-elenco');
    var righe = (elenco || []).map(function (a) {
      return '<div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;padding:0.5rem 0.7rem;border:1px solid #272a37;border-radius:8px;margin-bottom:0.4rem;background:#111218;">' +
        '<div style="min-width:0;"><div style="color:#f4f4f5;font-weight:600;font-size:0.84rem;">' + esc(a.etichetta) + (a.anno ? ' ' + esc(a.anno) : '') + '</div>' +
        '<div style="color:#a1a1aa;font-size:0.74rem;overflow-wrap:anywhere;">' + esc(a.nome_file) + ' · ' + kb(a.dimensione) + ' · caricato il ' + dataIt(a.caricato_il) + (a.caricato_da ? ' da ' + esc(a.caricato_da) : '') + '</div></div>' +
        '<div style="display:flex;gap:0.4rem;">' +
        '<a href="/admin/allegati/' + cfg.pagina + '/apri/' + a.id + '" target="_blank" rel="noopener" style="background:#272a37;color:#fff;padding:0.35rem 0.7rem;border-radius:6px;font-size:0.78rem;text-decoration:none;font-weight:600;">Apri</a>' +
        (cfg.e ? '<button type="button" data-elimina="' + a.id + '" style="background:transparent;border:1px solid #ef4444;color:#fca5a5;padding:0.35rem 0.7rem;border-radius:6px;font-size:0.78rem;cursor:pointer;">Elimina</button>' : '') +
        '</div></div>';
    }).join('');
    el.innerHTML = (avviso ? '<div role="alert" style="margin-bottom:0.5rem;padding:0.5rem 0.7rem;border-radius:8px;border:1px solid ' + (avviso.ok ? '#10b981;color:#6ee7b7' : '#ef4444;color:#fca5a5') + ';font-size:0.8rem;">' + esc(avviso.testo) + '</div>' : '') +
      (righe || '<div style="color:#a1a1aa;font-size:0.82rem;">Nessun documento caricato.</div>');
    el.querySelectorAll('[data-elimina]').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('Eliminare definitivamente questo documento? Il file viene cancellato dall\\'archivio e non si può recuperare.')) return;
        var fd = new FormData(); fd.append('id', b.getAttribute('data-elimina'));
        invia(box, socioId, '/admin/allegati/' + cfg.pagina + '/elimina', fd, 'Documento eliminato.');
      };
    });
    var form = box.querySelector('.all-form');
    if (!cfg.m) { form.innerHTML = ''; return; }
    var anno = new Date().getFullYear();
    form.innerHTML = '<div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:flex-end;">' +
      '<label style="display:flex;flex-direction:column;gap:0.2rem;font-size:0.76rem;color:#a1a1aa;flex:1 1 200px;">Tipo di documento<select class="all-tipo" style="background:#111218;border:1px solid #272a37;color:#f4f4f5;border-radius:6px;padding:0.45rem;">' +
      cfg.tipi.map(function (t) { return '<option value="' + t.t + '" data-anno="' + (t.a ? 1 : 0) + '">' + esc(t.e) + '</option>'; }).join('') + '</select></label>' +
      '<label class="all-anno-box" style="display:none;flex-direction:column;gap:0.2rem;font-size:0.76rem;color:#a1a1aa;width:6.5rem;">Anno<input class="all-anno" type="number" min="2000" max="2100" value="' + anno + '" style="background:#111218;border:1px solid #272a37;color:#f4f4f5;border-radius:6px;padding:0.45rem;"></label>' +
      '<label style="display:flex;flex-direction:column;gap:0.2rem;font-size:0.76rem;color:#a1a1aa;flex:2 1 220px;">File (PDF, JPG o PNG)<input class="all-file" type="file" accept="application/pdf,image/jpeg,image/png" style="color:#d4d4d8;font-size:0.8rem;"></label>' +
      '<button type="button" class="all-carica" style="background:#2563eb;color:#fff;border:none;border-radius:6px;padding:0.55rem 1rem;font-weight:600;font-size:0.82rem;cursor:pointer;">Carica</button></div>';
    var sel = form.querySelector('.all-tipo'), boxAnno = form.querySelector('.all-anno-box');
    var aggiornaAnno = function () { boxAnno.style.display = sel.options[sel.selectedIndex].getAttribute('data-anno') === '1' ? 'flex' : 'none'; };
    sel.onchange = aggiornaAnno; aggiornaAnno();
    form.querySelector('.all-carica').onclick = function () {
      var file = form.querySelector('.all-file').files[0];
      if (!file) { disegna(box, socioId, elenco, { ok: false, testo: 'Scegli prima il file da caricare.' }); return; }
      if (file.size > 10 * 1024 * 1024) { disegna(box, socioId, elenco, { ok: false, testo: 'Il file supera i 10 MB.' }); return; }
      var fd = new FormData(); fd.append('socio_id', socioId); fd.append('tipo', sel.value); fd.append('anno', form.querySelector('.all-anno').value); fd.append('file', file);
      this.disabled = true; this.textContent = 'Caricamento…';
      invia(box, socioId, '/admin/allegati/' + cfg.pagina + '/carica', fd, 'Documento caricato.');
    };
  }
  function invia(box, socioId, url, fd, ok) {
    fetch(url, { method: 'POST', body: fd, headers: { 'Accept': 'application/json' }, credentials: 'same-origin' })
      .then(function (r) { return r.text().then(function (t) { try { return JSON.parse(t); } catch (_) { return { ok: false, errore: t || 'Operazione non riuscita.' }; } }); })
      .then(function (d) { disegna(box, socioId, d.elenco || box._elenco || [], d.ok ? { ok: true, testo: ok } : { ok: false, testo: d.errore || 'Operazione non riuscita.' }); if (d.elenco) box._elenco = d.elenco; })
      .catch(function () { disegna(box, socioId, box._elenco || [], { ok: false, testo: 'Connessione non riuscita. Riprova.' }); });
  }
  window.allegatiApri = function (idBox, socioId) {
    var box = document.getElementById(idBox); if (!box || !socioId) return;
    var cfg = JSON.parse(box.getAttribute('data-allegati'));
    box.querySelector('.all-elenco').textContent = 'Caricamento dei documenti…'; box.querySelector('.all-form').innerHTML = '';
    fetch('/admin/allegati/' + cfg.pagina + '/elenco?socio_id=' + encodeURIComponent(socioId), { headers: { 'Accept': 'application/json' }, credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (d) { box._elenco = d.elenco || []; disegna(box, socioId, box._elenco, d.ok ? null : { ok: false, testo: d.errore || 'Elenco non disponibile.' }); })
      .catch(function () { box.querySelector('.all-elenco').textContent = 'Elenco dei documenti non disponibile. Riprova.'; });
  };
})();
</script>`;
