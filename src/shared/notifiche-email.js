// src/shared/notifiche-email.js
// Avvisi automatici via Resend quando arriva una domanda di ammissione o una risposta a un modulo del Form Builder 5.1.
// Usa gli stessi secret del reset password: RESEND_API_KEY e RESEND_FROM. Facoltativo: EMAIL_NOTIFICHE (indirizzo di riserva).
// Un errore di invio non blocca MAI il salvataggio della domanda: viene solo scritto nei log del Worker.

const EMAIL_OK = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function elencoIndirizzi(...fonti) {
  for (const fonte of fonti) {
    const lista = String(fonte || '').split(/[,;\s]+/).map(x => x.trim().toLowerCase()).filter(x => EMAIL_OK.test(x));
    if (lista.length) return [...new Set(lista)].slice(0, 5);
  }
  return [];
}

export async function inviaEmail(env, { a, oggetto, html, rispondiA }) {
  if (!env.RESEND_API_KEY || !a || !a.length) return false;
  try {
    const corpo = { from: env.RESEND_FROM || 'Gestionale Cervelli in Affitto <onboarding@resend.dev>', to: a, subject: String(oggetto).slice(0, 180), html };
    if (rispondiA && EMAIL_OK.test(rispondiA)) corpo.reply_to = rispondiA;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo)
    });
    if (!res.ok) console.error('Resend: invio non riuscito', res.status, await res.text());
    return res.ok;
  } catch (err) {
    console.error('Resend: errore di rete', err);
    return false;
  }
}

function cornice(settings, titolo, contenuto) {
  const colore = /^#[0-9a-f]{6}$/i.test(settings.colore_primario || '') ? settings.colore_primario : '#6B21A8';
  const nomeAps = esc(settings.nome_aps || 'Cervelli in Affitto APS');
  return `<div style="font-family:Arial,Helvetica,sans-serif;background:#f4f4f5;padding:24px;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e4e4e7;">
    <div style="background:${colore};color:#ffffff;padding:16px 22px;font-weight:bold;font-size:16px;">🎭 ${nomeAps}</div>
    <div style="padding:22px;color:#18181b;font-size:14px;line-height:1.55;">
      <h2 style="margin:0 0 12px;font-size:18px;">${titolo}</h2>
      ${contenuto}
    </div>
    <div style="padding:12px 22px;background:#fafafa;color:#71717a;font-size:11px;">Messaggio automatico inviato dal gestionale di ${nomeAps}. I dati sono trattati secondo l'Informativa Privacy (Reg. UE 2016/679).</div>
  </div></div>`;
}

function tabella(righe) {
  return `<table style="width:100%;border-collapse:collapse;margin:8px 0 16px;">${righe.map(([k, v]) =>
    `<tr><td style="padding:6px 8px;border-bottom:1px solid #f0f0f2;color:#71717a;width:40%;vertical-align:top;">${esc(k)}</td><td style="padding:6px 8px;border-bottom:1px solid #f0f0f2;font-weight:bold;">${esc(v)}</td></tr>`).join('')}</table>`;
}

/**
 * Avvisa la segreteria e, se attivato nel modulo, manda la ricevuta a chi ha compilato.
 * dati: { titolo, imp, nominativo, emailMittente, righe: [[etichetta, valore]], link, testoRicevuta }
 */
export async function notificaInvio(env, settings = {}, dati = {}) {
  try {
    const imp = dati.imp || {};
    const righe = (dati.righe || []).filter(r => r && r[1] !== undefined && r[1] !== null && String(r[1]).trim() !== '').slice(0, 60);
    const nominativo = dati.nominativo || 'Nuovo invio';
    const destinatari = elencoIndirizzi(imp.emailNotifica, env.EMAIL_NOTIFICHE, settings.email_contatto);
    const invii = [];
    if (destinatari.length) {
      invii.push(inviaEmail(env, {
        a: destinatari,
        oggetto: `📥 ${dati.titolo || 'Modulo'}: ${nominativo}`,
        rispondiA: dati.emailMittente,
        html: cornice(settings, `📥 Nuovo invio: ${esc(dati.titolo || 'Modulo')}`,
          tabella(righe) + (dati.link ? `<p style="margin:0;"><a href="${esc(dati.link)}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:bold;">Apri nel gestionale</a></p>` : ''))
      }));
    }
    const mittente = String(dati.emailMittente || '').trim().toLowerCase();
    if (imp.ricevuta === true && EMAIL_OK.test(mittente)) {
      const testo = String(dati.testoRicevuta || imp.messaggioConferma || 'Grazie! La tua richiesta è stata ricevuta da {nome_aps}: ti contatteremo ai recapiti indicati.')
        .replace(/\{nome_aps\}/g, settings.nome_aps || 'Cervelli in Affitto APS');
      invii.push(inviaEmail(env, {
        a: [mittente],
        oggetto: `Abbiamo ricevuto la tua richiesta – ${settings.nome_aps || 'Cervelli in Affitto APS'}`,
        rispondiA: destinatari[0],
        html: cornice(settings, `✓ ${esc(dati.titolo || 'Richiesta ricevuta')}`, `<p>${esc(testo)}</p><p style="color:#71717a;margin-bottom:4px;">Riepilogo di quanto ci hai inviato:</p>` + tabella(righe))
      }));
    }
    await Promise.all(invii);
  } catch (err) {
    console.error('Notifica email non inviata:', err);
  }
}
