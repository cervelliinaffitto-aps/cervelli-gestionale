// src/area6-sistema/6-2-stili.js
// Sezione 6.2 - Aspetto, Colori & Brand · stili della pagina (colore primario dalle impostazioni)
// Pacchetto R1: parte staccata da 6-2-aspetto-brand.js, testo invariato.

export function stili62(s) {
  return `<style>
    .brand-container { max-width: 1040px; margin: 0 auto; padding-bottom: 5rem; }
    .brand-header { margin-bottom: 2rem; }
    .brand-header h1 { font-family: 'Outfit', sans-serif; font-size: 2rem; font-weight: 800; color: #f4f4f5; }
    .brand-header p { color: #a1a1aa; font-size: 0.95rem; margin-top: 0.25rem; }
    body.light-theme .brand-header p { color: #475569; }

    .brand-card {
      background: #14161f;
      border: 1px solid #232634;
      border-radius: 14px;
      padding: 1.75rem;
      margin-bottom: 2rem;
    }
    .brand-card-title {
      font-family: 'Outfit', sans-serif;
      font-size: 1.25rem;
      font-weight: 700;
      color: #f4f4f5;
      display: flex;
      align-items: center;
      gap: 0.6rem;
      margin-bottom: 0.35rem;
    }
    .brand-card-subtitle { font-size: 0.85rem; color: #71717a; margin-bottom: 1.5rem; }

    .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; }
    .form-grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1.25rem; }
    @media (max-width: 768px) {
      .form-grid-2, .form-grid-3 { grid-template-columns: 1fr; }
    }

    .form-group { margin-bottom: 1.25rem; }
    .form-label { display: block; font-size: 0.82rem; font-weight: 600; color: #d4d4d8; margin-bottom: 0.45rem; }
    .form-hint { font-size: 0.75rem; color: #71717a; margin-top: 0.35rem; }
    .form-input {
      width: 100%;
      background: #0b0c10;
      border: 1px solid #272a37;
      padding: 0.75rem 1rem;
      border-radius: 8px;
      color: #f4f4f5;
      font-size: 0.92rem;
      box-sizing: border-box;
      transition: border-color 0.15s;
    }
    .form-input:focus { outline: none; border-color: ${s.colore_primario || "#D98295"}; }

    .color-picker-row { display: flex; align-items: center; gap: 0.75rem; }
    .color-swatch-input {
      -webkit-appearance: none;
      -moz-appearance: none;
      appearance: none;
      width: 44px;
      height: 44px;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      background: none;
      padding: 0;
    }
    .color-swatch-input::-webkit-color-swatch-wrapper { padding: 0; }
    .color-swatch-input::-webkit-color-swatch { border: 1px solid #3f3f46; border-radius: 8px; }
    .color-hex-text { width: 120px; text-transform: uppercase; font-family: monospace; }

    .logo-previews-container {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.25rem;
      margin-top: 1rem;
    }
    .logo-preview-box {
      border: 1px solid #272a37;
      border-radius: 10px;
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .logo-preview-box.dark { background: #0b0c10; color: #ffffff; }
    .logo-preview-box.light { background: #ffffff; color: #0b0c10; }
    .logo-stage-box {
      width: 100%;
      height: 120px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      margin-bottom: 0.75rem;
    }
    .logo-stage-img {
      max-height: 100%;
      object-fit: contain;
      transition: transform 0.1s ease, max-height 0.1s ease;
    }

    .typography-preview-box {
      background: #0b0c10;
      border: 1px solid #272a37;
      border-radius: 10px;
      padding: 1.25rem;
      margin-top: 1.25rem;
    }

    .area-config-card {
      background: #0e0f15;
      border: 1px solid #222533;
      border-radius: 12px;
      padding: 1.25rem;
      margin-bottom: 1.25rem;
      transition: border-color 0.2s;
    }
    .area-card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 1rem;
      padding-bottom: 0.75rem;
      border-bottom: 1px solid #1a1d29;
    }
    .area-badge-preview {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: 9999px;
      font-size: 0.82rem;
      font-weight: 700;
      color: #ffffff;
    }

    .icon-modal-backdrop {
      display: none;
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(4px);
      z-index: 9999;
      align-items: center;
      justify-content: center;
      padding: 1rem;
    }
    .icon-modal {
      background: #14161f;
      border: 1px solid #272a37;
      border-radius: 16px;
      max-width: 680px;
      width: 100%;
      max-height: 85vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.75);
    }
    .icon-modal-header {
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid #232634;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .icon-modal-body {
      padding: 1.5rem;
      overflow-y: auto;
      flex: 1;
    }
    .icon-search-bar {
      width: 100%;
      background: #0b0c10;
      border: 1px solid #272a37;
      padding: 0.75rem 1rem;
      border-radius: 8px;
      color: #ffffff;
      font-size: 0.9rem;
      margin-bottom: 1rem;
      box-sizing: border-box;
    }
    .icon-cat-bar {
      display: flex;
      gap: 0.5rem;
      overflow-x: auto;
      padding-bottom: 0.65rem;
      margin-bottom: 1.25rem;
      scrollbar-width: thin;
    }
    .icon-cat-btn {
      background: #0e0f15;
      border: 1px solid #272a37;
      color: #a1a1aa;
      padding: 0.4rem 0.85rem;
      border-radius: 20px;
      font-size: 0.78rem;
      white-space: nowrap;
      cursor: pointer;
      transition: all 0.15s ease;
      font-family: inherit;
    }
    .icon-cat-btn:hover {
      background: #181922;
      color: #ffffff;
      border-color: #3f3f46;
    }
    .icon-cat-btn.active {
      background: ${s.colore_primario || "#D98295"};
      border-color: ${s.colore_primario || "#D98295"};
      color: #121214;
      font-weight: 700;
    }
    .icon-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
      gap: 0.75rem;
      max-height: 400px;
      overflow-y: auto;
      padding-right: 4px;
    }
    .icon-empty-notice {
      grid-column: 1 / -1;
      text-align: center;
      color: #71717a;
      padding: 2.5rem;
      font-size: 0.9rem;
    }
    .icon-choice-card {
      background: #0e0f15;
      border: 1px solid #222533;
      border-radius: 10px;
      padding: 0.85rem 0.5rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.45rem;
      cursor: pointer;
      color: #a1a1aa;
      transition: all 0.15s ease;
      text-align: center;
      font-size: 0.75rem;
    }
    .icon-choice-card:hover {
      background: #181922;
      border-color: ${s.colore_primario || "#D98295"};
      color: #ffffff;
      transform: translateY(-2px);
    }
    .icon-choice-card svg {
      width: 24px;
      height: 24px;
      stroke: currentColor;
    }
    .icon-choice-card span {
      line-height: 1.2;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }
    .emoji-preview-lg {
      font-size: 24px;
      line-height: 1;
    }
    .emoji-badge-span {
      font-size: 20px;
      line-height: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .save-bar {
      position: sticky;
      bottom: 1.5rem;
      background: #14161f;
      border: 1px solid #272a37;
      border-radius: 12px;
      padding: 1rem 1.5rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
      z-index: 40;
    }
    .btn-save {
      background: ${s.colore_primario || "#D98295"};
      color: #121214;
      font-weight: 700;
      border: none;
      padding: 0.75rem 1.75rem;
      border-radius: 8px;
      font-size: 0.95rem;
      cursor: pointer;
      transition: filter 0.15s;
    }
    .btn-save:hover { filter: brightness(1.1); }
  </style>`;
}
