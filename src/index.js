/**
 * Cervelli in Affitto APS - Gestionale Ufficiale
 * Router principale modulare: smistamento URL, sessioni e gestione D1
 *
 * PACCHETTO I1 (28/12/2026) — file alleggerito: le parti che non sono «smistamento» stanno ora in file propri:
 *   shared/impostazioni.js   valori predefiniti e lettura delle impostazioni
 *   shared/shell-admin.js    cornice delle pagine del gestionale (barra laterale, intestazione)
 *   shared/accesso-admin.js  sessione, login e logout
 *   area1-soci/1-1-azioni.js operazioni su domande e soci (delibere, modifica, eliminazione, domanda cartacea)
 *   shared/allegati.js       documenti riservati dei soci su R2
 *   shared/pagina-errore.js  pagina d'errore senza dettagli tecnici (il dettaglio va nel Registro 6.4)
 * PACCHETTO I2a (01/01/2027): rotte /area-socio (cartella area-socio/) e controllo giornaliero del registro pubblico.
 */

import { renderPlaceholder, renderMacroAreaHub } from './placeholder.js';
import { renderLibroSociView } from './area1-soci/1-2-libro-soci.js';
import { loadRegistroVolontariView, handleVolontariPost } from './area1-soci/1-3-registro-volontari.js';
import { loadRegistroMinoriView, handleMinoriPost } from './area1-soci/1-4-registro-minori.js';
import { loadTessereQuoteView, handleTessereQuotePost } from './area1-soci/1-5-tessere-quote.js';
import { loadDomandeView, gestisciAzioniSoci } from './area1-soci/1-1-azioni.js';
import { renderAspettoBrandView, CHIAVI_SCHEDE_62, valoreSchedaValido } from './area6-sistema/6-2-aspetto-brand.js';
import { renderWizardIscrizione, handleIscrizionePost } from './public-forms/wizard-iscrizione.js';
import { gestisciResetPassword } from './shared/reset-password.js';
import { loadFormBuilderView, handleFormBuilderPost } from './area5-builder/5-1-form-builder.js';
import { renderModuloPubblico, handleModuloPubblicoPost } from './public-forms/modulo-pubblico.js';
import { loadTemplateEmailView, handleTemplateEmailPost } from './area5-builder/5-2-template-email.js';
import { loadBuilderRicevuteView, handleBuilderRicevutePost } from './area5-builder/5-3-builder-ricevute.js';
import { gestisciMedia, CHIAVI_FONT } from './shared/font-media.js';
import { loadDatiLegaliView, handleLegalePost, gestisciPagineLegali } from './area6-sistema/6-6-dati-legali.js';
import { loadUtentiPermessiView, handleUtentiPost } from './area6-sistema/6-1-utenti-permessi.js';
import { loadRegistroAttivitaView, handleRegistroGet } from './area6-sistema/6-4-registro-attivita.js';
import {
  assicuraSchemaAccessi, puo, puoArea, eSuperAdmin,
  paginaDaVista, etichettaPagina, regolaRotta, daRegistrare, registraAttivita, esitoRisposta, chiOnline
} from './shared/sicurezza-accessi.js';
import { descriviRichiesta, conEsito } from './shared/descrizioni-registro.js';
import { CHIAVI_SOCIAL } from './shared/social.js';
import { annoSocialeCorrente, etichettaAnno, sqlAnnoSociale, meseInizio } from './shared/anno-sociale.js';
import { paginaAccessibilita, CHIAVI_TEMI } from './shared/aspetto-temi.js';
// Pacchetto I1: moduli separati da questo file
import { caricaImpostazioni, leggiImpostazioniD1, DEFAULT_SETTINGS } from './shared/impostazioni.js';
import { renderAdminShell, paginaNegata } from './shared/shell-admin.js';
import { getAdminUserFromSession, gestisciAccesso } from './shared/accesso-admin.js';
import { gestisciAllegati } from './shared/allegati.js';
import { rispostaErrore } from './shared/pagina-errore.js';
import { pannelloAntispam, statoAntispam, salvaAntispam } from './shared/antispam.js';
// Pacchetto I1-ter: legenda colori unica
import { schedaLegenda, legendaDaForm, contatore } from './shared/legenda-colori.js';
// Pacchetto I2a: Area socio e registro degli invii pubblici
import { gestisciAreaSocio } from './area-socio/as-rotte.js';
import { controllaScadenzePubblico, controlloGiaFatto, statoScadenzaPubblico } from './shared/registro-pubblico.js';
// Pacchetto I2a-bis: avviso delle domande nuove in 1.1
import { ROTTA_DOMANDE_NUOVE, rispostaDomandeNuove } from './area1-soci/1-1-avviso-nuove.js';


