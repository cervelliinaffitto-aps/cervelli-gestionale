// src/shared/notifiche-email-cataloghi.js
// MOTORE EMAIL · CATALOGHI: eventi, destinatari, variabili, blocchi e testi dei template di sistema.
// I testi di sistema qui sono solo quelli di partenza: la versione in uso sta nella tabella D1 `email_template` (5.2).
// PACCHETTO R2 (01/01/2027): diviso da notifiche-email.js senza cambiare il comportamento. Si importa sempre da notifiche-email.js.

/* ============================================================
   1. CATALOGHI (letti anche da 5.1 e 5.2: non duplicarli altrove)
   ============================================================ */

export const EVENTI_EMAIL = {
  invio_ricevuto:      { nome: 'Nuovo invio di un modulo',          ambito: 'modulo',  descrizione: 'Parte quando qualcuno invia un modulo pubblico.' },
  domanda_approvata:   { nome: 'Domanda di ammissione approvata',   ambito: 'sistema', descrizione: 'Parte dalla delibera in 1.1 quando la domanda è accolta.' },
  domanda_respinta:    { nome: 'Domanda di ammissione respinta',    ambito: 'sistema', descrizione: 'Parte dalla delibera in 1.1 quando la domanda non è accolta.' },
  tessera_rinnovata:   { nome: 'Tessera rinnovata',                 ambito: 'sistema', descrizione: 'Parte da 1.5 quando una tessera viene rinnovata.' },
  tessera_in_scadenza: { nome: 'Promemoria scadenza tessera',       ambito: 'sistema', descrizione: 'Parte da 1.5 per ricordare il rinnovo.' },
  reset_password:      { nome: 'Reimpostazione password',           ambito: 'sistema', descrizione: 'Parte dalla pagina di accesso. Non scollegabile.', bloccato: true },
  invito_operatore:    { nome: 'Invito nuovo utente del gestionale', ambito: 'sistema', descrizione: 'Parte da 6.1 quando inviti un utente. Non scollegabile.', bloccato: true },
  ruolo_modificato:    { nome: 'Ruolo o permessi cambiati',         ambito: 'sistema', descrizione: 'Parte da 6.1 quando cambi il ruolo di un utente. Non scollegabile.', bloccato: true },
  // Pacchetto I2a
  accesso_area_socio:  { nome: 'Link per l\'Area socio',            ambito: 'sistema', descrizione: 'Parte dopo la domanda online e, per chi non ha ancora la password, da «Primo accesso o password dimenticata?». Non scollegabile.', bloccato: true },
  reset_area_socio:    { nome: 'Nuova password per l\'Area socio',  ambito: 'sistema', descrizione: 'Parte da «Primo accesso o password dimenticata?» quando l\'account ha già una password (I2a-bis). Non scollegabile.', bloccato: true },
  scadenza_registro:   { nome: 'Registro pubblico in scadenza',     ambito: 'sistema', descrizione: 'Avviso all\'Email Ufficiale 30 e 7 giorni prima della cancellazione. Non scollegabile.', bloccato: true }
};

export const DESTINATARI_EMAIL = {
  compilante: 'Chi ha compilato',
  tutore:     'Genitore / tutore',
  segreteria: 'Segreteria (indirizzi del modulo o email dell\'APS)',
  indirizzi:  'Indirizzi specifici'
};

export const VARIABILI_EMAIL = [
  ['nome_aps', 'Nome dell\'associazione'], ['nome', 'Nome'], ['cognome', 'Cognome'], ['nominativo', 'Nome e cognome'],
  ['email', 'Email di chi ha compilato'], ['titolo_modulo', 'Titolo del modulo'], ['data_invio', 'Data e ora dell\'invio'],
  ['riepilogo', 'Tabella con le risposte'], ['messaggio_conferma', 'Messaggio di ringraziamento scritto in 5.1'],
  ['link_gestionale', 'Link al gestionale (solo verso la segreteria)'], ['numero_tessera', 'Numero tessera'],
  ['quota', 'Importo quota'], ['metodo_pagamento', 'Metodo di pagamento'], ['data_delibera', 'Data della delibera'],
  ['scadenza_tessera', 'Scadenza tessera'], ['link', 'Link dell\'azione (es. reimpostazione password)'],
  ['motivazione', 'Motivazione della delibera di non accoglimento'], ['anno_sociale', 'Anno sociale della quota'],
  ['ruolo', 'Ruolo dell\'utente (solo email di 6.1)'], ['mansioni', 'Descrizione delle mansioni del ruolo (solo email di 6.1)'],
  ['permessi', 'Elenco delle sezioni e azioni permesse (solo email di 6.1)'],
  ['quante', 'Numero di righe (solo avviso del registro pubblico)'], ['giorni', 'Giorni alla scadenza (solo avviso del registro pubblico)'],
  ['campo:CHIAVE', 'Qualsiasi campo del modulo (sostituisci CHIAVE)']
];

