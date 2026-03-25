// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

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

export interface LebensmittelStammdaten {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    lebensmittel_name?: string;
    kategorie?: LookupValue;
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

export const APP_IDS = {
  NAEHRWERT_ANALYSE: '699db9cf4d1efbaefe821b00',
  LEBENSMITTEL_STAMMDATEN: '699db9caa3f0aed4510578fd',
  ZUTATEN_MIT_NAEHRWERTEN: '699db9cf042a8c1a6652b8c8',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'lebensmittel_stammdaten': {
    kategorie: [{ key: "gemuese", label: "Gemüse" }, { key: "fleisch", label: "Fleisch" }, { key: "fisch", label: "Fisch" }, { key: "milchprodukte", label: "Milchprodukte" }, { key: "getreideprodukte", label: "Getreideprodukte" }, { key: "obst", label: "Obst" }, { key: "huelsenfruechte", label: "Hülsenfrüchte" }, { key: "nuesse_samen", label: "Nüsse & Samen" }, { key: "oele_fette", label: "Öle & Fette" }, { key: "getraenke", label: "Getränke" }, { key: "suessigkeiten", label: "Süßigkeiten" }, { key: "sonstiges", label: "Sonstiges" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'naehrwert_analyse': {
    'analysedatum': 'date/date',
    'ausgewaehlte_zutaten': 'applookup/select',
    'analyse_notizen': 'string/textarea',
  },
  'lebensmittel_stammdaten': {
    'lebensmittel_name': 'string/text',
    'kategorie': 'lookup/select',
    'beschreibung': 'string/textarea',
  },
  'zutaten_mit_naehrwerten': {
    'lebensmittel_referenz': 'applookup/select',
    'portionsgroesse': 'number',
    'kalorien': 'number',
    'protein': 'number',
    'kohlenhydrate': 'number',
    'fett': 'number',
    'ballaststoffe': 'number',
    'vitamin_c': 'number',
    'calcium': 'number',
    'eisen': 'number',
    'natrium': 'number',
    'notizen': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateNaehrwertAnalyse = StripLookup<NaehrwertAnalyse['fields']>;
export type CreateLebensmittelStammdaten = StripLookup<LebensmittelStammdaten['fields']>;
export type CreateZutatenMitNaehrwerten = StripLookup<ZutatenMitNaehrwerten['fields']>;