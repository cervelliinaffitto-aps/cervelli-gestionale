// src/shared/soci-db.js
// PACCHETTO I1 (28/12/2026) — Scrittura «a prova di schema» nelle tabelle soci e tutori.
// inserisciAdattivo è stata spostata qui da public-forms/wizard-iscrizione.js (stessa logica), perché ora la usano
// sia la domanda online sia la domanda cartacea (area1-soci/1-1-azioni.js).
// assicuraColonneSoci aggiunge al primo uso le colonne nuove (autodiscovery, regola della Bibbia):
//   canale_domanda      'online' | 'cartaceo' (vuoto = domanda online fatta prima di I1)
//   originale_acquisito 1 = modulo originale firmato conservato agli atti dell'associazione
//   data_domanda        data della domanda (per il cartaceo: la data scritta sul modulo firmato)

// Inserimento "a prova di schema": scrive solo nelle colonne che esistono davvero nella tabella D1.
// Le colonne NOT NULL senza valore predefinito che il modulo non compila ricevono un valore vuoto,
// così un campo tolto dal Form Builder non blocca più l'invio della domanda.
export async function inserisciAdattivo(env, tabella, valori) {
  const info = await env.DB.prepare(`PRAGMA table_info(${tabella})`).all();
  const elenco = info.results || [];
  const colonne = new Set(elenco.map(c => c.name));
  valori = { ...valori };
  elenco.forEach(c => {
    if (c.notnull && !c.pk && c.dflt_value === null && (valori[c.name] === undefined || valori[c.name] === null)) {
      valori[c.name] = /INT|REAL|NUM/i.test(c.type || '') ? 0 : '';
    }
  });
  const chiavi = Object.keys(valori).filter(k => colonne.has(k) && valori[k] !== undefined);
  if (!chiavi.length) throw new Error(`Tabella ${tabella} non trovata o senza colonne compatibili`);
  // Chiave primaria TEXT senza valore (soci.id, tutori.id): D1 la lascerebbe NULL, rompendo i collegamenti.
  // Si assegna il prossimo numero libero, scritto come testo ('12'), compatibile con consensi_minori.socio_id.
  const pk = elenco.find(c => c.pk === 1);
  if (pk && !/INT/i.test(pk.type || '') && (valori[pk.name] === undefined || valori[pk.name] === null || valori[pk.name] === '')) {
    const m = await env.DB.prepare(`SELECT COALESCE(MAX(CAST(${pk.name} AS INTEGER)), 0) AS a, COALESCE(MAX(rowid), 0) AS b FROM ${tabella}`).first();
    valori[pk.name] = String(Math.max(Number(m.a) || 0, Number(m.b) || 0) + 1);
    if (!chiavi.includes(pk.name)) chiavi.push(pk.name);
  }
  const r = await env.DB.prepare(`INSERT INTO ${tabella} (${chiavi.join(', ')}) VALUES (${chiavi.map(() => '?').join(', ')})`).bind(...chiavi.map(k => valori[k])).run();
  r.idNuovo = pk ? valori[pk.name] ?? r.meta.last_row_id : r.meta.last_row_id;
  return r;
}

let colonneSociPronte = false;
export async function assicuraColonneSoci(env) {
  if (colonneSociPronte) return;
  try {
    const info = await env.DB.prepare('PRAGMA table_info(soci)').all();
    const ci = new Set((info.results || []).map(c => c.name));
    if (!ci.size) return; // tabella soci non ancora creata
    const nuove = [['canale_domanda', 'TEXT'], ['originale_acquisito', 'INTEGER DEFAULT 0'], ['data_domanda', 'TEXT']].filter(([n]) => !ci.has(n));
    for (const [n, t] of nuove) await env.DB.prepare(`ALTER TABLE soci ADD COLUMN ${n} ${t}`).run();
    colonneSociPronte = true;
  } catch (e) { console.error('Colonne della tabella soci non aggiornate:', e); }
}

export function etaDa(dataIso) {
  if (!dataIso) return null;
  const n = new Date(dataIso);
  if (isNaN(n)) return null;
  const oggi = new Date();
  let e = oggi.getFullYear() - n.getFullYear();
  const m = oggi.getMonth() - n.getMonth();
  if (m < 0 || (m === 0 && oggi.getDate() < n.getDate())) e--;
  return e;
}
