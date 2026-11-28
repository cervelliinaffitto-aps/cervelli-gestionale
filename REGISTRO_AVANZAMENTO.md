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
