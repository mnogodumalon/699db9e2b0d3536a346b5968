import { useState, useEffect, useMemo, useCallback } from 'react';
import type { LebensmittelStammdaten, ZutatenMitNaehrwerten, NaehrwertAnalyse } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [lebensmittelStammdaten, setLebensmittelStammdaten] = useState<LebensmittelStammdaten[]>([]);
  const [zutatenMitNaehrwerten, setZutatenMitNaehrwerten] = useState<ZutatenMitNaehrwerten[]>([]);
  const [naehrwertAnalyse, setNaehrwertAnalyse] = useState<NaehrwertAnalyse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [lebensmittelStammdatenData, zutatenMitNaehrwertenData, naehrwertAnalyseData] = await Promise.all([
        LivingAppsService.getLebensmittelStammdaten(),
        LivingAppsService.getZutatenMitNaehrwerten(),
        LivingAppsService.getNaehrwertAnalyse(),
      ]);
      setLebensmittelStammdaten(lebensmittelStammdatenData);
      setZutatenMitNaehrwerten(zutatenMitNaehrwertenData);
      setNaehrwertAnalyse(naehrwertAnalyseData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const lebensmittelStammdatenMap = useMemo(() => {
    const m = new Map<string, LebensmittelStammdaten>();
    lebensmittelStammdaten.forEach(r => m.set(r.record_id, r));
    return m;
  }, [lebensmittelStammdaten]);

  const zutatenMitNaehrwertenMap = useMemo(() => {
    const m = new Map<string, ZutatenMitNaehrwerten>();
    zutatenMitNaehrwerten.forEach(r => m.set(r.record_id, r));
    return m;
  }, [zutatenMitNaehrwerten]);

  return { lebensmittelStammdaten, setLebensmittelStammdaten, zutatenMitNaehrwerten, setZutatenMitNaehrwerten, naehrwertAnalyse, setNaehrwertAnalyse, loading, error, fetchAll, lebensmittelStammdatenMap, zutatenMitNaehrwertenMap };
}