// A chi è pensato un template (5.2): decide l'anteprima, l'invio di prova e quali template propone 5.1
export const PER_CHI = { pubblico: 'Chi compila / il socio', segreteria: 'Segreteria' };
export const perChiDi = (destinatario) => (destinatario === 'segreteria' || destinatario === 'indirizzi') ? 'segreteria' : 'pubblico';

// Eventi collegabili dalla scheda «Email automatiche» di 5.1.
// invio_ricevuto vale per ogni modulo; gli eventi della vita associativa compaiono nel modulo di sistema «iscrizione»
// e si salvano con ambito 'sistema' (li generano 1.1 e 1.5, non il modulo).
export const EVENTI_DA_MODULO = {
  invio_ricevuto: { destinatari: ['segreteria', 'compilante', 'indirizzi'] }
};
export const EVENTI_VITA_ASSOCIATIVA = {
  domanda_approvata:   { destinatari: ['compilante'], template: 'ammissione-approvata' },
  domanda_respinta:    { destinatari: ['compilante'], template: 'ammissione-respinta' },
  tessera_rinnovata:   { destinatari: ['compilante'], template: 'tessera-rinnovata' },
  tessera_in_scadenza: { destinatari: ['compilante'], template: 'promemoria-scadenza' }
};

// Tipi di blocco dell'editor 5.2
export const BLOCCHI_EMAIL = {
  titolo: 'Titolo', paragrafo: 'Paragrafo', riepilogo: 'Riepilogo risposte',
  pulsante: 'Pulsante', riquadro: 'Riquadro informativo', separatore: 'Separatore'
};