// Rotte /admin senza permessi di pagina (le altre passano tutte dal controllo centrale qui sotto)
const ROTTE_LIBERE = new Set(['/admin', '/admin/', '/admin/login', '/admin/logout', '/admin/password-dimenticata', '/admin/reset-password', '/admin/media/carica']);

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try {
      if (!url.pathname.startsWith('/admin')) return await gestisci(request, env, ctx, url);
      ctx.waitUntil(ricordaIndirizzoGestionale(env, url));
      // Pacchetto I2a: scadenza a 12 mesi del registro pubblico, controllata una volta al giorno (nessun timer Cloudflare)
      if (!controlloGiaFatto()) ctx.waitUntil((async () => controllaScadenzePubblico(env, await caricaImpostazioni(env), url.origin))());
      // Pacchetto F: le pagine riservate non restano nella memoria del browser, così dopo «Esci»
      // il tasto Indietro non può più mostrarle (le chiede di nuovo al server, che manda al login)
      return senzaCache(await gestisciAdmin(request, env, ctx, url));
    } catch (err) {
      // Pacchetto I1: ultima rete di sicurezza, nessun dettaglio tecnico a chi visita
      return rispostaErrore(env, request, err, 'Errore non gestito');
    }
  }
};

// Pacchetto H-bis: il gestionale ricorda da solo il proprio indirizzo (es. gestionale.cervelliinaffitto-aps.it),
// così le email portano a /privacy e alle pagine pubbliche sul dominio giusto anche quando il sito principale non risponde.
// Scrive in D1 solo se l'indirizzo cambia; gli indirizzi di prova (workers.dev, localhost) non contano.
let indirizzoRicordato = '';
async function ricordaIndirizzoGestionale(env, url) {
  try {
    const host = url.host.toLowerCase();
    if (host === indirizzoRicordato || /(^|\.)(workers\.dev|localhost)(:\d+)?$/.test(host) || /^[\d.:]+$/.test(host)) return;
    await env.DB.prepare("INSERT INTO impostazioni_gestionale (chiave, valore) VALUES ('indirizzo_gestionale', ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore WHERE impostazioni_gestionale.valore IS NOT excluded.valore").bind(host).run();
    indirizzoRicordato = host;
  } catch (e) { console.error('Indirizzo del gestionale non salvato:', e); }
}

function senzaCache(r) {
  if (!r) return r;
  const out = new Response(r.body, r);
  out.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  out.headers.set('Pragma', 'no-cache');
  out.headers.set('Expires', '0');
  return out;
}

async function gestisciAdmin(request, env, ctx, url) {
    try { await assicuraSchemaAccessi(env); } catch (e) { console.error('Schema accessi non aggiornato:', e); }

    // PUNTO UNICO DI CONTROLLO (6.1): ogni operazione verifica il permesso del ruolo e finisce nel registro (6.4)
    const regola = regolaRotta(url.pathname, request.method);
    if (regola || (request.method === 'POST' && !ROTTE_LIBERE.has(url.pathname))) {
      const user = await getAdminUserFromSession(request, env);
      if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
      const ammesso = regola ? puo(user, regola.pagina, regola.azione) : eSuperAdmin(user);
      const dettaglio = (regola && daRegistrare(regola)) || !regola ? await descriviRichiesta(env, request, url.pathname) : '';
      const voce = { utente: user, request, area: regola ? regola.pagina.split('-')[0] : '', pagina: regola ? etichettaPagina(regola.pagina) : url.pathname, azione: regola ? regola.descrizione : 'Operazione ' + url.pathname, dettaglio };
      if (!ammesso) {
        ctx.waitUntil(registraAttivita(env, { ...voce, azione: 'Operazione rifiutata (permessi): ' + voce.azione, esito: 'errore' }));
        if (request.headers.get('Accept')?.includes('application/json') || url.pathname.endsWith('.csv')) return new Response('Operazione non consentita dal tuo ruolo.', { status: 403 });
        return Response.redirect(`${url.origin}/admin?view=dashboard&negato=1`, 302);
      }
      const risposta = await gestisci(request, env, ctx, url);
      if (!regola || daRegistrare(regola)) {
        const esito = esitoRisposta(risposta);
        const azione = esito === 'errore' && regola && regola.descrizioneErrore ? regola.descrizioneErrore : voce.azione;
        ctx.waitUntil(registraAttivita(env, { ...voce, azione, dettaglio: conEsito(dettaglio, risposta, esito), esito }));
      }
      return risposta;
    }
    return gestisci(request, env, ctx, url);
}

