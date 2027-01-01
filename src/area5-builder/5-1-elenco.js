// src/area5-builder/5-1-elenco.js
// Sezione 5.1 - Form Builder · messaggi, stili condivisi e vista elenco cartelle
// Pacchetto R1: parte staccata da 5-1-form-builder.js, codice invariato. Le altre pagine continuano a importare da 5-1-form-builder.js.
import { leggibileSu } from '../shared/aspetto-temi.js';
import { STATI_MODULO, MODULI_SISTEMA, sys, esc, dataIt } from './5-1-schemi.js';

// ---------------------------------------------------------------------------
// Viste
// ---------------------------------------------------------------------------
const MESSAGGI = {
  salvato: ['ok', '✓ Modulo salvato: la nuova versione è già attiva sulla pagina pubblica.'],
  ripristinato: ['ok', '✓ Versione ripristinata correttamente.'],
  dettagli_salvati: ['ok', '✓ Dettagli del modulo aggiornati.'],
  pagina_salvata: ['ok', '✓ Pagina pubblica aggiornata: i nuovi testi sono già online.'],
  email_salvate: ['ok', '✓ Email automatiche salvate: da ora partono con queste regole.'],
  nessuna_modifica: ['ok', 'Nessuna modifica da salvare.'],
  date_non_valide: ['err', 'La chiusura deve essere successiva all\'apertura: nessuna modifica salvata.'],
  creato: ['ok', '✓ Modulo creato in bozza: personalizzalo, salvalo e poi pubblicalo dalla sua cartella.'],
  duplicato: ['ok', '✓ Copia creata in bozza.'],
  stato_pubblicato: ['ok', '✓ Modulo pubblicato: ora è raggiungibile dal suo link.'],
  stato_bozza: ['ok', '✓ Modulo riportato in bozza: il link pubblico non è più attivo.'],
  stato_archiviato: ['ok', '✓ Modulo archiviato: il link pubblico non è più attivo, le risposte restano consultabili.'],
  spostato: ['ok', '✓ Modulo spostato.'],
  eliminato: ['ok', '✓ Modulo eliminato.'],
  cartella_creata: ['ok', '✓ Cartella creata.'],
  cartella_salvata: ['ok', '✓ Cartella aggiornata.'],
  cartella_eliminata: ['ok', '✓ Cartella eliminata.'],
  risposta_aggiornata: ['ok', '✓ Risposta aggiornata.'],
  risposta_eliminata: ['ok', '✓ Risposta eliminata definitivamente.'],
  nome_mancante: ['err', 'Scrivi un nome: nessuna modifica salvata.'],
  ha_risposte: ['err', 'Questo modulo ha già raccolto risposte: per non perderle puoi archiviarlo, non eliminarlo.'],
  cartella_non_vuota: ['err', 'La cartella contiene ancora dei moduli: spostali prima di eliminarla.'],
  cartella_non_trovata: ['err', 'Cartella non trovata.'],
  non_trovato: ['err', 'Modulo non trovato.'],
  azione_non_permessa: ['err', 'Azione non permessa per questo modulo.'],
  json_non_valido: ['err', 'Dati del modulo non leggibili: nessuna modifica salvata.'],
  versione_non_trovata: ['err', 'Versione non trovata nello storico.'],
  errore_db: ['err', 'Errore di salvataggio su D1: nessuna modifica applicata.'],
  azione_sconosciuta: ['err', 'Azione non riconosciuta.']
};

function avviso(msg) {
  const m = MESSAGGI[msg];
  return m ? `<div class="fb-avviso ${m[0]}" role="status">${esc(m[1])}</div>` : '';
}

