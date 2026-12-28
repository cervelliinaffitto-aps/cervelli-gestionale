// src/placeholder.js
// Viste segnaposto e HUB ufficiali a quadrati per le 6 Macro-Aree (Bibbia v2.5)

import { getIconSvg } from './shared/archivio-icone.js';

export function renderMacroAreaHub(areaNum, settings = {}, puoVedere = () => true) {
  const hubs = {
    '1': {
      titolo: settings.nome_area_1 || 'Vita Associativa & Soci',
      colore: settings.colore_area_1 || '#1E40AF',
      iconaId: settings.icona_area_1 || 'users',
      descrizione: settings.descrizione_area_1 || 'Ciclo di vita dei soci, domande di ammissione, Libro Soci RUNTS e registro volontari UILT.',
      cards: [
        { id: '1-1', titolo: '1.1 Domande di Ammissione', desc: 'Esame delle richieste pervenute dal modulo pubblico, delibera CD e quote.' },
        { id: '1-2', titolo: '1.2 Libro Soci Ufficiale', desc: 'Registro cronologico dei soci effettivi ordinari e sostenitori con tessera.' },
        { id: '1-3', titolo: '1.3 Registro Volontari', desc: 'Soci volontari ex artt. 17 e 18 Codice Terzo Settore e polizze assicurative.' },
        { id: '1-4', titolo: '1.4 Registro Minori & Tutori', desc: 'Anagrafica minori iscritti ai corsi, deleghe per il ritiro e privacy.' },
        { id: '1-5', titolo: '1.5 Tessere & Quote Predefinite', desc: 'Emissione tessere APS, quote associative predefinite e quote UILT.' }
      ]
    },
    '2': {
      titolo: settings.nome_area_2 || 'Corsi & Didattica',
      colore: settings.colore_area_2 || '#15803D',
      iconaId: settings.icona_area_2 || 'calendar',
      descrizione: settings.descrizione_area_2 || 'Coordinamento didattico dei laboratori teatrali per bambini, ragazzi e adulti.',
      cards: [
        { id: '2-1', titolo: '2.1 Catalogo Corsi & Laboratori', desc: 'Gestione laboratori teatrali, orari, quote e posti disponibili.' },
        { id: '2-2', titolo: '2.2 Iscritti & Allievi', desc: 'Anagrafica allievi, quote frequenza e stato iscrizione.' },
        { id: '2-3', titolo: '2.3 Registro Presenze', desc: 'Appello elettronico per ciascuna lezione e monte ore.' },
        { id: '2-4', titolo: '2.4 Insegnanti & Sale', desc: 'Registi, docenti, contratti e calendario di occupazione sale.' },
        { id: '2-5', titolo: '2.5 Saggi & Produzioni', desc: 'Organizzazione eventi di fine anno, attestati e schede spettacolo.' }
      ]
    },
    '3': {
      titolo: settings.nome_area_3 || 'Teatro & Spettacoli',
      colore: settings.colore_area_3 || '#881337',
      iconaId: settings.icona_area_3 || 'masks',
      descrizione: settings.descrizione_area_3 || 'Produzioni teatrali, tournée, cartellone repliche, piantine e botteghino.',
      cards: [
        { id: '3-1', titolo: '3.1 Archivio Spettacoli', desc: 'Schede artistiche, cast, locandine e archivio copioni.' },
        { id: '3-2', titolo: '3.2 Repliche & Cartellone', desc: 'Date in cartellone, teatri ospitanti e orari convocazione.' },
        { id: '3-3', titolo: '3.3 Teatri & Piantine', desc: 'Configurazione sale teatrali e mappatura poltrone.' },
        { id: '3-4', titolo: '3.4 Prenotazioni Posti', desc: 'Gestione prenotazioni spettatori, liste attesa e accrediti.' },
        { id: '3-5', titolo: '3.5 Botteghino & Cassa', desc: 'Incasso della replica contanti/POS e quadratura cassa immediata.' }
      ]
    },
    '4': {
      titolo: settings.nome_area_4 || 'Gestione Economica & RUNTS',
      colore: settings.colore_area_4 || '#B45309',
      iconaId: settings.icona_area_4 || 'file-spreadsheet',
      descrizione: settings.descrizione_area_4 || 'Prima nota, bilancio cassa Modello D RUNTS, fatture elettroniche SDI/Aruba e archivio bilanci.',
      cards: [
        { id: '4-1', titolo: '4.1 Prima Nota Cassa & Banca', desc: 'Entrate e uscite con causali e classificazione su macro-voci RUNTS.' },
        { id: '4-2', titolo: '4.2 Bilancio d\'Esercizio RUNTS', desc: 'Rendiconto per Cassa Modello D ministeriale con avanzo/disavanzo.' },
        { id: '4-3', titolo: '4.3 Fatture SDI & Aruba', desc: 'Visualizzazione XML fatture passive, download PDF e aggancio spesa.' },
        { id: '4-4', titolo: '4.4 Archivio Bilanci Ufficiali', desc: 'Fascicoli annuali approvati, verbali assembleari e ricevute RUNTS.' },
        { id: '4-5', titolo: '4.5 Casse Eventi & Raccolte', desc: 'Rendicontazione separata raccolte fondi occasionali ex art. 7 CTS.' }
      ]
    },
    '5': {
      titolo: settings.nome_area_5 || 'Builder & Contenuti',
      colore: settings.colore_area_5 || '#6B21A8',
      iconaId: settings.icona_area_5 || 'tool',
      descrizione: settings.descrizione_area_5 || 'Form builder dinamico, template email, grafica tessere e documenti privacy.',
      cards: [
        { id: '5-1', titolo: '5.1 Form Builder Dinamico', desc: 'Moduli pubblici personalizzati per iscrizioni ed eventi.' },
        { id: '5-2', titolo: '5.2 Template Email', desc: 'Bozze grafiche per comunicazioni, newsletter e avvisi soci.' },
        { id: '5-3', titolo: '5.3 Builder Tessera & Ricevute', desc: 'Modello della ricevuta delle quote; dal Pacchetto I anche la tessera APS.' },
        { id: '5-4', titolo: '5.4 Vetrina Pubblica', desc: 'Testi e sezioni del portale pubblico cervelliinaffitto-aps.it.' },
        { id: '5-5', titolo: '5.5 Statuto & Privacy GDPR', desc: 'Statuto registrato, informative legali e consensi privacy.' }
      ]
    },
    '6': {
      titolo: settings.nome_area_6 || 'Amministrazione & Sistema',
      colore: settings.colore_area_6 || '#334155',
      iconaId: settings.icona_area_6 || 'settings',
      descrizione: settings.descrizione_area_6 || 'Utenti RBAC, impostazioni grafiche del brand, backup D1 e log di sistema.',
      cards: [
        { id: '6-1', titolo: '6.1 Utenti & Permessi RBAC', desc: 'Profili di accesso per Presidente, Tesoriere, Segretario e Docenti.' },
        { id: '6-2', titolo: '6.2 Aspetto, Colori & Brand', desc: 'Configurazione logo, zoom, scala font, colori ed icone delle 6 Macro-Aree.' },
        { id: '6-3', titolo: '6.3 Database D1 & Backup', desc: 'Esportazione snapshot, pulizia dati test e manutenzione Cloudflare D1.' },
        { id: '6-4', titolo: '6.4 Log & Tracciamento', desc: 'Registro temporale degli accessi e modifiche effettuate dagli utenti.' },
        { id: '6-5', titolo: '6.5 Relazione ETS & RUNTS', desc: 'Indicatori statutari, ore di volontariato e relazioni di missione.' },
        { id: '6-6', titolo: '6.6 Dati legali & Informative', desc: 'Informativa privacy, cookie policy, liberatorie e statuto con versioni e registro consensi.' }        
      ]
    }
  };

  const hub = hubs[areaNum] || hubs['1'];
  const iconSvg = getIconSvg(hub.iconaId, 32, hub.colore);
  const coloreTesto = settings[`testo_area_${areaNum}`] || hub.colore; // leggibile come testo nel tema attivo (shared/aspetto-temi.js)

  return `
    <div style="max-width: 1000px; margin: 0 auto; padding-bottom: 2rem;">
      <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 0.75rem;">
        <div style="width: 52px; height: 52px; border-radius: 12px; background: ${hub.colore}22; border: 1px solid ${hub.colore}55; display: flex; align-items: center; justify-content: center;">
          ${iconSvg}
        </div>
        <div>
          <div style="font-size: 0.8rem; text-transform: uppercase; font-weight: 700; color: ${coloreTesto}; letter-spacing: 0.05em;">Macro-Area ${areaNum}</div>
          <h2 style="font-family: 'Outfit', sans-serif; font-size: 1.6rem; color: #ffffff; margin: 0;">${hub.titolo}</h2>
        </div>
      </div>
      <p style="color: #a1a1aa; font-size: 0.95rem; margin-bottom: 2rem; max-width: 700px;">${hub.descrizione}</p>

      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.25rem;">
        ${hub.cards.filter(c => puoVedere(c.id)).map(c => `
          <a href="/admin?view=${c.id}" style="background: #111218; border: 1px solid #1e2029; border-top: 3px solid ${hub.colore}; border-radius: 10px; padding: 1.25rem; text-decoration: none; display: flex; flex-direction: column; justify-content: space-between; transition: all 0.2s ease;">
            <div>
              <h3 style="font-size: 1.05rem; font-weight: 600; color: #ffffff; margin-bottom: 0.4rem;">${c.titolo}</h3>
              <p style="color: #71717a; font-size: 0.85rem; line-height: 1.4; margin: 0;">${c.desc}</p>
            </div>
            <div style="margin-top: 1.25rem; font-size: 0.8rem; font-weight: 600; color: ${coloreTesto}; display: flex; align-items: center; gap: 0.35rem;">
              <span>Accedi al modulo</span> &rarr;
            </div>
          </a>
        `).join('')}
      </div>
    </div>
  `;
}

export function renderPlaceholder(viewId, settings = {}) {
  return `
    <div style="max-width: 800px; margin: 3rem auto; text-align: center; padding: 3rem 2rem; background: #111218; border: 1px dashed #272a37; border-radius: 12px;">
      <div style="font-size: 2.5rem; margin-bottom: 1rem;">🚧</div>
      <h2 style="font-family: 'Outfit', sans-serif; color: #ffffff; font-size: 1.4rem; margin-bottom: 0.5rem;">Modulo ${viewId.toUpperCase()} in Lavorazione</h2>
      <p style="color: #a1a1aa; font-size: 0.92rem; max-width: 500px; margin: 0 auto 1.5rem;">
        Questa sezione fa parte della Master Architecture a 6 Macro-Aree (Bibbia v2.5) di Cervelli in Affitto APS.
      </p>
      <a href="/admin?view=dashboard" style="display: inline-block; background: #272a37; color: #ffffff; padding: 0.6rem 1.2rem; border-radius: 6px; text-decoration: none; font-size: 0.85rem; font-weight: 600;">
        Torna alla Dashboard
      </a>
    </div>
  `;
}