/* Pacchetto F: numeri veri della Dashboard (solo dati che esistono già: Area 1).
   Laboratori (Area 2) e Spettacoli (Area 3) compariranno quando quelle aree saranno costruite. */
async function riquadriDashboard(env, settings, user) {
  // Pacchetto H: le quote si contano per anno sociale APS (dal 1° novembre: 2026/27), non per anno solare
  const mese = meseInizio(settings);
  const anno = annoSocialeCorrente(mese);
  const etichetta = etichettaAnno(anno, mese);
  const conta = async (sql, ...b) => { try { const r = await env.DB.prepare(sql).bind(...b).first(); return Number(r && r.n) || 0; } catch (_) { return null; } };
  const vedeSoci = puo(user, '1-2', 'v'), vedeDomande = puo(user, '1-1', 'v'), vedeQuote = puo(user, '1-5', 'v');
  const attivi = vedeSoci ? await conta("SELECT COUNT(*) AS n FROM soci WHERE LOWER(COALESCE(stato_richiesta, '')) IN ('approvato', 'attivo')") : null;
  // Per le quote contano solo i soci già ammessi entro l'anno sociale in corso (stessa regola di 1.5)
  const tenuti = vedeQuote ? await conta(`SELECT COUNT(*) AS n FROM soci WHERE LOWER(COALESCE(stato_richiesta, '')) IN ('approvato', 'attivo') AND (data_delibera IS NULL OR data_delibera = '' OR ${sqlAnnoSociale('data_delibera', mese)} <= ?)`, anno) : null;
  const minori = vedeSoci ? await conta("SELECT COUNT(*) AS n FROM soci WHERE LOWER(COALESCE(stato_richiesta, '')) IN ('approvato', 'attivo') AND is_minore = 1") : null;
  const attesa = vedeDomande ? await conta("SELECT COUNT(*) AS n FROM soci WHERE stato_richiesta = 'in_attesa' OR stato_richiesta IS NULL") : null;
  const versate = vedeQuote ? await conta("SELECT COUNT(DISTINCT q.socio_id) AS n FROM quote_sociali q JOIN soci s ON CAST(s.id AS TEXT) = CAST(q.socio_id AS TEXT) WHERE q.anno = ? AND LOWER(COALESCE(s.stato_richiesta, '')) IN ('approvato', 'attivo')", anno) : null;
  const num = (v) => v === null ? 'n.d.' : String(v);
  // Pacchetto I1-ter: contatori comuni con i colori della Legenda (6.2)
  const c = [];
  if (vedeSoci) c.push(contatore({ significato: 'totale', etichetta: 'Soci nel Libro Soci', valore: num(attivi), nota: minori ? `di cui ${minori} minori →` : 'Libro Soci →', href: '/admin?view=1-2' }));
  if (vedeDomande) c.push(contatore({ significato: attesa ? 'in_attesa' : 'in_regola', etichetta: 'Domande da esaminare', valore: num(attesa), nota: attesa ? 'In attesa del Consiglio Direttivo →' : 'Nessuna domanda in sospeso', href: '/admin?view=1-1' }));
  if (vedeQuote) {
    const mancano = tenuti !== null && versate !== null ? Math.max(tenuti - versate, 0) : null;
    c.push(contatore({ significato: mancano ? 'urgente' : 'in_regola', etichetta: `Quote ${etichetta} versate`, valore: versate === null || tenuti === null ? 'n.d.' : `${versate} / ${tenuti}`, nota: mancano ? `${mancano} da versare →` : 'Tutti in regola', href: '/admin?view=1-5' }));
  }
  if (!c.length) return '';
  return `<section class="contatori" aria-label="Riepilogo" style="grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); margin-bottom: 2.5rem;">${c.join('')}</section>`;
}

