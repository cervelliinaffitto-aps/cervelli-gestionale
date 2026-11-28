// src/placeholder.js - Segnaposto per sezioni e generatore HUB Macro-Aree a quadrati (Bibbia v2.4)

export const SEZIONI_MACRO_AREE = {
  '1': {
    titolo: 'Macro-Area 1: Vita Associativa & Soci',
    coloreDefault: '#1E40AF',
    coloreKey: 'colore_area_1',
    descrizione: 'Gestione integrale della vita associativa, anagrafiche soci, delibere del Consiglio Direttivo e quote UILT.',
    sezioni: [
      { id: '1-1', titolo: '1.1 Domande Ammissione', desc: 'Iscrizioni online e cartacee in attesa di delibera del Direttivo con approvazione rapida.', icona: 'user-plus' },
      { id: '1-2', titolo: '1.2 Libro Soci Ufficiale', desc: 'Registro cronologico immutabile con numeri tessera, delibere ed esportazione Excel/PDF.', icona: 'book-open' },
      { id: '1-3', titolo: '1.3 Scheda Singolo Socio', desc: 'Anagrafica completa, storico partecipazioni, quote e fascicolo documentale.', icona: 'user' },
      { id: '1-4', titolo: '1.4 Rinnovi & Quote', desc: 'Anno sociale APS (nov-ott), solleciti quote annuali e regolarizzazione posizioni.', icona: 'refresh' },
      { id: '1-5', titolo: '1.5 Minori & Deleghe', desc: 'Allievi under 18 dei laboratori, anagrafiche genitori e deleghe di ritiro verificate.', icona: 'users' },
      { id: '1-6', titolo: '1.6 Assemblee & Verbali', desc: 'Convocazioni assemblee, ordini del giorno, riunioni CD e verbali deliberativi.', icona: 'file-text' },
      { id: '1-7', titolo: '1.7 Registro Volontari RUNTS', desc: 'Registro vidimato degli operatori e volontari con copertura assicurativa.', icona: 'award' },
      { id: '1-8', titolo: '1.8 Prima Nota Cassa/Banca', desc: 'Entrate e uscite associative per rendiconto per cassa Terzo Settore (Mod. D).', icona: 'calculator' },
      { id: '1-9', titolo: '1.9 Ricevute & Quietanze', desc: 'Emissione quietanze fiscali per quote sociali con numerazione progressiva.', icona: 'receipt' }
    ]
  },
  '2': {
    titolo: 'Macro-Area 2: Corsi, Laboratori & Formazione',
    coloreDefault: '#15803D',
    coloreKey: 'colore_area_2',
    descrizione: 'Scuola di teatro, corsi per bambini, adolescenti e adulti, presenze e monitoraggio iscrizioni.',
    sezioni: [
      { id: '2-1', titolo: '2.1 Corsi & Laboratori', desc: 'Catalogo attività didattiche, sale prove, docenti incaricati, orari e capienze massime.', icona: 'academic' },
      { id: '2-2', titolo: '2.2 Iscrizioni & Saldi Corsi', desc: 'Monitoraggio allievi iscritti, rateizzazioni quote formative e stato pagamenti.', icona: 'credit-card' },
      { id: '2-3', titolo: '2.3 Presenze & Appelli', desc: 'Registro giornaliero presenze, appello lezioni digitalizzato ed export PDF per docenti.', icona: 'clipboard-check' }
    ]
  },
  '3': {
    titolo: 'Macro-Area 3: Teatro, Eventi & Casse',
    coloreDefault: '#881337',
    coloreKey: 'colore_area_3',
    descrizione: 'Cartellone artistico, cene con delitto, piantine e botteghino serale con doppio binario di cassa.',
    sezioni: [
      { id: '3-1', titolo: '3.1 Teatri & Piantine Posti', desc: 'Configurazione spazi scenici, sale, settori, file pari/dispari e posti numerati.', icona: 'layout' },
      { id: '3-2', titolo: '3.2 Spettacoli & Repliche', desc: 'Cartellone delle produzioni teatrali, date di debutto e repliche con locandine.', icona: 'film' },
      { id: '3-3', titolo: '3.3 Prenotazioni Spettacoli', desc: 'Assegnazione posti in piantina, gestione liste d\'attesa e codici prenotazione.', icona: 'ticket' },
      { id: '3-4', titolo: '3.4 Cassa Botteghino Teatrale', desc: 'Cassa serale: ingressi parziali, saldo contanti, POS, Satispay e omaggi registrati.', icona: 'cash' },
      { id: '3-5', titolo: '3.5 Cene Delitto & Eventi', desc: 'Format di intrattenimento a squadre, gestione tavoli, capienza e menu.', icona: 'utensils' },
      { id: '3-6', titolo: '3.6 Prenotazioni Eventi', desc: 'Gestione prenotazioni per cene e serate speciali senza piantina numerata.', icona: 'calendar' },
      { id: '3-7', titolo: '3.7 Ingressi & Incassi Esterni', desc: 'Registrazione presenze ed incassi per eventi straordinari e fuori sede.', icona: 'login' },
      { id: '3-8', titolo: '3.8 Report & Chiusura Cassa', desc: 'Quadratura contabile giornaliera, incassi per canale e verbale di chiusura cassa.', icona: 'chart-bar' }
    ]
  },
  '4': {
    titolo: 'Macro-Area 4: Builder, Comunicazione & Contenuti',
    coloreDefault: '#6B21A8',
    coloreKey: 'colore_area_4',
    descrizione: 'Fabbrica moduli dinamici senza codice, template per email di sistema, grafica tessere e avvisi.',
    sezioni: [
      { id: '4-1', titolo: '4.1 Form Builder Dinamico', desc: 'Crea, modifica e attiva moduli pubblici di iscrizione o prenotazione senza codice.', icona: 'form' },
      { id: '4-2', titolo: '4.2 Template Email Resend', desc: 'Modelli email automatici per conferma domande, delibere soci e ricevute.', icona: 'mail' },
      { id: '4-3', titolo: '4.3 Builder Tessera APS', desc: 'Editor grafico della tessera ufficiale con posizionamento logo e QR code dinamico.', icona: 'id-card' },
      { id: '4-4', titolo: '4.4 Sezioni Vetrina & Avvisi', desc: 'Gestione blocchi dinamici della Home pubblica: banner, news e cartellone.', icona: 'speaker' },
      { id: '4-5', titolo: '4.5 Builder Ricevute & Firme', desc: 'Configurazione layout ricevute di cassa, timbro associativo e firma Presidente.', icona: 'signature' }
    ]
  },
  '5': {
    titolo: 'Macro-Area 5: Amministrazione, Utenti & Configurazione',
    coloreDefault: '#334155',
    coloreKey: 'colore_area_5',
    descrizione: 'Controllo degli accessi per ruolo (RBAC), identità visiva, canali di pagamento e registro audit.',
    sezioni: [
      { id: '5-1', titolo: '5.1 Utenti & Ruoli RBAC', desc: 'Account operatori, cambio password obbligatorio e permessi granulari per ruolo.', icona: 'shield-check' },
      { id: '5-2', titolo: '5.2 Aspetto, Colori & Brand', desc: 'Color Picker per le 5 macro-aree, caricamento loghi standard/negativo e icone.', icona: 'palette' },
      { id: '5-3', titolo: '5.3 Metodi di Pagamento', desc: 'Attivazione e configurazione canali di pagamento: Contanti, POS, Satispay, Bonifico.', icona: 'credit-card' },
      { id: '5-4', titolo: '5.4 Privacy, Informative & GDPR', desc: 'Testi legali versionati, consensi privacy soci/minori e registro dei trattamenti.', icona: 'lock' },
      { id: '5-5', titolo: '5.5 Registro Attività (Audit)', desc: 'Audit trail con tracciamento temporale e responsabile di ogni singola operazione.', icona: 'history' }
    ]
  }
};

