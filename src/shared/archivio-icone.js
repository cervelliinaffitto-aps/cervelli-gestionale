// src/shared/archivio-icone.js
// Archivio Universale Icone Lucide Vettoriali & Emoji Teatrali per Cervelli in Affitto APS
// Modulo condiviso a zero query D1: utilizzabile da Sidebar, 5.2 Aspetto, Form Builder ed Eventi

import { EMOJI_ESTESE, CATEGORIE_EMOJI_ESTESE } from './archivio-emoji-esteso.js';
export const CATEGORIE_ICONE = [
  { id: 'tutte', label: 'Tutte' },
  { id: 'teatro', label: '🎭 Teatro & Palco' },
  { id: 'soci', label: '👥 Soci & Volontari' },
  { id: 'fisco', label: '🏛️ Cassa, Fisco & Bilancio' },
  { id: 'corsi', label: '🎓 Corsi & Didattica' },
  { id: 'comunicazione', label: '📢 Web & Social' },
  { id: 'sistema', label: '⚙️ Strumenti & UI' },
  { id: 'emoji', label: '⭐ Emoji Teatrali Scelte' },
  ...CATEGORIE_EMOJI_ESTESE
];

export const ARCHIVIO_ICONE = [
  // ==========================================
  // 1. TEATRO, SPETTACOLO & PALCOSCENICO (SVG)
  // ==========================================
  {
    id: 'masks',
    name: 'Maschere Teatrali',
    cat: 'teatro',
    tags: 'teatro maschera maschere recitazione attori commedia tragedia scena',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12c0 5 4 9 9 9s9-4 9-9-4-9-9-9-9 4-9 9z"/><path d="M8 11v.01M14 11v.01M8 16c1.5-1 4.5-1 6 0"/></svg>'
  },
  {
    id: 'theater',
    name: 'Palco & Sipario',
    cat: 'teatro',
    tags: 'spettacolo palco sipario palcoscenico replica scena teatro',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="2" y1="17" x2="7" y2="17"/><line x1="17" y1="17" x2="22" y2="17"/><line x1="17" y1="7" x2="22" y2="7"/></svg>'
  },
  {
    id: 'ticket',
    name: 'Biglietto & Tagliando',
    cat: 'teatro',
    tags: 'biglietto botteghino ingresso cassa teatro prenotazione titolo accesso',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9a3 3 0 010 6v3a2 2 0 002 2h16a2 2 0 002-2v-3a3 3 0 010-6V6a2 2 0 00-2-2H4a2 2 0 00-2 2z"/><line x1="13" y1="3" x2="13" y2="21" stroke-dasharray="2 2"/></svg>'
  },
  {
    id: 'clapperboard',
    name: 'Ciak di Regia',
    cat: 'teatro',
    tags: 'ciak regia cinema recitazione copione azione ciak scena',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.2 6 3 11l-.9-2.4c-.5-1.1.1-2.4 1.2-2.9l13.9-5.1c1.1-.4 2.4.2 2.8 1.3l.2.7z"/><path d="m4 11 16-6v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V11z"/></svg>'
  },
  {
    id: 'mic',
    name: 'Microfono Voce',
    cat: 'teatro',
    tags: 'microfono audio voce canto attore presentatore palcoscenico',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>'
  },
  {
    id: 'spotlight',
    name: 'Luce & Riflettore',
    cat: 'teatro',
    tags: 'luce riflettore faro illuminazione regia luci scenografia palco',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>'
  },
  {
    id: 'scroll',
    name: 'Copione & Sceneggiatura',
    cat: 'teatro',
    tags: 'copione testo sceneggiatura pergamena testo teatrale scrittura drammaturgia',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/></svg>'
  },
  {
    id: 'trophy',
    name: 'Premio & Rassegna',
    cat: 'teatro',
    tags: 'premio coppa trofeo festival rassegna concorso successo vittoria',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>'
  },
  {
    id: 'sparkles',
    name: 'Magia Teatrale',
    cat: 'teatro',
    tags: 'magia favola scintille stelle recitazione creatività',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3z"/></svg>'
  },
  {
    id: 'film',
    name: 'Ripresa & Video',
    cat: 'teatro',
    tags: 'video pellicola ripresa spettacolo montaggio cinema archivio',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="20" x="2" y="2" rx="2.18"/><line x1="7" x2="7" y1="2" y2="22"/><line x1="17" x2="17" y1="2" y2="22"/><line x1="2" x2="22" y1="12" y2="12"/><line x1="2" x2="7" y1="7" y2="7"/><line x1="2" x2="7" y1="17" y2="17"/><line x1="17" x2="22" y1="17" y2="17"/><line x1="17" x2="22" y1="7" y2="7"/></svg>'
  },

  // ==========================================
  // 2. SOCI, TESSERAMENTO & VITA ASSOCIATIVA (SVG)
  // ==========================================
  {
    id: 'users',
    name: 'Gruppo Soci',
    cat: 'soci',
    tags: 'soci assemblea associazione gruppo tesseramento iscritti membri persone',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
  },
  {
    id: 'user-plus',
    name: 'Nuovo Socio / Domanda',
    cat: 'soci',
    tags: 'domanda iscrizione nuovo socio ammissione richiesta tesseramento aggiungi',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" x2="20" y1="8" y2="14"/><line x1="23" x2="17" y1="11" y2="11"/></svg>'
  },
  {
    id: 'user-check',
    name: 'Socio Deliberato & Attivo',
    cat: 'soci',
    tags: 'delibera socio approvato attivo regola regolare tessera ammissione',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><polyline points="17 11 19 13 23 9"/></svg>'
  },
  {
    id: 'id-card',
    name: 'Tessera del Socio',
    cat: 'soci',
    tags: 'tessera uilt badge documento carta identita numero tessera aps',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="14" x="3" y="5" rx="2"/><circle cx="8" cy="11" r="2"/><path d="M14 9h4"/><path d="M14 13h4"/><path d="M5 19a3 3 0 0 1 6 0"/></svg>'
  },
  {
    id: 'baby',
    name: 'Minori & Allievi Bambini',
    cat: 'soci',
    tags: 'bambino minore tutore genitore laboratorio infanzia ragazzi allievi',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12h.01"/><path d="M15 12h.01"/><path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/></svg>'
  },
  {
    id: 'shield-check',
    name: 'Assicurazione & Volontari',
    cat: 'soci',
    tags: 'assicurazione infortuni rc uilt polizza protezione conformita soci volontari',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>'
  },
  {
    id: 'heart-handshake',
    name: 'Volontariato & Dono',
    cat: 'soci',
    tags: 'volontari registro volontariato ets dono gratuita terzo settore',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>'
  },

  // ==========================================
  // 3. CASSA, FISCO, RUNTS & BILANCIO (SVG)
  // ==========================================
  {
    id: 'landmark',
    name: 'Istituzione ETS & RUNTS',
    cat: 'fisco',
    tags: 'ets runts comune statuto terzo settore istituzione aps ente legale',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" x2="22" y1="22" y2="22"/><line x1="6" x2="6" y1="11" y2="18"/><line x1="10" x2="10" y1="11" y2="18"/><line x1="14" x2="14" y1="11" y2="18"/><line x1="18" x2="18" y1="11" y2="18"/><polygon points="12 2 20 7 4 7"/></svg>'
  },
  {
    id: 'scale',
    name: 'Bilancio & Trasparenza',
    cat: 'fisco',
    tags: 'legge bilancio trasparenza gdpr regolamento codice terzo settore bilancio rendiconto',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>'
  },
  {
    id: 'cash',
    name: 'Cassa Contanti & Botteghino',
    cat: 'fisco',
    tags: 'cassa contanti soldi incasso botteghino resto monete denaro prima nota',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>'
  },
  {
    id: 'credit-card',
    name: 'Banca & POS Elettronico',
    cat: 'fisco',
    tags: 'pos banca bonifico carta credito satispay estratto conto iban',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>'
  },
  {
    id: 'receipt',
    name: 'Ricevuta & Quota Sociale',
    cat: 'fisco',
    tags: 'ricevuta quota contributo quietanza rendiconto versamento scontrino fattura',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M14 8H8"/><path d="M16 12H8"/><path d="M13 16H8"/></svg>'
  },
  {
    id: 'file-spreadsheet',
    name: 'Prima Nota & Bilancio',
    cat: 'fisco',
    tags: 'prima nota bilancio foglio calcolo entrate uscite rendiconto cassa coge',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/></svg>'
  },
  {
    id: 'euro',
    name: 'Tariffario & Valuta',
    cat: 'fisco',
    tags: 'euro prezzo costo quota gratuita sconto sostenitore ordinario listino',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h12"/><path d="M4 14h9"/><path d="M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/></svg>'
  },

  // ==========================================
  // 4. CORSI & DIDATTICA (SVG)
  // ==========================================
  {
    id: 'graduation-cap',
    name: 'Laboratorio & Formazione',
    cat: 'corsi',
    tags: 'corso laboratorio scuola teatro formazione allievi lezioni accademia attestato',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>'
  },
  {
    id: 'calendar',
    name: 'Calendario Prove & Lezioni',
    cat: 'corsi',
    tags: 'calendario data prove orario frequenza lezioni incontri planning orario',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>'
  },
  {
    id: 'clipboard-check',
    name: 'Registro Presenze',
    cat: 'corsi',
    tags: 'presenze appello registro assenze allievi firma verifica lezione',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></svg>'
  },
  {
    id: 'palette',
    name: 'Creatività & Costumi',
    cat: 'corsi',
    tags: 'creativita pittura costume trucco scenografia disegno maschere colori arte',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>'
  },

  // ==========================================
  // 5. COMUNICAZIONE & SISTEMA (SVG)
  // ==========================================
  {
    id: 'mail',
    name: 'Email Ufficiale',
    cat: 'comunicazione',
    tags: 'email posta resend newsletter convocazione assemblea comunicazione avviso soci',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>'
  },
  {
    id: 'globe',
    name: 'Sito Web Pubblico',
    cat: 'comunicazione',
    tags: 'sito web portale internet dominio pubblico cervelliinaffitto vetrina online',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" x2="22" y1="12" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>'
  },
  {
    id: 'settings',
    name: 'Impostazioni di Sistema',
    cat: 'sistema',
    tags: 'ingranaggio configurazione sistema impostazioni opzioni preferenze setup',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>'
  },
  {
    id: 'database',
    name: 'Database D1 & Backup',
    cat: 'sistema',
    tags: 'database dati backup d1 tabelle query archivio server salvataggio',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/></svg>'
  },

  // ==========================================
  // 6. ENORME CATALOGO EMOJI (TEATRO, SOCI, FISCO, DIDATTICA, SISTEMA)
  // ==========================================
  // TEATRO & SPETTACOLO
  { id: 'emoji-masks', name: 'Maschere Teatrali 🎭', cat: 'emoji', isEmoji: true, char: '🎭', tags: 'maschere teatro recitazione spettacolo arte commedia tragedia' },
  { id: 'emoji-clapper', name: 'Ciak di Regia 🎬', cat: 'emoji', isEmoji: true, char: '🎬', tags: 'ciak cinema ripresa film scena regia video' },
  { id: 'emoji-circus', name: 'Tendone & Arena 🎪', cat: 'emoji', isEmoji: true, char: '🎪', tags: 'circo tendone spettacolo arena rassegna festival rassegna' },
  { id: 'emoji-ticket', name: 'Biglietto Spettacolo 🎟️', cat: 'emoji', isEmoji: true, char: '🎟️', tags: 'biglietto teatro cassa ingresso botteghino tagliando' },
  { id: 'emoji-pass', name: 'Pass & Poltrona 🎫', cat: 'emoji', isEmoji: true, char: '🎫', tags: 'tagliando pass botteghino poltroncina evento' },
  { id: 'emoji-mic', name: 'Microfono 🎙️', cat: 'emoji', isEmoji: true, char: '🎙️', tags: 'microfono voce conduttore podcast audio canto presentatore' },
  { id: 'emoji-spot', name: 'Luce & Faro 💡', cat: 'emoji', isEmoji: true, char: '💡', tags: 'lampadina idea luci regia palcoscenico illuminazione fari' },
  { id: 'emoji-scroll', name: 'Copione & Statuto 📜', cat: 'emoji', isEmoji: true, char: '📜', tags: 'copione testo statuto atto verbale delibera pergamena scrittura' },
  { id: 'emoji-magic', name: 'Bacchetta Magica 🪄', cat: 'emoji', isEmoji: true, char: '🪄', tags: 'magia teatro favola incanto illusione fantasia' },
  { id: 'emoji-crown', name: 'Corona da Scena 👑', cat: 'emoji', isEmoji: true, char: '👑', tags: 'corona re regina spettacolo costume tragedia tragedia' },
  { id: 'emoji-mirror', name: 'Specchio Camerino 🪞', cat: 'emoji', isEmoji: true, char: '🪞', tags: 'specchio camerino trucco attori costumi scena' },
  { id: 'emoji-candle', name: 'Candela d\'Atmosfera 🕯️', cat: 'emoji', isEmoji: true, char: '🕯️', tags: 'candela atmosfera luce mistero dramma' },
  { id: 'emoji-violin', name: 'Violino 🎻', cat: 'emoji', isEmoji: true, char: '🎻', tags: 'violino musica strumenti colonna sonora teatro' },
  { id: 'emoji-trumpet', name: 'Tromba & Squillo 🎺', cat: 'emoji', isEmoji: true, char: '🎺', tags: 'tromba squillo fanfara inizio spettacolo annuncio' },
  { id: 'emoji-piano', name: 'Pianoforte 🎹', cat: 'emoji', isEmoji: true, char: '🎹', tags: 'pianoforte musica tasti note accordi canto' },
  { id: 'emoji-drum', name: 'Tamburo & Ritmo 🥁', cat: 'emoji', isEmoji: true, char: '🥁', tags: 'tamburo ritmo percussioni tempo scena' },
  { id: 'emoji-dancer', name: 'Danza & Movimento 💃', cat: 'emoji', isEmoji: true, char: '💃', tags: 'danza ballerina ballo coreografia movimento saggio' },
  { id: 'emoji-radio', name: 'Radio & Fonica 📻', cat: 'emoji', isEmoji: true, char: '📻', tags: 'radio audio fonica effetti sonori mixer regia' },

  // SOCI, VITA ASSOCIATIVA & VOLONTARIATO
  { id: 'emoji-users', name: 'Gruppo Soci 👥', cat: 'emoji', isEmoji: true, char: '👥', tags: 'soci gruppo assemblea volontari squadra compagnia persone' },
  { id: 'emoji-handshake', name: 'Accordo & Ammissione 🤝', cat: 'emoji', isEmoji: true, char: '🤝', tags: 'stretta mano patto domanda accordo ammissione socio benvenuto' },
  { id: 'emoji-volunteers', name: 'Mano Volontariato 🙋', cat: 'emoji', isEmoji: true, char: '🙋', tags: 'volontari presenza alzata mano servizio aiuto' },
  { id: 'emoji-heart-hand', name: 'Cuore & Solidarietà 🤲', cat: 'emoji', isEmoji: true, char: '🤲', tags: 'solidarieta terzo settore dono volontariato accoglienza' },
  { id: 'emoji-badge', name: 'Tessera & Badge 🪪', cat: 'emoji', isEmoji: true, char: '🪪', tags: 'tessera carta identita badge uilt socio aps' },
  { id: 'emoji-shield', name: 'Tutela & Assicurazione 🛡️', cat: 'emoji', isEmoji: true, char: '🛡️', tags: 'scudo protezione assicurazione polizza infortuni rct' },
  { id: 'emoji-child', name: 'Bambino & Allievo 🧒', cat: 'emoji', isEmoji: true, char: '🧒', tags: 'bambino minore ragazzo allievo scuola infanzia' },
  { id: 'emoji-baby', name: 'Bebè & Propedeutica 👶', cat: 'emoji', isEmoji: true, char: '👶', tags: 'neonato bimbo piccolissimi propedeutica' },
  { id: 'emoji-teacher', name: 'Insegnante / Regista 🧑‍🏫', cat: 'emoji', isEmoji: true, char: '🧑‍🏫', tags: 'docente maestro insegnante regista formatore' },
  { id: 'emoji-artist', name: 'Attore / Artista 🧑‍🎨', cat: 'emoji', isEmoji: true, char: '🧑‍🎨', tags: 'artista attore pittore creativo interprete' },

  // CASSA, FISCO, RUNTS & AMMINISTRAZIONE ECONOMICA
  { id: 'emoji-moneybag', name: 'Sacco Cassa & Entrate 💰', cat: 'emoji', isEmoji: true, char: '💰', tags: 'soldi cassa incasso salvadanaio quote entrate bilancio' },
  { id: 'emoji-bank', name: 'Banca & Conto Corrente 🏦', cat: 'emoji', isEmoji: true, char: '🏦', tags: 'banca conto iban bonifico bonifici estratto' },
  { id: 'emoji-temple', name: 'Tempio ETS / RUNTS 🏛️', cat: 'emoji', isEmoji: true, char: '🏛️', tags: 'istituzione comune teatro civico runts ets sede ministero' },
  { id: 'emoji-balance', name: 'Bilancia RUNTS / Diritto ⚖️', cat: 'emoji', isEmoji: true, char: '⚖️', tags: 'giustizia bilancia statuto legge conformita trasparenza rendiconto' },
  { id: 'emoji-credit', name: 'Carta POS & Pagamenti 💳', cat: 'emoji', isEmoji: true, char: '💳', tags: 'carta pos pagamento bancomat cassa transazione satispay' },
  { id: 'emoji-receipt', name: 'Ricevuta & Quietanza 🧾', cat: 'emoji', isEmoji: true, char: '🧾', tags: 'ricevuta scontrino quietanza giustificativo spesa fattura aruba' },
  { id: 'emoji-coin', name: 'Moneta & Quota 🪙', cat: 'emoji', isEmoji: true, char: '🪙', tags: 'moneta spicci resto quota cassa' },
  { id: 'emoji-euro', name: 'Euro Valuta 💶', cat: 'emoji', isEmoji: true, char: '💶', tags: 'euro contanti banconota valuta contante' },
  { id: 'emoji-abacus', name: 'Calcolo & Prima Nota 🧮', cat: 'emoji', isEmoji: true, char: '🧮', tags: 'abaco calcolo prima nota conteggi saldo cassa' },
  { id: 'emoji-chart-up', name: 'Grafico Rendiconto 📈', cat: 'emoji', isEmoji: true, char: '📈', tags: 'grafico crescita rendiconto cassa bilancio attivo avanzo' },
  { id: 'emoji-bar-chart', name: 'Statistiche Entrate 📊', cat: 'emoji', isEmoji: true, char: '📊', tags: 'statistiche barre entrate uscite ripartizione runts' },
  { id: 'emoji-folder-tax', name: 'Faldone Fiscale 📁', cat: 'emoji', isEmoji: true, char: '📁', tags: 'cartella faldone fatture ricevute f24 730 fisco' },
  { id: 'emoji-archive', name: 'Archivio Bilanci 🗄️', cat: 'emoji', isEmoji: true, char: '🗄️', tags: 'archivio storico bilanci faldoni documenti verbali' },
  { id: 'emoji-briefcase', name: 'Valigetta Economo 💼', cat: 'emoji', isEmoji: true, char: '💼', tags: 'valigetta tesoriere economo contabile presidente' },

  // CORSI, FORMAZIONE & DIDATTICA
  { id: 'emoji-grad', name: 'Tocco Laurea / Diploma 🎓', cat: 'emoji', isEmoji: true, char: '🎓', tags: 'tocco laurea attestato fine corso diploma scuola accademia' },
  { id: 'emoji-books', name: 'Libri & Testi 📚', cat: 'emoji', isEmoji: true, char: '📚', tags: 'libri biblioteca drammaturgia lettura studio' },
  { id: 'emoji-open-book', name: 'Manuale Aperto 📖', cat: 'emoji', isEmoji: true, char: '📖', tags: 'libro aperto lettura copione studio' },
  { id: 'emoji-pencil', name: 'Matita / Appunti ✏️', cat: 'emoji', isEmoji: true, char: '✏️', tags: 'matita disegno scrittura drammaturgia note' },
  { id: 'emoji-palette', name: 'Tavolozza Colori 🎨', cat: 'emoji', isEmoji: true, char: '🎨', tags: 'arte scenografia costumi disegno trucco pittura' },
  { id: 'emoji-school', name: 'Scuola & Laboratorio 🏫', cat: 'emoji', isEmoji: true, char: '🏫', tags: 'scuola aula laboratorio sede corsi lezioni' },
  { id: 'emoji-puzzle', name: 'Propedeutica & Gioco 🧩', cat: 'emoji', isEmoji: true, char: '🧩', tags: 'puzzle gioco teatro ragazzi propedeutica creativita' },

  // COMUNICAZIONE, WEB & NOTIFICHE
  { id: 'emoji-megaphone', name: 'Megafono Annunci 📢', cat: 'emoji', isEmoji: true, char: '📢', tags: 'megafono annuncio bacheca comunicazione esterna' },
  { id: 'emoji-bell', name: 'Campanella Notifiche 🔔', cat: 'emoji', isEmoji: true, char: '🔔', tags: 'avviso notifica campanella inizio spettacolo primo secondo terzo squillo' },
  { id: 'emoji-mail', name: 'Lettera / Convocazione ✉️', cat: 'emoji', isEmoji: true, char: '✉️', tags: 'busta lettera convocazione posta assemblea email' },
  { id: 'emoji-email', name: 'Posta Elettronica 📧', cat: 'emoji', isEmoji: true, char: '📧', tags: 'email newsletter resend invio comunicato' },
  { id: 'emoji-globe', name: 'Mondo / Internet 🌐', cat: 'emoji', isEmoji: true, char: '🌐', tags: 'web sito internet online portale dominio' },
  { id: 'emoji-camera', name: 'Macchina Fotografica 📸', cat: 'emoji', isEmoji: true, char: '📸', tags: 'foto scatti archivio fotografo scena backstage' },
  { id: 'emoji-video', name: 'Videocamera Riprese 🎥', cat: 'emoji', isEmoji: true, char: '🎥', tags: 'video riprese spettacolo trailer teaser montaggio' },
  { id: 'emoji-newspaper', name: 'Rassegna Stampa 📰', cat: 'emoji', isEmoji: true, char: '📰', tags: 'giornale articolo rassegna stampa recensione critica' },

  // SISTEMA, SETUP & STRUMENTI
  { id: 'emoji-gear', name: 'Ingranaggio Setup ⚙️', cat: 'emoji', isEmoji: true, char: '⚙️', tags: 'ingranaggio impostazioni configurazione setup' },
  { id: 'emoji-wrench', name: 'Chiave Inglese / Manutenzione 🔧', cat: 'emoji', isEmoji: true, char: '🔧', tags: 'chiave attrezzi manutenzione correzione fix' },
  { id: 'emoji-lock', name: 'Lucchetto Sicurezza 🔒', cat: 'emoji', isEmoji: true, char: '🔒', tags: 'lucchetto riservato privato admin password sicurezza' },
  { id: 'emoji-key', name: 'Chiave Accesso 🔑', cat: 'emoji', isEmoji: true, char: '🔑', tags: 'chiave accesso credenziali token permessi' },
  { id: 'emoji-star', name: 'Stella Protagonista ⭐', cat: 'emoji', isEmoji: true, char: '⭐', tags: 'stella protagonista successo applauso prima replica speciale' },
  { id: 'emoji-trophy', name: 'Coppa Trofeo 🏆', cat: 'emoji', isEmoji: true, char: '🏆', tags: 'trofeo premio vittoria festival concorso primo posto' },
  { id: 'emoji-spark', name: 'Scintille Magiche ✨', cat: 'emoji', isEmoji: true, char: '✨', tags: 'scintille magia teatro splendore speciale novita' },
  { id: 'emoji-rocket', name: 'Razzo / Lancio 🚀', cat: 'emoji', isEmoji: true, char: '🚀', tags: 'razzo lancio deploy produzione novita' },
  { id: 'emoji-pin', name: 'Puntina Promemoria 📌', cat: 'emoji', isEmoji: true, char: '📌', tags: 'puntina fissato importante nota bacheca' }
];