async function gestisci(request, env, ctx, url) {
    try {
      // Recupero password e primo accesso degli invitati (modulo isolato)
      const resetResponse = await gestisciResetPassword(request, env, url, () => caricaImpostazioni(env));
      if (resetResponse) return resetResponse;

      // Font e immagini dal nostro dominio (Cloudflare R2) - shared/font-media.js
      // Caricamento permesso a chi modifica Aspetto (6.2), Dati legali (6.6) o Utenti (6.1, foto avatar)
      const mediaResponse = await gestisciMedia(request, env, url, async () => {
        const u = await getAdminUserFromSession(request, env);
        return u && (puo(u, '6-2', 'm') || puo(u, '6-6', 'm') || puo(u, '6-1', 'm')) ? u : null;
      });
      if (mediaResponse) return mediaResponse;
      
      // Pagine pubbliche dei documenti legali (Sezione 6.6): /privacy, /cookie, /documenti/...
      const legaliResponse = await gestisciPagineLegali(request, env, url, () => caricaImpostazioni(env, request));
      if (legaliResponse) return legaliResponse;
      // Uscita, entrata e pagina di login (shared/accesso-admin.js)
      const accessoResponse = await gestisciAccesso(request, env, ctx, url);
      if (accessoResponse) return accessoResponse;

      // Dichiarazione di accessibilità (pagina pubblica)
      if (url.pathname === '/accessibilita') {
        return new Response(paginaAccessibilita(await caricaImpostazioni(env)), { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }

      // Documenti riservati dei soci su R2 (Pacchetto I1, shared/allegati.js).
      // Il permesso della pagina (1.1, 1.2, 1.4, 1.5) è già stato controllato in gestisciAdmin.
      if (url.pathname.startsWith('/admin/allegati/')) {
        const u = await getAdminUserFromSession(request, env);
        if (!u) return Response.redirect(`${url.origin}/admin/login`, 302);
        const allegatiResponse = await gestisciAllegati(request, env, ctx, url, u);
        if (allegatiResponse) return allegatiResponse;
      }

      // Pacchetto I1-bis: limiti antispam e Modalità evento (riquadro in 6.2)
      if (url.pathname === '/admin/config/antispam' && request.method === 'POST') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return salvaAntispam(request, env, url);
      }

      // Gestione Salvataggio Aspetto & Brand POST (da pagina 5.2)
      if ((url.pathname === '/admin/salva-brand' || url.pathname === '/admin/config/aspetto') && request.method === 'POST') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) {
          return Response.redirect(`${url.origin}/admin/login`, 302);
        }

        try {
          const formData = await request.formData();
          const chiaviSalvate = [
            'nome_aps', 'payoff_aps', 'email_contatto', 'dominio_ufficiale', 'telefono_aps',
            'logo_url', 'logo_negativo_url', 'logo_size', 'logo_zoom',
            'colore_primario', 'colore_testo_primario', 'colore_testo_secondario',
            'colore_area_1', 'colore_area_2', 'colore_area_3', 'colore_area_4', 'colore_area_5', 'colore_area_6',
            'nome_area_1', 'nome_area_2', 'nome_area_3', 'nome_area_4', 'nome_area_5', 'nome_area_6',
            'desc_area_1', 'desc_area_2', 'desc_area_3', 'desc_area_4', 'desc_area_5', 'desc_area_6',
            'descrizione_area_1', 'descrizione_area_2', 'descrizione_area_3', 'descrizione_area_4', 'descrizione_area_5', 'descrizione_area_6',
            'icona_area_1', 'icona_area_2', 'icona_area_3', 'icona_area_4', 'icona_area_5', 'icona_area_6',
            ...CHIAVI_SOCIAL, 'social_whatsapp', 'note_legali_footer', 'dati_extra', 'nota_ricevuta',
            ...CHIAVI_TEMI,
            ...CHIAVI_FONT,
            ...CHIAVI_SCHEDE_62 // Pacchetto I1-quater: icone delle schede di 6.2
          ];

          const stmts = [];
          for (const k of chiaviSalvate) {
            if (formData.has(k)) {
              const v = formData.get(k).toString();
              if (k.startsWith('scheda62_') && !valoreSchedaValido(k, v)) continue;
              stmts.push(
                env.DB.prepare(
                  "INSERT INTO impostazioni_gestionale (chiave, valore) VALUES (?, ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore"
                ).bind(k, v)
              );
            }
          }

          // Pacchetto I1-ter: i colori della scheda «Legenda colori» (campi lg_*) diventano la chiave legenda_colori
          const legenda = legendaDaForm(formData);
          if (legenda !== null) {
            stmts.push(env.DB.prepare("INSERT INTO impostazioni_gestionale (chiave, valore) VALUES ('legenda_colori', ?) ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore").bind(legenda));
          }

          if (stmts.length > 0) {
            await env.DB.batch(stmts);
          }

          return Response.redirect(`${url.origin}/admin?view=6-2&success=1`, 302);
        } catch (err) {
          console.error("Errore salvataggio impostazioni brand:", err);
          return Response.redirect(`${url.origin}/admin?view=6-2&error=` + encodeURIComponent(err.message), 302);
        }
      }


      // Operazioni su domande e soci, compresa la domanda cartacea (area1-soci/1-1-azioni.js)
      // Pacchetto I2a-bis: domande in attesa per l'avviso di 1.1 (permesso «Visualizzare» di 1.1 già controllato in gestisciAdmin)
      if (url.pathname === ROTTA_DOMANDE_NUOVE && request.method === 'GET') return rispostaDomandeNuove(env);
      const sociResponse = await gestisciAzioniSoci(request, env, ctx, url);
      if (sociResponse) return sociResponse;

      if (url.pathname.startsWith('/admin/quote/') && request.method === 'POST') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleTessereQuotePost(request, env, url, () => caricaImpostazioni(env), user);
      }

      // Registro Minori, Tutori & Consensi POST (Sezione 1.4)
      if (url.pathname.startsWith('/admin/minori/') && request.method === 'POST') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleMinoriPost(request, env, url);
      }
      // Form Builder Dinamico POST (Sezione 5.1)
      if (url.pathname.startsWith('/admin/form-builder/')) {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleFormBuilderPost(request, env, url, user);
      }
      // Template Email (Sezione 5.2)
      if (url.pathname.startsWith('/admin/email-template/')) {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleTemplateEmailPost(request, env, url, user, await caricaImpostazioni(env));
      }
      // Builder Tessera & Ricevute (Sezione 5.3): modello della ricevuta delle quote
      if (url.pathname.startsWith('/admin/ricevuta/')) {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleBuilderRicevutePost(request, env, url);
      }
      // Dati legali & Informative (Sezione 6.6): salvataggi, pubblicazioni ed esportazione CSV del registro consensi
      if (url.pathname.startsWith('/admin/legale/')) {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleLegalePost(request, env, url, user);
      }

      // Utenti & Permessi (Sezione 6.1)
      if (url.pathname.startsWith('/admin/utenti/')) {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleUtentiPost(request, env, url, user, await caricaImpostazioni(env));
      }
      // Registro attività: esportazione CSV (Sezione 6.4)
      if (url.pathname === '/admin/registro/csv') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleRegistroGet(request, env, url, await caricaImpostazioni(env));
      }

      // Registro Volontari POST (Sezione 1.3)
      if (url.pathname.startsWith('/admin/volontari/') && request.method === 'POST') {
        const user = await getAdminUserFromSession(request, env);
        if (!user) return Response.redirect(`${url.origin}/admin/login`, 302);
        return handleVolontariPost(request, env, url);
      }

