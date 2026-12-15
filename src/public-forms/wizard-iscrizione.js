// src/public-forms/wizard-iscrizione.js
// Modulo pubblico Domanda di ammissione a socio (Sezione P.3 Bibbia).
// Testi, campi e ordine dei passi arrivano dal Form Builder 5.1 (modulo di sistema "iscrizione").
// Percorso Maggiorenne (domanda firmata dal socio) o Minorenne (domanda firmata da chi esercita la responsabilità genitoriale).
// I campi aggiunti dal Form Builder vengono salvati nel registro risposte e riportati nelle note interne del socio.
import { salvaConsensiDaWizard } from '../area1-soci/1-4-registro-minori.js';
import { caricaSchemaModulo } from '../area5-builder/5-1-form-builder.js';
import { esc, conNomeAps, paginaMessaggio, renderFormSchema, leggiRisposte, riassuntoRisposte, opzioniPagina, moduloChiuso } from './modulo-pubblico.js';
import { notificaInvio } from '../shared/notifiche-email.js';
import { conDocumenti, registraConsensi } from '../area6-sistema/6-6-dati-legali.js';

const SOTTOTITOLO = 'Domanda di ammissione a socio';

function etaDa(dataIso) {
  if (!dataIso) return null;
  const n = new Date(dataIso);
  if (isNaN(n)) return null;
  const oggi = new Date();
  let e = oggi.getFullYear() - n.getFullYear();
  const m = oggi.getMonth() - n.getMonth();
  if (m < 0 || (m === 0 && oggi.getDate() < n.getDate())) e--;
  return e;
}

export async function renderWizardIscrizione(env, settings = {}) {
  const schema = await conDocumenti(env, (await caricaSchemaModulo(env, 'iscrizione')).schema, 'iscrizione'); // documenti legali in vigore (6.6)
  const imp = schema.impostazioni || {};
  const op = opzioniPagina(imp, { settings, sottotitolo: SOTTOTITOLO, testoInvio: 'Invia Domanda Ufficiale' });
  const chiuso = moduloChiuso(settings, imp, op);
  if (chiuso) return chiuso;
  return renderFormSchema(schema, settings, { ...op, action: '/iscrizione', titoloPagina: 'Iscrizione' });
}

// Inserimento "a prova di schema": scrive solo nelle colonne che esistono davvero nella tabella D1.
// Le colonne NOT NULL senza valore predefinito che il modulo non compila ricevono un valore vuoto,
// così un campo tolto dal Form Builder non blocca più l'invio della domanda.
async function inserisciAdattivo(env, tabella, valori) {
  const info = await env.DB.prepare(`PRAGMA table_info(${tabella})`).all();
  const elenco = info.results || [];
  const colonne = new Set(elenco.map(c => c.name));
  valori = { ...valori };
  elenco.forEach(c => {
    if (c.notnull && !c.pk && c.dflt_value === null && (valori[c.name] === undefined || valori[c.name] === null)) {
      valori[c.name] = /INT|REAL|NUM/i.test(c.type || '') ? 0 : '';
    }
  });
  const chiavi = Object.keys(valori).filter(k => colonne.has(k) && valori[k] !== undefined);
  if (!chiavi.length) throw new Error(`Tabella ${tabella} non trovata o senza colonne compatibili`);
  // Chiave primaria TEXT senza valore (soci.id, tutori.id): D1 la lascerebbe NULL, rompendo i collegamenti.
  // Si assegna il prossimo numero libero, scritto come testo ('12'), compatibile con consensi_minori.socio_id.
  const pk = elenco.find(c => c.pk === 1);
  if (pk && !/INT/i.test(pk.type || '') && (valori[pk.name] === undefined || valori[pk.name] === null || valori[pk.name] === '')) {
    const m = await env.DB.prepare(`SELECT COALESCE(MAX(CAST(${pk.name} AS INTEGER)), 0) AS a, COALESCE(MAX(rowid), 0) AS b FROM ${tabella}`).first();
    valori[pk.name] = String(Math.max(Number(m.a) || 0, Number(m.b) || 0) + 1);
    if (!chiavi.includes(pk.name)) chiavi.push(pk.name);
  }
  const r = await env.DB.prepare(`INSERT INTO ${tabella} (${chiavi.join(', ')}) VALUES (${chiavi.map(() => '?').join(', ')})`).bind(...chiavi.map(k => valori[k])).run();
  r.idNuovo = pk ? valori[pk.name] ?? r.meta.last_row_id : r.meta.last_row_id;
  return r;
}

// Elaborazione POST sul database Cloudflare D1
export async function handleIscrizionePost(request, env, settings = {}) {
  try {
    const f = await request.formData();
    const g = (k) => (f.get(k) || '').toString().trim();
    if (g('sito_web')) {
      return paginaMessaggio(settings, 'Domanda inviata con successo!', '✓', '#22c55e', 'La domanda è stata ricevuta.');
    }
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
      const r = await inserisciAdattivo(env, 'soci', { tipo_socio: tipo, tipologia_socio: tipo, is_minore: minorenne ? 1 : 0, stato_richiesta: 'in_attesa', stato_ammissione: 'in_attesa', nome, cognome, codice_fiscale: cf, data_nascita: dataNascita, luogo_nascita: luogoNascita, email, telefono, tutore_id: tutoreId, note_interne: noteSocio, residenza_indirizzo: indirizzo });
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
      } catch (err) { console.error('Risposte aggiuntive non salvate:', err); }
    }

    const chi = `<strong>${esc(nome)} ${esc(cognome)}</strong>`;
    const testo = giaPresente
      ? `Risulta già una domanda o un socio con il codice fiscale di ${chi}. Abbiamo aggiornato i consensi e registrato la nuova richiesta: il Consiglio Direttivo ti contatterà se servono chiarimenti.`
      : `La domanda di ammissione a socio per ${chi} è stata ricevuta e sarà esaminata dal Consiglio Direttivo di ${esc(settings.nome_aps || 'Cervelli in Affitto APS')}. Dopo la delibera ti contatteremo ai recapiti indicati (<strong>${esc(email)}</strong>).`;
    const testoFinale = imp.messaggioConferma && !giaPresente ? esc(conNomeAps(imp.messaggioConferma, settings)).replace(/\n/g, '<br>') : testo;
    return paginaMessaggio(settings, 'Domanda inviata con successo!', '✓', '#22c55e', testoFinale, 200, { sottotitolo: op.sottotitolo, senzaLogo: op.senzaLogo });
  } catch (err) {
    console.error('Errore iscrizione pubblica:', err);
    return paginaMessaggio(settings, 'Si è verificato un problema', '⚠️', '#ef4444',
      'Non è stato possibile salvare la domanda. Riprova tra qualche minuto o scrivici' + (settings.email_contatto ? ` a <strong>${esc(settings.email_contatto)}</strong>` : '') + '.' +
      `<br><span style="display:block;margin-top:1rem;font-size:.75rem;opacity:.65;">Codice tecnico per la segreteria: ${esc(String((err && err.message) || err).slice(0, 220))}</span>`, 500);
  }
}
