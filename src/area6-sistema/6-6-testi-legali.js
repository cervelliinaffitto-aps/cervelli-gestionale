// src/area6-sistema/6-6-testi-legali.js
// BOZZE INIZIALI dei documenti legali (Sezione 6.6). Vengono copiate in D1 come «bozza» SOLO la prima volta
// che si apre la 6.6: da lì in poi si modificano dal gestionale e questo file non viene più letto.
// Sono bozze tecnicamente aderenti a ciò che il gestionale fa davvero (dicembre 2026):
// PRIMA DI PUBBLICARLE vanno completate con i dati mancanti e fatte rileggere da un consulente privacy/legale.
//
// Scrittura: riga vuota = nuovo paragrafo · "# " titolo · "## " sottotitolo · "- " elenco · **grassetto**
// Variabili sostituite al momento della pubblicazione (scheda «Dati del titolare»):
// {{nome_aps}} {{codice_fiscale_aps}} {{sede_legale}} {{email_privacy}} {{pec}} {{dominio}} {{email_contatto}}

export const TESTO_PRIVACY = `Questa informativa spiega come **{{nome_aps}}** tratta i dati personali di chi chiede di diventare socio, dei soci, dei minori iscritti e dei loro genitori o tutori, e di chi compila i moduli online dell'associazione (iscrizioni a corsi, laboratori, eventi e altre richieste). È resa ai sensi degli articoli 13 e 14 del Regolamento (UE) 2016/679 («GDPR») e del D.Lgs. 196/2003 («Codice privacy»).

# 1. Titolare del trattamento
**{{nome_aps}}**, Associazione di Promozione Sociale, con sede legale in {{sede_legale}}, codice fiscale {{codice_fiscale_aps}}.
Per ogni questione sulla privacy puoi scrivere a **{{email_privacy}}** (PEC: {{pec}}).
L'associazione non ha nominato un Responsabile della protezione dei dati (DPO), perché non rientra nei casi in cui è obbligatorio.

# 2. Quali dati trattiamo
- Dati anagrafici e di contatto: nome, cognome, luogo e data di nascita, codice fiscale, residenza, email, telefono.
- Per i soci minorenni: i dati del minore e quelli del genitore o tutore che presenta la domanda.
- Dati associativi: numero di tessera, data e numero del verbale di delibera, quote versate, metodo di pagamento, tesseramento UILT.
- Le scelte sui consensi (per esempio la liberatoria foto e video), con data e versione del documento accettato.
- Le risposte ai moduli online, solo per i campi presenti in ciascun modulo.
- Fotografie e riprese video durante laboratori, saggi e spettacoli, **solo se hai dato il consenso**.
- Dati tecnici strettamente necessari al funzionamento e alla sicurezza del sito (per esempio l'indirizzo IP, trattato dal fornitore dell'infrastruttura per proteggere il sito da abusi).

Non chiediamo dati relativi alla salute. Se in futuro un'attività lo richiedesse (per esempio allergie per un evento con cena, o un certificato medico), il modulo lo dirà chiaramente e quei dati saranno trattati solo con il tuo consenso esplicito e solo per quell'attività.

# 3. Perché li trattiamo e su quale base giuridica
- **Esame della domanda di ammissione e gestione del rapporto associativo** (Libro Soci, tessera, quote, convocazioni, comunicazioni dell'associazione): esecuzione del rapporto associativo regolato dallo Statuto (art. 6, par. 1, lett. b GDPR).
- **Tesseramento UILT e copertura assicurativa** delle attività: esecuzione del rapporto associativo e obblighi derivanti dall'affiliazione (art. 6, par. 1, lett. b e c).
- **Adempimenti di legge**: tenuta dei libri sociali, obblighi contabili e fiscali, adempimenti del Codice del Terzo Settore (D.Lgs. 117/2017) e del RUNTS (art. 6, par. 1, lett. c).
- **Iscrizioni a corsi, laboratori ed eventi** e risposte alle richieste inviate con i moduli online: esecuzione di quanto richiesto (art. 6, par. 1, lett. b).
- **Foto e riprese video** per documentare e promuovere le attività dell'associazione: consenso, facoltativo e revocabile (art. 6, par. 1, lett. a).
- **Sicurezza del sito e prevenzione di abusi**: legittimo interesse dell'associazione (art. 6, par. 1, lett. f).

# 4. È obbligatorio fornire i dati?
I dati richiesti come obbligatori nei moduli sono necessari: senza di essi non è possibile esaminare la domanda di ammissione, iscriverti a un'attività o rispondere alla tua richiesta. Il consenso a foto e riprese video è **facoltativo**: se lo neghi, la tua domanda viene esaminata comunque, senza alcuna conseguenza.

# 5. Minori
Per i minorenni la domanda e i consensi sono espressi dal genitore o tutore che esercita la responsabilità genitoriale, il quale dichiara di agire anche con il consenso dell'altro genitore, ove previsto. I dati dei minori sono trattati con particolare attenzione e solo per le finalità indicate.

# 6. Chi può vedere i dati
- I componenti del Consiglio Direttivo e le persone (soci, volontari, collaboratori) autorizzate e istruite dall'associazione, ciascuna solo per i dati necessari al proprio compito.
- La UILT (Unione Italiana Libero Teatro) e la compagnia assicurativa da essa indicata, per il tesseramento e la copertura assicurativa.
- Consulenti dell'associazione (per esempio per la contabilità), vincolati alla riservatezza.
- I fornitori dei servizi tecnici, nominati responsabili del trattamento (art. 28 GDPR): **Cloudflare** (ospitalità del sito e del gestionale, database e archivio dei file; l'archivio dei file è collocato nell'Unione Europea), **Resend** (invio delle email automatiche) e il fornitore della casella di posta dell'associazione.
- Autorità ed enti pubblici, solo quando previsto dalla legge.

I dati non vengono venduti né usati per pubblicità o profilazione.

# 7. Trasferimenti fuori dall'Unione Europea
Cloudflare, Inc. e Resend, Inc. hanno sede negli Stati Uniti: alcuni dati possono quindi essere trattati fuori dall'UE. Il trasferimento avviene con le garanzie previste dal GDPR: decisione di adeguatezza «EU-U.S. Data Privacy Framework» per le società certificate e/o clausole contrattuali standard approvate dalla Commissione europea. Puoi chiederci una copia delle garanzie scrivendo a {{email_privacy}}.

# 8. Per quanto tempo conserviamo i dati
- **Libro Soci e libri sociali**: per tutto il tempo previsto dalla legge per i libri obbligatori dell'associazione; i dati di chi non è più socio restano nelle pagine storiche del registro.
- **Documenti contabili** (quote, ricevute, incassi): 10 anni (art. 2220 Codice civile).
- **Domande non accolte**: fino a 2 anni dalla delibera, salvo contestazioni in corso.
- **Risposte ai moduli di corsi ed eventi**: fino a 2 anni dalla fine dell'attività, salvo obblighi contabili.
- **Registro dei consensi**: per tutto il tempo in cui il trattamento a cui si riferiscono è in corso e per i 10 anni successivi, per poter dimostrare il consenso.
- **Foto e video**: fino alla revoca del consenso; il materiale già pubblicato prima della revoca può restare negli archivi storici dell'associazione, senza nuovi utilizzi.

# 9. I tuoi diritti
Puoi chiedere in qualsiasi momento di accedere ai tuoi dati, di correggerli, di cancellarli quando non devono più essere conservati, di limitarne il trattamento, di riceverli in un formato leggibile (portabilità) e di opporti ai trattamenti basati sul legittimo interesse (articoli 15–22 GDPR). Puoi **revocare un consenso** quando vuoi, senza che questo tolga valore a quanto fatto prima della revoca.
Scrivi a **{{email_privacy}}**: risponderemo entro 30 giorni.
Se ritieni che il trattamento non sia corretto, puoi presentare reclamo al **Garante per la protezione dei dati personali** (www.garanteprivacy.it).

# 10. Decisioni automatizzate
Non prendiamo decisioni basate unicamente su trattamenti automatizzati: l'ammissione dei soci è sempre deliberata dal Consiglio Direttivo.

# 11. Modifiche a questa informativa
Ogni modifica viene pubblicata come nuova versione su questa pagina, con la sua data. Le versioni precedenti restano consultabili.`;

