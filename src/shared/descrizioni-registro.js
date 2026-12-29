// src/shared/descrizioni-registro.js
// PACCHETTO F (26/12/2026) — Descrizioni leggibili per il Registro attività (6.4).
// Per ogni operazione scrive CHI è stato toccato (socio, utente, modulo, documento…) e COSA è cambiato,
// in italiano corrente; poi aggiunge l'esito letto dalla risposta (e il motivo tecnico se qualcosa non va).
// Minimizzazione (art. 5 GDPR): niente dati sensibili nel registro; per le modifiche anagrafiche
// si scrivono solo i NOMI dei campi cambiati, non i valori.
// PACCHETTO I1 (28/12/2026): descrizioni della domanda cartacea e dei documenti riservati (mai il contenuto dei file).

import { TIPI_ALLEGATO } from './allegati.js';
const ETICHETTE_ALLEGATI = Object.fromEntries(Object.entries(TIPI_ALLEGATO).map(([k, v]) => [k, v.etichetta]));

const taglia = (s, n = 480) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const dataIt = (s) => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(s || ''); };
const euro = (v) => { const n = parseFloat(String(v || '').replace(',', '.')); return isNaN(n) ? '' : '€ ' + n.toFixed(2).replace('.', ','); };
const si = (v) => v ? ` ${v}` : '';
const conPrefisso = (pre, v) => v ? `${pre}${v}` : '';

async function riga(env, sql, ...b) { try { return await env.DB.prepare(sql).bind(...b).first(); } catch (_) { return null; } }

async function socio(env, id) {
  if (!id) return 'socio non indicato';
  const s = await riga(env, 'SELECT nome, cognome, numero_tessera_aps, is_minore FROM soci WHERE id = ?', String(id));
  if (!s) return `socio n. ${id}`;
  return `${s.nome || ''} ${s.cognome || ''}`.trim() + (s.numero_tessera_aps ? ` (tessera ${s.numero_tessera_aps})` : '') + (Number(s.is_minore) === 1 ? ' [minore]' : '');
}
async function utente(env, id) {
  if (!id) return '';
  const u = await riga(env, 'SELECT nome, cognome, email FROM utenti_gestionale WHERE id = ?', id);
  return u ? `${u.nome || ''} ${u.cognome || ''} <${u.email || ''}>`.trim() : `utente n. ${id}`;
}
async function ruolo(env, id, nome) {
  if (nome) return `«${nome}»`;
  const r = id ? await riga(env, 'SELECT nome FROM ruoli_operatori WHERE id = ?', id) : null;
  return r ? `«${r.nome}»` : (id ? `ruolo n. ${id}` : '');
}
async function volontario(env, id, g) {
  if (g('nome') || g('cognome')) return `${g('nome')} ${g('cognome')}`.trim();
  const v = id ? await riga(env, 'SELECT nome, cognome FROM volontari WHERE id = ?', id) : null;
  return v ? `${v.nome} ${v.cognome}` : (id ? `volontario n. ${id}` : '');
}
async function modulo(env, slug) {
  if (!slug) return '';
  const m = await riga(env, 'SELECT titolo FROM moduli_form WHERE slug = ?', slug);
  return m && m.titolo ? `«${m.titolo}» (${slug})` : `«${slug}»`;
}
async function template(env, codice, nome) {
  if (nome) return `«${nome}»`;
  const t = codice ? await riga(env, 'SELECT nome FROM email_template WHERE codice = ?', codice) : null;
  return t ? `«${t.nome}»` : (codice ? `«${codice}»` : '');
}
async function documento(env, codice, titolo) {
  if (titolo) return `«${titolo}»`;
  const d = codice ? await riga(env, 'SELECT titolo FROM documenti_legali WHERE codice = ?', codice) : null;
  return d ? `«${d.titolo}»` : (codice ? `«${codice}»` : '');
}
async function cartella(env, id, nome) {
  if (nome) return `«${nome}»`;
  const c = id ? await riga(env, 'SELECT nome FROM moduli_cartelle WHERE id = ?', id) : null;
  return c ? `«${c.nome}»` : '';
}

