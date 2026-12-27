// src/shared/social.js
// Pacchetto H - LINK SOCIAL dell'associazione: si cambiano da 6.2 (scheda 4), senza toccare il codice.
// Compaiono nel piè di pagina delle pagine pubbliche (moduli, accesso, documenti legali) e in fondo alle email.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Icone disegnate a linea, con il colore del testo (leggibili in tema chiaro e scuro)
const SVG = (d) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;

export const SOCIAL = [
  { id: 'instagram', nome: 'Instagram', esempio: 'https://www.instagram.com/nomeprofilo/', icona: SVG('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor"/>') },
  { id: 'facebook', nome: 'Facebook', esempio: 'https://www.facebook.com/nomepagina', icona: SVG('<path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V10H6.5v3.5H9V21h3.5v-7.5H15l.5-3.5h-3V7a1 1 0 0 1 1-1H15z"/>') },
  { id: 'tiktok', nome: 'TikTok', esempio: 'https://www.tiktok.com/@nomeprofilo', icona: SVG('<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.4 2.6 2.1 4.3 5 4.6"/>') },
  { id: 'youtube', nome: 'YouTube', esempio: 'https://www.youtube.com/@nomecanale', icona: SVG('<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/>') }
];

// Valori iniziali di Cervelli in Affitto APS (comunicati il 25/12/2026): restano modificabili da 6.2
export const SOCIAL_PREDEFINITI = {
  social_instagram: 'https://www.instagram.com/cervelliinaffitto.aps/',
  social_facebook: 'https://www.facebook.com/profile.php?id=61587046127487',
  social_tiktok: 'https://www.tiktok.com/@cervelli.in.affitto.aps'
};

export const CHIAVI_SOCIAL = SOCIAL.map(s => 'social_' + s.id);

// Solo indirizzi https completi: un campo vuoto o scritto male non mostra l'icona
export function linkSocial(settings) {
  const s = settings || {};
  return SOCIAL.map(x => ({ ...x, url: String(s['social_' + x.id] || '').trim() }))
    .filter(x => /^https:\/\/[^\s"'<>]+$/i.test(x.url));
}

// Pagine web: icone rotonde con nome leggibile dagli screen reader; si aprono in una nuova scheda
export function iconeSocialHtml(settings) {
  const l = linkSocial(settings);
  if (!l.length) return '';
  return `<nav class="social" aria-label="I nostri canali social">${l.map(x =>
    `<a class="social-link" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" title="${x.nome}" aria-label="${x.nome} (si apre in una nuova scheda)">${x.icona}</a>`).join('')}</nav>`;
}

// Stile delle icone (da mettere nello <style> della pagina, usa le variabili del tema della pagina)
export const STILE_SOCIAL = `
    .social { display:flex; justify-content:center; gap:0.6rem; margin:0.25rem 0 0.75rem; }
    .social-link { display:inline-flex; align-items:center; justify-content:center; width:2.5rem; height:2.5rem; border-radius:999px; border:1px solid var(--border); color:var(--text) !important; background:var(--card); text-decoration:none; transition:border-color .15s, transform .15s; }
    .social-link:hover { border-color:var(--primary); transform:translateY(-1px); }
    .social-link:focus-visible { outline:3px solid #60A5FA; outline-offset:2px; }`;

// Email: molte caselle (Gmail, Outlook) non mostrano le icone SVG, quindi nelle email i social sono pulsanti di testo
export function socialEmailHtml(settings, colore = '#52525b') {
  const l = linkSocial(settings);
  if (!l.length) return '';
  return `<p style="margin:0 0 10px;font-size:13px;color:#3f3f46;">Seguici:&nbsp; ${l.map(x =>
    `<a href="${esc(x.url)}" style="display:inline-block;margin:2px 3px;padding:5px 11px;border:1px solid ${colore};border-radius:999px;color:${colore};text-decoration:none;font-weight:bold;font-size:12px;">${x.nome}</a>`).join('')}</p>`;
}

// 6.2 - scheda «4. Canali social»
export function cardSocial(settings, coloreIcona = '#D98295') {
  const s = settings || {};
  return `
      <div class="brand-card" id="canali-social">
        <div class="brand-card-title">
          <svg width="22" height="22" fill="none" stroke="${esc(coloreIcona)}" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>
          <span>4. Canali social</span>
        </div>
        <div class="brand-card-subtitle">Le icone compaiono in fondo alle pagine pubbliche (moduli, accesso, documenti legali) e come pulsanti in fondo a tutte le email. Lascia vuoto un campo per non mostrare quel social. Serve l'indirizzo completo, che inizia con https://</div>
        <div class="form-grid-2">
          ${SOCIAL.map(x => `
          <div class="form-group">
            <label class="form-label" for="f62_social_${x.id}">${x.nome}</label>
            <input id="f62_social_${x.id}" type="url" name="social_${x.id}" class="form-input" value="${esc(s['social_' + x.id] || '')}" placeholder="${esc(x.esempio)}" pattern="https://.*" inputmode="url" autocomplete="off" />
          </div>`).join('')}
        </div>
      </div>`;
}
