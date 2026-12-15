# Registro di Bordo & Avanzamento Sviluppo
## Gestionale Integrato — "Cervelli in Affitto APS" (cervellinaffitto-aps.it)

**Riferimento Ufficiale:** Bibbia di Progetto v2.4 (Master Architecture)  
**Titolare del Progetto:** Giacomo Garofani (Presidente / Super Admin)  
**Infrastruttura:** Cloudflare Workers + Database D1 (`cervelli-gestionale-db`) + DNS Cloudflare  
**Dominio Pubblico:** `cervellinaffitto-aps.it`  
**Dominio Gestionale:** `gestionale.cervelliinaffitto-aps.it`  
**Email Super Admin:** `garofanigiacomo@hotmail.it`  

---

## 1. REGOLE ARCHITETTURALI CONGELATE
1. **Bibbia v2.4 vincolante:** Ogni schermata, etichetta e flusso deve rispettare la mappa definita.
2. **Modularità e leggerezza:** Ogni sezione vive nel proprio file (100–250 righe). `src/index.js` agisce esclusivamente come router e controllore di sessione.
3. **Autonomia senza codice:** Nessuna modifica a colori, testi o logo deve richiedere la modifica del codice sorgente una volta a regime; le impostazioni risiedono nella tabella D1 `impostazioni_gestionale`.
4. **Flusso Associativo Statutario:** Domanda di Ammissione $\rightarrow$ Delibera Consiglio Direttivo (data e verbale) $\rightarrow$ Assegnazione N. Tessera APS $\rightarrow$ Quota Sociale $\rightarrow$ Tesseramento UILT.
5. **Separazione Fiscale:** La Quota Sociale APS e il Tesseramento UILT sono registrati nel Libro Soci; le rette dei corsi e i biglietti teatrali appartengono a contabilità separate.

---

## 2. MAPPA AD ALBERO DEL REPOSITORY
```text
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
