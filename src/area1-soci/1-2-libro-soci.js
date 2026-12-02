// src/area1-soci/1-2-libro-soci.js
// Libro Soci: consultazione, ricerca ed esportazione CSV dei soci approvati/attivi.
// Nessuna modifica allo schema D1: usa i campi già esposti dalle tabelle soci e tutori.

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function statoSocio(socio) {
  return String(socio?.stato_richiesta || socio?.stato_ammissione || '').trim().toLowerCase();
}

function socioAttivo(socio) {
  const stato = statoSocio(socio);
  return stato === 'approvato' || stato === 'attivo';
}

function eMinore(socio) {
  return Boolean(socio?.tutore_id || socio?.tutore_nome || String(socio?.tipo_socio || '').toLowerCase() === 'minore');
}

function tipoSocio(socio) {
  const raw = String(socio?.tipo_socio || '').trim();
  const normalizzato = raw.toLowerCase();
  if (eMinore(socio)) return 'Minore';
  if (normalizzato.includes('sosten')) return 'Sostenitore';
  if (!raw || normalizzato === 'ordinario') return 'Ordinario';
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function dataAmmissione(socio) {
  const valore = socio?.data_delibera || socio?.data_ammissione || socio?.created_at || '';
  if (!valore) return '';
  const data = String(valore).slice(0, 10);
  const parti = data.split('-');
  return parti.length === 3 ? `${parti[2]}/${parti[1]}/${parti[0]}` : data;
}

export function renderLibroSociView(soci = [], settings = {}, msg = '') {
  const primaryColor = settings.colore_primario || '#D98295';
  const nomeAps = settings.nome_aps || 'Associazione';
  const attivi = (Array.isArray(soci) ? soci : []).filter(socioAttivo);
  const ordinari = attivi.filter(s => !eMinore(s) && !String(s.tipo_socio || '').toLowerCase().includes('sosten'));
  const minori = attivi.filter(eMinore);
  const sostenitori = attivi.filter(s => String(s.tipo_socio || '').toLowerCase().includes('sosten'));
  const datiJson = JSON.stringify(attivi).replace(/</g, '\\u003c');

  return `
  <style>
    .libro-wrap { max-width: 1400px; margin: 0 auto; padding: 1.5rem; color: #f4f4f5; font-family: 'Outfit', sans-serif; }
    .libro-header { display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; flex-wrap:wrap; margin-bottom:1.4rem; }
    .libro-title { margin:0 0 .35rem; color:#fff; font-size:1.65rem; letter-spacing:-.02em; }
    .libro-subtitle { margin:0; color:#a1a1aa; font-size:.9rem; }
    .libro-actions { display:flex; gap:.6rem; flex-wrap:wrap; }
    .libro-btn { display:inline-flex; align-items:center; gap:.45rem; border:1px solid #383c4e; border-radius:8px; padding:.62rem .9rem; color:#f4f4f5; background:#1f212a; font-size:.84rem; font-weight:600; text-decoration:none; cursor:pointer; }
    .libro-btn:hover { border-color:${primaryColor}; background:#282b36; }
    .libro-btn-primary { background:${primaryColor}; border-color:${primaryColor}; color:#fff; }
    .libro-stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:.8rem; margin-bottom:1.2rem; }
    .libro-stat { background:#181920; border:1px solid #272a37; border-radius:10px; padding:1rem 1.1rem; }
    .libro-stat-label { color:#a1a1aa; font-size:.76rem; font-weight:600; text-transform:uppercase; letter-spacing:.04em; }
    .libro-stat-value { color:#fff; font-size:1.7rem; font-weight:800; margin-top:.3rem; }
    .libro-toolbar { background:#181920; border:1px solid #272a37; border-radius:10px; padding:.85rem; display:flex; gap:.7rem; flex-wrap:wrap; align-items:center; margin-bottom:.9rem; }
    .libro-search { flex:1; min-width:230px; background:#111218; border:1px solid #333645; border-radius:7px; color:#fff; padding:.7rem .85rem; font:inherit; font-size:.88rem; outline:none; }
    .libro-search:focus { border-color:${primaryColor}; }
    .libro-filter { background:#111218; color:#e4e4e7; border:1px solid #333645; border-radius:7px; padding:.68rem .8rem; font:inherit; font-size:.84rem; }
    .libro-table-card { background:#181920; border:1px solid #272a37; border-radius:10px; overflow:hidden; }
    .libro-scroll { overflow-x:auto; }
    .libro-table { width:100%; border-collapse:collapse; text-align:left; font-size:.85rem; min-width:900px; }
    .libro-table th { background:#14151c; color:#a1a1aa; padding:.85rem .95rem; font-size:.74rem; text-transform:uppercase; letter-spacing:.04em; border-bottom:1px solid #272a37; }
    .libro-table td { color:#e4e4e7; padding:.9rem .95rem; border-bottom:1px solid #242631; vertical-align:middle; }
    .libro-table tr:hover td { background:#1c1e27; }
    .libro-name { color:#fff; font-weight:700; }
    .libro-muted { color:#a1a1aa; font-size:.78rem; margin-top:.2rem; }
    .libro-badge { display:inline-flex; border-radius:999px; padding:.22rem .55rem; font-size:.72rem; font-weight:700; color:#c4b5fd; background:rgba(139,92,246,.13); border:1px solid rgba(139,92,246,.25); }
    .libro-empty { padding:2.5rem 1rem; text-align:center; color:#a1a1aa; }
    .libro-empty strong { display:block; color:#e4e4e7; margin-bottom:.4rem; }
    .libro-count { padding:.7rem .95rem; color:#a1a1aa; font-size:.78rem; border-top:1px solid #272a37; }
    @media(max-width:640px) { .libro-wrap { padding:1rem .75rem; } .libro-title { font-size:1.4rem; } .libro-actions,.libro-btn { width:100%; justify-content:center; } .libro-filter { flex:1; } }
  </style>

  <main class="libro-wrap">
    ${msg === 'errore_db' ? `<div class="libro-db-error" style="padding:.8rem 1rem;margin-bottom:1rem;border:1px solid #ef4444;border-radius:8px;color:#fca5a5;background:rgba(239,68,68,.1)">Non è stato possibile leggere i dati soci dal database. Riprova più tardi o controlla i log D1.</div>` : ''}
    <header class="libro-header">
      <div>
        <h1 class="libro-title">1.2 Libro Soci Ufficiale</h1>
        <p class="libro-subtitle">Registro dei soci approvati di ${escapeHtml(nomeAps)}. I nominativi in attesa restano nella Sezione 1.1.</p>
      </div>
      <div class="libro-actions">
        <button type="button" class="libro-btn" onclick="window.print()">🖨️ Stampa</button>
        <button type="button" class="libro-btn libro-btn-primary" id="esportaLibroSoci">⬇️ Esporta CSV</button>
      </div>
    </header>

    <section class="libro-stats" aria-label="Riepilogo soci">
      <div class="libro-stat"><div class="libro-stat-label">Soci approvati</div><div class="libro-stat-value">${attivi.length}</div></div>
      <div class="libro-stat"><div class="libro-stat-label">Ordinari</div><div class="libro-stat-value">${ordinari.length}</div></div>
      <div class="libro-stat"><div class="libro-stat-label">Minori</div><div class="libro-stat-value">${minori.length}</div></div>
      <div class="libro-stat"><div class="libro-stat-label">Sostenitori</div><div class="libro-stat-value">${sostenitori.length}</div></div>
    </section>

    <section class="libro-toolbar" aria-label="Ricerca e filtri">
      <input id="ricercaLibroSoci" class="libro-search" type="search" placeholder="Cerca per nome, codice fiscale o tessera…" aria-label="Cerca soci">
      <select id="filtroTipoLibroSoci" class="libro-filter" aria-label="Filtra per categoria">
        <option value="tutti">Tutte le categorie</option><option value="ordinario">Ordinari</option><option value="minore">Minori</option><option value="sostenitore">Sostenitori</option>
      </select>
    </section>

    <section class="libro-table-card">
      <div class="libro-scroll">
        <table class="libro-table">
          <thead><tr><th>N. tessera</th><th>Socio</th><th>Categoria</th><th>Codice fiscale</th><th>Ammissione</th><th>Verbale CD</th><th>Tutore</th></tr></thead>
          <tbody id="righeLibroSoci"></tbody>
        </table>
      </div>
      <div id="statoLibroSoci" class="libro-count" aria-live="polite"></div>
    </section>
  </main>

  <script type="application/json" id="datiLibroSoci">${datiJson}</script>
  <script>
    (function() {
      var dati = JSON.parse(document.getElementById('datiLibroSoci').textContent || '[]');
      var ricerca = document.getElementById('ricercaLibroSoci');
      var filtro = document.getElementById('filtroTipoLibroSoci');
      var tbody = document.getElementById('righeLibroSoci');
      var stato = document.getElementById('statoLibroSoci');
      var escape = function(v) { return String(v == null ? '' : v).replace(/[&<>\"']/g, function(c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]; }); };
      var minore = function(s) { return !!(s.tutore_id || s.tutore_nome || String(s.tipo_socio || '').toLowerCase() === 'minore'); };
      var tipo = function(s) {
        var raw = String(s.tipo_socio || '').trim();
        if (minore(s)) return 'Minore';
        if (raw.toLowerCase().indexOf('sosten') !== -1) return 'Sostenitore';
        return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : 'Ordinario';
      };
      var data = function(s) {
        var v = String(s.data_delibera || s.data_ammissione || s.created_at || '').slice(0,10);
        var p = v.split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : v;
      };
      function mostra() {
        var q = (ricerca.value || '').trim().toLowerCase();
        var cat = filtro.value;
        var righe = dati.filter(function(s) {
          var t = tipo(s).toLowerCase();
          var testo = [s.nome, s.cognome, s.codice_fiscale, s.numero_tessera_aps, s.numero_tessera, s.tutore_nome, s.tutore_cognome].join(' ').toLowerCase();
          var catOk = cat === 'tutti' || t.indexOf(cat) !== -1;
          return catOk && (!q || testo.indexOf(q) !== -1);
        });
        tbody.innerHTML = righe.map(function(s) {
          var nome = [s.cognome, s.nome].filter(Boolean).join(' ') || 'Nominativo non disponibile';
          var tessera = s.numero_tessera_aps || s.numero_tessera || '—';
          var tutore = [s.tutore_cognome, s.tutore_nome].filter(Boolean).join(' ') || '—';
          return '<tr><td><strong>' + escape(tessera) + '</strong></td>' +
            '<td><div class="libro-name">' + escape(nome) + '</div><div class="libro-muted">' + escape(s.email || '') + '</div></td>' +
            '<td><span class="libro-badge">' + escape(tipo(s)) + '</span></td>' +
            '<td><code>' + escape(s.codice_fiscale || '—') + '</code></td>' +
            '<td>' + escape(data(s) || '—') + '</td>' +
            '<td>' + escape(s.numero_verbale || '—') + '</td>' +
            '<td>' + escape(tutore) + '</td></tr>';
        }).join('');
        if (!righe.length) {
          tbody.innerHTML = '<tr><td colspan="7"><div class="libro-empty"><strong>' + (dati.length ? 'Nessun socio corrisponde alla ricerca' : (document.querySelector('.libro-db-error') ? 'Dati non disponibili' : 'Nessun socio approvato trovato')) + '</strong>' + (dati.length ? 'Prova a cambiare il testo o la categoria.' : (document.querySelector('.libro-db-error') ? 'La lettura del database non è riuscita; riprova dopo aver verificato il servizio.' : 'Le domande ancora in attesa non vengono mostrate qui.')) + '</div></td></tr>';
        }
        stato.textContent = 'Soci visualizzati: ' + righe.length + ' di ' + dati.length;
      }
      ricerca.addEventListener('input', mostra);
      filtro.addEventListener('change', mostra);
      document.getElementById('esportaLibroSoci').addEventListener('click', function() {
        var q = (ricerca.value || '').trim().toLowerCase();
        var cat = filtro.value;
        var righe = dati.filter(function(s) {
          var t = tipo(s).toLowerCase();
          var testo = [s.nome, s.cognome, s.codice_fiscale, s.numero_tessera_aps, s.numero_tessera, s.tutore_nome, s.tutore_cognome].join(' ').toLowerCase();
          return (cat === 'tutti' || t.indexOf(cat) !== -1) && (!q || testo.indexOf(q) !== -1);
        });
        var campi = ['Numero tessera','Cognome','Nome','Categoria','Codice fiscale','Data ammissione','Numero verbale','Email','Telefono','Tutore'];
        var csvCell = function(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
        var csv = [campi].concat(righe.map(function(s) { return [s.numero_tessera_aps || s.numero_tessera || '', s.cognome || '', s.nome || '', tipo(s), s.codice_fiscale || '', data(s), s.numero_verbale || '', s.email || '', s.telefono || '', [s.tutore_cognome, s.tutore_nome].filter(Boolean).join(' ')]; })).map(function(r) { return r.map(csvCell).join(';'); }).join('\\r\\n');
        var blob = new Blob(['\\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
        var link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'libro-soci-' + new Date().toISOString().slice(0,10) + '.csv';
        document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(link.href);
      });
      mostra();
    })();
  </script>`;
}
