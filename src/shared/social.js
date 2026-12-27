// src/shared/social.js
// Pacchetto H - LINK SOCIAL dell'associazione: si cambiano da 6.2 (scheda «Canali social»), senza toccare il codice.
// Compaiono nel piè di pagina delle pagine pubbliche (moduli, accesso, documenti legali) e in fondo alle email.
// Pacchetto H-bis: icone anche in 6.2 e «Altri social» liberi (nome + indirizzo), salvati in JSON nella chiave social_altri.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SVG = (d, px = 20) => `<svg width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;

// Disegni (tratti semplici, in stile Lucide) usati sia per i 4 social fissi sia per riconoscere gli «altri»
const DISEGNI = {
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor"/>',
  facebook: '<path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V10H6.5v3.5H9V21h3.5v-7.5H15l.5-3.5h-3V7a1 1 0 0 1 1-1H15z"/>',
  tiktok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.4 2.6 2.1 4.3 5 4.6"/>',
  youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/>',
  whatsapp: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/><path d="M9.5 9.5c.3 1.8 1.7 3.6 3.6 4.4l1-1 1.6.8c-.2 1-1 1.6-2 1.5-2.9-.4-5.3-2.8-5.7-5.7-.1-1 .5-1.8 1.5-2l.8 1.6z"/>',
  telegram: '<path d="M21 4 3 11l6 2.2L18 7l-7 7.5V20l3.2-3.6L18 19z"/>',
  x: '<path d="M4 4l16 16M20 4 4 20"/>',
  threads: '<path d="M16.5 11.2c-.4-3-2.6-4.2-4.6-4.2-2.8 0-4.9 2.2-4.9 5.3S9 17.5 12 17.5c2.3 0 4-1.4 4-3.4 0-2.3-2.3-3.1-4.4-2.7-1.4.3-2.1 1.2-2 2.1.1 1 1.1 1.6 2.2 1.5 1.9-.1 2.7-1.7 2.7-4"/><path d="M19.5 7.5A9 9 0 1 0 21 12"/>',
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/>',
  spotify: '<circle cx="12" cy="12" r="9"/><path d="M7.5 9.5c3-1 6.5-.7 9 .8M8 12.6c2.5-.7 5.2-.4 7.3.8M8.6 15.4c2-.5 4-.3 5.6.6"/>',
  bluesky: '<path d="M12 11c-1.5-3-4.5-6-7-6-1 0-1 1.5-1 2.5S4.5 12 7 12c-2.5.5-3 2.5-1.5 4 2 2 4.5.5 6.5-3 2 3.5 4.5 5 6.5 3 1.5-1.5 1-3.5-1.5-4 2.5 0 3-3.5 3-4.5S20 5 19 5c-2.5 0-5.5 3-7 6z"/>',
  pinterest: '<circle cx="12" cy="12" r="9"/><path d="M11 8.5c3-1 5 .8 4.5 3.2-.4 2-2 2.8-3.2 2.3M11.5 10 9.5 20"/>',
  twitch: '<path d="M4 3h16v11l-4 4h-4l-3 3v-3H5V3z"/><path d="M11 8v4M15 8v4"/>',
  sito: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'
};

// Riconoscimento automatico dell'icona degli «altri social» dall'indirizzo
const RICONOSCI = [
  [/(^|\.)(whatsapp\.com|wa\.me)$/i, 'whatsapp'], [/(^|\.)(t\.me|telegram\.(me|org))$/i, 'telegram'],
  [/(^|\.)(x\.com|twitter\.com)$/i, 'x'], [/(^|\.)threads\.(net|com)$/i, 'threads'], [/(^|\.)linkedin\.com$/i, 'linkedin'],
  [/(^|\.)spotify\.com$/i, 'spotify'], [/(^|\.)bsky\.app$/i, 'bluesky'], [/(^|\.)pinterest\.[a-z.]+$/i, 'pinterest'],
  [/(^|\.)twitch\.tv$/i, 'twitch'], [/(^|\.)instagram\.com$/i, 'instagram'], [/(^|\.)facebook\.com$/i, 'facebook'],
  [/(^|\.)tiktok\.com$/i, 'tiktok'], [/(^|\.)(youtube\.com|youtu\.be)$/i, 'youtube']
];
export function iconaDaUrl(url) {
  let host = '';
  try { host = new URL(url).hostname; } catch (_) { return 'sito'; }
  const r = RICONOSCI.find(([re]) => re.test(host));
  return r ? r[1] : 'sito';
}

