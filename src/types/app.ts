// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Produkte {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    produktname?: string;
    beschreibung?: string;
    kategorie?: LookupValue;
    preis?: number;
    verfuegbar?: boolean;
    produktbild?: string;
  };
}

export interface Kunden {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    email?: string;
    telefon?: string;
    strasse?: string;
    hausnummer?: string;
    postleitzahl?: string;
    stadt?: string;
    kundentyp?: LookupValue;
    newsletter?: boolean;
  };
}

export interface Bestellungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    bestelldatum?: string; // Format: YYYY-MM-DD oder ISO String
    kunde?: string; // applookup -> URL zu 'Kunden' Record
    produkte?: string; // applookup -> URL zu 'Produkte' Record
    bestellnummer?: string;
    liefer_strasse?: string;
    liefer_hausnummer?: string;
    liefer_postleitzahl?: string;
    liefer_stadt?: string;
    anmerkungen?: string;
    status?: LookupValue;
  };
}

export interface Schnellbestellung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    bestehender_kunde?: string; // applookup -> URL zu 'Kunden' Record
    neu_vorname?: string;
    neu_nachname?: string;
    neu_email?: string;
    neu_telefon?: string;
    produkte?: string; // applookup -> URL zu 'Produkte' Record
    bestelldatum?: string; // Format: YYYY-MM-DD oder ISO String
    lieferhinweise?: string;
  };
}

export const APP_IDS = {
  PRODUKTE: '69b1f5b43e6ecfd2cbc374bf',
  KUNDEN: '69b1f5baf7f3149fa1eb22f4',
  BESTELLUNGEN: '69b1f5ba5317829fb1811f65',
  SCHNELLBESTELLUNG: '69b1f5bbfcb38d9f719ea8ff',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  produkte: {
    kategorie: [{ key: "moebel", label: "Möbel" }, { key: "elektronik", label: "Elektronik" }, { key: "kleidung", label: "Kleidung" }, { key: "lebensmittel", label: "Lebensmittel" }, { key: "buerobedarf", label: "Bürobedarf" }, { key: "sonstiges", label: "Sonstiges" }],
  },
  kunden: {
    kundentyp: [{ key: "geschaeft", label: "Geschäftskunde" }, { key: "privat", label: "Privatkunde" }],
  },
  bestellungen: {
    status: [{ key: "neu", label: "Neu" }, { key: "in_bearbeitung", label: "In Bearbeitung" }, { key: "versandt", label: "Versandt" }, { key: "geliefert", label: "Geliefert" }, { key: "storniert", label: "Storniert" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'produkte': {
    'produktname': 'string/text',
    'beschreibung': 'string/textarea',
    'kategorie': 'lookup/select',
    'preis': 'number',
    'verfuegbar': 'bool',
    'produktbild': 'file',
  },
  'kunden': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'postleitzahl': 'string/text',
    'stadt': 'string/text',
    'kundentyp': 'lookup/radio',
    'newsletter': 'bool',
  },
  'bestellungen': {
    'bestelldatum': 'date/datetimeminute',
    'kunde': 'applookup/select',
    'produkte': 'applookup/select',
    'bestellnummer': 'string/text',
    'liefer_strasse': 'string/text',
    'liefer_hausnummer': 'string/text',
    'liefer_postleitzahl': 'string/text',
    'liefer_stadt': 'string/text',
    'anmerkungen': 'string/textarea',
    'status': 'lookup/select',
  },
  'schnellbestellung': {
    'bestehender_kunde': 'applookup/select',
    'neu_vorname': 'string/text',
    'neu_nachname': 'string/text',
    'neu_email': 'string/email',
    'neu_telefon': 'string/tel',
    'produkte': 'applookup/select',
    'bestelldatum': 'date/datetimeminute',
    'lieferhinweise': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateProdukte = StripLookup<Produkte['fields']>;
export type CreateKunden = StripLookup<Kunden['fields']>;
export type CreateBestellungen = StripLookup<Bestellungen['fields']>;
export type CreateSchnellbestellung = StripLookup<Schnellbestellung['fields']>;