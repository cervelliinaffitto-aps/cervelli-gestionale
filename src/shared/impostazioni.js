// src/shared/impostazioni.js
// PACCHETTO I1 (28/12/2026) — Impostazioni del gestionale (tabella impostazioni_gestionale, chiave → valore).
// Spostato da index.js senza modifiche: valori predefiniti e lettura da D1 nel tema di chi guarda.
import { SOCIAL_PREDEFINITI } from './social.js';
import { applicaTema, temaDaRichiesta } from './aspetto-temi.js';

export const DEFAULT_SETTINGS = {
  nome_aps: "Cervelli in Affitto APS",
  payoff_aps: "Compagnia Teatrale & APS",
  email_contatto: "info@cervelliinaffitto-aps.it",
  dominio_ufficiale: "cervelliinaffitto-aps.it",
  // Pacchetto H: nessun logo di riserva su Google Drive. I loghi si caricano in 6.2 (📤 Carica logo) e stanno su R2;
  // se manca, al posto dell'immagine resta scritto il nome dell'associazione.
  logo_url: "",
  logo_negativo_url: "",
  // Anno sociale APS: dal 1° novembre al 31 ottobre (vedi shared/anno-sociale.js)
  anno_sociale_mese_inizio: "11",
  ...SOCIAL_PREDEFINITI,
  logo_size: "80",
  logo_zoom: "100",
  colore_primario: "#D98295",
  colore_testo_primario: "#F4F4F5",
  colore_area_1: "#1E40AF",
  colore_area_2: "#15803D",
  colore_area_3: "#881337",
    colore_area_4: "#B45309",
  colore_area_5: "#6B21A8",
  colore_area_6: "#334155",
  nome_area_1: "Vita Associativa & Soci",
  nome_area_2: "Corsi & Didattica",
  nome_area_3: "Teatro & Spettacoli",
  nome_area_4: "Gestione Economica & RUNTS",
  nome_area_5: "Builder & Contenuti",
  nome_area_6: "Amministrazione & Sistema",
  icona_area_1: "users",
  icona_area_2: "calendar",
  icona_area_3: "masks",
  icona_area_4: "file-spreadsheet",
  icona_area_5: "tool",
  icona_area_6: "settings",
  tessera_prefisso: "2026-",
  tessera_cifre: "4",
  tessera_prossimo_num: "1",
  quota_ordinaria: "10.00",
  quota_ridotta: "5.00",
  quota_sostenitore: "25.00"
};

// Con `request` restituisce le impostazioni nel tema di chi guarda (originali in settings._base)
export async function caricaImpostazioni(env, request = null) {
  const base = await leggiImpostazioniD1(env);
  return request ? applicaTema(base, temaDaRichiesta(request)) : base;
}

export async function leggiImpostazioniD1(env) {
  try {
    const res = await env.DB.prepare("SELECT chiave, valore FROM impostazioni_gestionale").all();
    if (!res || !res.results || res.results.length === 0) {
      return DEFAULT_SETTINGS;
    }
    const settings = { ...DEFAULT_SETTINGS };
    res.results.forEach(r => {
      settings[r.chiave] = r.valore;
    });
    return settings;
  } catch (err) {
    console.error("Errore caricamento impostazioni da D1:", err);
    return DEFAULT_SETTINGS;
  }
}
