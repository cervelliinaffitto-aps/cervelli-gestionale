// src/area5-builder/5-1-form-builder.js
// Sezione 5.1 - Form Builder Dinamico: la "fabbrica dei moduli"
// - Cartelle stile HUB (icona, colore, nome) create e gestite dalla pagina; ogni cartella si apre in un popup.
// - Moduli "di sistema" (Domanda di ammissione a socio): scrivono nella 1.1, campi collegati al database protetti.
// - Moduli "liberi" (laboratori, eventi, cene...): pagina pubblica /modulo/<codice> e registro risposte proprio.
// - "Modelli" di partenza (es. Dati personali & Privacy GDPR): non pubblicabili, servono come base.
// - Stati: bozza / pubblicato / archiviato. Storico ultime 20 versioni per ogni modulo.
// Modulo isolato: crea e aggiorna da solo le tabelle D1 se mancano (nessuna migrazione manuale).

//
// Pacchetto R1: il file è diviso in parti (5-1-schemi, 5-1-dati, 5-1-elenco, 5-1-editor, 5-1-editor-client).
// Qui restano la vista Risposte e l'ingresso della sezione; tutti i nomi pubblici si importano ancora da questo file.
import { esc, dataIt } from './5-1-schemi.js';
import { assicuraTabelle, caricaModulo, etichetteCampi, valoreLeggibile } from './5-1-dati.js';
import { avviso, stili, badgeStato, vistaElenco } from './5-1-elenco.js';
import { vistaEditor } from './5-1-editor.js';
export { STATI_MODULO, MODULI_SISTEMA, SCHEMA_ISCRIZIONE_DEFAULT, SCHEMA_MODELLO_BASE, codiceDaNome } from './5-1-schemi.js';
export { assicuraTabelle, normalizzaSchema, caricaModulo, caricaSchemaModulo, etichetteCampi, valoreLeggibile, handleFormBuilderPost } from './5-1-dati.js';


