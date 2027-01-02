// src/area1-soci/1-5-client.js
// Sezione 1.5 · script del browser: filtri, scheda del socio, promemoria, tessera, ricevuta, CSV
// (Pacchetto R3, 02/01/2027: parte del vecchio 1-5-tessere-quote.js, codice invariato).
// datiJson: dati della pagina già pronti per <script> (i «<» sono protetti); prossimoJson: prossimo numero di tessera, in JSON.
export function scriptTessereQuote(datiJson, prossimoJson) {
  return `  <script>
    (function () {
      var D = ${datiJson};
      var filtro = 'tutti';
      var corrente = null;
      function e(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
      function eur(n) { return Number(n || 0).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' }); }
      function quota(id) { return D.quote.find(function (q) { return String(q.socio_id) === String(id); }); }
      function attiva(sel, attr, val) {
        document.querySelectorAll(sel).forEach(function (b) { b.classList.toggle('attivo', b.getAttribute(attr) === val); });
      }

      // Conferme verdi: spariscono da sole dopo 6 secondi e non ricompaiono ricaricando la pagina
      (function () {
        var av = document.getElementById('tq-avviso');
        if (!av) return;
        try { var u = new URL(location.href); u.searchParams.delete('msg'); history.replaceState(null, '', u.toString()); } catch (e) {}
        if (av.getAttribute('data-temporaneo') !== '1' || u.searchParams.get('ricevuta')) return;
        setTimeout(function () { av.style.opacity = '0'; setTimeout(function () { av.remove(); }, 500); }, 6000);
      })();
      window.tqFiltra = function (f, btn) {
        filtro = f;
        btn.parentNode.querySelectorAll('.tq-tab').forEach(function (b) { b.classList.remove('attivo'); });
        btn.classList.add('attivo');
        tqApplica();
      };
      window.tqApplica = function () {
        var q = (document.getElementById('tq-cerca').value || '').toLowerCase();
        var n = 0;
        document.querySelectorAll('.tq-row').forEach(function (r) {
          var passa = filtro === 'tutti' || r.dataset.stato === filtro || (filtro === 'nonavvisati' && r.dataset.stato === 'daversare' && r.dataset.avvisato === '0');
          var ok = passa && r.dataset.cerca.indexOf(q) !== -1;
          r.style.display = ok ? '' : 'none';
          if (ok) n++;
        });
        if (D.soci.length) document.getElementById('tq-vuoto').style.display = n ? 'none' : 'block';
      };
      window.tqScegliQuota = function (b) {
        attiva('.tq-chip-quota', 'data-nome', b.getAttribute('data-nome'));
        document.getElementById('tq-categoria').value = b.getAttribute('data-nome');
        document.getElementById('tq-importo').value = String(b.getAttribute('data-importo')).replace(',', '.');
      };
      window.tqScegliMetodo = function (b) {
        attiva('.tq-chip-metodo', 'data-metodo', b.getAttribute('data-metodo'));
        document.getElementById('tq-metodo').value = b.getAttribute('data-metodo');
      };
      window.tqApri = function (id) {
        var s = D.soci.find(function (x) { return String(x.id) === String(id); });
        if (!s) return;
        corrente = s;
        var q = quota(id) || {};
        document.getElementById('tq-titolo').textContent = (s.cognome || '') + ' ' + (s.nome || '');
        document.getElementById('tq-sotto').textContent = 'Tessera ' + (s.numero_tessera_aps || 'n.d.') + ' · Anno sociale ' + D.etichetta;
        document.getElementById('tq-socio').value = s.id;
        document.getElementById('tq-e-socio').value = s.id;
        document.getElementById('tq-importo').value = q.importo != null ? q.importo : '';
        document.getElementById('tq-data').value = q.data_versamento ? String(q.data_versamento).slice(0, 10) : new Date().toISOString().slice(0, 10);
        document.getElementById('tq-ricevuta').value = q.numero_ricevuta || '';
        document.getElementById('tq-uilt').value = q.tessera_uilt || '';
        document.getElementById('tq-uilt-anno').value = q.anno_uilt || D.uiltAnno;
        document.getElementById('tq-note').value = q.note || '';
        document.getElementById('tq-categoria').value = q.categoria || '';
        document.getElementById('tq-metodo').value = q.metodo || '';
        attiva('.tq-chip-quota', 'data-nome', q.categoria || '');
        attiva('.tq-chip-metodo', 'data-metodo', q.metodo || '');
        document.getElementById('tq-elimina').style.display = q.socio_id ? '' : 'none';
        document.getElementById('tq-stampa-btn').style.display = q.socio_id ? '' : 'none';
        if (!q.socio_id) { document.getElementById('tq-metodo').value = 'Contanti'; attiva('.tq-chip-metodo', 'data-metodo', 'Contanti'); }
        document.getElementById('tq-t-socio').value = s.id;
        document.getElementById('tq-t-numero').value = s.numero_tessera_aps || '';
        document.getElementById('tq-t-attuale').value = s.numero_tessera_aps || '';
        document.getElementById('tq-t-azione').value = 'salva';
        document.getElementById('tq-t-prossimo').value = '0';
        document.getElementById('tq-t-annulla').style.display = s.numero_tessera_aps ? '' : 'none';
        document.getElementById('tq-promemoria-box').style.display = q.socio_id ? 'none' : '';
        var dest = destinatarioEmail(s);
        document.getElementById('tq-p-email').style.display = dest.indirizzo ? '' : 'none';
        document.getElementById('tq-p-wa').style.display = s.telefono ? '' : 'none';
        document.getElementById('tq-p-nessuno').style.display = (dest.indirizzo || s.telefono) ? 'none' : '';
        document.getElementById('tq-p-indirizzo').textContent = dest.indirizzo ? 'Email a: ' + dest.indirizzo + (dest.tutore ? ' (genitore/tutore)' : '') : '';
        document.getElementById('tq-modal').classList.add('aperto');
        if (window.allegatiApri) window.allegatiApri('docs-1-5', s.id);
      };
      var PROSSIMO = ${prossimoJson};
      // Stesso indirizzo usato dal server: per i minori quello del genitore/tutore, se presente
      function destinatarioEmail(s) {
        var minore = Number(s.is_minore) === 1 && s.tutore_id;
        if (minore && s.tutore_email) return { indirizzo: s.tutore_email, tutore: true };
        return { indirizzo: s.email || '', tutore: false };
      }
      function testoPromemoria(s) {
        var nome = s ? ((s.nome || '') + ' ' + (s.cognome || '')).trim() : '';
        return 'Gentile ' + (nome || 'socia/socio') + ',\\n' +
          'ti ricordiamo che la quota associativa per l\\'anno sociale ' + D.etichetta + ' di ' + D.nomeAps + ' risulta ancora da versare.\\n' +
          'Puoi versarla in contanti al prossimo incontro oppure con bonifico.\\n' +
          'Se hai già provveduto, ignora pure questo messaggio.\\nGrazie!\\n' + D.nomeAps;
      }
      function telWa(t) {
        var n = String(t || '').replace(/[^0-9]/g, '');
        if (n.indexOf('00') === 0) n = n.slice(2);
        if (n.length === 10 && n.charAt(0) === '3') n = '39' + n;
        return n;
      }
      window.tqPromemoria = function (id, canale) {
        var s = id ? D.soci.find(function (x) { return String(x.id) === String(id); }) : corrente;
        if (!s) return;
        var oggetto = 'Promemoria quota associativa ' + D.etichetta + ' - ' + D.nomeAps;
        if (canale === 'email') {
          var dest = destinatarioEmail(s);
          var nome = ((s.nome || '') + ' ' + (s.cognome || '')).trim();
          if (!dest.indirizzo) return alert('Nessuna email in anagrafica per ' + nome + '. Aggiungila dall\\'anagrafica del socio in 1.2 Libro Soci.');
          if (!confirm('Inviare ora il promemoria via email a ' + nome + '?\\n\\nIndirizzo: ' + dest.indirizzo + (dest.tutore ? ' (genitore/tutore)' : '') + '\\n\\nSe l\\'indirizzo non è corretto premi Annulla e correggilo nell\\'anagrafica del socio (1.2 Libro Soci).')) return;
          var f = document.getElementById('tq-form-promemoria');
          f.socio_id.value = s.id; f.tutti.value = ''; f.canale.value = '';
          f.submit();
        } else {
          if (!s.telefono) return alert('Nessun telefono in anagrafica per questo socio.');
          window.open('https://wa.me/' + telWa(s.telefono) + '?text=' + encodeURIComponent(testoPromemoria(s)), '_blank');
          // Al ritorno sulla pagina: chiede se il messaggio è partito, per segnare il socio come avvisato
          setTimeout(function () {
            var nomeWa = ((s.nome || '') + ' ' + (s.cognome || '')).trim();
            if (!confirm('Hai inviato il messaggio WhatsApp a ' + nomeWa + '?\\n\\nPremi OK per segnarlo come avvisato (la data comparirà accanto al pagamento). Premi Annulla se non l\\'hai inviato.')) return;
            var fw = document.getElementById('tq-form-promemoria');
            fw.socio_id.value = s.id; fw.tutti.value = ''; fw.canale.value = 'whatsapp';
            fw.submit();
          }, 1500);
        }
      };
      // Cronologia dei promemoria di un socio (pulsante «Promemoria inviato»)
      window.tqStorico = function (id) {
        var s = D.soci.find(function (x) { return String(x.id) === String(id); });
        if (!s) return;
        var el = (D.storico[String(id)] || []).slice().reverse();
        document.getElementById('tq-st-titolo').textContent = ((s.nome || '') + ' ' + (s.cognome || '')).trim();
        document.getElementById('tq-st-elenco').innerHTML = el.map(function (p) {
          var q = String(p.quando || ''); var data = q.slice(8, 10) + '/' + q.slice(5, 7) + '/' + q.slice(0, 4) + ' alle ' + q.slice(11, 16);
          return '<div class="tq-st-riga"><b>Quando</b><span>' + e(data) + '</span>' +
            '<b>Canale</b><span>' + (p.canale === 'whatsapp' ? 'WhatsApp' : 'Email') + '</span>' +
            '<b>' + (p.canale === 'whatsapp' ? 'Numero' : 'Indirizzo') + '</b><span>' + (p.destinatario ? e(p.destinatario) : '<i>non registrato</i>') + '</span>' +
            '<b>Operatore</b><span>' + (p.operatore ? e(p.operatore) : '<i>non registrato</i>') + '</span></div>';
        }).join('');
        var be = document.getElementById('tq-st-email'), bw = document.getElementById('tq-st-wa');
        be.hidden = !(s.email || s.tutore_id); bw.hidden = !s.telefono;
        be.onclick = function () { tqChiudiStorico(); tqPromemoria(s.id, 'email'); };
        bw.onclick = function () { tqChiudiStorico(); tqPromemoria(s.id, 'whatsapp'); };
        var m = document.getElementById('tq-storico'); m.classList.add('aperto');
        document.querySelector('#tq-storico .tq-btn').focus();
      };
      window.tqChiudiStorico = function () { document.getElementById('tq-storico').classList.remove('aperto'); };
      document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') tqChiudiStorico(); });
      window.tqPromemoriaTutti = function () {
        // Un'email separata per ogni socio (nessuno vede gli indirizzi degli altri), dal mittente dell'associazione
        if (!confirm('Inviare il promemoria via email a tutti i soci che devono ancora versare la quota ' + D.etichetta + '?\\nChi lo ha già ricevuto negli ultimi 7 giorni viene saltato.')) return;
        var f = document.getElementById('tq-form-promemoria');
        f.socio_id.value = ''; f.tutti.value = '1'; f.canale.value = '';
        f.submit();
      };
      window.tqCopiaTesto = function () {
        var t = testoPromemoria(null);
        if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { alert('Testo del promemoria copiato.'); });
        else prompt('Copia il testo:', t);
      };
      window.tqUsaProssimo = function () {
        document.getElementById('tq-t-numero').value = PROSSIMO;
        document.getElementById('tq-t-prossimo').value = '1';
      };
      window.tqAnnullaTessera = function () {
        if (!corrente || !corrente.numero_tessera_aps) return alert('Questo socio non ha una tessera da annullare.');
        var motivo = prompt('Motivo dell\\'annullamento della tessera ' + corrente.numero_tessera_aps + ' (es. smarrita, emessa per errore):');
        if (motivo === null) return;
        document.getElementById('tq-t-azione').value = 'annulla';
        document.getElementById('tq-t-motivo').value = motivo;
        document.getElementById('tq-form-tessera').submit();
      };
      window.tqChiudi = function () { document.getElementById('tq-modal').classList.remove('aperto'); };
      window.tqElimina = function () {
        if (!confirm('Annullare la quota registrata per questo socio?')) return;
        document.getElementById('tq-form-elimina').submit();
      };
      // Pacchetto H-bis: ricevuta su A4 in due copie (socio + associazione) con i dati dell'ente da 6.6 e 6.2.
      // Si apre dalla riga del socio, dalla scheda «Modifica» o dalla conferma subito dopo il salvataggio.
      window.tqRicevuta = function (id) {
        var s = id ? D.soci.find(function (x) { return String(x.id) === String(id); }) : corrente;
        var q = s ? quota(s.id) : null;
        if (!s || !q) { alert("Per questo socio non risulta ancora una quota versata nell'anno " + D.etichetta + "."); return; }
        if (!window.RicevutaAPS) { alert('Stampa non disponibile: ricarica la pagina e riprova.'); return; }
        window.RicevutaAPS.stampa(D.modello, D.ente, {
          numero: q.numero_ricevuta || '', data: String(q.data_versamento || '').slice(0, 10).split('-').reverse().join('/'),
          socio: ((s.nome || '') + ' ' + (s.cognome || '')).trim(), codice_fiscale: s.codice_fiscale || '', importo: eur(q.importo),
          anno_sociale: D.etichetta, periodo: D.periodo, categoria: q.categoria || '', metodo: q.metodo || '',
          tessera_aps: s.numero_tessera_aps || '', tessera_uilt: q.tessera_uilt || '', anno_uilt: q.anno_uilt || D.uiltAnno
        });
      };

      // Subito dopo il salvataggio di una quota, la conferma offre la stampa della ricevuta
      (function () {
        var u; try { u = new URL(location.href); } catch (er) { return; }
        var id = u.searchParams.get("ricevuta");
        if (!id) return;
        u.searchParams.delete("ricevuta");
        try { history.replaceState(null, "", u.toString()); } catch (er) {}
        var av = document.getElementById("tq-avviso");
        if (!av || !quota(id)) return;
        av.setAttribute("data-temporaneo", "");
        av.style.display = "flex"; av.style.alignItems = "center"; av.style.gap = "1rem"; av.style.flexWrap = "wrap";
        var b = document.createElement("button");
        b.type = "button"; b.className = "tq-btn tq-btn-primary"; b.textContent = "🖨️ Stampa la ricevuta";
        b.addEventListener("click", function () { tqRicevuta(id); });
        av.appendChild(b);
      })();
      window.tqCsv = function () {
        var cell = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
        var righe = [['Tessera APS', 'Cognome', 'Nome', 'Codice fiscale', 'Anno sociale', 'Categoria', 'Importo', 'Metodo', 'Data versamento', 'N. ricevuta', 'Tessera UILT', 'Anno UILT', 'Note']];
        D.soci.forEach(function (s) {
          var q = quota(s.id) || {};
          righe.push([s.numero_tessera_aps, s.cognome, s.nome, s.codice_fiscale, D.etichetta, q.categoria, q.importo != null ? String(q.importo).replace('.', ',') : '', q.metodo, q.data_versamento, q.numero_ricevuta, q.tessera_uilt, q.tessera_uilt ? (q.anno_uilt || D.uiltAnno) : '', q.note]);
        });
        var csv = righe.map(function (r) { return r.map(cell).join(';'); }).join(String.fromCharCode(13, 10));
        var blob = new Blob([String.fromCharCode(65279) + csv], { type: 'text/csv;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'quote-sociali-' + String(D.etichetta).replace('/', '-') + '.csv';
        a.click();
      };
    })();
  </script>`;
}