export const SOCIAL = [
  { id: 'instagram', nome: 'Instagram', esempio: 'https://www.instagram.com/nomeprofilo/', icona: SVG(DISEGNI.instagram) },
  { id: 'facebook', nome: 'Facebook', esempio: 'https://www.facebook.com/nomepagina', icona: SVG(DISEGNI.facebook) },
  { id: 'tiktok', nome: 'TikTok', esempio: 'https://www.tiktok.com/@nomeprofilo', icona: SVG(DISEGNI.tiktok) },
  { id: 'youtube', nome: 'YouTube', esempio: 'https://www.youtube.com/@nomecanale', icona: SVG(DISEGNI.youtube) }
];

export const SOCIAL_PREDEFINITI = {
  social_instagram: 'https://www.instagram.com/cervelliinaffitto.aps/',
  social_facebook: 'https://www.facebook.com/profile.php?id=61587046127487',
  social_tiktok: 'https://www.tiktok.com/@cervelli.in.affitto.aps'
};

export const MAX_ALTRI_SOCIAL = 8;
export const CHIAVI_SOCIAL = [...SOCIAL.map(s => 'social_' + s.id), 'social_altri'];

const URL_OK = /^https:\/\/[^\s"'<>]+$/i;

// «Altri social»: [{ nome, url }] letti dal JSON salvato (righe incomplete o non https scartate)
export function altriSocial(settings) {
  let l = [];
  try { l = JSON.parse((settings && settings.social_altri) || '[]'); } catch (_) { l = []; }
  return (Array.isArray(l) ? l : [])
    .map(x => ({ nome: String((x && x.nome) || '').trim().slice(0, 40), url: String((x && x.url) || '').trim().slice(0, 300) }))
    .filter(x => x.nome && URL_OK.test(x.url))
    .slice(0, MAX_ALTRI_SOCIAL);
}

export function linkSocial(settings) {
  const s = settings || {};
  const fissi = SOCIAL.map(x => ({ ...x, url: String(s['social_' + x.id] || '').trim() })).filter(x => URL_OK.test(x.url));
  const altri = altriSocial(s).map(x => ({ id: 'altro', nome: x.nome, url: x.url, icona: SVG(DISEGNI[iconaDaUrl(x.url)]) }));
  return [...fissi, ...altri];
}

export function iconeSocialHtml(settings) {
  const l = linkSocial(settings);
  if (!l.length) return '';
  return `<nav class="social" aria-label="I nostri canali social">${l.map(x =>
    `<a class="social-link" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" title="${esc(x.nome)}" aria-label="${esc(x.nome)} (si apre in una nuova scheda)">${x.icona}</a>`).join('')}</nav>`;
}

export const STILE_SOCIAL = `
    .social { display:flex; justify-content:center; flex-wrap:wrap; gap:0.6rem; margin:0.25rem 0 0.75rem; }
    .social-link { display:inline-flex; align-items:center; justify-content:center; width:2.5rem; height:2.5rem; border-radius:999px; border:1px solid var(--border); color:var(--text) !important; background:var(--card); text-decoration:none; transition:border-color .15s, transform .15s; }
    .social-link:hover { border-color:var(--primary); transform:translateY(-1px); }
    .social-link:focus-visible { outline:3px solid #60A5FA; outline-offset:2px; }`;

// Email: pulsanti di testo (Gmail e Outlook bloccano le icone SVG)
export function socialEmailHtml(settings, colore = '#52525b') {
  const l = linkSocial(settings);
  if (!l.length) return '';
  return `<p style="margin:0 0 10px;font-size:13px;color:#3f3f46;">Seguici:&nbsp; ${l.map(x =>
    `<a href="${esc(x.url)}" style="display:inline-block;margin:2px 3px;padding:5px 11px;border:1px solid ${colore};border-radius:999px;color:${colore};text-decoration:none;font-weight:bold;font-size:12px;">${esc(x.nome)}</a>`).join('')}</p>`;
}

// Scheda di 6.2 (il numero della scheda lo mette la pagina in automatico)
export function cardSocial(settings, coloreIcona = '#D98295') {
  const s = settings || {};
  // Nella scheda si rivedono tutte le righe salvate, anche quelle da correggere (indirizzo senza https://)
  let altri = [];
  try { altri = JSON.parse(s.social_altri || '[]'); } catch (_) { altri = []; }
  altri = (Array.isArray(altri) ? altri : []).slice(0, MAX_ALTRI_SOCIAL).map(x => ({ nome: String((x && x.nome) || ''), url: String((x && x.url) || '') }));
  const rigaAltro = (x = { nome: '', url: '' }) => `
          <div class="soc-altro" style="display:grid;grid-template-columns:2.25rem 1fr 2fr auto;gap:0.6rem;align-items:center;margin-bottom:0.6rem;">
            <span class="soc-ico" aria-hidden="true" style="display:inline-flex;justify-content:center;color:${esc(coloreIcona)};">${SVG(DISEGNI[x.url ? iconaDaUrl(x.url) : 'sito'], 22)}</span>
            <input type="text" class="form-input soc-nome" maxlength="40" value="${esc(x.nome)}" placeholder="Nome (es. Canale WhatsApp)" aria-label="Nome del social" />
            <input type="url" class="form-input soc-url" pattern="https://.*" maxlength="300" value="${esc(x.url)}" placeholder="https://..." aria-label="Indirizzo completo del social" inputmode="url" autocomplete="off" />
            <button type="button" class="soc-togli" aria-label="Togli questo social" title="Togli" style="background:none;border:1px solid #3f3f46;color:#f87171;border-radius:8px;padding:0.45rem 0.7rem;cursor:pointer;">✕</button>
          </div>`;
  return `
      <div class="brand-card" id="canali-social">
        <div class="brand-card-title">
          <svg width="22" height="22" fill="none" stroke="${esc(coloreIcona)}" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>
          <span>Canali social</span>
        </div>
        <div class="brand-card-subtitle">Le icone compaiono in fondo alle pagine pubbliche (moduli, accesso, documenti legali) e come pulsanti in fondo a tutte le email. Lascia vuoto un campo per non mostrare quel social. Serve l'indirizzo completo, che inizia con https://</div>
        <div class="form-grid-2">
          ${SOCIAL.map(x => `
          <div class="form-group">
            <label class="form-label" for="f62_social_${x.id}" style="display:flex;align-items:center;gap:0.45rem;"><span aria-hidden="true" style="display:inline-flex;color:${esc(coloreIcona)};">${x.icona}</span>${x.nome}</label>
            <input id="f62_social_${x.id}" type="url" name="social_${x.id}" class="form-input" value="${esc(s['social_' + x.id] || '')}" placeholder="${esc(x.esempio)}" pattern="https://.*" inputmode="url" autocomplete="off" />
          </div>`).join('')}
        </div>
        <div style="margin-top:1.25rem;padding-top:1rem;border-top:1px solid #232634;">
          <div class="form-label" id="soc-altri-titolo" style="margin-bottom:0.25rem;">Altri social</div>
          <div class="brand-card-subtitle" style="margin-bottom:0.85rem;">Per i canali nuovi (Canale WhatsApp, Telegram, Threads, X, LinkedIn, Spotify…), fino a ${MAX_ALTRI_SOCIAL}. L'icona si riconosce dall'indirizzo; se il social non è tra quelli noti compare il simbolo del collegamento 🔗.</div>
          <div id="soc-altri" role="group" aria-labelledby="soc-altri-titolo">${altri.map(rigaAltro).join('')}</div>
          <button type="button" id="soc-aggiungi" class="form-input" style="width:auto;cursor:pointer;font-weight:600;">➕ Aggiungi un altro social</button>
          <input type="hidden" name="social_altri" id="soc-altri-json" value="${esc(JSON.stringify(altri))}" />
          <template id="soc-modello">${rigaAltro()}</template>
        </div>
        <script>
          (function () {
            var box = document.getElementById('soc-altri'), json = document.getElementById('soc-altri-json');
            var ICONE = ${JSON.stringify(Object.fromEntries(Object.entries(DISEGNI).map(([k, d]) => [k, SVG(d, 22)])))};
            var REGOLE = ${JSON.stringify(RICONOSCI.map(([re, k]) => [re.source, k]))};
            function icona(u) { var h = ''; try { h = new URL(u).hostname; } catch (e) { return 'sito'; } for (var i = 0; i < REGOLE.length; i++) if (new RegExp(REGOLE[i][0], 'i').test(h)) return REGOLE[i][1]; return 'sito'; }
            function aggiorna() {
              var l = [];
              box.querySelectorAll('.soc-altro').forEach(function (r) {
                var n = r.querySelector('.soc-nome').value.trim(), u = r.querySelector('.soc-url').value.trim();
                r.querySelector('.soc-ico').innerHTML = ICONE[icona(u)];
                if (n || u) l.push({ nome: n, url: u });
              });
              json.value = JSON.stringify(l);
              document.getElementById('soc-aggiungi').style.display = box.children.length >= ${MAX_ALTRI_SOCIAL} ? 'none' : '';
            }
            box.addEventListener('input', aggiorna);
            box.addEventListener('click', function (ev) { var b = ev.target.closest('.soc-togli'); if (b) { b.closest('.soc-altro').remove(); aggiorna(); } });
            document.getElementById('soc-aggiungi').addEventListener('click', function () {
              box.appendChild(document.getElementById('soc-modello').content.cloneNode(true)); aggiorna();
              var n = box.querySelectorAll('.soc-nome'); n[n.length - 1].focus();
            });
            aggiorna();
          })();
        </script>
      </div>`;
}
