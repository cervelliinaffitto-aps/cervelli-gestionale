// src/area5-builder/5-1-editor.js
// Sezione 5.1 - Form Builder · vista editor del modulo e scheda Email automatiche
// Pacchetto R1: parte staccata da 5-1-form-builder.js, codice invariato. Le altre pagine continuano a importare da 5-1-form-builder.js.
import { attrPredefinito } from '../shared/campi-predefiniti.js';
import { AVVISO_DETTAGLIO, ETICHETTA_DETTAGLIO } from '../shared/opzioni-dettaglio.js';
import { EVENTI_EMAIL, DESTINATARI_EMAIL, perChiDi, leggiRegole, regoleDiRiserva, assicuraTabelleEmail } from '../shared/notifiche-email.js';
import { TIPI_CAMPO, VISIBILITA_SISTEMA, VISIBILITA_LIBERA, sys, mappaRimovibili, esc, dataIt } from './5-1-schemi.js';
import { eventiDelModulo } from './5-1-dati.js';
import { avviso, stili, badgeStato, linkPubblico } from './5-1-elenco.js';
import { clientEditor } from './5-1-editor-client.js';

async function regoleScheda(env, modulo) {
  const imp = modulo.schema.impostazioni || {};
  const out = [];
  for (const [evento, ambito, def] of eventiDelModulo(modulo)) {
    const salvate = await leggiRegole(env, ambito, evento);
    const riserva = salvate ? [] : regoleDiRiserva(evento, ambito, imp);
    const righe = def.destinatari.map(dest => {
      const r = (salvate || riserva).find(x => x.destinatario === dest);
      const tplDef = def.template || (dest === 'compilante' ? (modulo.slug === 'iscrizione' ? 'ricevuta-domanda-socio' : 'ricevuta-generica') : 'avviso-segreteria-generico');
      return { destinatario: dest, attiva: r ? (salvate ? r.attiva === 1 : true) : false, template_codice: r ? r.template_codice : tplDef, indirizzi: r ? (r.indirizzi || '') : '' };
    });
    out.push({ evento, ambito, righe, salvate: !!salvate });
  }
  return out;
}

function htmlSchedaEmail(modulo, eventi, templates, imp, emailStandard = '') {
  const etichetta = (ev, dest) => dest === 'compilante' && ev !== 'invio_ricevuto' ? 'Il socio (per i minori: il genitore/tutore)' : DESTINATARI_EMAIL[dest];
  const opzioni = (dest, scelto) => templates
    .filter(t => (t.per_chi === 'segreteria' ? 'segreteria' : 'pubblico') === perChiDi(dest) || t.codice === scelto)
    .map(t => `<option value="${esc(t.codice)}"${t.codice === scelto ? ' selected' : ''}>${esc(t.nome)}${t.stato === 'attivo' ? '' : ' (disattivato)'}</option>`).join('');
  return eventi.map(e => `
    <fieldset class="fb-card" style="margin-bottom:0.8rem;">
      <legend class="fb-passo-titolo" style="padding:0 0.3rem;">${esc((EVENTI_EMAIL[e.evento] || {}).nome || e.evento)}</legend>
      <p class="fb-muted" style="margin:0 0 0.6rem;">${esc((EVENTI_EMAIL[e.evento] || {}).descrizione || '')}${e.salvate ? '' : ' <b>Non ancora configurato:</b> vedi le impostazioni che il gestionale usa adesso.'}</p>
      ${e.righe.map(r => {
        const k = `r_${e.evento}_${r.destinatario}_`;
        return `<div style="display:grid;grid-template-columns:minmax(150px,1fr) minmax(180px,1.4fr);gap:0.4rem 0.8rem;align-items:center;margin-bottom:0.6rem;">
          <label style="display:flex;gap:0.45rem;align-items:center;font-weight:600;"><input type="checkbox" name="${k}attiva" value="1"${r.attiva ? ' checked' : ''}> ${esc(etichetta(e.evento, r.destinatario))}</label>
          <label class="fb-lab" style="margin:0;"><span class="sr-only">Template per ${esc(etichetta(e.evento, r.destinatario))}</span><select class="fb-input" name="${k}tpl">${opzioni(r.destinatario, r.template_codice)}</select></label>
          ${r.destinatario === 'indirizzi' ? `<label class="fb-lab" style="grid-column:1 / -1;margin:0;">Indirizzi (separati da virgola)<input class="fb-input" name="${k}ind" maxlength="300" value="${esc(r.indirizzi)}" placeholder="presidente@…, tesoriere@…"></label>` : ''}
          ${r.destinatario === 'segreteria' ? `<label class="fb-lab" style="grid-column:1 / -1;margin:0;">Email della segreteria per questo modulo<input class="fb-input" name="email_notifica" maxlength="300" value="${esc(imp.emailNotifica || '')}"${emailStandard ? attrPredefinito(emailStandard) : ' placeholder="segreteria@…"'}></label>` : ''}
        </div>`;
      }).join('')}
    </fieldset>`).join('');
}