export const TESTO_COOKIE = `Questa pagina spiega quali cookie e quali strumenti simili usano il sito e i moduli online di **{{nome_aps}}** ({{dominio}}).

# In breve
Usiamo **solo cookie tecnici** e la memoria del browser, indispensabili per far funzionare il sito o per ricordare le preferenze che scegli tu. **Non usiamo cookie di profilazione, di statistica o pubblicitari**, e non incorporiamo contenuti di terzi (social, mappe, video, font esterni): caratteri e immagini sono serviti direttamente dal nostro dominio.
Per questo, secondo l'art. 122 del Codice privacy e le Linee guida del Garante del 10 giugno 2021, **non serve il tuo consenso** e non mostriamo alcun banner.

# Cookie tecnici
- **gestionale_tema**: ricorda se hai scelto il tema chiaro o scuro. Dura 1 anno. Nostro (prima parte).
- **cervelli_admin_session**: tiene collegato il personale autorizzato al gestionale. Si crea solo dopo l'accesso con le proprie credenziali, non è leggibile da script e dura al massimo 7 giorni o fino all'uscita. Nostro (prima parte). Chi compila un modulo pubblico non lo riceve.
- Il fornitore dell'infrastruttura (Cloudflare) può impostare cookie tecnici di sicurezza (per esempio **__cf_bm**) per distinguere le persone dai programmi automatici e proteggere il sito. Durano al massimo 30 minuti e non servono a profilare.

# Memoria del browser (localStorage e sessionStorage)
- **gestionale_theme** e **gestionale_testo**: ricordano tema e dimensione del testo scelti con i pulsanti ☀️/🌙 e A− A A+. Restano sul tuo dispositivo e non vengono inviati a noi.
- **bozza:…**: conserva temporaneamente le risposte di un modulo che stai compilando, così non le perdi se torni indietro dopo un errore. Si cancella da sola all'invio riuscito o quando chiudi la scheda.

# Come cancellarli
Puoi cancellare cookie e dati dei siti dalle impostazioni del tuo browser. Il sito continuerà a funzionare: perderai solo le preferenze di tema e dimensione del testo.

# Contatti
Per domande scrivi a {{email_privacy}}. Il trattamento dei dati personali è descritto nell'**Informativa privacy** (/privacy).

# Modifiche
Se un giorno aggiungessimo strumenti che richiedono il consenso (per esempio statistiche di terzi), aggiorneremo questa pagina con una nuova versione e chiederemo il consenso prima di attivarli.`;

