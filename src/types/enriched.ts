import type { Bestellungen, Schnellbestellung } from './app';

export type EnrichedBestellungen = Bestellungen & {
  kundeName: string;
  produkteName: string;
};

export type EnrichedSchnellbestellung = Schnellbestellung & {
  bestehender_kundeName: string;
  produkteName: string;
};
