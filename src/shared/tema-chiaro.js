// src/shared/tema-chiaro.js
// Tema Chiaro globale del Gestionale: un solo punto che rende leggibili in chiaro HUB e moduli (anche quelli futuri).
// Si attiva solo con body.light-theme (pulsante sole/luna nella topbar). Non tocca il tema scuro né i colori brand delle Macro-Aree.

const S = 'body.light-theme .admin-content-scroll';

// Colori delle superfici scure usate nei moduli (sfondi di card, tabelle, modali, campi)
const SUPERFICI = ['#0b0c10', '#0d0e13', '#0e0f15', '#111218', '#121214', '#13141a', '#13141b', '#14151c', '#14161f', '#15161d', '#181920', '#181922', '#1c1e27', '#1e2029', '#1f212a', '#20232e', '#232634'];
// Superfici "rialzate" (pulsanti grigi, chip, intestazioni)
const RIALZATE = ['#272a37', '#282b36', '#2a2d3d', '#333645', '#33384a', '#383c4e', '#3f3f46'];
// Bordi scuri
const BORDI = ['#1e2029', '#1f212c', '#20222d', '#232530', '#242631', '#272a37', '#2f3344', '#333645', '#383c4e', '#3f3f46'];
// Testi chiari pensati per lo sfondo scuro
const TESTI_CHIARI = ['#ffffff', '#fff;', '#fafafa', '#f4f4f5', '#F4F4F5', '#e4e4e7', '#d4d4d8'];
// Grigi medi da scurire per il contrasto su bianco
const TESTI_GRIGI = ['#a1a1aa', '#A1A1AA', '#94a3b8', '#71717a'];

const varianti = (prop, hex) => [`${S} [style*="${prop}:${hex}"]`, `${S} [style*="${prop}: ${hex}"]`];
const lista = (prop, arr, extra = '') => arr.flatMap(h => varianti(prop, h).map(s => s + extra)).join(',\n');

// Classi dei moduli con sfondo scuro definito nei rispettivi <style> (gli stati attivi/brand restano esclusi)
const CLASSI_SUPERFICIE = [
  '.stat-card', '.toolbar-wrap', '.filter-tabs', '.domande-table-card', '.modal-box', '.modal-header', '.modal-footer', '.dossier-item', '.delibera-box', '.normativa-box',
  '.libro-stat', '.libro-toolbar', '.libro-chips', '.libro-table-card', '.socio-modal', '.socio-modal-head', '.socio-modal-foot', '.socio-card',
  '.min-box', '.min-chk', '.tq-box', '.tq-card', '.vol-box', '.vol-card', '.vol-table-wrap',
  '.brand-card', '.area-config-card', '.icon-modal', '.icon-modal-header', '.icon-modal-body', '.typography-preview-box'
];
const CLASSI_PULSANTE = [
  '.btn-regole', '.btn-modifica-mini', '.filter-btn', '.chip-quota', '.libro-btn', '.libro-chip', '.min-btn', '.min-tab', '.tq-btn', '.tq-tab', '.tq-chip',
  '.vol-btn', '.vol-tab', '.btn-change-icon', '.icon-cat-btn'
];
const ESCLUDI_ATTIVI = ':not(.active):not(.attivo):not([class*="-primary"])';
const CLASSI_TITOLO = ['.domande-title', '.libro-title', '.libro-name', '.min-h3', '.modal-header h3', '.delibera-box h4', '.stat-card-val', '.libro-stat-value', '.dossier-val', '.brand-header h1', '.socio-modal-title', '.socio-prop-val:not([style*="color"])'];
const CLASSI_TESTO = ['.domande-container', '.domande-subtitle', '.libro-subtitle', '.libro-muted', '.modal-body', '.domande-table td', '.libro-table td', '.form-label', '.stat-card-label', '.libro-stat-label', '.dossier-label', '.socio-prop-label', '.socio-card-title', '.min-lab', '.tq-lab'];

const pre = (arr, suffix = '') => arr.map(c => `${S} ${c}${suffix}`).join(',\n');

