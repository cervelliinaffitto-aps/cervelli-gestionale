// src/area1-soci/1-1-avviso-nuove.js
// PACCHETTO I2a-bis (01/01/2027) — 1.1 · Avviso delle domande arrivate mentre la pagina è aperta (debito N-1.1).
// Regola §16.12 «Un errore non cancella mai il lavoro dell'operatore»: la pagina NON si ricarica da sola.
// - Ogni 60 secondi, solo con la scheda del browser in vista, la pagina chiede al gestionale quali domande sono
//   in attesa (GET /admin/api/domande-nuove, permesso «Visualizzare» di 1.1, controllato da regolaRotta).
// - La risposta contiene solo i numeri di pratica, mai nomi o altri dati (minimizzazione, art. 5 GDPR).
// - Se tra quelle in attesa ce n'è una che la pagina non mostra, compare l'avviso «📨 1 nuova domanda · Aggiorna l'elenco».
//   L'operatore decide quando aggiornare; con una finestra aperta (fascicolo, modifica, domanda cartacea, regole)
//   il gestionale chiede conferma prima, perché il lavoro non salvato andrebbe perso.
// - Se la sessione è scaduta il controllo si ferma senza messaggi: al clic successivo il gestionale chiede l'accesso.

export const ROTTA_DOMANDE_NUOVE = '/admin/api/domande-nuove';
export const SECONDI_CONTROLLO = 60;

// Numeri di pratica delle domande in attesa di delibera (stessa condizione dell'elenco di 1.1)
async function praticheInAttesa(env) {
  const r = await env.DB.prepare("SELECT id FROM soci WHERE stato_richiesta = 'in_attesa' OR stato_richiesta IS NULL").all();
  return (r.results || []).map(x => String(x.id));
}

// GET /admin/api/domande-nuove → { inAttesa: ['12', '13'] }
export async function rispostaDomandeNuove(env) {
  const intestazioni = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  try {
    return new Response(JSON.stringify({ inAttesa: await praticheInAttesa(env) }), { headers: intestazioni });
  } catch (err) {
    console.error('Controllo delle domande nuove non riuscito:', err);
    return new Response(JSON.stringify({ errore: 'non disponibile' }), { status: 500, headers: intestazioni });
  }
}