// Campi anagrafici: si confrontano col database e si elencano solo quelli cambiati (senza valori)
const CAMPI_SOCIO = { nome: 'nome', cognome: 'cognome', codice_fiscale: 'codice fiscale', data_nascita: 'data di nascita', luogo_nascita: 'luogo di nascita', email: 'email', telefono: 'telefono', residenza_indirizzo: 'residenza' };
const CAMPI_TUTORE = { tutore_nome: ['nome', 'nome del tutore'], tutore_cognome: ['cognome', 'cognome del tutore'], tutore_codice_fiscale: ['codice_fiscale', 'CF del tutore'], tutore_email: ['email', 'email del tutore'], tutore_telefono: ['telefono', 'telefono del tutore'], tutore_grado_parentela: ['grado_parentela', 'parentela del tutore'] };
async function campiCambiati(env, g, f) {
  const s = await riga(env, 'SELECT * FROM soci WHERE id = ?', g('socio_id'));
  if (!s) return '';
  const norm = (v) => String(v ?? '').trim().toLowerCase();
  const cambiati = Object.keys(CAMPI_SOCIO).filter(k => f.has(k) && norm(f.get(k)) !== norm(s[k])).map(k => CAMPI_SOCIO[k]);
  const tid = g('tutore_id') || s.tutore_id;
  if (tid) {
    const t = await riga(env, 'SELECT * FROM tutori WHERE id = ?', tid);
    if (t) Object.entries(CAMPI_TUTORE).forEach(([k, [col, et]]) => { if (f.has(k) && norm(f.get(k)) !== norm(t[col])) cambiati.push(et); });
  }
  return cambiati.length ? `campi cambiati: ${cambiati.join(', ')}` : 'nessun campo cambiato';
}