export const TESTO_FOTO = `Con questa liberatoria **{{nome_aps}}** chiede l'autorizzazione a riprendere e usare fotografie e video in cui compare la persona iscritta (il socio o, per i minorenni, il minore) durante laboratori, prove, saggi, spettacoli ed eventi dell'associazione.

# Per cosa usiamo le immagini
- Documentare la vita e le attività dell'associazione (archivio storico, relazioni di attività, rendicontazioni di progetti).
- Promuovere le attività: sito, pagine social ufficiali, locandine, programmi di sala, comunicati stampa.

Le immagini sono usate solo per scopi **istituzionali e promozionali dell'associazione**, mai a fini commerciali e mai in contesti che possano ledere la dignità o il decoro della persona (art. 10 Codice civile; artt. 96 e 97 L. 633/1941). L'uso è gratuito.

# Il consenso è facoltativo
Puoi rispondere **Sì** oppure **No**. Se rispondi No, la partecipazione alle attività e la domanda di ammissione non cambiano in alcun modo: cercheremo di non riprenderti e, se compari in una ripresa di gruppo, non pubblicheremo l'immagine o renderemo la persona non riconoscibile.

# Minori
Per i minorenni la scelta è espressa dal genitore o tutore che esercita la responsabilità genitoriale, che dichiara di agire anche con il consenso dell'altro genitore, ove previsto. Per i minori evitiamo di pubblicare insieme all'immagine il nome e il cognome.

# Revoca
Puoi revocare il consenso in qualsiasi momento scrivendo a **{{email_privacy}}**. Dalla revoca non faremo nuovi utilizzi delle immagini; il materiale già pubblicato o stampato prima della revoca non potrà sempre essere ritirato (per esempio locandine già distribuite).

Il trattamento dei dati è descritto nell'**Informativa privacy** (/privacy).`;

export const TESTO_STATUTO = `Lo Statuto sociale di **{{nome_aps}}** è il documento che regola la vita dell'associazione: scopi, diritti e doveri dei soci, organi sociali e funzionamento.

Il testo ufficiale è disponibile nel documento PDF allegato a questa pagina.`;
