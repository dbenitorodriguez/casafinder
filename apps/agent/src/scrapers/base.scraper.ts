import {
  IScraper,
  ScraperSearchParams,
  RawProperty,
  Source,
  PropertyType,
  haversineDistance,
  REFERENCE_POINT,
} from '@casafinder/shared';

export abstract class BaseScraper implements IScraper {
  abstract name: string;
  abstract source: Source;

  abstract search(params: ScraperSearchParams): Promise<RawProperty[]>;

  /**
   * Helper delay to prevent aggressive requests
   */
  protected async delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Safe parser for price numbers
   */
  protected parsePrice(text?: string | null): number | null {
    if (!text) return null;
    const cleaned = text.replace(/[^0-9]/g, '');
    const num = parseInt(cleaned, 10);
    return isNaN(num) ? null : num;
  }

  /**
   * Safe parser for surface numbers (m²)
   */
  protected parseSize(text?: string | null): number | null {
    if (!text) return null;
    const match = text.match(/(\d+[\.,]?\d*)\s*(m²|m2|metros)/i);
    if (match) {
      const num = parseFloat(match[1].replace(',', '.'));
      return isNaN(num) ? null : Math.round(num);
    }
    const num = parseInt(text.replace(/[^0-9]/g, ''), 10);
    return isNaN(num) ? null : num;
  }

  /**
   * Safe parser for rooms
   */
  protected parseRooms(text?: string | null): number | null {
    if (!text) return null;
    const match = text.match(/(\d+)\s*(hab|dorm|habitación|habitacion)/i);
    if (match) {
      const num = parseInt(match[1], 10);
      return isNaN(num) ? null : num;
    }
    return null;
  }

  /**
   * Normalize town name from raw text
   */
  protected normalizeTown(rawTown?: string | null): string {
    if (!rawTown) return 'Madrid / Toledo';
    const cleaned = rawTown.trim();
    return cleaned;
  }

  /**
   * Filter property by maximum price and reference distance
   */
  protected isWithinCriteria(
    prop: RawProperty,
    maxPrice: number,
    centerLat: number,
    centerLon: number,
    radiusKm: number
  ): boolean {
    if (prop.price > maxPrice) return false;

    if (prop.latitude && prop.longitude) {
      const dist = haversineDistance(centerLat, centerLon, prop.latitude, prop.longitude);
      if (dist > radiusKm) return false;
    }

    return true;
  }
}
