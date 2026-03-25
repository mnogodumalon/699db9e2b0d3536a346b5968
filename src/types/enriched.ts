import type { NaehrwertAnalyse, ZutatenMitNaehrwerten } from './app';

export type EnrichedNaehrwertAnalyse = NaehrwertAnalyse & {
  ausgewaehlte_zutatenName: string;
};

export type EnrichedZutatenMitNaehrwerten = ZutatenMitNaehrwerten & {
  lebensmittel_referenzName: string;
};