// pathname → descrizione. g = lettura campo del modulo inviato, f = FormData completo
const DESCRIZIONI = {
  '/admin/approva-socio': async (env, g) => `Ammissione a socio: ${await socio(env, g('socio_id'))}. Delibera del ${dataIt(g('data_delibera'))}${conPrefisso(', verbale n. ', g('numero_verbale'))}${conPrefisso(', tessera n. ', g('numero_tessera'))}${g('quota_versata') ? `, quota versata ${euro(g('quota_versata'))}${g('metodo_pagamento') ? ' (' + g('metodo_pagamento') + ')' : ''}` : ''}`,
  '/admin/respingi-socio': async (env, g) => `Domanda non accolta: ${await socio(env, g('socio_id'))}. Delibera del ${dataIt(g('data_delibera'))}${conPrefisso(', verbale n. ', g('numero_verbale'))}${conPrefisso('. Motivazione: ', taglia(g('motivazione'), 150))}`,
  '/admin/modifica-candidato': async (env, g, f) => `Dati modificati di ${await socio(env, g('socio_id'))}: ${await campiCambiati(env, g, f)}`,
  '/admin/annulla-delibera-socio': async (env, g) => `Delibera annullata, domanda riaperta: ${await socio(env, g('socio_id'))}`,
  '/admin/elimina-socio': async (env, g) => `Eliminato definitivamente dal Libro Soci: ${await socio(env, g('socio_id'))}`,
  '/admin/elimina-domanda': async (env, g) => `Domanda in attesa eliminata definitivamente (con documenti e consensi): ${await socio(env, g('socio_id'))}`,
  '/admin/modifica-socio': async (env, g, f) => `Dati modificati nel Libro Soci di ${await socio(env, g('socio_id'))}: ${await campiCambiati(env, g, f)}`,
  // Pacchetto I1: domanda cartacea e documenti riservati (mai il contenuto dei file, solo nome e dimensione)
  '/admin/domanda-cartacea': async (env, g, f) => {
    const file = f.get('scansione');
    const conFile = file && typeof file !== 'string' && file.size;
    return `Domanda cartacea di ${g('nome')} ${g('cognome')}${g('percorso') === 'minorenne' ? ' (minore, tutore ' + g('nome_tutore') + ' ' + g('cognome_tutore') + ')' : ''}, firmata il ${dataIt(g('data_domanda'))}. Originale firmato acquisito agli atti: ${g('originale_acquisito') ? 'sì' : 'no'}. Scansione: ${conFile ? 'allegata' : 'non allegata'}`;
  },
  ...Object.fromEntries(['1-1', '1-2', '1-4', '1-5'].flatMap(p => [
    [`/admin/allegati/${p}/carica`, async (env, g, f) => {
      const file = f.get('file');
      const info = file && typeof file !== 'string' ? ` (${file.name ? String(file.name).slice(0, 60) + ', ' : ''}${Math.max(1, Math.round((file.size || 0) / 1024))} KB)` : '';
      return `Documento riservato «${ETICHETTE_ALLEGATI[g('tipo')] || g('tipo')}»${g('anno') && g('tipo') === 'tessera_uilt' ? ' ' + g('anno') : ''} caricato per ${await socio(env, g('socio_id'))}${info}`;
    }],
    [`/admin/allegati/${p}/elimina`, async (env, g) => {
      const a = await riga(env, 'SELECT tipo, socio_id FROM allegati_r2 WHERE id = ?', Number(g('id') || 0));
      return a ? `Documento riservato «${ETICHETTE_ALLEGATI[a.tipo] || a.tipo}» eliminato definitivamente per ${await socio(env, a.socio_id)}` : `Documento riservato n. ${g('id')} eliminato`;
    }]
  ])),
  '/admin/salva-regole-soci': async () => 'Regole di tessere e quote aggiornate (importi, categorie, numerazione)',

  '/admin/quote/salva': async (env, g) => `Quota ${g('anno')} registrata per ${await socio(env, g('socio_id'))}: ${euro(g('importo')) || 'importo mancante'}${conPrefisso(', ', g('metodo'))}${conPrefisso(', categoria ', g('categoria'))}${g('data_versamento') ? ', versata il ' + dataIt(g('data_versamento')) : ''}${conPrefisso(', ricevuta n. ', g('numero_ricevuta'))}${conPrefisso(', tessera UILT ', g('tessera_uilt'))}`,
  '/admin/quote/elimina': async (env, g) => `Quota ${g('anno')} cancellata per ${await socio(env, g('socio_id'))}`,
  '/admin/quote/tessera': async (env, g) => g('azione') === 'annulla'
    ? `Tessera APS ${g('numero_attuale') || ''} annullata per ${await socio(env, g('socio_id'))}${conPrefisso('. Motivo: ', g('motivo'))}`
    : `Tessera APS n. ${g('numero_tessera')} assegnata a ${await socio(env, g('socio_id'))}${g('usa_prossimo') === '1' ? ' (numero proposto in automatico)' : ''}`,
  '/admin/quote/promemoria': async (env, g) => g('tutti')
    ? `Promemoria quota ${g('anno')} inviato via email a tutti i soci non ancora in regola`
    : `Promemoria quota ${g('anno')} via ${g('canale') === 'whatsapp' ? 'WhatsApp' : 'email'} a ${await socio(env, g('socio_id'))}`,

  '/admin/minori/salva': async (env, g) => `Scheda del minore aggiornata: ${await socio(env, g('socio_id'))}${g('tutore_nome') || g('tutore_cognome') ? ` — genitore/tutore ${g('tutore_nome')} ${g('tutore_cognome')}`.trimEnd() : ''}${g('consenso_foto') ? `; liberatoria foto/video: ${g('consenso_foto')}` : ''}${g('modalita_raccolta') ? ` (raccolta ${g('modalita_raccolta')}${g('data_raccolta') ? ' il ' + dataIt(g('data_raccolta')) : ''})` : ''}`,
  '/admin/minori/aggiungi-delega': async (env, g) => `Delega al ritiro aggiunta per ${await socio(env, g('socio_id'))}: ${g('nome_delegato')}${conPrefisso(' (', g('grado_parentela'))}${g('grado_parentela') ? ')' : ''}`,
  '/admin/minori/elimina-delega': async (env, g) => `Delega al ritiro tolta per ${await socio(env, g('socio_id'))}`,

  '/admin/volontari/salva': async (env, g) => `${g('volontario_id') ? 'Volontario modificato' : 'Nuovo volontario iscritto nel registro'}: ${await volontario(env, g('volontario_id'), g)}${conPrefisso(' — attività: ', g('attivita'))}${g('data_inizio') ? ', dal ' + dataIt(g('data_inizio')) : ''}`,
  '/admin/volontari/cessa': async (env, g) => `Volontario cessato: ${await volontario(env, g('volontario_id') || g('id'), () => '')}${g('data_fine') ? ' dal ' + dataIt(g('data_fine')) : ''}`,
  '/admin/volontari/elimina': async (env, g) => `Volontario eliminato dal registro: ${await volontario(env, g('volontario_id') || g('id'), () => '')}`,

  '/admin/utenti/invita': async (env, g) => `Invitato un nuovo utente: ${g('nome')} ${g('cognome')} <${g('email')}>${g('ruolo_id') ? ', ruolo ' + await ruolo(env, g('ruolo_id')) : ''}`,
  '/admin/utenti/modifica': async (env, g) => `Utente modificato: ${await utente(env, g('utente_id') || g('id'))}${g('ruolo_id') ? ', ruolo ' + await ruolo(env, g('ruolo_id')) : ''}`,
  '/admin/utenti/stato': async (env, g) => `Cambio di stato (attivo/sospeso) dell'utente ${await utente(env, g('utente_id') || g('id'))}`,
  '/admin/utenti/reinvia': async (env, g) => `Nuovo invio dell'invito a ${await utente(env, g('utente_id') || g('id'))}`,
  '/admin/utenti/sblocca': async (env, g) => `Account sbloccato: ${await utente(env, g('utente_id') || g('id'))}`,
  '/admin/utenti/elimina': async (env, g) => `Utente eliminato: ${await utente(env, g('utente_id') || g('id'))}`,
  '/admin/utenti/ruolo-salva': async (env, g) => `Ruolo ${await ruolo(env, g('ruolo_id'), g('nome'))} salvato con i suoi permessi`,
  '/admin/utenti/ruolo-duplica': async (env, g) => `Ruolo ${await ruolo(env, g('ruolo_id'), '')} duplicato`,
  '/admin/utenti/ruolo-elimina': async (env, g) => `Ruolo ${await ruolo(env, g('ruolo_id'), '')} eliminato`,

  '/admin/legale/titolare': async () => 'Dati del titolare del trattamento aggiornati (CF, sede, email privacy, PEC)',
  '/admin/legale/salva': async (env, g) => `Bozza del documento ${await documento(env, g('codice'), '')} salvata (non ancora pubblicata)`,
  '/admin/legale/pubblica': async (env, g) => `Documento ${await documento(env, g('codice'), '')} pubblicato come nuova versione${g('valida_dal') ? ', valida dal ' + dataIt(g('valida_dal')) : ''}${conPrefisso('. Nota: ', g('nota'))}`,
  '/admin/legale/ripristina': async (env, g) => `Bozza del documento ${await documento(env, g('codice'), '')} riportata alla versione ${g('versione')}`,
  '/admin/legale/nuovo': async (env, g) => `Nuovo documento legale creato: «${g('titolo')}»`,

  '/admin/email-template/salva': async (env, g) => `Template email ${await template(env, g('codice'), g('nome'))} salvato${conPrefisso(' — oggetto: ', g('oggetto'))}`,
  '/admin/email-template/nuovo': async (env, g) => `Nuovo template email ${await template(env, '', g('nome'))}`,
  '/admin/email-template/duplica': async (env, g) => `Template email ${await template(env, g('codice'), '')} duplicato`,
  '/admin/email-template/elimina': async (env, g) => `Template email ${await template(env, g('codice'), '')} eliminato`,
  '/admin/email-template/stato': async (env, g) => `Template email ${await template(env, g('codice'), '')} attivato/disattivato`,
  '/admin/email-template/prova': async (env, g) => `Email di prova del template ${await template(env, g('codice'), '')}`,
  '/admin/email-template/ripristina-originale': async (env, g) => `Template email ${await template(env, g('codice'), '')} riportato al testo originale`,
  '/admin/email-template/ripristina-versione': async (env, g) => `Template email ${await template(env, g('codice'), '')} riportato alla versione ${g('versione')}`,
  '/admin/ricevuta/salva': async () => 'Modello della ricevuta delle quote salvato (5.3)',
  '/admin/ricevuta/ripristina': async () => 'Modello della ricevuta delle quote riportato all\'originale (5.3)',
  '/admin/email-template/svuota': async (env, g) => `Svuotato l'archivio degli invii email${g('dal') || g('al') ? ` (dal ${dataIt(g('dal'))} al ${dataIt(g('al'))})` : ''}`,

  '/admin/form-builder/salva': async (env, g) => `Struttura del modulo ${await modulo(env, g('slug'))} salvata`,
  '/admin/form-builder/crea': async (env, g) => `Nuovo modulo creato: «${g('titolo') || g('nome') || g('slug')}»`,
  '/admin/form-builder/dettagli': async (env, g) => `Dettagli del modulo ${await modulo(env, g('slug'))} aggiornati (titolo, descrizione, cartella)`,
  '/admin/form-builder/email': async (env, g) => `Email automatiche del modulo ${await modulo(env, g('slug'))} aggiornate`,
  '/admin/form-builder/pagina': async (env, g) => `Pagina pubblica del modulo ${await modulo(env, g('slug'))} aggiornata (testi, apertura e chiusura)`,
  '/admin/form-builder/ripristina-predefinito': async (env, g) => `Modulo ${await modulo(env, g('slug'))} riportato alla versione di partenza`,
  '/admin/form-builder/ripristina-versione': async (env, g) => `Modulo ${await modulo(env, g('slug'))} riportato alla versione ${g('versione')}`,
  '/admin/form-builder/cartella-salva': async (env, g) => `Cartella dei moduli ${await cartella(env, g('id'), g('nome'))} salvata`,
  '/admin/form-builder/cartella-elimina': async (env, g) => `Cartella dei moduli ${await cartella(env, g('id'), '')} eliminata`,

  '/admin/salva-brand': async (env, g, f) => await brand(env, f),
  '/admin/config/aspetto': async (env, g, f) => await brand(env, f),
  '/admin/config/antispam': async (env, g) => g('azione') === 'normale' ? `Limite normale dei moduli pubblici: ${g('normale')} invii ogni 10 minuti per rete`
    : g('azione') === 'evento' ? `Modalità evento attivata: ${g('evento_max')} invii ogni 10 minuti fino al ${(() => { try { return new Date(g('fino_iso')).toLocaleString('it-IT', { timeZone: 'Europe/Rome', dateStyle: 'short', timeStyle: 'short' }); } catch (_) { return g('fino_iso'); } })()}`
    : g('azione') === 'fine_evento' ? 'Modalità evento terminata a mano' : 'Operazione sulla protezione dei moduli'
};