function stili(colore) {
  return `
  <style>
    .fb-wrap { max-width: 1400px; margin: 0 auto; }
    .fb-titolo { font-family:'Outfit',sans-serif; color:#f4f4f5; font-size:1.5rem; margin:0 0 0.3rem; }
    .fb-sotto { color:#a1a1aa; font-size:0.88rem; margin:0; max-width:760px; line-height:1.45; }
    .fb-testa { display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; flex-wrap:wrap; margin-bottom:1.25rem; }
    .fb-azioni { display:flex; gap:0.5rem; flex-wrap:wrap; align-items:center; }
    .fb-btn { background:#181922; border:1px solid #272a37; color:#e4e4e7; padding:0.5rem 0.9rem; border-radius:6px; font-size:0.82rem; cursor:pointer; font-family:inherit; display:inline-flex; align-items:center; gap:0.35rem; text-decoration:none; line-height:1.2; }
    .fb-btn:hover { border-color:${colore}; }
    .fb-btn-primary { background:${colore}; border-color:${colore}; color:#fff; font-weight:600; }
    .fb-btn-danger:hover { border-color:#ef4444; color:#fca5a5; }
    .fb-btn-mini { padding:0.28rem 0.55rem; font-size:0.75rem; }
    .fb-btn[disabled] { opacity:0.35; cursor:not-allowed; }
    .fb-card { background:#13141b; border:1px solid #272a37; border-radius:12px; padding:1rem 1.1rem; margin-bottom:0.9rem; }
    .fb-avviso { padding:0.8rem 1rem; border-radius:8px; font-size:0.88rem; margin-bottom:1rem; font-weight:600; }
    .fb-avviso.ok { background:rgba(16,185,129,0.18); border:1px solid #10b981; color:#a7f3d0; animation:fbSvanisci 0.6s ease 10s forwards; overflow:hidden; }
    @keyframes fbSvanisci { to { opacity:0; max-height:0; padding-top:0; padding-bottom:0; margin-bottom:0; border-width:0; } }
    .fb-avviso.err { background:rgba(239,68,68,0.16); border:1px solid #ef4444; color:#fecaca; }
    .fb-stato { display:inline-flex; align-items:center; gap:0.3rem; font-size:0.7rem; font-weight:700; padding:2px 9px; border-radius:999px; border:1px solid currentColor; white-space:nowrap; }
    .fb-badge { font-size:0.66rem; padding:1px 7px; border-radius:999px; border:1px solid #333645; color:#a1a1aa; margin-left:0.3rem; white-space:nowrap; }
    .fb-badge-sys { border-color:${colore}aa; color:${colore}; font-weight:600; }
    .fb-badge-req { border-color:#ef444488; color:#f87171; }
    .fb-modal { display:none; position:fixed; inset:0; background:rgba(0,0,0,0.7); z-index:1000; align-items:flex-start; justify-content:center; padding:2rem 1rem; overflow-y:auto; }
    .fb-modal.aperto { display:flex; }
    .fb-box { background:#13141b; border:1px solid #272a37; border-radius:12px; width:100%; max-width:620px; padding:1.4rem; }
    .fb-box-largo { max-width:960px; }
    /* Popup cartella: al centro, tinto col colore della cartella, cresce con i moduli fino all'80% dello schermo */
    #fb-modal-cartella.aperto { align-items:center; }
    #fb-modal-cartella .fb-box { --tinta:${colore}; display:flex; flex-direction:column; max-height:80vh; border-top:4px solid var(--tinta); background:#16131f; background:color-mix(in srgb, var(--tinta) 14%, #13141b); border-color:color-mix(in srgb, var(--tinta) 45%, #272a37); }
    #fb-modal-cartella #fb-mc-lista { overflow-y:auto; min-height:0; margin-right:-0.5rem; padding-right:0.5rem; }
    body.light-theme #fb-modal-cartella .fb-box { background:#f6f2fb !important; background:color-mix(in srgb, var(--tinta) 9%, #ffffff) !important; border-color:color-mix(in srgb, var(--tinta) 40%, #cbd5e1) !important; }
    @media (max-width: 600px) { #fb-modal-cartella { padding:0.75rem; } #fb-modal-cartella .fb-box { max-height:90vh; } }
    .fb-box h3 { font-family:'Outfit',sans-serif; color:#f4f4f5; margin:0 0 1rem; }
    .fb-lab { display:flex; flex-direction:column; gap:0.3rem; font-size:0.78rem; color:#a1a1aa; margin-bottom:0.75rem; }
    .fb-input { background:#0d0e13; border:1px solid #272a37; color:#f4f4f5; padding:0.55rem 0.65rem; border-radius:6px; font-size:0.86rem; font-family:inherit; width:100%; box-sizing:border-box; }
    .fb-input:focus { outline:none; border-color:${colore}; }
    .fb-input[disabled] { opacity:0.5; }
    .fb-2col { display:grid; grid-template-columns:1fr 1fr; gap:0.75rem; }
    @media (max-width: 640px) { .fb-2col { grid-template-columns:1fr; } }
    .fb-chiudi-riga { display:flex; justify-content:flex-end; gap:0.5rem; margin-top:1.1rem; flex-wrap:wrap; }
    .fb-muted { color:#a1a1aa; font-size:0.78rem; }
    details.fb-tips { border:1px solid ${colore}55; background:${colore}12; border-radius:8px; padding:0.6rem 0.9rem; margin-bottom:1rem; font-size:0.83rem; color:#d4d4d8; }
    details.fb-tips summary { cursor:pointer; font-weight:600; color:#e4e4e7; }
    details.fb-tips ul { margin:0.5rem 0 0.2rem 1.1rem; padding:0; line-height:1.5; }
    body.light-theme .fb-titolo, body.light-theme .fb-box h3 { color:#18181b; }
    body.light-theme .fb-sotto, body.light-theme .fb-muted, body.light-theme .fb-lab { color:#52525b; }
    body.light-theme .fb-card, body.light-theme .fb-box { background:#ffffff; border-color:#e4e4e7; }
    body.light-theme .fb-input { background:#f8f8fa; border-color:#d4d4d8; color:#18181b; }
    body.light-theme .fb-btn { background:#f4f4f5; border-color:#d4d4d8; color:#27272a; }
    body.light-theme .fb-btn-primary { background:${colore}; border-color:${colore}; color:#fff; }
    body.light-theme .fb-avviso.ok { background:#dcfce7; border-color:#16a34a; color:#14532d; }
    body.light-theme .fb-avviso.err { background:#fee2e2; border-color:#dc2626; color:#7f1d1d; }
    body.light-theme .fb-badge { border-color:#d4d4d8; color:#52525b; }
    body.light-theme .fb-badge-req { border-color:#fca5a5; color:#b91c1c; }
    body.light-theme details.fb-tips { color:#3f3f46; background:${colore}0f; }
    body.light-theme details.fb-tips summary { color:#18181b; }
  </style>`;
}

