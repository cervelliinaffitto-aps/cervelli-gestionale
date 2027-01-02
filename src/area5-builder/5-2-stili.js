// src/area5-builder/5-2-stili.js
// Sezione 5.2 · STILI della pagina (stessa famiglia di 5.1).
// PACCHETTO R2 (01/01/2027): diviso da 5-2-template-email.js senza cambiare il comportamento.

import { leggibileSu } from '../shared/aspetto-temi.js';

/* ------------------------------ STILI (stessa famiglia di 5.1) ------------------------------ */
export function stili(c) {
  return `<style>
  .et-wrap{max-width:1400px;margin:0 auto}
  .et-titolo{font-family:'Outfit',sans-serif;color:#f4f4f5;font-size:1.5rem;margin:0 0 .3rem}
  .et-sotto{color:#a1a1aa;font-size:.88rem;margin:0;max-width:780px;line-height:1.45}
  .et-testa{display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;flex-wrap:wrap;margin-bottom:1.1rem}
  .et-azioni{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center}
  .et-btn{background:#181922;border:1px solid #272a37;color:#e4e4e7;padding:.5rem .9rem;border-radius:6px;font-size:.82rem;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:.35rem;text-decoration:none;line-height:1.2}
  .et-btn:hover{border-color:${c}}
  .et-btn-primary{background:${c};border-color:${c};color:#fff;font-weight:600}
  .et-btn-danger:hover{border-color:#ef4444;color:#fca5a5}
  .et-btn-mini{padding:.28rem .55rem;font-size:.75rem}
  .et-btn[disabled]{opacity:.35;cursor:not-allowed}
  .et-card{background:#13141b;border:1px solid #272a37;border-radius:12px;padding:1rem 1.1rem;margin-bottom:.9rem}
  .et-avviso{padding:.8rem 1rem;border-radius:8px;font-size:.88rem;margin-bottom:1rem;font-weight:600}
  .et-avviso.ok{background:rgba(16,185,129,.18);border:1px solid #10b981;color:#a7f3d0;animation:etSv .6s ease 8s forwards;overflow:hidden}
  @keyframes etSv{to{opacity:0;max-height:0;padding-top:0;padding-bottom:0;margin-bottom:0;border-width:0}}
  .et-avviso.err{background:rgba(239,68,68,.16);border:1px solid #ef4444;color:#fecaca}
  .et-schede{display:flex;gap:.4rem;margin-bottom:1rem;border-bottom:1px solid #272a37}
  .et-scheda{padding:.55rem 1rem;color:#a1a1aa;text-decoration:none;font-size:.86rem;border-bottom:2px solid transparent;margin-bottom:-1px}
  .et-scheda.attiva{color:#f4f4f5;border-color:${c};font-weight:600}
  .et-cat{font-family:'Outfit',sans-serif;color:#e4e4e7;font-size:1rem;margin:1.2rem 0 .6rem}
  .et-griglia{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:.8rem}
  .et-tpl{background:#13141b;border:1px solid #272a37;border-left:4px solid ${c};border-radius:10px;padding:.9rem 1rem;display:flex;flex-direction:column;gap:.45rem}
  .et-tpl.spento{opacity:.55;border-left-color:#71717a}
  .et-tpl-nome{color:#f4f4f5;font-weight:600;font-size:.95rem}
  .et-tpl-ogg{color:#a1a1aa;font-size:.8rem;line-height:1.35}
  .et-badge{font-size:.66rem;padding:1px 7px;border-radius:999px;border:1px solid #333645;color:#a1a1aa;margin-right:.25rem;white-space:nowrap;display:inline-block}
  .et-badge-sys{border-color:${c}aa;color:${leggibileSu(c, '#1a1b24')};font-weight:600}
  body.light-theme .et-badge-sys{color:${leggibileSu(c, '#f1f5f9')} !important}
  .et-badge-ok{border-color:#10b98188;color:#34d399}
  .et-badge-off{border-color:#71717a;color:#a1a1aa}
  .et-lab{display:flex;flex-direction:column;gap:.3rem;font-size:.78rem;color:#a1a1aa;margin-bottom:.75rem}
  .et-input{background:#0d0e13;border:1px solid #272a37;color:#f4f4f5;padding:.55rem .65rem;border-radius:6px;font-size:.86rem;font-family:inherit;width:100%;box-sizing:border-box}
  .et-input:focus{outline:none;border-color:${c}}
  textarea.et-input{min-height:80px;resize:vertical;line-height:1.45}
  .et-2col{display:grid;grid-template-columns:1fr 1fr;gap:.75rem}
  .et-editor{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1rem;align-items:start}
  @media(max-width:1000px){.et-editor{grid-template-columns:1fr}}
  @media(max-width:640px){.et-2col{grid-template-columns:1fr}}
  .et-blocco{background:#0f1016;border:1px solid #272a37;border-radius:10px;padding:.7rem .8rem;margin-bottom:.6rem}
  .et-blocco-testa{display:flex;justify-content:space-between;align-items:center;gap:.5rem;margin-bottom:.5rem}
  body.light-theme .et-blocco-tipo{color:${leggibileSu(c, '#f1f5f9')}}
  .et-blocco-tipo{font-size:.78rem;font-weight:700;color:${leggibileSu(c, '#1a1b24')};text-transform:uppercase;letter-spacing:.04em}
  .et-var{display:flex;flex-wrap:wrap;gap:.35rem}
  .et-var button{background:#181922;border:1px dashed #3a3d4d;color:#d4d4d8;border-radius:999px;padding:.2rem .6rem;font-size:.72rem;cursor:pointer;font-family:inherit}
  .et-var button:hover{border-color:${c};color:#fff}
  .et-anteprima{position:sticky;top:1rem}
  .et-anteprima iframe{width:100%;height:680px;border:1px solid #272a37;border-radius:10px;background:#f4f4f5}
  .et-dispositivi{display:flex;gap:.35rem;margin-bottom:.5rem}
  .et-muted{color:#a1a1aa;font-size:.78rem}
  .et-sporco{display:none;background:#fef3c7;color:#78350f;border:1px solid #d97706;padding:.35rem .7rem;border-radius:6px;font-size:.78rem;font-weight:700}
  .et-sporco.on{display:inline-block}
  .et-tab{width:100%;border-collapse:collapse;font-size:.8rem}
  .et-tab th{text-align:left;color:#a1a1aa;font-weight:600;padding:.5rem;border-bottom:1px solid #272a37;white-space:nowrap}
  .et-tab td{padding:.5rem;border-bottom:1px solid #1d1f29;color:#e4e4e7;vertical-align:top}
  .et-scroll{overflow-x:auto}
  .et-esito{font-weight:700;font-size:.72rem;padding:1px 8px;border-radius:999px;border:1px solid currentColor;white-space:nowrap}
  .et-modal{display:none;position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:1000;align-items:flex-start;justify-content:center;padding:2rem 1rem;overflow-y:auto}
  .et-modal.aperto{display:flex}
  .et-box{background:#13141b;border:1px solid #272a37;border-radius:12px;width:100%;max-width:560px;padding:1.4rem}
  .et-box h3{font-family:'Outfit',sans-serif;color:#f4f4f5;margin:0 0 1rem}
  .et-chiudi-riga{display:flex;justify-content:flex-end;gap:.5rem;margin-top:1rem;flex-wrap:wrap}
  details.et-tips{border:1px solid ${c}55;background:${c}12;border-radius:8px;padding:.6rem .9rem;margin-bottom:1rem;font-size:.83rem;color:#d4d4d8}
  details.et-tips summary{cursor:pointer;font-weight:600;color:#e4e4e7}
  details.et-tips ul{margin:.5rem 0 .2rem 1.1rem;padding:0;line-height:1.5}
  body.light-theme .et-titolo,body.light-theme .et-box h3,body.light-theme .et-cat,body.light-theme .et-tpl-nome,body.light-theme .et-scheda.attiva{color:#18181b}
  body.light-theme .et-sotto,body.light-theme .et-muted,body.light-theme .et-lab,body.light-theme .et-tpl-ogg,body.light-theme .et-scheda,body.light-theme .et-tab th{color:#52525b}
  body.light-theme .et-card,body.light-theme .et-box,body.light-theme .et-tpl{background:#fff;border-color:#e4e4e7}
  body.light-theme .et-tpl{border-left-color:${c}}
  body.light-theme .et-blocco{background:#fafafa;border-color:#e4e4e7}
  body.light-theme .et-input{background:#f8f8fa;border-color:#d4d4d8;color:#18181b}
  body.light-theme .et-btn,body.light-theme .et-var button{background:#f4f4f5;border-color:#d4d4d8;color:#27272a}
  body.light-theme .et-btn-primary{background:${c};border-color:${c};color:#fff}
  body.light-theme .et-avviso.ok{background:#dcfce7;border-color:#16a34a;color:#14532d}
  body.light-theme .et-avviso.err{background:#fee2e2;border-color:#dc2626;color:#7f1d1d}
  body.light-theme .et-tab td{color:#27272a;border-color:#f0f0f2}
  body.light-theme .et-schede{border-color:#e4e4e7}
  body.light-theme details.et-tips{color:#3f3f46;background:${c}0f}
  body.light-theme details.et-tips summary{color:#18181b}
  </style>`;
}
