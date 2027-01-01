// src/public-forms/wizard-iscrizione.js
// Modulo pubblico Domanda di ammissione a socio (Sezione P.3 Bibbia).
// Testi, campi e ordine dei passi arrivano dal Form Builder 5.1 (modulo di sistema "iscrizione").
// Percorso Maggiorenne (domanda firmata dal socio) o Minorenne (domanda firmata da chi esercita la responsabilità genitoriale).
// I campi aggiunti dal Form Builder vengono salvati nel registro risposte e riportati nelle note interne del socio.
// PACCHETTO I1 (28/12/2026): limite di invii per connessione (shared/antispam.js), canale «online» sulla domanda,
// nessun dettaglio tecnico sulla pagina pubblica in caso di errore (solo un codice, dettaglio nel Registro 6.4).
// PACCHETTO I2a (01/01/2027): dopo la ricevuta parte una seconda email con il link all'Area socio
// (all'email della domanda: per i minori quella del genitore/tutore). Nel Registro: «Domanda ricevuta · pratica n. X».
import { salvaConsensiDaWizard } from '../area1-soci/1-4-registro-minori.js';
import { caricaSchemaModulo } from '../area5-builder/5-1-form-builder.js';
import { esc, conNomeAps, paginaMessaggio, renderFormSchema, leggiRisposte, riassuntoRisposte, opzioniPagina, moduloChiuso } from './modulo-pubblico.js';
import { notificaInvio } from '../shared/notifiche-email.js';
import { conDocumenti, registraConsensi } from '../area6-sistema/6-6-dati-legali.js';
import { inserisciAdattivo, assicuraColonneSoci, etaDa } from '../shared/soci-db.js';
import { troppiInvii, MESSAGGIO_TROPPI_INVII } from '../shared/antispam.js';
import { registraErrore } from '../shared/pagina-errore.js';
// Pacchetto I2a: email con il link all'Area socio e riga nel Registro 6.4 (filtro «Pubblico», solo l'evento)
import { mandaLinkAreaSocio } from '../area-socio/as-accesso.js';
import { registraPubblico } from '../shared/registro-pubblico.js';

const SOTTOTITOLO = 'Domanda di ammissione a socio';

export async function renderWizardIscrizione(env, settings = {}) {
  const schema = await conDocumenti(env, (await caricaSchemaModulo(env, 'iscrizione')).schema, 'iscrizione'); // documenti legali in vigore (6.6)
  const imp = schema.impostazioni || {};
  const op = opzioniPagina(imp, { settings, sottotitolo: SOTTOTITOLO, testoInvio: 'Invia Domanda Ufficiale' });
  const chiuso = moduloChiuso(settings, imp, op);
  if (chiuso) return chiuso;
  return renderFormSchema(schema, settings, { ...op, action: '/iscrizione', titoloPagina: 'Iscrizione' });
}

