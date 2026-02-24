// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export interface LebensmittelStammdaten {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    lebensmittel_name?: string;
    kategorie?: 'gemuese' | 'fleisch' | 'fisch' | 'milchprodukte' | 'getreideprodukte' | 'obst' | 'huelsenfruechte' | 'nuesse_samen' | 'oele_fette' | 'getraenke' | 'suessigkeiten' | 'sonstiges';
    beschreibung?: string;
  };
}

export interface ZutatenMitNaehrwerten {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    lebensmittel_referenz?: string; // applookup -> URL zu 'LebensmittelStammdaten' Record
    portionsgroesse?: number;
    kalorien?: number;
    protein?: number;
    kohlenhydrate?: number;
    fett?: number;
    ballaststoffe?: number;
    vitamin_c?: number;
    calcium?: number;
    eisen?: number;
    natrium?: number;
    notizen?: string;
  };
}

export interface NaehrwertAnalyse {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    analysedatum?: string; // Format: YYYY-MM-DD oder ISO String
    ausgewaehlte_zutaten?: string; // applookup -> URL zu 'ZutatenMitNaehrwerten' Record
    analyse_notizen?: string;
  };
}

export const APP_IDS = {
  LEBENSMITTEL_STAMMDATEN: '699db9caa3f0aed4510578fd',
  ZUTATEN_MIT_NAEHRWERTEN: '699db9cf042a8c1a6652b8c8',
  NAEHRWERT_ANALYSE: '699db9cf4d1efbaefe821b00',
} as const;

// Helper Types for creating new records
export type CreateLebensmittelStammdaten = LebensmittelStammdaten['fields'];
export type CreateZutatenMitNaehrwerten = ZutatenMitNaehrwerten['fields'];
export type CreateNaehrwertAnalyse = NaehrwertAnalyse['fields'];