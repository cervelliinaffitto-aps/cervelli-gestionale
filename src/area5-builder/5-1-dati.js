// src/area5-builder/5-1-dati.js
// Sezione 5.1 - Form Builder · tabelle D1, caricamento e salvataggio dei moduli, esportazione CSV, azioni (POST)
// Pacchetto R1: parte staccata da 5-1-form-builder.js, codice invariato. Le altre pagine continuano a importare da 5-1-form-builder.js.
import { pulisciDettaglio, etichettaConDettaglio, chiaveBase } from '../shared/opzioni-dettaglio.js';
import { registraErrore } from '../shared/pagina-errore.js';
import { EVENTI_DA_MODULO, EVENTI_VITA_ASSOCIATIVA, salvaRegole, assicuraTabelleEmail } from '../shared/notifiche-email.js';
import { TIPI_CAMPO, VISIBILITA_SISTEMA, STATI_MODULO, MODULI_SISTEMA, CARTELLE_INIZIALI, campoPrivacy, SCHEMA_MODELLO_BASE, SCHEMA_VUOTO, DEFAULTS_SISTEMA, clone, txt, pulisciImpostazioni, pulisciChiave, pulisciValore, dataIt, codiceDaNome } from './5-1-schemi.js';

// ---------------------------------------------------------------------------
// Tabelle D1 (create/aggiornate una sola volta per istanza del Worker)
// ---------------------------------------------------------------------------
let tabellePronte = false;
export async function assicuraTabelle(env) {
  if (tabellePronte) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS moduli_form (slug TEXT PRIMARY KEY, titolo TEXT, schema_json TEXT NOT NULL, versione INTEGER NOT NULL DEFAULT 1, aggiornato_il TEXT DEFAULT (datetime('now')), aggiornato_da TEXT)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS moduli_form_storico (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL, versione INTEGER NOT NULL, schema_json TEXT NOT NULL, salvato_il TEXT DEFAULT (datetime('now')), salvato_da TEXT)"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS moduli_cartelle (id INTEGER PRIMARY KEY AUTOINCREMENT, codice TEXT UNIQUE, nome TEXT NOT NULL, icona TEXT, colore TEXT, ordine INTEGER DEFAULT 50, sistema INTEGER DEFAULT 0, creato_il TEXT DEFAULT (datetime('now')))"),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS moduli_risposte (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL, versione INTEGER, dati_json TEXT NOT NULL, nominativo TEXT, email TEXT, stato TEXT DEFAULT 'nuova', socio_id INTEGER, ricevuto_il TEXT DEFAULT (datetime('now')))"),
    env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_moduli_risposte_slug ON moduli_risposte (slug, ricevuto_il)")
  ]);
  // Colonne aggiunte alla tabella creata nella prima versione della 5.1
  const info = await env.DB.prepare('PRAGMA table_info(moduli_form)').all();
  const colonne = new Set((info.results || []).map(c => c.name));
  const nuove = [
    ['cartella_id', 'INTEGER'], ['stato', "TEXT DEFAULT 'bozza'"], ['tipo', "TEXT DEFAULT 'libero'"],
    ['descrizione', "TEXT DEFAULT ''"], ['creato_il', 'TEXT']
  ].filter(([n]) => !colonne.has(n));
  for (const [n, def] of nuove) {
    await env.DB.prepare(`ALTER TABLE moduli_form ADD COLUMN ${n} ${def}`).run();
  }
  // Pacchetto I1-quinquies: nei database creati prima della colonna socio_id le risposte della domanda non si salvavano
  const infoR = await env.DB.prepare('PRAGMA table_info(moduli_risposte)').all();
  if (!(infoR.results || []).some(c => c.name === 'socio_id')) await env.DB.prepare('ALTER TABLE moduli_risposte ADD COLUMN socio_id INTEGER').run();
  const istr = CARTELLE_INIZIALI.map(c => env.DB.prepare('INSERT OR IGNORE INTO moduli_cartelle (codice, nome, icona, colore, ordine, sistema) VALUES (?, ?, ?, ?, ?, ?)').bind(c.codice, c.nome, c.icona, c.colore, c.ordine, c.sistema));
  for (const [slug, m] of Object.entries(MODULI_SISTEMA)) {
    istr.push(env.DB.prepare("INSERT OR IGNORE INTO moduli_form (slug, titolo, schema_json, versione, aggiornato_il, creato_il) VALUES (?, ?, ?, 1, datetime('now'), datetime('now'))").bind(slug, m.titolo, JSON.stringify(DEFAULTS_SISTEMA[slug])));
    istr.push(env.DB.prepare("UPDATE moduli_form SET tipo = 'sistema', stato = 'pubblicato', cartella_id = COALESCE(cartella_id, (SELECT id FROM moduli_cartelle WHERE codice = ?)) WHERE slug = ?").bind(m.cartella, slug));
  }
  istr.push(env.DB.prepare("INSERT OR IGNORE INTO moduli_form (slug, titolo, schema_json, versione, tipo, stato, descrizione, cartella_id, aggiornato_il, creato_il) VALUES ('modello-base', 'Modello base: Dati personali & Privacy GDPR', ?, 1, 'modello', 'bozza', 'Punto di partenza di ogni nuovo modulo: dati anagrafici essenziali e consenso privacy.', (SELECT id FROM moduli_cartelle WHERE codice = 'modelli'), datetime('now'), datetime('now'))").bind(JSON.stringify(SCHEMA_MODELLO_BASE)));
  await env.DB.batch(istr);
  tabellePronte = true;
}

