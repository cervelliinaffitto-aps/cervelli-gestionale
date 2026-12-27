// src/shared/anno-sociale.js
// Pacchetto H - ANNO SOCIALE: unico punto di calcolo per tutto il gestionale (1.1, 1.2, 1.5, Dashboard, email).
//
// Regola di Cervelli in Affitto APS (decisione del 25/12/2026):
//  - l'anno sociale APS va dal 1° novembre al 31 ottobre e si scrive «2026/27»;
//  - nel database l'anno sociale è salvato come numero intero = anno in cui inizia (2026 = 2026/27);
//  - la tessera UILT segue l'anno solare: per la quota 2026/27 vale la tessera UILT 2027
//    (copre quasi tutto l'anno sociale). Il singolo socio può avere un'eccezione, scritta in 1.5.
//
// Il mese di inizio si legge dall'impostazione «anno_sociale_mese_inizio» (se manca: novembre).
// Serve già oggi a non scrivere la regola nel codice e, domani, a riusare il gestionale per un'altra APS.

export const MESE_INIZIO_PREDEFINITO = 11;

export function meseInizio(settings) {
  const m = parseInt(settings && settings.anno_sociale_mese_inizio, 10);
  return m >= 1 && m <= 12 ? m : MESE_INIZIO_PREDEFINITO;
}

// Data di oggi in Italia (AAAA-MM-GG): a mezzanotte del 1° novembre l'anno cambia all'ora italiana, non UTC
export function oggiItalia() {
  try { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }); }
  catch (_) { return new Date().toISOString().slice(0, 10); }
}

// Anno sociale (numero d'inizio) di una data AAAA-MM-GG o di un oggetto Date
export function annoSocialeDa(data, mese = MESE_INIZIO_PREDEFINITO) {
  const t = data instanceof Date ? data.toISOString().slice(0, 10) : String(data || '');
  const m = t.match(/^(\d{4})-(\d{2})/);
  if (!m) return null;
  const anno = parseInt(m[1], 10), mm = parseInt(m[2], 10);
  return mm >= mese ? anno : anno - 1;
}

export function annoSocialeCorrente(mese = MESE_INIZIO_PREDEFINITO) {
  return annoSocialeDa(oggiItalia(), mese);
}

// 2026 → «2026/27» (se l'anno sociale coincide con l'anno solare → «2026»)
export function etichettaAnno(anno, mese = MESE_INIZIO_PREDEFINITO) {
  const a = parseInt(anno, 10);
  if (isNaN(a)) return String(anno || '');
  return mese === 1 ? String(a) : `${a}/${String((a + 1) % 100).padStart(2, '0')}`;
}

// Anno della tessera UILT (solare) collegato all'anno sociale: quello che ne contiene la parte maggiore
export function annoUilt(anno, mese = MESE_INIZIO_PREDEFINITO) {
  const a = parseInt(anno, 10);
  return mese > 6 ? a + 1 : a;
}

// Ultimo giorno dell'anno sociale in formato GG/MM/AAAA (es. 2026 → 31/10/2027)
export function scadenzaAnno(anno, mese = MESE_INIZIO_PREDEFINITO) {
  const a = parseInt(anno, 10);
  if (mese === 1) return `31/12/${a}`;
  const fine = new Date(Date.UTC(a + 1, mese - 1, 0)); // giorno 0 = ultimo giorno del mese precedente
  return `${String(fine.getUTCDate()).padStart(2, '0')}/${String(fine.getUTCMonth() + 1).padStart(2, '0')}/${fine.getUTCFullYear()}`;
}

// Primo giorno dell'anno sociale in formato GG/MM/AAAA (es. 2026 → 01/11/2026)
export function inizioAnno(anno, mese = MESE_INIZIO_PREDEFINITO) {
  return `01/${String(mese).padStart(2, '0')}/${parseInt(anno, 10)}`;
}

// Espressione SQL (SQLite/D1) che calcola l'anno sociale di una colonna data AAAA-MM-GG
export function sqlAnnoSociale(colonna, mese = MESE_INIZIO_PREDEFINITO) {
  const m = Math.min(12, Math.max(1, parseInt(mese, 10) || MESE_INIZIO_PREDEFINITO));
  return `(CAST(SUBSTR(${colonna}, 1, 4) AS INTEGER) - CASE WHEN CAST(SUBSTR(${colonna}, 6, 2) AS INTEGER) >= ${m} THEN 0 ELSE 1 END)`;
}