// Elaborazione POST sul database Cloudflare D1
export async function handleIscrizionePost(request, env, settings = {}) {
  try {
    const f = await request.formData();
    const g = (k) => (f.get(k) || '').toString().trim();
    if (g('sito_web')) {
      return paginaMessaggio(settings, 'Domanda inviata con successo!', '✓', '#22c55e', 'La domanda è stata ricevuta.');
    }
    if (await troppiInvii(env, request, 'moduli')) {
      return paginaMessaggio(settings, 'Troppi invii ravvicinati', '⏳', '#f59e0b', MESSAGGIO_TROPPI_INVII, 429);
    }
    await assicuraColonneSoci(env);
    const minorenne = g('percorso') === 'minorenne';
    const schema = await conDocumenti(env, (await caricaSchemaModulo(env, 'iscrizione')).schema, 'iscrizione'); // documenti legali in vigore (6.6)
    const imp = schema.impostazioni || {};
    const op = opzioniPagina(imp, { settings, sottotitolo: SOTTOTITOLO });
    const chiuso = moduloChiuso(settings, imp, op);
    if (chiuso) return chiuso;
    const percorso = minorenne ? 'minorenne' : 'maggiorenne';
    const controllo = leggiRisposte(schema, f, percorso, false); // tutte le regole "obbligatorio" decise nel Form Builder
    const extra = leggiRisposte(schema, f, percorso, true);      // solo i campi aggiunti dal Form Builder

    const nome = g('nome_minore');
    const cognome = g('cognome_minore');
    const cf = g('cf_minore').toUpperCase();
    const dataNascita = g('data_nascita_minore');
    const luogoNascita = g('luogo_nascita_minore');
    const note = g('note');

    const nomeTutore = g('nome_tutore');
    const cognomeTutore = g('cognome_tutore');
    const cfTutore = g('cf_tutore').toUpperCase();
    const telefonoTutore = g('telefono_tutore');
    const emailTutore = g('email_tutore').toLowerCase();
    const indirizzoTutore = g('indirizzo_tutore');

    const email = minorenne ? emailTutore : g('email_socio').toLowerCase();
    const telefono = minorenne ? telefonoTutore : g('telefono_socio');
    const indirizzo = minorenne ? indirizzoTutore : g('indirizzo_socio');

    // Controlli lato server (il browser si può aggirare)
    const errori = [];
    errori.push(...controllo.errori);
    if (cf && cf.length !== 16) errori.push('codice fiscale del socio non valido (servono 16 caratteri)');
    if (minorenne && cfTutore && cfTutore.length !== 16) errori.push('codice fiscale del genitore / tutore non valido (servono 16 caratteri)');
    const eta = etaDa(dataNascita);
    if (eta !== null && minorenne && eta >= 18) errori.push('la data di nascita indica una persona maggiorenne');
    if (eta !== null && !minorenne && eta < 18) errori.push('per un minorenne la domanda va presentata dal genitore o tutore');
    if (errori.length) {
      await registraPubblico(env, request, { pagina: '/iscrizione', azione: 'Domanda online non inviata: risposte da completare', dettaglio: `${errori.length} punti da correggere`, esito: 'errore' });
      return paginaMessaggio(settings, 'Domanda non inviata', '⚠️', '#f59e0b',
        `Controlla questi punti e riprova: <br><strong>${errori.map(esc).join('<br>')}</strong>`, 400);
    }

    // 1. Tutore (solo minorenni): recupero se già presente, altrimenti inserimento
    let tutoreId = null;
    if (minorenne) {
      const esistente = await env.DB.prepare('SELECT id FROM tutori WHERE codice_fiscale = ?').bind(cfTutore).first();
      if (esistente) {
        tutoreId = esistente.id;
      } else {
        const r = await inserisciAdattivo(env, 'tutori', { nome: nomeTutore, cognome: cognomeTutore, codice_fiscale: cfTutore, email: emailTutore, telefono: telefonoTutore, residenza_indirizzo: indirizzoTutore, indirizzo_residenza: indirizzoTutore });
        tutoreId = r.idNuovo;
      }
    }

    // 2. Socio in attesa di delibera (stato_richiesta è il campo letto dal gestionale)
    const testoExtra = riassuntoRisposte(schema, extra.dati);
    let socioId;
    let giaPresente = false;
    const socioEsistente = await env.DB.prepare('SELECT id FROM soci WHERE codice_fiscale = ?').bind(cf).first();
    if (socioEsistente) {
      socioId = socioEsistente.id;
      giaPresente = true;
    } else {
      const tipo = minorenne ? 'minore' : 'ordinario';
      // Residenza nel Libro Soci (colonna residenza_indirizzo): per un minore si usa quella del genitore/tutore
      const noteSocio = [note, minorenne && indirizzo ? `Residenza indicata dal genitore/tutore: ${indirizzo}` : '', testoExtra ? `Risposte aggiuntive: ${testoExtra}` : ''].filter(Boolean).join(' · ');
      const r = await inserisciAdattivo(env, 'soci', { tipo_socio: tipo, tipologia_socio: tipo, is_minore: minorenne ? 1 : 0, stato_richiesta: 'in_attesa', stato_ammissione: 'in_attesa', canale_domanda: 'online', nome, cognome, codice_fiscale: cf, data_nascita: dataNascita, luogo_nascita: luogoNascita, email, telefono, tutore_id: tutoreId, note_interne: noteSocio, residenza_indirizzo: indirizzo });
      socioId = r.idNuovo;
    }

    // 3. Laboratori e deleghe al ritiro non fanno parte della domanda di ammissione:
    //    si raccolgono con i moduli dei laboratori creati nel Form Builder 5.1.

    // 4. Consensi (letti da 1.2 Libro Soci e 1.4 Registro Minori)
    await salvaConsensiDaWizard(env, socioId, f);
    // Registro consensi con la versione dei documenti accettati (6.6)
    await registraConsensi(env, schema, f, { modulo: 'iscrizione', percorso, socioId, nominativo: `${nome} ${cognome}`, email });
    await notificaInvio(env, settings, { titolo: 'Domanda di ammissione a socio', imp: schema.impostazioni || {}, nominativo: `${nome} ${cognome}`, emailMittente: email, righe: [['Tipo di domanda', minorenne ? 'Socio minorenne (con genitore/tutore)' : 'Socio maggiorenne'], ['Nominativo', `${nome} ${cognome}`], ['Genitore/Tutore', minorenne ? `${nomeTutore} ${cognomeTutore}` : ''], ['Email di contatto', email], ['Telefono', telefono], ['Liberatoria foto/video', g('consenso_foto') === 'si' ? 'Sì' : (g('consenso_foto') === 'no' ? 'NO' : 'Non indicata')], ['Già presente in archivio', giaPresente ? 'Sì, stesso codice fiscale' : '']], link: new URL(request.url).origin + '/admin?view=1-1', testoRicevuta: 'La domanda di ammissione è stata ricevuta e sarà esaminata dal Consiglio Direttivo di {nome_aps}. Dopo la delibera ti contatteremo ai recapiti indicati.' });

    // 5. Risposte ai campi aggiunti dal Form Builder (registro completo, anche per domande ripetute)
    if (Object.keys(extra.dati).length) {
      try {
        await env.DB.prepare("INSERT INTO moduli_risposte (slug, versione, dati_json, nominativo, email, stato, socio_id) VALUES ('iscrizione', NULL, ?, ?, ?, 'nuova', ?)")
          .bind(JSON.stringify(extra.dati), `${nome} ${cognome}`, email, socioId).run();
      } catch (err) { await registraErrore(env, request, err, 'Risposte aggiuntive della domanda online non salvate').catch(() => {}); } // I1-quinquies: visibile nel Registro 6.4
    }

    // 6. Pacchetto I2a: link all'Area socio (mai bloccante) e riga nel Registro pubblico
    const link = await mandaLinkAreaSocio(env, settings, new URL(request.url).origin, email, { nome: minorenne ? '' : nome });
    await registraPubblico(env, request, { pagina: '/iscrizione', azione: giaPresente ? 'Domanda online ricevuta (codice fiscale già presente)' : 'Domanda online ricevuta',
      dettaglio: `pratica n. ${socioId} · ${minorenne ? 'minorenne' : 'maggiorenne'} · link Area socio ${link.ok ? (link.saltata ? 'già inviato' : 'inviato') : 'NON inviato'}`, esito: link.ok ? 'ok' : 'errore' });

    const chi = `<strong>${esc(nome)} ${esc(cognome)}</strong>`;
    const testo = giaPresente
      ? `Risulta già una domanda o un socio con il codice fiscale di ${chi}. Abbiamo aggiornato i consensi e registrato la nuova richiesta: il Consiglio Direttivo ti contatterà se servono chiarimenti.`
      : `La domanda di ammissione a socio per ${chi} è stata ricevuta e sarà esaminata dal Consiglio Direttivo di ${esc(settings.nome_aps || 'Cervelli in Affitto APS')}. Dopo la delibera ti contatteremo ai recapiti indicati (<strong>${esc(email)}</strong>).`;
    const testoFinale = imp.messaggioConferma && !giaPresente ? esc(conNomeAps(imp.messaggioConferma, settings)).replace(/\n/g, '<br>') : testo;
    const testoArea = link.ok ? `<br><br>Ti abbiamo mandato anche un'email con il link alla tua <strong>Area socio</strong>, dove seguire lo stato della domanda.` : '';
    return paginaMessaggio(settings, 'Domanda inviata con successo!', '✓', '#22c55e', testoFinale + testoArea, 200, { sottotitolo: op.sottotitolo, senzaLogo: op.senzaLogo });
  } catch (err) {
    const codice = await registraErrore(env, request, err, 'Domanda di ammissione online').catch(() => '');
    return paginaMessaggio(settings, 'Si è verificato un problema', '⚠️', '#ef4444',
      'Non è stato possibile salvare la domanda. Riprova tra qualche minuto o scrivici' + (settings.email_contatto ? ` a <strong>${esc(settings.email_contatto)}</strong>` : '') + '.' +
      `<br><span style="display:block;margin-top:1rem;font-size:.75rem;opacity:.65;">Codice da comunicare alla segreteria: ${esc(codice || '—')}</span>`, 500);
  }
}
