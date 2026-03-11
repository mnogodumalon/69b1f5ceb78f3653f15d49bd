import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Produkte, Kunden, Bestellungen, Schnellbestellung } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [produkte, setProdukte] = useState<Produkte[]>([]);
  const [kunden, setKunden] = useState<Kunden[]>([]);
  const [bestellungen, setBestellungen] = useState<Bestellungen[]>([]);
  const [schnellbestellung, setSchnellbestellung] = useState<Schnellbestellung[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [produkteData, kundenData, bestellungenData, schnellbestellungData] = await Promise.all([
        LivingAppsService.getProdukte(),
        LivingAppsService.getKunden(),
        LivingAppsService.getBestellungen(),
        LivingAppsService.getSchnellbestellung(),
      ]);
      setProdukte(produkteData);
      setKunden(kundenData);
      setBestellungen(bestellungenData);
      setSchnellbestellung(schnellbestellungData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const produkteMap = useMemo(() => {
    const m = new Map<string, Produkte>();
    produkte.forEach(r => m.set(r.record_id, r));
    return m;
  }, [produkte]);

  const kundenMap = useMemo(() => {
    const m = new Map<string, Kunden>();
    kunden.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kunden]);

  return { produkte, setProdukte, kunden, setKunden, bestellungen, setBestellungen, schnellbestellung, setSchnellbestellung, loading, error, fetchAll, produkteMap, kundenMap };
}