// ---------------------------------------------------------------------------
// Normalizzazione schemi: niente campi di sistema persi, chiavi pulite, privacy sempre presente
// ---------------------------------------------------------------------------
function pulisciCampoLibero(c, chiaviUsate, prefissoExtra) {
  const tipo = TIPI_CAMPO[c.tipo] ? c.tipo : 'testo';
  let chiave = pulisciChiave(c.chiave);
  if (prefissoExtra && !chiave.startsWith('extra_')) chiave = 'extra_' + (chiave || 'campo');
  if (!chiave) chiave = 'campo';
  chiave = chiave.slice(0, 40);
  let k = chiave, i = 2;
  while (chiaviUsate.has(k)) k = chiave + '_' + (i++);
  chiaviUsate.add(k);
  const conOpzioni = ['scelta', 'scelta_singola', 'scelta_multipla'].includes(tipo);
  return {
    chiave: k, tipo, sistema: false,
    etichetta: txt(c.etichetta, 1000) || 'Nuovo campo',
    obbligatorio: tipo === 'info' ? false : !!c.obbligatorio,
    placeholder: txt(c.placeholder, 200),
    aiuto: txt(c.aiuto, 1000),
    visibile: 'sempre',
    larghezza: c.larghezza === 'piena' ? 'piena' : 'meta',
    opzioni: conOpzioni ? (Array.isArray(c.opzioni) ? c.opzioni : []).slice(0, 50)
      .map((o, n) => ({ valore: pulisciValore(o.valore, n), etichetta: txt(o.etichetta, 300), ...pulisciDettaglio(o) }))
      .filter(o => o.etichetta) : [],
    ...(conOpzioni && txt(c.avvisoDettaglio, 300) ? { avvisoDettaglio: txt(c.avvisoDettaglio, 300) } : {})
  };
}

