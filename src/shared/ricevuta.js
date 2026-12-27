// src/shared/ricevuta.js
// Pacchetto H-ter · Modello della ricevuta delle quote, unico per tutto il gestionale.
// - Si modifica in 5.3 (Builder Tessera & Ricevute) e si stampa da 1.5 (Tessere & Quote).
// - In D1 stanno solo due chiavi: «ricevuta_modello» (JSON) e «nota_ricevuta» (testo). Un campo vuoto = testo predefinito.
// - La stampa avviene in una finestra separata (iframe) che aspetta il caricamento del logo prima di stampare:
//   così il logo non manca più sul foglio.
import { NOTA_RICEVUTA_PREDEFINITA, datiPer } from './dati-extra.js';

export const TESTO_RICEVUTA_PREDEFINITO = "Si dichiara di aver ricevuto da **{socio}** (C.F. {codice_fiscale}) la somma di **{importo}** a titolo di quota associativa per l'anno sociale **{anno_sociale}** ({periodo}), categoria {categoria}, versata tramite {metodo}.";

export const MODELLO_RICEVUTA_PREDEFINITO = {
  logo: 'chiaro',          // chiaro | scuro | dedicato | nessuno
  logo_url: '',            // solo se «dedicato»
  logo_h: 16,              // altezza del logo in millimetri
  intestazione: 'sinistra',// sinistra | centro
  titolo: 'Ricevuta',
  testo: TESTO_RICEVUTA_PREDEFINITO,
  firma: 'Il Tesoriere',
  luogo: '',
  copie: 2,                // 1 | 2
  colore: 'nero',          // nero | associazione
  mostra_dati_ente: true,
  mostra_extra: true,
  mostra_tessere: true
};

export const SEGNAPOSTI_RICEVUTA = [
  ['socio', 'Nome e cognome del socio'], ['codice_fiscale', 'Codice fiscale del socio'], ['importo', 'Importo versato'],
  ['anno_sociale', 'Anno sociale (es. 2026/27)'], ['periodo', 'Periodo dell\'anno sociale'], ['categoria', 'Categoria della quota'],
  ['metodo', 'Metodo di pagamento'], ['data', 'Data del versamento'], ['numero', 'Numero della ricevuta'],
  ['tessera_aps', 'Numero tessera APS'], ['tessera_uilt', 'Numero tessera UILT'], ['nome_aps', 'Nome dell\'associazione']
];

const testo = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
const scelta = (v, ammessi, rip) => (ammessi.includes(v) ? v : rip);

// Modello salvato + valori predefiniti per tutto ciò che è vuoto o non valido
export function leggiModelloRicevuta(base = {}) {
  let m = {};
  try { m = typeof base.ricevuta_modello === 'string' && base.ricevuta_modello ? JSON.parse(base.ricevuta_modello) : (base.ricevuta_modello || {}); } catch (_) { m = {}; }
  const P = MODELLO_RICEVUTA_PREDEFINITO;
  const h = parseInt(m.logo_h, 10);
  return {
    logo: scelta(m.logo, ['chiaro', 'scuro', 'dedicato', 'nessuno'], P.logo),
    logo_url: /^https:\/\//i.test(m.logo_url || '') ? testo(m.logo_url, 500) : '',
    logo_h: h >= 8 && h <= 35 ? h : P.logo_h,
    intestazione: scelta(m.intestazione, ['sinistra', 'centro'], P.intestazione),
    titolo: testo(m.titolo, 60) || P.titolo,
    testo: testo(m.testo, 1500) || P.testo,
    firma: testo(m.firma, 60) || P.firma,
    luogo: testo(m.luogo, 60),
    copie: String(m.copie) === '1' ? 1 : 2,
    colore: scelta(m.colore, ['nero', 'associazione'], P.colore),
    mostra_dati_ente: m.mostra_dati_ente !== false,
    mostra_extra: m.mostra_extra !== false,
    mostra_tessere: m.mostra_tessere !== false
  };
}