// 6.2: quante e quali impostazioni sono cambiate davvero
const ETICHETTE_BRAND = { nome_aps: 'nome APS', payoff_aps: 'sottotitolo', email_contatto: 'email', telefono_aps: 'telefono', dominio_ufficiale: 'dominio', logo_url: 'logo tema chiaro', logo_negativo_url: 'logo tema scuro', colore_primario: 'accento (scuro)', chiaro_colore_primario: 'accento (chiaro)', sfondo_scuro: 'sfondo (scuro)', sfondo_chiaro: 'sfondo (chiaro)', testo_base: 'dimensione testo' };
async function brand(env, f) {
  let prima = {};
  try { const r = await env.DB.prepare('SELECT chiave, valore FROM impostazioni_gestionale').all(); (r.results || []).forEach(x => { prima[x.chiave] = String(x.valore ?? ''); }); } catch (_) {}
  const cambiate = [];
  for (const [k, v] of f.entries()) {
    if (typeof v !== 'string' || !(k in prima) && !v.trim()) continue;
    if (String(prima[k] ?? '').trim() !== v.trim()) cambiate.push(ETICHETTE_BRAND[k] || k.replace(/^chiaro_/, '').replace(/_/g, ' ') + (k.startsWith('chiaro_') ? ' (chiaro)' : ''));
  }
  return cambiate.length ? `Aspetto e brand: ${cambiate.length} impostazioni cambiate — ${[...new Set(cambiate)].slice(0, 12).join(', ')}${cambiate.length > 12 ? '…' : ''}` : 'Aspetto e brand salvati senza modifiche';
}