function getIconSvg(name, color = 'currentColor', size = 24) {
  const map = {
    'user-plus': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>`,
    'book-open': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z"/><path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z"/></svg>`,
    'user': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    'refresh': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>`,
    'users': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>`,
    'file-text': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>`,
    'award': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>`,
    'calculator': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="16" y1="14" x2="16" y2="18"/><path d="M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M8 18h.01M12 18h.01"/></svg>`,
    'receipt': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1z"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="12" y2="14"/></svg>`,
    'academic': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`,
    'credit-card': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>`,
    'clipboard-check': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/><path d="M9 14l2 2 4-4"/></svg>`,
    'layout': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>`,
    'film': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="2" y1="17" x2="7" y2="17"/><line x1="17" y1="17" x2="22" y2="17"/><line x1="17" y1="7" x2="22" y2="7"/></svg>`,
    'ticket': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M2 9a3 3 0 010 6v3a2 2 0 002 2h16a2 2 0 002-2v-3a3 3 0 010-6V6a2 2 0 00-2-2H4a2 2 0 00-2 2z"/><line x1="13" y1="3" x2="13" y2="21" stroke-dasharray="2 2"/></svg>`,
    'cash': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>`,
    'utensils': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M18 2v20M21 15V2a5 5 0 00-5 5v3a2 2 0 002 2h3zM3 2v7c0 1.1.9 2 2 2h2a2 2 0 002-2V2M5 11v11"/></svg>`,
    'calendar': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    'login': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>`,
    'chart-bar': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>`,
    'form': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/></svg>`,
    'mail': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`,
    'id-card': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="8" cy="11" r="3"/><path d="M14 9h4M14 13h4M5 18a4 4 0 016 0"/></svg>`,
    'speaker': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="4" y="2" width="16" height="20" rx="2"/><circle cx="12" cy="14" r="4"/><line x1="12" y1="6" x2="12.01" y2="6"/></svg>`,
    'signature': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M2 17s3-3 6-3 6 4 9 4 5-3 5-3"/><path d="M19 12a3 3 0 10-6 0c0 1.66 1.34 3 3 3s3-1.34 3-3z"/></svg>`,
    'shield-check': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>`,
    'palette': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 011.668-1.668h1.996c3.051 0 5.563-2.512 5.563-5.563C22 6.5 17.5 2 12 2z"/></svg>`,
    'lock': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>`,
    'history': `<svg width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M12 8v4l3 3"/><circle cx="12" cy="12" r="9"/></svg>`
  };
  return map[name] || map['layout'];
}