// Template di sistema: precaricati una volta sola (INSERT OR IGNORE), poi modificabili da 5.2 e mai sovrascritti.
// Regola GDPR: nessun nominativo nell'oggetto (potrebbe essere un minore).
export const TEMPLATE_SISTEMA = {
  'avviso-segreteria-generico': {
    nome: 'Avviso alla segreteria (generico)', categoria: 'sistema',
    oggetto: '📥 Nuovo invio – {{titolo_modulo}}',
    blocchi: [
      { t: 'titolo', testo: '📥 Nuovo invio: {{titolo_modulo}}' },
      { t: 'paragrafo', testo: 'Ricevuto il {{data_invio}}.' },
      { t: 'riepilogo' },
      { t: 'pulsante', testo: 'Apri nel gestionale', url: '{{link_gestionale}}' }
    ]
  },
  'ricevuta-generica': {
    nome: 'Ricevuta a chi compila (generica)', categoria: 'sistema',
    oggetto: 'Abbiamo ricevuto la tua richiesta – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '✓ {{titolo_modulo}}' },
      { t: 'paragrafo', testo: '{{messaggio_conferma}}' },
      { t: 'paragrafo', testo: 'Riepilogo di quanto ci hai inviato:' },
      { t: 'riepilogo' }
    ]
  },
  'ricevuta-domanda-socio': {
    nome: 'Ricevuta domanda di ammissione', categoria: 'soci',
    oggetto: 'Domanda di ammissione ricevuta – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '✓ Domanda di ammissione ricevuta' },
      { t: 'paragrafo', testo: 'La domanda di ammissione è stata ricevuta e sarà esaminata dal Consiglio Direttivo di {{nome_aps}}. Dopo la delibera ti contatteremo ai recapiti indicati.' },
      { t: 'paragrafo', testo: 'Riepilogo di quanto ci hai inviato:' },
      { t: 'riepilogo' }
    ]
  },
  'ammissione-approvata': {
    nome: 'Ammissione approvata', categoria: 'soci',
    oggetto: 'Benvenuto in {{nome_aps}}!',
    blocchi: [
      { t: 'titolo', testo: '🎭 Benvenuto in {{nome_aps}}!' },
      { t: 'paragrafo', testo: 'Il Consiglio Direttivo ha accolto la domanda di ammissione di {{nominativo}} con delibera del {{data_delibera}}.' },
      { t: 'riquadro', tono: 'ok', testo: 'Numero tessera: {{numero_tessera}} · Quota: {{quota}} ({{metodo_pagamento}}) · Valida fino al {{scadenza_tessera}}' }
    ]
  },
  'ammissione-respinta': {
    nome: 'Ammissione non accolta', categoria: 'soci',
    oggetto: 'Esito della domanda di ammissione – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: 'Esito della domanda di ammissione' },
      { t: 'paragrafo', testo: 'Ti informiamo che il Consiglio Direttivo, nella seduta del {{data_delibera}}, non ha accolto la domanda di ammissione di {{nominativo}}.' },
      { t: 'riquadro', tono: 'attenzione', testo: 'Motivazione: {{motivazione}}' },
      { t: 'paragrafo', testo: 'Ai sensi dello Statuto e dell\'art. 23 del D.Lgs. 117/2017 puoi chiedere che sull\'istanza si pronunci l\'Assemblea, entro 60 giorni da questa comunicazione.' }
    ]
  },
  'tessera-rinnovata': {
    nome: 'Tessera rinnovata', categoria: 'soci',
    oggetto: 'Tessera rinnovata – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '🪪 Tessera rinnovata' },
      { t: 'paragrafo', testo: 'Grazie! La tessera di {{nominativo}} è stata rinnovata.' },
      { t: 'riquadro', tono: 'ok', testo: 'Numero tessera: {{numero_tessera}} · Quota: {{quota}} ({{metodo_pagamento}}) · Valida fino al {{scadenza_tessera}}' }
    ]
  },
  'promemoria-scadenza': {
    nome: 'Promemoria rinnovo tessera', categoria: 'soci',
    oggetto: 'Promemoria quota associativa {{anno_sociale}} – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '⏳ Promemoria rinnovo tessera {{anno_sociale}}' },
      { t: 'paragrafo', testo: 'Ti ricordiamo che la quota associativa {{anno_sociale}} di {{nominativo}} (tessera n. {{numero_tessera}}) risulta ancora da versare.' },
      { t: 'paragrafo', testo: 'Puoi versarla in contanti al prossimo incontro oppure con bonifico. Se hai già provveduto, ignora pure questo messaggio. Grazie!' }
    ]
  },
  'invito-operatore': {
    nome: 'Invito nuovo utente del gestionale', categoria: 'sistema',
    oggetto: 'Il tuo accesso al gestionale – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '🎭 Benvenuto nel gestionale di {{nome_aps}}' },
      { t: 'paragrafo', testo: 'Ciao {{nome}}, ti è stato creato un account con il ruolo «{{ruolo}}».' },
      { t: 'paragrafo', testo: 'Le tue mansioni: {{mansioni}}' },
      { t: 'riquadro', tono: 'info', testo: 'Cosa puoi fare nel gestionale:\n{{permessi}}' },
      { t: 'paragrafo', testo: 'Il tuo nome utente è questo indirizzo email: {{email}}. Per entrare scegli ora la tua password personale.' },
      { t: 'pulsante', testo: 'Scegli la tua password', url: '{{link}}' },
      { t: 'riquadro', tono: 'attenzione', testo: 'Il link vale 48 ore e si può usare una sola volta. Se è scaduto, chiedi un nuovo invito alla segreteria.' },
      // Pacchetto I1-ter (decisione del Presidente 29/12/2026): una sola riga, la legenda completa è nel gestionale
      { t: 'paragrafo', testo: 'Nel gestionale i colori di contatori ed etichette hanno sempre lo stesso significato: in ogni pagina l\'icona 🎨 in alto a destra ne mostra la legenda.' }
    ]
  },
  'ruolo-modificato': {
    nome: 'Ruolo o permessi cambiati', categoria: 'sistema',
    oggetto: 'I tuoi permessi nel gestionale sono cambiati – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '🔐 I tuoi permessi sono cambiati' },
      { t: 'paragrafo', testo: 'Ciao {{nome}}, il tuo ruolo nel gestionale di {{nome_aps}} ora è «{{ruolo}}».' },
      { t: 'paragrafo', testo: 'Le tue mansioni: {{mansioni}}' },
      { t: 'riquadro', tono: 'info', testo: 'Cosa puoi fare da adesso:\n{{permessi}}' },
      { t: 'pulsante', testo: 'Apri il gestionale', url: '{{link}}' }
    ]
  },
  'reset-password': {
    nome: 'Reimpostazione password', categoria: 'sistema',
    oggetto: 'Reimposta la password – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '🔑 Reimposta la password' },
      { t: 'paragrafo', testo: 'Ciao {{nome}}, abbiamo ricevuto una richiesta di reimpostazione della password del gestionale.' },
      { t: 'pulsante', testo: 'Scegli una nuova password', url: '{{link}}' },
      { t: 'riquadro', tono: 'attenzione', testo: 'Il link vale 30 minuti e si può usare una sola volta. Se non sei stato tu, ignora questa email: la password resta invariata.' }
    ]
  },
  // Pacchetto I2a: Area socio e registro pubblico
  'accesso-area-socio': {
    nome: 'Link per l\'Area socio', categoria: 'soci',
    oggetto: 'La tua Area socio – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '🎭 La tua Area socio' },
      { t: 'paragrafo', testo: 'Nell\'Area socio di {{nome_aps}} puoi seguire lo stato della domanda di ammissione e, dopo la delibera, la tessera.' },
      { t: 'pulsante', testo: 'Apri l\'Area socio', url: '{{link}}' },
      { t: 'riquadro', tono: 'info', testo: 'Il tuo nome utente è questo indirizzo email: {{email}}. Al primo accesso il pulsante ti chiede di scegliere una password: il link vale 7 giorni e si usa una volta sola. Se hai già la password, ti porta alla pagina di accesso.' },
      { t: 'paragrafo', testo: 'Se non hai fatto tu questa richiesta, ignora questa email.' }
    ]
  },
  // Pacchetto I2a-bis: email propria per il cambio password (prima partiva «La tua Area socio» anche per il reset)
  'reset-area-socio': { nome: 'Nuova password per l\'Area socio', categoria: 'soci', oggetto: 'Nuova password per l\'Area socio – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '🔑 Nuova password per l\'Area socio' },
      { t: 'paragrafo', testo: 'Abbiamo ricevuto una richiesta di nuova password per l\'Area socio di {{nome_aps}}, per l\'account {{email}}.' },
      { t: 'pulsante', testo: 'Scegli una nuova password', url: '{{link}}' },
      { t: 'riquadro', tono: 'attenzione', testo: 'Il link vale 30 minuti e si può usare una sola volta. Se non l\'hai chiesto tu, ignora questa email: la password attuale resta valida.' }
    ] },
  'scadenza-registro-pubblico': {
    nome: 'Registro pubblico in scadenza', categoria: 'sistema',
    oggetto: '🧾 Registro pubblico: righe in scadenza – {{nome_aps}}',
    blocchi: [
      { t: 'titolo', testo: '🧾 Registro pubblico in scadenza' },
      { t: 'paragrafo', testo: 'Nel Registro 6.4 ci sono {{quante}} righe del sito pubblico e dell\'Area socio che compiono 12 mesi entro {{giorni}} giorni e non sono ancora state scaricate.' },
      { t: 'paragrafo', testo: 'Scarica il CSV del registro pubblico: dopo il download, alla scadenza, le righe si cancellano. Senza download si cancellano comunque 30 giorni dopo la scadenza.' },
      { t: 'pulsante', testo: 'Apri il Registro 6.4', url: '{{link}}' }
    ]
  }
};
