// src/area5-sistema/5-2-aspetto-brand.js
// Sezione 5.2: Aspetto, Colori Macro-Aree, Icone & Regolazione Logo (Bibbia v2.4)

export function renderAspettoBrandView(settings = {}, messaggi = {}) {
  const s = {
    nome_aps: settings.nome_aps || "Cervelli in Affitto APS",
    email_contatto: settings.email_contatto || "info@cervelliinaffitto-aps.it",
    dominio_ufficiale: settings.dominio_ufficiale || "cervelliinaffitto-aps.it",
    logo_url: settings.logo_url || "https://lh3.googleusercontent.com/d/1h-xfyBoxK5TuAsx-FamJIXf3nFh7FVoO",
    logo_size: settings.logo_size || "48",
    logo_zoom: settings.logo_zoom || "140",
    colore_primario: settings.colore_primario || "#D98295",
    colore_area1: settings.colore_area1 || "#1E40AF",
    colore_area2: settings.colore_area2 || "#15803D",
    colore_area3: settings.colore_area3 || "#881337",
    colore_area4: settings.colore_area4 || "#6B21A8",
    colore_area5: settings.colore_area5 || "#334155",
    icona_area1: settings.icona_area1 || "users",
    icona_area2: settings.icona_area2 || "calendar",
    icona_area3: settings.icona_area3 || "masks",
    icona_area4: settings.icona_area4 || "palette",
    icona_area5: settings.icona_area5 || "settings"
  };

  const alertSuccess = messaggi.success ? `
    <div style="background: rgba(34, 197, 94, 0.15); border: 1px solid #22c55e; color: #4ade80; padding: 1rem 1.25rem; border-radius: 8px; margin-bottom: 1.5rem; font-size: 0.95rem;">
      <strong>Modifiche salvate!</strong> Le nuove impostazioni grafiche, il ritaglio del logo e le icone sono attive.
    </div>
  ` : "";

  return `
    <div style="max-width: 1100px; margin: 0 auto;">
      <div style="margin-bottom: 2rem;">
        <h1 style="font-size: 1.75rem; font-weight: 700; color: #fff; margin-bottom: 0.35rem;">5.2 Aspetto, Colori & Brand</h1>
        <p style="color: #a1a1aa; font-size: 0.95rem;">Personalizza l'identità visiva, la regolazione del logo e le icone delle 5 Macro-Aree senza toccare il codice.</p>
      </div>

      ${alertSuccess}

      <form method="POST" action="/admin/salva-impostazioni">
        
        <!-- SCHEDA 1: REGOLAZIONE AVANZATA LOGO -->
        <div style="background: #1a1a1e; border: 1px solid #27272a; border-radius: 12px; padding: 1.75rem; margin-bottom: 2rem;">
          <h2 style="font-size: 1.2rem; color: #fff; margin-bottom: 0.35rem;">Logo Ufficiale & Regolazione Ottica</h2>
          <p style="color: #a1a1aa; font-size: 0.85rem; margin-bottom: 1.5rem;">Compensa i bordi trasparenti dell'immagine PNG senza dover ritagliare il file originale.</p>

          <div style="display: grid; grid-template-columns: 1fr 300px; gap: 2rem; align-items: center;">
            <div style="display: flex; flex-direction: column; gap: 1.25rem;">
              <div>
                <label style="display: block; font-size: 0.85rem; color: #a1a1aa; margin-bottom: 0.4rem;">URL Immagine Logo (Google Drive o web)</label>
                <input type="text" id="input-logo-url" name="logo_url" value="${s.logo_url}" style="width: 100%; background: #121214; border: 1px solid #27272a; color: #fff; padding: 10px 12px; border-radius: 6px; font-size: 0.9rem;" />
              </div>

              <div>
                <div style="display: flex; justify-content: space-between; font-size: 0.85rem; margin-bottom: 0.4rem;">
                  <span style="color: #a1a1aa;">Dimensione box logo: <strong id="lbl-size" style="color: #fff;">${s.logo_size}px</strong></span>
                  <span style="color: #71717a;">Consigliato: 44px - 56px</span>
                </div>
                <input type="range" id="range-size" name="logo_size" min="32" max="80" value="${s.logo_size}" style="width: 100%; accent-color: #D98295;" />
              </div>

              <div>
                <div style="display: flex; justify-content: space-between; font-size: 0.85rem; margin-bottom: 0.4rem;">
                  <span style="color: #a1a1aa;">Zoom / Ritaglio interno: <strong id="lbl-zoom" style="color: #fff;">${s.logo_zoom}%</strong></span>
                  <span style="color: #71717a;">Ingrandisce il cervello eliminando la trasparenza</span>
                </div>
                <input type="range" id="range-zoom" name="logo_zoom" min="100" max="220" value="${s.logo_zoom}" style="width: 100%; accent-color: #D98295;" />
              </div>
            </div>

            <!-- ANTEPRIMA DAL VIVO DEL LOGO NELLA BARRA SCURA -->
            <div style="background: #121214; border: 1px solid #27272a; border-radius: 10px; padding: 1.25rem; text-align: center;">
              <div style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.5px; color: #71717a; margin-bottom: 1rem;">Anteprima Sidebar</div>
              <div style="display: flex; align-items: center; justify-content: center; height: 90px; background: #18181b; border-radius: 8px; border: 1px dashed #27272a;">
                <div id="preview-logo-box" style="width: ${s.logo_size}px; height: ${s.logo_size}px; overflow: hidden; display: flex; align-items: center; justify-content: center; border-radius: 8px; background: rgba(255,255,255,0.03);">
                  <img id="preview-logo-img" src="${s.logo_url}" style="width: 100%; height: 100%; object-fit: contain; transform: scale(${parseInt(s.logo_zoom, 10) / 100}); transition: transform 0.1s ease;" alt="Logo Preview" />
                </div>
              </div>
              <div style="font-size: 0.8rem; color: #a1a1aa; margin-top: 0.75rem;">Resa visiva nella barra</div>
            </div>
          </div>
        </div>

        <!-- SCHEDA 2: ICONE DELLE 5 MACRO-AREE -->
        <div style="background: #1a1a1e; border: 1px solid #27272a; border-radius: 12px; padding: 1.75rem; margin-bottom: 2rem;">
          <h2 style="font-size: 1.2rem; color: #fff; margin-bottom: 0.35rem;">Icone Ufficiali Macro-Aree</h2>
          <p style="color: #a1a1aa; font-size: 0.85rem; margin-bottom: 1.5rem;">Scegli la grafica identificativa che compare nella barra laterale per ciascun gruppo di lavoro.</p>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 1rem;">
            ${renderIconSelector('1', 'Macro-Area 1: Soci', 'icona_area1', s.icona_area1, s.colore_area1)}
            ${renderIconSelector('2', 'Macro-Area 2: Corsi', 'icona_area2', s.icona_area2, s.colore_area2)}
            ${renderIconSelector('3', 'Macro-Area 3: Eventi & Casse', 'icona_area3', s.icona_area3, s.colore_area3)}
            ${renderIconSelector('4', 'Macro-Area 4: Builder', 'icona_area4', s.icona_area4, s.colore_area4)}
            ${renderIconSelector('5', 'Macro-Area 5: Sistema', 'icona_area5', s.icona_area5, s.colore_area5)}
          </div>
        </div>

        <!-- SCHEDA 3: PALETTE COLORI ISTITUZIONALE (BIBBIA v2.4) -->
        <div style="background: #1a1a1e; border: 1px solid #27272a; border-radius: 12px; padding: 1.75rem; margin-bottom: 2rem;">
          <h2 style="font-size: 1.2rem; color: #fff; margin-bottom: 0.35rem;">Colori Istituzionali & Macro-Aree</h2>
          <p style="color: #a1a1aa; font-size: 0.85rem; margin-bottom: 1.5rem;">I codici colore ufficiali definiti nella Bibbia per identificare a colpo d'occhio le aree operative.</p>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 1.25rem;">
            <div>
              <label style="display: block; font-size: 0.8rem; color: #a1a1aa; margin-bottom: 0.4rem;">Brand Primario</label>
              <div style="display: flex; gap: 0.5rem; align-items: center;">
                <input type="color" name="colore_primario" value="${s.colore_primario}" style="width: 40px; height: 38px; border: none; background: transparent; cursor: pointer;" />
                <input type="text" value="${s.colore_primario}" readonly style="width: 80px; background: #121214; border: 1px solid #27272a; color: #a1a1aa; padding: 6px; font-size: 0.8rem; border-radius: 4px;" />
              </div>
            </div>
            <div>
              <label style="display: block; font-size: 0.8rem; color: #a1a1aa; margin-bottom: 0.4rem;">Area 1 (Blu Soci)</label>
              <div style="display: flex; gap: 0.5rem; align-items: center;">
                <input type="color" name="colore_area1" value="${s.colore_area1}" style="width: 40px; height: 38px; border: none; background: transparent; cursor: pointer;" />
                <input type="text" value="${s.colore_area1}" readonly style="width: 80px; background: #121214; border: 1px solid #27272a; color: #a1a1aa; padding: 6px; font-size: 0.8rem; border-radius: 4px;" />
              </div>
            </div>
            <div>
              <label style="display: block; font-size: 0.8rem; color: #a1a1aa; margin-bottom: 0.4rem;">Area 2 (Verde Corsi)</label>
              <div style="display: flex; gap: 0.5rem; align-items: center;">
                <input type="color" name="colore_area2" value="${s.colore_area2}" style="width: 40px; height: 38px; border: none; background: transparent; cursor: pointer;" />
                <input type="text" value="${s.colore_area2}" readonly style="width: 80px; background: #121214; border: 1px solid #27272a; color: #a1a1aa; padding: 6px; font-size: 0.8rem; border-radius: 4px;" />
              </div>
            </div>
            <div>
              <label style="display: block; font-size: 0.8rem; color: #a1a1aa; margin-bottom: 0.4rem;">Area 3 (Amaranto Eventi)</label>
              <div style="display: flex; gap: 0.5rem; align-items: center;">
                <input type="color" name="colore_area3" value="${s.colore_area3}" style="width: 40px; height: 38px; border: none; background: transparent; cursor: pointer;" />
                <input type="text" value="${s.colore_area3}" readonly style="width: 80px; background: #121214; border: 1px solid #27272a; color: #a1a1aa; padding: 6px; font-size: 0.8rem; border-radius: 4px;" />
              </div>
            </div>
            <div>
              <label style="display: block; font-size: 0.8rem; color: #a1a1aa; margin-bottom: 0.4rem;">Area 4 (Viola Builder)</label>
              <div style="display: flex; gap: 0.5rem; align-items: center;">
                <input type="color" name="colore_area4" value="${s.colore_area4}" style="width: 40px; height: 38px; border: none; background: transparent; cursor: pointer;" />
                <input type="text" value="${s.colore_area4}" readonly style="width: 80px; background: #121214; border: 1px solid #27272a; color: #a1a1aa; padding: 6px; font-size: 0.8rem; border-radius: 4px;" />
              </div>
            </div>
            <div>
              <label style="display: block; font-size: 0.8rem; color: #a1a1aa; margin-bottom: 0.4rem;">Area 5 (Ardesia Sistema)</label>
              <div style="display: flex; gap: 0.5rem; align-items: center;">
                <input type="color" name="colore_area5" value="${s.colore_area5}" style="width: 40px; height: 38px; border: none; background: transparent; cursor: pointer;" />
                <input type="text" value="${s.colore_area5}" readonly style="width: 80px; background: #121214; border: 1px solid #27272a; color: #a1a1aa; padding: 6px; font-size: 0.8rem; border-radius: 4px;" />
              </div>
            </div>
          </div>
        </div>

        <!-- SCHEDA 4: DATI ISTITUZIONALI -->
        <div style="background: #1a1a1e; border: 1px solid #27272a; border-radius: 12px; padding: 1.75rem; margin-bottom: 2rem;">
          <h2 style="font-size: 1.2rem; color: #fff; margin-bottom: 0.35rem;">Dati Associazione & Contatti</h2>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.25rem; margin-top: 1rem;">
            <div>
              <label style="display: block; font-size: 0.85rem; color: #a1a1aa; margin-bottom: 0.4rem;">Denominazione APS Ufficiale</label>
              <input type="text" name="nome_aps" value="${s.nome_aps}" required style="width: 100%; background: #121214; border: 1px solid #27272a; color: #fff; padding: 10px 12px; border-radius: 6px;" />
            </div>
            <div>
              <label style="display: block; font-size: 0.85rem; color: #a1a1aa; margin-bottom: 0.4rem;">Dominio Ufficiale</label>
              <input type="text" name="dominio_ufficiale" value="${s.dominio_ufficiale}" required style="width: 100%; background: #121214; border: 1px solid #27272a; color: #fff; padding: 10px 12px; border-radius: 6px;" />
            </div>
            <div>
              <label style="display: block; font-size: 0.85rem; color: #a1a1aa; margin-bottom: 0.4rem;">Email Istituzionale</label>
              <input type="email" name="email_contatto" value="${s.email_contatto}" required style="width: 100%; background: #121214; border: 1px solid #27272a; color: #fff; padding: 10px 12px; border-radius: 6px;" />
            </div>
          </div>
        </div>

        <!-- PULSANTE SALVATAGGIO -->
        <div style="display: flex; justify-content: flex-end; gap: 1rem; margin-bottom: 3rem;">
          <a href="/admin?view=dashboard" style="background: transparent; border: 1px solid #27272a; color: #a1a1aa; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-size: 0.95rem;">Annulla</a>
          <button type="submit" style="background: #D98295; color: #fff; border: none; padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 0.95rem; cursor: pointer;">Salva Impostazioni & Aggiorna D1</button>
        </div>
      </form>
    </div>

    <!-- SCRIPT CLIENT PER L'ANTEPRIMA DINAMICA DELLO ZOOM/RITAGLIO -->
    <script>
      (function() {
        const rSize = document.getElementById('range-size');
        const rZoom = document.getElementById('range-zoom');
        const lSize = document.getElementById('lbl-size');
        const lZoom = document.getElementById('lbl-zoom');
        const box = document.getElementById('preview-logo-box');
        const img = document.getElementById('preview-logo-img');
        const urlInput = document.getElementById('input-logo-url');

        function update() {
          if (rSize && lSize && box) {
            const sizeVal = rSize.value;
            lSize.innerText = sizeVal + 'px';
            box.style.width = sizeVal + 'px';
            box.style.height = sizeVal + 'px';
          }
          if (rZoom && lZoom && img) {
            const zoomVal = rZoom.value;
            lZoom.innerText = zoomVal + '%';
            img.style.transform = 'scale(' + (zoomVal / 100) + ')';
          }
          if (urlInput && img && urlInput.value) {
            img.src = urlInput.value;
          }
        }

        if (rSize) rSize.addEventListener('input', update);
        if (rZoom) rZoom.addEventListener('input', update);
        if (urlInput) urlInput.addEventListener('change', update);
      })();
    </script>
  `;
}