// 1. Render HUB a quadrati per ciascuna Macro-Area
export function renderMacroAreaHub(areaNumero, settings = {}) {
  const info = SEZIONI_MACRO_AREE[String(areaNumero)] || SEZIONI_MACRO_AREE['1'];
  const colore = settings[info.coloreKey] || info.coloreDefault;

  let cardsHtml = info.sezioni.map(sez => `
    <a href="/admin?view=${sez.id}" class="hub-card" style="--accent-color: ${colore};">
      <div class="hub-card-header">
        <div class="hub-icon-box" style="background: ${colore}18; color: ${colore};">
          ${getIconSvg(sez.icona, colore, 26)}
        </div>
        <span class="hub-code-badge" style="background: ${colore}25; color: ${colore};">${sez.id}</span>
      </div>
      <h3 class="hub-card-title">${sez.titolo}</h3>
      <p class="hub-card-desc">${sez.desc}</p>
      <div class="hub-card-footer" style="color: ${colore};">
        <span>Apri Sezione</span>
        <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
      </div>
    </a>
  `).join('');

  return `
  <style>
    .hub-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0.5rem 0 2rem 0;
    }
    .hub-banner {
      background: linear-gradient(135deg, ${colore}20 0%, #18181b 100%);
      border: 1px solid ${colore}40;
      border-left: 5px solid ${colore};
      border-radius: 12px;
      padding: 1.5rem 1.75rem;
      margin-bottom: 2rem;
    }
    .hub-badge {
      display: inline-block;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      padding: 4px 10px;
      border-radius: 6px;
      background: ${colore};
      color: #ffffff;
      margin-bottom: 0.6rem;
    }
    .hub-title {
      font-size: 1.5rem;
      font-weight: 700;
      color: #ffffff;
      margin: 0 0 0.4rem 0;
    }
    .hub-subtitle {
      font-size: 0.92rem;
      color: #a1a1aa;
      margin: 0;
      max-width: 800px;
      line-height: 1.5;
    }
    .hub-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 1.25rem;
    }
    .hub-card {
      background: #18181c;
      border: 1px solid #27272a;
      border-radius: 10px;
      padding: 1.4rem;
      display: flex;
      flex-direction: column;
      text-decoration: none;
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      position: relative;
      overflow: hidden;
    }
    .hub-card:hover {
      transform: translateY(-3px);
      border-color: ${colore}80;
      box-shadow: 0 8px 24px ${colore}18;
      background: #1c1c21;
    }
    .hub-card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 1rem;
    }
    .hub-icon-box {
      width: 48px;
      height: 48px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid ${colore}30;
    }
    .hub-code-badge {
      font-size: 0.75rem;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 5px;
    }
    .hub-card-title {
      font-size: 1.05rem;
      font-weight: 600;
      color: #ffffff;
      margin: 0 0 0.5rem 0;
    }
    .hub-card-desc {
      font-size: 0.84rem;
      color: #94a3b8;
      line-height: 1.45;
      margin: 0 0 1.25rem 0;
      flex: 1;
    }
    .hub-card-footer {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.82rem;
      font-weight: 600;
      margin-top: auto;
    }
  </style>

  <div class="hub-container">
    <div class="hub-banner">
      <span class="hub-badge">PANNELLO DI CONTROLLO</span>
      <h1 class="hub-title">${info.titolo}</h1>
      <p class="hub-subtitle">${info.descrizione}</p>
    </div>

    <div class="hub-grid">
      ${cardsHtml}
    </div>
  </div>
  `;
}