function normalizzaSistema(slug, input) {
  const base = clone(DEFAULTS_SISTEMA[slug]);
  const passiIn = Array.isArray(input && input.passi) ? input.passi.slice(0, 20) : [];
  const chiaviUsate = new Set();
  base.passi.forEach(p => p.campi.forEach(c => chiaviUsate.add(c.chiave)));
  const visLibera = (v) => (VISIBILITA_SISTEMA[v] ? v : 'sempre');
  // Elementi di sistema "rimovibili" tolti dall'utente (campo: chiave; sezione: 'passo:<id>')
  const ammessiRimozione = new Set();
  base.passi.forEach(p => { if (p.rimovibile) ammessiRimozione.add('passo:' + p.id); p.campi.forEach(c => { if (c.rimovibile) ammessiRimozione.add(c.chiave); }); });
  const rimossi = [...new Set((Array.isArray(input && input.rimossi) ? input.rimossi : []).map(String).filter(k => ammessiRimozione.has(k)))];
  const tolto = (k) => rimossi.includes(k);
  const passiFinali = [];
  passiIn.forEach(pIn => {
    const pBase = base.passi.find(b => b.id === pIn.id && b.sistema);
    if (pBase && tolto('passo:' + pBase.id)) return;
    if (pBase) {
      const passo = clone(pBase);
      passo.titolo = txt(pIn.titolo, 200) || pBase.titolo;
      passo.descrizione = txt(pIn.descrizione, 2000);
      if (pBase.titoloMinore !== undefined) passo.titoloMinore = txt(pIn.titoloMinore, 200) || pBase.titoloMinore;
      if (pBase.descrizioneMinore !== undefined) passo.descrizioneMinore = txt(pIn.descrizioneMinore, 2000);
      const campi = [];
      (Array.isArray(pIn.campi) ? pIn.campi.slice(0, 60) : []).forEach(cIn => {
        const cBase = pBase.campi.find(b => b.chiave === cIn.chiave);
        if (cBase && tolto(cBase.chiave)) return;
        if (cBase) {
          const c = clone(cBase);
          c.etichetta = txt(cIn.etichetta, 1000) || cBase.etichetta;
          if (cBase.etichettaMinore !== undefined) c.etichettaMinore = txt(cIn.etichettaMinore, 1000) || cBase.etichettaMinore;
          c.placeholder = txt(cIn.placeholder, 200);
          c.aiuto = txt(cIn.aiuto, 1000);
          c.larghezza = cIn.larghezza === 'piena' ? 'piena' : 'meta';
          if (!cBase.bloccaObbligatorio) c.obbligatorio = !!cIn.obbligatorio;
          if (Array.isArray(cIn.opzioni)) {
            if (cBase.opzioniBloccate) {
              c.opzioni = cBase.opzioni.map(o => {
                const t = cIn.opzioni.find(x => x.valore === o.valore) || {};
                const r = { ...o, etichetta: txt(t.etichetta, 300) || o.etichetta };
                if (o.descrizione !== undefined) r.descrizione = txt(t.descrizione, 500);
                return r;
              });
            } else {
              const op = cIn.opzioni.slice(0, 50).map((o, n) => ({ valore: pulisciValore(o.valore, n), etichetta: txt(o.etichetta, 300), ...pulisciDettaglio(o) })).filter(o => o.etichetta);
              c.opzioni = op.length ? op : cBase.opzioni;
              if (txt(cIn.avvisoDettaglio, 300)) c.avvisoDettaglio = txt(cIn.avvisoDettaglio, 300);
            }
          }
          campi.push(c);
        } else if (!cIn.sistema) {
          const c = pulisciCampoLibero(cIn, chiaviUsate, true);
          c.visibile = visLibera(cIn.visibile);
          campi.push(c);
        }
      });
      pBase.campi.forEach(cb => { if (!tolto(cb.chiave) && !campi.find(c => c.chiave === cb.chiave)) campi.push(clone(cb)); });
      passo.campi = campi;
      if (!passiFinali.find(p => p.id === passo.id)) passiFinali.push(passo);
    } else if (!pIn.sistema) {
      let id = 'extra_' + String(pIn.id || '').replace(/^extra_/, '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 30);
      if (id === 'extra_' || passiFinali.find(p => p.id === id)) id = 'extra_' + Math.random().toString(36).slice(2, 8);
      passiFinali.push({
        id, sistema: false, visibile: visLibera(pIn.visibile),
        titolo: txt(pIn.titolo, 200) || 'Nuova sezione',
        descrizione: txt(pIn.descrizione, 2000),
        campi: (Array.isArray(pIn.campi) ? pIn.campi.slice(0, 60) : []).filter(c => !c.sistema).map(c => {
          const n = pulisciCampoLibero(c, chiaviUsate, true); n.visibile = visLibera(c.visibile); return n;
        })
      });
    }
  });
  base.passi.forEach((pb, idx) => {
    if (tolto('passo:' + pb.id) || passiFinali.find(p => p.id === pb.id)) return;
    const nuovo = clone(pb);
    nuovo.campi = nuovo.campi.filter(c => !tolto(c.chiave));
    passiFinali.splice(Math.min(idx, passiFinali.length), 0, nuovo);
  });
  const primo = passiFinali.findIndex(p => p.id === 'percorso');
  if (primo > 0) passiFinali.unshift(passiFinali.splice(primo, 1)[0]);
  const ultimo = passiFinali.findIndex(p => p.id === 'consensi');
  if (ultimo > -1 && ultimo !== passiFinali.length - 1) passiFinali.push(passiFinali.splice(ultimo, 1)[0]);
  return { versioneSchema: 1, impostazioni: pulisciImpostazioni((input && input.impostazioni) || {}), rimossi, passi: passiFinali };
}

function normalizzaLibero(input) {
  const passiIn = Array.isArray(input && input.passi) ? input.passi.slice(0, 20) : [];
  const chiaviUsate = new Set(['consenso_privacy']);
  let privacy = null;
  const idUsati = new Set();
  const passi = passiIn.map(pIn => {
    let id = String(pIn.id || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 30) || 'sezione';
    while (idUsati.has(id)) id = id + '_' + Math.random().toString(36).slice(2, 5);
    idUsati.add(id);
    const campi = [];
    (Array.isArray(pIn.campi) ? pIn.campi.slice(0, 60) : []).forEach(cIn => {
      if (cIn && cIn.chiave === 'consenso_privacy') {
        if (!privacy) { privacy = campoPrivacy(txt(cIn.etichetta, 1000)); privacy.aiuto = txt(cIn.aiuto, 1000); campi.push(privacy); }
      } else if (cIn) {
        campi.push(pulisciCampoLibero(cIn, chiaviUsate, false));
      }
    });
    return { id, sistema: false, visibile: 'sempre', titolo: txt(pIn.titolo, 200) || 'Nuova sezione', descrizione: txt(pIn.descrizione, 2000), campi };
  });
  // GDPR: il consenso privacy non può mancare in un modulo pubblico che raccoglie dati personali
  if (!privacy) {
    if (!passi.length) passi.push({ id: 'privacy', sistema: false, visibile: 'sempre', titolo: 'Privacy & Invio', descrizione: '', campi: [] });
    passi[passi.length - 1].campi.push(campoPrivacy());
  }
  return { versioneSchema: 1, impostazioni: pulisciImpostazioni((input && input.impostazioni) || {}), passi };
}

export function normalizzaSchema(slug, input, tipo) {
  if ((tipo === 'sistema' || tipo === undefined) && DEFAULTS_SISTEMA[slug]) return normalizzaSistema(slug, input);
  return normalizzaLibero(input);
}

// ---------------------------------------------------------------------------
// Lettura moduli (usata anche dalle pagine pubbliche)
// ---------------------------------------------------------------------------
export async function caricaModulo(env, slug) {
  await assicuraTabelle(env);
  const r = await env.DB.prepare('SELECT f.*, c.nome AS cartella_nome, c.icona AS cartella_icona, c.colore AS cartella_colore FROM moduli_form f LEFT JOIN moduli_cartelle c ON c.id = f.cartella_id WHERE f.slug = ?').bind(slug).first();
  if (!r) return null;
  let grezzo = {};
  try { grezzo = JSON.parse(r.schema_json); } catch (_) { grezzo = {}; }
  const tipo = r.tipo || (DEFAULTS_SISTEMA[slug] ? 'sistema' : 'libero');
  return { ...r, tipo, stato: r.stato || 'bozza', schema: normalizzaSchema(slug, grezzo, tipo) };
}

// Compatibilità con il wizard pubblico: restituisce sempre uno schema valido
export async function caricaSchemaModulo(env, slug = 'iscrizione') {
  try {
    const m = await caricaModulo(env, slug);
    if (m) return { schema: m.schema, versione: m.versione, aggiornato_il: m.aggiornato_il, aggiornato_da: m.aggiornato_da, personalizzato: true, modulo: m };
  } catch (err) {
    // Pacchetto R1-bis: il ripiego sul modulo predefinito non è più silenzioso, finisce nel Registro 6.4
    await registraErrore(env, { url: 'https://gestionale.interno/modulo', headers: new Headers() }, err, `Modulo «${String(slug).slice(0, 40)}» non leggibile: uso il modulo predefinito`).catch(() => {});
  }
  return { schema: clone(DEFAULTS_SISTEMA[slug] || SCHEMA_MODELLO_BASE), versione: 0, personalizzato: false };
}

// Riepilogo leggibile delle risposte (CSV, registro, note interne)
export function etichetteCampi(schema) {
  const out = [];
  (schema.passi || []).forEach(p => (p.campi || []).forEach(c => { if (c.tipo !== 'info') out.push({ chiave: c.chiave, etichetta: c.etichetta, tipo: c.tipo, opzioni: c.opzioni || [] }); }));
  return out;
}
// dati (facoltativo): tutte le risposte, per aggiungere la descrizione dell'opzione scelta («Altro: …», Pacchetto I1-quater)
export function valoreLeggibile(campo, v, dati) {
  if (v === undefined || v === null || v === '') return '';
  if (campo.tipo === 'conferma') return v ? 'Sì' : '';
  if (campo.opzioni && campo.opzioni.length) {
    const lista = Array.isArray(v) ? v : [v];
    return lista.map(x => etichettaConDettaglio({ chiave: campo.chiave, opzioni: campo.opzioni }, x, dati)).join(', ');
  }
  return Array.isArray(v) ? v.join(', ') : String(v);
}

// ---------------------------------------------------------------------------
// Azioni (POST) e download CSV (GET)
// ---------------------------------------------------------------------------
async function salvaVersione(env, modulo, nuovoSchema, chi) {
  const versione = Number(modulo.versione || 1) + 1;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO moduli_form_storico (slug, versione, schema_json, salvato_da) VALUES (?, ?, ?, ?)').bind(modulo.slug, Number(modulo.versione || 1), modulo.schema_json, chi),
    env.DB.prepare("UPDATE moduli_form SET schema_json = ?, versione = ?, aggiornato_il = datetime('now'), aggiornato_da = ? WHERE slug = ?").bind(JSON.stringify(nuovoSchema), versione, chi, modulo.slug),
    env.DB.prepare('DELETE FROM moduli_form_storico WHERE slug = ? AND id NOT IN (SELECT id FROM moduli_form_storico WHERE slug = ? ORDER BY id DESC LIMIT 20)').bind(modulo.slug, modulo.slug)
  ]);
}