// Gestione Pagine Amministrative /admin
      if (url.pathname.startsWith('/admin')) {
        const user = await getAdminUserFromSession(request, env);
        if (!user) {
          return Response.redirect(`${url.origin}/admin/login`, 302);
        }

        const settings = await caricaImpostazioni(env, request);
        const view = url.searchParams.get('view') || 'dashboard';
        if (puo(user, '6-4', 'x')) settings._registroInScadenza = await statoScadenzaPubblico(env); // Pacchetto I2a: bollino in alto

        let contentHtml = '';
        // Permessi di pagina (6.1): la pagina richiesta deve essere visibile per il ruolo dell'utente
        const paginaRichiesta = paginaDaVista(view);
        const hubRichiesto = view.startsWith('hub-') ? view.slice(4) : null;
        const vietata = (paginaRichiesta && !puo(user, paginaRichiesta, 'v')) || (hubRichiesto && !puoArea(user, hubRichiesto));

        if (vietata) {
          contentHtml = paginaNegata(paginaRichiesta || '');
        } else if (view === 'dashboard') {
          // Avviso account bloccati (solo per chi può gestire gli utenti in 6.1)
          let avvisoBloccati = '';
          if (puo(user, '6-1', 'm')) {
            try {
              const b = await env.DB.prepare("SELECT nome, cognome FROM utenti_gestionale WHERE bloccato_fino IS NOT NULL AND bloccato_fino > datetime('now')").all();
              const el = b.results || [];
              if (el.length) avvisoBloccati = `<div role="alert" style="background: rgba(239,68,68,.12); border: 1px solid #ef4444; color: #fca5a5; padding: .75rem 1rem; border-radius: 8px; margin-bottom: 1.5rem;">🔒 Accesso bloccato per troppe password sbagliate: <b>${el.map(x => `${x.nome} ${x.cognome}`.replace(/[&<>"']/g, '')).join(', ')}</b>. <a href="/admin?view=6-1" style="color: inherit; font-weight: 700;">Vai a 6.1 per sbloccare →</a></div>`;
            } catch (_) {}
          }
          contentHtml = `
            <div style="max-width: 1000px; margin: 0 auto;">
              <h2 style="font-family: 'Outfit', sans-serif; font-size: 1.5rem; margin-bottom: 0.5rem; color: #ffffff;">Dashboard Gestionale</h2>
              <p style="color: #a1a1aa; font-size: 0.9rem; margin-bottom: 2rem;">Benvenuto nel pannello di controllo ufficiale di ${settings.nome_aps}.</p>
              ${avvisoBloccati}
              ${url.searchParams.get('negato') ? '<div role="alert" style="background: rgba(239,68,68,.12); border: 1px solid #ef4444; color: #fecaca; padding: .75rem 1rem; border-radius: 8px; margin-bottom: 1.5rem;">🔒 Operazione non consentita dal tuo ruolo. Se ti serve, chiedi a chi gestisce gli utenti (6.1) di aggiornare i tuoi permessi.</div>' : ''}
              
              ${await riquadriDashboard(env, settings, user)}

              <h3 style="font-size: 1.1rem; color: #e4e4e7; margin-bottom: 1rem;">Accesso Rapido Macro-Aree</h3>
              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem;">
                ${puoArea(user, '1') ? `<a href="/admin?view=hub-1" style="background: #111218; border: 1px solid #1e2029; border-left: 4px solid ${settings.colore_area_1}; padding: 1rem; border-radius: 8px; text-decoration: none; color: #ffffff; display: block;">
                  <div style="font-weight: 600; font-size: 0.95rem;">1. ${settings.nome_area_1}</div>
                  <div style="font-size: 0.78rem; color: #71717a; margin-top: 0.3rem;">Domande, libro soci e UILT</div>
                </a>` : ''}
                ${puoArea(user, '2') ? `<a href="/admin?view=hub-2" style="background: #111218; border: 1px solid #1e2029; border-left: 4px solid ${settings.colore_area_2}; padding: 1rem; border-radius: 8px; text-decoration: none; color: #ffffff; display: block;">
                  <div style="font-weight: 600; font-size: 0.95rem;">2. ${settings.nome_area_2}</div>
                  <div style="font-size: 0.78rem; color: #71717a; margin-top: 0.3rem;">Iscritti, registri presenze e saggi</div>
                </a>` : ''}
                ${puoArea(user, '3') ? `<a href="/admin?view=hub-3" style="background: #111218; border: 1px solid #1e2029; border-left: 4px solid ${settings.colore_area_3}; padding: 1rem; border-radius: 8px; text-decoration: none; color: #ffffff; display: block;">
                  <div style="font-weight: 600; font-size: 0.95rem;">3. ${settings.nome_area_3}</div>
                  <div style="font-size: 0.78rem; color: #71717a; margin-top: 0.3rem;">Biglietteria, piantine e cassa</div>
                </a>` : ''}
                ${puoArea(user, '4') ? `<a href="/admin?view=hub-4" style="background: #111218; border: 1px solid #1e2029; border-left: 4px solid ${settings.colore_area_4}; padding: 1rem; border-radius: 8px; text-decoration: none; color: #ffffff; display: block;">
                  <div style="font-weight: 600; font-size: 0.95rem;">4. ${settings.nome_area_4}</div>
                  <div style="font-size: 0.78rem; color: #71717a; margin-top: 0.3rem;">Prima nota, bilancio RUNTS e fatture SDI</div>
                </a>` : ''}
                ${puoArea(user, '5') ? `<a href="/admin?view=hub-5" style="background: #111218; border: 1px solid #1e2029; border-left: 4px solid ${settings.colore_area_5}; padding: 1rem; border-radius: 8px; text-decoration: none; color: #ffffff; display: block;">
                  <div style="font-weight: 600; font-size: 0.95rem;">5. ${settings.nome_area_5}</div>
                  <div style="font-size: 0.78rem; color: #71717a; margin-top: 0.3rem;">Form builder, tessere e comunicazioni</div>
                </a>` : ''}
                ${puoArea(user, '6') ? `<a href="/admin?view=hub-6" style="background: #111218; border: 1px solid #1e2029; border-left: 4px solid ${settings.colore_area_6}; padding: 1rem; border-radius: 8px; text-decoration: none; color: #ffffff; display: block;">
                  <div style="font-weight: 600; font-size: 0.95rem;">6. ${settings.nome_area_6}</div>
                  <div style="font-size: 0.78rem; color: #71717a; margin-top: 0.3rem;">Utenti, aspetto brand 6 aree e backup D1</div>
                </a>` : ''}
              </div>
            </div>
          `;
        } else if (view === 'domande' || view === '1-1') {
          contentHtml = await loadDomandeView(env, settings, url, user);
        } else if (view === 'libro-soci' || view === '1-2') {
          let listaSoci = [];
          let messaggioLibro = url.searchParams.get('msg') || '';
          try {
            const res = await env.DB.prepare(`
              SELECT s.*,
                     t.nome AS tutore_nome,
                     t.cognome AS tutore_cognome,
                     t.telefono AS tutore_telefono,
                     t.email AS tutore_email,
                     t.codice_fiscale AS tutore_codice_fiscale
              FROM soci s
              LEFT JOIN tutori t ON s.tutore_id = t.id
              ORDER BY s.id ASC
            `).all();
            listaSoci = res.results || [];
          } catch (errJoin) {
            console.warn('Lettura soci con dati tutore non riuscita; ripiego sulla tabella soci:', errJoin);
            try {
              const resSemplice = await env.DB.prepare('SELECT * FROM soci ORDER BY id ASC').all();
              listaSoci = resSemplice.results || [];
            } catch (errSoci) {
              console.error('Errore lettura Libro Soci da D1:', errSoci);
              messaggioLibro = 'errore_db';
            }
          }
          // Quote versate (1.5) e consensi registrati (1.4) nell'anagrafica del Libro Soci
          try {
            const rq = await env.DB.prepare('SELECT * FROM quote_sociali ORDER BY anno DESC').all();
            const tutteQuote = rq.results || [];
            listaSoci.forEach(s => { s._quote = tutteQuote.filter(q => String(q.socio_id) === String(s.id)); });
          } catch (_) { /* tabella quote_sociali non ancora creata: nessuna quota da mostrare */ }
          try {
            const rc = await env.DB.prepare('SELECT * FROM consensi_minori').all();
            const tuttiConsensi = rc.results || [];
            listaSoci.forEach(s => { s._consensi = tuttiConsensi.find(c => String(c.socio_id) === String(s.id)) || null; });
          } catch (_) { /* tabella consensi_minori non ancora creata */ }
          // Pacchetto I1-bis: grado di parentela del tutore letto a parte (la colonna può mancare nei database più vecchi)
          try {
            const rt = await env.DB.prepare('SELECT id, grado_parentela FROM tutori').all();
            const par = new Map((rt.results || []).map(t => [String(t.id), t.grado_parentela]));
            listaSoci.forEach(s => { if (s.tutore_id && par.has(String(s.tutore_id))) s.tutore_grado_parentela = par.get(String(s.tutore_id)); });
          } catch (_) { /* colonna grado_parentela assente: si mostra «Genitore / Tutore» */ }
          contentHtml = renderLibroSociView(listaSoci, settings, messaggioLibro, {
            puoModificare: puo(user, '1-2', 'm'), puoEliminare: puo(user, '1-2', 'e'),
            errore: url.searchParams.get('errore') || '', apri: url.searchParams.get('apri') || ''
          });
          } else if (view === 'volontari' || view === '1-3') {
          contentHtml = await loadRegistroVolontariView(env, settings, url.searchParams.get('msg') || '', { puoModificare: puo(user, '1-3', 'm'), puoEliminare: puo(user, '1-3', 'e') });
          } else if (view === 'tutori' || view === '1-4') {
          contentHtml = await loadRegistroMinoriView(env, settings, url.searchParams.get('msg') || '', { puoModificare: puo(user, '1-4', 'm'), puoEliminare: puo(user, '1-4', 'e') });
          } else if (view === 'form-builder' || view === '5-1') {
          contentHtml = await loadFormBuilderView(env, settings, url);          
          } else if (view === 'email-templates' || view === '5-2') {
          contentHtml = await loadTemplateEmailView(env, settings, url);
          } else if (view === 'builder-tessera' || view === '5-3') {
          contentHtml = await loadBuilderRicevuteView(env, settings, url);
          } else if (view === 'quote' || view === '1-5') {
          contentHtml = await loadTessereQuoteView(env, settings, url, { puoModificare: puo(user, '1-5', 'm'), puoEliminare: puo(user, '1-5', 'e') });
          } else if (view === 'aspetto' || view === '6-2') {
          const messaggi = {};
          const ok = url.searchParams.get('success');
          if (ok) {
            messaggi.successo = ({
              antispam: 'Limite dei moduli pubblici salvato.',
              evento: 'Modalità evento attivata: alla scadenza il limite torna da solo al valore normale.',
              fine_evento: 'Modalità evento terminata: è di nuovo in vigore il limite normale.'
            })[ok] || "✓ Salvato";
          }
          if (url.searchParams.get('error')) {
            messaggi.errore = url.searchParams.get('error');
          }
          // Pacchetto I1-ter: Legenda colori dentro il modulo; Protezione dei moduli pubblici sempre come ultima scheda
          const coloreArea6 = settings.colore_area_6 || settings.colore_primario || '#8b5cf6';
          contentHtml = renderAspettoBrandView(settings._base || settings, messaggi, {
            schedaInterna: schedaLegenda(settings._base || settings, settings.colore_primario || '#D98295'),
            schedeDopo: pannelloAntispam(await statoAntispam(env), { puoModificare: puo(user, '6-2', 'm'), colore: coloreArea6 })
          });
        } else if (view === 'utenti' || view === '6-1') {
          contentHtml = await loadUtentiPermessiView(env, settings, url, user);
        } else if (view === 'log-sistema' || view === '6-4') {
          contentHtml = await loadRegistroAttivitaView(env, settings, url);
        } else if (view === 'legale' || view === '6-6') {
          contentHtml = await loadDatiLegaliView(env, settings, url);
        } else if (view.startsWith('hub-')) {
          const num = view.replace('hub-', '');
          contentHtml = renderMacroAreaHub(num, settings, (id) => puo(user, id, 'v'));
        } else {
          contentHtml = renderPlaceholder(view, settings);
        }

        return new Response(renderAdminShell(contentHtml, view, settings, user, await chiOnline(env, user.utente_id)), {
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        });
      }

      // Pacchetto I2a: Area socio (accesso con password, stato della domanda)
      if (url.pathname === '/area-socio' || url.pathname.startsWith('/area-socio/')) {
        return gestisciAreaSocio(request, env, url, await caricaImpostazioni(env, request));
      }
      // Modulo Pubblico di Iscrizione
      if (url.pathname === '/iscrizione' && request.method === 'POST') {
        return handleIscrizionePost(request, env, await caricaImpostazioni(env));
      }
      if (url.pathname === '/iscrizione' || url.pathname === '/') {
        return new Response(await renderWizardIscrizione(env, await caricaImpostazioni(env, request)), {
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        });
      }
      // Moduli pubblici creati con il Form Builder 5.1
      if (url.pathname.startsWith('/modulo/')) {
        const codice = url.pathname.slice(8).replace(/\/+$/, '').toLowerCase();
        const impostazioni = await caricaImpostazioni(env, request);
        if (request.method === 'POST') return handleModuloPubblicoPost(request, env, codice, impostazioni);
        return renderModuloPubblico(env, codice, impostazioni);
      }

      return new Response("Pagina non trovata", { status: 404 });
    } catch (fatalErr) {
      // Pacchetto I1: pagina d'errore sicura (prima mostrava a chiunque il dettaglio tecnico interno)
      return rispostaErrore(env, request, fatalErr, 'Errore durante la richiesta');
    }
}
