import { getIconSvg } from './shared/archivio-icone.js';
// src/placeholder.js
// Viste segnaposto e HUB ufficiali a quadrati per le 5 Macro-Aree (Bibbia v2.4)

function getSvgIcon(iconName, color = "currentColor") {
  const icons = {
    'users': `<svg width="24" height="24" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>`,
    'calendar': `<svg width="24" height="24" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    'masks': `<svg width="24" height="24" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><path d="M2 12c0 5 4 9 9 9s9-4 9-9-4-9-9-9-9 4-9 9z"/><path d="M8 11v.01M14 11v.01M8 16c1.5-1 4.5-1 6 0"/></svg>`,
    'tool': `<svg width="24" height="24" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg>`,
    'settings': `<svg width="24" height="24" fill="none" stroke="${color}" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg>`
  };
  return icons[iconName] || icons['settings'];
}

export function renderMacroAreaHub(areaNum, settings = {}) {
  const hubs = {
    '1': {
      titolo: settings.nome_area_1 || 'Vita Associativa & Gestione Soci',
      colore: settings.colore_area_1 || '#1E40AF',
      iconaId: settings.icona_area_1 || 'users',
      descrizione: settings.descrizione_area_1 || 'Gestione del ciclo di vita dei soci, domande di ammissione, Libro Soci RUNTS e registro UILT.',
      cards: [
        { id: '1-1', titolo: '1.1 Domande di Ammissione', desc: 'Esame delle richieste pervenute dal modulo pubblico, delibera CD e approvazione.' },
        { id: '1-2', titolo: '1.2 Libro Soci Ufficiale', desc: 'Registro cronologico dei soci effettivi ordinari e sostenitori con numero tessera.' },
        { id: '1-3', titolo: '1.3 Registro Minori & Tutori', desc: 'Elenco minori iscritti ai corsi, deleghe per il ritiro e autorizzazioni legali.' },
        { id: '1-4', titolo: '1.4 Quote Sociali & UILT', desc: 'Quote associative annuali e monitoraggio della registrazione assicurativa UILT.' },
        { id: '1-5', titolo: '1.5 Tessere & Esportazioni', desc: 'Emissione tessere APS, upload PDF tessere UILT ed export Excel/CSV.' }
      ]
    },
    '2': {
      titolo: settings.nome_area_2 || 'Corsi & Laboratori Teatrali',
      colore: settings.colore_area_2 || '#15803D',
      iconaId: settings.icona_area_2 || 'calendar',
      descrizione: settings.descrizione_area_2 || 'Coordinamento didattico dei laboratori teatrali per bambini, ragazzi e adulti.',
      cards: [
        { id: '2-1', titolo: '2.1 Catalogo Corsi & Laboratori', desc: 'Creazione e configurazione corsi, orari, sale didattiche e quote allievi.' },
        { id: '2-2', titolo: '2.2 Elenco Iscritti & Allievi', desc: 'Anagrafica corsisti con contatto tutori e stato pagamenti per corso.' },
        { id: '2-3', titolo: '2.3 Registri Presenze', desc: 'Appello elettronico per lezioni e monitoraggio presenze allievi.' },
        { id: '2-4', titolo: '2.4 Insegnanti & Sale Didattiche', desc: 'Calendario aule, disponibilità insegnanti e contratti docenti.' },
        { id: '2-5', titolo: '2.5 Saggi Teatrali & Produzioni', desc: 'Pianificazione dei saggi di fine anno e assegnazione parti teatrali.' }
      ]
    },
    '3': {
      titolo: settings.nome_area_3 || 'Teatro, Spettacoli & Casse',
      colore: settings.colore_area_3 || '#881337',
      iconaId: settings.icona_area_3 || 'masks',
      descrizione: settings.descrizione_area_3 || 'Cartellone artistico, archivio sale teatrali, prenotazione posti e gestione casse.',
      cards: [
        { id: '3-1', titolo: '3.1 Archivio Spettacoli Teatrali', desc: 'Schede artistiche, trame, foto di scena e cast di ogni produzione.' },
        { id: '3-2', titolo: '3.2 Repliche & Cartellone', desc: 'Calendario recite, orari di apertura cassa e capienza spettatori.' },
        { id: '3-3', titolo: '3.3 Teatri & Mappe Piantine', desc: 'Editor layout platea/galleria con numerazione file e posti.' },
        { id: '3-4', titolo: '3.4 Prenotazioni Posti', desc: 'Elenco spettatori prenotati, assegnazione posti e invio promemoria.' },
        { id: '3-5', titolo: '3.5 Cassa Spettacoli', desc: 'Botteghino live: contanti, POS, omaggi e chiusura cassa.' },
        { id: '3-6', titolo: '3.6 Altri Eventi & Cene con Delitto', desc: 'Eventi speciali, gestione tavoli e capienza con Form Builder.' },
        { id: '3-7', titolo: '3.7 Cassa Altri Eventi', desc: 'Contabilità e incassi separati per cene con delitto ed eventi extra.' }
      ]
    },
    '4': {
      titolo: settings.nome_area_4 || 'Builder & Strumenti Contenuti',
      colore: settings.colore_area_4 || '#6B21A8',
      iconaId: settings.icona_area_4 || 'tool',
      descrizione: settings.descrizione_area_4 || 'Costruttori visuali per creare moduli d’iscrizione, template email e layout grafici.',
      cards: [
        { id: '4-1', titolo: '4.1 Form Builder Dinamico', desc: 'Costruttore di moduli personalizzati con campi trascinabili e consensi GDPR.' },
        { id: '4-2', titolo: '4.2 Template Email & Notifiche', desc: 'Personalizzazione messaggi automatici di conferma e promemoria con Resend.' },
        { id: '4-3', titolo: '4.3 Builder Tessera APS', desc: 'Editor grafico della tessera soci annuale con logo e codice QR univoco.' },
        { id: '4-4', titolo: '4.4 Gestore Sezioni Vetrina Home', desc: 'Pannello di controllo dei blocchi informativi visibili sul sito pubblico.' },
        { id: '4-5', titolo: '4.5 Builder Ricevute & Firme', desc: 'Impostazione layout grafico delle quietanze di pagamento delle quote.' }
      ]
    },
    '5': {
      titolo: settings.nome_area_5 || 'Amministrazione & Sistema',
      colore: settings.colore_area_5 || '#334155',
      iconaId: settings.icona_area_5 || 'settings',
      descrizione: settings.descrizione_area_5 || 'Impostazioni generali del gestionale, credenziali, sicurezza e branding.',
      cards: [
        { id: '5-1', titolo: '5.1 Utenti & Ruoli RBAC', desc: 'Gestione accessi: Super Admin, Segreteria, Cassiere e Docente.' },
        { id: '5-2', titolo: '5.2 Aspetto, Colori & Brand', desc: 'Personalizzazione di logo, palette esadecimale e riferimenti dell’associazione.' },
        { id: '5-3', titolo: '5.3 Canali di Pagamento', desc: 'Configurazione IBAN per bonifici, Satispay e cassa contanti.' },
        { id: '5-4', titolo: '5.4 Privacy & Dati Legali', desc: 'Testi informativi GDPR per soci, minori e liberatoria uso immagini.' },
        { id: '5-5', titolo: '5.5 Registro Attività Audit', desc: 'Log di tracciamento di tutte le operazioni eseguite dagli operatori.' }
      ]
    }
  };

  const current = hubs[areaNum] || hubs['1'];
  const iconSvg = getIconSvg(current.iconaId, 28, current.colore);

  return `
  <div style="max-width: 1100px; margin: 0 auto; padding-bottom: 2rem;">
    <div style="background: linear-gradient(135deg, ${current.colore}25 0%, #18181b 100%); border: 1px solid ${current.colore}45; border-left: 5px solid ${current.colore}; border-radius: 12px; padding: 1.5rem 1.75rem; margin-bottom: 2rem;">
      <span style="font-size: 0.72rem; font-weight: 700; letter-spacing: 0.8px; text-transform: uppercase; background: ${current.colore}; color: #fff; padding: 3px 8px; border-radius: 4px;">Macro-Area ${areaNum}</span>
      <h1 style="margin: 0.5rem 0 0.35rem 0; font-size: 1.5rem; color: #ffffff; display: flex; align-items: center; gap: 10px;">
        ${iconSvg}
        ${current.titolo}
      </h1>
      <p style="margin: 0; font-size: 0.9rem; color: #a1a1aa; line-height: 1.5;">${current.descrizione}</p>
    </div>

    <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1.25rem;">
      ${current.cards.map(c => `
        <a href="/admin?view=${c.id}" style="background: #18181c; border: 1px solid #27272a; border-radius: 10px; padding: 1.5rem; text-decoration: none; color: inherit; display: flex; flex-direction: column; justify-content: space-between; min-height: 140px; transition: all 0.2s ease; border-top: 3px solid ${current.colore};" onmouseover="this.style.transform='translateY(-3px)'; this.style.borderColor='${current.colore}';" onmouseout="this.style.transform='none'; this.style.borderColor='#27272a'; this.style.borderTopColor='${current.colore}';">
          <div>
            <h3 style="margin: 0 0 0.5rem 0; font-size: 1.05rem; color: #ffffff; font-weight: 700;">${c.titolo}</h3>
            <p style="margin: 0; font-size: 0.82rem; color: #94a3b8; line-height: 1.45;">${c.desc}</p>
          </div>
          <div style="margin-top: 1.25rem; display: flex; align-items: center; justify-content: flex-end; font-size: 0.78rem; font-weight: 600; color: ${current.colore};">
            <span>Accedi alla sezione &rarr;</span>
          </div>
        </a>
      `).join('')}
    </div>
  </div>`;
}

export function renderPlaceholder(viewName, settings = {}) {
  return `
  <div style="max-width: 900px; margin: 0 auto; padding: 3rem 1.5rem; text-align: center;">
    <div style="width: 64px; height: 64px; border-radius: 50%; background: #202025; border: 1px solid #2e2e36; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.5rem auto; color: #D98295;">
      <svg width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
    </div>
    <h2 style="font-size: 1.4rem; color: #ffffff; margin: 0 0 0.5rem 0;">Sezione ${viewName.toUpperCase()} in fase di allestimento</h2>
    <p style="color: #a1a1aa; font-size: 0.9rem; max-width: 500px; margin: 0 auto 1.5rem auto; line-height: 1.5;">
      Questa scheda è prevista dall'architettura del gestionale (Bibbia v2.4). Verrà attivata nei prossimi passaggi con i relativi collegamenti al database D1.
    </p>
    <a href="/admin?view=dashboard" style="display: inline-block; background: #27272a; color: #fff; padding: 8px 16px; border-radius: 6px; text-decoration: none; font-size: 0.85rem; font-weight: 600;">
      &larr; Torna alla Dashboard
    </a>
  </div>`;
}
