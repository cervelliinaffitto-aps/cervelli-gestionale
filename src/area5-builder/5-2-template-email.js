// src/area5-builder/5-2-template-email.js
// Sezione 5.2 - Template Email (Progetto tecnico 08/12/2026, Fase 2).
// - Elenco dei template per categoria, creazione, duplicazione, attivazione/disattivazione, eliminazione protetta.
// - Editor a blocchi (titolo, paragrafo, riepilogo, pulsante, riquadro, separatore) con variabili cliccabili:
//   l'email non si "rompe" mai e prende sempre logo e colore da 6.2 (impaginazione unica in notifiche-email.js).
// - Anteprima dal vivo, invio di prova all'indirizzo dell'amministratore collegato.
// - Storico delle ultime 20 versioni con ripristino; ripristino del testo originale per i template di sistema.
// - Registro invii: filtri, esportazione CSV per periodo, svuotamento SOLO manuale, solo di periodi passati
//   e solo dopo averne scaricato il CSV. Ogni esportazione/svuotamento resta tracciato in `email_registro_archivio`.
// Nessuna logica di invio qui: tutto passa da src/shared/notifiche-email.js.
// PACCHETTO R2 (01/01/2027): questo file è rimasto l'INGRESSO di 5.2. Le parti stanno in:
//   5-2-dati.js (costanti, tabelle, lettura template, CSV) · 5-2-azioni.js (salvataggi)
//   5-2-viste.js (elenco, editor, registro) · 5-2-stili.js (stili) · 5-2-client.js (script del browser).
// index.js continua a importare da qui: loadTemplateEmailView e handleTemplateEmailPost.

import { assicuraTutto, caricaTemplate, esc } from './5-2-dati.js';
import { vistaElenco, vistaEditor, vistaRegistro } from './5-2-viste.js';
export { handleTemplateEmailPost } from './5-2-azioni.js';

/* ------------------------------ INGRESSO VISTA ------------------------------ */
export async function loadTemplateEmailView(env, settings = {}, url) {
  try {
    await assicuraTutto(env);
    if (url.searchParams.get('scheda') === 'registro') return await vistaRegistro(env, settings, url);
    const codice = url.searchParams.get('template');
    if (codice) { const t = await caricaTemplate(env, codice); if (t) return await vistaEditor(env, settings, url, t); }
    return await vistaElenco(env, settings, url);
  } catch (err) {
    console.error('Errore vista 5.2 Template Email:', err);
    return `<div style="max-width:700px;margin:2rem auto;padding:1.5rem;border:1px solid #ef4444;border-radius:10px;color:#fca5a5;background:rgba(239,68,68,0.1);"><b>Impossibile aprire 5.2 Template Email.</b><br><span style="font-size:0.85rem;">${esc(err.message || err)}</span></div>`;
  }
}