// Esportazioni (GET): periodo o filtro richiesto
function descriviGet(pathname, u) {
  const p = u.searchParams, periodo = p.get('dal') || p.get('al') ? ` dal ${dataIt(p.get('dal')) || 'inizio'} al ${dataIt(p.get('al')) || 'oggi'}` : '';
  if (/registro\/csv/.test(pathname)) return `Esportazione CSV del Registro attività${periodo}${p.get('cerca') ? `, ricerca «${p.get('cerca')}»` : ''}`;
  if (/consensi\.csv/.test(pathname)) return `Esportazione CSV del registro consensi${p.get('documento') ? ` del documento «${p.get('documento')}»` : ''}${periodo}`;
  if (/csv/.test(pathname)) return `Esportazione CSV${periodo}`;
  return '';
}

export async function descriviRichiesta(env, request, pathname) {
  try {
    if (request.method !== 'POST') return taglia(descriviGet(pathname, new URL(request.url)));
    const tipo = request.headers.get('Content-Type') || '';
    if (!/form-urlencoded|multipart\/form-data/.test(tipo)) return '';
    // Le operazioni con documenti (Pacchetto I1) si descrivono sempre: si leggono solo i campi di testo, nome e dimensione del file
    const conDocumento = pathname === '/admin/domanda-cartacea' || pathname.startsWith('/admin/allegati/');
    if (!conDocumento && Number(request.headers.get('Content-Length') || 0) > 200000) return 'Operazione con allegato (dettaglio non letto)';
    const f = await request.clone().formData();
    const g = (k) => { const v = f.get(k); return typeof v === 'string' ? v.trim() : ''; };
    const fn = DESCRIZIONI[pathname];
    if (fn) return taglia(await fn(env, g, f));
    // Operazione senza descrizione dedicata: il riferimento più utile disponibile
    if (g('socio_id')) return taglia(`Riguarda ${await socio(env, g('socio_id'))}`);
    for (const k of ['utente_id', 'slug', 'codice', 'titolo', 'nome', 'email']) if (g(k)) return taglia(`${k.replace('_', ' ')}: ${g(k)}`);
  } catch (e) { console.error('Descrizione per il registro non riuscita:', e); }
  return '';
}

