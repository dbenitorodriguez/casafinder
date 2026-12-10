import { REFERENCE_POINT, haversineDistance, SEARCH_ZONES } from '@casafinder/shared';

export class GeoService {
  /**
   * Calculate distance to Arroyomolinos reference point in kilometers.
   */
  public calculateDistanceToRef(lat?: number | null, lon?: number | null): number | null {
    if (lat == null || lon == null) return null;
    const dist = haversineDistance(REFERENCE_POINT.lat, REFERENCE_POINT.lon, lat, lon);
    return Math.round(dist * 10) / 10;
  }

  /**
   * If property doesn't have exact coordinates, lookup coordinates of the town.
   */
  public getCoordinatesForTown(townName: string): { lat: number; lon: number } | null {
    const normalized = townName.toLowerCase().trim();
    const found = SEARCH_ZONES.find((z) => z.name.toLowerCase().includes(normalized) || normalized.includes(z.name.toLowerCase()));
    if (found) {
      return { lat: found.lat, lon: found.lon };
    }
    return null;
  }
}