// Funzione ausiliaria per la scelta delle icone
function renderIconSelector(areaNum, label, fieldName, currentVal, accentColor) {
  const options = [
    { id: 'users', name: 'Soci (Due Persone)' },
    { id: 'calendar', name: 'Calendario (Corsi)' },
    { id: 'masks', name: 'Maschere (Teatro)' },
    { id: 'ticket', name: 'Biglietto (Eventi)' },
    { id: 'palette', name: 'Tavolozza (Builder)' },
    { id: 'settings', name: 'Ingranaggio (Sistema)' },
    { id: 'book', name: 'Libro Soci (Atti)' },
    { id: 'shield', name: 'Scudo (Sicurezza)' }
  ];

  const optsHtml = options.map(opt => `
    <option value="${opt.id}" ${currentVal === opt.id ? 'selected' : ''}>${opt.name}</option>
  `).join('');

  return `
    <div style="background: #141417; border: 1px solid #27272a; border-radius: 8px; padding: 1rem; border-top: 3px solid ${accentColor};">
      <div style="font-size: 0.85rem; font-weight: 600; color: #fff; margin-bottom: 0.5rem;">${label}</div>
      <select name="${fieldName}" style="width: 100%; background: #1a1a1e; border: 1px solid #27272a; color: #fff; padding: 8px; border-radius: 6px; font-size: 0.85rem;">
        ${optsHtml}
      </select>
    </div>
  `;
}

// Esportazione compatibile
export const renderThemeBuilderView = renderAspettoBrandView;