/**
 * Restituisce l'HTML (SVG vettoriale o span Emoji) per un dato ID o carattere
 * Funziona ovunque: se l'icona è un ID noto ritorna il viewBox scalato, se è già un'emoji ritorna l'emoji pulita
 */
export function getIconSvg(iconIdOrEmoji, size = 20, color = 'currentColor') {
  if (!iconIdOrEmoji) {
    iconIdOrEmoji = 'masks';
  }

  // Verifica se è una emoji diretta (carattere non alfabetico standard)
  if (iconIdOrEmoji.startsWith('emoji-')) {
    const item = ARCHIVIO_ICONE.find(i => i.id === iconIdOrEmoji);
    if (item && item.char) {
      return `<span style="font-size: ${size}px; line-height: 1; display: inline-flex; align-items: center; justify-content: center;">${item.char}</span>`;
    }
  }

  // Verifica se è un carattere emoji grezzo passato direttamente (es: "🎭")
  if (/\p{Emoji}/u.test(iconIdOrEmoji) && iconIdOrEmoji.length <= 4) {
    return `<span style="font-size: ${size}px; line-height: 1; display: inline-flex; align-items: center; justify-content: center;">${iconIdOrEmoji}</span>`;
  }

  // Cerca nell'archivio SVG o Emoji
  const found = ARCHIVIO_ICONE.find(i => i.id === iconIdOrEmoji);
  if (found) {
    if (found.isEmoji && found.char) {
      return `<span style="font-size: ${size}px; line-height: 1; display: inline-flex; align-items: center; justify-content: center;">${found.char}</span>`;
    }
    if (found.svg) {
      return found.svg.replace('<svg ', `<svg width="${size}" height="${size}" style="color: ${color};" `);
    }
  }

  // Fallback universale (cerchio neutro)
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>`;
}

// Catalogo esteso: oltre 1500 emoji aggiunte in coda, senza doppioni rispetto a quelle scelte sopra
const EMOJI_GIA_PRESENTI = new Set(ARCHIVIO_ICONE.filter(i => i.char).map(i => i.char));
ARCHIVIO_ICONE.push(...EMOJI_ESTESE.filter(e => !EMOJI_GIA_PRESENTI.has(e.char)));