async function vistaEditor(env, settings, url, modulo) {
  const colore = settings.colore_area_5 || '#6B21A8';
  const accento = settings.colore_primario || '#D98295';
  const slug = modulo.slug;
  const sistema = modulo.tipo === 'sistema';
  let storico = [];
  try {
    const r = await env.DB.prepare('SELECT versione, salvato_il, salvato_da FROM moduli_form_storico WHERE slug = ? ORDER BY id DESC LIMIT 20').bind(slug).all();
    storico = r.results || [];
  } catch (_) { /* nessuno storico */ }
  const rc = await env.DB.prepare('SELECT * FROM moduli_cartelle ORDER BY ordine, nome').all();
  const cartelle = rc.results || [];
  const link = linkPubblico(modulo);
  const imp = modulo.schema.impostazioni || {};
  const pg = imp.pagina || {};
  let eventiEmail = [], templatesEmail = [];
  try {
    await assicuraTabelleEmail(env);
    eventiEmail = await regoleScheda(env, modulo);
    templatesEmail = (await env.DB.prepare('SELECT codice, nome, stato, per_chi FROM email_template ORDER BY nome COLLATE NOCASE').all()).results || [];
  } catch (err) { console.error('Scheda email automatiche non disponibile:', err); }
  const datiJson = JSON.stringify({
    schema: modulo.schema, tipi: TIPI_CAMPO, visibilita: sistema ? VISIBILITA_SISTEMA : VISIBILITA_LIBERA,
    sistema, nomeAps: settings.nome_aps || 'la nostra APS', testoInvio: imp.testoInvio || '',
    rimovibili: sistema ? mappaRimovibili(modulo.slug) : {},
    avvisoDettaglio: AVVISO_DETTAGLIO, etichettaDettaglio: ETICHETTA_DETTAGLIO
  }).replace(/</g, '\\u003c');

  return `${stili(colore)}
  <style>
    .fb-grid { display:grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap:1.25rem; align-items:start; }
    @media (max-width: 1100px) { .fb-grid { grid-template-columns: 1fr; } }
    .fb-card-head { display:flex; justify-content:space-between; align-items:flex-start; gap:0.75rem; }
    .fb-passo-num { font-size:0.72rem; font-weight:700; color:${colore}; text-transform:uppercase; letter-spacing:0.05em; filter:brightness(1.4); }
    .fb-passo-titolo { font-family:'Outfit',sans-serif; font-size:1.05rem; color:#f4f4f5; margin:0.15rem 0 0.25rem; }
    .fb-passo-desc { font-size:0.8rem; color:#a1a1aa; margin:0; }
    .fb-campo { display:flex; align-items:center; gap:0.6rem; padding:0.55rem 0.65rem; border:1px solid #1e2029; border-radius:8px; margin-top:0.45rem; background:#0d0e13; }
    .fb-campo-main { flex:1; min-width:0; }
    .fb-campo-label { font-size:0.86rem; color:#f4f4f5; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .fb-campo-meta { font-size:0.72rem; color:#a1a1aa; margin-top:0.1rem; }
    .fb-tools { display:flex; gap:0.3rem; flex-shrink:0; }
    .fb-anteprima { position:sticky; top:1rem; }
    .fb-device { display:flex; gap:0.4rem; flex-wrap:wrap; margin-bottom:0.75rem; }
    .fb-tab { background:transparent; border:1px solid #272a37; color:#a1a1aa; padding:0.4rem 0.85rem; border-radius:999px; font-size:0.78rem; cursor:pointer; font-family:inherit; }
    .fb-tab.attivo { background:${colore}22; border-color:${colore}; color:#f4f4f5; }
    .fb-schermo { margin:0 auto; background:#0b0c10; border:1px solid #272a37; border-radius:14px; padding:1.1rem; transition:max-width .25s ease; max-height:75vh; overflow-y:auto; }
    .fb-schermo .pv-step { font-size:0.7rem; color:${accento}; font-weight:700; text-transform:uppercase; }
    .fb-schermo h3 { font-family:'Outfit',sans-serif; color:#f4f4f5; font-size:1.05rem; margin:0.2rem 0 0.3rem; }
    .fb-schermo .pv-desc { color:#a1a1aa; font-size:0.8rem; margin:0 0 0.8rem; }
    .fb-schermo .pv-grid { display:grid; grid-template-columns:1fr 1fr; gap:0.6rem; }
    .fb-schermo.mobile .pv-grid { grid-template-columns:1fr; }
    .fb-schermo .pv-full { grid-column:1 / -1; }
    .fb-schermo label.pv-l { display:block; font-size:0.76rem; color:#e4e4e7; margin-bottom:0.25rem; }
    .fb-schermo .pv-in { width:100%; box-sizing:border-box; background:#13141b; border:1px solid #272a37; border-radius:7px; padding:0.5rem; color:#71717a; font-size:0.8rem; font-family:inherit; }
    .fb-schermo .pv-aiuto { font-size:0.7rem; color:#a1a1aa; margin-top:0.2rem; }
    .fb-schermo .pv-chk { display:flex; gap:0.5rem; align-items:flex-start; font-size:0.78rem; color:#d4d4d8; background:#13141b; border:1px solid #272a37; border-radius:7px; padding:0.55rem; }
    .fb-schermo .pv-scelta { border:1px solid #272a37; border-radius:8px; padding:0.6rem; margin-bottom:0.4rem; font-size:0.8rem; color:#f4f4f5; background:#13141b; }
    .fb-schermo .pv-scelta small { display:block; color:#a1a1aa; margin-top:0.15rem; }
    .fb-schermo .pv-sep { border:0; border-top:1px dashed #272a37; margin:1.1rem 0; }
    .fb-schermo .pv-invio { margin-top:1rem; text-align:right; }
    .fb-schermo .pv-invio span { display:inline-block; background:#22c55e; color:#fff; font-weight:600; font-size:0.8rem; padding:0.5rem 0.9rem; border-radius:6px; }
    .fb-opz { display:flex; gap:0.4rem; margin-bottom:0.4rem; }
    .fb-opz [data-suopz], .fb-opz [data-giuopz] { min-width:2rem; }
    .fb-opz [data-suopz]:disabled, .fb-opz [data-giuopz]:disabled { opacity:.35; cursor:default; }
    .fb-opz-blocco { border:1px solid #272a37; border-radius:8px; padding:0.45rem; margin-bottom:0.45rem; }
    .fb-opz-blocco .fb-opz { margin-bottom:0; }
    .fb-opz-dett { display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap; font-size:0.78rem; color:#a1a1aa; margin-top:0.4rem; }
    .fb-opz-dett label { display:inline-flex; gap:0.3rem; align-items:center; cursor:pointer; }
    .fb-opz-dett [hidden] { display:none !important; } /* I1-quinquies: «obbligatoria» si vede solo con la descrizione attiva */
    .fb-opz-dett .fb-input { flex:1; min-width:9rem; padding:0.35rem 0.5rem; font-size:0.8rem; }
    .fb-schermo .pv-dett { font-size:0.72rem; color:#a1a1aa; margin:-0.2rem 0 0.4rem 1rem; }
    body.light-theme .fb-opz-blocco { border-color:#e4e4e7; }
    body.light-theme .fb-opz-dett, body.light-theme .fb-schermo .pv-dett { color:#52525b; }
    .fb-modifiche { display:none; align-items:center; gap:0.35rem; background:#f59e0b; color:#1c1917; font-size:0.8rem; font-weight:700; padding:0.42rem 0.8rem; border-radius:999px; box-shadow:0 0 0 3px rgba(245,158,11,0.25); animation:fbPulsa 1.6s ease-in-out infinite; }
    .fb-modifiche.visibile { display:inline-flex; }
    @keyframes fbPulsa { 50% { box-shadow:0 0 0 6px rgba(245,158,11,0.08); } }
    .fb-info-modulo { display:flex; gap:0.6rem; flex-wrap:wrap; align-items:center; margin-bottom:1rem; font-size:0.8rem; color:#a1a1aa; }
    .fb-info-modulo a { color:${accento}; }
    body.light-theme .fb-passo-titolo, body.light-theme .fb-campo-label, body.light-theme .fb-schermo h3, body.light-theme .fb-schermo .pv-scelta, body.light-theme .fb-schermo label.pv-l, body.light-theme .fb-schermo .pv-chk { color:#18181b; }
    body.light-theme .fb-passo-num { filter:none; }
    body.light-theme .fb-passo-desc, body.light-theme .fb-campo-meta, body.light-theme .fb-schermo .pv-desc, body.light-theme .fb-schermo .pv-aiuto, body.light-theme .fb-schermo .pv-scelta small, body.light-theme .fb-info-modulo { color:#52525b; }
    body.light-theme .fb-campo, body.light-theme .fb-schermo .pv-in, body.light-theme .fb-schermo .pv-chk, body.light-theme .fb-schermo .pv-scelta { background:#f8f8fa; border-color:#e4e4e7; }
    body.light-theme .fb-schermo { background:#ffffff; border-color:#e4e4e7; }
    body.light-theme .fb-tab { border-color:#d4d4d8; color:#52525b; }
    body.light-theme .fb-tab.attivo { color:#18181b; }
  </style>

  <div class="fb-wrap">
    <a href="/admin?view=5-1${modulo.cartella_id ? '&cartella=' + modulo.cartella_id : ''}" class="fb-btn fb-btn-mini" style="margin-bottom:0.9rem;">← Torna ai moduli</a>
    <div class="fb-testa">
      <div>
        <h1 class="fb-titolo">${sistema ? '🔒 ' : ''}${esc(modulo.titolo)} ${badgeStato(modulo.stato)}</h1>
        <p class="fb-sotto">${sistema ? 'Modulo di sistema: i campi con il bollino <b style="color:' + colore + ';">sistema</b> sono collegati all\'anagrafica dei soci, puoi rinominarli e spiegarli ma non eliminarli.' : 'Modifica sezioni, domande e testi. Il consenso privacy è sempre presente per legge (GDPR).'}</p>
      </div>
      <div class="fb-azioni">
        <span class="fb-modifiche" id="fb-modifiche">⚠️ Modifiche non salvate</span>
        <button type="button" class="fb-btn" id="fb-apri-dettagli">⚙️ Dettagli</button>
        ${link ? '<button type="button" class="fb-btn" id="fb-apri-pagina">🌐 Pagina pubblica</button><button type="button" class="fb-btn" id="fb-apri-email">📧 Email automatiche</button>' : ''}
        <button type="button" class="fb-btn" id="fb-apri-storico">🕘 Versioni (${storico.length})</button>
        <button type="button" class="fb-btn" id="fb-nuovo-passo">＋ Nuova sezione</button>
        <button type="button" class="fb-btn fb-btn-primary" id="fb-salva">💾 Salva modulo</button>
      </div>
    </div>

    ${avviso(url.searchParams.get('msg'))}

    <div class="fb-info-modulo">
      <span>${modulo.cartella_icona ? esc(modulo.cartella_icona) + ' ' + esc(modulo.cartella_nome) + ' · ' : ''}Versione ${esc(modulo.versione)} · salvata il ${esc(dataIt(modulo.aggiornato_il))}${modulo.aggiornato_da ? ' da ' + esc(modulo.aggiornato_da) : ''}</span>
      ${link ? `<span>· pagina pubblica ${modulo.stato === 'pubblicato' ? `<a href="${esc(link)}" target="_blank" rel="noopener">${esc(link)}</a>` : `${esc(link)} <i>(attiva quando pubblichi il modulo)</i>`}</span>` : '<span>· 📐 modello di partenza, non pubblicabile</span>'}
    </div>

    <details class="fb-tips">
      <summary>ℹ️ Suggerimenti</summary>
      <ul>
        <li>Nei testi scrivi <code>{nome_aps}</code> per far comparire automaticamente il nome dell'associazione.</li>
        ${sistema ? '<li>Gli importi delle quote non si scrivono qui: arrivano dalle <b>Regole Tessere &amp; Quote Predefinite</b> della sezione 1.1.</li><li>Alcuni testi hanno una versione alternativa per l\'iscrizione di un minore: la trovi aprendo la ✏️ del passo o del campo.</li>' : '<li>Le risposte arrivano nel registro “📥 Risposte” del modulo, esportabile in CSV.</li><li>Il messaggio di ringraziamento e il testo del pulsante di invio si cambiano da “⚙️ Dettagli”.</li>'}
      </ul>
    </details>

    <div class="fb-grid">
      <div id="fb-editor"></div>
      <div class="fb-anteprima">
        <div class="fb-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.6rem;">
            <b class="fb-passo-titolo" style="font-size:0.9rem;">👁️ Anteprima</b>
            <div class="fb-device">
              <button type="button" class="fb-tab attivo" data-device="desktop">🖥️ Desktop</button>
              <button type="button" class="fb-tab" data-device="tablet">📱 Tablet</button>
              <button type="button" class="fb-tab" data-device="mobile">📲 Cellulare</button>
            </div>
          </div>
          ${sistema ? `<div class="fb-device">
            <button type="button" class="fb-tab attivo" data-percorso="adulto">🎭 Socio maggiorenne</button>
            <button type="button" class="fb-tab" data-percorso="minore">🧒 Iscrizione minore</button>
          </div>` : ''}
          <div class="fb-schermo" id="fb-schermo"></div>
        </div>
      </div>
    </div>
  </div>

  <form id="fb-form-salva" method="POST" action="/admin/form-builder/salva" style="display:none;">
    <input type="hidden" name="slug" value="${esc(slug)}">
    <input type="hidden" name="schema_json" id="fb-schema-json">
  </form>

  <!-- Dettagli modulo -->
  <div class="fb-modal" id="fb-modal-dettagli">
    <form class="fb-box" method="POST" action="/admin/form-builder/dettagli">
      <h3>⚙️ Dettagli del modulo</h3>
      <input type="hidden" name="slug" value="${esc(slug)}">
      <label class="fb-lab">Nome del modulo *<input class="fb-input" name="titolo" required maxlength="120" value="${esc(modulo.titolo)}"></label>
      <label class="fb-lab">Descrizione interna<input class="fb-input" name="descrizione" maxlength="500" value="${esc(modulo.descrizione || '')}"></label>
      ${sistema ? '' : `
      <label class="fb-lab">Cartella<select class="fb-input" name="cartella_id">${cartelle.map(c => `<option value="${c.id}"${c.id === modulo.cartella_id ? ' selected' : ''}>${esc(c.icona || '📁')} ${esc(c.nome)}</option>`).join('')}</select></label>
      <p class="fb-muted" style="margin:0;">Indirizzo pubblico: <b>${esc(link || '—')}</b> (non cambia rinominando il modulo, così i link già condivisi restano validi).</p>`}
      <p class="fb-muted" style="margin:0.6rem 0 0;">I testi della pagina pubblica e le email si impostano dai pulsanti 🌐 <b>Pagina pubblica</b> e 📧 <b>Email automatiche</b>.</p>
      <div class="fb-chiudi-riga">
        <button type="button" class="fb-btn" data-chiudi="fb-modal-dettagli">Annulla</button>
        <button type="submit" class="fb-btn fb-btn-primary">💾 Salva dettagli</button>
      </div>
    </form>
  </div>

  <!-- Pagina pubblica -->
  <div class="fb-modal" id="fb-modal-pagina">
    <form class="fb-box" method="POST" action="/admin/form-builder/pagina" style="max-width:720px;">
      <h3>🌐 Pagina pubblica</h3>
      <p class="fb-muted" style="margin-top:0;">Testi che vede chi apre ${esc(link || 'il modulo')}. Logo e colori arrivano da 6.2. Scrivi <code>{nome_aps}</code> per il nome dell'associazione.</p>
      <input type="hidden" name="slug" value="${esc(slug)}">
      <label class="fb-lab">Titolo sotto il nome dell'associazione<input class="fb-input" name="p_titolo" maxlength="120" value="${esc(pg.titolo || '')}"${attrPredefinito(sistema ? 'Domanda di ammissione a socio' : (modulo.titolo || ''))}></label>
      <label class="fb-lab">Introduzione (compare sopra il modulo; facoltativa)<textarea class="fb-input" name="p_introduzione" rows="3" maxlength="3000">${esc(pg.introduzione || '')}</textarea></label>
      <label class="fb-lab">Testo del pulsante di invio<input class="fb-input" name="testo_invio" maxlength="60" value="${esc(imp.testoInvio || '')}"${attrPredefinito(sistema ? 'Invia Domanda Ufficiale' : 'Invia richiesta')}></label>
      <label class="fb-lab">Messaggio dopo l'invio<textarea class="fb-input" name="messaggio_conferma" rows="3" maxlength="1500"${sistema ? ' placeholder="Messaggio automatico con nome ed email di chi compila"' : attrPredefinito('Grazie! La tua richiesta è stata ricevuta da {nome_aps}: ti contatteremo ai recapiti indicati.')}>${esc(imp.messaggioConferma || '')}</textarea></label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:0 0.8rem;">
        <label class="fb-lab">Aperto dal (facoltativo)<input class="fb-input" type="datetime-local" name="p_apertura" value="${esc(pg.apertura || '')}"></label>
        <label class="fb-lab">Chiuso dal (facoltativo)<input class="fb-input" type="datetime-local" name="p_chiusura" value="${esc(pg.chiusura || '')}"></label>
      </div>
      <label class="fb-lab">Messaggio quando il modulo è chiuso<textarea class="fb-input" name="p_chiuso" rows="2" maxlength="1000"${attrPredefinito('Questo modulo è chiuso e non accetta più risposte. Per informazioni contatta {nome_aps}.')}>${esc(pg.testoChiuso || '')}</textarea></label>
      <label class="fb-lab">Nota a piè di pagina (es. informativa breve; facoltativa)<textarea class="fb-input" name="p_nota" rows="2" maxlength="1000">${esc(pg.notaPiede || '')}</textarea></label>
      <label class="fb-lab" style="flex-direction:row;align-items:center;gap:0.5rem;"><input type="checkbox" name="p_logo" value="1"${pg.mostraLogo === false ? '' : ' checked'}> Mostra il logo dell'associazione</label>
      <p class="fb-muted" style="margin:0.4rem 0 0;">🛡️ Limite di invii dalla stessa rete e <b>Modalità evento</b> (open day, saggi): <a href="/admin?view=6-2#antispam" style="color:inherit;text-decoration:underline;">6.2 → Protezione dei moduli pubblici</a>. Vale per tutti i moduli.</p>
      <div class="fb-chiudi-riga">
        <button type="button" class="fb-btn" data-chiudi="fb-modal-pagina">Annulla</button>
        <button type="submit" class="fb-btn fb-btn-primary">💾 Salva pagina</button>
      </div>
    </form>
  </div>

  <!-- Email automatiche -->
  <div class="fb-modal" id="fb-modal-email">
    <form class="fb-box" method="POST" action="/admin/form-builder/email" style="max-width:760px;">
      <h3>📧 Email automatiche</h3>
      <p class="fb-muted" style="margin-top:0;">Scegli quali email partono e verso chi. Il testo di ogni email si scrive in <a href="/admin?view=5-2" style="color:inherit;">5.2 Template Email</a>: qui compaiono solo i template adatti al destinatario.</p>
      <input type="hidden" name="slug" value="${esc(slug)}">
      ${eventiEmail.length ? htmlSchedaEmail(modulo, eventiEmail, templatesEmail, imp, String(env.EMAIL_NOTIFICHE || settings.email_contatto || '').trim()) : '<div class="fb-avviso err">Impostazioni email non disponibili in questo momento.</div>'}
      <div class="fb-chiudi-riga">
        <button type="button" class="fb-btn" data-chiudi="fb-modal-email">Annulla</button>
        ${eventiEmail.length ? '<button type="submit" class="fb-btn fb-btn-primary">💾 Salva email</button>' : ''}
      </div>
    </form>
  </div>

  <!-- Modale campo -->
  <div class="fb-modal" id="fb-modal-campo">
    <div class="fb-box">
      <h3 id="fb-mc-titolo">Campo</h3>
      <div id="fb-mc-sys" class="fb-avviso" style="display:none;background:${colore}14;border:1px solid ${colore}55;font-weight:400;font-size:0.8rem;">Campo protetto: tipo e codice non si possono cambiare.</div>
      <label class="fb-lab">Testo della domanda / etichetta *<textarea class="fb-input" id="fb-mc-etichetta" rows="2"></textarea></label>
      <label class="fb-lab" id="fb-mc-etmin-box" style="display:none;">Testo se l'iscrizione è per un minore<textarea class="fb-input" id="fb-mc-etmin" rows="2"></textarea></label>
      <div class="fb-2col">
        <label class="fb-lab">Tipo di campo<select class="fb-input" id="fb-mc-tipo"></select></label>
        <label class="fb-lab" id="fb-mc-vis-box">Quando compare<select class="fb-input" id="fb-mc-visibile"></select></label>
      </div>
      <div class="fb-2col">
        <label class="fb-lab">Testo segnaposto<input class="fb-input" id="fb-mc-placeholder" placeholder="es. Mario Rossi"></label>
        <label class="fb-lab">Larghezza<select class="fb-input" id="fb-mc-larghezza"><option value="meta">Mezza riga</option><option value="piena">Riga intera</option></select></label>
      </div>
      <label class="fb-lab">Testo di aiuto sotto il campo<input class="fb-input" id="fb-mc-aiuto" placeholder="Facoltativo"></label>
      <label style="display:flex;gap:0.5rem;align-items:center;font-size:0.85rem;margin-bottom:0.9rem;" class="fb-lab"><span style="display:flex;gap:0.5rem;align-items:center;"><input type="checkbox" id="fb-mc-obbligatorio"> Risposta obbligatoria <span id="fb-mc-obb-nota" class="fb-muted"></span></span></label>
      <div id="fb-mc-opzioni-box" style="display:none;">
        <div class="fb-muted" style="margin-bottom:0.4rem;">Opzioni di risposta</div>
        <div id="fb-mc-opzioni"></div>
        <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
          <button type="button" class="fb-btn fb-btn-mini" id="fb-mc-add-opz">＋ Aggiungi opzione</button>
          <button type="button" class="fb-btn fb-btn-mini" id="fb-mc-add-altro" title="Aggiunge l'opzione «Altro» con il campo «Specifica» che compare quando viene scelta">＋ Aggiungi «Altro»</button>
        </div>
        <p class="fb-muted" style="font-size:0.74rem;margin:0.5rem 0 0.6rem;">✎ = quando la persona sceglie quell'opzione compare un campo di testo per descriverla (es. «Sì» → «Quali?»).</p>
        <label class="fb-lab" id="fb-mc-avviso-box" style="display:none;">Avviso sotto i campi di descrizione<input class="fb-input" id="fb-mc-avviso" maxlength="300" placeholder=""><span class="fb-muted" style="font-size:0.72rem;">Vuoto = testo predefinito. Scrivi «-» per non mostrare alcun avviso.</span></label>
      </div>
      <div class="fb-chiudi-riga">
        <button type="button" class="fb-btn" data-chiudi="fb-modal-campo">Annulla</button>
        <button type="button" class="fb-btn fb-btn-primary" id="fb-mc-ok">Applica</button>
      </div>
    </div>
  </div>

  <!-- Modale sezione -->
  <div class="fb-modal" id="fb-modal-passo">
    <div class="fb-box">
      <h3>Sezione del modulo</h3>
      <label class="fb-lab">Titolo *<input class="fb-input" id="fb-mp-titolo"></label>
      <label class="fb-lab">Descrizione sotto il titolo<textarea class="fb-input" id="fb-mp-desc" rows="3"></textarea></label>
      <div id="fb-mp-min-box" style="display:none;">
        <label class="fb-lab" id="fb-mp-titmin-lab">Titolo se l'iscrizione è per un minore<input class="fb-input" id="fb-mp-titmin"></label>
        <label class="fb-lab" id="fb-mp-descmin-lab">Descrizione se l'iscrizione è per un minore<textarea class="fb-input" id="fb-mp-descmin" rows="2"></textarea></label>
      </div>
      <label class="fb-lab" id="fb-mp-vis-box">Quando compare<select class="fb-input" id="fb-mp-visibile"></select></label>
      <div class="fb-chiudi-riga">
        <button type="button" class="fb-btn" data-chiudi="fb-modal-passo">Annulla</button>
        <button type="button" class="fb-btn fb-btn-primary" id="fb-mp-ok">Applica</button>
      </div>
    </div>
  </div>

  <!-- Modale versioni -->
  <div class="fb-modal" id="fb-modal-storico">
    <div class="fb-box">
      <h3 style="margin-bottom:0.4rem;">🕘 Versioni salvate</h3>
      <p class="fb-muted" style="margin:0 0 1rem;">Ogni salvataggio conserva la versione precedente (ultime 20). Ripristinare crea una nuova versione: non si perde nulla.</p>
      ${storico.length ? storico.map(s => `
        <form method="POST" action="/admin/form-builder/ripristina-versione" class="fb-campo" style="justify-content:space-between;" onsubmit="return confirm('Ripristinare la versione ${esc(s.versione)}? Le modifiche non salvate andranno perse.');">
          <input type="hidden" name="slug" value="${esc(slug)}"><input type="hidden" name="versione" value="${esc(s.versione)}">
          <span class="fb-campo-label">Versione ${esc(s.versione)} <span class="fb-campo-meta">· ${esc(dataIt(s.salvato_il))}${s.salvato_da ? ' · ' + esc(s.salvato_da) : ''}</span></span>
          <button type="submit" class="fb-btn fb-btn-mini">↩️ Ripristina</button>
        </form>`).join('') : '<p class="fb-muted">Nessuna versione precedente.</p>'}
      ${sistema ? `<form method="POST" action="/admin/form-builder/ripristina-predefinito" style="margin-top:1rem;" onsubmit="return confirm('Ripristinare il modello predefinito? I campi aggiunti verranno tolti (la versione attuale resta nello storico).');">
        <input type="hidden" name="slug" value="${esc(slug)}">
        <button type="submit" class="fb-btn fb-btn-danger">♻️ Torna al modello predefinito</button>
      </form>` : ''}
      <div class="fb-chiudi-riga"><button type="button" class="fb-btn" data-chiudi="fb-modal-storico">Chiudi</button></div>
    </div>
  </div>

  <script type="application/json" id="fb-dati">${datiJson}</script>
  <script>var __name = function (f) { return f; };(${clientEditor.toString()})();</script>`;
}

// Pacchetto R1: nomi usati dalle altre parti di questa sezione
export { vistaEditor };
