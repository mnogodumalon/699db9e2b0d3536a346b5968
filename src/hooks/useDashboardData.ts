import { useState, useEffect, useMemo, useCallback } from 'react';
import type { NaehrwertAnalyse, LebensmittelStammdaten, ZutatenMitNaehrwerten } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [naehrwertAnalyse, setNaehrwertAnalyse] = useState<NaehrwertAnalyse[]>([]);
  const [lebensmittelStammdaten, setLebensmittelStammdaten] = useState<LebensmittelStammdaten[]>([]);
  const [zutatenMitNaehrwerten, setZutatenMitNaehrwerten] = useState<ZutatenMitNaehrwerten[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [naehrwertAnalyseData, lebensmittelStammdatenData, zutatenMitNaehrwertenData] = await Promise.all([
        LivingAppsService.getNaehrwertAnalyse(),
        LivingAppsService.getLebensmittelStammdaten(),
        LivingAppsService.getZutatenMitNaehrwerten(),
      ]);
      setNaehrwertAnalyse(naehrwertAnalyseData);
      setLebensmittelStammdaten(lebensmittelStammdatenData);
      setZutatenMitNaehrwerten(zutatenMitNaehrwertenData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [naehrwertAnalyseData, lebensmittelStammdatenData, zutatenMitNaehrwertenData] = await Promise.all([
          LivingAppsService.getNaehrwertAnalyse(),
          LivingAppsService.getLebensmittelStammdaten(),
          LivingAppsService.getZutatenMitNaehrwerten(),
        ]);
        setNaehrwertAnalyse(naehrwertAnalyseData);
        setLebensmittelStammdaten(lebensmittelStammdatenData);
        setZutatenMitNaehrwerten(zutatenMitNaehrwertenData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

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

  return { naehrwertAnalyse, setNaehrwertAnalyse, lebensmittelStammdaten, setLebensmittelStammdaten, zutatenMitNaehrwerten, setZutatenMitNaehrwerten, loading, error, fetchAll, lebensmittelStammdatenMap, zutatenMitNaehrwertenMap };
}