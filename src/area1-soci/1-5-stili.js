// src/area1-soci/1-5-stili.js
// Sezione 1.5 · stili della pagina (Pacchetto R3, 02/01/2027: parte del vecchio 1-5-tessere-quote.js, codice invariato)
// «colore» è il colore dell'Area 1 scelto in 6.2.
export function stiliTessereQuote(colore) {
  return `  <style>
    .tq-btn { background:#181922; border:1px solid #272a37; color:#e4e4e7; padding:0.45rem 0.85rem; border-radius:6px; font-size:0.8rem; cursor:pointer; text-decoration:none; display:inline-flex; align-items:center; gap:0.35rem; }
    .tq-btn:hover { border-color:${colore}; }
    .tq-btn-primary { background:${colore}; border-color:${colore}; color:#fff; }
    .tq-btn-danger:hover { border-color:#ef4444; color:#fca5a5; }
    .tq-input { background:#0d0e13; border:1px solid #272a37; color:#f4f4f5; padding:0.55rem 0.65rem; border-radius:6px; font-size:0.86rem; font-family:inherit; width:100%; box-sizing:border-box; }
    .tq-input:focus { outline:none; border-color:${colore}; }
    .tq-tab { background:transparent; border:1px solid #272a37; color:#a1a1aa; padding:0.45rem 0.9rem; border-radius:999px; font-size:0.8rem; cursor:pointer; text-decoration:none; }
    .tq-tab.attivo { background:${colore}22; border-color:${colore}; color:#f4f4f5; }
    .tq-chip { background:#0d0e13; border:1px solid #272a37; color:#d4d4d8; padding:0.45rem 0.8rem; border-radius:999px; font-size:0.8rem; cursor:pointer; }
    .tq-chip.attivo { background:${colore}; border-color:${colore}; color:#fff; }
    .tq-row:hover { background:#15161d; }
    .tq-lab { display:flex; flex-direction:column; gap:0.3rem; font-size:0.78rem; color:#a1a1aa; }
    .tq-aiuto { font-size:0.72rem; color:#71717a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .tq-modal { display:none; position:fixed; inset:0; background:rgba(0,0,0,0.7); z-index:1000; align-items:flex-start; justify-content:center; padding:2rem 1rem; overflow-y:auto; }
    .tq-modal.aperto { display:flex; }
    .tq-avvisato { margin-top:0.35rem; font-size:0.74rem; font-weight:700; color:#fcd34d; background:#f59e0b1f; border:1px solid #f59e0b88; padding:3px 10px; border-radius:999px; cursor:pointer; font-family:inherit; }
    .tq-avvisato:hover, .tq-avvisato:focus-visible { background:#f59e0b33; outline:2px solid #f59e0b; outline-offset:1px; }
    body.light-theme .tq-avvisato { color:#92400e; background:#fef3c7; border-color:#d97706; }
    #tq-storico.aperto { align-items:center; }
    .tq-st-riga { display:grid; grid-template-columns:auto 1fr; gap:0.2rem 0.9rem; padding:0.7rem 0.85rem; border:1px solid #272a37; border-radius:8px; margin-bottom:0.5rem; font-size:0.84rem; color:#d4d4d8; }
    .tq-st-riga b { color:#a1a1aa; font-weight:600; }
    body.light-theme .tq-st-riga { border-color:#cbd5e1; color:#1e293b; } body.light-theme .tq-st-riga b { color:#475569; }
    .tq-box { background:#13141b; border:1px solid #272a37; border-radius:12px; width:100%; max-width:640px; padding:1.5rem; }
    .tq-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:0.75rem; }
    .tq-card { background:#13141b; border:1px solid #272a37; border-radius:10px; padding:1rem; }
    @media print {
      body * { visibility:hidden !important; }
      #tq-stampa, #tq-stampa * { visibility:visible !important; }
      #tq-stampa { position:absolute; left:0; top:0; width:100%; color:#000; background:#fff; padding:0; }
      @page { size: A4; margin: 1cm; }
    }
  </style>`;
}