async function codiceLibero(env, nome) {
  const base = codiceDaNome(nome);
  let k = base, i = 2;
  while (MODULI_SISTEMA[k] || k === 'modello-base' || await env.DB.prepare('SELECT 1 AS x FROM moduli_form WHERE slug = ?').bind(k).first()) {
    k = `${base.slice(0, 46)}-${i++}`;
  }
  return k;
}

async function cartellaValida(env, id) {
  const n = parseInt(id, 10);
  if (!n) return null;
  return await env.DB.prepare('SELECT * FROM moduli_cartelle WHERE id = ?').bind(n).first();
}

function csvCella(v) {
  const s = String(v ?? '');
  return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

async function esportaCsv(env, url) {
  const slug = url.searchParams.get('slug') || '';
  const modulo = await caricaModulo(env, slug);
  if (!modulo) return new Response('Modulo non trovato', { status: 404 });
  const r = await env.DB.prepare('SELECT * FROM moduli_risposte WHERE slug = ? ORDER BY ricevuto_il DESC, id DESC').bind(slug).all();
  const righe = r.results || [];
  const campi = etichetteCampi(modulo.schema);
  const chiaviNote = new Set(campi.map(c => c.chiave));
  const extra = [];
  righe.forEach(x => { let d = {}; try { d = JSON.parse(x.dati_json); } catch (_) {} Object.keys(d).forEach(k => { if (!chiaviNote.has(k) && !chiaviNote.has(chiaveBase(k)) && k !== 'socio_id') { chiaviNote.add(k); extra.push({ chiave: k, etichetta: k, tipo: 'testo', opzioni: [] }); } }); });
  const tutti = campi.concat(extra);
  const testa = ['Ricevuta il', 'Stato'].concat(tutti.map(c => c.etichetta.slice(0, 80)));
  const corpo = righe.map(x => {
    let d = {}; try { d = JSON.parse(x.dati_json); } catch (_) {}
    return [dataIt(x.ricevuto_il), x.stato || ''].concat(tutti.map(c => valoreLeggibile(c, d[c.chiave], d))).map(csvCella).join(';');
  });
  const oggi = new Date().toISOString().slice(0, 10);
  return new Response('\uFEFF' + [testa.map(csvCella).join(';')].concat(corpo).join('\r\n'), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="risposte-${slug}-${oggi}.csv"` }
  });
}

export async function handleFormBuilderPost(request, env, url, user = {}) {
  const vai = (p) => Response.redirect(`${url.origin}${p}`, 302);
  const vaiElenco = (m, cartella) => vai(`/admin?view=5-1&msg=${m}${cartella ? '&cartella=' + encodeURIComponent(cartella) : ''}`);
  const vaiEditor = (s, m) => vai(`/admin?view=5-1&modulo=${encodeURIComponent(s)}&msg=${m}`);
  const vaiRisposte = (s, m) => vai(`/admin?view=5-1&risposte=${encodeURIComponent(s)}&msg=${m}`);
  try {
    await assicuraTabelle(env);
    const azione = url.pathname.replace('/admin/form-builder/', '');
    if (request.method === 'GET' && azione === 'csv') return await esportaCsv(env, url);
    if (request.method !== 'POST') return vai('/admin?view=5-1');

    const f = await request.formData();
    const g = (k) => (f.get(k) || '').toString().trim();
    const chi = (user && user.email) || '';
    const slug = g('slug');
    const modulo = slug ? await caricaModulo(env, slug) : null;

    if (azione === 'salva' || azione === 'ripristina-versione' || azione === 'ripristina-predefinito') {
      if (!modulo) return vaiElenco('non_trovato');
      let nuovo;
      if (azione === 'salva') {
        let dati;
        try { dati = JSON.parse(g('schema_json')); } catch (_) { return vaiEditor(slug, 'json_non_valido'); }
        nuovo = normalizzaSchema(slug, dati, modulo.tipo);
      } else if (azione === 'ripristina-versione') {
        const r = await env.DB.prepare('SELECT schema_json FROM moduli_form_storico WHERE slug = ? AND versione = ?').bind(slug, parseInt(g('versione'), 10) || 0).first();
        if (!r) return vaiEditor(slug, 'versione_non_trovata');
        nuovo = normalizzaSchema(slug, JSON.parse(r.schema_json), modulo.tipo);
      } else {
        if (modulo.tipo !== 'sistema') return vaiEditor(slug, 'azione_non_permessa');
        nuovo = clone(DEFAULTS_SISTEMA[slug]);
      }
      await salvaVersione(env, modulo, nuovo, chi);
      return vaiEditor(slug, azione === 'salva' ? 'salvato' : 'ripristinato');
    }

    if (azione === 'dettagli') {
      if (!modulo) return vaiElenco('non_trovato');
      const titolo = g('titolo').slice(0, 120) || modulo.titolo;
      const descrizione = g('descrizione').slice(0, 500);
      const cart = await cartellaValida(env, g('cartella_id'));
      let cartellaId = modulo.cartella_id, tipo = modulo.tipo, stato = modulo.stato;
      if (cart && modulo.tipo !== 'sistema') {
        cartellaId = cart.id;
        tipo = cart.codice === 'modelli' ? 'modello' : 'libero';
        if (tipo === 'modello') stato = 'bozza';
      }
      await env.DB.prepare('UPDATE moduli_form SET titolo = ?, descrizione = ?, cartella_id = ?, tipo = ?, stato = ? WHERE slug = ?').bind(titolo, descrizione, cartellaId, tipo, stato, slug).run();
      return vaiEditor(slug, 'dettagli_salvati');
    }

    // Scheda «Pagina pubblica»: testi e apertura della pagina /modulo/<codice> (o /iscrizione)
    if (azione === 'pagina') {
      if (!modulo) return vaiElenco('non_trovato');
      const vecchie = pulisciImpostazioni(modulo.schema.impostazioni || {});
      const nuove = pulisciImpostazioni({
        ...vecchie, messaggioConferma: g('messaggio_conferma'), testoInvio: g('testo_invio'),
        pagina: { titolo: g('p_titolo'), introduzione: g('p_introduzione'), notaPiede: g('p_nota'), apertura: g('p_apertura'), chiusura: g('p_chiusura'), testoChiuso: g('p_chiuso'), mostraLogo: g('p_logo') === '1' }
      });
      if (nuove.pagina.apertura && nuove.pagina.chiusura && nuove.pagina.chiusura <= nuove.pagina.apertura) return vaiEditor(slug, 'date_non_valide');
      if (JSON.stringify(nuove) === JSON.stringify(vecchie)) return vaiEditor(slug, 'nessuna_modifica');
      await salvaVersione(env, modulo, normalizzaSchema(slug, { ...modulo.schema, impostazioni: nuove }, modulo.tipo), chi);
      return vaiEditor(slug, 'pagina_salvata');
    }

    // Scheda «Email automatiche»: quali template partono, per quale evento e verso chi (tabella email_regole)
    if (azione === 'email') {
      if (!modulo) return vaiElenco('non_trovato');
      await assicuraTabelleEmail(env);
      const rt = await env.DB.prepare('SELECT codice FROM email_template').all();
      const esistenti = new Set((rt.results || []).map(t => t.codice));
      let ricevuta = false;
      for (const [evento, ambito, def] of eventiDelModulo(modulo)) {
        const righe = def.destinatari.map(dest => {
          const k = `r_${evento}_${dest}_`;
          return { destinatario: dest, attiva: g(k + 'attiva') === '1', template_codice: esistenti.has(g(k + 'tpl')) ? g(k + 'tpl') : '', indirizzi: g(k + 'ind') };
        }).filter(r => r.template_codice);
        if (evento === 'invio_ricevuto') ricevuta = righe.some(r => r.destinatario === 'compilante' && r.attiva);
        await salvaRegole(env, ambito, evento, righe);
      }
      const vecchie = pulisciImpostazioni(modulo.schema.impostazioni || {});
      const nuove = { ...vecchie, emailNotifica: txt(g('email_notifica'), 300), ricevuta };
      if (JSON.stringify(nuove) !== JSON.stringify(vecchie)) {
        await salvaVersione(env, modulo, normalizzaSchema(slug, { ...modulo.schema, impostazioni: nuove }, modulo.tipo), chi);
      }
      return vaiEditor(slug, 'email_salvate');
    }

    if (azione === 'crea' || azione === 'duplica') {
      let nome, cart, schema, descrizione;
      if (azione === 'crea') {
        nome = g('titolo').slice(0, 120);
        if (!nome) return vaiElenco('nome_mancante');
        cart = await cartellaValida(env, g('cartella_id'));
        descrizione = g('descrizione').slice(0, 500);
        const base = g('base');
        if (base === 'vuoto') schema = clone(SCHEMA_VUOTO);
        else {
          const sorgente = await caricaModulo(env, base.replace(/^(modello|copia):/, ''));
          schema = sorgente && sorgente.tipo !== 'sistema' ? sorgente.schema : clone(SCHEMA_MODELLO_BASE);
        }
      } else {
        if (!modulo || modulo.tipo === 'sistema') return vaiElenco('azione_non_permessa');
        nome = `${modulo.titolo} (copia)`.slice(0, 120);
        cart = await cartellaValida(env, modulo.cartella_id);
        descrizione = modulo.descrizione || '';
        schema = modulo.schema;
      }
      const tipo = cart && cart.codice === 'modelli' ? 'modello' : 'libero';
      const nuovoSlug = await codiceLibero(env, nome);
      await env.DB.prepare("INSERT INTO moduli_form (slug, titolo, schema_json, versione, tipo, stato, descrizione, cartella_id, aggiornato_il, aggiornato_da, creato_il) VALUES (?, ?, ?, 1, ?, 'bozza', ?, ?, datetime('now'), ?, datetime('now'))")
        .bind(nuovoSlug, nome, JSON.stringify(normalizzaSchema(nuovoSlug, schema, tipo)), tipo, descrizione, cart ? cart.id : null, chi).run();
      return vaiEditor(nuovoSlug, azione === 'crea' ? 'creato' : 'duplicato');
    }

    if (azione === 'stato') {
      if (!modulo || modulo.tipo === 'sistema') return vaiElenco('azione_non_permessa');
      const valore = g('valore');
      if (!STATI_MODULO[valore] || (modulo.tipo === 'modello' && valore === 'pubblicato')) return vaiElenco('azione_non_permessa', modulo.cartella_id);
      await env.DB.prepare('UPDATE moduli_form SET stato = ? WHERE slug = ?').bind(valore, slug).run();
      return vaiElenco('stato_' + valore, modulo.cartella_id);
    }

    if (azione === 'sposta') {
      if (!modulo || modulo.tipo === 'sistema') return vaiElenco('azione_non_permessa');
      const cart = await cartellaValida(env, g('cartella_id'));
      if (!cart) return vaiElenco('cartella_non_trovata');
      const tipo = cart.codice === 'modelli' ? 'modello' : 'libero';
      const stato = tipo === 'modello' ? 'bozza' : modulo.stato;
      await env.DB.prepare('UPDATE moduli_form SET cartella_id = ?, tipo = ?, stato = ? WHERE slug = ?').bind(cart.id, tipo, stato, slug).run();
      return vaiElenco('spostato', cart.id);
    }

    if (azione === 'elimina') {
      if (!modulo || modulo.tipo === 'sistema' || slug === 'modello-base') return vaiElenco('azione_non_permessa');
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM moduli_risposte WHERE slug = ?').bind(slug).first();
      if (n && n.n > 0) return vaiElenco('ha_risposte', modulo.cartella_id);
      await env.DB.batch([
        env.DB.prepare('DELETE FROM moduli_form_storico WHERE slug = ?').bind(slug),
        env.DB.prepare('DELETE FROM moduli_form WHERE slug = ?').bind(slug)
      ]);
      return vaiElenco('eliminato', modulo.cartella_id);
    }

    if (azione === 'cartella-salva') {
      const nome = g('nome').slice(0, 60);
      if (!nome) return vaiElenco('nome_mancante');
      const icona = Array.from(g('icona')).slice(0, 4).join('') || '📁';
      const colore = /^#[0-9a-f]{6}$/i.test(g('colore')) ? g('colore') : '#6B21A8';
      const esistente = await cartellaValida(env, g('id'));
      if (esistente) {
        await env.DB.prepare('UPDATE moduli_cartelle SET nome = ?, icona = ?, colore = ? WHERE id = ?').bind(nome, icona, colore, esistente.id).run();
        return vaiElenco('cartella_salvata');
      }
      const codice = 'c-' + codiceDaNome(nome).slice(0, 30) + '-' + Date.now().toString(36);
      await env.DB.prepare('INSERT INTO moduli_cartelle (codice, nome, icona, colore, ordine, sistema) VALUES (?, ?, ?, ?, (SELECT COALESCE(MAX(ordine), 0) + 1 FROM moduli_cartelle WHERE ordine < 99), 0)').bind(codice, nome, icona, colore).run();
      return vaiElenco('cartella_creata');
    }

    if (azione === 'cartella-elimina') {
      const cart = await cartellaValida(env, g('id'));
      if (!cart || cart.sistema) return vaiElenco('azione_non_permessa');
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM moduli_form WHERE cartella_id = ?').bind(cart.id).first();
      if (n && n.n > 0) return vaiElenco('cartella_non_vuota');
      await env.DB.prepare('DELETE FROM moduli_cartelle WHERE id = ?').bind(cart.id).run();
      return vaiElenco('cartella_eliminata');
    }

    if (azione === 'risposta-stato' || azione === 'risposta-elimina') {
      const id = parseInt(g('id'), 10) || 0;
      if (azione === 'risposta-elimina') {
        await env.DB.prepare('DELETE FROM moduli_risposte WHERE id = ? AND slug = ?').bind(id, slug).run();
        return vaiRisposte(slug, 'risposta_eliminata');
      }
      const valore = ['nuova', 'letta', 'archiviata'].includes(g('valore')) ? g('valore') : 'letta';
      await env.DB.prepare('UPDATE moduli_risposte SET stato = ? WHERE id = ? AND slug = ?').bind(valore, id, slug).run();
      return vaiRisposte(slug, 'risposta_aggiornata');
    }

    return vaiElenco('azione_sconosciuta');
  } catch (err) {
    console.error('Errore Form Builder:', err);
    return vaiElenco('errore_db');
  }
}


// ------------------------------ EDITOR (builder) ------------------------------
// Eventi mostrati nella scheda «Email automatiche»: [evento, ambito con cui si salvano le regole, definizione]
function eventiDelModulo(modulo) {
  const lista = Object.entries(EVENTI_DA_MODULO).map(([ev, d]) => [ev, modulo.slug, d]);
  if (modulo.slug === 'iscrizione') Object.entries(EVENTI_VITA_ASSOCIATIVA).forEach(([ev, d]) => lista.push([ev, 'sistema', d]));
  return lista;
}

// Regole attuali (o quelle che il motore userebbe in loro assenza) per disegnare la scheda

// Pacchetto R1: nomi usati dalle altre parti di questa sezione
export { eventiDelModulo };
