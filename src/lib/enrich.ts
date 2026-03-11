import type { EnrichedBestellungen, EnrichedSchnellbestellung } from '@/types/enriched';
import type { Bestellungen, Kunden, Produkte, Schnellbestellung } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface BestellungenMaps {
  kundenMap: Map<string, Kunden>;
  produkteMap: Map<string, Produkte>;
}

export function enrichBestellungen(
  bestellungen: Bestellungen[],
  maps: BestellungenMaps
): EnrichedBestellungen[] {
  return bestellungen.map(r => ({
    ...r,
    kundeName: resolveDisplay(r.fields.kunde, maps.kundenMap, 'vorname', 'nachname'),
    produkteName: resolveDisplay(r.fields.produkte, maps.produkteMap, 'produktname'),
  }));
}

interface SchnellbestellungMaps {
  kundenMap: Map<string, Kunden>;
  produkteMap: Map<string, Produkte>;
}

export function enrichSchnellbestellung(
  schnellbestellung: Schnellbestellung[],
  maps: SchnellbestellungMaps
): EnrichedSchnellbestellung[] {
  return schnellbestellung.map(r => ({
    ...r,
    bestehender_kundeName: resolveDisplay(r.fields.bestehender_kunde, maps.kundenMap, 'vorname', 'nachname'),
    produkteName: resolveDisplay(r.fields.produkte, maps.produkteMap, 'produktname'),
  }));
}
