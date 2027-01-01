// src/area-socio/as-rotte.js
// PACCHETTO I2a (01/01/2027) — AREA SOCIO · Smistamento delle rotte /area-socio.
// File dell'area (regola 9 della Bibbia, capitolo 19: un file per compito, nessuno sopra le 400 righe):
//   as-dati.js     account, link personali, sessioni (D1)
//   as-accesso.js  entrata, «Primo accesso o password dimenticata?», scelta della password, uscita, email con il link
//   as-pagina.js   pagina personale con lo stato delle domande e delle tessere
//   as-rotte.js    questo file
// Tabelle D1 nuove (create da sole al primo uso): account_soci, account_soci_token, sessioni_soci.

import { gestisciAccessoSocio, html } from './as-accesso.js';
import { paginaPersonale } from './as-pagina.js';
import { assicuraSchemaSoci, accountDaSessione } from './as-dati.js';

export async function gestisciAreaSocio(request, env, url, settings) {
  if (url.pathname !== '/area-socio' && !url.pathname.startsWith('/area-socio/')) return null;
  const accesso = await gestisciAccessoSocio(request, env, url, settings);
  if (accesso) return accesso;
  if (url.pathname.replace(/\/+$/, '') === '/area-socio') {
    await assicuraSchemaSoci(env);
    const account = await accountDaSessione(env, request);
    if (!account) return new Response(null, { status: 302, headers: { Location: '/area-socio/accesso' } });
    return html(await paginaPersonale(env, settings, account));
  }
  return new Response(null, { status: 302, headers: { Location: '/area-socio/accesso' } });
}