// ------------------------------ RISPOSTE ------------------------------
async function vistaRisposte(env, settings, url, modulo) {
  const colore = settings.colore_area_5 || '#6B21A8';
  const filtro = ['nuova', 'letta', 'archiviata'].includes(url.searchParams.get('stato')) ? url.searchParams.get('stato') : '';
  const r = await env.DB.prepare('SELECT * FROM moduli_risposte WHERE slug = ? ORDER BY ricevuto_il DESC, id DESC LIMIT 500').bind(modulo.slug).all();
  const tutte = r.results || [];
  const righe = filtro ? tutte.filter(x => (x.stato || 'nuova') === filtro) : tutte;
  const campi = etichetteCampi(modulo.schema);
  const conta = (s) => tutte.filter(x => (x.stato || 'nuova') === s).length;
  const base = `/admin?view=5-1&risposte=${encodeURIComponent(modulo.slug)}`;
  const filtri = [['', `Tutte (${tutte.length})`], ['nuova', `🔴 Nuove (${conta('nuova')})`], ['letta', `✓ Lette (${conta('letta')})`], ['archiviata', `🗄️ Archiviate (${conta('archiviata')})`]];
  const formAz = (x, az, valore, etichetta, conferma, extraCls = '') => `<form method="POST" action="/admin/form-builder/${az}" style="display:inline;"${conferma ? ` onsubmit="return confirm('${conferma}');"` : ''}><input type="hidden" name="slug" value="${esc(modulo.slug)}"><input type="hidden" name="id" value="${esc(x.id)}">${valore ? `<input type="hidden" name="valore" value="${valore}">` : ''}<button type="submit" class="fb-btn fb-btn-mini ${extraCls}">${etichetta}</button></form>`;

  return `${stili(colore)}
  <style>
    .fb-risp { border:1px solid #1e2029; background:#0d0e13; border-radius:9px; margin-top:0.5rem; }
    .fb-risp summary { list-style:none; cursor:pointer; display:flex; gap:0.75rem; align-items:center; padding:0.7rem 0.85rem; flex-wrap:wrap; }
    .fb-risp summary::-webkit-details-marker { display:none; }
    .fb-risp-nome { color:#f4f4f5; font-weight:600; font-size:0.9rem; flex:1; min-width:180px; }
    .fb-risp-corpo { padding:0 0.85rem 0.85rem; display:grid; grid-template-columns:minmax(160px, 1fr) 2fr; gap:0.35rem 1rem; font-size:0.82rem; }
    .fb-risp-corpo dt { color:#a1a1aa; } .fb-risp-corpo dd { margin:0; color:#e4e4e7; white-space:pre-wrap; word-break:break-word; }
    @media (max-width: 640px) { .fb-risp-corpo { grid-template-columns:1fr; } }
    body.light-theme .fb-risp { background:#f8f8fa; border-color:#e4e4e7; }
    body.light-theme .fb-risp-nome, body.light-theme .fb-risp-corpo dd { color:#18181b; }
    body.light-theme .fb-risp-corpo dt { color:#52525b; }
  </style>
  <div class="fb-wrap">
    <a href="/admin?view=5-1${modulo.cartella_id ? '&cartella=' + modulo.cartella_id : ''}" class="fb-btn fb-btn-mini" style="margin-bottom:0.9rem;">← Torna ai moduli</a>
    <div class="fb-testa">
      <div>
        <h1 class="fb-titolo">📥 Risposte · ${esc(modulo.titolo)} ${badgeStato(modulo.stato)}</h1>
        <p class="fb-sotto">Registro delle richieste arrivate dal modulo pubblico. Apri una riga per leggerla tutta. Dati personali: conservali solo per il tempo necessario e cancellali quando non servono più (GDPR).</p>
      </div>
      <div class="fb-azioni">
        <a class="fb-btn" href="/admin?view=5-1&modulo=${encodeURIComponent(modulo.slug)}">✏️ Modifica modulo</a>
        <a class="fb-btn fb-btn-primary" href="/admin/form-builder/csv?slug=${encodeURIComponent(modulo.slug)}">⬇️ Esporta CSV (Excel)</a>
      </div>
    </div>
    ${avviso(url.searchParams.get('msg'))}
    <div class="fb-azioni" style="margin-bottom:0.6rem;">${filtri.map(([v, l]) => `<a class="fb-btn fb-btn-mini${filtro === v ? ' fb-btn-primary' : ''}" href="${base}${v ? '&stato=' + v : ''}">${l}</a>`).join('')}</div>
    ${righe.length ? righe.map(x => {
      let d = {}; try { d = JSON.parse(x.dati_json); } catch (_) {}
      const st = x.stato || 'nuova';
      return `<details class="fb-risp">
        <summary>
          <span class="fb-risp-nome">${st === 'nuova' ? '🔴 ' : ''}${esc(x.nominativo || 'Senza nome')}<span class="fb-muted" style="font-weight:400;"> · ${esc(x.email || '')}</span></span>
          <span class="fb-muted">${esc(dataIt(x.ricevuto_il))}</span>
        </summary>
        <dl class="fb-risp-corpo">${campi.map(c => `<dt>${esc(c.etichetta.slice(0, 90))}</dt><dd>${esc(valoreLeggibile(c, d[c.chiave], d)) || '—'}</dd>`).join('')}</dl>
        <div class="fb-azioni" style="padding:0 0.85rem 0.85rem;">
          ${st !== 'letta' ? formAz(x, 'risposta-stato', 'letta', '✓ Segna come letta') : formAz(x, 'risposta-stato', 'nuova', '🔴 Segna come nuova')}
          ${st !== 'archiviata' ? formAz(x, 'risposta-stato', 'archiviata', '🗄️ Archivia') : ''}
          ${formAz(x, 'risposta-elimina', '', '🗑️ Elimina', 'Eliminare definitivamente questa risposta?', 'fb-btn-danger')}
        </div>
      </details>`;
    }).join('') : `<div class="fb-card" style="text-align:center;padding:2rem;"><div style="font-size:2rem;">📭</div><p class="fb-muted">${tutte.length ? 'Nessuna risposta con questo filtro.' : (modulo.stato === 'pubblicato' ? 'Ancora nessuna risposta: condividi il link del modulo.' : 'Il modulo non è pubblicato: pubblicalo dalla sua cartella per iniziare a raccogliere risposte.')}</p></div>`}
  </div>`;
}

// ------------------------------ INGRESSO SEZIONE 5.1 ------------------------------
export async function loadFormBuilderView(env, settings = {}, url) {
  try {
    await assicuraTabelle(env);
    const slugEditor = url.searchParams.get('modulo');
    const slugRisposte = url.searchParams.get('risposte');
    if (slugEditor) {
      const m = await caricaModulo(env, slugEditor);
      if (m) return await vistaEditor(env, settings, url, m);
    }
    if (slugRisposte) {
      const m = await caricaModulo(env, slugRisposte);
      if (m && m.tipo === 'libero') return await vistaRisposte(env, settings, url, m);
    }
    return await vistaElenco(env, settings, url);
  } catch (err) {
    console.error('Errore vista Form Builder:', err);
    return `<div style="max-width:700px;margin:2rem auto;padding:1.5rem;border:1px solid #ef4444;border-radius:10px;color:#fca5a5;background:rgba(239,68,68,0.1);"><b>Impossibile aprire il Form Builder.</b><br><span style="font-size:0.85rem;">${esc(err.message || err)}</span></div>`;
  }
}