// Valori così come salvati (vuoti compresi): servono al builder per mostrare «automatico» o «personalizzato»
export function modelloGrezzo(base = {}) {
  try { return typeof base.ricevuta_modello === 'string' && base.ricevuta_modello ? JSON.parse(base.ricevuta_modello) : {}; } catch (_) { return {}; }
}

// Dati dell'associazione stampati sulla ricevuta (6.6 e 6.2)
export function enteRicevuta(base = {}, M = leggiModelloRicevuta(base)) {
  const https = (u) => (/^https:\/\//i.test(u || '') ? u : '');
  let logo = '';
  if (M.logo === 'chiaro') logo = https(base.logo_url) || https(base.logo_negativo_url);
  else if (M.logo === 'scuro') logo = https(base.logo_negativo_url) || https(base.logo_url);
  else if (M.logo === 'dedicato') logo = https(M.logo_url) || https(base.logo_url);
  return {
    nome: base.nome_aps || 'Cervelli in Affitto APS',
    cf: base.aps_codice_fiscale || '', sede: base.aps_sede_legale || '', email: base.email_contatto || '',
    logo, colore: base.colore_primario || '#D98295',
    nota: String(base.nota_ricevuta || '').trim() || NOTA_RICEVUTA_PREDEFINITA,
    extra: datiPer(base, 'ricevuta').map(x => [x.etichetta, x.valore])
  };
}

// Codice eseguito nel browser: window.RicevutaAPS.html(M, E, r) e window.RicevutaAPS.stampa(M, E, r)
// r = { numero, data, socio, codice_fiscale, importo, anno_sociale, periodo, categoria, metodo, tessera_aps, tessera_uilt, anno_uilt }
function clientRicevuta() {
  function e(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function compila(t, r, E) {
    var valori = {
      socio: r.socio, codice_fiscale: r.codice_fiscale, importo: r.importo, anno_sociale: r.anno_sociale, periodo: r.periodo,
      categoria: r.categoria, metodo: r.metodo, data: r.data, numero: r.numero, tessera_aps: r.tessera_aps, tessera_uilt: r.tessera_uilt, nome_aps: E.nome
    };
    var s = e(t).replace(/\{([a-z_]+)\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(valori, k) ? e(valori[k] || '') : m; });
    // Pezzi di frase rimasti vuoti (socio senza codice fiscale, quota senza categoria)
    s = s.replace(/\s*\(C\.F\.\s*\)/g, '').replace(/,\s*categoria\s*(?=[,.;])/g, '').replace(/tramite\s*(?=[.,;])/g, 'tramite ________');
    return s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  }
  function copia(M, E, r, chi) {
    var col = M.colore === 'associazione' ? (E.colore || '#000') : '#000';
    var intest = [];
    if (M.mostra_dati_ente) { if (E.cf) intest.push('C.F. ' + e(E.cf)); if (E.sede) intest.push(e(E.sede)); if (E.email) intest.push(e(E.email)); }
    var extra = M.mostra_extra ? (E.extra || []).map(function (x) { return e(x[0]) + ': ' + e(x[1]); }).join(' · ') : '';
    var centro = M.intestazione === 'centro';
    var logo = E.logo ? '<img src="' + e(E.logo) + '" alt="" style="height:' + M.logo_h + 'mm;max-width:60mm;object-fit:contain;' + (centro ? 'display:block;margin:0 auto 2mm;' : '') + '">' : '';
    var dati = '<div' + (centro ? ' style="text-align:center;"' : '') + '><div style="font-size:16px;font-weight:bold;color:' + col + ';">' + e(E.nome) + '</div>' +
      (intest.length ? '<div style="font-size:10.5px;margin-top:2px;">' + intest.join(' · ') + '</div>' : '') +
      (extra ? '<div style="font-size:10.5px;margin-top:2px;">' + extra + '</div>' : '') + '</div>';
    var etichetta = chi ? '<div style="' + (centro ? 'position:absolute;top:6mm;right:8mm;' : 'margin-left:auto;') + 'font-size:9.5px;text-transform:uppercase;letter-spacing:1px;border:1px solid ' + col + ';color:' + col + ';padding:3px 7px;white-space:nowrap;">' + chi + '</div>' : '';
    var testa = centro
      ? '<div style="border-bottom:1.5px solid ' + col + ';padding-bottom:3mm;margin-bottom:4mm;">' + logo + dati + '</div>'
      : '<div style="display:flex;gap:5mm;align-items:center;border-bottom:1.5px solid ' + col + ';padding-bottom:3mm;margin-bottom:4mm;">' + logo + dati + etichetta + '</div>';
    var tessere = M.mostra_tessere ? '<p style="font-size:11.5px;margin:0 0 3mm;">Tessera APS n. ' + e(r.tessera_aps || '—') + (r.tessera_uilt ? ' · Tessera UILT n. ' + e(r.tessera_uilt) + ' (anno ' + e(r.anno_uilt || '') + ')' : '') + '</p>' : '';
    var luogoData = (M.luogo ? e(M.luogo) + ', ' : '') + e(r.data || '');
    return '<div class="copia" style="position:relative;border:1px solid ' + col + ';padding:7mm 9mm;box-sizing:border-box;">' +
      (centro ? etichetta : '') + testa +
      '<div style="font-size:14px;font-weight:bold;margin-bottom:3mm;color:' + col + ';">' + e(M.titolo) + ' n. ' + e(r.numero || '______') + ' del ' + e(r.data || '') + '</div>' +
      '<p style="font-size:12.5px;line-height:1.6;margin:0 0 3mm;">' + compila(M.testo, r, E) + '</p>' + tessere +
      (E.nota ? '<p style="font-size:9.5px;line-height:1.45;margin:0;color:#222;">' + e(E.nota) + '</p>' : '') +
      '<div style="position:absolute;left:9mm;bottom:7mm;font-size:11px;">' + luogoData + '</div>' +
      '<div style="position:absolute;right:9mm;bottom:7mm;font-size:11.5px;text-align:center;">' + e(M.firma) + '<br><br>______________________</div>' +
    '</div>';
  }
  function documento(M, E, r) {
    var due = Number(M.copie) !== 1;
    var corpo = due
      ? copia(M, E, r, 'Copia per il socio') + '<div class="taglio"><span>✂ ritagliare qui</span></div>' + copia(M, E, r, 'Copia per l&#39;associazione')
      : copia(M, E, r, '');
    return '<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>' + e(M.titolo) + ' ' + e(r.numero || '') + '</title><style>' +
      '@page{size:A4;margin:10mm}html,body{margin:0;background:#fff;color:#000;font-family:Arial,Helvetica,sans-serif}' +
      '.foglio{width:190mm;margin:0 auto}.copia{height:' + (due ? '132mm' : '140mm') + ';page-break-inside:avoid}' +
      '.taglio{border-top:1px dashed #000;margin:5mm 0;text-align:center;font-size:9px;line-height:0}.taglio span{background:#fff;padding:0 3mm}' +
      '</style></head><body><div class="foglio">' + corpo + '</div></body></html>';
  }
  function stampa(M, E, r) {
    var f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true'); f.title = 'Stampa ricevuta';
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
    document.body.appendChild(f);
    var d = f.contentWindow.document;
    d.open(); d.write(documento(M, E, r)); d.close();
    var fatto = false;
    function via() {
      if (fatto) return; fatto = true;
      try { f.contentWindow.focus(); f.contentWindow.print(); } catch (er) { alert('Stampa non riuscita: ' + er.message); }
      setTimeout(function () { f.remove(); }, 60000);
    }
    // Si stampa solo quando il logo è arrivato (al massimo 3 secondi di attesa)
    var imgs = Array.prototype.slice.call(d.images || []);
    var mancano = imgs.filter(function (i) { return !i.complete; });
    if (!mancano.length) return setTimeout(via, 50);
    var n = mancano.length;
    mancano.forEach(function (i) { i.addEventListener('load', fine); i.addEventListener('error', fine); });
    function fine() { if (--n <= 0) setTimeout(via, 50); }
    setTimeout(via, 3000);
  }
  window.RicevutaAPS = { documento: documento, stampa: stampa };
}

export const SCRIPT_RICEVUTA = '<script>var __name = window.__name || function (f) { return f; };(' + clientRicevuta.toString() + ')();</script>';
