// src/shared/notifiche-email-impagina.js
// MOTORE EMAIL · IMPAGINAZIONE: trasforma i blocchi di un template in un'email HTML con logo, colori e social da 6.2.
// PACCHETTO R2 (01/01/2027): diviso da notifiche-email.js senza cambiare il comportamento. Si importa sempre da notifiche-email.js.

import { testoSu, leggibileSu } from "./aspetto-temi.js";
import { socialEmailHtml } from "./social.js";
import { rigaDati } from "./dati-extra.js";

export const EMAIL_OK = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const NOME_APS = (settings) => settings.nome_aps || 'Cervelli in Affitto APS';

/* ============================================================
   4. IMPAGINAZIONE A BLOCCHI (usata anche dall'anteprima di 5.2)
   ============================================================ */

function coloreValido(c, riserva) { return /^#[0-9a-f]{6}$/i.test(c || '') ? c : riserva; }

function tabellaRiepilogo(righe) {
  const valide = (righe || []).filter(r => r && r[1] !== undefined && r[1] !== null && String(r[1]).trim() !== '').slice(0, 60);
  if (!valide.length) return '';
  return `<table style="width:100%;border-collapse:collapse;margin:8px 0 16px;">${valide.map(([k, v]) =>
    `<tr><td style="padding:6px 8px;border-bottom:1px solid #f0f0f2;color:#71717a;width:40%;vertical-align:top;">${esc(k)}</td><td style="padding:6px 8px;border-bottom:1px solid #f0f0f2;font-weight:bold;">${esc(v)}</td></tr>`).join('')}</table>`;
}

// Sostituisce {{variabile}} e {{campo:chiave}}; le variabili sconosciute diventano vuote
export function sostituisciVariabili(testo, variabili) {
  return String(testo ?? '').replace(/\{\{\s*([a-z_]+(?::[a-zA-Z0-9_\-]+)?)\s*\}\}/g, (_, nome) => {
    if (nome.startsWith('campo:')) { const v = (variabili.campi || {})[nome.slice(6)]; return v == null ? '' : String(v); }
    const v = variabili[nome];
    return v == null || typeof v === 'object' ? '' : String(v);
  });
}

function paragrafoHtml(testo, variabili) {
  // {{riepilogo}} dentro un paragrafo diventa la tabella; il resto è testo protetto
  return String(testo ?? '').split(/\{\{\s*riepilogo\s*\}\}/).map(p => {
    const t = esc(sostituisciVariabili(p, variabili)).replace(/\n/g, '<br>');
    return t.trim() ? `<p style="margin:0 0 12px;">${t}</p>` : '';
  }).join(tabellaRiepilogo(variabili.righe));
}

export function impaginaEmail(settingsTema, blocchi, variabili) {
  // Le email non dipendono dal tema di chi lavora: valori salvati in 6.2, tavolozza del tema chiaro (sfondo bianco).
  // Pacchetto H: impaginazione a tabelle (la reggono anche Outlook e le app di posta del cellulare), logo centrato
  // su una fascia nel colore del brand, titoli nel colore del brand, piè di pagina con social, contatti e privacy.
  const settings = (settingsTema && settingsTema._base) || settingsTema || {};
  const colore = coloreValido(settings.chiaro_colore_primario, coloreValido(settings.colore_primario, '#6B21A8'));
  const suColore = testoSu(colore), coloreTesto = leggibileSu(colore, '#ffffff');
  const nomeAps = esc(NOME_APS(settings));
  const payoff = esc(settings.payoff_aps || '');
  const toni = { info: ['#eff6ff', '#1e40af', '#bfdbfe'], ok: ['#f0fdf4', '#166534', '#bbf7d0'], attenzione: ['#fffbeb', '#92400e', '#fde68a'] };
  const font = "Arial,Helvetica,sans-serif";
  let anteprima = '';
  const corpo = (Array.isArray(blocchi) ? blocchi : []).map(b => {
    switch (b && b.t) {
      case 'titolo': { const t = esc(sostituisciVariabili(b.testo, variabili)); return t.trim() ? `<h1 style="margin:0 0 14px;font-family:${font};font-size:21px;line-height:1.3;color:${coloreTesto};">${t}</h1>` : ''; }
      case 'paragrafo': {
        if (!anteprima) anteprima = sostituisciVariabili(String(b.testo || '').replace(/\{\{\s*riepilogo\s*\}\}/g, ''), variabili).trim();
        return paragrafoHtml(b.testo, variabili);
      }
      case 'riepilogo': return tabellaRiepilogo(variabili.righe);
      case 'pulsante': {
        const url = sostituisciVariabili(b.url, variabili).trim();
        if (!/^https?:\/\//i.test(url)) return ''; // senza link valido il pulsante non compare
        return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 18px;"><tr><td style="border-radius:8px;background:${colore};">
          <a href="${esc(url)}" style="display:inline-block;padding:12px 22px;font-family:${font};font-size:15px;font-weight:bold;color:${suColore};text-decoration:none;border-radius:8px;">${esc(sostituisciVariabili(b.testo, variabili) || 'Apri')}</a></td></tr></table>`;
      }
      case 'riquadro': {
        const [sf, tx, bd] = toni[b.tono] || toni.info;
        const t = esc(sostituisciVariabili(b.testo, variabili)).replace(/\n/g, '<br>');
        return t.trim() ? `<div style="background:${sf};color:${tx};border:1px solid ${bd};border-left:4px solid ${tx};border-radius:8px;padding:12px 14px;margin:0 0 16px;">${t}</div>` : '';
      }
      case 'separatore': return '<hr style="border:none;border-top:1px solid #e4e4e7;margin:18px 0;">';
      default: return '';
    }
  }).join('\n');
  const logo = /^https:\/\//i.test(settings.logo_url || '')
    ? `<img src="${esc(settings.logo_url)}" alt="${nomeAps}" height="64" style="display:block;margin:0 auto 8px;height:64px;width:auto;max-width:240px;border:0;outline:none;">`
    : '';
  const dominio = String(settings.dominio_ufficiale || '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  const sito = /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(dominio) ? 'https://' + dominio : '';
  const email = EMAIL_OK.test(settings.email_contatto || '') ? settings.email_contatto : '';
  const contatti = [
    email ? `<a href="mailto:${esc(email)}" style="color:#3f3f46;text-decoration:underline;">${esc(email)}</a>` : '',
    sito ? `<a href="${sito}" style="color:#3f3f46;text-decoration:underline;">${esc(dominio)}</a>` : ''
  ].filter(Boolean).join(' &nbsp;·&nbsp; ');
  // Pacchetto H-bis: l'informativa sta sul gestionale (le pagine pubbliche sono lì), non sul sito principale
  const gestionale = String(settings.indirizzo_gestionale || '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  const basePubblica = /^[a-z0-9.-]+\.[a-z]{2,}(:\d+)?$/i.test(gestionale) ? 'https://' + gestionale : sito;
  const privacy = basePubblica ? `<a href="${basePubblica}/privacy" style="color:#52525b;text-decoration:underline;">Informativa privacy</a>` : 'Informativa privacy';
  const altriDati = rigaDati(settings, 'email', ' &nbsp;·&nbsp; ');
  // Testo di anteprima (quello che la casella mostra accanto all'oggetto): primo paragrafo, nascosto nel corpo
  const pre = esc(anteprima.replace(/\s+/g, ' ').slice(0, 140));
  return `<!DOCTYPE html><html lang="it"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${nomeAps}</title></head>
<body style="margin:0;padding:0;background:#f4f4f5;">
  ${pre ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f4f4f5;font-size:1px;line-height:1px;">${pre}</div>` : ''}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f4f5;">
    <tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;background:#ffffff;border:1px solid #e4e4e7;border-radius:14px;overflow:hidden;">
        <tr><td style="height:6px;line-height:6px;font-size:0;background:${colore};">&nbsp;</td></tr>
        <tr><td align="center" style="padding:22px 24px 16px;border-bottom:1px solid #f0f0f2;font-family:${font};">
          ${logo}
          <div style="font-size:18px;font-weight:bold;color:${coloreTesto};letter-spacing:0.2px;">${nomeAps}</div>
          ${payoff ? `<div style="font-size:12px;color:#71717a;margin-top:3px;text-transform:uppercase;letter-spacing:1.2px;">${payoff}</div>` : ''}
        </td></tr>
        <tr><td style="padding:26px 28px 14px;font-family:${font};font-size:15px;line-height:1.65;color:#18181b;">${corpo}</td></tr>
        <tr><td align="center" style="padding:18px 24px 22px;background:#fafafa;border-top:1px solid #f0f0f2;font-family:${font};font-size:12px;line-height:1.6;color:#52525b;">
          ${socialEmailHtml(settings, coloreTesto)}
          ${contatti ? `<div style="margin:0 0 8px;">${contatti}</div>` : ''}
          ${altriDati ? `<div style="margin:0 0 8px;">${altriDati}</div>` : ''}
          <div>Messaggio automatico inviato dal gestionale di ${nomeAps}. I dati sono trattati secondo l'${privacy} (Reg. UE 2016/679).</div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}