// Avviso e controllo periodico, da aggiungere in fondo alla pagina 1.1.
// mostrate: numeri di pratica delle domande in attesa già presenti nell'elenco.
export function avvisoDomandeNuove(mostrate = [], settings = {}) {
  const primario = /^#[0-9a-f]{3,8}$/i.test(settings.colore_primario || '') ? settings.colore_primario : '#D98295';
  const suPrimario = /^#[0-9a-f]{3,8}$/i.test(settings.su_primario || '') ? settings.su_primario : '#ffffff';
  const alone = primario.length === 7 ? primario + '22' : 'rgba(217,130,149,.13)'; // bordo luminoso leggero
  const elenco = JSON.stringify((mostrate || []).map(String)).replace(/</g, '\\u003c');
  return `
  <div id="avvisoNuove" class="nuove-avviso" role="status" aria-live="polite" hidden>
    <span class="nuove-testo" id="avvisoNuoveTesto"></span>
    <button type="button" class="nuove-aggiorna" id="avvisoNuoveAggiorna">Aggiorna l'elenco</button>
    <button type="button" class="nuove-chiudi" id="avvisoNuoveChiudi" aria-label="Nascondi l'avviso" title="Nascondi: ricompare se arriva un'altra domanda">&times;</button>
  </div>
  <style>
    .nuove-avviso { position: fixed; left: 50%; bottom: 1.5rem; transform: translateX(-50%); z-index: 9000; display: flex; align-items: center; gap: .75rem;
      max-width: calc(100vw - 2rem); padding: .55rem .6rem .55rem 1.1rem; border-radius: 999px; background: #111218; color: #f4f4f5;
      border: 1px solid ${primario}; box-shadow: 0 10px 30px rgba(0,0,0,.45), 0 0 0 4px ${alone}; font-size: .95rem; animation: nuove-entra .25s ease-out; }
    .nuove-avviso[hidden] { display: none; }
    .nuove-testo { font-weight: 600; white-space: nowrap; }
    .nuove-aggiorna { background: ${primario}; color: ${suPrimario}; border: 0; border-radius: 999px; padding: .5rem 1rem; font-weight: 700; font-size: .92rem; cursor: pointer; white-space: nowrap; }
    .nuove-aggiorna:hover { filter: brightness(1.08); }
    .nuove-chiudi { background: transparent; border: 0; color: inherit; opacity: .7; font-size: 1.35rem; line-height: 1; padding: .2rem .45rem; cursor: pointer; border-radius: 50%; }
    .nuove-chiudi:hover { opacity: 1; }
    .nuove-avviso button:focus-visible { outline: 2px solid ${primario}; outline-offset: 2px; }
    body.light-theme .nuove-avviso { background: #ffffff; color: #18181b; box-shadow: 0 10px 30px rgba(15,23,42,.18), 0 0 0 4px ${alone}; }
    @keyframes nuove-entra { from { opacity: 0; transform: translate(-50%, 12px); } to { opacity: 1; transform: translate(-50%, 0); } }
    @media (prefers-reduced-motion: reduce) { .nuove-avviso { animation: none; } }
    @media (max-width: 560px) { .nuove-avviso { bottom: 1rem; gap: .5rem; padding-left: .9rem; font-size: .88rem; } .nuove-aggiorna { padding: .45rem .8rem; font-size: .85rem; } }
  </style>
  <script>
  (function () {
    var mostrate = new Set(${elenco});
    var avviso = document.getElementById('avvisoNuove'), testo = document.getElementById('avvisoNuoveTesto');
    var ogni = ${SECONDI_CONTROLLO} * 1000, ultimo = Date.now(), fermo = false, nascoste = 0, timer = null;
    function mostra(n) {
      if (!n || n <= nascoste) { avviso.hidden = true; return; }
      testo.textContent = '📨 ' + n + (n === 1 ? ' nuova domanda' : ' nuove domande');
      avviso.hidden = false;
    }
    function controlla() {
      if (fermo || document.visibilityState !== 'visible') return;
      ultimo = Date.now();
      fetch('${ROTTA_DOMANDE_NUOVE}', { headers: { 'Accept': 'application/json' }, credentials: 'same-origin', cache: 'no-store' })
        .then(function (r) {
          // Sessione scaduta o permesso tolto: la risposta non è il JSON atteso, il controllo si ferma
          if (!r.ok || r.redirected || (r.headers.get('Content-Type') || '').indexOf('application/json') < 0) { if (r.status !== 500) fermo = true; return null; }
          return r.json();
        })
        .then(function (d) {
          if (!d || !Array.isArray(d.inAttesa)) return;
          mostra(d.inAttesa.filter(function (id) { return !mostrate.has(String(id)); }).length);
        })
        .catch(function () { /* rete assente: si riprova al giro successivo */ });
    }
    timer = setInterval(controlla, ogni);
    // Tornando sulla scheda dopo più di un minuto il controllo parte subito
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && Date.now() - ultimo >= ogni) controlla(); });
    document.getElementById('avvisoNuoveChiudi').addEventListener('click', function () {
      nascoste = parseInt((testo.textContent.match(/\\d+/) || ['0'])[0], 10) || 0;
      avviso.hidden = true;
    });
    document.getElementById('avvisoNuoveAggiorna').addEventListener('click', function () {
      var aperta = document.querySelector('.modal-overlay.active');
      if (aperta && !confirm('Hai una finestra aperta. Aggiornando l\\'elenco perdi quello che non hai ancora salvato. Vuoi aggiornare lo stesso?')) return;
      // Senza i messaggi dell'ultima operazione, che altrimenti ricomparirebbero
      var u = new URL(location.href);
      ['msg', 'error'].forEach(function (k) { u.searchParams.delete(k); });
      location.href = u.pathname + u.search;
    });
  })();
  </script>`;
}