// 2. Render generico per singole sezioni ancora in costruzione
export function renderPlaceholder(viewId, settings = {}) {
  let found = null;
  let areaColor = settings.colore_primario || '#D98295';
  let areaTitle = 'Modulo Gestionale';

  for (const [k, area] of Object.entries(SEZIONI_MACRO_AREE)) {
    const s = area.sezioni.find(item => item.id === viewId || item.id === viewId.replace('area-', ''));
    if (s) {
      found = s;
      areaColor = settings[area.coloreKey] || area.coloreDefault;
      areaTitle = area.titolo;
      break;
    }
  }

  const title = found ? found.titolo : `Sezione ${viewId}`;
  const desc = found ? found.desc : 'Questa funzionalità è in fase di implementazione secondo le direttive della Bibbia v2.4.';

  return `
  <div style="max-width: 800px; margin: 2rem auto; padding: 2.5rem; background: #18181c; border: 1px solid #27272a; border-radius: 12px; border-top: 4px solid ${areaColor}; text-align: center;">
    <div style="width: 56px; height: 56px; margin: 0 auto 1.25rem auto; border-radius: 12px; background: ${areaColor}20; color: ${areaColor}; display: flex; align-items: center; justify-content: center;">
      <svg width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
    </div>
    <span style="font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: ${areaColor};">${areaTitle}</span>
    <h2 style="font-size: 1.4rem; color: #ffffff; margin: 0.5rem 0 1rem 0;">${title}</h2>
    <p style="font-size: 0.92rem; color: #a1a1aa; line-height: 1.6; max-width: 600px; margin: 0 auto 1.5rem auto;">${desc}</p>
    <a href="/admin?view=dashboard" style="display: inline-block; padding: 8px 18px; border-radius: 6px; background: #27272a; color: #f4f4f5; text-decoration: none; font-size: 0.85rem; font-weight: 600;">Torna alla Dashboard</a>
  </div>
  `;
}
