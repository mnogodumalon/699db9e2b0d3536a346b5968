import type { EnrichedNaehrwertAnalyse, EnrichedZutatenMitNaehrwerten } from '@/types/enriched';
import type { LebensmittelStammdaten, NaehrwertAnalyse, ZutatenMitNaehrwerten } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: string | undefined, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface ZutatenMitNaehrwertenMaps {
  lebensmittelStammdatenMap: Map<string, LebensmittelStammdaten>;
}

export function enrichZutatenMitNaehrwerten(
  zutatenMitNaehrwerten: ZutatenMitNaehrwerten[],
  maps: ZutatenMitNaehrwertenMaps
): EnrichedZutatenMitNaehrwerten[] {
  return zutatenMitNaehrwerten.map(r => ({
    ...r,
    lebensmittel_referenzName: resolveDisplay(r.fields.lebensmittel_referenz, maps.lebensmittelStammdatenMap, 'lebensmittel_name'),
  }));
}

interface NaehrwertAnalyseMaps {
  zutatenMitNaehrwertenMap: Map<string, ZutatenMitNaehrwerten>;
}

export function enrichNaehrwertAnalyse(
  naehrwertAnalyse: NaehrwertAnalyse[],
  maps: NaehrwertAnalyseMaps
): EnrichedNaehrwertAnalyse[] {
  return naehrwertAnalyse.map(r => ({
    ...r,
    ausgewaehlte_zutatenName: resolveDisplay(r.fields.ausgewaehlte_zutaten, maps.zutatenMitNaehrwertenMap, 'notizen'),
  }));
}