function badgeStato(stato) {
  const s = STATI_MODULO[stato] || STATI_MODULO.bozza;
  return `<span class="fb-stato" style="color:${s.colore};">● ${esc(s.label)}</span>`;
}

function linkPubblico(m) {
  if (m.tipo === 'sistema') return (MODULI_SISTEMA[m.slug] || {}).pubblico || '';
  if (m.tipo === 'modello') return '';
  return '/modulo/' + m.slug;
}

const EMOJI_CARTELLE = ['🪪', '👥', '🎓', '🧒', '🎭', '🎟️', '🍽️', '🔪', '🕵️', '🎤', '🎬', '🎶', '💃', '📚', '🎨', '🏛️', '🤝', '❤️', '🌟', '📅', '📣', '🎄', '☀️', '🏕️', '🧩', '📐', '📁', '🗂️', '📝', '💶', '🏆', '🍷'];
const COLORI_CARTELLE = ['#1E40AF', '#15803D', '#881337', '#B45309', '#6B21A8', '#334155', '#0E7490', '#BE185D'];

// ------------------------------ ELENCO (cartelle) ------------------------------
async function vistaElenco(env, settings, url) {
  const colore = settings.colore_area_5 || '#6B21A8';
  const [rc, rm, rr] = await Promise.all([
    env.DB.prepare('SELECT * FROM moduli_cartelle ORDER BY ordine, nome').all(),
    env.DB.prepare('SELECT slug, titolo, tipo, stato, descrizione, cartella_id, versione, aggiornato_il FROM moduli_form ORDER BY titolo COLLATE NOCASE').all(),
    env.DB.prepare("SELECT slug, COUNT(*) AS n, SUM(CASE WHEN stato = 'nuova' THEN 1 ELSE 0 END) AS nuove FROM moduli_risposte GROUP BY slug").all()
  ]);
  const cartelle = rc.results || [];
  const conteggi = {};
  (rr.results || []).forEach(x => { conteggi[x.slug] = { n: x.n, nuove: x.nuove || 0 }; });
  const idCartelle = new Set(cartelle.map(c => c.id));
  const moduli = (rm.results || []).map(m => ({
    ...m, tipo: m.tipo || 'libero', stato: m.stato || 'bozza',
    cartella_id: idCartelle.has(m.cartella_id) ? m.cartella_id : 0,
    link: linkPubblico({ ...m, tipo: m.tipo || 'libero' }),
    collegato: (MODULI_SISTEMA[m.slug] || {}).collegato || '',
    // I1-sexies: i moduli di sistema (es. iscrizione) si leggono nel fascicolo di 1.1, non qui:
    // in 5.1 non mostrano alcun numero di risposte, così il bollino della cartella non resta acceso per sempre.
    risposte: (m.tipo || 'libero') === 'libero' ? (conteggi[m.slug] || { n: 0, nuove: 0 }) : { n: 0, nuove: 0 },
    data: dataIt(m.aggiornato_il)
  }));
  if (moduli.some(m => !m.cartella_id)) cartelle.push({ id: 0, nome: 'Senza cartella', icona: '🗃️', colore: '#71717a', sistema: 1, virtuale: true });

  const tessere = cartelle.map(c => {
    const dentro = moduli.filter(m => m.cartella_id === c.id);
    const pub = dentro.filter(m => m.stato === 'pubblicato').length;
    const boz = dentro.filter(m => m.stato === 'bozza').length;
    const nuove = dentro.reduce((s, m) => s + (m.risposte.nuove || 0), 0);
    return `
      <div class="fb-cartella-cella" style="--cc:${esc(c.colore || colore)};--cct:${leggibileSu(c.colore || colore, '#1a1b24')};--cctl:${leggibileSu(c.colore || colore, '#f1f5f9')};">
      <div class="fb-cartella" data-apri-cartella="${c.id}" tabindex="0" role="button">
        <div class="fb-cartella-icona">${esc(c.icona || '📁')}</div>
        <div class="fb-cartella-nome">${esc(c.nome)}</div>
        <div class="fb-cartella-info">${dentro.length} ${dentro.length === 1 ? 'modulo' : 'moduli'}${pub ? ` · ${pub} pubblicat${pub === 1 ? 'o' : 'i'}` : ''}${boz ? ` · ${boz} bozz${boz === 1 ? 'a' : 'e'}` : ''}</div>
        ${nuove ? `<span class="fb-cartella-nuove">${nuove} nuov${nuove === 1 ? 'a risposta' : 'e risposte'}</span>` : ''}
        <div class="fb-cartella-apri">Apri cartella →</div>
      </div>
      ${c.virtuale ? '' : `<button type="button" class="fb-cartella-mod" data-mod-cartella="${c.id}" title="Modifica cartella" aria-label="Modifica la cartella ${esc(c.nome)}">✏️</button>`}
      </div>`;
  }).join('');

  const opzCartelle = cartelle.filter(c => !c.virtuale).map(c => `<option value="${c.id}">${esc(c.icona || '📁')} ${esc(c.nome)}</option>`).join('');
  const basi = moduli.filter(m => m.tipo === 'modello').map(m => `<option value="modello:${esc(m.slug)}"${m.slug === 'modello-base' ? ' selected' : ''}>📐 ${esc(m.titolo)}</option>`).join('')
    + moduli.filter(m => m.tipo === 'libero').map(m => `<option value="copia:${esc(m.slug)}">⧉ Copia di: ${esc(m.titolo)}</option>`).join('')
    + '<option value="vuoto">▫️ Modulo vuoto (solo consenso privacy)</option>';

  const dati = JSON.stringify({ cartelle, moduli, stati: STATI_MODULO, apri: url.searchParams.get('cartella') || '' }).replace(/</g, '\\u003c');

  return `${stili(colore)}
  <style>
    .fb-cerca { position:relative; margin-bottom:1.1rem; max-width:520px; }
    .fb-risultati { margin-top:0.5rem; }
    .fb-griglia { display:grid; grid-template-columns:repeat(auto-fill, minmax(240px, 1fr)); gap:1.1rem; }
    .fb-cartella { position:relative; background:#111218; border:1px solid #1e2029; border-top:3px solid var(--cc); border-radius:10px; padding:1.2rem 1.2rem 1rem; cursor:pointer; transition:transform .15s ease, border-color .15s ease; display:flex; flex-direction:column; gap:0.35rem; min-height:150px; }
    .fb-cartella:hover, .fb-cartella:focus-visible { transform:translateY(-2px); border-color:var(--cc); outline:none; }
    .fb-cartella-icona { width:46px; height:46px; border-radius:12px; display:flex; align-items:center; justify-content:center; font-size:1.55rem; background:color-mix(in srgb, var(--cc) 22%, transparent); }
    .fb-cartella-nome { font-family:'Outfit',sans-serif; font-weight:600; color:#fff; font-size:1.05rem; margin-top:0.35rem; }
    .fb-cartella-info { color:#a1a1aa; font-size:0.8rem; }
    .fb-cartella-cella { position:relative; display:flex; }
    .fb-cartella-cella > .fb-cartella { flex:1; }
    .fb-cartella-apri { margin-top:auto; padding-top:0.5rem; font-size:0.8rem; font-weight:600; color:var(--cct); }
    .fb-cartella-mod { position:absolute; top:0.7rem; right:0.7rem; background:transparent; border:1px solid transparent; border-radius:6px; cursor:pointer; padding:0.2rem 0.35rem; font-size:0.8rem; opacity:0.55; }
    .fb-cartella-mod:hover { opacity:1; border-color:#333645; }
    .fb-cartella-nuove { align-self:flex-start; font-size:0.7rem; font-weight:700; color:#fff; background:#dc2626; border-radius:999px; padding:1px 8px; }
    .fb-riga { display:flex; align-items:center; gap:0.75rem; padding:0.75rem 0.85rem; border:1px solid #1e2029; border-radius:9px; background:#0d0e13; margin-top:0.5rem; flex-wrap:wrap; }
    .fb-riga-main { flex:1; min-width:220px; }
    .fb-riga-nome { color:#f4f4f5; font-weight:600; font-size:0.92rem; }
    .fb-riga-meta { color:#a1a1aa; font-size:0.75rem; margin-top:0.2rem; line-height:1.45; }
    .fb-riga-meta a { color:inherit; }
    .fb-riga-az { display:flex; gap:0.35rem; align-items:center; flex-wrap:wrap; }
    .fb-sel-az { width:auto; padding:0.3rem 0.5rem; font-size:0.75rem; }
    .fb-emoji { display:flex; flex-wrap:wrap; gap:0.3rem; margin-bottom:0.5rem; }
    .fb-emoji button, .fb-colori button { width:34px; height:34px; border-radius:8px; border:1px solid #272a37; background:#0d0e13; cursor:pointer; font-size:1.1rem; }
    .fb-emoji button.attivo, .fb-colori button.attivo { outline:2px solid ${colore}; outline-offset:1px; }
    .fb-colori { display:flex; flex-wrap:wrap; gap:0.3rem; align-items:center; }
    body.light-theme .fb-cartella { background:#fff; border-color:#e4e4e7; border-top-color:var(--cc); }
    body.light-theme .fb-cartella-nome, body.light-theme .fb-riga-nome { color:#18181b; }
    body.light-theme .fb-cartella-info, body.light-theme .fb-riga-meta { color:#52525b; }
    body.light-theme .fb-cartella-apri { color:var(--cctl); }
    body.light-theme .fb-riga { background:#f8f8fa; border-color:#e4e4e7; }
    body.light-theme .fb-emoji button, body.light-theme .fb-colori button { background:#f4f4f5; border-color:#d4d4d8; }
  </style>
  <div class="fb-wrap">
    <div class="fb-testa">
      <div>
        <h1 class="fb-titolo">5.1 Form Builder Dinamico</h1>
        <p class="fb-sotto">La fabbrica dei moduli: crea, salva e pubblica moduli online senza toccare il codice. Apri una cartella per gestirne i moduli.</p>
      </div>
      <div class="fb-azioni">
        <button type="button" class="fb-btn" id="fb-nuova-cartella">＋ Nuova cartella</button>
        <button type="button" class="fb-btn fb-btn-primary" id="fb-nuovo-modulo">＋ Crea nuovo modulo</button>
      </div>
    </div>
    ${avviso(url.searchParams.get('msg'))}
    <div class="fb-cerca">
      <input type="search" class="fb-input" id="fb-cerca" placeholder="🔎 Cerca un modulo…" autocomplete="off">
      <div class="fb-risultati" id="fb-risultati"></div>
    </div>
    <div class="fb-griglia">${tessere}</div>
  </div>

  <!-- Popup cartella -->
  <div class="fb-modal" id="fb-modal-cartella" role="dialog" aria-modal="true" aria-labelledby="fb-mc-titolo">
    <div class="fb-box fb-box-largo">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;">
        <h3 id="fb-mc-titolo" style="margin:0;"></h3>
        <div class="fb-azioni">
          <button type="button" class="fb-btn fb-btn-primary fb-btn-mini" id="fb-mc-nuovo">＋ Nuovo modulo qui</button>
          <button type="button" class="fb-btn fb-btn-mini" data-chiudi="fb-modal-cartella">✕ Chiudi</button>
        </div>
      </div>
      <div class="fb-azioni" style="margin-top:0.9rem;" id="fb-mc-filtri"></div>
      <div id="fb-mc-lista"></div>
    </div>
  </div>

  <!-- Nuovo modulo -->
  <div class="fb-modal" id="fb-modal-nuovo">
    <form class="fb-box" method="POST" action="/admin/form-builder/crea">
      <h3>＋ Crea nuovo modulo</h3>
      <label class="fb-lab">Nome del modulo *<input class="fb-input" name="titolo" required maxlength="120" placeholder="es. Laboratorio bambini"></label>
      <div class="fb-2col">
        <label class="fb-lab">Cartella<select class="fb-input" name="cartella_id" id="fb-nuovo-cartella">${opzCartelle}</select></label>
        <label class="fb-lab">Parti da<select class="fb-input" name="base" id="fb-nuovo-base">${basi}</select></label>
      </div>
      <label class="fb-lab">Descrizione interna (facoltativa)<input class="fb-input" name="descrizione" maxlength="500" placeholder="A cosa serve, per chi è"></label>
      <p class="fb-muted" style="margin:0;">Il modulo nasce in <b>bozza</b>: lo pubblichi quando è pronto. Il consenso privacy è sempre incluso. Se lo crei nella cartella "Modelli di partenza" diventa un modello riutilizzabile.</p>
      <div class="fb-chiudi-riga">
        <button type="button" class="fb-btn" data-chiudi="fb-modal-nuovo">Annulla</button>
        <button type="submit" class="fb-btn fb-btn-primary">Crea e apri il builder</button>
      </div>
    </form>
  </div>

  <!-- Cartella: crea / modifica -->
  <div class="fb-modal" id="fb-modal-edit-cartella">
    <div class="fb-box">
      <form method="POST" action="/admin/form-builder/cartella-salva" id="fb-form-cartella">
        <h3 id="fb-ec-titolo">Nuova cartella</h3>
        <input type="hidden" name="id" id="fb-ec-id">
        <label class="fb-lab">Nome *<input class="fb-input" name="nome" id="fb-ec-nome" required maxlength="60" placeholder="es. Cene con Delitto"></label>
        <div class="fb-lab">Icona
          <div class="fb-emoji" id="fb-ec-emoji">${EMOJI_CARTELLE.map(e => `<button type="button" data-emoji="${e}">${e}</button>`).join('')}</div>
          <input class="fb-input" name="icona" id="fb-ec-icona" maxlength="8" placeholder="o incolla un'emoji" style="max-width:260px;">
        </div>
        <div class="fb-lab">Colore
          <div class="fb-colori" id="fb-ec-colori">${COLORI_CARTELLE.map(c => `<button type="button" data-colore="${c}" style="background:${c};" aria-label="${c}"></button>`).join('')}
            <input type="color" name="colore" id="fb-ec-colore" value="${colore}" style="width:44px;height:34px;border:none;background:none;cursor:pointer;" title="Colore personalizzato">
          </div>
        </div>
      </form>
      <div class="fb-chiudi-riga" style="justify-content:space-between;">
        <form method="POST" action="/admin/form-builder/cartella-elimina" id="fb-ec-elimina" onsubmit="return confirm('Eliminare questa cartella vuota?');">
          <input type="hidden" name="id" id="fb-ec-elimina-id">
          <button type="submit" class="fb-btn fb-btn-danger">🗑️ Elimina cartella</button>
        </form>
        <div class="fb-azioni">
          <button type="button" class="fb-btn" data-chiudi="fb-modal-edit-cartella">Annulla</button>
          <button type="submit" form="fb-form-cartella" class="fb-btn fb-btn-primary">💾 Salva cartella</button>
        </div>
      </div>
    </div>
  </div>

  <form id="fb-form-azione" method="POST" style="display:none;">
    <input type="hidden" name="slug" id="fb-az-slug"><input type="hidden" name="valore" id="fb-az-valore"><input type="hidden" name="cartella_id" id="fb-az-cartella">
  </form>
  <script type="application/json" id="fb-dati-elenco">${dati}</script>
  <script>var __name = function (f) { return f; };(${clientElenco.toString()})();</script>`;
}