export const temaChiaroCss = `
/* ===== TEMA CHIARO GLOBALE (src/shared/tema-chiaro.js) ===== */
body.light-theme .admin-content-scroll { color:#0f172a; }

/* Superfici scure -> bianco */
${lista('background', SUPERFICI)},
${pre(CLASSI_SUPERFICIE)} {
  background:#ffffff !important;
  color:#0f172a !important;
  box-shadow:0 1px 2px rgba(15,23,42,0.06);
}

/* Superfici rialzate e pulsanti grigi -> grigio chiaro */
${lista('background', RIALZATE)},
${pre(CLASSI_PULSANTE, ESCLUDI_ATTIVI)} {
  background:#f1f5f9 !important;
  color:#334155 !important;
  border-color:#cbd5e1 !important;
}

/* Stati attivi rimasti grigio-scuri (filtri e chip selezionati) */
${S} .filter-btn.active, ${S} .libro-chip.active { background:#e2e8f0 !important; color:#0f172a !important; }
${S} .min-tab.attivo, ${S} .tq-tab.attivo { color:#0f172a !important; font-weight:600; }

/* Bordi scuri -> grigio chiaro (il bordo superiore colorato delle card HUB resta del colore della Macro-Area) */
${BORDI.flatMap(h => [`${S} [style*="${h}"]:not([style*="border-top:"]):not([style*="border-top: "]):not([style*="border-left:"]):not([style*="border-left: "])`]).join(',\n')},
${pre(CLASSI_SUPERFICIE)} { border-color:#e2e8f0 !important; }
${BORDI.map(h => `${S} [style*="${h}"][style*="border-top"]`).join(',\n')} {
  border-left-color:#e2e8f0 !important; border-right-color:#e2e8f0 !important; border-bottom-color:#e2e8f0 !important;
}
/* Card con la striscia sinistra colorata (es. Accesso Rapido della Dashboard): la striscia resta del colore della Macro-Area */
${BORDI.map(h => `${S} [style*="${h}"][style*="border-left"]:not([style*="border-top"])`).join(',\n')} {
  border-top-color:#e2e8f0 !important; border-right-color:#e2e8f0 !important; border-bottom-color:#e2e8f0 !important;
}

${BORDI.flatMap(h => [`${S} [style*="border-top:1px solid ${h}"]`, `${S} [style*="border-top: 1px solid ${h}"]`]).join(',\n')} { border-top-color:#e2e8f0 !important; }

/* Testi chiari su sfondo proprio assente -> testo scuro */
${TESTI_CHIARI.flatMap(h => varianti('color', h).map(s => s + ':not([style*="background"])')).join(',\n')},
${pre(CLASSI_TITOLO)} { color:#0f172a !important; }

/* Avvisi e badge su tinta trasparente (es. errore D1, messaggi di conferma) */
${['1f;', '1f ', '22;', '1a;', '15;'].flatMap(t => TESTI_CHIARI.flatMap(h => varianti('color', h).map(s => s + `[style*="${t}"]`))).join(',\n')} { color:#0f172a !important; }

/* Grigi medi -> grigio leggibile su bianco */
${lista('color', TESTI_GRIGI)},
${pre(CLASSI_TESTO)} { color:#475569 !important; }

${S} .socio-card-title, ${S} .modal-header, ${S} .socio-modal-head { border-color:#e2e8f0 !important; }

/* Campi di inserimento */
${S} input:not([type="checkbox"]):not([type="radio"]):not([type="color"]):not([type="range"]),
${S} select, ${S} textarea {
  background:#ffffff !important; color:#0f172a !important; border-color:#cbd5e1 !important;
}
${S} input::placeholder, ${S} textarea::placeholder { color:#94a3b8 !important; }

/* Tabelle */
${S} th { background:#f8fafc !important; color:#64748b !important; border-color:#e2e8f0 !important; }
${S} td { border-color:#e2e8f0 !important; }
${S} tr[style*="border-bottom"] { border-bottom-color:#e2e8f0 !important; }
${S} .tq-row:hover, ${S} .min-row:hover, ${S} .vol-row:hover,
${S} .domande-table tr:hover td, ${S} .libro-table tr:hover td { background:#f1f5f9 !important; }

/* Le anteprime volutamente scure (logo su fondo scuro, tessera stampabile) restano invariate */
${S} .logo-preview-box.dark, ${S} .logo-preview-box.dark * { background-color:#0b0c10 !important; color:#ffffff !important; }

/* ===== Leggibilità (Pacchetto B, 09/12/2026): colori di stato e badge con contrasto ≥ 4.5:1 su bianco ===== */
${[['#10b981','#047857'],['#34d399','#047857'],['#6ee7b7','#047857'],['#3b82f6','#1d4ed8'],['#60a5fa','#1d4ed8'],['#93c5fd','#1d4ed8'],
   ['#fbbf24','#92400e'],['#fcd34d','#92400e'],['#f59e0b','#92400e'],['#ef4444','#b91c1c'],['#f87171','#b91c1c'],['#fca5a5','#991b1b'],
   ['#c4b5fd','#6d28d9'],['#a78bfa','#6d28d9'],['#f472b6','#be185d']]
  .map(([da, a]) => `${[da, da.toUpperCase()].flatMap(h => varianti('color', h)).join(', ')} { color:${a} !important; }`).join('\n')}
${S} .libro-count, ${S} .et-badge, ${S} .brand-card-subtitle, ${S} .form-hint { color:#475569 !important; }
${S} .et-badge-ok { color:#047857 !important; }
${S} .libro-badge { color:#6d28d9 !important; }
${S} .badge-minore { color:#92400e !important; }
${S} .brand-card-title, ${S} .brand-card-title span:not(.scheda-icona) { color:#0f172a !important; } /* I1-quinquies: l'icona della scheda tiene il colore scelto in 6.2 */
`;