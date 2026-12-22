Registro di Bordo & Avanzamento Sviluppo
Gestionale Integrato — "Cervelli in Affitto APS" (cervellinaffitto-aps.it)
Riferimento Ufficiale: Bibbia di Progetto v2.4 (Master Architecture)
Titolare del Progetto: Giacomo Garofani (Presidente / Super Admin)
Infrastruttura: Cloudflare Workers + Database D1 (cervelli-gestionale-db) + DNS Cloudflare
Dominio Pubblico: cervellinaffitto-aps.it
Dominio Gestionale: gestionale.cervelliinaffitto-aps.it
Email Super Admin: garofanigiacomo@hotmail.it

1. REGOLE ARCHITETTURALI CONGELATE
Bibbia v2.4 vincolante: Ogni schermata, etichetta e flusso deve rispettare la mappa definita.
Modularità e leggerezza: Ogni sezione vive nel proprio file (100–250 righe). src/index.js agisce esclusivamente come router e controllore di sessione.
Autonomia senza codice: Nessuna modifica a colori, testi o logo deve richiedere la modifica del codice sorgente una volta a regime; le impostazioni risiedono nella tabella D1 impostazioni_gestionale.
Flusso Associativo Statutario: Domanda di Ammissione $\rightarrow$ Delibera Consiglio Direttivo (data e verbale) $\rightarrow$ Assegnazione N. Tessera APS $\rightarrow$ Quota Sociale $\rightarrow$ Tesseramento UILT.
Separazione Fiscale: La Quota Sociale APS e il Tesseramento UILT sono registrati nel Libro Soci; le rette dei corsi e i biglietti teatrali appartengono a contabilità separate.
2. MAPPA AD ALBERO DEL REPOSITORY
cervelli-gestionale/
├── README.md
├── REGISTRO_AVANZAMENTO.md            <-- Questo file (Storico e decisioni)
├── wrangler.toml
└── src/
    ├── index.js                       <-- Router centrale leggero
    ├── sidebar.js                     <-- Shell di navigazione a fisarmonica
    ├── placeholder.js                 <-- Modulo di cortesia per sezioni in sviluppo
    ├── public-forms/
    │   └── wizard-iscrizione.js       <-- Modulo pubblico iscrizione corsi/minori
    ├── area1-soci/                    <-- BLU (#1E40AF)
    │   ├── 1-1-domande.js             <-- Esame e delibera domande soci
    │   └── [1-2 ... 1-5 in arrivo]
    ├── area2-corsi/                   <-- VERDE (#15803D)
    ├── area3-eventi/                  <-- AMARANTO (#881337)
    ├── area4-builder/                 <-- VIOLA (#6B21A8)
    │   └── 4-3-builder-tessera.js     <-- Builder Tessera APS (in arrivo)
    └── area5-sistema/                 <-- ARDESIA (#334155)
        └── 5-2-aspetto-brand.js       <-- Aspetto, Colori, Icone & Regolazione Logo

---
## 22/12/2026 · 6.1 Utenti & Permessi + 6.4 Registro attività
- **6.1** (`src/area6-sistema/6-1-utenti-permessi.js`): utenti con ruolo, stato (attivo/sospeso/invito in attesa), avatar (iniziali colorate o foto su R2), ultimo accesso e scheda socio collegata (facoltativa). Invito via email con link di primo accesso valido 48 ore. Ruoli liberi con matrice a 3 livelli (macroarea → pagina → Visualizza, Crea/Modifica, Elimina, Esporta, Cassa). Ruoli di partenza: Direttivo, Segreteria, Tesoreria, Docente, Botteghino (modificabili ed eliminabili, non si ricreano).
- **Super Admin:** sempre tutti i permessi; solo un Super Admin crea/modifica/toglie un Super Admin; il gestionale impedisce di togliere l'ultimo attivo.
- **Punto unico di controllo** (`src/shared/sicurezza-accessi.js` + `index.js`): ogni operazione verifica il permesso del ruolo; menu, HUB e dashboard mostrano solo le sezioni permesse. L'elenco delle pagine viene dal menu (`elencoMacroAree` in `sidebar.js`): le pagine nuove compaiono da sole nella matrice.
- **Sicurezza accessi:** sale individuale per ogni password (conversione automatica al primo accesso, nessuno cambia password); blocco 15 minuti dopo 5 tentativi; messaggio unico «Email o password non corretti»; uscita che chiude davvero la sessione.
- **6.4** (`src/area6-sistema/6-4-registro-attivita.js`): registro di accessi e operazioni (data, operatore, ruolo, IP, area, azione, riferimento, esito) con filtri ed esportazione CSV `;`. Nessuna cancellazione; IP oscurati dopo 24 mesi.
- **Chi è online:** avatar nell'intestazione (attività registrata al massimo una volta al minuto).
- **Email (5.2):** nuovi template di sistema «Invito nuovo utente del gestionale» e «Ruolo o permessi cambiati» con variabili `{{ruolo}}`, `{{mansioni}}`, `{{permessi}}`. Il reset password ora usa il template «Reimpostazione password» di 5.2.
- **D1:** colonne nuove in `utenti_gestionale`, tabelle `ruoli_operatori` e `registro_attivita` create in automatico. `reset_password_token` ricreata con `utente_id INTEGER` e colonna `tipo` (conteneva solo codici temporanei).
- Fondamenta per la P.7 (Area riservata socio): un solo account per persona, collegamento utente ↔ socio. Permessi per singolo corso: da progettare con l'Area 2.

## 15/12/2026 · Messa a norma (parte 1) — Font e libreria media su R2
- Attivato Cloudflare R2: bucket `cervelli-media`, giurisdizione UE, accesso pubblico disabilitato, avviso spesa 1 $. Binding `MEDIA` in `wrangler.jsonc`.
- Nuovo `src/shared/font-media.js`: font e loghi serviti dal nostro dominio (`/media/...`); rimosso Google Fonts. Il browser dei visitatori non contatta servizi esterni.
- 6.2: scheda «Caratteri (font)» (titoli/testo, separati per gestionale e pagine pubbliche) con 11 font OFL + caricamento nuovi `.woff2`; pulsante «Carica logo» per tema (PNG consigliato per le email).
- Regola congelata: nessuna risorsa (font, immagini, locandine) da Google Drive o CDN esterni nelle pagine; tutto passa da R2.
- Prossimo: Messa a norma parte 2 (Cookie Policy + informativa privacy versionate, Area 6).

## 13/12/2026 · Pacchetto C — Domanda non accolta + promemoria quota
- **1.1:** pulsante «Non accogliere» nel fascicolo (data, verbale, motivazione obbligatoria, art. 23 c. 2 D.Lgs. 117/2017). Stato `respinto`, colonna `soci.motivazione_rigetto` creata alla prima necessità. Elenco «Domande non accolte» in fondo a 1.1 con «Riapri domanda» (torna `in_attesa`).
- **Email:** eventi `domanda_respinta` e `tessera_in_scadenza` collegabili da 5.1 (modulo «iscrizione» → Email automatiche). Nuove variabili `{{motivazione}}` e `{{anno_sociale}}`. I template di sistema «Ammissione non accolta» e «Promemoria rinnovo tessera» si aggiornano solo se mai modificati in 5.2.
- **1.5:** i promemoria email partono da Resend (un'email per socio, al tutore per i minori), non più dal programma di posta. Invio a tutti: salta chi ha ricevuto un promemoria negli ultimi 7 giorni, massimo 40 per volta. WhatsApp e «Copia testo» invariati.
- **DNS Resend:** CNAME `send` e `rsend` aggiunti in Cloudflare (Solo DNS); DKIM e DMARC presenti.