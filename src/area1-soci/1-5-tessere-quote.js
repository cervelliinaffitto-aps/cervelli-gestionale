// src/area1-soci/1-5-tessere-quote.js
// Sezione 1.5 - Tessere APS, Quote Sociali & UILT · ingresso della sezione
// Pacchetto R3 (02/01/2027): il file è stato diviso senza modifiche visibili. Qui restano la lettura della pagina
// e i collegamenti: index.js e 1-1-azioni.js continuano a importare da questo file con gli stessi nomi di prima.
//   1-5-dati.js    funzioni di base, tabelle, anno sociale, ricevute, quota della delibera
//   1-5-azioni.js  pulsanti della pagina (quota, tessera, promemoria, elimina)
//   1-5-vista.js   pagina HTML · 1-5-stili.js stili · 1-5-client.js script del browser
import { meseInizio, annoSocialeCorrente } from '../shared/anno-sociale.js';
import { ensureQuoteTable, ensurePromemoriaTable } from './1-5-dati.js';
import { renderTessereQuoteView } from './1-5-vista.js';

export { ensurePromemoriaTable, leggiMese, ensureQuoteTable, registraQuotaDaDelibera } from './1-5-dati.js';
export { handleTessereQuotePost } from './1-5-azioni.js';
export { renderTessereQuoteView } from './1-5-vista.js';

export async function loadTessereQuoteView(env, settings = {}, url, opzioni = {}) {
  const annoCorrente = annoSocialeCorrente(meseInizio(settings));
  const anno = parseInt(url.searchParams.get('anno') || annoCorrente, 10) || annoCorrente;
  const msg = url.searchParams.get('msg') || '';
  let soci = [];
  let quote = [];
  let errore = '';
  try { await ensureQuoteTable(env); } catch (e) { console.error(e); }
  try {
    const filtro = `LOWER(COALESCE(s.stato_richiesta, '')) IN ('approvato', 'attivo') ORDER BY s.cognome COLLATE NOCASE, s.nome COLLATE NOCASE`;
    let r;
    // Con l'email del genitore/tutore (per i minori il promemoria va a lui); se il JOIN non riesce si usa la lettura semplice
    try { r = await env.DB.prepare(`SELECT s.*, t.email AS tutore_email FROM soci s LEFT JOIN tutori t ON s.tutore_id = t.id WHERE ${filtro}`).all(); }
    catch (_) { r = await env.DB.prepare(`SELECT s.* FROM soci s WHERE ${filtro}`).all(); }
    soci = r.results || [];
  } catch (err) {
    console.error('Lettura soci per 1.5 non riuscita:', err);
    errore = 'errore_db';
  }
  try {
    const r = await env.DB.prepare('SELECT * FROM quote_sociali WHERE anno = ?').bind(anno).all();
    quote = r.results || [];
  } catch (err) {
    console.error('Lettura quote_sociali non riuscita:', err);
  }
  let promemoria = [];
  try {
    await ensurePromemoriaTable(env);
    const r = await env.DB.prepare('SELECT * FROM promemoria_quote WHERE anno = ? ORDER BY inviato_il').bind(anno).all();
    promemoria = r.results || [];
  } catch (err) {
    console.error('Lettura promemoria_quote non riuscita:', err);
  }
  return renderTessereQuoteView(soci, quote, settings, anno, errore || msg, promemoria, opzioni);
}
