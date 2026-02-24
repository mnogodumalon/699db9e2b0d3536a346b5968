import type { NaehrwertAnalyse, ZutatenMitNaehrwerten } from './app';

export type EnrichedZutatenMitNaehrwerten = ZutatenMitNaehrwerten & {
  lebensmittel_referenzName: string;
};

export type EnrichedNaehrwertAnalyse = NaehrwertAnalyse & {
  ausgewaehlte_zutatenName: string;
};
