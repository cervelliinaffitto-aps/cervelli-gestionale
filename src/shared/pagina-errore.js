// src/shared/pagina-errore.js
// PACCHETTO I1 (28/12/2026) — Pagina d'errore sicura.
// Prima, in caso di errore imprevisto, la pagina mostrava a chiunque (anche sulle pagine pubbliche) il dettaglio tecnico
// interno del Worker. Ora chi visita vede solo un messaggio semplice con un codice breve; il dettaglio tecnico va nel
// Registro attività (6.4), cercabile con lo stesso codice. Nessun dato personale nel dettaglio.
import { registraAttivita } from './sicurezza-accessi.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function codiceErrore() {
  const b = new Uint8Array(4); crypto.getRandomValues(b);
  return 'E-' + Array.from(b).map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
}

// Scrive l'errore nel Registro attività e restituisce il codice da mostrare
export async function registraErrore(env, request, err, dove = '') {
  const codice = codiceErrore();
  console.error(`[${codice}] ${dove}`, err);
  let percorso = '';
  try { percorso = new URL(request.url).pathname; } catch (_) {}
  const prima = String((err && err.stack) || (err && err.message) || err || '').split('\n').slice(0, 3).join(' | ');
  await registraAttivita(env, {
    operatore: 'sistema', request, area: 'sistema', pagina: percorso.slice(0, 80),
    azione: `Errore imprevisto ${codice}${dove ? ' · ' + dove : ''}`, dettaglio: prima.slice(0, 480), esito: 'errore'
  });
  return codice;
}

export async function rispostaErrore(env, request, err, dove = '') {
  let codice = '';
  try { codice = await registraErrore(env, request, err, dove); } catch (_) { codice = codiceErrore(); }
  let admin = false;
  try { admin = new URL(request.url).pathname.startsWith('/admin'); } catch (_) {}
  const html = `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex">
  <title>Servizio momentaneamente non disponibile</title>
  <style>
    body { background: #0b0c10; color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 1rem; }
    .box { background: #181920; border: 1px solid #3f3f46; border-radius: 12px; padding: 2rem; max-width: 520px; box-shadow: 0 10px 30px rgba(0,0,0,0.6); }
    h1 { font-size: 1.3rem; margin: 0 0 .6rem; }
    p { color: #d4d4d8; font-size: .95rem; line-height: 1.55; margin: 0 0 1rem; }
    code { background: #111218; border: 1px solid #272a37; padding: .15rem .45rem; border-radius: 6px; color: #fde68a; }
    a { display: inline-block; background: #272a37; color: #fff; padding: .6rem 1.1rem; border-radius: 6px; text-decoration: none; font-weight: 600; font-size: .9rem; margin-right: .5rem; }
    a:focus-visible { outline: 3px solid #60A5FA; outline-offset: 2px; }
    @media (prefers-color-scheme: light) { body { background: #eef1f6; color: #0f172a; } .box { background: #fff; border-color: #cbd5e1; } p { color: #334155; } code { background: #f1f5f9; border-color: #cbd5e1; color: #92400e; } a { background: #0f172a; } }
  </style>
</head>
<body>
  <main class="box" role="alert">
    <h1>Qualcosa non ha funzionato</h1>
    <p>La richiesta non è andata a buon fine per un problema temporaneo. Riprova tra qualche minuto.</p>
    <p>Se il problema continua, comunica alla segreteria questo codice: <code>${esc(codice)}</code></p>
    <p>${admin ? `<a href="/admin?view=dashboard">Torna alla Dashboard</a>` : `<a href="/">Torna alla Home</a>`}<a href="javascript:history.back()">← Torna indietro</a></p>
  </main>
</body>
</html>`;
  return new Response(html, { status: 500, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