// Messaggi d'esito (parametro msg del redirect) in italiano corrente
const ESITI = {
  errore_azione: 'operazione non riuscita', errore_db: 'database non raggiungibile', campi_mancanti: 'mancano dati obbligatori',
  importo_mancante: 'importo mancante', tessera_doppia: 'numero di tessera già usato da un altro socio', tessera_vuota: 'numero di tessera mancante',
  promemoria_non_attivo: 'email di promemoria non attiva in 5.1', promemoria_nessuno: 'nessun socio da avvisare', promemoria_gia_inviati: 'già avvisati negli ultimi 7 giorni',
  non_trovato: 'elemento non trovato', titolo_mancante: 'titolo mancante'
};
export function conEsito(dettaglio, risposta, esito) {
  let extra = '';
  try {
    const loc = risposta && risposta.headers.get('Location');
    if (loc) {
      const q = new URL(loc, 'https://x').searchParams;
      const m = q.get('msg') || q.get('errore') || q.get('error') || '';
      const causa = q.get('causa');
      if (esito === 'errore') extra = ` → NON RIUSCITA${m ? ': ' + (ESITI[m] || m.replace(/_/g, ' ')) : ''}${causa ? ` (motivo tecnico: ${causa})` : ''}`;
      else if (m && !/_ok$|^ok$|^salvat|^inserit|^modific|^creat|^pubblicat|^eliminat/.test(m)) extra = ` → ${ESITI[m] || m.replace(/_/g, ' ')}`;
    } else if (risposta && risposta.status >= 400) {
      // Pacchetto I1-bis: le risposte JSON (moduli inviati senza ricaricare la pagina) portano il motivo nell'intestazione X-Motivo
      let motivo = '';
      try { motivo = decodeURIComponent(risposta.headers.get('X-Motivo') || ''); } catch (_) {}
      extra = ` → NON RIUSCITA${motivo ? ': ' + motivo : ` (errore ${risposta.status})`}`;
    }
  } catch (_) {}
  // Pacchetto I1-bis: se l'operazione non è riuscita, il motivo viene PRIMA (si capisce senza leggere tutta la riga)
  if (esito === 'errore' && extra) return taglia(extra.replace(/^ → /, '') + (dettaglio ? ' · ' + dettaglio : ''), 500);
  return taglia((dettaglio || '') + extra, 500);
}