function clientElenco() {
  var D = JSON.parse(document.getElementById('fb-dati-elenco').textContent);
  var $ = function (id) { return document.getElementById(id); };
  var e = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cartellaAperta = null, filtro = 'attivi';

  function stato(m) { var s = D.stati[m.stato] || D.stati.bozza; return '<span class="fb-stato" style="color:' + s.colore + ';">● ' + e(s.label) + '</span>'; }
  function cartellaDi(id) { return D.cartelle.filter(function (c) { return c.id === id; })[0]; }

  function riga(m, conCartella) {
    var meta = [];
    if (m.tipo === 'sistema') meta.push('🔒 Modulo di sistema → ' + e(m.collegato));
    if (m.link) meta.push(m.stato === 'pubblicato' ? '<a href="' + e(m.link) + '" target="_blank" rel="noopener">' + e(m.link) + '</a>' : e(m.link) + ' (non attivo)');
    if (m.tipo === 'modello') meta.push('📐 Modello di partenza (non pubblicabile)');
    meta.push('v' + e(m.versione) + ' · ' + e(m.data));
    if (conCartella) { var c = cartellaDi(m.cartella_id); if (c) meta.push(e(c.icona) + ' ' + e(c.nome)); }
    if (m.descrizione) meta.push(e(m.descrizione));

    var az = '<a class="fb-btn fb-btn-mini" href="/admin?view=5-1&modulo=' + encodeURIComponent(m.slug) + '">✏️ Modifica</a>';
    if (m.tipo === 'libero') az += '<a class="fb-btn fb-btn-mini" href="/admin?view=5-1&risposte=' + encodeURIComponent(m.slug) + '">📥 Risposte ' + m.risposte.n + (m.risposte.nuove ? ' <b style="color:#ef4444;">(' + m.risposte.nuove + ' nuove)</b>' : '') + '</a>';
    if (m.tipo === 'sistema') az += '<a class="fb-btn fb-btn-mini" href="/admin?view=1-1">📥 Vai a 1.1</a>';
    if (m.link && m.stato === 'pubblicato') az += '<button type="button" class="fb-btn fb-btn-mini" data-copia="' + e(m.link) + '">🔗 Copia link</button>';
    if (m.tipo === 'modello') az += '<button type="button" class="fb-btn fb-btn-mini" data-usa-base="' + e(m.slug) + '">＋ Usa come base</button>';
    if (m.tipo !== 'sistema') {
      var o = '<option value="">Altre azioni…</option>';
      if (m.tipo === 'libero' && m.stato !== 'pubblicato') o += '<option value="stato:pubblicato">🟢 Pubblica</option>';
      if (m.stato !== 'bozza') o += '<option value="stato:bozza">🟠 Riporta in bozza</option>';
      if (m.stato !== 'archiviato') o += '<option value="stato:archiviato">🗄️ Archivia</option>';
      o += '<option value="duplica">⧉ Duplica</option>';
      D.cartelle.forEach(function (c) { if (!c.virtuale && c.id !== m.cartella_id) o += '<option value="sposta:' + c.id + '">↪ Sposta in ' + e(c.icona) + ' ' + e(c.nome) + '</option>'; });
      if (m.slug !== 'modello-base') o += '<option value="elimina">🗑️ Elimina</option>';
      az += '<select class="fb-input fb-sel-az" data-azioni="' + e(m.slug) + '" aria-label="Altre azioni">' + o + '</select>';
    }
    return '<div class="fb-riga"><div class="fb-riga-main"><div class="fb-riga-nome">' + e(m.titolo) + ' ' + stato(m) + '</div><div class="fb-riga-meta">' + meta.join(' · ') + '</div></div><div class="fb-riga-az">' + az + '</div></div>';
  }

  function disegnaCartella() {
    var c = cartellaDi(cartellaAperta); if (!c) return;
    var tutti = D.moduli.filter(function (m) { return m.cartella_id === c.id; });
    var arch = tutti.filter(function (m) { return m.stato === 'archiviato'; }).length;
    var lista = tutti.filter(function (m) { return filtro === 'tutti' ? true : (filtro === 'archiviati' ? m.stato === 'archiviato' : m.stato !== 'archiviato'); });
    $('fb-mc-titolo').innerHTML = '<span style="font-size:1.4rem;">' + e(c.icona) + '</span> ' + e(c.nome);
    if (/^#[0-9a-f]{6}$/i.test(c.colore || '')) document.querySelector('#fb-modal-cartella .fb-box').style.setProperty('--tinta', c.colore);
    else document.querySelector('#fb-modal-cartella .fb-box').style.removeProperty('--tinta');
    $('fb-mc-nuovo').style.display = c.virtuale ? 'none' : '';
    var f = [['attivi', 'Attivi (' + (tutti.length - arch) + ')'], ['archiviati', '🗄️ Archiviati (' + arch + ')'], ['tutti', 'Tutti (' + tutti.length + ')']];
    $('fb-mc-filtri').innerHTML = f.map(function (x) { return '<button type="button" class="fb-btn fb-btn-mini' + (filtro === x[0] ? ' fb-btn-primary' : '') + '" data-filtro="' + x[0] + '">' + x[1] + '</button>'; }).join('');
    $('fb-mc-lista').innerHTML = lista.length ? lista.map(function (m) { return riga(m, false); }).join('') : '<p class="fb-muted" style="margin-top:1rem;">Nessun modulo qui. Usa “＋ Nuovo modulo qui” per crearne uno.</p>';
  }
  function apriCartella(id) { cartellaAperta = +id; filtro = 'attivi'; disegnaCartella(); $('fb-modal-cartella').classList.add('aperto'); }

  function apriNuovo(cartellaId, base) {
    if (cartellaId) $('fb-nuovo-cartella').value = String(cartellaId);
    if (base) $('fb-nuovo-base').value = 'modello:' + base;
    $('fb-modal-cartella').classList.remove('aperto');
    $('fb-modal-nuovo').classList.add('aperto');
    setTimeout(function () { var i = document.querySelector('#fb-modal-nuovo [name="titolo"]'); if (i) i.focus(); }, 50);
  }

  function apriEditCartella(id) {
    var c = id ? cartellaDi(+id) : null;
    $('fb-ec-titolo').textContent = c ? 'Modifica cartella' : 'Nuova cartella';
    $('fb-ec-id').value = c ? c.id : '';
    $('fb-ec-nome').value = c ? c.nome : '';
    $('fb-ec-icona').value = c ? (c.icona || '') : '📁';
    $('fb-ec-colore').value = c && c.colore ? c.colore : $('fb-ec-colore').value;
    var vuota = c && !D.moduli.some(function (m) { return m.cartella_id === c.id; });
    $('fb-ec-elimina').style.visibility = c && !c.sistema && vuota ? 'visible' : 'hidden';
    $('fb-ec-elimina-id').value = c ? c.id : '';
    segnaScelte();
    $('fb-modal-edit-cartella').classList.add('aperto');
  }
  function segnaScelte() {
    document.querySelectorAll('[data-emoji]').forEach(function (b) { b.classList.toggle('attivo', b.getAttribute('data-emoji') === $('fb-ec-icona').value); });
    document.querySelectorAll('[data-colore]').forEach(function (b) { b.classList.toggle('attivo', b.getAttribute('data-colore').toLowerCase() === $('fb-ec-colore').value.toLowerCase()); });
  }

  function eseguiAzione(slug, valore) {
    var m = D.moduli.filter(function (x) { return x.slug === slug; })[0]; if (!m) return;
    var parti = valore.split(':'), az = parti[0], arg = parti[1] || '';
    var testi = {
      'stato:pubblicato': 'Pubblicare "' + m.titolo + '"? Il link diventerà raggiungibile da chiunque.',
      'stato:bozza': 'Riportare in bozza "' + m.titolo + '"? Il link pubblico smetterà di funzionare.',
      'stato:archiviato': 'Archiviare "' + m.titolo + '"? Il link pubblico smetterà di funzionare, le risposte restano.',
      'elimina': 'Eliminare definitivamente "' + m.titolo + '"? Possibile solo se non ha raccolto risposte.'
    };
    if (testi[valore] && !confirm(testi[valore])) return false;
    $('fb-az-slug').value = slug; $('fb-az-valore').value = arg; $('fb-az-cartella').value = az === 'sposta' ? arg : '';
    $('fb-form-azione').action = '/admin/form-builder/' + az;
    $('fb-form-azione').submit();
    return true;
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var ch = t.closest('[data-chiudi]'); if (ch) { $(ch.getAttribute('data-chiudi')).classList.remove('aperto'); return; }
    if (t.classList.contains('fb-modal')) { t.classList.remove('aperto'); return; }
    var mc = t.closest('[data-mod-cartella]'); if (mc) { ev.stopPropagation(); apriEditCartella(mc.getAttribute('data-mod-cartella')); return; }
    var ac = t.closest('[data-apri-cartella]'); if (ac) { apriCartella(ac.getAttribute('data-apri-cartella')); return; }
    var fl = t.closest('[data-filtro]'); if (fl) { filtro = fl.getAttribute('data-filtro'); disegnaCartella(); return; }
    var cp = t.closest('[data-copia]');
    if (cp) {
      var link = location.origin + cp.getAttribute('data-copia');
      (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { cp.textContent = '✓ Copiato'; setTimeout(function () { cp.textContent = '🔗 Copia link'; }, 1600); }, function () { prompt('Copia il link:', link); });
      return;
    }
    var ub = t.closest('[data-usa-base]'); if (ub) { apriNuovo(null, ub.getAttribute('data-usa-base')); return; }
    var em = t.closest('[data-emoji]'); if (em) { $('fb-ec-icona').value = em.getAttribute('data-emoji'); segnaScelte(); return; }
    var co = t.closest('[data-colore]'); if (co) { $('fb-ec-colore').value = co.getAttribute('data-colore'); segnaScelte(); return; }
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') document.querySelectorAll('.fb-modal.aperto').forEach(function (m) { m.classList.remove('aperto'); });
    var ac = ev.target.closest && ev.target.closest('[data-apri-cartella]');
    if (ac && (ev.key === 'Enter' || ev.key === ' ') && !ev.target.closest('[data-mod-cartella]')) { ev.preventDefault(); apriCartella(ac.getAttribute('data-apri-cartella')); }
  });
  document.addEventListener('change', function (ev) {
    var s = ev.target.closest('[data-azioni]'); if (!s || !s.value) return;
    if (eseguiAzione(s.getAttribute('data-azioni'), s.value) === false) s.value = '';
  });
  $('fb-ec-icona').addEventListener('input', segnaScelte);
  $('fb-ec-colore').addEventListener('input', segnaScelte);
  $('fb-nuova-cartella').addEventListener('click', function () { apriEditCartella(null); });
  $('fb-nuovo-modulo').addEventListener('click', function () { apriNuovo(null, null); });
  $('fb-mc-nuovo').addEventListener('click', function () { apriNuovo(cartellaAperta, null); });

  $('fb-cerca').addEventListener('input', function () {
    var q = this.value.trim().toLowerCase();
    if (q.length < 2) { $('fb-risultati').innerHTML = ''; return; }
    var trovati = D.moduli.filter(function (m) { return (m.titolo + ' ' + (m.descrizione || '') + ' ' + m.slug).toLowerCase().indexOf(q) > -1; }).slice(0, 12);
    $('fb-risultati').innerHTML = trovati.length ? trovati.map(function (m) { return riga(m, true); }).join('') : '<p class="fb-muted">Nessun modulo trovato.</p>';
  });

  if (D.apri !== '' && cartellaDi(+D.apri)) apriCartella(D.apri);
}

// Pacchetto R1: nomi usati dalle altre parti di questa sezione
export { avviso, stili, badgeStato, linkPubblico, vistaElenco };
